import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Columns2,
  ExternalLink,
  Inbox,
  Pause,
  PencilLine,
  Rows3,
  Search,
  ThumbsDown,
  ThumbsUp,
  X,
} from "lucide-react";
import type { AdminPatchRow } from "#/lib/content-edits.functions";
import { DiffView, ImageDiff, type DiffMode } from "./diff-view";
import {
  STATUS_META,
  StatusPill,
  buttonClass,
  chapterInfo,
  formatDate,
  timeAgo,
  type PatchStatus,
} from "./shared";

export type Decision = "trial" | "published" | "paused" | "rejected";

type Props = {
  patches: AdminPatchRow[];
  busyIds: Set<string>;
  onDecision: (patch: AdminPatchRow, decision: Decision, replacement: string) => Promise<void>;
  onBulkDecision: (patches: AdminPatchRow[], decision: Decision) => Promise<void>;
};

type DatePreset = "any" | "24h" | "7d" | "30d" | "custom";
type SortKey = "newest" | "oldest" | "votes" | "helpful";

const STATUS_ORDER: PatchStatus[] = ["submitted", "trial", "published", "paused", "rejected"];
const ROW_HEIGHT = 56;
const DAY = 86_400_000;

export const allowedDecisions = (status: PatchStatus): Decision[] =>
  ({
    submitted: ["trial", "published", "rejected"],
    trial: ["published", "paused"],
    published: ["paused"],
    paused: ["trial", "published"],
    rejected: [],
  })[status] as Decision[];

