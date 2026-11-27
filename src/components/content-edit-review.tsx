import { useState } from "react";
import { Link, useRouter } from "@tanstack/react-router";
import "./anchored-suggestions.css";
import {
  getContentEditQueue,
  reviewContentEdit,
} from "../lib/content-edits.functions";

type Queue = Awaited<ReturnType<typeof getContentEditQueue>>;
export function ContentEditReview({ queue }: { queue: Queue }) {
  const router = useRouter();
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  if (queue.status !== "ready") return null;
  async function decide(
    id: string,
    decision: "trial" | "paused" | "rejected",
    replacement: string,
  ) {
    setBusy(id);
    setMessage("");
    try {
      const result = await reviewContentEdit({
        data: { id, decision, replacement },
      });
      setMessage(
        result.status === "reviewed"
          ? decision === "trial"
            ? "Approved for a reader trial. Flagsmith controls eligibility."
            : decision === "paused"
              ? "Rollout paused. Readers will receive the original."
              : "Suggestion declined."
          : result.status === "stale"
            ? "The original chapter changed. Ask for a fresh suggestion."
            : result.status === "invalid"
              ? "Illustrations need a valid HTTPS image URL."
              : "Could not save. Check reviewer access and conflicting edits on this block.",
      );
      if (result.status === "reviewed") await router.invalidate();
    } catch {
      setMessage("Could not save this decision. Try again.");
    } finally {
      setBusy(null);
    }
  }
  return (
    <section
      className="content-edit-review"
      aria-labelledby="inline-queue-title"
    >
      <h2 id="inline-queue-title">Portion suggestions & reader trials</h2>
      <p>
        Review the exact replacement, then start a limited trial. Pause an
        improvement at any time.
      </p>
      <p role="status">{message}</p>
      {queue.edits.map((edit) => (
        <article key={edit.id} className="review-card">
          <div className="review-card-top">
            <span>
              {edit.kind === "illustration" ? "Illustration" : "Paragraph"} ·{" "}
              {edit.status}
            </span>
            <Link to="/lessons/$slug" params={{ slug: edit.lesson_slug }}>
              Open chapter
            </Link>
          </div>
          <small>
            Anchor: {edit.block_key} · Base: {edit.base_version}
          </small>
          <h3>Original</h3>
          <blockquote>{edit.original}</blockquote>
          <label htmlFor={`replacement-${edit.id}`}>
            Proposed replacement
            {edit.kind === "illustration" ? " (HTTPS image URL)" : ""}
          </label>
          <textarea
            id={`replacement-${edit.id}`}
            rows={5}
            maxLength={20000}
            readOnly={edit.status !== "submitted"}
            value={drafts[edit.id] ?? edit.replacement}
            onChange={(event) =>
              setDrafts((current) => ({
                ...current,
                [edit.id]: event.target.value,
              }))
            }
          />
          {edit.kind === "illustration" && (
            <p>
              Open and inspect the image before approving it. Approved
              illustration edits are displayed as images, not executable markup.
            </p>
          )}
          {edit.countsAvailable && (
            <p>
              {edit.positive} helpful · {edit.negative} not yet ·{" "}
              {edit.status === "trial" || edit.status === "published"
                ? `${edit.rolloutEnabled ? edit.audience : 0}% audience cap`
                : "Not serving readers"}
            </p>
          )}
          <div className="review-actions">
            {(edit.status === "submitted" || edit.status === "paused") && (
              <button
                type="button"
                disabled={busy !== null}
                onClick={() =>
                  void decide(
                    edit.id,
                    "trial",
                    drafts[edit.id] ?? edit.replacement,
                  )
                }
              >
                {busy === edit.id
                  ? "Saving…"
                  : edit.status === "paused"
                    ? "Resume trial"
                    : "Approve for trial"}
              </button>
            )}
            {edit.status === "submitted" && (
              <button
                type="button"
                disabled={busy !== null}
                onClick={() =>
                  void decide(edit.id, "rejected", edit.replacement)
                }
              >
                Decline
              </button>
            )}
            {(edit.status === "trial" || edit.status === "published") && (
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => void decide(edit.id, "paused", edit.replacement)}
              >
                Pause rollout
              </button>
            )}
          </div>
        </article>
      ))}
    </section>
  );
}
