"use client";

import { ArrowRight } from "@gravity-ui/icons";
import { Card, Chip } from "@heroui/react";
import type { ReactNode } from "react";
import { cultureColors } from "@/app/cultures";
import type { AudienceId } from "@/lib/jokes";

// Building blocks for slide visuals, sized for the 1280 × 720 stage (shown about 1.5× larger on a 1080p screen).

// In development, Next.js shows its indicator in the bottom-left corner; keep controls there clear of it.
export const devIndicatorRoom = (padding: string) => (process.env.NODE_ENV === "development" ? "pl-16" : padding);

// One of up to four groups that rise in, one after another, when a slide enters. The standard heading is step 0.
export function Reveal({ step, className = "", children }: { step: 0 | 1 | 2 | 3; className?: string; children: ReactNode }) {
  return <div className={`deck-reveal ${className}`} data-step={step}>{children}</div>;
}

export type Tone = "accent" | "warning" | "danger" | "default" | "success";

export const cultureTone = (audience: AudienceId): Tone => cultureColors[audience];

const cultureLabels: Record<AudienceId, string> = { en: "English", es: "Spanish", zh: "Chinese" };
export const htmlLangs: Record<AudienceId, string> = { en: "en", es: "es", zh: "zh-CN" };

export function Tag({ tone = "default", className = "", lang, children }: { tone?: Tone; className?: string; lang?: string; children: ReactNode }) {
  return (
    <Chip variant="soft" color={tone} lang={lang} className={`px-3 py-1 text-[15px] leading-6 font-medium ${className}`}>
      {children}
    </Chip>
  );
}

export function CultureTag({ audience, children }: { audience: AudienceId; children?: ReactNode }) {
  return <Tag tone={cultureTone(audience)}>{children ?? cultureLabels[audience]}</Tag>;
}

export type FlowStep = { title: string; body?: string; extra?: ReactNode; tone?: Tone };

// A left-to-right process: numbered cards joined by arrows.
export function Flow({ steps, className = "" }: { steps: FlowStep[]; className?: string }) {
  return (
    <ol className={`flex items-stretch ${className}`}>
      {steps.map((step, index) => (
        <li key={step.title} className="flex flex-1 items-center">
          {index > 0 && <Connector />}
          <Card className="h-full flex-1 gap-4 p-6">
            <Card.Header className="gap-3">
              <Chip variant="soft" color={step.tone ?? "accent"} className="size-9 justify-center rounded-full p-0 text-base font-semibold">
                {index + 1}
              </Chip>
              <Card.Title className="text-[22px] leading-7 font-semibold">{step.title}</Card.Title>
              {step.body && <Card.Description className="text-[17px] leading-6">{step.body}</Card.Description>}
            </Card.Header>
            {step.extra && <Card.Footer className="mt-auto flex-wrap gap-2">{step.extra}</Card.Footer>}
          </Card>
        </li>
      ))}
    </ol>
  );
}

export function Connector({ vertical = false }: { vertical?: boolean }) {
  return (
    <span aria-hidden className={`grid shrink-0 place-items-center text-muted ${vertical ? "h-7 rotate-90" : "w-10"}`}>
      <ArrowRight className="size-5" />
    </span>
  );
}

const toneBadge: Record<Tone, string> = {
  accent: "bg-accent-soft text-accent-soft-foreground",
  warning: "bg-warning-soft text-warning-soft-foreground",
  danger: "bg-danger-soft text-danger-soft-foreground",
  success: "bg-success-soft text-success-soft-foreground",
  default: "bg-default text-default-foreground",
};

// A small card with a toned badge (an icon or a short mark such as "18+"), one big phrase, and a caption.
export function StatTile({ badge, value, label, tone = "default" }: { badge: ReactNode; value: ReactNode; label: string; tone?: Tone }) {
  return (
    <Card className="gap-3 p-5">
      <span aria-hidden className={`grid size-11 place-items-center rounded-full text-[17px] font-semibold [&_svg]:size-5 ${toneBadge[tone]}`}>{badge}</span>
      <div className="flex flex-col gap-0.5">
        <p className="text-[26px] leading-8 font-semibold tracking-tight">{value}</p>
        <p className="text-[16px] leading-6 text-muted">{label}</p>
      </div>
    </Card>
  );
}

// A row of compact cards on a live slide's narrow side column.
export function SideList({ items }: { items: { title: string; body?: string; icon?: ReactNode }[] }) {
  return (
    <ol className="flex flex-col gap-3">
      {items.map((item, index) => (
        <li key={item.title}>
          <Card variant="secondary" className="flex-row items-start gap-3 p-4">
            <Chip variant="soft" color="accent" className="mt-0.5 size-7 justify-center rounded-full p-0 text-sm font-semibold">
              {item.icon ?? index + 1}
            </Chip>
            <div className="flex flex-col gap-0.5">
              <p className="text-[18px] leading-6 font-semibold">{item.title}</p>
              {item.body && <p className="text-[15px] leading-5 text-muted">{item.body}</p>}
            </div>
          </Card>
        </li>
      ))}
    </ol>
  );
}
