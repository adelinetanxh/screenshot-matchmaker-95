import { describe, it, expect, vi, afterEach } from "vitest";
import {
  cookingToolSchema,
  getToolStep,
  realtimeContextSchema,
  realtimeSessionConfig,
  toolIsAuthorized,
  foodSafety,
} from "@/lib/realtime";
import { issueRealtimeCredential } from "@/lib/realtime-credential.server";
afterEach(() => vi.restoreAllMocks());
const context = { recipeId: "tomato-basil-pasta", step: 0, history: [] };
const request = () =>
  new Request("https://cookmate.example/api/realtime-session", {
    method: "POST",
    headers: { Origin: "https://cookmate.example", "Content-Type": "application/json" },
    body: JSON.stringify(context),
  });
describe("Realtime cooking controls", () => {
  it("does not change a step without user instruction or confirmation", () => {
    const tool = cookingToolSchema.parse({ name: "next_step", args: {} });
    expect(toolIsAuthorized(tool, "What is olive oil?")).toBe(false);
    expect(getToolStep(tool, 0, 5, false)).toBe(0);
    expect(toolIsAuthorized(tool, "I am ready, next step please")).toBe(true);
    expect(getToolStep(tool, 0, 5, true)).toBe(1);
    expect(toolIsAuthorized(tool, "I am not ready for the next step")).toBe(false);
    expect(toolIsAuthorized(tool, "okay got it")).toBe(true);
    expect(toolIsAuthorized(tool, "wait a moment")).toBe(false);
  });
  it("requires a previous step request", () => {
    const tool = cookingToolSchema.parse({ name: "previous_step", args: {} });
    expect(toolIsAuthorized(tool, "What should I do?")).toBe(false);
    expect(toolIsAuthorized(tool, "Go back to the previous step")).toBe(true);
    expect(getToolStep(tool, 2, 5, true)).toBe(1);
  });
  it("repeat and recipe details never advance", () => {
    for (const name of ["repeat_step", "get_recipe_details"]) {
      const tool = cookingToolSchema.parse({ name, args: {} });
      expect(getToolStep(tool, 2, 5, true)).toBe(2);
    }
  });
  it("validates timer duration and requires a timer request", () => {
    const tool = cookingToolSchema.parse({ name: "start_timer", args: { seconds: 180 } });
    expect(toolIsAuthorized(tool, "Set a timer for 3 minutes")).toBe(true);
    expect(toolIsAuthorized(tool, "How long will this take?")).toBe(false);
    expect(
      cookingToolSchema.safeParse({ name: "start_timer", args: { seconds: -1 } }).success,
    ).toBe(false);
    expect(
      toolIsAuthorized(
        cookingToolSchema.parse({ name: "pause_timer", args: {} }),
        "Pause the timer",
      ),
    ).toBe(true);
  });
  it("configures native two-way speech and all six cooking functions", () => {
    const session = realtimeSessionConfig(context);
    expect(session.type).toBe("realtime");
    expect(session.audio.input.turn_detection.interrupt_response).toBe(true);
    expect(session.tools.map((t) => t.name)).toEqual([
      "next_step",
      "previous_step",
      "repeat_step",
      "start_timer",
      "pause_timer",
      "get_recipe_details",
    ]);
    expect(session.audio.input.transcription.model).toBe("gpt-transcribe");
  });
  it("uses thermometer temperatures appropriate to the food", () => {
    expect(foodSafety.poultry.f).toBe(165);
    expect(foodSafety.groundMeat.f).toBe(160);
    expect(foodSafety.wholeCuts.f).toBe(145);
    expect(foodSafety.wholeCuts.restMinutes).toBe(3);
    expect(foodSafety.seafood.f).toBe(145);
  });
  it("rejects missing recipes and out-of-range steps", () => {
    expect(realtimeContextSchema.safeParse({ ...context, step: 99 }).success).toBe(false);
    expect(realtimeContextSchema.safeParse({ ...context, recipeId: "missing" }).success).toBe(
      false,
    );
    expect(realtimeContextSchema.safeParse({ ...context, recipeId: null }).success).toBe(true);
  });
});
describe("Ephemeral credential endpoint", () => {
  it("returns only the ephemeral credential, never provider session extras", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      Response.json({
        value: "ek_test_credential",
        expires_at: 123456,
        session: { private: "not-forwarded" },
      }),
    );
    const response = await issueRealtimeCredential(request(), "test-key");
    expect(response.headers.get("Cache-Control")).toContain("no-store");
    expect(await response.json()).toEqual({ value: "ek_test_credential", expires_at: 123456 });
  });
  it("rejects cross-origin credential requests before contacting OpenAI", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");
    const req = new Request(request(), {
      headers: { Origin: "https://evil.example", "Content-Type": "application/json" },
    });
    expect((await issueRealtimeCredential(req, "test-key")).status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("reports a missing key without attempting inference", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");
    expect((await issueRealtimeCredential(request(), undefined)).status).toBe(503);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
