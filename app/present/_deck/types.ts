import type { ReactNode } from "react";

// A real page of the site, shown live inside a browser frame on the slide.
export type LiveDemo = { src: string; label: string };

export type Slide = {
  id: string;
  title: string;
  // A short label above the title, such as "Live demo".
  kicker?: string;
  // "cover" slides draw their own title inside the visual; every other slide gets the standard heading.
  layout?: "cover";
  // What the audience sees. Keep on-screen text short (about 25 words at most).
  visual: ReactNode;
  live?: LiveDemo;
  // The read-aloud text. [Square brackets] mark stage directions: they are styled differently, not read, and not counted.
  script: string;
};

export type Deck = {
  id: string;
  title: string;
  slides: Slide[];
};
