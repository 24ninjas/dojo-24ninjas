import { useCallback, useEffect, useRef, useState } from "react";
import { Minus, Pause, Pencil, Play, Plus, RotateCcw, SkipForward } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { RingCheck, useRise } from "@/components/feedback";
import { useStored } from "@/lib/storage";
import { cn } from "@/lib/utils";
import { playAlert, unlockAudio } from "./alerts";
import {
  DEFAULT_DURATIONS,
  DURATION_LIMITS,
  ROUNDS,
  addSession,
  clampDuration,
  formatClock,
  initialState,
  pause,
  phaseMs,
  remaining,
  reset,
  skip,
  start,
  tick,
  todayStats,
  withDurations,
  type Durations,
  type Session,
  type TimerEvent,
  type TimerState,
} from "./engine";
import { useWakeLock } from "./useWakeLock";
import { DEFAULT_PREFS, NS, useSessions, type FocusPrefs } from "./store";

// An end we notice more than this long after it happened (phone asleep, page reopened)
// is caught up silently rather than chiming late.
const LATE_ALERT_MS = 10_000;

const PHASE_LABEL = { focus: "Focus", break: "Break", long: "Long break" } as const;
const R = 106;
const CIRC = 2 * Math.PI * R;

export function FocusTimer() {
  const [timer, setTimer, timerReady] = useStored<TimerState>(NS, "timer", initialState());
  const [prefs, setPrefs, prefsReady] = useStored<FocusPrefs>(NS, "prefs", DEFAULT_PREFS);
  const [sessions, setSessions] = useSessions();
  const [label, setLabel] = useStored<string>(NS, "label", "");
  const [now, setNow] = useState(() => Date.now());
  // Briefly shows "Focus done" in the ring when a session ends while Dojo is open.
  const [celebrating, setCelebrating] = useState(false);

  const running = timer.status === "running";
  const screenOn = useWakeLock(running && prefs.keepAwake);

  // Advance finished phases, log sessions and alert. Runs on a short interval while
  // running, and once after load to catch up on time that passed while Dojo was closed.
  const advance = useCallback(() => {
    const t = Date.now();
    setNow(t);
    let events: TimerEvent[] = [];
    void setTimer((prev) => {
      const r = tick(prev, prefs, t);
      events = r.events;
      return r.state;
    });
    if (events.length === 0) return;
    for (const e of events) {
      if (e.type === "focusDone") void setSessions((list) => addSession(list, e, label));
    }
    const last = events[events.length - 1]!;
    if (last.type === "focusDone" && t - last.at < LATE_ALERT_MS) setCelebrating(true);
    if (prefs.alerts && t - last.at < LATE_ALERT_MS) playAlert(last.type);
  }, [setTimer, setSessions, prefs, label]);

  useEffect(() => {
    if (!celebrating) return;
    const id = setTimeout(() => setCelebrating(false), 2600);
    return () => clearTimeout(id);
  }, [celebrating]);

  const ready = timerReady && prefsReady;
  useEffect(() => {
    if (!ready) return;
    advance();
    if (!running) return;
    const id = setInterval(advance, 250);
    return () => clearInterval(id);
  }, [ready, running, advance]);

  const left = remaining(timer, now);
  const total = phaseMs(timer.phase, prefs);
  const clock = formatClock(left);
  const phaseText =
    timer.phase === "focus"
      ? `Focus · Round ${timer.round} of ${ROUNDS}`
      : PHASE_LABEL[timer.phase];

  // Show the countdown in the tab title while running.
  useEffect(() => {
    if (!running) return;
    const before = document.title;
    document.title = `${clock} · ${PHASE_LABEL[timer.phase]}`;
    return () => {
      document.title = before;
    };
  }, [running, clock, timer.phase]);

  const onPrimary = () => {
    const t = Date.now();
    if (running) {
      void setTimer((s) => pause(s, t));
    } else {
      unlockAudio();
      void setTimer((s) => start(s, t));
    }
    setNow(t);
  };

  const stats = todayStats(sessions);
  const isBreak = timer.phase !== "focus";
  const fresh = timer.status === "idle" && left === total;

  return (
    <div className="flex flex-col items-center gap-4">
      <LabelPill label={label} onChange={(v) => void setLabel(v)} />

      <div className="relative size-[236px]">
        <svg
          role="img"
          aria-label={`${phaseText}. ${Math.floor(left / 60000)} minutes ${Math.ceil(left / 1000) % 60} seconds left of ${total / 60000}`}
          width="236"
          height="236"
          viewBox="0 0 236 236"
          className="-rotate-90"
        >
          <circle
            cx="118"
            cy="118"
            r={R}
            fill="none"
            strokeWidth="10"
            className="stroke-foreground/[0.08]"
          />
          <circle
            cx="118"
            cy="118"
            r={R}
            fill="none"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={CIRC}
            strokeDashoffset={CIRC * (1 - left / total)}
            className={cn(
              isBreak ? "stroke-secondary" : "stroke-primary",
              "transition-[stroke-dashoffset] duration-300 ease-linear",
            )}
          />
        </svg>
        {celebrating && (
          <div
            role="status"
            className="fb-fade-in absolute inset-[14px] flex flex-col items-center justify-center gap-2 rounded-full bg-background text-primary-ink"
          >
            <RingCheck size={64} />
            <p className="font-heading text-xl font-bold">Focus done</p>
            <p className="text-xs leading-4 tracking-[0.1em] text-foreground/60 uppercase">
              Time for a break
            </p>
          </div>
        )}
        <div
          className={cn(
            "absolute inset-0 flex flex-col items-center justify-center gap-1.5",
            celebrating && "invisible",
          )}
          aria-hidden
        >
          <div className="font-heading text-[58px] leading-none font-bold tracking-[-0.03em] tabular-nums">
            {clock}
          </div>
          <div className="text-xs leading-4 tracking-[0.1em] text-foreground/60 uppercase">
            {phaseText}
          </div>
        </div>
      </div>

      <RoundDots round={timer.round} phase={timer.phase} />

      <div className="flex items-center gap-5">
        <button
          type="button"
          aria-label={fresh ? "Start over from round 1" : "Reset"}
          onClick={() => void setTimer((s) => reset(s, prefs))}
          className="flex size-[52px] items-center justify-center rounded-full border border-border text-foreground/70 active:bg-muted"
        >
          <RotateCcw size={20} strokeWidth={2} aria-hidden />
        </button>
        <button
          type="button"
          onClick={onPrimary}
          className={cn(
            "inline-flex h-14 min-w-[150px] items-center justify-center gap-2.5 rounded-full px-8 text-base font-semibold text-white active:opacity-90",
            isBreak ? "bg-secondary" : "bg-primary",
          )}
        >
          {running ? (
            <Pause size={18} fill="currentColor" strokeWidth={0} aria-hidden />
          ) : (
            <Play size={18} fill="currentColor" strokeWidth={0} aria-hidden />
          )}
          {running ? "Pause" : timer.status === "paused" ? "Resume" : "Start"}
        </button>
        <button
          type="button"
          aria-label={isBreak ? "Skip break" : "Skip to break"}
          onClick={() => {
            const t = Date.now();
            void setTimer((s) => skip(s, prefs, t));
            setNow(t);
          }}
          className="flex size-[52px] items-center justify-center rounded-full border border-border text-foreground/70 active:bg-muted"
        >
          <SkipForward size={20} strokeWidth={2} aria-hidden />
        </button>
      </div>

      <DurationGrid
        prefs={prefs}
        disabled={timer.status !== "idle"}
        onChange={(d) => {
          void setPrefs((p) => ({ ...p, ...d }));
          void setTimer((s) => withDurations(s, { ...prefs, ...d }));
        }}
      />

      <p
        className="text-center text-xs leading-4 tracking-[0.1em] text-foreground/60 uppercase"
        aria-live="polite"
      >
        Today · {stats.count} session{stats.count === 1 ? "" : "s"} · {stats.minutes} min
        {running && screenOn && " · screen stays on"}
      </p>
    </div>
  );
}

