"use client";

import {
  Book, CircleCheck, Comments, Cpu, Database, Envelope, Eye, Globe, House, ListTimeline, Lock, NodesRight, Persons, Picture, Server, ShieldCheck,
  Sliders, Sparkles, SquareArticle, ThumbsUp,
} from "@gravity-ui/icons";
import { Card, Chip } from "@heroui/react";
import Image from "next/image";
import type { ReactNode } from "react";
import type { Deck } from "../../present/_deck/types";
import { Connector, Flow, Reveal, SideList, StatTile, Tag, type Tone } from "../../present/_deck/visuals";

// Deck 2: the admin area, mapped onto the course checklist. Live slides embed /admin, /admin/requests,
// /admin/mix, and /admin/whitelist; every static slide carries its point without them.

const groups = [
  { name: "Overview", pages: 1, icon: <House /> },
  { name: "Community", pages: 3, icon: <Persons /> },
  { name: "AI content", pages: 3, icon: <Sparkles /> },
  { name: "Prompts", pages: 4, icon: <NodesRight /> },
  { name: "Models", pages: 2, icon: <Cpu /> },
  { name: "Access", pages: 2, icon: <Globe /> },
];

// The chains and weights the migration seeds (README, "AI configuration"); the live page shows today's mix.
const startingMix = [
  { purpose: "Preview", chains: [{ name: "Punchline preview", weight: 100 }] },
  {
    purpose: "Adaptation",
    chains: [
      { name: "Direct adaptation", weight: 100 },
      { name: "Careful adaptation", weight: 0 },
      { name: "Read first, then adapt", weight: 0 },
    ],
  },
];