export function PatchesView({ patches, busyIds, onDecision, onBulkDecision }: Props) {
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [status, setStatus] = useState<PatchStatus | "all">(() =>
    patches.some((patch) => patch.status === "submitted") ? "submitted" : "all",
  );
  const [subject, setSubject] = useState("all");
  const [chapter, setChapter] = useState("all");
  const [author, setAuthor] = useState("all");
  const [kind, setKind] = useState("all");
  const [datePreset, setDatePreset] = useState<DatePreset>("any");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [sort, setSort] = useState<SortKey>("newest");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [mobileDetail, setMobileDetail] = useState(false);

  // Rows decorated once with chapter metadata so filtering stays cheap.
  const rows = useMemo(
    () =>
      patches.map((patch) => {
        const info = chapterInfo(patch.lesson_slug);
        return {
          patch,
          info,
          time: new Date(patch.created_at).getTime(),
          haystack: `${info.title} ${info.subject} ${patch.lesson_slug} ${patch.author_name} ${patch.original} ${patch.replacement} ${patch.id}`.toLowerCase(),
        };
      }),
    [patches],
  );

  const subjects = useMemo(
    () => [...new Set(rows.map((row) => row.info.subject))].sort(),
    [rows],
  );
  const chapters = useMemo(() => {
    const map = new Map<string, string>();
    rows
      .filter((row) => subject === "all" || row.info.subject === subject)
      .forEach((row) => map.set(row.patch.lesson_slug, row.info.title));
    return [...map].sort((a, b) => a[1].localeCompare(b[1]));
  }, [rows, subject]);
  const authors = useMemo(
    () => [...new Set(rows.map((row) => row.patch.author_name))].sort(),
    [rows],
  );

  // Everything except the status filter, so status tabs can show live counts.
  const baseFiltered = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    const now = Date.now();
    const range: [number, number] =
      datePreset === "24h"
        ? [now - DAY, Infinity]
        : datePreset === "7d"
          ? [now - 7 * DAY, Infinity]
          : datePreset === "30d"
            ? [now - 30 * DAY, Infinity]
            : datePreset === "custom"
              ? [
                  from ? new Date(`${from}T00:00:00`).getTime() : -Infinity,
                  to ? new Date(`${to}T23:59:59.999`).getTime() : Infinity,
                ]
              : [-Infinity, Infinity];
    return rows.filter(
      (row) =>
        (subject === "all" || row.info.subject === subject) &&
        (chapter === "all" || row.patch.lesson_slug === chapter) &&
        (author === "all" || row.patch.author_name === author) &&
        (kind === "all" || row.patch.kind === kind) &&
        row.time >= range[0] &&
        row.time <= range[1] &&
        (!q || row.haystack.includes(q)),
    );
  }, [rows, deferredQuery, subject, chapter, author, kind, datePreset, from, to]);

  const counts = useMemo(() => {
    const result: Record<string, number> = { all: baseFiltered.length };
    for (const row of baseFiltered) result[row.patch.status] = (result[row.patch.status] ?? 0) + 1;
    return result;
  }, [baseFiltered]);

  const visible = useMemo(() => {
    const list = status === "all" ? baseFiltered : baseFiltered.filter((row) => row.patch.status === status);
    const votes = (p: AdminPatchRow) => p.positive + p.negative;
    const helpful = (p: AdminPatchRow) => (votes(p) ? p.positive / votes(p) : -1);
    return [...list].sort((a, b) =>
      sort === "oldest"
        ? a.time - b.time
        : sort === "votes"
          ? votes(b.patch) - votes(a.patch) || b.time - a.time
          : sort === "helpful"
            ? helpful(b.patch) - helpful(a.patch) || b.time - a.time
            : b.time - a.time,
    );
  }, [baseFiltered, status, sort]);

  // Keep a valid selection as filters change.
  useEffect(() => {
    if (!visible.length) {
      if (selectedId !== null) setSelectedId(null);
    } else if (!visible.some((row) => row.patch.id === selectedId)) {
      setSelectedId(visible[0].patch.id);
    }
  }, [visible, selectedId]);

  // Drop checked ids that are no longer visible.
  useEffect(() => {
    setChecked((prev) => {
      if (!prev.size) return prev;
      const ids = new Set(visible.map((row) => row.patch.id));
      const next = new Set([...prev].filter((id) => ids.has(id)));
      return next.size === prev.size ? prev : next;
    });
  }, [visible]);

  const selected = visible.find((row) => row.patch.id === selectedId) ?? null;
  const selectedIndex = selected ? visible.indexOf(selected) : -1;

  const activeFilters =
    Number(subject !== "all") +
    Number(chapter !== "all") +
    Number(author !== "all") +
    Number(kind !== "all") +
    Number(datePreset !== "any");

  function clearFilters() {
    setSubject("all");
    setChapter("all");
    setAuthor("all");
    setKind("all");
    setDatePreset("any");
    setFrom("");
    setTo("");
    setQuery("");
  }

  const move = useCallback(
    (delta: number) => {
      if (!visible.length) return;
      const next = Math.min(visible.length - 1, Math.max(0, selectedIndex + delta));
      setSelectedId(visible[next].patch.id);
    },
    [visible, selectedIndex],
  );

  // j / k / arrows navigate the list when focus isn't in a form field.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement;
      if (target.closest("input, textarea, select, [contenteditable]") || event.metaKey || event.ctrlKey || event.altKey)
        return;
      if (event.key === "j" || event.key === "ArrowDown") {
        event.preventDefault();
        move(1);
      } else if (event.key === "k" || event.key === "ArrowUp") {
        event.preventDefault();
        move(-1);
      } else if (event.key === "Escape" && mobileDetail) setMobileDetail(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [move, mobileDetail]);

  const checkedPatches = visible.filter((row) => checked.has(row.patch.id)).map((row) => row.patch);
  const allChecked = visible.length > 0 && checkedPatches.length === visible.length;
  const bulkBusy = checkedPatches.some((patch) => busyIds.has(patch.id));
  const bulkCount = (decision: Decision) =>
    checkedPatches.filter((patch) => allowedDecisions(patch.status).includes(decision)).length;

  async function runBulk(decision: Decision) {
    const targets = checkedPatches.filter((patch) => allowedDecisions(patch.status).includes(decision));
    if (!targets.length) return;
    if (decision === "rejected" && !window.confirm(`Reject ${targets.length} patch${targets.length === 1 ? "" : "es"}?`))
      return;
    await onBulkDecision(targets, decision);
    setChecked(new Set());
  }

  return (
    <div className="flex min-h-0 flex-1">
      {/* List pane */}
      <section
        aria-label="Patches"
        className={`min-w-0 flex-col border-r border-zinc-200 lg:flex lg:w-[46%] lg:min-w-[420px] lg:max-w-[720px] ${mobileDetail ? "hidden" : "flex w-full"}`}
      >
        <div className="flex h-12 shrink-0 items-center gap-2 border-b border-zinc-200 px-4">
          <h1 className="text-[13px] font-semibold text-zinc-900">Patches</h1>
          <span className="text-[12px] tabular-nums text-zinc-400">{visible.length.toLocaleString()}</span>
          <label className="relative ml-auto flex items-center">
            <span className="sr-only">Search patches</span>
            <Search size={13} className="pointer-events-none absolute left-2 text-zinc-400" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search text, author, chapter…"
              className="h-7 w-56 rounded-md border border-zinc-200 bg-white pl-7 pr-2 text-[12.5px] text-zinc-800 placeholder:text-zinc-400 outline-none transition focus:border-zinc-400 focus:ring-2 focus:ring-zinc-900/5"
            />
          </label>
        </div>

        {/* Status tabs */}
        <div className="flex shrink-0 items-center gap-0.5 overflow-x-auto border-b border-zinc-200 px-3 py-1.5" role="tablist" aria-label="Filter by status">
          {(["all", ...STATUS_ORDER] as const).map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={status === key}
              onClick={() => setStatus(key)}
              className={`inline-flex h-6 shrink-0 items-center gap-1.5 rounded-md px-2 text-[12px] transition ${
                status === key ? "bg-zinc-100 font-medium text-zinc-900" : "text-zinc-500 hover:text-zinc-900"
              }`}
            >
              {key !== "all" && <span className={`h-1.5 w-1.5 rounded-full ${STATUS_META[key].dot}`} aria-hidden="true" />}
              {key === "all" ? "All" : STATUS_META[key].label}
              <span className="tabular-nums text-zinc-400">{counts[key] ?? 0}</span>
            </button>
          ))}
        </div>

        {/* Filters */}
        <div className="flex shrink-0 flex-wrap items-center gap-1.5 border-b border-zinc-200 px-3 py-2">
          <FilterSelect label="Subject" value={subject} onChange={(value) => { setSubject(value); setChapter("all"); }}>
            <option value="all">All subjects</option>
            {subjects.map((item) => <option key={item} value={item}>{item}</option>)}
          </FilterSelect>
          <FilterSelect label="Chapter" value={chapter} onChange={setChapter}>
            <option value="all">All chapters</option>
            {chapters.map(([slug, title]) => <option key={slug} value={slug}>{title}</option>)}
          </FilterSelect>
          <FilterSelect label="Date" value={datePreset} onChange={(value) => setDatePreset(value as DatePreset)}>
            <option value="any">Any time</option>
            <option value="24h">Last 24 hours</option>
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="custom">Custom range…</option>
          </FilterSelect>
          {datePreset === "custom" && (
            <span className="flex items-center gap-1 text-[12px] text-zinc-500">
              <input aria-label="From date" type="date" value={from} max={to || undefined} onChange={(event) => setFrom(event.target.value)} className="h-6 rounded-md border border-zinc-200 px-1.5 text-[12px] text-zinc-700" />
              –
              <input aria-label="To date" type="date" value={to} min={from || undefined} onChange={(event) => setTo(event.target.value)} className="h-6 rounded-md border border-zinc-200 px-1.5 text-[12px] text-zinc-700" />
            </span>
          )}
          <FilterSelect label="Author" value={author} onChange={setAuthor}>
            <option value="all">All authors</option>
            {authors.map((item) => <option key={item} value={item}>{item}</option>)}
          </FilterSelect>
          <FilterSelect label="Type" value={kind} onChange={setKind}>
            <option value="all">All types</option>
            <option value="paragraph">Text</option>
            <option value="illustration">Illustration</option>
          </FilterSelect>
          {activeFilters > 0 && (
            <button type="button" onClick={clearFilters} className="h-6 rounded-md px-1.5 text-[12px] text-zinc-500 hover:text-zinc-900">
              Clear
            </button>
          )}
          <span className="ml-auto">
            <FilterSelect label="Sort" value={sort} onChange={(value) => setSort(value as SortKey)}>
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
              <option value="votes">Most votes</option>
              <option value="helpful">Most helpful</option>
            </FilterSelect>
          </span>
        </div>

        {/* Column header / bulk bar */}
        <div className="flex h-8 shrink-0 items-center gap-3 border-b border-zinc-200 bg-zinc-50/60 px-4 text-[11.5px] text-zinc-500">
          <input
            type="checkbox"
            aria-label="Select all visible patches"
            checked={allChecked}
            ref={(el) => { if (el) el.indeterminate = checkedPatches.length > 0 && !allChecked; }}
            onChange={() => setChecked(allChecked ? new Set() : new Set(visible.map((row) => row.patch.id)))}
            className="h-3.5 w-3.5 rounded border-zinc-300 accent-zinc-900"
          />
          {checkedPatches.length > 0 ? (
            <div className="flex flex-1 items-center gap-1">
              <span className="mr-1 font-medium text-zinc-800">{checkedPatches.length} selected</span>
              <BulkButton disabled={bulkBusy} count={bulkCount("trial")} onClick={() => void runBulk("trial")}>Start trial</BulkButton>
              <BulkButton disabled={bulkBusy} count={bulkCount("published")} onClick={() => void runBulk("published")}>Publish</BulkButton>
              <BulkButton disabled={bulkBusy} count={bulkCount("paused")} onClick={() => void runBulk("paused")}>Pause</BulkButton>
              <BulkButton disabled={bulkBusy} count={bulkCount("rejected")} onClick={() => void runBulk("rejected")}>Reject</BulkButton>
              <button type="button" onClick={() => setChecked(new Set())} className="ml-auto text-zinc-500 hover:text-zinc-900">Clear</button>
            </div>
          ) : (
            <>
              <span className="flex-1">Patch</span>
              <span className="hidden w-28 xl:block">Author</span>
              <span className="w-14 text-right">Votes</span>
              <span className="w-16 text-right">Created</span>
            </>
          )}
        </div>

        <VirtualList
          rows={visible}
          selectedId={selectedId}
          selectedIndex={selectedIndex}
          checked={checked}
          onSelect={(id) => { setSelectedId(id); setMobileDetail(true); }}
          onToggle={(id) =>
            setChecked((prev) => {
              const next = new Set(prev);
              if (next.has(id)) next.delete(id);
              else next.add(id);
              return next;
            })
          }
          onMove={move}
          empty={
            <EmptyState
              title={patches.length ? "No patches match" : "No patches yet"}
              body={
                patches.length
                  ? "Try a different status, filter or search."
                  : "Readers submit patches from any chapter using Edit components in the header."
              }
              action={patches.length && (activeFilters || query) ? <button type="button" className={buttonClass.secondary} onClick={clearFilters}>Clear filters</button> : null}
            />
          }
        />
      </section>

      {/* Detail pane */}
      <section aria-label="Patch details" className={`min-w-0 flex-1 flex-col bg-white lg:flex ${mobileDetail ? "flex" : "hidden"}`}>
        {selected ? (
          <PatchDetail
            key={selected.patch.id}
            patch={selected.patch}
            info={selected.info}
            busy={busyIds.has(selected.patch.id)}
            position={`${selectedIndex + 1} of ${visible.length.toLocaleString()}`}
            onBack={() => setMobileDetail(false)}
            onPrev={selectedIndex > 0 ? () => move(-1) : undefined}
            onNext={selectedIndex < visible.length - 1 ? () => move(1) : undefined}
            onDecision={onDecision}
          />
        ) : (
          <EmptyState title="No patch selected" body="Select a patch to review its changes." />
        )}
      </section>
    </div>
  );
}

