"use client";

import { Alert, Button, Card, Chip, Description, FieldError, Form, Label, Skeleton, Spinner, Surface, TextArea, TextField, Typography, toast } from "@heroui/react";
import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { audiences, explanationLength, jokeLength, type Joke, type JokeAnalysis } from "@/lib/jokes";
import { ApiError, apiErrorMessage, errorStatus } from "./api-errors";
import { AuthControls, authClient } from "./auth-controls";
import { cultureColors } from "./cultures";
import { audienceNames, htmlLang, useLocale, type Locale, type Messages } from "./locale";
import { CheckIcon } from "./rating-icons";

const en = {
  title: "Share a joke",
  signedOut: "Sign in to share a joke in English, Spanish, or Chinese and rate how each version travels. Anyone can read the adaptations.",
  signedIn: "Write it in English, Spanish, or Chinese. First we tell you what we think makes it funny so you can confirm or correct it; then we keep your wording as the original and make versions for the other two cultures that keep your punchline.",
  label: "Your joke (English, Spanish, or Chinese)",
  placeholder: "I’m reading a book about anti-gravity. It’s impossible to put down.",
  count: (length: number) => `${length} / ${jokeLength.max} characters · at least ${jokeLength.min}`,
  tooShort: `Write at least ${jokeLength.min} characters.`,
  tooLong: `Keep it under ${jokeLength.max} characters.`,
  examples: "Need inspiration? Try one:",
  examplesLabel: "Example jokes",
  // Sample one-liners in the interface language; any of the three languages is accepted.
  samples: [
    "I told my plants a joke. Now they’re in stitches… of moss.",
    "I’m reading a book about anti-gravity. It’s impossible to put down.",
    "Why don’t skeletons fight each other? They don’t have the guts.",
    "My phone battery lasts longer than my New Year’s resolutions.",
  ],
  analyze: "Find the punchline",
  analyzing: "Finding the punchline…",
  analyzeStages: [
    "Reading your joke…",
    "Looking for puns, sound-alikes, and double meanings…",
    "Still reading. Wordplay can take a moment.",
  ],
  analyzeFailedTitle: "Couldn’t read the joke",
  analyzeFailed: "We couldn’t work out this joke right now. Please try again.",
  notAJoke: "That doesn’t look like a joke in English, Spanish, or Chinese. Try a different one.",
  yourJoke: "Your joke",
  reviewTitle: "Here’s what we think makes it funny",
  original: (language: string) => `Original · ${language}`,
  adult: "18+",
  adultLabel: "Adult humor, labeled 18+",
  explanationLabel: "Why it’s funny",
  explanationHint: "Correct it if we misread it, for example a hidden pun, a homophone, or an innuendo. All three versions follow this explanation, and it is shown on your joke as the author's explanation.",
  explanationCount: (length: number) => `${length} / ${explanationLength.max} characters · at least ${explanationLength.min}`,
  explanationTooShort: `Write at least ${explanationLength.min} characters.`,
  explanationTooLong: `Keep it under ${explanationLength.max} characters.`,
  editJoke: "Edit joke",
  failedTitle: "Not adapted",
  failed: "Your joke could not be adapted. Please try again.",
  success: "Your joke is ready in three cultures.",
  successBody: "Readers in each culture can now rate it, and you can follow the results in your personal center.",
  readyVersions: "Versions ready",
  view: "See it in the feed",
  another: "Share another joke",
  pending: "Making 3 versions…",
  adaptStages: [
    "Reading your joke and why it’s funny…",
    "Finding what each culture will recognize…",
    "Rebuilding the wordplay for each language…",
    "Checking that every punchline still lands…",
    "Almost there. Some jokes take a little longer.",
  ],
  adaptHint: "This usually takes 15–30 seconds. Feel free to read the jokes below while you wait.",
  submit: "Make 3 versions",
};

