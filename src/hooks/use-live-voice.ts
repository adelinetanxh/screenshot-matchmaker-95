import { useCallback, useEffect, useRef, useState } from "react";
import { z } from "zod";
import {
  cookingInstructions,
  realtimeEventSchema,
  type CookingTool,
  cookingToolSchema,
  type RealtimeContext,
  type RealtimeEvent,
} from "@/lib/realtime";
export type LiveEvent = {
  type: string;
  itemId?: string;
  role?: "user" | "assistant";
  text?: string;
  delta?: string;
  error?: { message: string };
};
type Options = {
  context: RealtimeContext;
  onEvent: (event: LiveEvent) => void;
  onTool: (tool: CookingTool, latestUserText: string) => unknown | Promise<unknown>;
};
type Status = "idle" | "connecting" | "listening" | "speaking" | "disconnected";
const initial = {
  status: "idle" as Status,
  error: null as string | null,
  muted: false,
  playbackBlocked: false,
};
const tokenSchema = z.object({ value: z.string(), expires_at: z.number() });
export function useLiveVoice(options: Options) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const latest = useRef(options);
  latest.current = options;
  const controller = useRef<ReturnType<typeof createRealtimeVoice> | null>(null);
  const mounted = useRef(false);
  const [state, setState] = useState(initial);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      controller.current?.stop();
      controller.current = null;
    };
  }, []);
  const start = useCallback(() => {
    if (controller.current || !mounted.current) return;
    const audio = audioRef.current;
    if (!audio) return;
    const call = createRealtimeVoice({
      audio,
      getOptions: () => latest.current,
      onState: (patch) => {
        if (mounted.current) setState((previous) => ({ ...previous, ...patch }));
      },
      onClose: () => {
        if (controller.current === call) controller.current = null;
      },
    });
    controller.current = call;
    setState({ ...initial, status: "connecting" });
    void call.start();
  }, []);
  const stop = useCallback(() => controller.current?.stop(), []);
  const setMuted = useCallback((muted: boolean) => controller.current?.setMuted(muted), []);
  const resumePlayback = useCallback(() => {
    void controller.current?.resumePlayback();
  }, []);
  return {
    ...state,
    audioRef,
    start,
    stop,
    setMuted,
    resumePlayback,
    sendContext: (_recipeId: string, _step: number) => controller.current?.updateContext(),
    repeat: () =>
      controller.current?.ask(
        "Please repeat the current cooking instruction without changing the step.",
      ),
    sendText: (text: string) => controller.current?.ask(text),
    interrupt: () => controller.current?.interrupt(),
  };
}
function createRealtimeVoice(options: {
  audio: HTMLAudioElement;
  getOptions: () => Options;
  onState: (patch: Partial<typeof initial>) => void;
  onClose: () => void;
}) {
  let stopped = false;
  let peer: RTCPeerConnection | undefined;
  let channel: RTCDataChannel | undefined;
  let mic: MediaStream | undefined;
  let started = false;
  let sessionReady = false;
  let responseActive = false;
  let latestUserText = "";
  let currentInputId: string | null = null;
  let inputTurn = 0;
  let greeted = false;
  let deadline: ReturnType<typeof setTimeout> | undefined;
  let disconnectDeadline: ReturnType<typeof setTimeout> | undefined;
  const abort = new AbortController();
  const completedCalls = new Set<string>();
  const executedActions = new Set<string>();
  const inputTexts = new Map<string, string>();
  const outputTexts = new Map<string, string>();
  const emit = (event: LiveEvent) => {
    if (!stopped) options.getOptions().onEvent(event);
  };
  function send(event: object) {
    if (stopped || channel?.readyState !== "open") return false;
    channel.send(JSON.stringify(event));
    return true;
  }
  function stop() {
    if (stopped) return;
    if (responseActive) send({ type: "response.cancel" });
    stopped = true;
    abort.abort();
    clearTimeout(deadline);
    clearTimeout(disconnectDeadline);
    mic?.getTracks().forEach((t) => t.stop());
    options.audio.pause();
    options.audio.srcObject = null;
    channel?.close();
    peer?.close();
    window.removeEventListener("pagehide", stop);
    window.removeEventListener("offline", offline);
    options.onState({ status: "disconnected", muted: false, playbackBlocked: false });
    options.onClose();
  }
  function fail(message: string) {
    if (stopped) return;
    options.onState({ error: message });
    stop();
  }
  function offline() {
    fail(
      "Your network disconnected. Reconnect and start a new voice session, or type your question below.",
    );
  }
  async function resumePlayback() {
    if (stopped || !options.audio.srcObject) return;
    try {
      await options.audio.play();
      if (!stopped) options.onState({ playbackBlocked: false });
    } catch {
      if (!stopped) options.onState({ playbackBlocked: true });
    }
  }
  function interrupt() {
    if (responseActive) send({ type: "response.cancel" });
    send({ type: "output_audio_buffer.clear" });
    responseActive = false;
    options.onState({ status: "listening" });
  }
  function setMuted(value: boolean) {
    if (stopped) return;
    mic?.getAudioTracks().forEach((t) => {
      t.enabled = !value;
    });
    if (value) interrupt();
    options.onState({ muted: value });
  }
  function updateContext() {
    send({
      type: "session.update",
      session: {
        type: "realtime",
        instructions: cookingInstructions(options.getOptions().context),
      },
    });
  }
  function ask(text: string) {
    if (!started || stopped) return false;
    interrupt();
    latestUserText = text;
    currentInputId = null;
    inputTurn++;
    send({
      type: "conversation.item.create",
      item: { type: "message", role: "user", content: [{ type: "input_text", text }] },
    });
    send({ type: "response.create" });
    return true;
  }
  function activate() {
    if (
      stopped ||
      !sessionReady ||
      peer?.connectionState !== "connected" ||
      channel?.readyState !== "open"
    )
      return;
    clearTimeout(deadline);
    if (started) return;
    started = true;
    options.onState({ status: "listening" });
    if (!greeted) {
      greeted = true;
      const history = options.getOptions().context.history;
      for (const item of history)
        send({
          type: "conversation.item.create",
          item: {
            type: "message",
            role: item.role,
            content: [
              { type: item.role === "user" ? "input_text" : "output_text", text: item.content },
            ],
          },
        });
      updateContext();
      send({
        type: "response.create",
        response: {
          instructions:
            cookingInstructions(options.getOptions().context) + "\nNow briefly greet the cook using the current recipe and step. Ask if they are ready. Do not advance a step or call a tool during the greeting.",
        },
      });
    }
  }
  async function handleTools(event: RealtimeEvent) {
    if (event.response?.status !== "completed") return;
    const calls = event.response.output?.filter((item) => item.type === "function_call") ?? [];
    if (!calls.length) return;
    const turn = inputTurn;
    // Transcription can arrive after the model's function call. Wait briefly for that turn, without executing unconfirmed changes.
    if (!latestUserText) await new Promise<void>((resolve) => setTimeout(resolve, 1200));
    for (const call of calls) {
      if (stopped) return;
      const id = call.call_id;
      if (!id || completedCalls.has(id)) continue;
      completedCalls.add(id);
      let result: unknown;
      try {
        const args: unknown = JSON.parse(call.arguments ?? "{}");
        const tool = cookingToolSchema.parse({ name: call.name, args });
        const actionId = `${turn}:${tool.name}`;
        if (turn !== inputTurn)
          result = { error: "The user interrupted. Ask for the current request again." };
        else if (executedActions.has(actionId))
          result = {
            status: "already_executed",
            message: "This action already completed for this user request. Do not repeat it.",
          };
        else {
          result = await options.getOptions().onTool(tool, latestUserText);
          if (
            result &&
            typeof result === "object" &&
            "status" in result &&
            result.status === "success" &&
            tool.name !== "repeat_step"
          )
            executedActions.add(actionId);
        }
      } catch {
        result = { error: "Invalid cooking tool request. Ask the cook to clarify." };
      }
      if (stopped) return;
      send({
        type: "conversation.item.create",
        item: { type: "function_call_output", call_id: id, output: JSON.stringify(result) },
      });
    }
    updateContext();
    if (!stopped && turn === inputTurn) send({ type: "response.create" });
  }
  function handleEvent(event: RealtimeEvent) {
    if (stopped) return;
    if (event.type === "session.created" || event.type === "session.updated") {
      sessionReady = true;
      activate();
    }
    if (event.type === "input_audio_buffer.speech_started") {
      inputTurn++;
      currentInputId = event.item_id ?? null;
      latestUserText = "";
      options.onState({ status: "listening" });
    }
    if (event.type === "output_audio_buffer.started") options.onState({ status: "speaking" });
    if (
      event.type === "output_audio_buffer.stopped" ||
      event.type === "output_audio_buffer.cleared"
    )
      options.onState({ status: "listening" });
    if (event.type === "response.created") responseActive = true;
    const id = event.item_id ?? event.response_id ?? "current";
    if (event.type === "conversation.item.input_audio_transcription.delta") {
      const text = (inputTexts.get(id) ?? "") + (event.delta ?? "");
      inputTexts.set(id, text);
      if (currentInputId === null || currentInputId === id) latestUserText = text;
      emit({ type: "app.transcript", itemId: id, role: "user", text });
    }
    if (event.type === "conversation.item.input_audio_transcription.completed") {
      const text = event.transcript ?? inputTexts.get(id) ?? "";
      inputTexts.set(id, text);
      if (currentInputId === null || currentInputId === id) latestUserText = text;
      emit({ type: "app.transcript", itemId: id, role: "user", text });
    }
    if (
      event.type === "response.output_audio_transcript.delta" ||
      event.type === "response.audio_transcript.delta" ||
      event.type === "response.output_text.delta"
    ) {
      const text = (outputTexts.get(id) ?? "") + (event.delta ?? "");
      outputTexts.set(id, text);
      emit({ type: "app.transcript", itemId: id, role: "assistant", text });
    }
    if (
      event.type === "response.output_audio_transcript.done" ||
      event.type === "response.audio_transcript.done"
    ) {
      emit({
        type: "app.transcript",
        itemId: id,
        role: "assistant",
        text: event.transcript ?? outputTexts.get(id) ?? "",
      });
    }
    if (event.type === "conversation.item.input_audio_transcription.failed")
      options.onState({
        error: "Speech transcription is unavailable. You can keep speaking or type below.",
      });
    if (event.type === "response.done") {
      responseActive = false;
      void handleTools(event).catch(() =>
        options.onState({
          error: "A cooking action could not complete. Your recipe has not advanced.",
        }),
      );
      if (event.response?.status === "failed")
        options.onState({ error: "OpenAI could not answer this turn. Try again or type below." });
    }
    if (event.type === "error") {
      const code = event.error?.code ?? "";
      if (
        code === "response_cancel_not_active" ||
        code === "conversation_already_has_active_response"
      )
        return;
      const message =
        code.includes("quota") || code.includes("rate_limit")
          ? "Your OpenAI usage limit has been reached. Check billing and try again."
          : "OpenAI could not process this voice request. Please try again or type below.";
      options.onState({ error: message });
      if (code.includes("quota") || code.includes("session_expired")) stop();
    }
  }
  async function start() {
    window.addEventListener("pagehide", stop);
    window.addEventListener("offline", offline);
    deadline = setTimeout(
      () => fail("Voice connection timed out. Check your network and start a new session."),
      45000,
    );
    try {
      if (!navigator.mediaDevices?.getUserMedia)
        throw new Error(
          "Microphone access requires HTTPS and a supported browser. You can type your question below.",
        );
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      if (stopped) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      mic = stream;
      const connection = new RTCPeerConnection();
      peer = connection;
      for (const track of stream.getAudioTracks()) {
        connection.addTrack(track, stream);
        track.addEventListener("ended", () =>
          fail("Your microphone disconnected. Reconnect it and start again."),
        );
      }
      connection.addEventListener("track", (event) => {
        if (stopped) return;
        options.audio.srcObject = event.streams[0] ?? new MediaStream([event.track]);
        void resumePlayback();
      });
      connection.addEventListener("connectionstatechange", () => {
        if (stopped) return;
        if (connection.connectionState === "failed" || connection.connectionState === "closed")
          fail("Voice connection was lost. Start again, or type your question below.");
        else if (connection.connectionState === "disconnected") {
          clearTimeout(disconnectDeadline);
          disconnectDeadline = setTimeout(
            () => fail("The voice network disconnected. Start a new session."),
            8000,
          );
        } else if (connection.connectionState === "connected") {
          clearTimeout(disconnectDeadline);
          activate();
        }
      });
      channel = connection.createDataChannel("oai-events");
      channel.addEventListener("open", activate);
      channel.addEventListener("close", () => {
        if (!stopped) fail("The voice session ended. Start again to continue.");
      });
      channel.addEventListener("error", () =>
        fail("The voice event connection failed. Please start again."),
      );
      channel.addEventListener("message", (event) => {
        try {
          const parsed = realtimeEventSchema.safeParse(JSON.parse(String(event.data)));
          if (parsed.success) handleEvent(parsed.data);
        } catch {
          options.onState({
            error: "An unreadable voice event was received. You can continue or reconnect.",
          });
        }
      });
      const offer = await connection.createOffer();
      await connection.setLocalDescription(offer);
      const tokenResponse = await fetch("/api/realtime-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(options.getOptions().context),
        signal: abort.signal,
      });
      if (!tokenResponse.ok) {
        const body: unknown = await tokenResponse.json();
        const parsed = z.object({ error: z.string() }).safeParse(body);
        throw new Error(
          parsed.success ? parsed.data.error : "Your voice session could not be started.",
        );
      }
      const credential = tokenSchema.parse(await tokenResponse.json());
      if (stopped) return;
      const answer = await fetch("https://api.openai.com/v1/realtime/calls", {
        method: "POST",
        headers: { Authorization: `Bearer ${credential.value}`, "Content-Type": "application/sdp" },
        body: connection.localDescription?.sdp ?? offer.sdp ?? "",
        signal: abort.signal,
      });
      if (!answer.ok)
        throw new Error(
          answer.status === 429
            ? "Your OpenAI account has reached a rate or usage limit."
            : "OpenAI rejected the voice connection. Check your account access and try again.",
        );
      const sdp = await answer.text();
      if (stopped) return;
      await connection.setRemoteDescription({ type: "answer", sdp });
      activate();
    } catch (error) {
      if (stopped) return;
      const name = error instanceof Error ? error.name : "";
      fail(
        name === "NotAllowedError"
          ? "Microphone permission was denied. Allow access in your browser, or type below."
          : name === "NotFoundError"
            ? "No microphone was found. Connect one, or type below."
            : name === "NotReadableError"
              ? "Your microphone is busy. Close other apps using it, or type below."
              : error instanceof Error
                ? error.message
                : "Voice startup failed. Please try again.",
      );
    }
  }
  return { start, stop, setMuted, resumePlayback, updateContext, ask, interrupt };
}