function RoundDots({ round, phase }: { round: number; phase: TimerState["phase"] }) {
  // A focus round counts as done once its break has started.
  const done = phase === "focus" ? round - 1 : round;
  const popKey = useRise(done);
  return (
    <div role="img" aria-label={`Round ${round} of ${ROUNDS}`} className="flex gap-2.5">
      {Array.from({ length: ROUNDS }, (_, i) => (
        <span
          key={i === done - 1 ? `${i}-${popKey}` : i}
          className={cn(
            "size-2.5 rounded-full",
            popKey > 0 && i === done - 1 && "fb-pop",
            i < done
              ? "bg-primary"
              : i === done && phase === "focus"
                ? "border-2 border-primary"
                : "border-2 border-input",
          )}
        />
      ))}
    </div>
  );
}

function LabelPill({ label, onChange }: { label: string; onChange: (v: string) => void }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(label);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);

  const save = () => {
    onChange(draft.trim().slice(0, 60));
    setEditing(false);
  };

  if (editing) {
    return (
      <form
        className="w-full"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <label htmlFor="focus-label" className="sr-only">
          What are you working on?
        </label>
        <input
          id="focus-label"
          ref={inputRef}
          value={draft}
          maxLength={60}
          enterKeyHint="done"
          placeholder="e.g. DSA · arrays practice"
          onChange={(e) => setDraft(e.target.value)}
          onBlur={save}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setDraft(label);
              setEditing(false);
            }
          }}
          className="h-11 w-full rounded-full border border-input bg-transparent px-4 text-center text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </form>
    );
  }

  return (
    <button
      type="button"
      onClick={() => {
        setDraft(label);
        setEditing(true);
      }}
      className="inline-flex h-11 max-w-full items-center gap-2 rounded-full border border-border px-4 text-sm font-medium text-foreground/80 active:bg-muted"
    >
      {label ? (
        <span className="truncate">
          <span className="text-foreground/60">Working on</span> {label}
        </span>
      ) : (
        <span className="text-foreground/60">What are you working on?</span>
      )}
      <Pencil size={15} strokeWidth={2} aria-hidden className="shrink-0" />
      <span className="sr-only">Edit</span>
    </button>
  );
}