export const adminDeck: Deck = {
  id: "admin",
  title: "The Admin Area",
  slides: [
    {
      id: "title",
      title: "The Admin Area",
      layout: "cover",
      visual: (
        <div className="flex h-full flex-col justify-center gap-10">
          <div className="flex flex-col items-start gap-6">
            <Reveal step={0} className="flex items-center gap-3">
              <Image src="/brand/logo-mark.png" alt="" width={56} height={56} loading="eager" className="size-14" />
              <Tag tone="accent">Project report 2 of 3 · Punchline Passport</Tag>
            </Reveal>
            <Reveal step={1}>
              <h2 className="text-[72px] leading-[76px] font-semibold tracking-tight">The Admin Area</h2>
              <p className="mt-4 text-[30px] leading-9 text-muted">A back office for superadmins</p>
            </Reveal>
          </div>
          <Reveal step={2} className="flex flex-col gap-3">
            <ul className="grid grid-cols-6 gap-4">
              {groups.map((group) => (
                <li key={group.name}>
                  <Card className="gap-3 p-5">
                    <span aria-hidden className="grid size-10 place-items-center rounded-full bg-accent-soft text-accent-soft-foreground [&_svg]:size-5">{group.icon}</span>
                    <p className="text-[20px] leading-7 font-semibold">{group.name}</p>
                    <p className="text-[16px] text-muted">{group.pages} {group.pages === 1 ? "page" : "pages"}</p>
                  </Card>
                </li>
              ))}
            </ul>
            <p className="text-[18px] text-muted">15 pages in 6 groups, covering the course checklist</p>
          </Reveal>
        </div>
      ),
      script:
        "Hello again. My second report is about the admin area of Punchline Passport. It is a private back office where I run the site. [Point at the groups] It has fifteen pages in six groups, which cover the course checklist.",
    },
    {
      id: "access-check",
      title: "Superadmins only",
      kicker: "Security first",
      visual: (
        <div className="flex h-full flex-col justify-center gap-10">
          <Reveal step={1}>
            <Flow
              className="h-[230px]"
              steps={[
                { title: "Session cookie", body: "No cookie? Back to the sign-in page" },
                { title: "Verified session", body: "Checked by every page and data request" },
                { title: "Superadmin flag", body: "Read from the database every time" },
              ]}
            />
          </Reveal>
          <Reveal step={2} className="flex flex-wrap gap-3">
            <Tag tone="accent"><CircleCheck aria-hidden className="size-4" /> Flag removed: locked out at once</Tag>
            <Tag tone="accent"><Lock aria-hidden className="size-4" /> Database error: no access</Tag>
            <Tag tone="accent"><ShieldCheck aria-hidden className="size-4" /> The flag is granted outside the app</Tag>
          </Reveal>
        </div>
      ),
      script:
        "First, security. A superadmin is an account with a special flag in the database. [Point at the three steps] Every admin page and data request checks this flag again. If I remove the flag, access ends on the next request. Inside the app, nobody can give themselves the flag.",
    },
    {
      id: "dashboard",
      title: "Dashboard",
      kicker: "Live demo",
      live: { src: "/admin", label: "the admin dashboard" },
      visual: (
        <div className="flex flex-col gap-5">
          <Reveal step={1}>
            <SideList
              items={[
                { title: "Four counts", body: "Jokes, AI versions, ratings, active accounts" },
                { title: "Does the punchline survive?", body: "Still-funny share per culture" },
                { title: "What makes it funny", body: "Wordplay, irony, innuendo, and more" },
              ]}
            />
          </Reveal>
          <Reveal step={2} className="flex flex-wrap gap-2">
            {["7D", "30D", "90D", "12M"].map((range) => (
              <Tag key={range}>{range}</Tag>
            ))}
          </Reveal>
        </div>
      ),
      script:
        "Now let me show you the dashboard. [Click 30D in the date range] The tiles count jokes, AI versions, ratings, and active accounts in that period. [Scroll down] The charts show which culture keeps the punchline best, and what makes the jokes funny. So I can see if the adaptations work.",
    },
    {
      id: "people-content",
      title: "People and content",
      visual: (
        <Reveal step={1} className="grid h-full grid-cols-4 content-center gap-5">
          <PageCard icon={<Persons />} title="Users" body="Every account and its activity" can={["Read"]} />
          <PageCard icon={<Sparkles />} title="AI media" body="The AI versions of each joke" can={["Create", "Read", "Update", "Delete"]} tone="accent" />
          <PageCard icon={<ThumbsUp />} title="Ratings" body="The newest 1,000 votes" can={["Read"]} />
          <PageCard icon={<Picture />} title="Images" body="Profile photos" can={["Upload", "Read", "Hide", "Delete"]} tone="accent" />
        </Reveal>
      ),
      script:
        "Next, people and content. Users lists every account and its activity. AI media holds the AI versions. I can create, edit, and delete them, to fix a bad translation. Ratings shows the newest votes. Images manages profile photos, and I can upload new ones.",
    },
    {
      id: "requests",
      title: "Every AI request is logged",
      kicker: "Live demo",
      live: { src: "/admin/requests", label: "the generation requests page" },
      visual: (
        <div className="flex flex-col gap-5">
          <Reveal step={1} className="flex flex-col">
            <SideList items={[{ title: "Generation request", body: "Purpose, chain, result, time", icon: <ListTimeline className="size-4" /> }]} />
            <Connector vertical />
            <SideList items={[{ title: "LLM responses", body: "Each model call, with its full answer", icon: <Comments className="size-4" /> }]} />
          </Reveal>
          <Reveal step={2} className="flex flex-wrap gap-2">
            <Tag tone="success">succeeded</Tag>
            <Tag tone="warning">unsuitable</Tag>
            <Tag tone="warning">rejected</Tag>
            <Tag tone="danger">failed</Tag>
          </Reveal>
        </div>
      ),
      script:
        "The site saves a log of every AI request. [Open one request] Each request shows its purpose, chain, result, and time. Each call to the model is saved as an LLM response, with the full answer. LLM means large language model. When something fails, I can see why.",
    },
    {
      id: "mix",
      title: "Prompt chains and the mix",
      kicker: "Live demo",
      live: { src: "/admin/mix", label: "the chain mix page" },
      visual: (
        <div className="flex flex-col gap-5">
          <Reveal step={1} className="flex flex-col gap-3">
            <p className="text-[15px] font-medium text-muted">Starting weights</p>
            {startingMix.map((group) => (
              <Card key={group.purpose} variant="secondary" className="gap-2.5 p-4">
                <p className="text-[14px] font-medium text-muted">{group.purpose}</p>
                {group.chains.map((chain) => (
                  <div key={chain.name} className="flex flex-col gap-1">
                    <p className="flex justify-between text-[16px] leading-5 font-medium">
                      <span>{chain.name}</span>
                      <span className="tabular-nums">{chain.weight}</span>
                    </p>
                    <span aria-hidden className="h-1.5 rounded-full bg-default">
                      <span className="block h-full rounded-full bg-accent" style={{ width: `${chain.weight}%` }} />
                    </span>
                  </div>
                ))}
              </Card>
            ))}
          </Reveal>
          <Reveal step={2} className="flex flex-wrap gap-2">
            <Tag><Sliders aria-hidden className="size-4" /> 0 turns a chain off</Tag>
            <Tag><Lock aria-hidden className="size-4" /> Live chains are locked</Tag>
          </Reveal>
        </div>
      ),
      script:
        "Now, prompt chains. A prompt is the instruction we send to the AI. A chain is a list of steps, like: read the joke, then adapt it. [Point at the weights] The chain mix gives each chain a weight. Each request picks one at random, using these weights. I can also compare how readers rated each chain.",
    },
    {
      id: "prompt-inputs",
      title: "What feeds the prompt",
      visual: (
        <div className="flex h-full flex-col justify-center gap-10">
          <Reveal step={1} className="flex items-center">
            <div className="flex flex-1 flex-col gap-4">
              <InputCard icon={<Book />} title="Terms" body="A glossary of slang, names, and sound-alikes" />
              <InputCard icon={<SquareArticle />} title="Generation examples" body="Good adaptations to learn from" />
            </div>
            <Connector />
            <InputCard icon={<NodesRight />} title="Prompt" body="The joke, plus matching terms and the newest examples" accent />
            <Connector />
            <div className="flex flex-1 flex-col gap-4">
              <InputCard icon={<Cpu />} title="LLM models" body="Claude Haiku 5.5" />
              <InputCard icon={<Server />} title="LLM providers" body="Anthropic" />
            </div>
          </Reveal>
          <Reveal step={2} className="flex gap-3">
            <Tag tone="accent"><Database aria-hidden className="size-4" /> All four: create, read, update, delete</Tag>
          </Reveal>
        </div>
      ),
      script:
        "These pages feed the prompts. Terms are a glossary: slang, names, and words that sound alike. When a joke contains a term, its entry goes with the joke. Examples are good adaptations for the model to follow. Models and providers list the AI models the steps use.",
    },
    {
      id: "sign-up",
      title: "Who can sign in",
      kicker: "Live demo",
      live: { src: "/admin/whitelist", label: "the whitelisted emails page" },
      visual: (
        <div className="flex flex-col gap-5">
          <Reveal step={1}>
            <SideList
              items={[
                { title: "Allowed domain?", body: "Such as columbia.edu", icon: <Globe className="size-4" /> },
                { title: "Whitelisted email?", body: "One exact address", icon: <Envelope className="size-4" /> },
                { title: "Superadmin?", body: "Always allowed", icon: <ShieldCheck className="size-4" /> },
              ]}
            />
          </Reveal>
          <Reveal step={2} className="flex flex-col gap-2 text-[16px] leading-6">
            <p><span className="font-semibold">Any yes:</span> <span className="text-muted">Google sign-in works</span></p>
            <p><span className="font-semibold">Both lists empty:</span> <span className="text-muted">any Google account</span></p>
          </Reveal>
        </div>
      ),
      script:
        "Last, who can sign in. [Point at the email list] Two lists control Google sign-in: allowed email domains, and allowed email addresses. If both lists are empty, any Google account can sign in. Otherwise, the domain or the address must be on a list. Superadmins can always sign in, so I can never lock myself out.",
    },
    {
      id: "why-it-matters",
      title: "Why it matters",
      visual: (
        <div className="grid h-full grid-cols-[1fr_320px] gap-10">
          <Reveal step={1} className="grid grid-cols-3 content-center gap-5">
            <StatTile badge={<ShieldCheck />} value="Safe" label="Every admin request checks the flag" tone="accent" />
            <StatTile badge={<Eye />} value="Visible" label="Every AI request is logged" tone="warning" />
            <StatTile badge={<Sliders />} value="Tunable" label="Weights, not new code" tone="danger" />
          </Reveal>
          <Reveal step={2} className="flex flex-col items-center justify-center gap-4 text-center">
            <Image src="/brand/logo-mark.png" alt="" width={96} height={96} className="size-24" />
            <p className="text-[48px] leading-[56px] font-semibold tracking-tight">Thank you!</p>
            <p className="text-[24px] text-muted">Questions?</p>
          </Reveal>
        </div>
      ),
      script:
        "To sum up, the admin area keeps the site safe, because every admin request checks the flag. It makes the AI visible, because every AI request is logged. And I can tune the AI with weights, not new code. Thank you! Any questions?",
    },
  ],
};

