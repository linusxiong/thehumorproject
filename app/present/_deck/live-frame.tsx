"use client";

import { ArrowRotateRight, Lock } from "@gravity-ui/icons";
import { Button } from "@heroui/react";
import { useEffect, useRef, useState } from "react";
import type { LiveDemo } from "./types";

type FrameWindow = Window & { navigation?: EventTarget };

// A real page of the site inside a minimal browser frame: an address pill with the current path and a reload
// button. The page stays fully interactive. It renders at a 1280 × 800 desktop viewport scaled to fit (see
// present.css). Frames that are not on screen stay mounted, hidden and inert, so their state survives.
export function LiveFrame({ live, active }: { live: LiveDemo; active: boolean }) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [path, setPath] = useState(live.src);

  // Show the path the page is really on, including redirects (/members sends guests to /login).
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    let detach: (() => void) | undefined;
    const track = () => {
      detach?.();
      const frameWindow = frame.contentWindow as FrameWindow | null;
      if (!frameWindow) return;
      const read = () => {
        try {
          const { pathname, search } = frameWindow.location;
          if (pathname !== "blank") setPath(`${pathname}${search}`);
        } catch {
          // Only same-origin pages are shown; if one ever is not, keep the last known path.
        }
      };
      read();
      // Client-side navigations inside the page do not fire `load`; the Navigation API reports them where supported.
      frameWindow.navigation?.addEventListener("navigatesuccess", read);
      detach = () => frameWindow.navigation?.removeEventListener("navigatesuccess", read);
    };
    frame.addEventListener("load", track);
    // The page may have finished loading before this effect ran.
    const check = requestAnimationFrame(() => {
      if (frame.contentDocument?.readyState === "complete") track();
    });
    return () => {
      cancelAnimationFrame(check);
      frame.removeEventListener("load", track);
      detach?.();
    };
  }, []);

  return (
    <div
      className={`deck-live flex flex-col overflow-hidden rounded-2xl border border-separator bg-surface shadow-surface ${active ? "pointer-events-auto" : ""}`}
      data-active={active || undefined}
      inert={!active}
    >
      <div className="flex h-10 shrink-0 items-center gap-3 border-b border-separator bg-surface-secondary pr-1.5 pl-3.5">
        <span aria-hidden className="flex gap-1.5">
          <span className="size-2.5 rounded-full bg-danger/60" />
          <span className="size-2.5 rounded-full bg-warning/60" />
          <span className="size-2.5 rounded-full bg-success/60" />
        </span>
        <p className="flex min-w-0 flex-1 items-center gap-2 rounded-full bg-background px-3 py-1 text-[13px] leading-5 text-muted">
          <Lock aria-hidden className="size-3 shrink-0" />
          <span className="sr-only">Address:</span>
          <span className="truncate font-mono text-foreground">{path}</span>
        </p>
        <Button isIconOnly size="sm" variant="ghost" aria-label={`Reload ${live.label}`} onPress={() => frameRef.current?.contentWindow?.location.reload()}>
          <ArrowRotateRight aria-hidden className="size-4" />
        </Button>
      </div>
      <div className="relative min-h-0 flex-1 overflow-hidden bg-background">
        <iframe ref={frameRef} src={live.src} title={`Live page: ${live.label}`} className="absolute top-0 left-0 border-0" />
      </div>
    </div>
  );
}