const messages: Messages<typeof en> = {
  en,
  es: {
    title: "Comparte un chiste",
    signedOut: "Inicia sesión para compartir un chiste en inglés, español o chino y calificar cómo viaja cada versión. Cualquiera puede leer las adaptaciones.",
    signedIn: "Escríbelo en inglés, español o chino. Primero te contamos qué creemos que lo hace gracioso para que lo confirmes o lo corrijas; después conservamos tu texto como original y creamos versiones para las otras dos culturas que mantienen tu remate.",
    label: "Tu chiste (en inglés, español o chino)",
    placeholder: "—Camarero, hay una mosca en mi sopa. —Tranquilo, no come mucho.",
    count: (length) => `${length} / ${jokeLength.max} caracteres · mínimo ${jokeLength.min}`,
    tooShort: `Escribe al menos ${jokeLength.min} caracteres.`,
    tooLong: `Usa menos de ${jokeLength.max} caracteres.`,
    examples: "¿Necesitas inspiración? Prueba uno:",
    examplesLabel: "Chistes de ejemplo",
    samples: [
      "—Camarero, hay una mosca en mi sopa. —Tranquilo, no come mucho.",
      "Mi médico me dijo que caminara diez kilómetros al día. Llevo una semana y ya estoy a setenta de casa.",
      "—¿Por qué los pájaros no usan Facebook? —Porque ya tienen Twitter.",
      "La batería de mi móvil dura más que mis propósitos de Año Nuevo.",
    ],
    analyze: "Encontrar el remate",
    analyzing: "Buscando el remate…",
    analyzeStages: [
      "Leyendo tu chiste…",
      "Buscando juegos de palabras, homófonos y dobles sentidos…",
      "Seguimos leyendo. Los juegos de palabras llevan su tiempo.",
    ],
    analyzeFailedTitle: "No pudimos leer el chiste",
    analyzeFailed: "No pudimos entender este chiste en este momento. Inténtalo de nuevo.",
    notAJoke: "Eso no parece un chiste en inglés, español o chino. Prueba con otro.",
    yourJoke: "Tu chiste",
    reviewTitle: "Esto es lo que creemos que lo hace gracioso",
    original: (language) => `Original · ${language}`,
    adult: "18+",
    adultLabel: "Humor para adultos, marcado como 18+",
    explanationLabel: "Por qué tiene gracia",
    explanationHint: "Corrígelo si lo entendimos mal, por ejemplo un juego de palabras oculto, un homófono o un doble sentido. Las tres versiones siguen esta explicación, y se muestra en tu chiste como explicación del autor.",
    explanationCount: (length) => `${length} / ${explanationLength.max} caracteres · mínimo ${explanationLength.min}`,
    explanationTooShort: `Escribe al menos ${explanationLength.min} caracteres.`,
    explanationTooLong: `Usa menos de ${explanationLength.max} caracteres.`,
    editJoke: "Editar chiste",
    failedTitle: "No se pudo adaptar",
    failed: "No se pudo adaptar tu chiste. Inténtalo de nuevo.",
    success: "Tu chiste ya está listo en tres culturas.",
    successBody: "Los lectores de cada cultura ya pueden calificarlo, y puedes seguir los resultados en tu centro personal.",
    readyVersions: "Versiones listas",
    view: "Verlo entre los chistes",
    another: "Compartir otro chiste",
    pending: "Creando 3 versiones…",
    adaptStages: [
      "Leyendo tu chiste y por qué tiene gracia…",
      "Buscando lo que cada cultura reconocerá…",
      "Reconstruyendo los juegos de palabras en cada idioma…",
      "Comprobando que cada remate siga funcionando…",
      "Ya casi está. Algunos chistes tardan un poco más.",
    ],
    adaptHint: "Suele tardar entre 15 y 30 segundos. Mientras tanto, puedes leer los chistes de abajo.",
    submit: "Crear 3 versiones",
  },
  zh: {
    title: "分享一个笑话",
    signedOut: "登录后即可用英文、西班牙文或中文分享笑话，并为每个版本的“旅行效果”评分。所有人都可以阅读改编版本。",
    signedIn: "用英文、西班牙文或中文写下你的笑话。我们会先说出我们理解的笑点，请你确认或修改；然后保留你的原文，并为另外两种文化写出保留笑点的版本。",
    label: "你的笑话（英文、西班牙文或中文）",
    placeholder: "我在读一本关于反重力的书，根本放不下来。",
    count: (length) => `${length} / ${jokeLength.max} 个字符 · 至少 ${jokeLength.min} 个`,
    tooShort: `请至少输入 ${jokeLength.min} 个字符。`,
    tooLong: `请控制在 ${jokeLength.max} 个字符以内。`,
    examples: "需要灵感？试试这些：",
    examplesLabel: "示例笑话",
    samples: [
      "我在读一本关于反重力的书，根本放不下来。",
      "我的减肥计划非常成功：成功坚持了三天。",
      "我跟家里的绿萝讲了个笑话，它笑得叶子都黄了。",
      "手机电池都比我的新年计划坚持得久。",
    ],
    analyze: "分析笑点",
    analyzing: "正在分析笑点…",
    analyzeStages: [
      "正在阅读你的笑话…",
      "正在寻找双关、谐音和一语双关…",
      "还在分析，文字游戏需要一点时间。",
    ],
    analyzeFailedTitle: "未能读懂笑话",
    analyzeFailed: "我们暂时无法分析这个笑话，请重试。",
    notAJoke: "这看起来不像英文、西班牙文或中文的笑话。换一个试试吧。",
    yourJoke: "你的笑话",
    reviewTitle: "我们认为它的笑点在这里",
    original: (language) => `原文 · ${language}`,
    adult: "18+",
    adultLabel: "成人幽默，标记为 18+",
    explanationLabel: "笑点说明",
    explanationHint: "如果我们理解错了，请直接修改，比如隐藏的双关、谐音或暗示。三个版本都会按照这段说明来改编，它也会作为“作者说明”显示在笑话上。",
    explanationCount: (length) => `${length} / ${explanationLength.max} 个字符 · 至少 ${explanationLength.min} 个`,
    explanationTooShort: `请至少输入 ${explanationLength.min} 个字符。`,
    explanationTooLong: `请控制在 ${explanationLength.max} 个字符以内。`,
    editJoke: "修改笑话",
    failedTitle: "改编失败",
    failed: "你的笑话未能改编，请重试。",
    success: "你的笑话已有三种文化版本。",
    successBody: "各个文化的读者现在都可以为它评分，你也可以在个人中心查看结果。",
    readyVersions: "已完成的版本",
    view: "在列表中查看",
    another: "再分享一个笑话",
    pending: "正在生成 3 个版本…",
    adaptStages: [
      "正在阅读你的笑话和笑点说明…",
      "正在寻找每种文化都熟悉的说法…",
      "正在为每种语言重建文字游戏…",
      "正在检查每个笑点是否依然成立…",
      "马上就好。有些笑话需要多花一点时间。",
    ],
    adaptHint: "通常需要 15–30 秒。等待时可以先看看下面的笑话。",
    submit: "生成 3 个版本",
  },
};

