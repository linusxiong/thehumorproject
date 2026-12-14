import type { Metadata } from "next";
import { slideIndexFromParam } from "./_deck/timing";
import { MainDeck } from "./main-deck";

export async function generateMetadata({ searchParams }: PageProps<"/present">): Promise<Metadata> {
  const { presenter } = await searchParams;
  return {
    title: `${presenter === "1" ? "Presenter view" : "Presentation"} | Punchline Passport: one joke, three cultures`,
    robots: { index: false, follow: false },
  };
}

// The main app's in-page presentation: slides, live demos of the real pages, and the speaker script in one tab.
// `?slide=3` opens slide 3; `?presenter=1` is the presenter window the deck opens for a second screen.
export default async function PresentPage({ searchParams }: PageProps<"/present">) {
  const { slide, presenter } = await searchParams;
  return <MainDeck initialSlide={slideIndexFromParam(slide)} presenter={presenter === "1"} />;
}
