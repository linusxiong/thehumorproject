"use client";

import { DeckApp } from "./_deck/deck-app";
import { mainDeck } from "./slides";

// Client entry for the main deck: slide visuals are React elements, so the deck is assembled on the client.
export function MainDeck({ initialSlide, presenter }: { initialSlide: number; presenter: boolean }) {
  return <DeckApp deck={mainDeck} initialSlide={initialSlide} presenter={presenter} />;
}