// Seconds after which each stage of a long wait appears; the texts live in each component's messages.
export const analyzeStageTimes = [0, 4, 12] as const;
export const adaptStageTimes = [0, 5, 12, 20, 32] as const;

// A long request (analysis takes seconds, adaptation 15–30 s) should read as progress rather than a frozen spinner:
// the status advances through stages on a schedule, each new line fading in. Screen readers hear each stage once
// through a status region that stays mounted, so even the first stage is announced; the visual copy is hidden from
// them to avoid reading it twice.
export function WaitStatus({ active, stages, times, hint }: {
  active: boolean;
  stages: readonly string[];
  times: readonly number[];
  hint?: string;
}) {
  const [stage, setStage] = useState(0);
  const [wasActive, setWasActive] = useState(active);
  if (wasActive !== active) {
    setWasActive(active);
    setStage(0);
  }
  useEffect(() => {
    if (!active) return;
    const timers = times.map((seconds, index) => setTimeout(() => setStage(index), seconds * 1000));
    return () => timers.forEach(clearTimeout);
  }, [active, times]);
  const text = stages[Math.min(stage, stages.length - 1)];

  return (
    <>
      <span role="status" className="sr-only">{active ? text : ""}</span>
      {active && (
        <Surface variant="secondary" aria-hidden="true" className="flex items-start gap-3 rounded-2xl p-4 animate-fade-in">
          {/* A slow turn instead of none under reduced motion, so a long wait still looks alive. */}
          <Spinner size="sm" className="mt-0.5 motion-reduce:animate-[spin_4s_linear_infinite]" />
          <div className="flex flex-col gap-1">
            <Typography.Paragraph key={stage} size="sm" weight="medium" className="animate-fade-in">{text}</Typography.Paragraph>
            {hint && <Typography.Paragraph size="xs" color="muted">{hint}</Typography.Paragraph>}
          </div>
        </Surface>
      )}
    </>
  );
}

