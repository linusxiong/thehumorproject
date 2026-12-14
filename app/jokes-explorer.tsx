"use client";

import {
  Alert, Button, Chip, Description, EmptyState, Label, ListBox, Select, Skeleton, Spinner, ToggleButton, ToggleButtonGroup, Typography,
} from "@heroui/react";
import { startTransition, useCallback, useEffect, useRef, useState, ViewTransition } from "react";
import { audiences, isAudienceId, type Joke } from "@/lib/jokes";
import { ApiError, apiErrorMessage, errorStatus } from "./api-errors";
import { authClient } from "./auth-controls";
import { sourceName } from "./cultures";
import { HomeHero, HomeStats, HowItWorks } from "./home-sections";
import { JokeCard } from "./joke-card";
import { JokeForm } from "./joke-form";
import { audienceCultures, nativeNames, setLocale, useLocale, type Messages } from "./locale";

const en = {
  language: "Your language",
  languageHint: "Sets the interface language and which version of each joke opens first.",
  feedTitle: "Jokes from around the world",
  count: (count: number) => `${count} ${count === 1 ? "joke" : "jokes"}`,
  loaded: (count: number) => `${count} ${count === 1 ? "joke" : "jokes"} loaded`,
  loadingJokes: "Loading jokes",
  loading: "Loading…",
  refresh: "Refresh",
  loadFailed: "The jokes could not be loaded. Please try again.",
  errorTitle: "A little interruption",
  retry: "Try again",
  emptyTitle: "No jokes have crossed a border yet",
  emptyBody: "Be the first: share a joke in English, Spanish, or Chinese and see how it travels.",
  filterLabel: "Show",
  filters: { all: "All", member: "Members", import: sourceName("Qiushibaike", "en"), demo: "Demo" },
  sortLabel: "Sort by",
  sorts: { recommended: "Recommended", newest: "Newest", rated: "Most rated" },
  noMatch: "No jokes match this filter yet.",
  showAll: "Show all jokes",
  shareFirst: "Share a joke",
};

const messages: Messages<typeof en> = {
  en,
  es: {
    language: "Tu idioma",
    languageHint: "Define el idioma de la interfaz y qué versión de cada chiste se abre primero.",
    feedTitle: "Chistes de todo el mundo",
    count: (count) => `${count} ${count === 1 ? "chiste" : "chistes"}`,
    loaded: (count) => `${count} ${count === 1 ? "chiste cargado" : "chistes cargados"}`,
    loadingJokes: "Cargando chistes",
    loading: "Cargando…",
    refresh: "Actualizar",
    loadFailed: "No se pudieron cargar los chistes. Inténtalo de nuevo.",
    errorTitle: "Una pequeña interrupción",
    retry: "Reintentar",
    emptyTitle: "Ningún chiste ha cruzado la frontera todavía",
    emptyBody: "Sé el primero: comparte un chiste en inglés, español o chino y mira cómo viaja.",
    filterLabel: "Mostrar",
    filters: { all: "Todos", member: "Miembros", import: sourceName("Qiushibaike", "es"), demo: "Demo" },
    sortLabel: "Ordenar por",
    sorts: { recommended: "Recomendados", newest: "Más recientes", rated: "Más votados" },
    noMatch: "Todavía no hay chistes con este filtro.",
    showAll: "Mostrar todos los chistes",
    shareFirst: "Compartir un chiste",
  },
  zh: {
    language: "你的语言",
    languageHint: "设置界面语言，以及每个笑话优先显示的版本。",
    feedTitle: "来自世界各地的笑话",
    count: (count) => `${count} 个笑话`,
    loaded: (count) => `已加载 ${count} 个笑话`,
    loadingJokes: "正在加载笑话",
    loading: "加载中…",
    refresh: "刷新",
    loadFailed: "笑话加载失败，请重试。",
    errorTitle: "出了点小状况",
    retry: "重试",
    emptyTitle: "还没有笑话跨出国门",
    emptyBody: "来当第一个吧：用英文、西班牙文或中文分享一个笑话，看看它能走多远。",
    filterLabel: "显示",
    filters: { all: "全部", member: "会员", import: sourceName("Qiushibaike", "zh"), demo: "示例" },
    sortLabel: "排序",
    sorts: { recommended: "推荐", newest: "最新", rated: "评分最多" },
    noMatch: "暂时没有符合筛选条件的笑话。",
    showAll: "显示全部笑话",
    shareFirst: "分享笑话",
  },
};

