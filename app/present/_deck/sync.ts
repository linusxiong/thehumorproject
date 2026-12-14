"use client";

import { useCallback, useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from "react";

// What the deck window and the presenter window share. The deck window owns the state; the presenter window
// asks for it with "hello" and sends commands back. Both stay on this machine, so `startedAt` is a shared clock.
export type DeckState = { index: number; startedAt: number | null };

export type DeckCommand =
  | { action: "next" }
  | { action: "prev" }
  | { action: "go"; index: number }
  | { action: "timer-start" }
  | { action: "timer-reset" };

export type DeckMessage = { type: "state"; state: DeckState } | { type: "hello" } | { type: "command"; command: DeckCommand };

type Post = (message: DeckMessage) => void;

// Opens a BroadcastChannel for one deck and returns a stable `post` function, which the handler also receives.
export function useDeckChannel(deckId: string, onMessage: (message: DeckMessage, post: Post) => void) {
  const channelRef = useRef<BroadcastChannel | null>(null);
  const post = useCallback<Post>((message) => channelRef.current?.postMessage(message), []);
  const handle = useEffectEvent((message: DeckMessage) => onMessage(message, post));
  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const channel = new BroadcastChannel(`punchline-deck:${deckId}`);
    channelRef.current = channel;
    channel.onmessage = (event: MessageEvent<DeckMessage>) => handle(event.data);
    return () => {
      channel.close();
      channelRef.current = null;
    };
  }, [deckId]);
  return post;
}

export type KeyAction = "next" | "prev" | "first" | "last" | "script" | "fullscreen" | "timer-reset" | { go: number };

// The deck's keyboard map. Presentation clickers send PageUp and PageDown. Keys typed into a field, keys with
// modifiers, and Space on a focused button or link (which activates that control instead) are left alone.
export function keyAction(event: KeyboardEvent): KeyAction | null {
  if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return null;
  const target = event.target instanceof Element ? event.target : null;
  if (target?.closest("input, textarea, select, [contenteditable]:not([contenteditable='false'])")) return null;
  const onControl = Boolean(target?.closest("button, a[href], [role='button'], summary"));
  switch (event.key) {
    case "ArrowRight":
    case "ArrowDown":
    case "PageDown":
      return "next";
    case "ArrowLeft":
    case "ArrowUp":
    case "PageUp":
      return "prev";
    case " ":
      return onControl ? null : event.shiftKey ? "prev" : "next";
    case "Home":
      return "first";
    case "End":
      return "last";
    case "s":
    case "S":
      return "script";
    case "f":
    case "F":
      return "fullscreen";
    case "t":
    case "T":
      return "timer-reset";
  }
  if (/^[1-9]$/.test(event.key)) return { go: Number(event.key) - 1 };
  return null;
}

export function useKeyActions(onAction: (action: KeyAction) => boolean) {
  const handle = useEffectEvent((event: KeyboardEvent) => {
    const action = keyAction(event);
    if (action && onAction(action)) event.preventDefault();
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => handle(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);
}

// Seconds since `startedAt`, refreshed a few times a second while the timer runs.
export function useElapsed(startedAt: number | null) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (startedAt === null) return;
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [startedAt]);
  return startedAt === null ? 0 : Math.max(0, (now - startedAt) / 1000);
}

// The speaker script panel stays hidden until the presenter opens it, then the choice is remembered.
const panelKey = "deck:script-panel";
const panelListeners = new Set<() => void>();
// Used when storage is blocked, so the toggle still works until reload.
let panelInMemory = false;

function readPanel() {
  try {
    const stored = localStorage.getItem(panelKey);
    return stored === null ? panelInMemory : stored === "open";
  } catch {
    return panelInMemory;
  }
}

function subscribePanel(listener: () => void) {
  panelListeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    panelListeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function setScriptPanel(open: boolean) {
  panelInMemory = open;
  try {
    localStorage.setItem(panelKey, open ? "open" : "closed");
  } catch {
    // Storage can be blocked; the in-memory choice then lasts until reload.
  }
  panelListeners.forEach((listener) => listener());
}

export function useScriptPanel() {
  return useSyncExternalStore(subscribePanel, readPanel, () => false);
}

const noSubscription = () => () => {};

export function useFullscreenSupported() {
  return useSyncExternalStore(noSubscription, () => document.fullscreenEnabled, () => false);
}
