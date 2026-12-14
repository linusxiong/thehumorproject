"use client";

import { Lock, Persons, Picture, ShieldCheck } from "@gravity-ui/icons";
import { Card, Chip } from "@heroui/react";
import Image from "next/image";
import type { ReactNode } from "react";
import { LaughIcon, MehIcon } from "../rating-icons";
import type { Deck } from "./_deck/types";
import { Connector, CultureTag, Flow, Reveal, SideList, StatTile, Tag, htmlLangs } from "./_deck/visuals";

// Deck 1: the main app. The example joke is the seeded "anti-gravity" demo joke with its stored versions
// (supabase/migrations/202610140001_cross_cultural_jokes.sql), written into the slide so the story never
// depends on the live database.
const antiGravity = [
  { audience: "en", label: "English · original", body: "I’m reading a book about anti-gravity. It’s impossible to put down.", twist: "Pun: “put down”" },
  { audience: "es", label: "Spanish", body: "Estoy leyendo un libro sobre la antigravedad. No lo puedo soltar.", twist: "Pun: “soltar”, to let go" },
  { audience: "zh", label: "Chinese", body: "我最近在看一本讲反重力的书，简直爱不释手\u2060——\u2060一松手它就飘走了。", twist: "An idiom taken literally" },
] as const;

