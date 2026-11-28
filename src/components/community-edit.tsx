import { useState, type ReactNode } from "react";
import "./anchored-suggestions.css";
import { voteOnContentEdit } from "../lib/content-edits.functions";
import type { ServedEdit } from "../lib/content-rollout";

export function CommunityEdit({
  edit,
  original,
  children,
}: {
  edit: ServedEdit;
  original: ReactNode;
  children: ReactNode;
}) {
  const [showOriginal, setShowOriginal] = useState(false);
  const [vote, setVote] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function feedback(rating: number) {
    if (busy) return;
    const previous = vote;
    // Optimistic: reflect the choice immediately, roll back on failure.
    setVote(rating);
    setMessage("Saving…");
    setBusy(true);
    const fail = (text: string) => {
      setVote(previous);
      setMessage(text);
    };
    try {
      const result = await voteOnContentEdit({ data: { id: edit.id, rating } });
      if (result.status === "saved") setMessage("Feedback saved. Thank you.");
      else if (result.status === "sign-in") fail("Sign in to give feedback.");
      else if (result.status === "own-edit")
        fail("You can't vote on an edit you wrote or reviewed.");
      else if (result.status === "not-live")
        fail("This edit is no longer in trial.");
      else if (result.status === "disabled")
        fail("Feedback is paused right now.");
      else fail("Feedback could not be saved. Please try again.");
    } catch {
      fail("Could not save feedback. Try again.");
    } finally {
      setBusy(false);
    }
  }  return (
    <div className="community-edit">
      {showOriginal ? original : children}
      <div className="community-edit-controls">
        <span>
          {showOriginal ? "Original explanation" : "Community improvement"}
        </span>
        <button
          type="button"
          onClick={() => setShowOriginal((value) => !value)}
        >
          {showOriginal ? "Show improvement" : "Show original"}
        </button>
        {!showOriginal && (
          <>
            <span>Clearer?</span>
            <button
              type="button"
              disabled={busy}
              aria-pressed={vote === 1}
              onClick={() => void feedback(1)}
            >
              Yes
            </button>
            <button
              type="button"
              disabled={busy}
              aria-pressed={vote === -1}
              onClick={() => void feedback(-1)}
            >
              Not yet
            </button>
          </>
        )}
      </div>
      <p className="community-edit-status" role="status">
        {message}
      </p>
    </div>
  );
}
