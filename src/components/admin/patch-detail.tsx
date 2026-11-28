import { useEffect, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Check, ChevronDown, ChevronUp, Copy, ExternalLink, Pause, PencilLine, Play, Rocket, RotateCcw, X } from "lucide-react";
import type { AdminPatchRow } from "#/lib/content-edits.functions";
import { cn } from "#/lib/utils";
import { CompiledPreview } from "./compiled-preview";
import { DiffView, ImageDiff, type DiffMode } from "./diff-view";
import { StatusPill, allowedDecisions, buttonClass, formatDate, inputClass, timeAgo, type ChapterInfo, type Decision, type PatchHandlers } from "./shared";

type Tab = "preview" | "diff";
const PRESETS = [5, 10, 25, 50, 100];

export function PatchDetail({
  patch,
  info,
  position,
  onBack,
  onPrev,
  onNext,
  busyIds,
  onDecision,
  onRollout,
}: {
  patch: AdminPatchRow;
  info: ChapterInfo;
  position: string;
  onBack: () => void;
  onPrev?: () => void;
  onNext?: () => void;
} & PatchHandlers) {
  const busy = busyIds.has(patch.id);
  const [tab, setTab] = useState<Tab>("preview");
  const [mode, setMode] = useState<DiffMode>("split");
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(patch.replacement);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("admin-detail-view");
      if (saved === "diff" || saved === "preview") setTab(saved);
      if (window.localStorage.getItem("admin-diff-mode") === "unified") setMode("unified");
    } catch {}
  }, []);

  const remember = (key: string, value: string) => {
    try {
      window.localStorage.setItem(key, value);
    } catch {}
  };

  const isText = patch.kind === "paragraph";
  const canEdit = patch.status === "submitted" && isText;
  const replacement = canEdit ? draft : patch.replacement;
  const allowed = allowedDecisions(patch.status);

  function decide(decision: Decision) {
    if (decision === "rejected" && !window.confirm("Reject this patch? Readers will never see it.")) return;
    void onDecision(patch, decision, replacement);
  }

  return (
    <>
      <div className="flex h-12 shrink-0 items-center gap-1 border-b border-zinc-200/80 px-3">
        <button type="button" onClick={onBack} className={cn(buttonClass.icon, "lg:hidden")} aria-label="Back to list">
          <ArrowLeft size={15} strokeWidth={1.75} />
        </button>
        <button type="button" disabled={!onPrev} onClick={onPrev} className={buttonClass.icon} aria-label="Previous patch" title="Previous (K)">
          <ChevronUp size={15} strokeWidth={1.75} />
        </button>
        <button type="button" disabled={!onNext} onClick={onNext} className={buttonClass.icon} aria-label="Next patch" title="Next (J)">
          <ChevronDown size={15} strokeWidth={1.75} />
        </button>
        <span className="ml-1 text-[0.75rem] tabular-nums text-zinc-400">{position}</span>
        <div className="ml-auto flex items-center gap-1">
          <Link to="/lessons/$slug" params={{ slug: patch.lesson_slug }} target="_blank" className={buttonClass.ghost}>
            <ExternalLink size={14} strokeWidth={1.75} aria-hidden="true" /> Open chapter
          </Link>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto grid max-w-[76rem] gap-10 px-6 py-7 @4xl:grid-cols-[minmax(0,1fr)_17.5rem] @4xl:px-8">
          <div className="min-w-0 space-y-7">
            {/* Title */}
            <header className="space-y-3">
              <p className="flex min-w-0 items-center gap-1.5 text-[0.75rem] text-zinc-500">
                <span className="truncate">{info.subject}</span>
                {info.section && (
                  <>
                    <span aria-hidden="true" className="text-zinc-300">/</span>
                    <span className="truncate">{info.section}</span>
                  </>
                )}
              </p>
              <h2 className="text-balance text-[1.25rem] font-semibold leading-[1.25] tracking-[-0.01em] text-zinc-900">{info.title}</h2>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[0.8125rem] text-zinc-500">
                <StatusPill status={patch.status} />
                <span>
                  <span className="text-zinc-900">{patch.author_name}</span> suggested{" "}
                  <time suppressHydrationWarning dateTime={patch.created_at} title={formatDate(patch.created_at)}>{timeAgo(patch.created_at)}</time>
                </span>
                {busy && <span className="text-zinc-400">Saving…</span>}
              </div>
            </header>

            {/* Actions */}
            {allowed.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                {allowed.includes("trial") && (
                  <button type="button" disabled={busy} onClick={() => decide("trial")} className={buttonClass.primary}>
                    {patch.status === "paused" ? <Play size={14} strokeWidth={1.75} aria-hidden="true" /> : <Check size={14} strokeWidth={2} aria-hidden="true" />}
                    {patch.status === "paused" ? "Resume trial" : "Approve & start trial"}
                  </button>
                )}
                {allowed.includes("published") && (
                  <button type="button" disabled={busy} onClick={() => decide("published")} className={allowed.includes("trial") ? buttonClass.secondary : buttonClass.primary}>
                    <Rocket size={14} strokeWidth={1.75} aria-hidden="true" /> Publish to everyone
                  </button>
                )}
                {allowed.includes("paused") && (
                  <button type="button" disabled={busy} onClick={() => decide("paused")} className={buttonClass.secondary}>
                    <Pause size={14} strokeWidth={1.75} aria-hidden="true" /> Pause
                  </button>
                )}
                {allowed.includes("rejected") && (
                  <button type="button" disabled={busy} onClick={() => decide("rejected")} className={cn(buttonClass.danger, "sm:ml-auto")}>
                    <X size={14} strokeWidth={1.75} aria-hidden="true" /> Reject
                  </button>
                )}
              </div>
            )}

            {/* Changes */}
            <section className="space-y-3" aria-label="Changes">
              <div className="flex flex-wrap items-center gap-2">
                {isText ? (
                  <Segmented
                    label="Change view"
                    value={tab}
                    onChange={(value) => { setTab(value); remember("admin-detail-view", value); }}
                    options={[["preview", "Preview"], ["diff", "Source diff"]]}
                  />
                ) : (
                  <h3 className="text-[0.8125rem] font-medium text-zinc-900">Illustration</h3>
                )}
                {canEdit && draft !== patch.replacement && <span className="text-[0.75rem] text-amber-700">Edited by you</span>}
                <div className="ml-auto flex items-center gap-1">
                  {isText && tab === "diff" && (
                    <Segmented
                      label="Diff layout"
                      size="sm"
                      value={mode}
                      onChange={(value) => { setMode(value); remember("admin-diff-mode", value); }}
                      options={[["split", "Split"], ["unified", "Unified"]]}
                    />
                  )}
                  {canEdit && (
                    <button type="button" onClick={() => setEditing((value) => !value)} aria-pressed={editing} className={cn(buttonClass.ghost, "h-7 px-2.5", editing && "bg-zinc-100 text-zinc-900")}>
                      <PencilLine size={13} strokeWidth={1.75} aria-hidden="true" /> {editing ? "Done" : "Edit"}
                    </button>
                  )}
                </div>
              </div>

              {editing && canEdit && (
                <div className="space-y-2">
                  <label htmlFor="patch-draft" className="text-[0.75rem] text-zinc-500">
                    Replacement source. LaTeX goes between <code className="font-mono">$…$</code>. The preview updates as you type.
                  </label>
                  <textarea
                    id="patch-draft"
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    rows={6}
                    maxLength={20000}
                    className="block w-full resize-y rounded-2xl border border-zinc-200 bg-paper px-4 py-3 font-mono text-base leading-[1.6] text-zinc-800 outline-none transition-[border-color,box-shadow] duration-150 ease-out focus:border-zinc-400 focus:ring-[3px] focus:ring-zinc-900/8 sm:text-[0.8125rem]"
                  />
                  {draft !== patch.replacement && (
                    <button type="button" onClick={() => setDraft(patch.replacement)} className={cn(buttonClass.ghost, "h-7 px-2.5 text-zinc-500")}>
                      <RotateCcw size={13} strokeWidth={1.75} aria-hidden="true" /> Reset to submitted text
                    </button>
                  )}
                </div>
              )}

              {!isText ? (
                <ImageDiff before={patch.original} after={replacement} />
              ) : tab === "preview" ? (
                <CompiledPreview before={patch.original} after={replacement} />
              ) : (
                <DiffView before={patch.original} after={replacement} mode={mode} fileLabel={`${patch.lesson_slug} · block ${patch.block_key}`} />
              )}
            </section>
          </div>

          {/* Side rail */}
          <aside className="min-w-0 space-y-8 @4xl:border-l @4xl:border-zinc-100 @4xl:pl-8">
            <RolloutControl key={`${patch.id}-${patch.audienceOverride}-${patch.status}`} patch={patch} busy={busy} onRollout={onRollout} />
            <Feedback patch={patch} />
            <Properties patch={patch} />
          </aside>
        </div>
      </div>
    </>
  );
}