// The analysis plus the interface language its punchline was written in.
type Review = JokeAnalysis & { locale: Locale };
type Step = "write" | "review" | "done";

export function JokeForm({ onCreated, onView }: { onCreated: (joke: Joke) => void; onView: (joke: Joke) => void }) {
  const { data: session, isPending } = authClient.useSession();
  const locale = useLocale();
  const t = messages[locale];
  // The session store can resolve mid-hydration; render the server's placeholder until hydration finishes.
  const hydrated = useSyncExternalStore(() => () => {}, () => true, () => false);
  const [body, setBody] = useState("");
  const [review, setReview] = useState<Review | null>(null);
  const [explanation, setExplanation] = useState("");
  const [created, setCreated] = useState<Joke | null>(null);
  const [busy, setBusy] = useState<"analyze" | "adapt" | null>(null);
  // Keep the status, not the text, so the message follows language switches.
  const [failure, setFailure] = useState<{ step: "analyze" | "adapt"; status: number | null } | null>(null);
  // Becomes true once the member moves between steps; only then do steps animate in and take focus.
  const [moved, setMoved] = useState(false);
  const stepRef = useRef<HTMLDivElement>(null);
  const step: Step = created ? "done" : review ? "review" : "write";

  // The control that started a step change disappears with the old step, which drops focus to the page. Move it to the
  // new step's heading (or the joke field when writing again), unless the member has meanwhile focused something else.
  useEffect(() => {
    const container = stepRef.current;
    if (!moved || !container) return;
    const focused = document.activeElement;
    if (focused && focused !== document.body && !container.parentElement?.contains(focused)) return;
    container.querySelector<HTMLElement>(step === "write" ? "textarea" : "[data-step-heading]")?.focus({ preventScroll: true });
  }, [step, moved]);

  async function analyze(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy("analyze");
    setFailure(null);
    try {
      const response = await fetch("/api/jokes/analyze", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ body: body.trim(), locale }),
      });
      if (response.status !== 200) throw new ApiError(response.status);
      const analysis = await response.json() as JokeAnalysis;
      setReview({ ...analysis, locale });
      setExplanation(analysis.punchline);
      setMoved(true);
    } catch (reason) {
      setFailure({ step: "analyze", status: errorStatus(reason) });
    } finally {
      setBusy(null);
    }
  }

  async function adapt(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy("adapt");
    setFailure(null);
    try {
      const response = await fetch("/api/jokes", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: body.trim(), explanation: explanation.trim() }),
      });
      if (response.status !== 201) throw new ApiError(response.status);
      const joke = await response.json() as Joke;
      onCreated(joke);
      setBody("");
      setReview(null);
      setExplanation("");
      setCreated(joke);
      setMoved(true);
      // The toast reaches members who scrolled away to read while they waited; the card below celebrates in place.
      toast.success(t.success, { actionProps: { children: t.view, onPress: () => onView(joke) } });
    } catch (reason) {
      setFailure({ step: "adapt", status: errorStatus(reason) });
    } finally {
      setBusy(null);
    }
  }

  function editJoke() {
    setReview(null);
    setFailure(null);
    setMoved(true);
  }

  function shareAnother() {
    setCreated(null);
    setMoved(true);
  }

  function failureMessage({ step, status }: { step: "analyze" | "adapt"; status: number | null }) {
    if (step === "analyze") {
      if (status === 422) return t.notAJoke;
      if (status === 502) return t.analyzeFailed;
      return apiErrorMessage(locale, status, t.analyzeFailed);
    }
    return apiErrorMessage(locale, status, t.failed);
  }

  if (!hydrated || isPending) return <Skeleton className="h-56 rounded-3xl" />;

  if (!session) {
    return (
      <Card aria-labelledby="share-title">
        <Card.Header>
          <Card.Title id="share-title">{t.title}</Card.Title>
          <Card.Description>{t.signedOut}</Card.Description>
        </Card.Header>
        <Card.Footer>
          <AuthControls />
        </Card.Footer>
      </Card>
    );
  }

  const failureAlert = failure && (
    <Alert status="danger">
      <Alert.Indicator />
      <Alert.Content>
        <Alert.Title>{failure.step === "analyze" ? t.analyzeFailedTitle : t.failedTitle}</Alert.Title>
        <Alert.Description>{failureMessage(failure)}</Alert.Description>
      </Alert.Content>
    </Alert>
  );

  // Each step replaces the card's content in place: the card stays, and the new step rises in (a fade under reduced
  // motion). The success step choreographs its own entrance instead, so nothing enters twice.
  const stepClass = `flex flex-col gap-3 ${moved && step !== "done" ? "animate-rise-in" : ""}`;
  const heading = (text: string) => (
    <Card.Title id="share-title" data-step-heading tabIndex={-1} className="outline-none">{text}</Card.Title>
  );

  if (created) {
    // Title and actions arrive together; then each culture's version lands like a passport stamp, with shrinking gaps.
    const stampDelays = ["motion-safe:[animation-delay:90ms]", "motion-safe:[animation-delay:150ms]", "motion-safe:[animation-delay:200ms]"];
    return (
      <Card aria-labelledby="share-title">
        <div ref={stepRef} key="done" className={stepClass}>
          <Card.Header className="animate-rise-in">
            {heading(t.success)}
            <Card.Description>{t.successBody}</Card.Description>
          </Card.Header>
          <Card.Content>
            <ul aria-label={t.readyVersions} className="flex flex-wrap gap-2">
              {audiences.map((audience, index) => (
                <li key={audience.id} className={`motion-safe:animate-stamp-in motion-reduce:animate-fade-in ${stampDelays[index] ?? ""}`}>
                  <Chip variant="soft" color={cultureColors[audience.id]}>
                    <CheckIcon />
                    {audienceNames[locale][audience.id]}
                  </Chip>
                </li>
              ))}
            </ul>
          </Card.Content>
          <Card.Footer className="flex-wrap gap-3 animate-fade-in">
            <Button onPress={() => onView(created)}>{t.view}</Button>
            <Button variant="tertiary" onPress={shareAnother}>{t.another}</Button>
          </Card.Footer>
        </div>
      </Card>
    );
  }

  if (review) {
    const explanationTrimmed = explanation.trim().length;
    return (
      <Card aria-labelledby="share-title" aria-busy={busy !== null}>
        <div ref={stepRef} key="review" className={stepClass}>
          <Card.Header>{heading(t.reviewTitle)}</Card.Header>
          <Card.Content>
            <Form className="flex flex-col gap-4" onSubmit={adapt}>
              <div className="flex flex-col gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Typography.Paragraph size="sm" weight="medium">{t.yourJoke}</Typography.Paragraph>
                  <Chip size="sm" variant="soft" color={cultureColors[review.sourceLanguage]}>
                    {t.original(audienceNames[locale][review.sourceLanguage])}
                  </Chip>
                  {review.adult && <Chip size="sm" variant="soft" color="danger" title={t.adultLabel}>{t.adult}</Chip>}
                </div>
                <Typography.Paragraph lang={htmlLang[review.sourceLanguage]} className="whitespace-pre-line">{body.trim()}</Typography.Paragraph>
              </div>
              <TextField name="explanation" isRequired value={explanation} onChange={setExplanation} maxLength={explanationLength.max}
                isDisabled={busy !== null}
                validate={(value) => {
                  const trimmed = value.trim().length;
                  if (trimmed < explanationLength.min) return t.explanationTooShort;
                  if (trimmed > explanationLength.max) return t.explanationTooLong;
                  return null;
                }}>
                <Label>{t.explanationLabel}</Label>
                <TextArea rows={4} lang={htmlLang[review.locale]} />
                <Description>{t.explanationHint} {t.explanationCount(explanationTrimmed)}</Description>
                <FieldError />
              </TextField>
              {failureAlert}
              <WaitStatus active={busy === "adapt"} stages={t.adaptStages} times={adaptStageTimes} hint={t.adaptHint} />
              <div className="flex flex-wrap gap-3">
                <Button type="submit" isPending={busy === "adapt"}>
                  {({ isPending: pending }) => (
                    <>
                      {pending && <Spinner size="sm" color="current" />}
                      {pending ? t.pending : t.submit}
                    </>
                  )}
                </Button>
                <Button variant="tertiary" isDisabled={busy !== null} onPress={editJoke}>{t.editJoke}</Button>
              </div>
            </Form>
          </Card.Content>
        </div>
      </Card>
    );
  }

  const length = body.trim().length;

  return (
    <Card aria-labelledby="share-title" aria-busy={busy !== null}>
      <div ref={stepRef} key="write" className={stepClass}>
        <Card.Header>
          {heading(t.title)}
          <Card.Description>{t.signedIn}</Card.Description>
        </Card.Header>
        <Card.Content>
          <Form className="flex flex-col gap-4" onSubmit={analyze}>
            <TextField name="body" isRequired value={body} onChange={setBody} maxLength={jokeLength.max} isDisabled={busy !== null}
              validate={(value) => {
                const trimmed = value.trim().length;
                if (trimmed < jokeLength.min) return t.tooShort;
                if (trimmed > jokeLength.max) return t.tooLong;
                return null;
              }}>
              <Label>{t.label}</Label>
              <TextArea rows={4} placeholder={t.placeholder} />
              <Description>{t.count(length)}</Description>
              <FieldError />
            </TextField>
            <div className="flex flex-col gap-2">
              <Description>{t.examples}</Description>
              <ul aria-label={t.examplesLabel} className="flex flex-wrap gap-2">
                {t.samples.map((example) => (
                  <li key={example}>
                    <Button size="sm" variant="tertiary" className="h-auto rounded-full py-1.5 text-left whitespace-normal" lang={htmlLang[locale]}
                      isDisabled={busy !== null} onPress={() => setBody(example)}>
                      {example}
                    </Button>
                  </li>
                ))}
              </ul>
            </div>
            {failureAlert}
            <WaitStatus active={busy === "analyze"} stages={t.analyzeStages} times={analyzeStageTimes} />
            <div className="flex">
              <Button type="submit" isPending={busy === "analyze"}>
                {({ isPending: pending }) => (
                  <>
                    {pending && <Spinner size="sm" color="current" />}
                    {pending ? t.analyzing : t.analyze}
                  </>
                )}
              </Button>
            </div>
          </Form>
        </Card.Content>
      </div>
    </Card>
  );
}
