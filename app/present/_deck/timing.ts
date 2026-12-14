// Script timing for the decks. Word counts and spoken time are computed from the scripts, never typed by hand.

export const wordsPerMinute = 130;
// The talk targets 3:00; the timer turns to a warning at 3:00 and to danger after 3:45, before the 4:00 hard limit.
export const targetSeconds = 180;
export const dangerSeconds = 225;

const stageDirection = /\[[^\]]*\]/g;
// A word is a run of letters or digits, optionally joined by an apostrophe, hyphen, or dot ("don't", "sound-alike", "Next.js").
const word = /[\p{L}\p{N}]+(?:['’.\-][\p{L}\p{N}]+)*/gu;

export function countWords(script: string) {
  return script.replace(stageDirection, " ").match(word)?.length ?? 0;
}

export const speakingSeconds = (words: number) => Math.round((words / wordsPerMinute) * 60);

export function formatClock(totalSeconds: number) {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export type ScriptPart = { text: string; direction: boolean };

// Splits a script into spoken text and [stage directions].
export function scriptParts(script: string): ScriptPart[] {
  return script.split(/(\[[^\]]*\])/).filter(Boolean).map((text) => ({ text, direction: text.startsWith("[") }));
}

export type SlideTiming = { words: number; seconds: number };

export function deckTiming(scripts: string[]) {
  const slides: SlideTiming[] = scripts.map((script) => {
    const words = countWords(script);
    return { words, seconds: speakingSeconds(words) };
  });
  const words = slides.reduce((sum, slide) => sum + slide.words, 0);
  return { slides, words, seconds: speakingSeconds(words) };
}

export type TimerTone = "normal" | "warning" | "danger";

export const timerTone = (elapsed: number): TimerTone =>
  elapsed > dangerSeconds ? "danger" : elapsed >= targetSeconds ? "warning" : "normal";

// `?slide=3` is 1-based in the URL; the deck works with 0-based indexes.
export function slideIndexFromParam(value: string | string[] | undefined) {
  const number = Number(Array.isArray(value) ? value[0] : value);
  return Number.isInteger(number) && number >= 1 ? number - 1 : 0;
}