function RailSection({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="space-y-3">
      <div className="flex items-center gap-2">
        <h3 className="text-[0.75rem] font-medium text-zinc-500">{title}</h3>
        {action && <div className="ml-auto">{action}</div>}
      </div>
      {children}
    </section>
  );
}

function RolloutControl({ patch, busy, onRollout }: { patch: AdminPatchRow; busy: boolean; onRollout: PatchHandlers["onRollout"] }) {
  const initialManual = patch.audienceOverride !== null;
  const [manual, setManual] = useState(initialManual);
  const [value, setValue] = useState(Math.round(patch.audienceOverride ?? patch.audience));
  const [saving, setSaving] = useState(false);

  if (patch.status === "rejected")
    return (
      <RailSection title="Rollout">
        <p className="text-[0.8125rem] leading-[1.5] text-zinc-500">Rejected patches are never served.</p>
      </RailSection>
    );

  if (patch.status === "published")
    return (
      <RailSection title="Rollout">
        <AudienceBar percent={100} />
        <p className="text-[0.8125rem] leading-[1.5] text-zinc-500">Every reader sees this patch. Pause it to serve the original again.</p>
      </RailSection>
    );

  const dirty = manual !== initialManual || (manual && value !== Math.round(patch.audienceOverride ?? -1));

  async function save() {
    setSaving(true);
    await onRollout(patch, manual ? value : null);
    setSaving(false);
  }

  return (
    <RailSection title="Rollout">
      <AudienceBar percent={patch.status === "trial" ? patch.audience : 0} />
      <Segmented
        label="Rollout mode"
        size="sm"
        stretch
        value={manual ? "manual" : "auto"}
        onChange={(next) => setManual(next === "manual")}
        options={[["auto", "Automatic"], ["manual", "Manual"]]}
      />
      {manual ? (
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={value}
              onChange={(event) => setValue(Number(event.target.value))}
              aria-label="Audience percentage"
              className="h-1.5 min-w-0 flex-1 cursor-pointer accent-zinc-900"
            />
            <label className="relative flex items-center">
              <span className="sr-only">Audience percentage</span>
              <input
                type="number"
                min={0}
                max={100}
                value={value}
                onChange={(event) => setValue(Math.max(0, Math.min(100, Math.round(Number(event.target.value) || 0))))}
                className={cn(inputClass, "w-[4.5rem] pl-3 pr-6 text-right tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none")}
              />
              <span className="pointer-events-none absolute right-3 text-[0.8125rem] text-zinc-400">%</span>
            </label>
          </div>
          <div className="flex flex-wrap gap-1">
            {PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setValue(preset)}
                aria-pressed={value === preset}
                className={cn(
                  "h-6 rounded-full px-2.5 text-[0.75rem] tabular-nums transition-[background-color,color,transform] duration-150 ease-out active:scale-[0.97]",
                  value === preset ? "bg-zinc-900 text-white" : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200/70 hover:text-zinc-900",
                )}
              >
                {preset}%
              </button>
            ))}
          </div>
          <p className="text-[0.75rem] leading-[1.5] text-zinc-500">
            {patch.status === "trial"
              ? "A fixed share of signed-in readers sees this patch, whatever the feedback."
              : "Takes effect when the trial starts."}
          </p>
        </div>
      ) : (
        <p className="text-[0.75rem] leading-[1.5] text-zinc-500">Audience grows with helpful votes and shrinks with unhelpful ones, following the rollout policy.</p>
      )}
      {dirty && (
        <div className="flex items-center gap-2">
          <button type="button" disabled={saving || busy} onClick={() => void save()} className={cn(buttonClass.primary, "h-7 px-3 text-[0.75rem]")}>
            {saving ? "Saving…" : "Save rollout"}
          </button>
          <button
            type="button"
            onClick={() => { setManual(initialManual); setValue(Math.round(patch.audienceOverride ?? patch.audience)); }}
            className={cn(buttonClass.ghost, "h-7 px-2.5 text-[0.75rem]")}
          >
            Cancel
          </button>
        </div>
      )}
    </RailSection>
  );
}

