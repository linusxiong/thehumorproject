"use client";

import { ArrowDown, ArrowUp, FunnelXmark, Magnifier, Tray } from "@gravity-ui/icons";
import { Button, Card, Chip, EmptyState, ListBox, Pagination, Select, Table, Typography } from "@heroui/react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useSyncExternalStore, useTransition, type ReactNode } from "react";
import type { AudienceId } from "@/lib/jokes";
import { audienceNames, htmlLang, useLocale, type Messages } from "../locale";
import { LaughIcon, MehIcon } from "../rating-icons";

// Shared building blocks for the admin pages: formatting, culture labels, stat tiles, table pagination,
// empty states, and the feedback rows give after a change.

// One chart color per culture (see app/globals.css); always shown next to the culture's name.
export const cultureColor: Record<AudienceId, string> = { en: "var(--chart-en)", es: "var(--chart-es)", zh: "var(--chart-zh)" };

const en = {
  previousPeriod: "vs. previous period",
  newInPeriod: "No earlier activity to compare",
  pageSummary: (range: string, total: string) => `${range} of ${total}`,
  previous: "Prev",
  next: "Next",
  noResults: "Nothing matches these filters.",
  empty: "Nothing here yet.",
  clearFilters: "Clear filters",
  account: (id: string) => `Account ${id}`,
  justNow: "just now",
  stillFunny: "Still funny",
  notFunny: "Not funny",
};

const messages: Messages<typeof en> = {
  en,
  es: {
    previousPeriod: "vs. periodo anterior",
    newInPeriod: "Sin actividad previa para comparar",
    pageSummary: (range, total) => `${range} de ${total}`,
    previous: "Anterior",
    next: "Siguiente",
    noResults: "Nada coincide con estos filtros.",
    empty: "Todavía no hay nada aquí.",
    clearFilters: "Quitar los filtros",
    account: (id) => `Cuenta ${id}`,
    justNow: "ahora mismo",
    stillFunny: "Sigue siendo gracioso",
    notFunny: "No es gracioso",
  },
  zh: {
    previousPeriod: "与上一周期相比",
    newInPeriod: "上一周期没有可比较的数据",
    pageSummary: (range, total) => `第 ${range} 条，共 ${total} 条`,
    previous: "上一页",
    next: "下一页",
    noResults: "没有符合筛选条件的结果。",
    empty: "这里还没有内容。",
    clearFilters: "清除筛选",
    account: (id) => `账户 ${id}`,
    justNow: "刚刚",
    stillFunny: "依然好笑",
    notFunny: "不好笑",
  },
};

export const useAdminMessages = () => messages[useLocale()];

const relativeUnits: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 31_536_000_000], ["month", 2_592_000_000], ["week", 604_800_000], ["day", 86_400_000], ["hour", 3_600_000], ["minute", 60_000],
];

const noSubscription = () => () => {};

// False during server rendering and hydration, true afterwards: local times and greetings depend on the viewer's clock.
export const useHydrated = () => useSyncExternalStore(noSubscription, () => true, () => false);