type Filter = keyof typeof en.filters;
type Sort = keyof typeof en.sorts;
const isSort = (key: unknown): key is Sort => typeof key === "string" && key in en.sorts;
// Random position per joke for the Recommended order; jokes added later (no rank) go first.
type Shuffle = Record<number, number>;
type Feed = { key: string; jokes: Joke[]; shuffle: Shuffle; failed: { status: number | null } | null };

const shuffled = (jokes: Joke[]): Shuffle => Object.fromEntries(jokes.map((joke) => [joke.id, Math.random()]));

// Ratings the viewer can see; hidden totals count as zero so sorting never leaks them.
const visibleRatings = (joke: Joke) => joke.revealed
  ? joke.adaptations.reduce((sum, item) => sum + (item.funny ?? 0) + (item.not_funny ?? 0), 0)
  : 0;

let scrollRequest = 0;

// Scroll to a section and move focus into it once the scroll settles. Smooth scrolling is movement, so it follows the
// reduced-motion preference. Browsers with scroll promises wait for the scroll to finish; elsewhere `await` on the
// returned undefined continues at once, which is the previous behavior. A newer request cancels an older one's focus.
async function scrollToElement(element: HTMLElement | null, focusTarget: HTMLElement | null) {
  if (!element) return;
  const request = ++scrollRequest;
  const behavior = matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";
  await (element.scrollIntoView({ behavior, block: "start" }) as unknown as Promise<void> | undefined);
  if (request === scrollRequest) focusTarget?.focus({ preventScroll: true });
}

function scrollToSection(id: string) {
  const section = document.getElementById(id);
  scrollToElement(section, section?.querySelector<HTMLElement>("textarea, button") ?? null);
}

