import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  Mic,
  MicOff,
  PhoneOff,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  Send,
  ChefHat,
  Lightbulb,
  Timer,
  CheckCircle2,
  LoaderCircle,
} from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "./ui/button";
import { IngredientList } from "./ingredient-list";
import { useLiveVoice, type LiveEvent } from "@/hooks/use-live-voice";
import { askChef } from "@/lib/chef.functions";
import { moveStep, type Recipe } from "@/lib/recipes";
type Message = { role: "user" | "assistant"; content: string; start?: number; end?: number };
export function CookingSession({ recipe: r }: { recipe: Recipe }) {
  const [step, setStep] = useState(0);
  const [paused, setPaused] = useState(false);
  const [finished, setFinished] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [seconds, setSeconds] = useState(300);
  const [timerRunning, setTimerRunning] = useState(false);
  const [minutes, setMinutes] = useState(5);
  const [timerDone, setTimerDone] = useState(false);
  const deadline = useRef<number | null>(null);
  const [usage, setUsage] = useState<number | null>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const requestVersion = useRef(0);
  const ask = useServerFn(askChef);
  function onEvent(e: LiveEvent) {
    if (
      e.type === "session.input_transcript.delta" ||
      e.type === "session.output_transcript.delta"
    ) {
      const delta = e["delta"];
      if (typeof delta !== "string" || !delta) return;
      const role = e.type === "session.input_transcript.delta" ? "user" : "assistant";
      const start = typeof e["start_ms"] === "number" ? e["start_ms"] : 0;
      const end = typeof e["end_ms"] === "number" ? e["end_ms"] : start;
      setMessages((previous) => {
        const next = [...previous];
        let index = -1;
        for (let i = next.length - 1; i >= 0; i--) {
          const m = next[i];
          if (
            m &&
            m.role === role &&
            m.start !== undefined &&
            m.end !== undefined &&
            start <= m.end + 1200 &&
            end >= m.start
          ) {
            index = i;
            break;
          }
        }
        if (index < 0) {
          next.push({ role, content: delta, start, end });
          return next;
        }
        const row = next[index];
        if (!row) return previous;
        next[index] = {
          ...row,
          content: row.content + delta,
          start: Math.min(row.start ?? start, start),
          end: Math.max(row.end ?? end, end),
        };
        return next;
      });
    }
    if (e.type === "app.cooking.step") {
      const plan = e["plan"];
      if (
        plan &&
        typeof plan === "object" &&
        "step" in plan &&
        typeof plan.step === "number" &&
        Number.isInteger(plan.step) &&
        plan.step >= 0 &&
        plan.step < r.steps.length
      ) {
        setStep(plan.step);
        setFinished(false);
      }
    }
    if (e.type === "session.usage.updated" || e.type === "session.closed") {
      if (typeof e.usage?.seconds === "number") setUsage(Math.max(15, e.usage.seconds));
    }
    if (e.type === "gateway.session.created") setUsage(15);
    if (e.type === "app.greeting.error")
      setError(
        e.error?.message ??
          "The opening greeting could not be confirmed. You can ask your chef a question.",
      );
  }
  const voice = useLiveVoice({
    url: `/api/live?recipe=${encodeURIComponent(r.id)}&step=${step}`,
    onEvent,
  });
  const active = voice.status === "connected";
  const canStart = voice.status === "idle" || voice.status === "closed";
  const current = r.steps[step];
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [messages, loading]);
  useEffect(
    () => () => {
      requestVersion.current++;
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    },
    [],
  );
  useEffect(() => {
    if (!timerRunning) return;
    deadline.current = Date.now() + seconds * 1000;
    const interval = setInterval(() => {
      if (deadline.current === null) return;
      const left = Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000));
      setSeconds(left);
      if (left === 0) {
        setTimerRunning(false);
        setTimerDone(true);
      }
    }, 250);
    return () => clearInterval(interval);
    // The remaining value is captured when the timer starts; ticks must not reset its deadline.
  }, [timerRunning]);
  if (!current) return null;
  function changeStep(direction: "next" | "previous") {
    const next = moveStep(step, direction, r.steps.length, true);
    setStep(next);
    setFinished(false);
    voice.sendContext(r.id, next);
  }
  function repeat() {
    if (active) voice.repeat();
    else {
      setMessages((prev) => [...prev, { role: "assistant", content: current?.instruction ?? "" }]);
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(current?.instruction ?? "");
        utterance.rate = 0.9;
        window.speechSynthesis.speak(utterance);
      }
    }
  }
  function togglePause() {
    const next = !paused;
    setPaused(next);
    if (active) {
      voice.setMuted(next);
      if (next) voice.audioRef.current?.pause();
      else voice.resumePlayback();
    }
    if (next && timerRunning) setTimerRunning(false);
    if (next && "speechSynthesis" in window) window.speechSynthesis.cancel();
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const text = question.trim();
    if (!text || loading) return;
    const version = ++requestVersion.current;
    setLoading(true);
    setError(null);
    const history = messages.slice(-16).map(({ role, content }) => ({ role, content }));
    setMessages((prev) => [...prev, { role: "user", content: text }]);
    setQuestion("");
    try {
      const result = await ask({ data: { recipeId: r.id, step, question: text, history } });
      if (requestVersion.current !== version) return;
      if (result.answer)
        setMessages((prev) => [...prev, { role: "assistant", content: result.answer }]);
      else {
        setError(result.error);
        setQuestion(text);
      }
    } catch {
      if (requestVersion.current !== version) return;
      setError(
        "Your chef couldn’t connect. Please try again, or keep cooking with the written steps.",
      );
      setQuestion(text);
    } finally {
      if (requestVersion.current === version) setLoading(false);
    }
  }
  function setTimer(value: number) {
    setTimerRunning(false);
    setSeconds(value);
    setMinutes(Math.max(1, Math.round(value / 60)));
    setTimerDone(false);
  }
  function end() {
    voice.stop();
    setPaused(false);
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  }
  return (
    <main className="page-width cook-page">
      <Link to="/recipe/$recipeId" params={{ recipeId: r.id }} className="back-link">
        <ArrowLeft size={15} />
        Back to recipe
      </Link>
      <div className="cook-title-row">
        <div>
          <h1>{r.title}</h1>
          <p>Your kitchen, one step at a time.</p>
        </div>
        <span className="eyebrow">
          <ChefHat size={16} />
          Cooking with CookMate
        </span>
      </div>
      <div className="cooking-layout">
        <div>
          <section className="step-workspace">
            <img className="cooking-image" src={r.image} alt={r.title} />
            {finished ? (
              <div className="completed">
                <CheckCircle2 />
                <h2>You made it!</h2>
                <p>{r.title}, made by you. Enjoy every bite.</p>
                <Button
                  variant="outline"
                  onClick={() => {
                    setFinished(false);
                    setStep(0);
                  }}
                >
                  <RotateCcw />
                  Cook it again
                </Button>
              </div>
            ) : (
              <div className="current-step">
                <div className="flex justify-between items-center">
                  <span className="eyebrow">
                    Step {step + 1} of {r.steps.length}
                  </span>
                  {paused && <span className="text-xs text-muted-foreground">Paused</span>}
                </div>
                <div
                  className="progress-track"
                  aria-label={`Step ${step + 1} of ${r.steps.length}`}
                >
                  {r.steps.map((s, i) => (
                    <span key={s.title} className={i <= step ? "done" : ""} />
                  ))}
                </div>
                <h2>{current.title}</h2>
                <p>{current.instruction}</p>
                <div className="tip">
                  <Lightbulb />
                  {current.tip}
                </div>
                <div className="step-controls">
                  <Button
                    variant="outline"
                    disabled={step === 0 || paused}
                    onClick={() => changeStep("previous")}
                  >
                    <ArrowLeft />
                    Previous step
                  </Button>
                  {step < r.steps.length - 1 ? (
                    <Button disabled={paused} onClick={() => changeStep("next")}>
                      Next step
                      <ArrowRight />
                    </Button>
                  ) : (
                    <Button
                      disabled={paused}
                      onClick={() => {
                        setFinished(true);
                        end();
                        setTimerRunning(false);
                      }}
                    >
                      <CheckCircle2 />
                      Finish cooking
                    </Button>
                  )}
                </div>
                <div className="step-tools">
                  <Button variant="ghost" size="sm" disabled={paused} onClick={repeat}>
                    <Volume2 />
                    Repeat instruction
                  </Button>
                  <Button variant="ghost" size="sm" onClick={togglePause}>
                    {paused ? <Play /> : <Pause />}
                    {paused ? "Resume" : "Pause"}
                  </Button>
                </div>
              </div>
            )}
          </section>
          <section className="timer-panel" aria-label="Cooking timer">
            <span className="timer-label">
              <Timer className="text-primary" size={19} />
              Cooking timer
            </span>
            <span className="timer-display" role="timer">
              {String(Math.floor(seconds / 60)).padStart(2, "0")}:
              {String(seconds % 60).padStart(2, "0")}
            </span>
            <div className="flex items-center gap-2">
              <input
                className="timer-edit"
                aria-label="Timer minutes"
                type="number"
                min={1}
                max={180}
                value={minutes}
                disabled={timerRunning}
                onChange={(e) => {
                  const n = Math.max(1, Math.min(180, Number(e.target.value) || 1));
                  setMinutes(n);
                  setTimer(n * 60);
                }}
              />
              <span className="text-xs text-muted-foreground">min</span>
              <Button
                variant="outline"
                size="icon"
                title={timerRunning ? "Pause timer" : "Start timer"}
                aria-label={timerRunning ? "Pause timer" : "Start timer"}
                disabled={!seconds}
                onClick={() => {
                  setTimerDone(false);
                  setTimerRunning(!timerRunning);
                }}
              >
                {timerRunning ? <Pause /> : <Play />}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                title="Reset timer"
                aria-label="Reset timer"
                onClick={() => setTimer(minutes * 60)}
              >
                <RotateCcw />
              </Button>
            </div>
            {current.timer && !timerRunning && (
              <Button variant="link" size="sm" onClick={() => setTimer(current.timer ?? 300)}>
                Use step timer ({Math.round(current.timer / 60)} min)
              </Button>
            )}
            {timerDone && (
              <p role="alert" className="w-full text-sm text-primary font-medium">
                Time’s up! Check your food before moving on.
              </p>
            )}
          </section>
        </div>
        <section className="chef-workspace">
          <div className="chef-title">
            <h2>Your AI chef</h2>
            <span className="status-label" role="status">
              <span className={`status-dot ${active ? "connected" : ""}`} />
              {paused
                ? "Paused"
                : voice.status === "connected"
                  ? "Connected"
                  : voice.status === "connecting"
                    ? "Connecting…"
                    : voice.status === "stopping"
                      ? "Ending…"
                      : "Ready when you are"}
            </span>
          </div>
          <div className="voice-center">
            <Button
              className={`mic-button ${active && !paused ? "listening" : ""}`}
              variant="ghost"
              aria-label={
                canStart
                  ? "Start voice assistant"
                  : voice.muted
                    ? "Unmute microphone"
                    : "Mute microphone"
              }
              disabled={voice.status === "connecting" || voice.status === "stopping"}
              onClick={() => {
                if (canStart) {
                  setPaused(false);
                  voice.start();
                } else voice.setMuted(!voice.muted);
              }}
            >
              {voice.status === "connecting" ? (
                <LoaderCircle className="animate-spin" />
              ) : voice.muted ? (
                <MicOff />
              ) : (
                <Mic />
              )}
            </Button>
            <p>
              {active
                ? voice.muted
                  ? "Microphone muted"
                  : "Your chef is listening"
                : "A little help, right here in your kitchen."}
            </p>
            <div className="voice-actions">
              {canStart ? (
                <Button
                  onClick={() => {
                    setPaused(false);
                    setError(null);
                    voice.start();
                  }}
                >
                  <Mic />
                  Start Voice Assistant
                </Button>
              ) : (
                <Button variant="outline" disabled={voice.status === "stopping"} onClick={end}>
                  <PhoneOff />
                  End Conversation
                </Button>
              )}
              {voice.playbackBlocked && (
                <Button variant="outline" onClick={voice.resumePlayback}>
                  <Play />
                  Play voice
                </Button>
              )}
            </div>
          </div>
          <audio
            className="chef-audio"
            ref={voice.audioRef}
            controls
            aria-label="Chef voice playback"
          />
          {(voice.error || error) && (
            <p className="error-note" role="alert">
              {voice.error || error}
            </p>
          )}
          <div className="transcript" aria-label="Cooking conversation" aria-live="polite">
            {messages.length === 0 ? (
              <div className="transcript-message">
                <strong>
                  <ChefHat size={13} />
                  CookMate
                </strong>
                <p>
                  Hi, chef! We’re making {r.title.toLowerCase()}. Start with “
                  {r.steps[0]?.title.toLowerCase()}”. I’m here if you have a question.
                </p>
              </div>
            ) : (
              messages.map((m, i) => (
                <div className={`transcript-message ${m.role === "user" ? "user" : ""}`} key={i}>
                  <strong>
                    {m.role === "assistant" ? <ChefHat size={13} /> : <Mic size={13} />}{" "}
                    {m.role === "assistant" ? "CookMate" : "You"}
                  </strong>
                  <p>{m.content}</p>
                </div>
              ))
            )}
            {loading && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <LoaderCircle size={14} className="animate-spin" />
                Your chef is thinking…
              </div>
            )}
            <div ref={bottom} />
          </div>
          <form className="chef-form" onSubmit={submit}>
            <input
              aria-label="Ask your chef"
              placeholder="Ask your chef a question..."
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              maxLength={2000}
            />
            <Button
              type="submit"
              size="icon"
              variant="ghost"
              disabled={loading || !question.trim()}
              aria-label="Send question"
              title="Send question"
            >
              <Send />
            </Button>
          </form>
          {usage !== null && (
            <p className="text-[10px] text-muted-foreground mt-3">
              Voice usage: {Math.ceil(usage)} seconds
              {voice.finalized === false ? " · Final usage unconfirmed" : ""}
            </p>
          )}
        </section>
      </div>
      <section className="cook-ingredients">
        <h2>Everything you need</h2>
        <p className="text-xs text-muted-foreground mt-2">For {r.servings} servings</p>
        <IngredientList recipe={r} />
      </section>
    </main>
  );
}
