"use client";

import { DeckApp } from "../../present/_deck/deck-app";
import { adminDeck } from "./slides";

// Client entry for the admin deck: slide visuals are React elements, so the deck is assembled on the client.
export function AdminDeck({ initialSlide, presenter }: { initialSlide: number; presenter: boolean }) {
  return <DeckApp deck={adminDeck} initialSlide={initialSlide} presenter={presenter} />;
}