function PageCard({ icon, title, body, can, tone = "default" }: { icon: ReactNode; title: string; body: string; can: string[]; tone?: Tone }) {
  return (
    <Card className="h-[300px] gap-4 p-6">
      <span aria-hidden className="grid size-11 place-items-center rounded-full bg-accent-soft text-accent-soft-foreground [&_svg]:size-5">{icon}</span>
      <Card.Header className="gap-1">
        <Card.Title className="text-[24px] leading-8 font-semibold">{title}</Card.Title>
        <Card.Description className="text-[17px] leading-6">{body}</Card.Description>
      </Card.Header>
      <Card.Footer className="mt-auto flex-wrap gap-2">
        {can.map((action) => (
          <Chip key={action} variant="soft" color={tone} className="px-2.5 text-[14px]">{action}</Chip>
        ))}
      </Card.Footer>
    </Card>
  );
}

function InputCard({ icon, title, body, accent = false }: { icon: ReactNode; title: string; body: string; accent?: boolean }) {
  return (
    <Card variant={accent ? "default" : "secondary"} className={`flex-1 flex-row items-start gap-4 p-5 ${accent ? "ring-2 ring-accent/40" : ""}`}>
      <span aria-hidden className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-full bg-accent-soft text-accent-soft-foreground [&_svg]:size-5">{icon}</span>
      <div className="flex flex-col gap-1">
        <p className="text-[21px] leading-7 font-semibold">{title}</p>
        <p className="text-[16px] leading-6 text-muted">{body}</p>
      </div>
    </Card>
  );
}
