import { useState } from "react";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUpRight,
  BookOpenCheck,
  Check,
  CircleHelp,
  Clock3,
  Plus,
  ShieldCheck,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  ArrowUp,
} from "lucide-react";
import { GoogleSignInButton } from "#/components/google-sign-in-button";
import { MobileNav } from "#/components/mobile-nav";
import {
  getRevisionReviewQueue,
  reviewLessonSuggestion,
} from "#/lib/review.functions";
import { getContentEditQueue } from "../lib/content-edits.functions";
import { ContentEditReview } from "../components/content-edit-review";

type LessonSection =
  | { kind: "paragraph" | "heading" | "callout"; text: string }
  | { kind: "quiz"; prompt: string; answer: string };

function getLessonSections(content: unknown): LessonSection[] {
  if (
    typeof content !== "object" ||
    content === null ||
    !("sections" in content) ||
    !Array.isArray(content.sections)
  )
    return [];
  return content.sections.flatMap((section): LessonSection[] => {
    if (typeof section !== "object" || section === null || !("kind" in section))
      return [];
    if (section.kind === "quiz")
      return [
        {
          kind: "quiz",
          prompt: typeof section.prompt === "string" ? section.prompt : "",
          answer: typeof section.answer === "string" ? section.answer : "",
        },
      ];
    if (
      section.kind === "paragraph" ||
      section.kind === "heading" ||
      section.kind === "callout"
    )
      return [
        {
          kind: section.kind,
          text: typeof section.text === "string" ? section.text : "",
        },
      ];
    return [];
  });
}

function createSection(kind: string): LessonSection {
  return kind === "quiz"
    ? { kind, prompt: "", answer: "" }
    : { kind: kind as "paragraph" | "heading" | "callout", text: "" };
}

export const Route = createFileRoute("/review")({
  loader: async () => {
    const [legacy, inline] = await Promise.all([
      getRevisionReviewQueue(),
      getContentEditQueue(),
    ]);
    return { ...legacy, inline };
  },
  component: ReviewPage,
});