const CELLS: { key: keyof Durations; label: string }[] = [
  { key: "focusMin", label: "Focus" },
  { key: "breakMin", label: "Break" },
  { key: "longMin", label: "Long break" },
];

function DurationGrid({
  prefs,
  disabled,
  onChange,
}: {
  prefs: Durations;
  disabled: boolean;
  onChange: (d: Partial<Durations>) => void;
}) {
  const [editing, setEditing] = useState<keyof Durations | null>(null);
  const [value, setValue] = useState(0);
  const cell = CELLS.find((c) => c.key === editing);

  return (
    <>
      <div className="grid w-full grid-cols-3 gap-px overflow-hidden rounded-2xl border border-border bg-border">
        {CELLS.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            disabled={disabled}
            aria-label={`${label}: ${prefs[key]} minutes. Change`}
            onClick={() => {
              setValue(prefs[key]);
              setEditing(key);
            }}
            className="flex min-h-14 flex-col items-center gap-0.5 bg-background py-2.5 active:bg-muted disabled:text-foreground/45 disabled:active:bg-background"
          >
            <span className="font-heading text-lg font-semibold">{prefs[key]} min</span>
            <span className="text-xs opacity-60">{label}</span>
          </button>
        ))}
      </div>
      {disabled && (
        <p className="-mt-2 text-xs text-foreground/60">Reset the timer to change times</p>
      )}

      <AlertDialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <AlertDialogContent className="w-[calc(100%-2rem)] max-w-md rounded-[20px]">
          <AlertDialogHeader className="text-left">
            <AlertDialogTitle>{cell?.label} length</AlertDialogTitle>
            <AlertDialogDescription>
              {editing &&
                `Between ${DURATION_LIMITS[editing][0]} and ${DURATION_LIMITS[editing][1]} minutes.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {editing && (
            <div className="flex items-center justify-center gap-6">
              <button
                type="button"
                aria-label="Less"
                onClick={() =>
                  setValue((v) => clampDuration(editing, v - (editing === "breakMin" ? 1 : 5)))
                }
                className="flex size-12 items-center justify-center rounded-full border border-input active:bg-muted"
              >
                <Minus size={20} strokeWidth={2} aria-hidden />
              </button>
              <output
                aria-live="polite"
                className="w-28 text-center font-heading text-4xl font-bold tabular-nums"
              >
                {value} min
              </output>
              <button
                type="button"
                aria-label="More"
                onClick={() =>
                  setValue((v) => clampDuration(editing, v + (editing === "breakMin" ? 1 : 5)))
                }
                className="flex size-12 items-center justify-center rounded-full border border-input active:bg-muted"
              >
                <Plus size={20} strokeWidth={2} aria-hidden />
              </button>
            </div>
          )}
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel className="mt-0">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => editing && onChange({ [editing]: value })}>
              Save
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
