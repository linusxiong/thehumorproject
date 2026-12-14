"use client";

// The presentation decks are English-only on purpose: they carry the script for an English-language course
// report, so unlike every other screen they have no Spanish or Chinese `Messages` (see app/locale.ts).

import "./present.css";
import {
  ArrowRotateLeft, ChevronLeft, ChevronRight, ChevronsCollapseUpRight, ChevronsExpandUpRight, Display, Play, TextAlignLeft, Xmark,
} from "@gravity-ui/icons";
import { Button, Kbd } from "@heroui/react";
import { ViewTransition, addTransitionType, startTransition, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { LiveFrame } from "./live-frame";
import { PresenterView } from "./presenter-view";
import { ScriptText, TimerPill, TimingLine } from "./script-view";
import { setScriptPanel, useDeckChannel, useElapsed, useFullscreenSupported, useKeyActions, useScriptPanel, type DeckCommand } from "./sync";
import { deckTiming } from "./timing";
import type { Deck, Slide } from "./types";
import { Reveal, Tag, devIndicatorRoom } from "./visuals";

const stage = { width: 1280, height: 720, margin: 16 };

// Slide changes run in a transition tagged with their direction; present.css animates each direction.
const directional = { "deck-forward": "deck-forward", "deck-back": "deck-back", default: "none" };

export function DeckApp({ deck, initialSlide, presenter }: { deck: Deck; initialSlide: number; presenter: boolean }) {
  return presenter ? <PresenterView deck={deck} /> : <DeckShell deck={deck} initialSlide={initialSlide} />;
}

function DeckShell({ deck, initialSlide }: { deck: Deck; initialSlide: number }) {
  const { slides } = deck;
  const last = slides.length - 1;
  const first = Math.min(Math.max(initialSlide, 0), last);
  const timing = useMemo(() => deckTiming(slides.map((slide) => slide.script)), [slides]);

  const [index, setIndex] = useState(first);
  const [visited, setVisited] = useState<number[]>([first]);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [fullscreen, setFullscreen] = useState(false);
  const [frameFocused, setFrameFocused] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const scriptOpen = useScriptPanel();
  const fullscreenSupported = useFullscreenSupported();
  const elapsed = useElapsed(startedAt);

  const rootRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  // The slide most recently asked for. Clicker presses can arrive faster than a transition commits.
  const requestedRef = useRef(first);

  function go(target: number) {
    const next = Math.min(Math.max(target, 0), last);
    const from = requestedRef.current;
    if (next === from) return;
    requestedRef.current = next;
    const now = Date.now();
    startTransition(() => {
      addTransitionType(next > from ? "deck-forward" : "deck-back");
      setIndex(next);
      setVisited((list) => (list.includes(next) ? list : [...list, next]));
      // The timer starts on the first move, unless the Start button already started it.
      setStartedAt((value) => value ?? now);
      setAnnouncement(`Slide ${next + 1} of ${slides.length}: ${slides[next].title}`);
    });
  }

  function run(command: DeckCommand) {
    if (command.action === "next") go(requestedRef.current + 1);
    else if (command.action === "prev") go(requestedRef.current - 1);
    else if (command.action === "go") go(command.index);
    else if (command.action === "timer-start") setStartedAt((value) => value ?? Date.now());
    else setStartedAt(null);
  }

  function toggleFullscreen() {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void rootRef.current?.requestFullscreen().catch(() => setNotice("Fullscreen is not available here."));
  }

  function openPresenter() {
    const url = new URL(window.location.href);
    url.search = "?presenter=1";
    const popup = window.open(url, `punchline-presenter-${deck.id}`, "popup,width=760,height=900");
    setNotice(popup ? null : "The browser blocked the presenter window. Allow pop-ups for this site and try again.");
    popup?.focus();
  }

  useKeyActions((action) => {
    if (action === "next") go(requestedRef.current + 1);
    else if (action === "prev") go(requestedRef.current - 1);
    else if (action === "first") go(0);
    else if (action === "last") go(last);
    else if (action === "script") setScriptPanel(!scriptOpen);
    else if (action === "fullscreen") {
      if (!fullscreenSupported) return false;
      toggleFullscreen();
    } else if (action === "timer-reset") setStartedAt(null);
    else if (action.go <= last) go(action.go);
    else return false;
    return true;
  });

  // The presenter window mirrors this window: answer its hello and run its commands.
  const post = useDeckChannel(deck.id, (message, reply) => {
    if (message.type === "hello") reply({ type: "state", state: { index, startedAt } });
    else if (message.type === "command") run(message.command);
  });
  useEffect(() => {
    post({ type: "state", state: { index, startedAt } });
  }, [post, index, startedAt]);

  // Keep the place in the URL (?slide=3), so a reload stays on the same slide.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("slide") === String(index + 1)) return;
    url.searchParams.set("slide", String(index + 1));
    window.history.replaceState(null, "", url);
  }, [index]);

  // Scale the 16:9 canvas to fit its area, whatever the window or projector size.
  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    const canvas = canvasRef.current;
    if (!viewport || !canvas) return;
    const fit = () => {
      const scale = Math.min(
        (viewport.clientWidth - stage.margin * 2) / stage.width,
        (viewport.clientHeight - stage.margin * 2) / stage.height,
      );
      canvas.style.setProperty("--deck-scale", String(Math.max(scale, 0.1)));
      canvas.dataset.ready = "";
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const update = () => setFullscreen(document.fullscreenElement !== null && document.fullscreenElement === rootRef.current);
    document.addEventListener("fullscreenchange", update);
    return () => document.removeEventListener("fullscreenchange", update);
  }, []);

  // While a live page has focus, keys go to that page; say so, and how to get them back.
  useEffect(() => {
    const onBlur = () => window.setTimeout(() => setFrameFocused(document.activeElement instanceof HTMLIFrameElement), 0);
    const onFocus = () => setFrameFocused(false);
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);
    return () => {
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  const slide = slides[index];
  // Live pages mount lazily (this slide and the next) and stay mounted once visited.
  const liveSlides = slides.filter((item, itemIndex) => item.live && (itemIndex === index || itemIndex === index + 1 || visited.includes(itemIndex)));

  return (
    <div ref={rootRef} className="flex h-dvh w-full flex-col overflow-hidden bg-background text-foreground">
      <h1 className="sr-only">{deck.title}</h1>
      <div className="flex min-h-0 flex-1">
        <main ref={viewportRef} id="main" aria-label="Slides" className="relative min-w-0 flex-1 overflow-hidden bg-background-secondary">
          <div ref={canvasRef} className="deck-canvas overflow-hidden rounded-[20px] bg-background shadow-surface">
            <ViewTransition key={slide.id} enter={directional} exit={directional} default="none">
              <SlideView slide={slide} number={index + 1} total={slides.length} />
            </ViewTransition>
            <ViewTransition update={directional} default="none">
              <div className="pointer-events-none absolute inset-0">
                {liveSlides.map((item) => (
                  <LiveFrame key={item.id} live={item.live!} active={item.id === slide.id} />
                ))}
              </div>
            </ViewTransition>
          </div>
        </main>
        {scriptOpen && (
          <ScriptPanel deck={deck} index={index} timing={timing} onClose={() => setScriptPanel(false)} onOpenPresenter={openPresenter} />
        )}
      </div>
      <footer className={`flex h-14 shrink-0 items-center gap-3 border-t border-separator pr-3 ${devIndicatorRoom("pl-3")}`}>
        <nav aria-label="Slide controls" className="flex items-center gap-1">
          <Button isIconOnly size="sm" variant="ghost" aria-label="Previous slide" isDisabled={index === 0} onPress={() => go(requestedRef.current - 1)}>
            <ChevronLeft aria-hidden className="size-4" />
          </Button>
          <Button isIconOnly size="sm" variant="ghost" aria-label="Next slide" isDisabled={index === last} onPress={() => go(requestedRef.current + 1)}>
            <ChevronRight aria-hidden className="size-4" />
          </Button>
          <p className="w-14 text-center text-sm font-medium tabular-nums">
            {index + 1} / {slides.length}
          </p>
          <ol aria-label="Go to slide" className="flex w-64 gap-1">
            {slides.map((item, itemIndex) => (
              <li key={item.id} className="min-w-3" style={{ flexGrow: timing.slides[itemIndex].seconds }}>
                <button
                  type="button"
                  aria-label={`Slide ${itemIndex + 1}: ${item.title}`}
                  aria-current={itemIndex === index ? "step" : undefined}
                  onClick={() => go(itemIndex)}
                  className="grid h-6 w-full cursor-pointer place-items-center rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                  <span
                    className={`h-1.5 w-full rounded-full ${itemIndex === index ? "bg-accent" : itemIndex < index ? "bg-accent/45" : "bg-default"}`}
                  />
                </button>
              </li>
            ))}
          </ol>
        </nav>
        <div className="flex items-center gap-1">
          <TimerPill elapsed={elapsed} />
          {startedAt === null ? (
            <Button isIconOnly size="sm" variant="ghost" aria-label="Start the timer" onPress={() => setStartedAt(Date.now())}>
              <Play aria-hidden className="size-4" />
            </Button>
          ) : (
            <Button isIconOnly size="sm" variant="ghost" aria-label="Reset the timer (T)" onPress={() => setStartedAt(null)}>
              <ArrowRotateLeft aria-hidden className="size-4" />
            </Button>
          )}
        </div>
        <Hint notice={notice} frameFocused={frameFocused} />
        <div className="ml-auto flex items-center gap-1">
          <Button size="sm" variant={scriptOpen ? "secondary" : "ghost"} aria-pressed={scriptOpen} onPress={() => setScriptPanel(!scriptOpen)}>
            <TextAlignLeft aria-hidden className="size-4" />
            Script
          </Button>
          <Button size="sm" variant="ghost" onPress={openPresenter}>
            <Display aria-hidden className="size-4" />
            Presenter window
          </Button>
          {fullscreenSupported && (
            <Button isIconOnly size="sm" variant="ghost" aria-label={fullscreen ? "Exit fullscreen (F)" : "Fullscreen (F)"} onPress={toggleFullscreen}>
              {fullscreen ? <ChevronsCollapseUpRight aria-hidden className="size-4" /> : <ChevronsExpandUpRight aria-hidden className="size-4" />}
            </Button>
          )}
        </div>
      </footer>
      <p aria-live="polite" aria-atomic="true" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}

function Hint({ notice, frameFocused }: { notice: string | null; frameFocused: boolean }) {
  const text = "min-w-0 flex-1 truncate text-xs text-muted";
  if (notice) return <p className={`${text} text-warning-soft-foreground`}>{notice}</p>;
  if (frameFocused) return <p className={text}>The live page has the keyboard. Click outside it, or use the arrows here.</p>;
  return (
    <p className={`${text} hidden items-center gap-1.5 xl:flex`}>
      <Kbd><Kbd.Abbr keyValue="left" /></Kbd>
      <Kbd><Kbd.Abbr keyValue="right" /></Kbd>
      or a clicker to move ·<Kbd>S</Kbd> script ·<Kbd>F</Kbd> fullscreen ·<Kbd>T</Kbd> reset timer
    </p>
  );
}

function SlideView({ slide, number, total }: { slide: Slide; number: number; total: number }) {
  const label = `${number} of ${total}: ${slide.title}`;
  if (slide.layout === "cover") {
    return (
      <section aria-roledescription="slide" aria-label={label} className="absolute inset-0 px-16 py-14">
        {slide.visual}
      </section>
    );
  }
  const heading = (
    <Reveal step={0} className="flex flex-col items-start gap-3">
      {slide.kicker && <Tag tone="accent">{slide.kicker}</Tag>}
      <h2 className={`font-semibold tracking-tight text-balance ${slide.live ? "text-[34px] leading-10" : "text-[44px] leading-[52px]"}`}>{slide.title}</h2>
    </Reveal>
  );
  // A live slide keeps its left column; the live layer draws the browser frame in the space to the right.
  if (slide.live) {
    return (
      <section aria-roledescription="slide" aria-label={label} className="absolute inset-y-0 left-0 flex w-[400px] flex-col gap-6 px-8 py-[74px]">
        {heading}
        {slide.visual}
      </section>
    );
  }
  return (
    <section aria-roledescription="slide" aria-label={label} className="absolute inset-0 flex flex-col gap-10 px-16 pt-14 pb-12">
      {heading}
      <div className="flex min-h-0 flex-1 flex-col">{slide.visual}</div>
    </section>
  );
}

function ScriptPanel({ deck, index, timing, onClose, onOpenPresenter }: {
  deck: Deck;
  index: number;
  timing: ReturnType<typeof deckTiming>;
  onClose: () => void;
  onOpenPresenter: () => void;
}) {
  const slide = deck.slides[index];
  const next = deck.slides[index + 1];
  return (
    <aside aria-label="Speaker script" className="flex w-[440px] shrink-0 flex-col border-l border-separator bg-background">
      <header className="flex items-center gap-2 py-2 pr-2 pl-5">
        <h2 className="text-sm font-semibold">Speaker script</h2>
        <span className="text-sm text-muted">
          · Slide {index + 1} of {deck.slides.length}
        </span>
        <Button isIconOnly size="sm" variant="ghost" className="ml-auto" aria-label="Hide the speaker script (S)" onPress={onClose}>
          <Xmark aria-hidden className="size-4" />
        </Button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5">
        <h3 className="mb-3 text-base font-semibold text-muted">{slide.title}</h3>
        <ScriptText script={slide.script} className="text-[22px] leading-[1.6]" />
      </div>
      <footer className="flex flex-col gap-2 border-t border-separator px-5 py-3">
        <TimingLine label="This slide" timing={timing.slides[index]} />
        <TimingLine label="Whole deck" timing={timing} />
        <p className="flex justify-between gap-3 text-sm">
          <span className="text-muted">Next</span>
          <span className="truncate font-medium">{next ? next.title : "End of the deck"}</span>
        </p>
        <Button size="sm" variant="secondary" className="mt-1" onPress={onOpenPresenter}>
          <Display aria-hidden className="size-4" />
          Open the presenter window
        </Button>
      </footer>
    </aside>
  );
}