function ReviewPage() {
  const { status, suggestions, inline } = Route.useLoaderData();
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [contentDrafts, setContentDrafts] = useState<
    Record<string, LessonSection[]>
  >({});
  const [addKinds, setAddKinds] = useState<Record<string, string>>({});

  async function decide(
    revisionId: string,
    decision: "accepted" | "rejected",
    publishedContent: { sections: LessonSection[] } | null = null,
  ) {
    if (decision === "accepted") {
      const sections = publishedContent?.sections ?? [];
      if (sections.length === 0) {
        setMessage("Add at least one lesson section before publishing.");
        return;
      }
      if (
        sections.some((section) =>
          section.kind === "quiz"
            ? !section.prompt.trim() || !section.answer.trim()
            : !section.text.trim(),
        )
      ) {
        setMessage("Complete every section before publishing the lesson.");
        return;
      }
    }
    const confirmation =
      decision === "accepted"
        ? "Publish this revised lesson to the library? The previous version will remain in the revision history."
        : "Decline this suggestion? It will leave the review queue and will not earn contributor points.";
    if (!window.confirm(confirmation)) return;
    setBusyId(revisionId);
    setMessage("");
    try {
      const result = await reviewLessonSuggestion({
        data: {
          revisionId,
          decision,
          note: notes[revisionId] ?? "",
          publishedContent,
        },
      });
      if (result.status === "reviewed") {
        setMessage(
          decision === "accepted"
            ? "Revised lesson published. Contributor and reviewer points were awarded."
            : "Suggestion declined and reviewer points were awarded.",
        );
        await router.invalidate();
      } else if (result.status === "sign-in-required")
        setMessage("Sign in with a reviewer account to continue.");
      else if (result.status === "forbidden")
        setMessage("This account does not have reviewer access.");
      else
        setMessage(
          "Unable to save the review. Check your connection and try again.",
        );
    } catch {
      setMessage(
        "Unable to save the review. Check your connection and try again.",
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <main className="site-frame review-page">
      <header className="topbar commonroom-header">
        <Link to="/" className="brand" aria-label="Commonroom home">
          <span className="brand-mark">
            <BookOpenCheck size={17} strokeWidth={1.8} />
          </span>
          <span>commonroom</span>
        </Link>
        <nav className="main-nav" aria-label="Main navigation">
          <Link to="/">Library</Link>
          <Link to="/review" className="nav-active">
            Editor desk
          </Link>
          <Link to="/profile">Profile</Link>
        </nav>
        <div className="top-actions">
          <MobileNav />
          <GoogleSignInButton />
        </div>
      </header>

      <section className="review-heading">
        <div className="eyebrow">
          <span className="eyebrow-dot" /> THE EDITOR DESK
        </div>
        <h1>
          Good ideas, <em>carefully tended.</em>
        </h1>
        <p>
          Review anchored changes and start limited reader trials. Older
          whole-lesson suggestions can still be reviewed below.
        </p>
        <div className="review-policy">
          <ShieldCheck size={16} /> Only reviewer accounts can see or decide
          suggestions.
        </div>
      </section>

      <div
        className={
          message ? "review-message" : "review-message review-message-empty"
        }
        role="status"
        aria-live="polite"
      >
        {message}
      </div>
      <ContentEditReview queue={inline} />
      {inline.status === "error" && (
        <p role="status">
          Portion suggestions could not load. Check that the content rollout
          schema is applied.
        </p>
      )}
      {status === "not-configured" && (
        <div className="review-empty">
          <CircleHelp size={25} />
          <strong>Connect Supabase to open the review desk.</strong>
          <span>
            Suggestions saved in the browser demo are private to that browser
            and do not appear here.
          </span>
        </div>
      )}
      {status === "sign-in-required" && (
        <div className="review-empty">
          <CircleHelp size={25} />
          <strong>Sign in to continue.</strong>
          <span>Use a reviewer account to open the editor desk.</span>
        </div>
      )}
      {status === "forbidden" && (
        <div className="review-empty">
          <ShieldCheck size={25} />
          <strong>Reviewer access required.</strong>
          <span>
            This account can read lessons and suggest improvements, but cannot
            review other readers’ drafts.
          </span>
        </div>
      )}
      {status === "error" && (
        <div className="review-empty">
          <CircleHelp size={25} />
          <strong>The review queue could not load.</strong>
          <span>Check the Supabase migration status and try again.</span>
        </div>
      )}
      {status === "ready" &&
        suggestions.length === 0 &&
        inline.status === "ready" &&
        inline.edits.length === 0 && (
          <div className="review-empty">
            <Check size={25} />
            <strong>The queue is clear.</strong>
            <span>New reader suggestions will appear here for review.</span>
          </div>
        )}

      {status === "ready" && suggestions.length > 0 && (
        <section
          className="review-queue"
          aria-label="Suggestions waiting for review"
        >
          {suggestions.map((suggestion) => (
            <article className="review-card" key={suggestion.revision_id}>
              <div className="review-card-top">
                <span className="review-kind">
                  {suggestion.suggestion_type}
                </span>
                <span className="review-date">
                  <Clock3 size={13} />{" "}
                  {suggestion.submitted_at
                    ? new Date(suggestion.submitted_at)
                        .toISOString()
                        .slice(0, 10)
                    : "Recently"}
                </span>
              </div>
              <Link
                to="/lessons/$slug"
                params={{ slug: suggestion.lesson_slug }}
                className="review-lesson"
              >
                {suggestion.lesson_title} <ArrowUpRight size={14} />
              </Link>
              <blockquote>{suggestion.suggestion_note}</blockquote>
              <div className="review-author">
                Suggested by <strong>{suggestion.author_name}</strong>
              </div>
              <label
                className="review-note-label"
                htmlFor={`review-note-${suggestion.revision_id}`}
              >
                Private reviewer note <span>optional</span>
              </label>
              <textarea
                id={`review-note-${suggestion.revision_id}`}
                rows={2}
                maxLength={800}
                value={notes[suggestion.revision_id] ?? ""}
                onChange={(event) =>
                  setNotes((current) => ({
                    ...current,
                    [suggestion.revision_id]: event.target.value,
                  }))
                }
                placeholder="Add a note for the contributor…"
              />
              <label className="review-note-label">
                Edit the full lesson{" "}
                <span>Changes go live when you publish.</span>
              </label>
              <div className="lesson-section-editor">
                {(
                  contentDrafts[suggestion.revision_id] ??
                  getLessonSections(suggestion.active_content)
                ).map((section, index, sections) => (
                  <fieldset
                    className="lesson-section-field"
                    key={`${suggestion.revision_id}-${index}`}
                  >
                    <legend>
                      Section {String(index + 1).padStart(2, "0")}
                    </legend>
                    <div className="section-editor-toolbar">
                      <label
                        className="sr-only"
                        htmlFor={`section-kind-${suggestion.revision_id}-${index}`}
                      >
                        Section {index + 1} type
                      </label>
                      <select
                        id={`section-kind-${suggestion.revision_id}-${index}`}
                        value={section.kind}
                        onChange={(event) =>
                          setContentDrafts((current) => {
                            const draft =
                              current[suggestion.revision_id] ??
                              getLessonSections(suggestion.active_content);
                            const replacement = createSection(
                              event.target.value,
                            );
                            if (replacement.kind === "quiz")
                              replacement.prompt =
                                section.kind === "quiz"
                                  ? section.prompt
                                  : section.text;
                            else
                              replacement.text =
                                section.kind === "quiz"
                                  ? section.prompt
                                  : section.text;
                            return {
                              ...current,
                              [suggestion.revision_id]: draft.map(
                                (item, itemIndex) =>
                                  itemIndex === index ? replacement : item,
                              ),
                            };
                          })
                        }
                      >
                        <option value="paragraph">Paragraph</option>
                        <option value="heading">Heading</option>
                        <option value="callout">Callout</option>
                        <option value="quiz">Quick check</option>
                      </select>
                      <div className="section-order-actions">
                        <button
                          type="button"
                          aria-label={`Move section ${index + 1} up`}
                          disabled={index === 0}
                          onClick={() =>
                            setContentDrafts((current) => {
                              const draft = [
                                ...(current[suggestion.revision_id] ??
                                  getLessonSections(suggestion.active_content)),
                              ];
                              [draft[index - 1], draft[index]] = [
                                draft[index],
                                draft[index - 1],
                              ];
                              return {
                                ...current,
                                [suggestion.revision_id]: draft,
                              };
                            })
                          }
                        >
                          <ArrowUp size={14} />
                        </button>
                        <button
                          type="button"
                          aria-label={`Move section ${index + 1} down`}
                          disabled={index === sections.length - 1}
                          onClick={() =>
                            setContentDrafts((current) => {
                              const draft = [
                                ...(current[suggestion.revision_id] ??
                                  getLessonSections(suggestion.active_content)),
                              ];
                              [draft[index], draft[index + 1]] = [
                                draft[index + 1],
                                draft[index],
                              ];
                              return {
                                ...current,
                                [suggestion.revision_id]: draft,
                              };
                            })
                          }
                        >
                          <ArrowDown size={14} />
                        </button>
                        <button
                          type="button"
                          aria-label={`Remove section ${index + 1}`}
                          onClick={() =>
                            setContentDrafts((current) => ({
                              ...current,
                              [suggestion.revision_id]: (
                                current[suggestion.revision_id] ??
                                getLessonSections(suggestion.active_content)
                              ).filter((_, itemIndex) => itemIndex !== index),
                            }))
                          }
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                    {section.kind === "quiz" ? (
                      <div className="section-quiz-fields">
                        <label>
                          Question
                          <textarea
                            value={section.prompt}
                            onChange={(event) =>
                              setContentDrafts((current) => ({
                                ...current,
                                [suggestion.revision_id]: (
                                  current[suggestion.revision_id] ??
                                  getLessonSections(suggestion.active_content)
                                ).map((item, itemIndex) =>
                                  itemIndex === index && item.kind === "quiz"
                                    ? { ...item, prompt: event.target.value }
                                    : item,
                                ),
                              }))
                            }
                            rows={2}
                          />
                        </label>
                        <label>
                          Example answer
                          <textarea
                            value={section.answer}
                            onChange={(event) =>
                              setContentDrafts((current) => ({
                                ...current,
                                [suggestion.revision_id]: (
                                  current[suggestion.revision_id] ??
                                  getLessonSections(suggestion.active_content)
                                ).map((item, itemIndex) =>
                                  itemIndex === index && item.kind === "quiz"
                                    ? { ...item, answer: event.target.value }
                                    : item,
                                ),
                              }))
                            }
                            rows={3}
                          />
                        </label>
                      </div>
                    ) : (
                      <label className="section-text-label">
                        {section.kind === "heading"
                          ? "Heading text"
                          : section.kind === "callout"
                            ? "Callout text"
                            : "Paragraph text"}
                        <textarea
                          value={section.text}
                          onChange={(event) =>
                            setContentDrafts((current) => ({
                              ...current,
                              [suggestion.revision_id]: (
                                current[suggestion.revision_id] ??
                                getLessonSections(suggestion.active_content)
                              ).map((item, itemIndex) =>
                                itemIndex === index && item.kind !== "quiz"
                                  ? { ...item, text: event.target.value }
                                  : item,
                              ),
                            }))
                          }
                          rows={section.kind === "paragraph" ? 4 : 2}
                        />
                      </label>
                    )}
                  </fieldset>
                ))}
                <div className="add-section-row">
                  <label
                    className="sr-only"
                    htmlFor={`add-section-${suggestion.revision_id}`}
                  >
                    New section type
                  </label>
                  <select
                    id={`add-section-${suggestion.revision_id}`}
                    value={addKinds[suggestion.revision_id] ?? "paragraph"}
                    onChange={(event) =>
                      setAddKinds((current) => ({
                        ...current,
                        [suggestion.revision_id]: event.target.value,
                      }))
                    }
                  >
                    <option value="paragraph">Paragraph</option>
                    <option value="heading">Heading</option>
                    <option value="callout">Callout</option>
                    <option value="quiz">Quick check</option>
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      setContentDrafts((current) => ({
                        ...current,
                        [suggestion.revision_id]: [
                          ...(current[suggestion.revision_id] ??
                            getLessonSections(suggestion.active_content)),
                          createSection(
                            addKinds[suggestion.revision_id] ?? "paragraph",
                          ),
                        ],
                      }))
                    }
                  >
                    <Plus size={15} /> Add section
                  </button>
                </div>
              </div>
              <div className="review-actions">
                <button
                  type="button"
                  className="review-decline"
                  disabled={busyId === suggestion.revision_id}
                  onClick={() =>
                    void decide(suggestion.revision_id, "rejected")
                  }
                >
                  <ThumbsDown size={15} /> Decline
                </button>
                <button
                  type="button"
                  className="review-accept"
                  disabled={busyId === suggestion.revision_id}
                  onClick={() =>
                    void decide(suggestion.revision_id, "accepted", {
                      sections:
                        contentDrafts[suggestion.revision_id] ??
                        getLessonSections(suggestion.active_content),
                    })
                  }
                >
                  <ThumbsUp size={15} />{" "}
                  {busyId === suggestion.revision_id
                    ? "Publishing…"
                    : "Publish revised lesson"}
                </button>
              </div>
            </article>
          ))}
        </section>
      )}

      <footer className="footer">
        <Link to="/" className="brand">
          <span className="brand-mark">
            <BookOpenCheck size={17} />
          </span>
          <span>
            commonroom<span className="brand-period">.</span>
          </span>
        </Link>
        <span>Thoughtful review helps every note grow.</span>
        <Link to="/" className="back-library">
          <ArrowLeft size={14} /> Back to library
        </Link>
      </footer>
    </main>
  );
}