function AudienceBar({ percent }: { percent: number }) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between">
        <span className="text-[1.25rem] font-semibold leading-[1.2] tabular-nums tracking-[-0.01em] text-zinc-900">{Math.round(percent)}%</span>
        <span className="text-[0.75rem] text-zinc-400">of readers</span>
      </div>
      <div className="h-1 overflow-hidden rounded-full bg-zinc-100">
        <div className="h-full rounded-full bg-zinc-900 transition-[width] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]" style={{ width: `${Math.min(100, percent)}%` }} />
      </div>
    </div>
  );
}

function Feedback({ patch }: { patch: AdminPatchRow }) {
  const total = patch.positive + patch.negative;
  const helpful = total ? (patch.positive / total) * 100 : 0;
  return (
    <RailSection title="Reader feedback">
      {total ? (
        <div className="space-y-2">
          <div className="flex h-1 overflow-hidden rounded-full bg-zinc-100">
            <div className="h-full bg-emerald-500" style={{ width: `${helpful}%` }} />
            <div className="h-full bg-rose-400" style={{ width: `${100 - helpful}%` }} />
          </div>
          <div className="flex items-center justify-between text-[0.8125rem] tabular-nums">
            <span className="text-zinc-900">{patch.positive} clearer</span>
            <span className="text-zinc-500">{patch.negative} not yet</span>
          </div>
          <p className="text-[0.75rem] text-zinc-500">{Math.round(helpful)}% found it clearer across {total} vote{total === 1 ? "" : "s"}.</p>
        </div>
      ) : (
        <p className="text-[0.8125rem] leading-[1.5] text-zinc-500">No votes yet.</p>
      )}
    </RailSection>
  );
}

