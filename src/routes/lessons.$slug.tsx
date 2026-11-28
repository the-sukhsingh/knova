import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  CircleHelp,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import { GoogleSignInButton } from "#/components/google-sign-in-button";
import { SiteHeader } from "#/components/site-header";
import { buttonClass } from "#/components/ui/tokens";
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

const EXPLANATION_EXPERIMENT_CHAPTER = "architecture-and-registers";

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
          ? `${loaderData.lesson.title} | Knova`
          : loaderData?.subject
            ? `${loaderData.subject} | Knova`
            : "Lesson unavailable | Knova",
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
  // Track 01 experiment: Flagsmith splits readers of this chapter between the original
  // opening paragraph and the community rewrite. Metric: comprehension_passed.
  const [explanationVariant, setExplanationVariant] = useState<string | null>(null);
  useEffect(() => {
    if (lesson.slug !== EXPLANATION_EXPERIMENT_CHAPTER) return;
    let cancelled = false;
    void (async () => {
      const supabase = createSupabaseBrowserClient();
      const { data } = supabase ? await supabase.auth.getSession() : { data: { session: null } };
      const client = await initializeFlagsmith(data.session?.user.id);
      if (cancelled || !client) return;
      const assignment = client.getExperimentFlag("explanation_variant");
      if (assignment) setExplanationVariant(String(assignment.value || "original"));
    })();
    return () => {
      cancelled = true;
    };
  }, [lesson.slug]);
  const servedEdits = explanationVariant === "original" ? [] : rollout.edits;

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
  const author = lesson.contributor || "Knova editors";

  return (
    <div className={embedded ? "ws-embedded-reader" : "min-h-dvh bg-(--ws-surface)"}>
      {!embedded && <SiteHeader active="library" librarySearch={librarySearch} />}

      <div className={embedded ? "" : "mx-auto max-w-[46rem] px-5 py-8 sm:px-8"}>
        <article>
          <header className="pb-10">
            <Link
              to="/lessons/$slug"
              params={{ slug: subjectHref }}
              className="-ml-1 inline-flex items-center gap-1.5 rounded-full px-1 text-[0.8125rem] text-(--ws-muted) transition-colors duration-150 hover:text-(--ws-ink)"
            >
              <ArrowLeft size={14} strokeWidth={1.75} aria-hidden="true" />
              {lesson.subject}
            </Link>
            <h1 className="mt-8 max-w-[22ch] text-balance font-serif text-[2.5rem] font-normal leading-[1.05] tracking-[-0.015em] text-(--ws-ink) sm:text-[3.25rem]">
              {lesson.title}
            </h1>
            <p className="mt-4 max-w-[58ch] text-pretty text-[1.0625rem] leading-[1.6] text-(--ws-muted)">{lesson.summary}</p>
            <p className="mt-6 flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.8125rem] text-(--ws-muted)">
              <span className="text-(--ws-subtle)">{author}</span>
              <span aria-hidden="true">·</span>
              <span><span className="tabular-nums">{readingMinutes}</span> min read</span>
              {lesson.sections.some((section) => section.kind === "quiz") && (
                <>
                  <span aria-hidden="true">·</span>
                  <a href="#quick-check" className="underline decoration-(--ws-rule) underline-offset-4 transition-colors hover:text-(--ws-ink) hover:decoration-current">Quick check</a>
                </>
              )}
              {lesson.sources.length > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <a href="#sources" className="underline decoration-(--ws-rule) underline-offset-4 transition-colors hover:text-(--ws-ink) hover:decoration-current">Sources</a>
                </>
              )}
            </p>
          </header>
          <div>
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
                      edits={servedEdits}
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
            <section id="sources" aria-labelledby="sources-title" tabIndex={-1} className="mt-16 scroll-mt-24 outline-none">
              <h2 id="sources-title" className="text-[0.75rem] font-medium uppercase tracking-[0.05em] text-(--ws-muted)">Sources</h2>
              <ol className="mt-3 space-y-2">
                {lesson.sources.map((source, index) => (
                  <li key={source.href} className="flex gap-3 text-[0.875rem] leading-[1.5]">
                    <span className="w-5 shrink-0 tabular-nums text-(--ws-muted)">{index + 1}.</span>
                    <a
                      className="group min-w-0 text-(--ws-subtle) underline decoration-(--ws-rule) underline-offset-4 transition-colors hover:text-(--ws-ink) hover:decoration-current"
                      href={source.href}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {source.label}
                      <span className="text-(--ws-muted) no-underline"> · {source.type}</span>
                      <ArrowUpRight size={13} strokeWidth={1.75} className="ml-1 inline align-[-2px] text-(--ws-muted) group-hover:text-(--ws-ink)" aria-hidden="true" />
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  </li>
                ))}
              </ol>
            </section>
          )}
        </article>

        <section aria-label="After reading" className="mt-16 divide-y divide-(--ws-rule) border-y border-(--ws-rule)">
          <Row
            title="Was this chapter useful?"
            note={feedbackPending ? "Saving…" : feedbackMessage || "Editors read every answer."}
          >
            <ToggleChoice pressed={feedback === "up"} disabled={feedbackPending} onClick={() => void sendFeedback("up")}>
              <ThumbsUp size={13} strokeWidth={1.75} aria-hidden="true" /> Yes
            </ToggleChoice>
            <ToggleChoice pressed={feedback === "down"} disabled={feedbackPending} onClick={() => void sendFeedback("down")}>
              <ThumbsDown size={13} strokeWidth={1.75} aria-hidden="true" /> Not yet
            </ToggleChoice>
          </Row>
          {feedbackNeedsSignIn && (
            <div className="py-4"><GoogleSignInButton /></div>
          )}
          <ChapterStars lessonSlug={lesson.slug} initial={chapterStars} />
          <Row
            title={completed ? "You’ve read this chapter" : "Finished reading?"}
            note={completed ? "Saved on this device." : "Mark it to keep your place in the course."}
          >
            <ToggleChoice
              pressed={completed}
              onClick={() => (completed ? markChapterIncomplete(chapterId) : markChapterCompleted(chapterId))}
            >
              <Check size={13} strokeWidth={2} aria-hidden="true" /> {completed ? "Read" : "Mark as read"}
            </ToggleChoice>
          </Row>
        </section>

        {experimentVariant && (
          <p className="mt-6 max-w-[60ch] text-[0.8125rem] leading-[1.55] text-(--ws-muted)">
            You’re reading one version of this explanation. Quick check answers help compare how well each version teaches it.
          </p>
        )}

        <nav aria-label="Continue learning" className="mt-10 flex flex-wrap items-end justify-between gap-6 pb-4">
          <Link
            to="/lessons/$slug"
            params={{ slug: subjectSlug }}
            className="inline-flex items-center gap-1.5 text-[0.8125rem] text-(--ws-muted) transition-colors hover:text-(--ws-ink)"
          >
            <ArrowLeft size={14} strokeWidth={1.75} aria-hidden="true" /> All chapters
          </Link>
          {nextChapter ? (
            <Link to="/lessons/$slug" params={{ slug: nextChapter.slug }} className="group ml-auto max-w-[28rem] text-right">
              <span className="block text-[0.75rem] text-(--ws-muted)">Next chapter</span>
              <span className="mt-1 inline-flex items-center gap-2 text-balance font-serif text-[1.5rem] leading-[1.15] text-(--ws-ink)">
                {nextChapter.title}
                <ArrowRight size={18} strokeWidth={1.5} className="shrink-0 transition-transform duration-200 ease-out group-hover:translate-x-1" aria-hidden="true" />
              </span>
            </Link>
          ) : (
            <span className="ml-auto text-[0.8125rem] text-(--ws-muted)">That’s the last chapter in this course.</span>
          )}
        </nav>
      </div>
    </div>
  );
}

function Row({ title, note, children }: { title: string; note?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3 py-5">
      <div className="min-w-0 flex-1">
        <p className="text-[0.9375rem] text-(--ws-ink)">{title}</p>
        {note && <p className="mt-0.5 text-[0.8125rem] text-(--ws-muted)" role="status">{note}</p>}
      </div>
      {children && <div className="flex shrink-0 items-center gap-1">{children}</div>}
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
        "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[0.8125rem] transition-[background-color,color,transform] duration-150 ease-out active:scale-[0.97] disabled:opacity-50",
        pressed
          ? "bg-(--ws-action) text-(--ws-action-ink)"
          : "text-(--ws-subtle) hover:bg-(--ws-inset) hover:text-(--ws-ink)",      )}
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
      className="my-10 scroll-mt-24 border-y border-(--ws-rule) py-6 outline-none"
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