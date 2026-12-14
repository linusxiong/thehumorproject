"use client";

import { formatClock, scriptParts, targetSeconds, timerTone, type SlideTiming } from "./timing";

// The read-aloud text: spoken words in large, comfortable type, and [stage directions] set apart in the accent color.
export function ScriptText({ script, className = "" }: { script: string; className?: string }) {
  return (
    <div className={`flex flex-col gap-[0.8em] ${className}`}>
      {script.split(/\n\s*\n/).map((paragraph, index) => (
        <p key={index}>
          {scriptParts(paragraph).map((part, partIndex) =>
            part.direction ? (
              <span key={partIndex} className="rounded-md bg-accent-soft px-1.5 py-0.5 text-[0.8em] font-medium text-accent-soft-foreground">
                {part.text}
              </span>
            ) : (
              part.text
            ),
          )}
        </p>
      ))}
    </div>
  );
}

const toneClasses = {
  normal: "bg-default text-default-foreground",
  warning: "bg-warning-soft text-warning-soft-foreground",
  danger: "bg-danger-soft text-danger-soft-foreground",
};

// Elapsed time against the 3:00 target: normal until 3:00, warning until 3:45, danger after that.
export function TimerPill({ elapsed, large = false }: { elapsed: number; large?: boolean }) {
  const tone = timerTone(elapsed);
  return (
    <span
      role="timer"
      aria-label={`Elapsed ${formatClock(elapsed)} of ${formatClock(targetSeconds)}${tone === "normal" ? "" : tone === "warning" ? ", over the target" : ", near the limit"}`}
      className={`inline-flex items-baseline gap-1 rounded-full font-medium tabular-nums ${toneClasses[tone]} ${large ? "px-4 py-1.5 text-2xl" : "px-3 py-1 text-sm"}`}
    >
      {formatClock(elapsed)}
      <span className="opacity-60">/ {formatClock(targetSeconds)}</span>
    </span>
  );
}

// "47 words · about 0:22" for one slide, and the same for the whole deck.
export function TimingLine({ label, timing }: { label: string; timing: SlideTiming }) {
  return (
    <p className="flex justify-between gap-3 text-sm">
      <span className="text-muted">{label}</span>
      <span className="font-medium tabular-nums">
        {timing.words} words · about {formatClock(timing.seconds)}
      </span>
    </p>
  );
}