// Number and date formatting in the interface language. Dates use the viewer's time zone.
export function useFormat() {
  const locale = useLocale();
  return useMemo(() => {
    const lang = htmlLang[locale];
    const number = new Intl.NumberFormat(lang);
    const compact = new Intl.NumberFormat(lang, { notation: "compact", maximumFractionDigits: 1 });
    const percent = new Intl.NumberFormat(lang, { style: "percent", maximumFractionDigits: 0 });
    const ratio = new Intl.NumberFormat(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    const date = new Intl.DateTimeFormat(lang, { dateStyle: "medium" });
    const dateTime = new Intl.DateTimeFormat(lang, { dateStyle: "medium", timeStyle: "short" });
    const day = new Intl.DateTimeFormat(lang, { month: "short", day: "numeric", timeZone: "UTC" });
    const relative = new Intl.RelativeTimeFormat(lang, { numeric: "auto" });
    return {
      locale,
      number: (value: number) => number.format(value),
      // "11–20" with the locale's own range separator; a single number when both ends match (formatRange would add "~").
      range: (start: number, end: number) => (start === end ? number.format(start) : number.formatRange(start, end)),
      compact: (value: number) => (Math.abs(value) < 10_000 ? number.format(value) : compact.format(value)),
      percent: (value: number) => percent.format(value),
      ratio: (value: number) => `${ratio.format(value)}×`,
      date: (iso: string) => date.format(new Date(iso)),
      dateTime: (iso: string) => dateTime.format(new Date(iso)),
      // Dashboard days are UTC calendar days.
      day: (iso: string) => day.format(new Date(iso)),
      ago: (iso: string, justNow: string) => {
        const elapsed = new Date(iso).getTime() - Date.now();
        for (const [unit, size] of relativeUnits) {
          if (Math.abs(elapsed) >= size) return relative.format(Math.round(elapsed / size), unit);
        }
        return justNow;
      },
    };
  }, [locale]);
}

export function TimeText({ iso, relative = false }: { iso: string | null; relative?: boolean }) {
  const format = useFormat();
  const t = useAdminMessages();
  const hydrated = useHydrated();
  if (!iso) return <span className="text-muted">—</span>;
  return (
    <time dateTime={iso} title={hydrated ? format.dateTime(iso) : undefined}>
      {hydrated ? (relative ? format.ago(iso, t.justNow) : format.date(iso)) : iso.slice(0, 10)}
    </time>
  );
}

// A culture's color dot and name; color is never the only cue.
export function CultureLabel({ audience, className }: { audience: AudienceId; className?: string }) {
  const locale = useLocale();
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap ${className ?? ""}`}>
      <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ background: cultureColor[audience] }} />
      {audienceNames[locale][audience]}
    </span>
  );
}

export const shortId = (digest: string) => digest.slice(0, 8);

// English and Spanish counts: "1 rating", "2 ratings". Counts arrive already formatted.
export const plural = (count: string, one: string, other: string) => `${count} ${count === "1" ? one : other}`;

// "Still funny" and "Not funny" totals with the same face icons readers see on the site.
export function RatingCounts({ funny, notFunny }: { funny: number; notFunny: number }) {
  const t = useAdminMessages();
  const format = useFormat();
  return (
    <span className="inline-flex items-center gap-3 whitespace-nowrap tabular-nums">
      <span className="inline-flex items-center gap-1"><LaughIcon className="size-4" /><span className="sr-only">{t.stillFunny}</span>{format.number(funny)}</span>
      <span className="inline-flex items-center gap-1"><MehIcon className="size-4" /><span className="sr-only">{t.notFunny}</span>{format.number(notFunny)}</span>
    </span>
  );
}

export function PageHeading({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex flex-col gap-1">
        <Typography.Heading level={1} className="text-2xl">{title}</Typography.Heading>
        {/* Capped at a readable line length; long page descriptions otherwise run the full width of wide screens. */}
        {description && <Typography.Paragraph size="sm" color="muted" className="max-w-3xl text-pretty">{description}</Typography.Paragraph>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

// Signed change against the previous period; up is good for every metric on the dashboard.
export function TrendChip({ current, previous }: { current: number; previous: number }) {
  const format = useFormat();
  const t = useAdminMessages();
  if (previous === 0) {
    return current > 0 ? <Chip size="sm" variant="soft" color="success" aria-label={t.newInPeriod}><ArrowUp aria-hidden className="size-3" />{format.number(current)}</Chip> : null;
  }
  const change = (current - previous) / previous;
  const Icon = change >= 0 ? ArrowUp : ArrowDown;
  return (
    <Chip size="sm" variant="soft" color={change > 0 ? "success" : change < 0 ? "danger" : "default"} aria-label={`${format.percent(change)} ${t.previousPeriod}`}>
      <Icon aria-hidden className="size-3" />
      {format.percent(Math.abs(change))}
    </Chip>
  );
}

// A KPI tile: label, a large figure, an optional delta, a caption, and an optional sparkline. Figures use tabular
// digits so a tile keeps its width when the range or a refresh changes the number; they change instantly, never count.
export function StatTile({ label, value, trend, caption, chart }: { label: string; value: string; trend?: ReactNode; caption?: ReactNode; chart?: ReactNode }) {
  return (
    <Card className="gap-3">
      <Card.Header>
        <Card.Description>{label}</Card.Description>
      </Card.Header>
      <Card.Content className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-2xl font-semibold tabular-nums">{value}</span>
          {trend}
        </div>
        {caption && <Typography.Paragraph size="xs" color="muted">{caption}</Typography.Paragraph>}
      </Card.Content>
      {chart}
    </Card>
  );
}

// A table's empty state. `empty` means there is no data at all (no filters to blame); otherwise the filters hid
// every row, and `onReset` offers the way back. `action` adds the page's own next step, such as creating a row.
export function NoResults({ children, empty = false, onReset, action }: {
  children?: ReactNode; empty?: boolean; onReset?: () => void; action?: ReactNode;
}) {
  const t = useAdminMessages();
  const Icon = empty ? Tray : Magnifier;
  return (
    <EmptyState className="flex h-full w-full flex-col items-center justify-center gap-3 py-10 text-center">
      <span aria-hidden className="flex size-10 items-center justify-center rounded-full bg-default text-muted">
        <Icon className="size-5" />
      </span>
      <Typography.Paragraph size="sm" color="muted" className="max-w-sm text-pretty">{children ?? (empty ? t.empty : t.noResults)}</Typography.Paragraph>
      {onReset && (
        <Button size="sm" variant="tertiary" onPress={onReset}>
          <FunnelXmark aria-hidden className="size-4" />
          {t.clearFilters}
        </Button>
      )}
      {action}
    </EmptyState>
  );
}

export const pageSize = 10;

// Client-side paging for tables whose rows are already loaded. The page resets to 1 when the filters or the sort
// change (`resetKey`) but stays put when the rows refresh after an edit, and it moves to the row at `focusIndex`
// when that is set, so a row the user just created or edited is on screen when it flashes.
export function usePaged<T>(items: T[], resetKey = "", focusIndex = -1) {
  const [state, setState] = useState({ resetKey, focusIndex, page: 1 });
  let page = state.resetKey === resetKey ? state.page : 1;
  if (state.resetKey !== resetKey || state.focusIndex !== focusIndex) {
    // Adjusting state while rendering (React's pattern for reacting to changed inputs); it settles in one pass.
    if (focusIndex >= 0) page = Math.floor(focusIndex / pageSize) + 1;
    setState({ resetKey, focusIndex, page });
  }
  const pages = Math.max(1, Math.ceil(items.length / pageSize));
  const current = Math.min(page, pages);
  return {
    page: current,
    pages,
    total: items.length,
    rows: items.slice((current - 1) * pageSize, current * pageSize),
    setPage: (next: number) => setState({ resetKey, focusIndex, page: Math.min(Math.max(1, next), pages) }),
  };
}

// Page links around the current page, with gaps marked by null.
function pageList(page: number, pages: number) {
  const wanted = new Set([1, pages, page - 1, page, page + 1].filter((value) => value >= 1 && value <= pages));
  const sorted = [...wanted].sort((a, b) => a - b);
  return sorted.flatMap((value, index) => (index > 0 && value - sorted[index - 1] > 1 ? [null, value] : [value]));
}

export function TablePager({ paged }: { paged: ReturnType<typeof usePaged<unknown>> }) {
  const t = useAdminMessages();
  const format = useFormat();
  if (paged.total === 0) return null;
  const start = (paged.page - 1) * pageSize + 1;
  const end = Math.min(paged.page * pageSize, paged.total);
  return (
    <Pagination size="sm">
      <Pagination.Summary className="tabular-nums">{t.pageSummary(format.range(start, end), format.number(paged.total))}</Pagination.Summary>
      <Pagination.Content>
        <Pagination.Item>
          <Pagination.Previous isDisabled={paged.page === 1} onPress={() => paged.setPage(paged.page - 1)}>
            <Pagination.PreviousIcon />
            {t.previous}
          </Pagination.Previous>
        </Pagination.Item>
        {pageList(paged.page, paged.pages).map((value, index) => (
          <Pagination.Item key={value ?? `gap-${index}`}>
            {value === null
              ? <Pagination.Ellipsis />
              : <Pagination.Link isActive={value === paged.page} onPress={() => paged.setPage(value)}>{format.number(value)}</Pagination.Link>}
          </Pagination.Item>
        ))}
        <Pagination.Item>
          <Pagination.Next isDisabled={paged.page === paged.pages} onPress={() => paged.setPage(paged.page + 1)}>
            {t.next}
            <Pagination.NextIcon />
          </Pagination.Next>
        </Pagination.Item>
      </Pagination.Content>
    </Pagination>
  );
}

// A compact select for table filters; clearing it falls back to "all".
export function FilterSelect({ label, value, options, onChange, className = "w-44" }: {
  label: string; value: string; options: { id: string; label: string }[]; onChange: (value: string) => void; className?: string;
}) {
  return (
    <Select aria-label={label} className={className} value={value} onChange={(next) => onChange(next == null ? "all" : String(next))}>
      <Select.Trigger>
        <Select.Value />
        <Select.Indicator />
      </Select.Trigger>
      <Select.Popover>
        <ListBox>
          {options.map((option) => (
            <ListBox.Item key={option.id} id={option.id} textValue={option.label}>
              {option.label}
              <ListBox.ItemIndicator />
            </ListBox.Item>
          ))}
        </ListBox>
      </Select.Popover>
    </Select>
  );
}

// A table's horizontal scroller. Wide tables scroll sideways on narrower screens, and globals.css draws a soft
// shadow at each edge with more columns beyond it (the row actions are often the hidden last column).
// `busy` marks the rows as updating while the list refreshes after a change.
export function TableScroll({ children, busy = false }: { children: ReactNode; busy?: boolean }) {
  return (
    <div className="admin-table-scroll min-w-0" aria-busy={busy || undefined}>
      <Table.ScrollContainer>{children}</Table.ScrollContainer>
    </div>
  );
}

type RowKey = string | number;
export type RowChange = "created" | "edited" | "removed";

const rowChangeClass: Record<RowChange, string> = { created: "admin-row-created", edited: "admin-row-edited", removed: "admin-row-removed" };

// Feedback on table rows that a create, edit, or delete just touched (styles in globals.css). `mark` records the
// change and refreshes the server data. Created and edited rows flash once the refreshed rows arrive, and the pager
// moves to them (see `focusIndex` and usePaged); a deleted row fades out at once instead of lingering until the
// refresh. Rows in a dynamic Table.Body are cached by item, so pass `dependencies` to Table.Body as well.
export function useRowFeedback() {
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();
  const [changes, setChanges] = useState<ReadonlyMap<RowKey, RowChange>>(() => new Map());

  // Flashes are dropped once they have played, so paging back to a row does not replay them. Removals stay:
  // those rows are gone after the refresh, and if a refresh fails they should not reappear.
  const flashing = !refreshing && [...changes.values()].some((change) => change !== "removed");
  useEffect(() => {
    if (!flashing) return;
    const timer = setTimeout(() => setChanges((current) => new Map([...current].filter(([, change]) => change === "removed"))), 1300);
    return () => clearTimeout(timer);
  }, [flashing]);

  const refresh = () => startRefresh(() => router.refresh());
  // A row's change; a flash waits for the refreshed rows, a removal shows at once.
  const changeOf = (...keys: RowKey[]) => {
    for (const key of keys) {
      const change = changes.get(key);
      if (change === "removed" || (change && !refreshing)) return change;
    }
    return undefined;
  };

  return {
    refreshing,
    refresh,
    mark: (change: RowChange, ...keys: RowKey[]) => {
      setChanges((current) => new Map([...current, ...keys.map((key) => [key, change] as const)]));
      refresh();
    },
    rowClass: (...keys: RowKey[]) => {
      const change = changeOf(...keys);
      return change ? rowChangeClass[change] : undefined;
    },
    // Where the first created or edited row sits in the sorted, filtered rows, for usePaged; -1 when none.
    focusIndex: <T,>(rows: T[], keysOf: (row: T) => RowKey[]) => (flashing
      ? rows.findIndex((row) => { const change = changeOf(...keysOf(row)); return change === "created" || change === "edited"; })
      : -1),
    dependencies: [changes, refreshing] as const,
  };
}
