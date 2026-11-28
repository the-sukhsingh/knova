import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpenCheck,
  Check,
  ChevronRight,
  CircleHelp,
  Clock3,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import { GoogleSignInButton } from "#/components/google-sign-in-button";
import { SiteHeader } from "#/components/site-header";
import { buttonClass, interactiveSurfaceClass, surfaceClass } from "#/components/ui/tokens";
import { cn } from "#/lib/utils";
import {
  getPublishedLesson,
  getPublishedLessons,
} from "#/lib/learning.data.functions";
import { submitLessonFeedback } from "#/lib/learning.functions";
import {
  flushLearningEvents,
  initializeFlagsmith,
  trackLearningEvent,
} from "#/lib/flagsmith-client";
import { createSupabaseBrowserClient } from "#/lib/supabase/client";
import { validateLibrarySearch } from "#/lib/library-search";
import type { Lesson } from "#/data/lessons";
import "../tensorium-design.css";
import workspaceCss from "../tensorium/workspace.css?url";
import { ALL_UP_CHAPTERS } from "../tensorium/lib/content-service";
import { DocumentCompiler } from "../tensorium/lib/document-compiler";
import { AnchoredSuggestions } from "../components/anchored-suggestions";
import { ReferenceWorkspace } from "../tensorium/reference/workspace";
import {
  getSubjectBySlug,
  getAllChaptersFlattened,
} from "../tensorium/reference/data/mock";
import { useProgress } from "../tensorium/reference/lib/progress";
import { saveReadingHistory } from "../lib/reading-history";
import { getReaderContentEdits } from "../lib/content-edits.functions";
import { blockKey, type ServedEdit } from "../lib/content-rollout";
import { lessons as starterLessons } from "../data/lessons";
import { CommunityEdit } from "../components/community-edit";
import { ChapterStars } from "../components/chapter-stars";
import { getChapterStars, type ChapterStarSummary } from "#/lib/chapter-stars.functions";

export const Route = createFileRoute("/lessons/$slug")({
  validateSearch: validateLibrarySearch,
  loader: async ({ params }) => {
    const noStars = {
      enabled: false,
      totalStars: 0,
      userStarred: false,
      uniquePatchers: 0,
      patchers: [],
    };
    const [lesson, { lessons }, rollout, chapterStars] = await Promise.all([
      getPublishedLesson({ data: params.slug }),
      getPublishedLessons(),
      getReaderContentEdits({ data: params.slug }).catch(() => ({
        edits: [] as ServedEdit[],
        submissions: false,
        version: "",
      })),
      getChapterStars({ data: params.slug }).catch(() => noStars),
    ]);
    const subject =
      lessons.find(
        (item) =>
          item.subject.toLowerCase().replace(/[^a-z0-9]+/g, "-") ===
          params.slug,
      )?.subject ?? getSubjectBySlug(params.slug)?.title;
    return { lesson, subject, rollout, chapterStars };
  },
  head: ({ loaderData }) => ({
    meta: [
      {
        title: loaderData?.lesson
          ? `${loaderData.lesson.title} | Commonroom`
          : loaderData?.subject
            ? `${loaderData.subject} | Commonroom`
            : "Lesson unavailable | Commonroom",
      },
    ],
    links: [{ rel: "stylesheet", href: workspaceCss }],
  }),
  component: LessonPage,
});

function LessonPage() {
  const { lesson, subject, rollout, chapterStars } = Route.useLoaderData();
  const librarySearch = Route.useSearch();
  const { slug } = Route.useParams();
  if (!lesson && subject) return <ReferenceWorkspace subjectSlug={slug} />;
  if (!lesson) {
    return (
      <main className="site-frame">
        <div className="lesson-not-found">
          <CircleHelp size={30} />
          <h1>This lesson is unavailable</h1>
          <Link to="/" search={librarySearch} hash="library">
            <ArrowLeft size={15} /> Back to the library
          </Link>
        </div>
      </main>
    );
  }
  return (
    <ReferenceWorkspace
      subjectSlug={lesson.subject.toLowerCase().replace(/[^a-z0-9]+/g, "-")}
    >
      <LessonReader
        key={lesson.slug}
        lesson={lesson}
        embedded
        rollout={rollout}
        chapterStars={chapterStars}
      />
    </ReferenceWorkspace>
  );
}

