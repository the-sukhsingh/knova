import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpenCheck,
  ChevronRight,
  CircleHelp,
  Clock3,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import { GoogleSignInButton } from "#/components/google-sign-in-button";
import { MobileNav } from "#/components/mobile-nav";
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
    const [lesson, { lessons }] = await Promise.all([
      getPublishedLesson({ data: params.slug }),
      getPublishedLessons(),
    ]);
    const subject =
      lessons.find(
        (item) =>
          item.subject.toLowerCase().replace(/[^a-z0-9]+/g, "-") ===
          params.slug,
      )?.subject ?? getSubjectBySlug(params.slug)?.title;
    const [rollout, chapterStars] = lesson
      ? await Promise.all([
          getReaderContentEdits({ data: params.slug }).catch(() => ({
            edits: [] as ServedEdit[],
            submissions: false,
            version: "",
          })),
          getChapterStars({ data: params.slug }).catch(() => ({
            enabled: false,
            totalStars: 0,
            userStarred: false,
            uniquePatchers: 0,
            patchers: [],
          })),
        ])
      : [
          { edits: [] as ServedEdit[], submissions: false, version: "" },
          {
            enabled: false,
            totalStars: 0,
            userStarred: false,
            uniquePatchers: 0,
            patchers: [],
          },
        ];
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

  return (
    <div
      className={
        embedded
          ? "ws-embedded-reader lesson-design"
          : "site-frame lesson-page lesson-design"
      }
    >
      {!embedded && (
        <header className="topbar commonroom-header">
          <Link
            to="/"
            search={librarySearch}
            hash="library"
            className="brand"
            aria-label="Commonroom home"
          >
            <span className="brand-mark">
              <BookOpenCheck size={17} strokeWidth={1.8} />
            </span>
            <span>commonroom</span>
          </Link>
          <nav className="main-nav" aria-label="Main navigation">
            <Link
              to="/"
              search={librarySearch}
              hash="library"
              className="nav-active"
            >
              Library
            </Link>
            <Link to="/review">Editor desk</Link>
            <Link to="/admin">Admin</Link>
            <Link to="/profile">Profile</Link>
          </nav>
          <div className="top-actions">
            <MobileNav librarySearch={librarySearch} />
            <GoogleSignInButton />
          </div>
        </header>
      )}

      <div className="lesson-breadcrumb">
        <Link
          to="/lessons/$slug"
          params={{
            slug: lesson.subject.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
          }}
        >
          <ArrowLeft size={14} aria-hidden="true" /> Course overview
        </Link>
        <ChevronRight size={13} aria-hidden="true" />
        <span>{lesson.subject}</span>
      </div>

      <div className="reader-layout">
        <article className="reader-article">
          <header className="reader-heading">
            <h1 className="reader-title">{lesson.title}</h1>
            <p className="reader-deck">{lesson.summary}</p>
            <div className="reader-byline">
              <span className="reader-author">
                By <strong>{lesson.contributor}</strong>
              </span>
              <span className="reader-review">
                Reviewed by Commonroom editors
              </span>
              <span className="reader-time">
                <Clock3 size={14} aria-hidden="true" /> {readingMinutes} min
                read
              </span>
            </div>

            <nav className="lesson-jumps" aria-label="Lesson shortcuts">
              {lesson.sections.some((section) => section.kind === "quiz") && (
                <a href="#quick-check">Quick check</a>
              )}
              {lesson.sources.length > 0 && <a href="#sources">Sources</a>}
            </nav>
          </header>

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
              <div className="reader-prose">
                {lesson.sections.map((section, index) => {
                  if (section.kind === "heading")
                    return <h2 key={index}>{section.text}</h2>;
                  if (section.kind === "callout") {
                    const key = blockKey(index, section.text);
                    const original = (
                      <aside
                        className="reader-callout"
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
                        <aside className="reader-callout">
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

          {lesson.sources.length > 0 && (
            <section
              id="sources"
              className="sources-panel"
              aria-labelledby="sources-title"
              tabIndex={-1}
            >
              <h2 id="sources-title">Sources and further reading</h2>
              {lesson.sources.map((source) => (
                <a
                  className="source-link"
                  href={source.href}
                  key={source.href}
                  target="_blank"
                  rel="noreferrer"
                >
                  <span>
                    <small>{source.type}</small>
                    <strong>{source.label}</strong>
                    <span className="sr-only"> (opens in a new tab)</span>
                  </span>
                  <ArrowUpRight size={16} aria-hidden="true" />
                </a>
              ))}
            </section>
          )}

          <ChapterStars lessonSlug={lesson.slug} initial={chapterStars} />

          <section
            className="rail-card reader-feedback"
            aria-labelledby="feedback-heading"
          >
            <h2 id="feedback-heading">Was this lesson useful?</h2>
            <div className="feedback-actions">
              <button
                type="button"
                className="feedback-choice"
                onClick={() => void sendFeedback("up")}
                disabled={feedbackPending}
                aria-pressed={feedback === "up"}
              >
                <ThumbsUp size={16} aria-hidden="true" /> Yes
              </button>
              <button
                type="button"
                className="feedback-choice"
                onClick={() => void sendFeedback("down")}
                disabled={feedbackPending}
                aria-pressed={feedback === "down"}
              >
                <ThumbsDown size={16} aria-hidden="true" /> Not yet
              </button>
            </div>
            <div className="reader-feedback-status" role="status">
              {feedbackPending ? "Saving feedback…" : feedbackMessage}
            </div>
            {feedbackNeedsSignIn && <GoogleSignInButton />}
          </section>
        </article>

        {experimentVariant && (
          <aside className="reader-rail" aria-label="About this lesson">
            {experimentVariant && (
              <details className="rail-card reader-experiment">
                <summary>About this lesson version</summary>
                <p>
                  You’re reading one version of an explanation. Quick check
                  responses help compare how well the versions teach the
                  concept.
                </p>
              </details>
            )}
          </aside>
        )}
      </div>

      <section className="chapter-finish" aria-label="Reading progress">
        <div className="chapter-finish-copy">
          <strong role="status">
            {completed ? "Chapter read" : "Finished this chapter?"}
          </strong>
          <span>
            {completed
              ? "Your reading progress is saved on this device."
              : "Mark it as read to keep track of your progress."}
          </span>
        </div>
        <button
          className="chapter-done"
          type="button"
          aria-pressed={completed}
          onClick={() =>
            completed
              ? markChapterIncomplete(chapterId)
              : markChapterCompleted(chapterId)
          }
        >
          <BookOpenCheck size={16} aria-hidden="true" />
          {completed ? "Read · Undo" : "Mark as read"}
        </button>
      </section>
      <nav className="chapter-pagination" aria-label="Continue learning">
        <Link to="/lessons/$slug" params={{ slug: subjectSlug }}>
          <ArrowLeft size={14} aria-hidden="true" /> Course overview
        </Link>
        {nextChapter ? (
          <Link
            className="chapter-next"
            to="/lessons/$slug"
            params={{ slug: nextChapter.slug }}
          >
            <span>
              <small>Next chapter</small>
              <strong>{nextChapter.title}</strong>
            </span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        ) : (
          <span className="chapter-end">
            You’ve reached the end of this course.
          </span>
        )}
      </nav>
    </div>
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
    <section className="quiz-card" id={id} tabIndex={id ? -1 : undefined}>
      <div className="quiz-overline">
        <CircleHelp size={15} aria-hidden="true" /> Quick check
      </div>
      <h2>{prompt}</h2>
      <details className="quiz-disclosure">
        <summary>
          <span className="quiz-show-label">Show answer</span>
          <span className="quiz-hide-label">Hide answer</span>
        </summary>
        <p>{answer}</p>
        <div
          className="feedback-actions"
          role="group"
          aria-label="How clear is this explanation?"
        >
          <button
            type="button"
            className="feedback-choice"
            aria-pressed={outcome === "understood"}
            onClick={() => recordOutcome("understood")}
          >
            I can explain it
          </button>
          <button
            type="button"
            className="feedback-choice"
            aria-pressed={outcome === "fuzzy"}
            onClick={() => recordOutcome("fuzzy")}
          >
            Still unclear
          </button>
        </div>
        {outcome && (
          <p role="status">Thanks for checking your understanding.</p>
        )}
      </details>
    </section>
  );
}