export function JokesExplorer() {
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const userId = session?.user.id;
  const locale = useLocale();
  const t = messages[locale];
  const [feed, setFeed] = useState<Feed | null>(null);
  const [revision, setRevision] = useState(0);
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("recommended");
  const feedKey = `${userId ?? "guest"}:${revision}`;
  // The first load replaces the skeleton directly; later loads (refresh, another account) crossfade the list, since
  // the reader is already looking at it. Keeping the first load out of a view transition also keeps it from freezing
  // the hero entrance, which may still be playing.
  const loadedOnce = useRef(false);

  // Ratings and revealed totals depend on the viewer, so reload whenever the signed-in user changes.
  useEffect(() => {
    if (sessionPending) return;
    const controller = new AbortController();
    fetch("/api/jokes", { signal: controller.signal, cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new ApiError(response.status);
        const jokes = await response.json() as Joke[];
        if (controller.signal.aborted) return;
        const show = () => setFeed({ key: feedKey, jokes, shuffle: shuffled(jokes), failed: null });
        if (loadedOnce.current) startTransition(show);
        else show();
        loadedOnce.current = true;
      })
      .catch((reason: unknown) => {
        if (!controller.signal.aborted) {
          setFeed((current) => ({ key: feedKey, jokes: current?.jokes ?? [], shuffle: current?.shuffle ?? {}, failed: { status: errorStatus(reason) } }));
        }
      });
    return () => controller.abort();
  }, [feedKey, sessionPending]);

  function updateJokes(update: (jokes: Joke[]) => Joke[]) {
    setFeed((current) => (current ? { ...current, jokes: update(current.jokes) } : current));
  }

  // Stable, so the memoized cards that did not change skip re-rendering when one joke is replaced.
  const replaceJoke = useCallback((next: Joke) => {
    setFeed((current) => (current ? { ...current, jokes: current.jokes.map((joke) => (joke.id === next.id ? next : joke)) } : current));
  }, []);

  const jokes = feed?.jokes ?? [];
  const busy = sessionPending || feed?.key !== feedKey;
  // Server-side failures get the feed's own message: the shared 502/503 texts describe adapting a joke, not loading.
  const error = busy || !feed?.failed ? null
    : (feed.failed.status ?? 0) >= 500 ? t.loadFailed : apiErrorMessage(locale, feed.failed.status, t.loadFailed);
  const shuffle = feed?.shuffle ?? {};
  const order = (a: Joke, b: Joke) => {
    if (sort === "recommended") return (shuffle[a.id] ?? -1) - (shuffle[b.id] ?? -1);
    return (sort === "rated" ? visibleRatings(b) - visibleRatings(a) : 0) || b.created_at.localeCompare(a.created_at);
  };
  const shown = jokes.filter((joke) => filter === "all" || joke.origin === filter).sort(order);

  // Filter and sort changes run as transitions, so the list crossfades (<ViewTransition update="feed-swap"> below).
  // Choosing Recommended again draws a fresh random order.
  function chooseFilter(key: Filter) {
    startTransition(() => setFilter(key));
  }

  function chooseSort(key: Sort) {
    startTransition(() => {
      if (key === "recommended") setFeed((current) => (current ? { ...current, shuffle: shuffled(current.jokes) } : current));
      setSort(key);
    });
  }

  // After sharing: bring the new card into view and focus it, or the feed itself when a filter hides the card.
  function showJoke(joke: Joke) {
    const card = document.getElementById(`joke-${joke.id}`);
    const feed = document.getElementById("feed");
    scrollToElement(card ?? feed, card ?? document.getElementById("feed-title"));
  }

  return (
    <div className="flex flex-col gap-16">
      <HomeHero onShare={() => scrollToSection("share")} onRead={() => scrollToSection("feed")} />
      <HomeStats jokes={jokes} loading={busy && jokes.length === 0} failed={!!error && jokes.length === 0} />
      <HowItWorks />

      <section id="share" className="scroll-mt-6">
        <JokeForm onCreated={(joke) => updateJokes((current) => [joke, ...current.filter((item) => item.id !== joke.id)])} onView={showJoke} />
      </section>

      <section id="feed" aria-labelledby="feed-title" aria-busy={busy} className="flex scroll-mt-6 flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <Typography.Heading id="feed-title" level={2} tabIndex={-1} className="outline-none">{t.feedTitle}</Typography.Heading>
            {!busy && !error && <Chip size="sm" variant="soft" color="accent">{t.count(jokes.length)}</Chip>}
          </div>
          <Button size="sm" variant="tertiary" onPress={() => setRevision((value) => value + 1)} isPending={busy}>
            {({ isPending }) => (
              <>
                {isPending && <Spinner size="sm" color="current" />}
                {isPending ? t.loading : t.refresh}
              </>
            )}
          </Button>
        </div>

        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <Select className="w-full sm:w-80" value={locale} onChange={(value) => { if (isAudienceId(value)) setLocale(value); }}>
            <Label>{t.language}</Label>
            <Select.Trigger>
              <Select.Value>{({ defaultChildren, isPlaceholder }) => (isPlaceholder ? defaultChildren : nativeNames[locale])}</Select.Value>
              <Select.Indicator />
            </Select.Trigger>
            <Description>{t.languageHint}</Description>
            <Select.Popover>
              <ListBox>
                {audiences.map((audience) => (
                  <ListBox.Item key={audience.id} id={audience.id} textValue={nativeNames[audience.id]}>
                    <div className="flex flex-col">
                      <Label>{nativeNames[audience.id]}</Label>
                      <Description>{audienceCultures[locale][audience.id]}</Description>
                    </div>
                    <ListBox.ItemIndicator />
                  </ListBox.Item>
                ))}
              </ListBox>
            </Select.Popover>
          </Select>
          <div className="flex flex-wrap items-center gap-3">
            <ToggleButtonGroup aria-label={t.filterLabel} size="sm" selectionMode="single" disallowEmptySelection
              selectedKeys={[filter]} onSelectionChange={(keys) => {
                const [key] = keys;
                if (key === "all" || key === "member" || key === "import" || key === "demo") chooseFilter(key);
              }}>
              {(Object.keys(t.filters) as Filter[]).map((key) => (
                <ToggleButton key={key} id={key}>{t.filters[key]}</ToggleButton>
              ))}
            </ToggleButtonGroup>
            <ToggleButtonGroup aria-label={t.sortLabel} size="sm" selectionMode="single" disallowEmptySelection
              selectedKeys={[sort]} onSelectionChange={(keys) => {
                const [key] = keys;
                if (isSort(key)) chooseSort(key);
              }}>
              {(Object.keys(t.sorts) as Sort[]).map((key) => (
                <ToggleButton key={key} id={key}>{t.sorts[key]}</ToggleButton>
              ))}
            </ToggleButtonGroup>
          </div>
        </div>

        <div aria-live="polite" aria-atomic="true" className="sr-only">
          {busy ? t.loadingJokes : error ? error : t.loaded(shown.length)}
        </div>
        <ViewTransition update="feed-swap" default="none">
          <div className="flex flex-col">
            {error ? (
              <Alert status="danger">
                <Alert.Indicator />
                <Alert.Content><Alert.Title>{t.errorTitle}</Alert.Title><Alert.Description>{error}</Alert.Description></Alert.Content>
                <Button size="sm" variant="tertiary" onPress={() => setRevision((value) => value + 1)}>{t.retry}</Button>
              </Alert>
            ) : busy && jokes.length === 0 ? (
              <div className="flex flex-col gap-5" aria-hidden="true">
                {Array.from({ length: 3 }, (_, index) => <Skeleton key={index} className="h-72 rounded-3xl" />)}
              </div>
            ) : jokes.length === 0 ? (
              <EmptyState className="flex flex-col items-center gap-3 py-16 text-center">
                <Typography.Heading level={3}>{t.emptyTitle}</Typography.Heading>
                <Typography.Paragraph size="sm" color="muted">{t.emptyBody}</Typography.Paragraph>
                <Button size="sm" onPress={() => scrollToSection("share")}>{t.shareFirst}</Button>
              </EmptyState>
            ) : shown.length === 0 ? (
              <EmptyState className="flex flex-col items-center gap-3 py-16 text-center">
                <Typography.Paragraph size="sm" color="muted">{t.noMatch}</Typography.Paragraph>
                <Button size="sm" variant="tertiary" onPress={() => chooseFilter("all")}>{t.showAll}</Button>
              </EmptyState>
            ) : (
              <div className="flex flex-col gap-5">
                {shown.map((joke) => (
                  // Up to 200 cards, all below the fold: off-screen ones skip rendering until they near the viewport, with a
                  // remembered size (estimate first) so the scrollbar stays steady. The clip margin keeps the card's own
                  // shadow from being cut by the paint containment. Focusable only from script, as the target of "See it
                  // in the feed" after sharing.
                  <div key={joke.id} id={`joke-${joke.id}`} tabIndex={-1}
                    className="scroll-mt-6 rounded-3xl outline-none [content-visibility:auto] [contain-intrinsic-size:auto_none_auto_28rem] [overflow-clip-margin:0.75rem] focus-visible:focus-ring">
                    <JokeCard joke={joke} signedIn={!!session} onChange={replaceJoke} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </ViewTransition>
      </section>
    </div>
  );
}