function LessonReader({
  lesson,
  embedded = false,
  rollout,
  chapterStars,
}: {
  lesson: Lesson;
  embedded?: boolean;
  rollout: { edits: ServedEdit[]; submissions: boolean; version: string };
  chapterStars: ChapterStarSummary;
}) {
  const { isChapterCompleted, markChapterCompleted, markChapterIncomplete } =
    useProgress();
  const courseChapters = getAllChaptersFlattened().filter(
    ({ subject }) => subject.title === lesson.subject,
  );
  const chapterIndex = courseChapters.findIndex(
    ({ chapter }) => chapter.slug === lesson.slug,
  );
  const chapterId = courseChapters[chapterIndex]?.chapter.id ?? lesson.slug;
  const nextChapter =
    chapterIndex >= 0 ? courseChapters[chapterIndex + 1]?.chapter : undefined;
  const completed = isChapterCompleted(chapterId);
  const subjectSlug = lesson.subject.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const courseIds =
    courseChapters.map(({ chapter }) => chapter.id).join(",") || chapterId;
  useEffect(() => {
    saveReadingHistory({
      slug: lesson.slug,
      chapterId,
      courseIds: courseIds.split(","),
    });
  }, [lesson.slug, chapterId, courseIds]);
  const librarySearch = Route.useSearch();
  const [feedback, setFeedback] = useState<"up" | "down" | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState("");
  const [feedbackPending, setFeedbackPending] = useState(false);
  const [feedbackNeedsSignIn, setFeedbackNeedsSignIn] = useState(false);
  const [experimentVariant, setExperimentVariant] = useState<string | null>(
    null,
  );

  useEffect(() => {
    if (!lesson?.experiment) return;
    let cancelled = false;
    const loadExperiment = async () => {
      const supabase = createSupabaseBrowserClient();
      const { data } = supabase
        ? await supabase.auth.getSession()
        : { data: { session: null } };
      const client = await initializeFlagsmith(data.session?.user.id);
      if (cancelled || !client) return;
      const assignment = client.getExperimentFlag("cache_invalidation_variant");
      if (assignment)
        setExperimentVariant(String(assignment.value || "control"));
    };
    void loadExperiment();
    return () => {
      cancelled = true;
    };
  }, [lesson]);

  useEffect(() => {
    const flushWhenHidden = () => {
      if (document.visibilityState === "hidden") void flushLearningEvents();
    };
    document.addEventListener("visibilitychange", flushWhenHidden);
    return () =>
      document.removeEventListener("visibilitychange", flushWhenHidden);
  }, []);

  const firstQuizIndex = lesson.sections.findIndex(
    (section) => section.kind === "quiz",
  );
  const readingMinutes = Math.max(1, Math.round(lesson.readMinutes));
  const fullChapter =
    starterLessons.find((item) => item.slug === lesson.slug)?.revisionId ===
    lesson.revisionId
      ? ALL_UP_CHAPTERS.find((chapter) => chapter.slug === lesson.slug)
      : undefined;

  async function sendFeedback(value: "up" | "down") {
    setFeedbackPending(true);
    setFeedbackNeedsSignIn(false);
    setFeedbackMessage("");
    try {
      const result = await submitLessonFeedback({
        data: {
          lessonSlug: lesson.slug,
          revisionId: lesson.revisionId,
          rating: value === "up" ? 1 : -1,
        },
      });
      if (result.status === "saved") {
        setFeedback(value);
        setFeedbackMessage("Thanks for sharing your feedback.");
        void trackLearningEvent("feedback_submitted");
      } else if (result.status === "sign-in-required") {
        setFeedbackNeedsSignIn(true);
        setFeedbackMessage("Sign in to send feedback.");
      } else if (result.status === "not-configured") {
        window.localStorage.setItem(
          `commonroom-feedback:${lesson.slug}`,
          value,
        );
        setFeedback(value);
        setFeedbackMessage("Feedback saved in this browser.");
      } else setFeedbackMessage(result.message);
    } catch {
      setFeedbackMessage("Your response could not be saved. Please try again.");
    } finally {
      setFeedbackPending(false);
    }
  }

  const subjectHref = lesson.subject.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const author = lesson.contributor || "Commonroom";

  return (
    <div className={embedded ? "ws-embedded-reader" : "min-h-dvh bg-(--ws-surface)"}>
      {!embedded && <SiteHeader active="library" librarySearch={librarySearch} />}

      <div className={embedded ? "" : "mx-auto max-w-[46rem] px-5 py-8 sm:px-8"}>
        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1 text-[0.8125rem] text-(--ws-muted)">
          <Link
            to="/lessons/$slug"
            params={{ slug: subjectHref }}
            className="-ml-2.5 inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full px-2.5 transition-colors duration-150 hover:bg-(--ws-inset) hover:text-(--ws-ink)"
          >
            <ArrowLeft size={14} strokeWidth={1.75} aria-hidden="true" /> Course overview
          </Link>
          <ChevronRight size={13} strokeWidth={1.75} className="shrink-0 text-zinc-300" aria-hidden="true" />
          <span className="truncate text-(--ws-subtle)">{lesson.subject}</span>
        </nav>

        <article className="mt-6">
          <header className="space-y-4 border-b border-(--ws-rule) pb-6">
            <h1 className="text-balance text-[2rem] font-semibold leading-[1.1] tracking-[-0.03em] text-(--ws-ink) sm:text-[2.5rem]">
              {lesson.title}
            </h1>
            <p className="max-w-[62ch] text-pretty text-[1.0625rem] leading-[1.6] text-(--ws-muted)">{lesson.summary}</p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 pt-1 text-[0.8125rem] text-(--ws-muted)">
              <span className="flex size-6 items-center justify-center rounded-full bg-(--ws-action) text-[0.6875rem] font-semibold uppercase text-(--ws-action-ink)" aria-hidden="true">
                {author.slice(0, 1)}
              </span>
              <span>
                By <strong className="font-medium text-(--ws-ink)">{author}</strong>
              </span>
              <span aria-hidden="true" className="text-zinc-300">·</span>
              <span>Reviewed by Commonroom editors</span>
              <span className="inline-flex items-center gap-1.5 sm:ml-auto">
                <Clock3 size={13} strokeWidth={1.75} aria-hidden="true" />
                <span className="tabular-nums">{readingMinutes}</span> min read
              </span>
            </div>
            {(lesson.sections.some((section) => section.kind === "quiz") || lesson.sources.length > 0) && (
              <nav className="flex flex-wrap gap-1.5" aria-label="Lesson shortcuts">
                {lesson.sections.some((section) => section.kind === "quiz") && (
                  <a href="#quick-check" className={cn(buttonClass.secondary, "h-7 px-3 text-[0.75rem]")}>Quick check</a>
                )}
                {lesson.sources.length > 0 && (
                  <a href="#sources" className={cn(buttonClass.secondary, "h-7 px-3 text-[0.75rem]")}>Sources</a>
                )}
              </nav>
            )}
          </header>

          <div className="mt-8">
          <AnchoredSuggestions
            lessonSlug={lesson.slug}
            revisionId={rollout.version}
            enabled={rollout.submissions}
          >
            {fullChapter ? (
              <div className="ws-lesson">
                <div className="ws-frame">
                  <div className="ws-reader">
                    <DocumentCompiler
                      edits={rollout.edits}
                      source={fullChapter.source}
                      decoders={fullChapter.decoders}
                      chapterTitle={fullChapter.title}
                      showFormulas={true}
                      highlightCode={true}
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-5 text-pretty text-[1.0625rem] leading-[1.75] text-(--ws-subtle) [&_h2]:mt-10 [&_h2]:text-balance [&_h2]:text-[1.375rem] [&_h2]:font-semibold [&_h2]:leading-[1.3] [&_h2]:tracking-[-0.015em] [&_h2]:text-(--ws-ink)">
                {lesson.sections.map((section, index) => {
                  if (section.kind === "heading")
                    return <h2 key={index}>{section.text}</h2>;
                  if (section.kind === "callout") {
                    const key = blockKey(index, section.text);
                    const original = (
                      <aside
                        className="my-6 rounded-2xl border border-(--ws-rule) bg-(--ws-inset) px-5 py-4 text-[1rem] leading-[1.65] text-(--ws-ink)"
                        data-edit-key={key}
                        data-edit-source={section.text}
                      >
                        <p>{section.text}</p>
                      </aside>
                    );
                    const edit = rollout.edits.find(
                      (edit) =>
                        edit.blockKey === key && edit.original === section.text,
                    );
                    return edit ? (
                      <CommunityEdit
                        key={index}
                        edit={edit}
                        original={original}
                      >
                        <aside className="my-6 rounded-2xl border border-(--ws-rule) bg-(--ws-inset) px-5 py-4 text-[1rem] leading-[1.65] text-(--ws-ink)">
                          <p>{edit.replacement}</p>
                        </aside>
                      </CommunityEdit>
                    ) : (
                      <div key={index}>{original}</div>
                    );
                  }
                  if (section.kind === "quiz")
                    return (
                      <QuickCheck
                        key={index}
                        id={
                          index === firstQuizIndex ? "quick-check" : undefined
                        }
                        prompt={section.prompt}
                        answer={section.answer}
                      />
                    );
                  if (
                    section.kind === "paragraph" &&
                    index === 0 &&
                    experimentVariant === "campus_map"
                  )
                    return (
                      <p key={index}>
                        Think of a campus map on your phone. The saved copy gets
                        you around quickly, but if a classroom moves, that copy
                        needs a freshness rule. A cache works the same way: it
                        reuses an earlier answer until a time limit, version
                        check, or update message tells it to refresh.
                      </p>
                    );
                  const key = blockKey(index, section.text);
                  const original = (
                    <p data-edit-key={key} data-edit-source={section.text}>
                      {section.text}
                    </p>
                  );
                  const edit = rollout.edits.find(
                    (edit) =>
                      edit.blockKey === key && edit.original === section.text,
                  );
                  return edit ? (
                    <CommunityEdit key={index} edit={edit} original={original}>
                      <p>{edit.replacement}</p>
                    </CommunityEdit>
                  ) : (
                    <div key={index}>{original}</div>
                  );
                })}
              </div>
            )}
          </AnchoredSuggestions>
          </div>

          {lesson.sources.length > 0 && (
            <section id="sources" aria-labelledby="sources-title" tabIndex={-1} className="mt-14 scroll-mt-24 space-y-3 outline-none">
              <h2 id="sources-title" className="text-[1rem] font-semibold leading-[1.3] text-(--ws-ink)">Sources and further reading</h2>
              <ul className="-mx-3">
                {lesson.sources.map((source) => (
                  <li key={source.href}>
                    <a
                      className="group flex items-center gap-4 rounded-2xl px-3 py-3 transition-colors duration-150 hover:bg-(--ws-inset)"
                      href={source.href}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block text-[0.6875rem] font-medium uppercase tracking-[0.05em] text-zinc-400">{source.type}</span>
                        <span className="mt-0.5 block truncate text-[0.875rem] text-(--ws-ink)">{source.label}</span>
                        <span className="sr-only"> (opens in a new tab)</span>
                      </span>
                      <ArrowUpRight size={15} strokeWidth={1.75} className="shrink-0 text-zinc-300 transition-colors group-hover:text-(--ws-ink)" aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div className="mt-12">
            <ChapterStars lessonSlug={lesson.slug} initial={chapterStars} />
          </div>

          <section aria-labelledby="feedback-heading" className={cn(surfaceClass, "mt-4 rounded-3xl p-5 sm:p-6")}>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <div className="min-w-0 flex-1 space-y-0.5">
                <h2 id="feedback-heading" className="text-[0.9375rem] font-semibold text-(--ws-ink)">Was this lesson useful?</h2>
                <p className="text-[0.8125rem] text-(--ws-muted)" role="status">
                  {feedbackPending ? "Saving feedback…" : feedbackMessage || "Your answer helps editors decide what to improve next."}
                </p>
              </div>
              <div className="flex gap-1.5">
                <ToggleChoice pressed={feedback === "up"} disabled={feedbackPending} onClick={() => void sendFeedback("up")}>
                  <ThumbsUp size={14} strokeWidth={1.75} aria-hidden="true" /> Yes
                </ToggleChoice>
                <ToggleChoice pressed={feedback === "down"} disabled={feedbackPending} onClick={() => void sendFeedback("down")}>
                  <ThumbsDown size={14} strokeWidth={1.75} aria-hidden="true" /> Not yet
                </ToggleChoice>
              </div>
            </div>
            {feedbackNeedsSignIn && <div className="mt-4"><GoogleSignInButton /></div>}
          </section>
        </article>

        {experimentVariant && (
          <details className={cn(surfaceClass, "group mt-4 rounded-2xl px-5 py-3.5 text-[0.8125rem]")}>
            <summary className="flex cursor-pointer list-none items-center justify-between font-medium text-(--ws-ink) [&::-webkit-details-marker]:hidden">
              About this lesson version
              <ChevronRight size={14} strokeWidth={1.75} className="text-zinc-400 transition-transform duration-200 ease-out group-open:rotate-90" aria-hidden="true" />
            </summary>
            <p className="mt-2 max-w-[60ch] leading-[1.55] text-(--ws-muted)">
              You’re reading one version of an explanation. Quick check responses help compare how well the versions teach the concept.
            </p>
          </details>
        )}

        <section aria-label="Reading progress" className="mt-12 flex flex-wrap items-center gap-4 border-t border-(--ws-rule) pt-8">
          <div className="min-w-0 flex-1 space-y-0.5">
            <p className="text-[0.9375rem] font-semibold text-(--ws-ink)" role="status">
              {completed ? "Chapter read" : "Finished this chapter?"}
            </p>
            <p className="text-[0.8125rem] text-(--ws-muted)">
              {completed ? "Your reading progress is saved on this device." : "Mark it as read to keep track of your progress."}
            </p>
          </div>
          <button
            className={completed ? buttonClass.secondary : buttonClass.primary}
            type="button"
            aria-pressed={completed}
            onClick={() => (completed ? markChapterIncomplete(chapterId) : markChapterCompleted(chapterId))}
          >
            {completed ? <Check size={14} strokeWidth={2} aria-hidden="true" /> : <BookOpenCheck size={14} strokeWidth={1.75} aria-hidden="true" />}
            {completed ? "Read · Undo" : "Mark as read"}
          </button>
        </section>

        <nav aria-label="Continue learning" className="mt-6 grid gap-3 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-stretch">
          <Link to="/lessons/$slug" params={{ slug: subjectSlug }} className={cn(buttonClass.ghost, "h-auto justify-start self-center")}>
            <ArrowLeft size={14} strokeWidth={1.75} aria-hidden="true" /> Course overview
          </Link>
          {nextChapter ? (
            <Link
              to="/lessons/$slug"
              params={{ slug: nextChapter.slug }}
              className={cn(interactiveSurfaceClass, "group flex items-center gap-4 rounded-2xl px-5 py-4 sm:justify-self-end sm:min-w-[22rem]")}
            >
              <span className="min-w-0 flex-1">
                <span className="block text-[0.75rem] text-(--ws-muted)">Next chapter</span>
                <span className="mt-0.5 block truncate text-[0.9375rem] font-medium text-(--ws-ink)">{nextChapter.title}</span>
              </span>
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-(--ws-inset) text-(--ws-muted) transition-[background-color,color] duration-150 group-hover:bg-(--ws-action) group-hover:text-(--ws-action-ink)" aria-hidden="true">
                <ArrowRight size={15} strokeWidth={1.75} />
              </span>
            </Link>
          ) : (
            <span className="self-center text-[0.8125rem] text-(--ws-muted) sm:justify-self-end">You’ve reached the end of this course.</span>
          )}
        </nav>
      </div>
    </div>
  );
}

function ToggleChoice({
  pressed,
  disabled,
  onClick,
  children,
}: {
  pressed: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[0.8125rem] font-medium transition-[background-color,color,box-shadow,transform] duration-150 ease-out active:scale-[0.97] disabled:opacity-50",
        pressed
          ? "bg-(--ws-action) text-(--ws-action-ink) shadow-[0_1px_2px_rgb(0_0_0/0.12)]"
          : "bg-(--ws-surface) text-(--ws-subtle) shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_1px_2px_rgb(0_0_0/0.04)] hover:text-(--ws-ink)",
      )}
    >
      {children}
    </button>
  );
}

function QuickCheck({
  id,
  prompt,
  answer,
}: {
  id?: string;
  prompt: string;
  answer: string;
}) {
  const [outcome, setOutcome] = useState<"understood" | "fuzzy" | null>(null);

  function recordOutcome(value: "understood" | "fuzzy") {
    setOutcome(value);
    void trackLearningEvent(
      value === "understood"
        ? "comprehension_passed"
        : "comprehension_needs_help",
    );
  }

  return (
    <section
      id={id}
      tabIndex={id ? -1 : undefined}
      className={cn(surfaceClass, "my-8 scroll-mt-24 rounded-3xl p-5 outline-none sm:p-6")}
    >
      <p className="flex items-center gap-1.5 text-[0.75rem] font-medium text-(--ws-muted)">
        <CircleHelp size={14} strokeWidth={1.75} aria-hidden="true" /> Quick check
      </p>
      <h2 className="mt-2 text-balance text-[1.0625rem] font-semibold leading-[1.35] text-(--ws-ink)">{prompt}</h2>
      <details className="group mt-4">
        <summary className={cn(buttonClass.secondary, "cursor-pointer list-none [&::-webkit-details-marker]:hidden")}>
          <span className="group-open:hidden">Show answer</span>
          <span className="hidden group-open:inline">Hide answer</span>
        </summary>
        <div className="mt-4 space-y-4 border-t border-(--ws-rule) pt-4">
          <p className="max-w-[62ch] text-pretty text-[0.9375rem] leading-[1.65] text-(--ws-subtle)">{answer}</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="How clear is this explanation?">
            <ToggleChoice pressed={outcome === "understood"} onClick={() => recordOutcome("understood")}>I can explain it</ToggleChoice>
            <ToggleChoice pressed={outcome === "fuzzy"} onClick={() => recordOutcome("fuzzy")}>Still unclear</ToggleChoice>
          </div>
          {outcome && <p role="status" className="text-[0.8125rem] text-(--ws-muted)">Thanks for checking your understanding.</p>}
        </div>
      </details>
    </section>
  );
}