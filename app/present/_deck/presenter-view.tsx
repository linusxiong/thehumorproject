"use client";

import { ArrowRotateLeft, ChevronLeft, ChevronRight, Play } from "@gravity-ui/icons";
import { Button } from "@heroui/react";
import { useEffect, useMemo, useState } from "react";
import { ScriptText, TimerPill, TimingLine } from "./script-view";
import { useDeckChannel, useElapsed, useKeyActions, type DeckCommand, type DeckState } from "./sync";
import { deckTiming } from "./timing";
import type { Deck } from "./types";
import { devIndicatorRoom } from "./visuals";

// The presenter window (opened from the deck with window.open): script, timer, and back/next for a second
// screen. It holds no state of its own; it mirrors the deck window over a BroadcastChannel and sends commands.
export function PresenterView({ deck }: { deck: Deck }) {
  const { slides } = deck;
  const timing = useMemo(() => deckTiming(slides.map((slide) => slide.script)), [slides]);
  const [state, setState] = useState<DeckState | null>(null);
  const post = useDeckChannel(deck.id, (message) => {
    if (message.type === "state") setState(message.state);
  });
  const elapsed = useElapsed(state?.startedAt ?? null);

  // Ask the deck window for its current state once the channel is open.
  useEffect(() => {
    post({ type: "hello" });
  }, [post]);

  const send = (command: DeckCommand) => post({ type: "command", command });

  // The same keys as the deck, so a clicker works while this window has focus.
  useKeyActions((action) => {
    if (!state) return false;
    if (action === "next" || action === "prev") send({ action });
    else if (action === "first") send({ action: "go", index: 0 });
    else if (action === "last") send({ action: "go", index: slides.length - 1 });
    else if (action === "timer-reset") send({ action: "timer-reset" });
    else if (typeof action === "object" && action.go < slides.length) send({ action: "go", index: action.go });
    else return false;
    return true;
  });

  if (!state) {
    return (
      <main id="main" className="grid h-dvh place-items-center bg-background p-8 text-center text-foreground">
        <div className="flex max-w-md flex-col gap-2">
          <h1 className="text-xl font-semibold">Presenter window</h1>
          <p className="text-muted">Waiting for the deck. Keep {deck.title} open in the other window.</p>
        </div>
      </main>
    );
  }

  const index = Math.min(state.index, slides.length - 1);
  const slide = slides[index];
  const next = slides[index + 1];

  return (
    <main id="main" className="flex h-dvh flex-col bg-background text-foreground">
      <header className="flex items-center gap-3 border-b border-separator px-6 py-3">
        <div className="flex min-w-0 flex-col">
          <p className="text-sm text-muted">
            Slide {index + 1} of {slides.length}
          </p>
          <h1 className="truncate text-xl font-semibold">{slide.title}</h1>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <TimerPill elapsed={elapsed} large />
          {state.startedAt === null ? (
            <Button size="sm" variant="secondary" onPress={() => send({ action: "timer-start" })}>
              <Play aria-hidden className="size-4" />
              Start timer
            </Button>
          ) : (
            <Button size="sm" variant="ghost" onPress={() => send({ action: "timer-reset" })}>
              <ArrowRotateLeft aria-hidden className="size-4" />
              Reset (T)
            </Button>
          )}
        </div>
      </header>
      <section aria-label="Speaker script" className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
        <ScriptText script={slide.script} className="text-[26px] leading-[1.6]" />
      </section>
      <footer className={`flex flex-col gap-3 border-t border-separator py-4 pr-6 ${devIndicatorRoom("pl-6")}`}>
        <div className="flex flex-col gap-1">
          <TimingLine label="This slide" timing={timing.slides[index]} />
          <TimingLine label="Whole deck" timing={timing} />
          <p className="flex justify-between gap-3 text-sm">
            <span className="text-muted">Next</span>
            <span className="truncate font-medium">{next ? next.title : "End of the deck"}</span>
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Button size="lg" variant="secondary" isDisabled={index === 0} onPress={() => send({ action: "prev" })}>
            <ChevronLeft aria-hidden className="size-5" />
            Back
          </Button>
          <Button size="lg" isDisabled={!next} onPress={() => send({ action: "next" })}>
            Next
            <ChevronRight aria-hidden className="size-5" />
          </Button>
        </div>
      </footer>
    </main>
  );
}