export const mainDeck: Deck = {
  id: "main",
  title: "Punchline Passport: one joke, three cultures",
  slides: [
    {
      id: "title",
      title: "Punchline Passport",
      layout: "cover",
      visual: (
        <div className="grid h-full grid-cols-[1fr_540px] items-center gap-8">
          <div className="flex flex-col items-start gap-7">
            <Reveal step={0} className="flex items-center gap-3">
              <Image src="/brand/logo-mark.png" alt="" width={56} height={56} loading="eager" className="size-14" />
              <Tag tone="accent">Project report 1 of 3 · The main app</Tag>
            </Reveal>
            <Reveal step={1}>
              <h2 className="text-[72px] leading-[76px] font-semibold tracking-tight">Punchline Passport</h2>
              <p className="mt-4 text-[30px] leading-9 text-muted">One joke, three cultures</p>
            </Reveal>
            <Reveal step={2} className="flex gap-3">
              <Tag tone="accent" lang="en">Haha</Tag>
              <Tag tone="warning" lang="es">¡Jajaja!</Tag>
              <Tag tone="danger" lang="zh-CN">哈哈哈</Tag>
            </Reveal>
          </div>
          <Reveal step={3}>
            <Image src="/brand/hero.png" alt="" width={1586} height={992} loading="eager" sizes="(min-width: 1600px) 900px, 60vw" />
          </Reveal>
        </div>
      ),
      script:
        "Hello everyone. My project is Punchline Passport, a website where jokes travel. You share a joke in one language. The site retells it for two other cultures. Then real readers decide: is it still funny?",
    },
    {
      id: "problem",
      title: "Jokes break in translation",
      kicker: "The problem",
      visual: (
        <div className="flex h-full flex-col gap-8">
          <Reveal step={1} className="grid flex-1 grid-cols-3 gap-6">
            <ProblemCard title="Puns" example={<span>“impossible to put&nbsp;down”</span>} caption="One phrase, two meanings" />
            <ProblemCard
              title="Sound-alikes"
              example={<span lang="zh-CN">冻 = 动</span>}
              caption="Both sound like “dòng”"
            />
            <ProblemCard title="Local names" example="Lu Xun" caption="A famous pen name in China" />
          </Reveal>
          <Reveal step={2}>
            <p className="text-[26px] leading-9 text-muted">
              Word for word keeps the words, <span className="font-semibold text-foreground">and loses the laugh.</span>
            </p>
          </Reveal>
        </div>
      ),
      script:
        "First, the problem: jokes break in translation. [Point at each card] Many jokes use a pun, one word with two meanings. Some Chinese jokes use words that sound the same. Others need a famous local name. Word for word, you keep the words but lose the laugh.",
    },
    {
      id: "how-it-works",
      title: "How it works",
      visual: (
        <Reveal step={1} className="flex h-full flex-col justify-center">
          <Flow
            className="h-[300px]"
            steps={[
              {
                title: "Share",
                body: "In one of three languages",
                extra: (["en", "es", "zh"] as const).map((audience) => <CultureTag key={audience} audience={audience} />),
              },
              { title: "Why it’s funny", body: "The author confirms or fixes it" },
              { title: "Three versions", body: "Same punchline, local wordplay and names" },
              {
                title: "Still funny?",
                body: "Totals stay hidden until you vote",
                extra: (
                  <>
                    <Tag tone="success"><LaughIcon className="size-5" /> Still funny</Tag>
                    <Tag tone="danger"><MehIcon className="size-5" /> Not funny</Tag>
                  </>
                ),
              },
            ]}
          />
        </Reveal>
      ),
      script:
        "Here is how it works. First, a member shares a joke in English, Spanish, or Chinese. Next, the site explains why it is funny, and the author confirms or fixes that. Then Claude, an AI model, retells it for the other two cultures. Finally, readers vote. They see the totals only after they vote.",
    },
    {
      id: "example",
      title: "One joke, three versions",
      kicker: "A demo joke",
      visual: (
        <div className="flex h-full flex-col gap-7">
          <Reveal step={1} className="grid flex-1 grid-cols-3 gap-6">
            {antiGravity.map((version) => (
              <Card key={version.audience} className="gap-5 p-6">
                <Card.Header className="flex-row items-center justify-between">
                  <CultureTag audience={version.audience}>{version.label}</CultureTag>
                </Card.Header>
                <Card.Content>
                  <p lang={htmlLangs[version.audience]} className="text-[25px] leading-[38px] font-medium text-balance">{version.body}</p>
                </Card.Content>
                <Card.Footer className="border-t border-separator pt-4 text-[17px] leading-6 text-muted">{version.twist}</Card.Footer>
              </Card>
            ))}
          </Reveal>
          <Reveal step={2} className="flex items-center gap-3 text-[19px]">
            <span className="text-muted">Names travel too:</span>
            <Tag tone="danger">Lu Xun</Tag>
            <Connector />
            <Tag tone="accent">Mark Twain</Tag>
            <Tag tone="warning">Pablo Neruda</Tag>
            <span className="text-muted">· all pen names</span>
          </Reveal>
        </div>
      ),
      script:
        "Here is one demo joke. In English, a book about anti-gravity is impossible to put down. Spanish and Chinese use their own phrases for a book you cannot let go of. The words change, but the twist stays. Names change too: Mark Twain for English readers, Pablo Neruda for Spanish readers.",
    },
    {
      id: "live-feed",
      title: "The feed, live",
      kicker: "Live demo",
      live: { src: "/", label: "the home page and feed" },
      visual: (
        <Reveal step={1}>
          <SideList
            items={[
              { title: "Scroll to the feed", body: "Jokes from members, an archive, and demos" },
              { title: "Open Compare", body: "Three versions side by side" },
              { title: "Rate a version", body: "Still funny? Totals appear after you vote" },
            ]}
          />
        </Reveal>
      ),
      script:
        "Now let me show you the real site. [Scroll down to the feed] This is the feed. [Click the Compare tab on a joke] The Compare tab shows the three versions side by side, each with its core punchline, the idea every version must keep. [If you are signed in, click Still funny] When a reader votes, the totals appear.",
    },
    {
      id: "members",
      title: "Members fix what the AI missed",
      kicker: "Live demo",
      live: { src: "/members", label: "the personal center" },
      visual: (
        <div className="flex flex-col gap-5">
          <Reveal step={1}>
            <SideList
              items={[
                { title: "A version misses the joke" },
                { title: "A member explains it", body: "Shown without their name" },
                { title: "The model checks it", body: "Then all three versions are redone" },
              ]}
            />
          </Reveal>
          <Reveal step={2} className="flex flex-col gap-2">
            <p className="text-[15px] font-medium text-muted">Personal center</p>
            <div className="flex flex-wrap gap-2">
              <Tag><Persons aria-hidden className="size-4" /> Your jokes</Tag>
              <Tag><LaughIcon className="size-4" /> Your ratings</Tag>
              <Tag><Picture aria-hidden className="size-4" /> Profile photo</Tag>
            </div>
          </Reveal>
        </div>
      ),
      script:
        "When a version misses the joke, any member can explain the real meaning. The model checks that it fits. If it does, all three versions are made again, and their old ratings are reset. [If you are signed in, show the personal center] In the personal center, members see their jokes, their ratings, and their profile photo.",
    },
    {
      id: "languages-safety",
      title: "Three languages, safe by design",
      visual: (
        <div className="grid h-full grid-cols-[1fr_1fr] gap-10">
          <Reveal step={1} className="flex flex-col justify-center gap-6">
            <div className="flex items-end gap-5">
              {(["en", "es", "zh"] as const).map((audience) => (
                <figure key={audience} className="flex flex-col items-center gap-2">
                  <Image src={`/brand/bubble-${audience}.png`} alt="" width={768} height={768} className="size-32" />
                  <figcaption lang={htmlLangs[audience]} className="text-[22px] font-semibold">
                    {{ en: "English", es: "Español", zh: "中文" }[audience]}
                  </figcaption>
                </figure>
              ))}
            </div>
            <p className="text-[22px] leading-8 text-muted">One switch changes every screen and picks which version opens first.</p>
          </Reveal>
          <Reveal step={2} className="grid grid-cols-2 content-center gap-4">
            <StatTile badge={<Persons />} value="Google" label="Sign in with Google" tone="accent" />
            <StatTile badge="18+" value="Labeled" label="Adult jokes are allowed" tone="warning" />
            <StatTile badge={<ShieldCheck />} value="Jokes only" label="Other text is rejected" tone="success" />
            <StatTile badge={<ShieldCheck />} value="No hate" label="Hateful jokes are rejected" tone="danger" />
          </Reveal>
        </div>
      ),
      script:
        "The interface works in English, Spanish, and Chinese. One choice changes every screen and decides which version you see first. People sign in with Google. Adult jokes are allowed, but they get an 18+ label. The site rejects text that is not a joke, and hateful jokes too.",
    },
    {
      id: "under-the-hood",
      title: "Under the hood",
      visual: (
        <div className="flex h-full flex-col justify-center gap-12">
          <Reveal step={1} className="flex items-center">
            <StackBox title="Browser" items={["React 19", "HeroUI v3", "Tailwind CSS"]} />
            <Connector />
            <StackBox title="Next.js 16 server" items={["Route Handlers", "Better Auth"]} accent />
            <Connector />
            <div className="flex flex-1 flex-col gap-4">
              <StackBox title="Claude Haiku 5.5" items={["Three versions, one answer"]} />
              <StackBox title="Supabase" items={["Postgres", "Photo storage"]} />
            </div>
          </Reveal>
          <Reveal step={2} className="flex items-center gap-3">
            <Tag tone="accent"><Lock aria-hidden className="size-4" /> Secret keys stay on the server</Tag>
            <Tag>Deployed on Vercel</Tag>
          </Reveal>
        </div>
      ),
      script:
        "Under the hood, I used Next.js, a React framework, with HeroUI components. The data lives in Supabase, a hosted database. To adapt a joke, the server asks Claude Haiku for all three versions in one answer. Secret keys stay on the server, so the browser never sees them.",
    },
    {
      id: "learned",
      title: "What I learned",
      visual: (
        <div className="grid h-full grid-cols-[1fr_360px] gap-10">
          <Reveal step={1} className="flex flex-col justify-center gap-4">
            {["Translate the punchline, not the words", "Ask why it’s funny before you change it", "Hide totals until people vote"].map((lesson, index) => (
              <Card key={lesson} className="flex-row items-center gap-5 p-5">
                <Chip variant="soft" color="accent" className="size-10 justify-center rounded-full p-0 text-lg font-semibold">{index + 1}</Chip>
                <p className="text-[24px] leading-8 font-medium">{lesson}</p>
              </Card>
            ))}
          </Reveal>
          <Reveal step={2} className="flex flex-col items-center justify-center gap-5 text-center">
            <div className="flex -space-x-6">
              {(["en", "es", "zh"] as const).map((audience) => (
                <Image key={audience} src={`/brand/bubble-${audience}.png`} alt="" width={768} height={768} className="size-28" />
              ))}
            </div>
            <p className="text-[48px] leading-[56px] font-semibold tracking-tight">Thank you!</p>
            <p className="text-[24px] text-muted">Questions?</p>
          </Reveal>
        </div>
      ),
      script:
        "To finish, here is what I learned. First, translate the punchline, not the words. Second, ask why a joke is funny before you change it. Third, small rules matter: hidden totals keep the ratings fair. Thank you! Any questions?",
    },
  ],
};

function ProblemCard({ title, example, caption }: { title: string; example: ReactNode; caption: string }) {
  return (
    <Card className="justify-between gap-6 p-7">
      <Card.Title className="text-[24px] leading-8 font-semibold">{title}</Card.Title>
      <p className="text-[34px] leading-[44px] font-semibold tracking-tight text-accent">{example}</p>
      <Card.Description className="text-[19px] leading-7">{caption}</Card.Description>
    </Card>
  );
}

function StackBox({ title, items, accent = false }: { title: string; items: string[]; accent?: boolean }) {
  return (
    <Card variant={accent ? "default" : "secondary"} className={`flex-1 gap-3 p-6 ${accent ? "ring-2 ring-accent/40" : ""}`}>
      <Card.Title className="text-[24px] leading-8 font-semibold">{title}</Card.Title>
      <div className="flex flex-wrap gap-2">
        {items.map((item) => (
          <Tag key={item}>{item}</Tag>
        ))}
      </div>
    </Card>
  );
}