function Properties({ patch }: { patch: AdminPatchRow }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(patch.id);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {}
  }
  return (
    <RailSection title="Details">
      <dl className="space-y-2.5 text-[0.8125rem]">
        <Property label="Author">{patch.author_name}</Property>
        <Property label="Submitted"><span suppressHydrationWarning>{formatDate(patch.created_at)}</span></Property>
        <Property label="Reviewed"><span suppressHydrationWarning>{formatDate(patch.reviewed_at)}</span></Property>
        <Property label="Type">{patch.kind === "illustration" ? "Illustration" : "Text"}</Property>
        <Property label="Block"><code className="font-mono text-[0.75rem]">{patch.block_key}</code></Property>
        <Property label="Version"><code className="font-mono text-[0.75rem]" title={patch.base_version}>{patch.base_version.slice(0, 14) || "—"}</code></Property>
        <Property label="Patch ID">
          <button type="button" onClick={() => void copy()} className="group inline-flex min-w-0 items-center gap-1 rounded-full text-left text-zinc-900 hover:text-zinc-600" title="Copy patch ID">
            <code className="truncate font-mono text-[0.75rem]">{patch.id.slice(0, 8)}</code>
            {copied ? <Check size={12} strokeWidth={2} className="text-emerald-600" aria-hidden="true" /> : <Copy size={12} strokeWidth={1.75} className="text-zinc-400" aria-hidden="true" />}
            <span className="sr-only">{copied ? "Copied" : "Copy"}</span>
          </button>
        </Property>
      </dl>
    </RailSection>
  );
}

function Property({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-baseline gap-3">
      <dt className="text-zinc-500">{label}</dt>
      <dd className="min-w-0 truncate text-zinc-900">{children}</dd>
    </div>
  );
}

function Segmented<T extends string>({
  label,
  value,
  onChange,
  options,
  size = "default",
  stretch,
}: {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: Array<[T, string]>;
  size?: "sm" | "default";
  stretch?: boolean;
}) {
  return (
    <div role="radiogroup" aria-label={label} className={cn("inline-flex rounded-full bg-zinc-100 p-0.5", stretch && "flex w-full")}>
      {options.map(([optionValue, optionLabel]) => {
        const active = optionValue === value;
        return (
          <button
            key={optionValue}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(optionValue)}
            className={cn(
              "inline-flex items-center justify-center rounded-full px-3 transition-[background-color,color,box-shadow] duration-150 ease-out",
              size === "sm" ? "h-6 text-[0.75rem]" : "h-7 text-[0.8125rem]",
              stretch && "flex-1",
              active ? "bg-paper font-medium text-zinc-900 shadow-[0_1px_2px_rgb(0_0_0/0.08),0_0_0_1px_rgb(0_0_0/0.03)]" : "text-zinc-500 hover:text-zinc-900",
            )}
          >
            {optionLabel}
          </button>
        );
      })}
    </div>
  );
}
