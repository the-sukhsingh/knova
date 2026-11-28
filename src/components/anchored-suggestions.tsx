import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type FormEvent,
} from "react";
import { Check, PencilLine, X } from "lucide-react";
import { submitContentEdit } from "#/lib/content-edits.functions";
import { GoogleSignInButton } from "./google-sign-in-button";
import "./anchored-suggestions.css";

type Target = {
  element: HTMLElement;
  index: number;
  original: string;
  illustration: boolean;
  blockKey: string;
};

export function AnchoredSuggestions({
  children,
  lessonSlug,
  revisionId,
  enabled,
}: {
  children: ReactNode;
  lessonSlug: string;
  revisionId: string;
  enabled: boolean;
}) {
  const root = useRef<HTMLDivElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const [blocks, setBlocks] = useState<HTMLElement[]>([]);
  const [editMode, setEditMode] = useState(false);
  const [active, setActive] = useState<Target | null>(null);
  const [replacement, setReplacement] = useState("");
  const [status, setStatus] = useState("");
  const [sending, setSending] = useState(false);
  const [boxPos, setBoxPos] = useState({ top: 0, left: 0, width: 0 });

  useEffect(() => {
    const elements = enabled
      ? Array.from(
          root.current?.querySelectorAll<HTMLElement>("[data-edit-key]") ?? [],
        ).filter((element) => !element.closest(".community-edit"))
      : [];
    elements.forEach((element) => element.classList.add("suggestible-block"));
    setBlocks(elements);
    return () =>
      elements.forEach((element) =>
        element.classList.remove("suggestible-block"),
      );
  }, [children, enabled]);

  // Clicking a component while in edit mode opens its inline editor
  useEffect(() => {
    if (!editMode || !enabled) return;

    function handleBlockClick(event: MouseEvent) {
      const targetEl = event.target as HTMLElement | null;
      if (!targetEl || form.current?.contains(targetEl)) return;
      const block = targetEl.closest<HTMLElement>("[data-edit-key]");
      if (!block || !root.current?.contains(block) || block.closest(".community-edit"))
        return;
      const index = blocks.indexOf(block);
      if (index < 0) return;

      event.preventDefault();
      event.stopPropagation();
      open(
        {
          element: block,
          index,
          original: block.dataset.editSource ?? block.innerText,
          illustration: block.matches("figure, .ws-experiment"),
          blockKey: block.dataset.editKey!,
        },
        block,
      );
    }

    const container = root.current;
    container?.addEventListener("click", handleBlockClick, true);
    return () => container?.removeEventListener("click", handleBlockClick, true);
  }, [editMode, enabled, blocks, sending]);

  useEffect(() => {
    if (!active) return;
    function position() {
      if (!root.current || !active) return;
      const rootRect = root.current.getBoundingClientRect();
      const elRect = active.element.getBoundingClientRect();
      setBoxPos({
        top: elRect.top - rootRect.top,
        left: elRect.left - rootRect.left,
        width: elRect.width,
      });
    }
    position();
    const observer = new ResizeObserver(position);
    if (root.current) observer.observe(root.current);
    observer.observe(active.element);
    window.addEventListener("resize", position);
    active.element.classList.add("suggestion-active");
    form.current
      ?.querySelector<HTMLTextAreaElement>("textarea")
      ?.focus({ preventScroll: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", position);
      active.element.classList.remove("suggestion-active");
    };
  }, [active]);

  function open(target: Target, trigger: HTMLElement) {
    if (sending) return;
    returnFocus.current = trigger;
    setActive(target);
    setStatus("");
    const key = `commonroom-inline:${lessonSlug}:${revisionId}:${target.index}:${target.original.slice(0, 80)}`;
    const initial =
      target.illustration || target.original.length > 5000
        ? ""
        : target.original;
    try {
      setReplacement(sessionStorage.getItem(key) ?? initial);
    } catch {
      setReplacement(initial);
    }
  }

  function close() {
    if (!sending) {
      setActive(null);
      setStatus("");
      returnFocus.current?.focus({ preventScroll: true });
    }
  }

  function draftKey() {
    return `commonroom-inline:${lessonSlug}:${revisionId}:${active?.index}:${active?.original.slice(0, 80)}`;
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!active || sending) return;
    if (!replacement.trim() || replacement.trim() === active.original.trim()) {
      setStatus("Make a change before clicking Done.");
      return;
    }
    setSending(true);
    setStatus("");
    try {
      const result = await submitContentEdit({
        data: {
          lessonSlug,
          version: revisionId,
          blockKey: active.blockKey,
          quote: active.original,
          replacement: replacement.trim(),
        },
      });
      if (result.status === "submitted") {
        setStatus("Patch sent to admin for review.");
        try {
          sessionStorage.removeItem(draftKey());
        } catch {}
        setTimeout(() => {
          setActive(null);
          setEditMode(false);
        }, 1200);
      } else if (result.status === "auto-trial") {
        setStatus("Autonomous mode: patch is now live in Flagsmith trial.");
        try {
          sessionStorage.removeItem(draftKey());
        } catch {}
        setTimeout(() => {
          setActive(null);
          setEditMode(false);
        }, 1200);
      } else if (result.status === "not-configured") {
        setStatus("Submissions are not connected. Draft kept in browser.");
      } else if (result.status === "sign-in") {
        setStatus("sign-in");
      } else if (result.status === "stale") {
        setStatus("This chapter changed. Reload before suggesting an edit.");
      } else if (result.status === "disabled") {
        setStatus("Suggestions are paused in Flagsmith right now.");
      } else if (result.status === "invalid") {
        setStatus(
          active.illustration
            ? "Use a valid HTTPS image URL."
            : "Write a changed replacement.",
        );
      } else {
        setStatus("Could not submit patch. Please try again.");
      }
    } catch {
      setStatus("Could not submit patch. Please try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div
      className="anchored-reading"
      ref={root}
      data-edit-mode={editMode ? "true" : "false"}
    >
      {enabled && (
        <div className="edit-mode-bar">
          {editMode && (
            <span className="edit-mode-hint">
              Hover any paragraph or image and click to edit it
            </span>
          )}
          <button
            type="button"
            className="edit-mode-toggle"
            aria-pressed={editMode}
            onClick={() => {
              const next = !editMode;
              setEditMode(next);
              if (!next) setActive(null);
            }}
          >
            {editMode ? (
              <>
                <X size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>Done editing</span>
              </>
            ) : (
              <>
                <PencilLine size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>Edit components</span>
              </>
            )}
          </button>
        </div>
      )}

      {children}

      {active && (
        <form
          ref={form}
          className="component-inline-editor"
          style={{
            top: boxPos.top,
            left: boxPos.left,
            width: Math.max(boxPos.width, 280),
          }}
          onSubmit={submit}
          aria-label="Edit chapter component"
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.stopPropagation();
              close();
            }
          }}
        >
          <div className="component-editor-header">
            <label htmlFor="inline-replacement">
              {active.illustration
                ? "Replace illustration (HTTPS image URL)"
                : "Edit component text"}
            </label>
          </div>
          <textarea
            id="inline-replacement"
            value={replacement}
            maxLength={5000}
            minLength={1}
            required
            rows={active.illustration ? 2 : 4}
            readOnly={sending}
            onChange={(event) => {
              setReplacement(event.target.value);
              setStatus("");
              try {
                sessionStorage.setItem(draftKey(), event.target.value);
              } catch {}
            }}
          />
          <div className="component-editor-actions">
            <div role="status" className="inline-edit-status">
              {status === "sign-in" ? (
                <div className="inline-signin-prompt">
                  <span>Sign in to submit patch:</span>
                  <GoogleSignInButton />
                </div>
              ) : (
                status
              )}
            </div>
            <div className="component-editor-buttons">
              <button
                type="button"
                className="component-btn-cancel"
                onClick={close}
                disabled={sending}
              >
                <X size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>Cancel</span>
              </button>
              <button
                type="submit"
                className="component-btn-done"
                disabled={sending}
              >
                <Check size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>{sending ? "Sending…" : "Done"}</span>
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
