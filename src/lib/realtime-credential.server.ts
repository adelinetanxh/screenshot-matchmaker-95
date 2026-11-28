import { z } from "zod";
import { realtimeContextSchema, realtimeSessionConfig } from "./realtime";
const credentialSchema = z.object({ value: z.string().min(1), expires_at: z.number() });
// Best-effort per-isolate throttle, not a durable quota or authentication substitute.
const attempts = new Map<string, { time: number; count: number }>();
export function safeOpenAIError(status: number) {
  return status === 401
    ? "Your OpenAI key was rejected. Check the saved key."
    : status === 403
      ? "Your OpenAI account does not have access to this voice model."
      : status === 429
        ? "Your OpenAI account has reached a usage or rate limit. Check your OpenAI billing, then try again."
        : "OpenAI could not start the voice session. Please try again later.";
}
export async function issueRealtimeCredential(request: Request, apiKey: string | undefined) {
  const headers = { "Cache-Control": "no-store, private", Pragma: "no-cache" };
  const error = (message: string, status: number) =>
    Response.json({ error: message }, { status, headers });
  const origin = request.headers.get("Origin");
  if (
    origin !== new URL(request.url).origin ||
    request.headers.get("Sec-Fetch-Site") === "cross-site"
  )
    return error("Voice requests must come from CookMate.", 403);
  if (!request.headers.get("Content-Type")?.includes("application/json"))
    return error("Expected a cooking context.", 415);
  if (!apiKey)
    return error("Your OpenAI key is not configured. Add it securely before starting voice.", 503);
  const ip = request.headers.get("CF-Connecting-IP") ?? "preview";
  const now = Date.now();
  for (const [key, value] of attempts) if (now - value.time > 60000) attempts.delete(key);
  const entry = attempts.get(ip);
  if (entry && entry.count >= 10)
    return error("Please wait a minute before starting another voice session.", 429);
  if (attempts.size > 2000) attempts.clear();
  attempts.set(ip, { time: entry?.time ?? now, count: (entry?.count ?? 0) + 1 });
  try {
    const text = await request.text();
    if (text.length > 85000)
      return error("The conversation is too large. Start with a shorter history.", 413);
    let raw: unknown;
    try {
      raw = JSON.parse(text);
    } catch {
      return error("Invalid cooking context.", 400);
    }
    const parsed = realtimeContextSchema.safeParse(raw);
    if (!parsed.success) return error("The recipe or cooking context is invalid.", 400);
    const response = await fetch("https://api.openai.com/v1/realtime/client_secrets", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        expires_after: { anchor: "created_at", seconds: 60 },
        session: realtimeSessionConfig(parsed.data),
      }),
      signal: request.signal,
    });
    if (!response.ok) {
      console.error("OpenAI credential rejected", {
        status: response.status,
        requestId: response.headers.get("x-request-id"),
      });
      return error(
        safeOpenAIError(response.status),
        response.status === 401 || response.status === 403
          ? 502
          : response.status === 429
            ? 429
            : 502,
      );
    }
    const credential = credentialSchema.safeParse(await response.json());
    if (!credential.success) return error("OpenAI returned an invalid voice credential.", 502);
    return Response.json(credential.data, { headers });
  } catch (errorValue) {
    if (errorValue instanceof Error && errorValue.name === "AbortError")
      return error("Voice startup was cancelled.", 499);
    return error(
      "The voice service could not be reached. Your written cooking steps are still available.",
      502,
    );
  }
}