type Row = { patch: AdminPatchRow; info: ReturnType<typeof chapterInfo>; time: number };

function VirtualList({
  rows,
  selectedId,
  selectedIndex,
  checked,
  onSelect,
  onToggle,
  onMove,
  empty,
}: {
  rows: Row[];
  selectedId: string | null;
  selectedIndex: number;
  checked: Set<string>;
  onSelect: (id: string) => void;
  onToggle: (id: string) => void;
  onMove: (delta: number) => void;
  empty: ReactNode;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [height, setHeight] = useState(800);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setHeight(el.clientHeight));
    observer.observe(el);
    setHeight(el.clientHeight);
    return () => observer.disconnect();
  }, []);

  // Keep the selected row in view when navigating with the keyboard.
  useEffect(() => {
    const el = scroller.current;
    if (!el || selectedIndex < 0) return;
    const top = selectedIndex * ROW_HEIGHT;
    if (top < el.scrollTop) el.scrollTop = top;
    else if (top + ROW_HEIGHT > el.scrollTop + el.clientHeight)
      el.scrollTop = top + ROW_HEIGHT - el.clientHeight;
  }, [selectedIndex]);

  const overscan = 8;
  const first = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - overscan);
  const last = Math.min(rows.length, Math.ceil((scrollTop + height) / ROW_HEIGHT) + overscan);

  function onKeyDown(event: ReactKeyboardEvent) {
    if (event.key === "Enter" && selectedId) onSelect(selectedId);
    else if (event.key === " " && selectedId && !(event.target as HTMLElement).matches("input")) {
      event.preventDefault();
      onToggle(selectedId);
    } else if (event.key === "Home") {
      event.preventDefault();
      onMove(-rows.length);
    } else if (event.key === "End") {
      event.preventDefault();
      onMove(rows.length);
    }
  }

  if (!rows.length) return <div className="flex flex-1 items-center justify-center">{empty}</div>;

  return (
    <div
      ref={scroller}
      onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
      onKeyDown={onKeyDown}
      className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain"
      role="listbox"
      aria-label="Patch list"
      aria-activedescendant={selectedId ? `patch-row-${selectedId}` : undefined}
      tabIndex={0}
    >
      <div style={{ height: rows.length * ROW_HEIGHT }} className="relative">
        {rows.slice(first, last).map((row, offset) => {
          const index = first + offset;
          const { patch, info } = row;
          const active = patch.id === selectedId;
          const votes = patch.positive + patch.negative;
          return (
            <div
              key={patch.id}
              id={`patch-row-${patch.id}`}
              role="option"
              aria-selected={active}
              onClick={() => onSelect(patch.id)}
              style={{ transform: `translateY(${index * ROW_HEIGHT}px)`, height: ROW_HEIGHT }}
              className={`absolute inset-x-0 top-0 flex cursor-default items-center gap-3 border-b border-zinc-100 px-4 text-[12.5px] ${
                active ? "bg-zinc-100/80" : "hover:bg-zinc-50"
              }`}
            >
              {active && <span className="absolute inset-y-0 left-0 w-0.5 bg-zinc-900" aria-hidden="true" />}
              <input
                type="checkbox"
                aria-label={`Select patch on ${info.title}`}
                checked={checked.has(patch.id)}
                onClick={(event) => event.stopPropagation()}
                onChange={() => onToggle(patch.id)}
                className="h-3.5 w-3.5 shrink-0 rounded border-zinc-300 accent-zinc-900"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${STATUS_META[patch.status].dot}`} title={STATUS_META[patch.status].label} />
                  <span className="truncate font-medium text-zinc-900">{info.title}</span>
                  <span className="hidden shrink-0 truncate text-[11.5px] text-zinc-400 sm:inline">{info.subject}</span>
                </div>
                <p className="mt-0.5 truncate pl-3.5 text-[12px] text-zinc-500">
                  {patch.kind === "illustration" ? "Illustration replaced" : patch.replacement}
                </p>
              </div>
              <span className="hidden w-28 shrink-0 truncate text-zinc-600 xl:block">{patch.author_name}</span>
              <span className="w-14 shrink-0 text-right tabular-nums text-zinc-500">
                {votes ? `${Math.round((patch.positive / votes) * 100)}%` : "—"}
                <span className="block text-[11px] text-zinc-400">{votes} vote{votes === 1 ? "" : "s"}</span>
              </span>
              <time suppressHydrationWarning dateTime={patch.created_at} title={formatDate(patch.created_at)} className="w-16 shrink-0 text-right text-[12px] text-zinc-500">
                {timeAgo(patch.created_at)}
              </time>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function PatchDetail({
  patch,
  info,
  busy,
  position,
  onBack,
  onPrev,
  onNext,
  onDecision,
}: {
  patch: AdminPatchRow;
  info: ReturnType<typeof chapterInfo>;
  busy: boolean;
  position: string;
  onBack: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  onDecision: Props["onDecision"];
}) {
  const [mode, setMode] = useState<DiffMode>("split");
  useEffect(() => {
    try {
      if (window.localStorage.getItem("admin-diff-mode") === "unified") setMode("unified");
    } catch {}
  }, []);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(patch.replacement);
  const canEdit = patch.status === "submitted" && patch.kind === "paragraph";
  const replacement = canEdit ? draft : patch.replacement;
  const allowed = allowedDecisions(patch.status);
  const votes = patch.positive + patch.negative;
  const helpful = votes ? Math.round((patch.positive / votes) * 100) : null;

  function changeMode(next: DiffMode) {
    setMode(next);
    try {
      window.localStorage.setItem("admin-diff-mode", next);
    } catch {}
  }

  function decide(decision: Decision) {
    if (decision === "rejected" && !window.confirm("Reject this patch?")) return;
    void onDecision(patch, decision, replacement);
  }

  return (
    <>
      <div className="flex h-12 shrink-0 items-center gap-2 border-b border-zinc-200 px-4">
        <button type="button" onClick={onBack} className={`${buttonClass.ghost} lg:hidden`} aria-label="Back to list">
          <ArrowLeft size={14} />
        </button>
        <span className="text-[12px] tabular-nums text-zinc-400">{position}</span>
        <div className="flex items-center">
          <button type="button" disabled={!onPrev} onClick={onPrev} className={buttonClass.ghost} aria-label="Previous patch" title="Previous (k)">
            <ChevronDown size={14} className="rotate-180" />
          </button>
          <button type="button" disabled={!onNext} onClick={onNext} className={buttonClass.ghost} aria-label="Next patch" title="Next (j)">
            <ChevronDown size={14} />
          </button>
        </div>
        <div className="ml-auto flex items-center gap-1.5">
          {allowed.includes("rejected") && (
            <button type="button" disabled={busy} onClick={() => decide("rejected")} className={buttonClass.danger}>
              <X size={13} aria-hidden="true" /> Reject
            </button>
          )}
          {allowed.includes("paused") && (
            <button type="button" disabled={busy} onClick={() => decide("paused")} className={buttonClass.secondary}>
              <Pause size={13} aria-hidden="true" /> Pause
            </button>
          )}
          {allowed.includes("published") && (
            <button type="button" disabled={busy} onClick={() => decide("published")} className={buttonClass.secondary}>
              Publish to 100%
            </button>
          )}
          {allowed.includes("trial") && (
            <button type="button" disabled={busy} onClick={() => decide("trial")} className={buttonClass.primary}>
              <Check size={13} aria-hidden="true" /> {patch.status === "paused" ? "Resume trial" : "Start trial"}
            </button>
          )}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-5xl space-y-6 px-6 py-5">
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-[12px] text-zinc-500">
              <span>{info.subject}</span>
              {info.section && (<><span aria-hidden="true">/</span><span className="truncate">{info.section}</span></>)}
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-zinc-900">{info.title}</h2>
              <StatusPill status={patch.status} />
              {busy && <span className="text-[12px] text-zinc-400">Saving…</span>}
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-x-6 gap-y-3 rounded-lg border border-zinc-200 px-4 py-3 text-[12.5px] sm:grid-cols-3 xl:grid-cols-4">
            <Meta label="Author">{patch.author_name}</Meta>
            <Meta label="Submitted">
              <time suppressHydrationWarning dateTime={patch.created_at}>{formatDate(patch.created_at)}</time>
            </Meta>
            <Meta label="Reviewed">{formatDate(patch.reviewed_at)}</Meta>
            <Meta label="Type">{patch.kind === "illustration" ? "Illustration" : "Text"}</Meta>
            <Meta label="Feedback">
              <span className="inline-flex items-center gap-2 tabular-nums">
                <span className="inline-flex items-center gap-1"><ThumbsUp size={12} className="text-zinc-400" aria-label="Helpful" />{patch.positive}</span>
                <span className="inline-flex items-center gap-1"><ThumbsDown size={12} className="text-zinc-400" aria-label="Not helpful" />{patch.negative}</span>
                {helpful !== null && <span className="text-zinc-500">{helpful}%</span>}
              </span>
            </Meta>
            <Meta label="Audience">
              <span className="flex items-center gap-2">
                <span className="h-1 w-16 overflow-hidden rounded-full bg-zinc-100">
                  <span className="block h-full rounded-full bg-zinc-900" style={{ width: `${patch.audience}%` }} />
                </span>
                <span className="tabular-nums">{patch.audience}%</span>
              </span>
            </Meta>
            <Meta label="Block"><code className="font-mono text-[11.5px] text-zinc-600">{patch.block_key}</code></Meta>
            <Meta label="Base version"><code className="font-mono text-[11.5px] text-zinc-600" title={patch.base_version}>{patch.base_version.slice(0, 12) || "—"}</code></Meta>
          </dl>

          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <h3 className="text-[12.5px] font-medium text-zinc-900">Changes</h3>
              {canEdit && draft !== patch.replacement && (
                <span className="text-[11.5px] text-amber-700">Edited by you</span>
              )}
              <div className="ml-auto flex items-center gap-1.5">
                {canEdit && (
                  <button type="button" onClick={() => setEditing((value) => !value)} className={buttonClass.ghost} aria-pressed={editing}>
                    <PencilLine size={13} aria-hidden="true" /> {editing ? "Done" : "Edit replacement"}
                  </button>
                )}
                <Link to="/lessons/$slug" params={{ slug: patch.lesson_slug }} target="_blank" className={buttonClass.ghost}>
                  <ExternalLink size={13} aria-hidden="true" /> Open chapter
                </Link>
                {patch.kind === "paragraph" && (
                  <div className="flex rounded-md border border-zinc-200 p-0.5" role="group" aria-label="Diff layout">
                    <SegButton active={mode === "split"} onClick={() => changeMode("split")} label="Split"><Columns2 size={13} /></SegButton>
                    <SegButton active={mode === "unified"} onClick={() => changeMode("unified")} label="Unified"><Rows3 size={13} /></SegButton>
                  </div>
                )}
              </div>
            </div>

            {editing && canEdit && (
              <div className="space-y-1.5">
                <label htmlFor="patch-draft" className="text-[12px] text-zinc-500">Replacement text. The diff updates as you type.</label>
                <textarea
                  id="patch-draft"
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  rows={6}
                  maxLength={20000}
                  className="w-full resize-y rounded-lg border border-zinc-200 p-3 text-[13px] leading-6 text-zinc-800 outline-none focus:border-zinc-400 focus:ring-2 focus:ring-zinc-900/5"
                />
                {draft !== patch.replacement && (
                  <button type="button" onClick={() => setDraft(patch.replacement)} className="text-[12px] text-zinc-500 hover:text-zinc-900">
                    Reset to submitted text
                  </button>
                )}
              </div>
            )}

            {patch.kind === "illustration" ? (
              <ImageDiff before={patch.original} after={replacement} />
            ) : (
              <DiffView before={patch.original} after={replacement} mode={mode} fileLabel={`${patch.lesson_slug} · ${patch.block_key}`} />
            )}
          </div>

          <p className="pb-4 text-[11.5px] text-zinc-400">
            Patch <code className="font-mono">{patch.id}</code> · Use <kbd className="rounded border border-zinc-200 px-1 font-mono">j</kbd> / <kbd className="rounded border border-zinc-200 px-1 font-mono">k</kbd> to move between patches.
          </p>
        </div>
      </div>
    </>
  );
}

function Meta({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11.5px] text-zinc-500">{label}</dt>
      <dd className="mt-0.5 truncate text-zinc-900">{children}</dd>
    </div>
  );
}

function SegButton({ active, onClick, label, children }: { active: boolean; onClick: () => void; label: string; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      title={label}
      className={`inline-flex h-6 items-center gap-1 rounded px-1.5 text-[12px] transition ${active ? "bg-zinc-100 text-zinc-900" : "text-zinc-500 hover:text-zinc-900"}`}
    >
      {children}
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}

function FilterSelect({ label, value, onChange, children }: { label: string; value: string; onChange: (value: string) => void; children: ReactNode }) {
  const active = value !== "all" && value !== "any" && label !== "Sort";
  return (
    <label className="relative inline-flex items-center">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={`h-6 max-w-44 appearance-none truncate rounded-md border pl-2 pr-6 text-[12px] outline-none transition focus-visible:ring-2 focus-visible:ring-zinc-900/10 ${
          active ? "border-zinc-300 bg-zinc-100 text-zinc-900" : "border-zinc-200 bg-white text-zinc-600 hover:text-zinc-900"
        }`}
      >
        {children}
      </select>
      <ChevronDown size={12} className="pointer-events-none absolute right-1.5 text-zinc-400" aria-hidden="true" />
    </label>
  );
}

function BulkButton({ count, disabled, onClick, children }: { count: number; disabled: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      disabled={disabled || count === 0}
      onClick={onClick}
      className="inline-flex h-6 items-center gap-1 rounded-md border border-zinc-200 bg-white px-2 text-[12px] text-zinc-700 hover:bg-zinc-50 disabled:opacity-40"
    >
      {children}
      {count > 0 && <span className="tabular-nums text-zinc-400">{count}</span>}
    </button>
  );
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-2 px-6 py-16 text-center">
      <Inbox size={20} className="text-zinc-300" aria-hidden="true" />
      <p className="text-[13px] font-medium text-zinc-800">{title}</p>
      <p className="max-w-xs text-[12.5px] text-zinc-500">{body}</p>
      {action}
    </div>
  );
}
