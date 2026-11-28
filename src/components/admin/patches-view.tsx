import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Inbox, Search, X } from "lucide-react";
import type { AdminPatchRow } from "#/lib/content-edits.functions";
import { cn } from "#/lib/utils";
import { Select, SelectContent, SelectItem, SelectSeparator, SelectTrigger, SelectValue } from "#/components/ui/select";
import { PatchDetail } from "./patch-detail";
import { STATUS_META, STATUS_ORDER, allowedDecisions, buttonClass, chapterInfo, formatDate, inputClass, timeAgo, type Decision, type PatchHandlers, type PatchStatus } from "./shared";
export type { Decision, PatchHandlers } from "./shared";



type DatePreset = "any" | "24h" | "7d" | "30d" | "custom";
type SortKey = "newest" | "oldest" | "votes" | "helpful";

const DAY = 86_400_000;
const PAGE_SIZES = [25, 50, 100];
const LIST_WIDTH_KEY = "admin-list-width";
const DEFAULT_LIST_WIDTH = 42;



export function PatchesView({ patches, ...handlers }: { patches: AdminPatchRow[] } & PatchHandlers) {
  const { busyIds, onBulkDecision } = handlers;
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
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [mobileDetail, setMobileDetail] = useState(false);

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

  const subjects = useMemo(() => [...new Set(rows.map((row) => row.info.subject))].sort(), [rows]);
  const chapters = useMemo(() => {
    const map = new Map<string, string>();
    rows
      .filter((row) => subject === "all" || row.info.subject === subject)
      .forEach((row) => map.set(row.patch.lesson_slug, row.info.title));
    return [...map].sort((a, b) => a[1].localeCompare(b[1]));
  }, [rows, subject]);
  const authors = useMemo(() => [...new Set(rows.map((row) => row.patch.author_name))].sort(), [rows]);

  // Every filter except status, so the status tabs can show live counts.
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

  const pageCount = Math.max(1, Math.ceil(visible.length / pageSize));
  const safePage = Math.min(page, pageCount - 1);
  const pageRows = visible.slice(safePage * pageSize, safePage * pageSize + pageSize);

  // Back to the first page whenever the result set changes shape.
  useEffect(() => setPage(0), [deferredQuery, status, subject, chapter, author, kind, datePreset, from, to, sort, pageSize]);

  // Keep a valid selection on the current page.
  useEffect(() => {
    if (!pageRows.length) {
      if (selectedId !== null) setSelectedId(null);
    } else if (!visible.some((row) => row.patch.id === selectedId)) {
      setSelectedId(pageRows[0].patch.id);
    }
  }, [pageRows, visible, selectedId]);

  useEffect(() => {
    setChecked((prev) => {
      if (!prev.size) return prev;
      const ids = new Set(visible.map((row) => row.patch.id));
      const next = new Set([...prev].filter((id) => ids.has(id)));
      return next.size === prev.size ? prev : next;
    });
  }, [visible]);

  const selectedIndex = visible.findIndex((row) => row.patch.id === selectedId);
  const selected = selectedIndex >= 0 ? visible[selectedIndex] : null;

  const move = useCallback(
    (delta: number) => {
      if (!visible.length) return;
      const next = Math.min(visible.length - 1, Math.max(0, selectedIndex + delta));
      setSelectedId(visible[next].patch.id);
      setPage(Math.floor(next / pageSize));
    },
    [visible, selectedIndex, pageSize],
  );

  // j / k move between patches; never animated, it's a keyboard action.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement;
      if (target.closest("input, textarea, select, [contenteditable], [role=listbox], [role=slider]") || event.metaKey || event.ctrlKey || event.altKey)
        return;
      if (event.key === "j") move(1);
      else if (event.key === "k") move(-1);
      else if (event.key === "Escape" && mobileDetail) setMobileDetail(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [move, mobileDetail]);

  const activeFilters =
    Number(subject !== "all") + Number(chapter !== "all") + Number(author !== "all") + Number(kind !== "all") + Number(datePreset !== "any");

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

  const checkedPatches = visible.filter((row) => checked.has(row.patch.id)).map((row) => row.patch);
  const pageIds = pageRows.map((row) => row.patch.id);
  const pageChecked = pageIds.length > 0 && pageIds.every((id) => checked.has(id));
  const bulkBusy = checkedPatches.some((patch) => busyIds.has(patch.id));
  const bulkCount = (decision: Decision) => checkedPatches.filter((patch) => allowedDecisions(patch.status).includes(decision)).length;

  async function runBulk(decision: Decision) {
    const targets = checkedPatches.filter((patch) => allowedDecisions(patch.status).includes(decision));
    if (!targets.length) return;
    if (decision === "rejected" && !window.confirm(`Reject ${targets.length} patch${targets.length === 1 ? "" : "es"}?`)) return;
    await onBulkDecision(targets, decision);
    setChecked(new Set());
  }

  const { containerRef, listRef, width, handleProps } = useResizableSplit();

  return (
    <div ref={containerRef} className="relative flex min-h-0 flex-1">
      {/* List */}
      <section
        aria-label="Patches"
        ref={listRef}
        style={{ "--list-w": `${width}%` } as CSSProperties}
        className={cn("min-w-0 flex-col lg:flex lg:w-(--list-w) lg:shrink-0", mobileDetail ? "hidden" : "flex w-full")}
      >
        <div className="flex h-12 shrink-0 items-center gap-2 border-b border-zinc-200/80 px-4">
          <h1 className="text-[0.8125rem] font-semibold text-zinc-900">Patches</h1>
          <span className="text-[0.8125rem] tabular-nums text-zinc-400">{visible.length.toLocaleString()}</span>
          <label className="relative ml-auto flex min-w-0 items-center">
            <span className="sr-only">Search patches</span>
            <Search size={14} strokeWidth={1.75} className="pointer-events-none absolute left-3 text-zinc-400" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search"
              className={cn(inputClass, "w-44 pl-8 focus:w-60 [transition-property:width,border-color,box-shadow] xl:w-52")}
            />
          </label>
        </div>

        <div className="shrink-0 space-y-2.5 border-b border-zinc-200/80 px-4 py-3">
          <div role="tablist" aria-label="Filter by status" className="-mx-1 flex items-center gap-0.5 overflow-x-auto px-1 [scrollbar-width:none]">
            {(["all", ...STATUS_ORDER] as const).map((key) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={status === key}
                onClick={() => setStatus(key)}
                className={cn(
                  "inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-[0.8125rem] transition-[background-color,color] duration-150 ease-out",
                  status === key ? "bg-zinc-900 text-white" : "text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900",
                )}
              >
                {key === "all" ? "All" : STATUS_META[key].label}
                <span className={cn("tabular-nums", status === key ? "text-white/60" : "text-zinc-400")}>{counts[key] ?? 0}</span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <FilterSelect label="Subject" value={subject} onChange={(value) => { setSubject(value); setChapter("all"); }} allLabel="Subject" options={subjects.map((s) => [s, s])} />
            <FilterSelect label="Chapter" value={chapter} onChange={setChapter} allLabel="Chapter" options={chapters} />
            <FilterSelect
              label="Date"
              value={datePreset}
              onChange={(value) => setDatePreset(value as DatePreset)}
              allValue="any"
              allLabel="Date"
              options={[["24h", "Last 24 hours"], ["7d", "Last 7 days"], ["30d", "Last 30 days"], ["custom", "Custom range"]]}
            />
            <FilterSelect label="Author" value={author} onChange={setAuthor} allLabel="Author" options={authors.map((a) => [a, a])} />
            <FilterSelect label="Type" value={kind} onChange={setKind} allLabel="Type" options={[["paragraph", "Text"], ["illustration", "Illustration"]]} />
            {activeFilters > 0 && (
              <button type="button" onClick={clearFilters} className={cn(buttonClass.ghost, "h-7 px-2.5 text-zinc-500")}>
                <X size={13} strokeWidth={1.75} aria-hidden="true" /> Clear
              </button>
            )}
            <div className="ml-auto">
              <Select value={sort} onValueChange={(value) => setSort(value as SortKey)}>
                <SelectTrigger size="sm" aria-label="Sort" className="border-transparent bg-transparent px-2.5 text-zinc-500 shadow-none hover:border-transparent hover:bg-zinc-100">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent align="end">
                  <SelectItem value="newest">Newest first</SelectItem>
                  <SelectItem value="oldest">Oldest first</SelectItem>
                  <SelectItem value="votes">Most votes</SelectItem>
                  <SelectItem value="helpful">Most helpful</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          {datePreset === "custom" && (
            <div className="flex items-center gap-2 text-[0.8125rem] text-zinc-500">
              <input aria-label="From date" type="date" value={from} max={to || undefined} onChange={(event) => setFrom(event.target.value)} className={cn(inputClass, "h-7 px-3")} />
              <span aria-hidden="true">–</span>
              <input aria-label="To date" type="date" value={to} min={from || undefined} onChange={(event) => setTo(event.target.value)} className={cn(inputClass, "h-7 px-3")} />
            </div>
          )}
        </div>

        {/* Selection bar */}
        <div className="flex h-10 shrink-0 items-center gap-3 border-b border-zinc-100 px-4">
          <Checkbox
            label="Select all patches on this page"
            checked={pageChecked}
            indeterminate={!pageChecked && pageIds.some((id) => checked.has(id))}
            onChange={() =>
              setChecked((prev) => {
                const next = new Set(prev);
                pageIds.forEach((id) => (pageChecked ? next.delete(id) : next.add(id)));
                return next;
              })
            }
          />
          {checkedPatches.length > 0 ? (
            <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto [scrollbar-width:none]">
              <span className="mr-1.5 shrink-0 text-[0.8125rem] font-medium tabular-nums text-zinc-900">{checkedPatches.length} selected</span>
              <BulkButton disabled={bulkBusy} count={bulkCount("trial")} onClick={() => void runBulk("trial")}>Start trial</BulkButton>
              <BulkButton disabled={bulkBusy} count={bulkCount("published")} onClick={() => void runBulk("published")}>Publish</BulkButton>
              <BulkButton disabled={bulkBusy} count={bulkCount("paused")} onClick={() => void runBulk("paused")}>Pause</BulkButton>
              <BulkButton disabled={bulkBusy} count={bulkCount("rejected")} onClick={() => void runBulk("rejected")} danger>Reject</BulkButton>
              <button type="button" onClick={() => setChecked(new Set())} className="ml-auto shrink-0 text-[0.8125rem] text-zinc-500 hover:text-zinc-900">Deselect</button>
            </div>
          ) : (
            <span className="text-[0.75rem] text-zinc-400">
              {visible.length ? `Showing ${(safePage * pageSize + 1).toLocaleString()}–${Math.min(visible.length, (safePage + 1) * pageSize).toLocaleString()}` : "No results"}
            </span>
          )}
        </div>

        {pageRows.length ? (
          <ul aria-label="Patch list" className="min-h-0 flex-1 space-y-px overflow-y-auto overscroll-contain px-2 py-1.5">
            {pageRows.map(({ patch, info }) => (
              <PatchRow
                key={patch.id}
                patch={patch}
                title={info.title}
                subject={info.subject}
                active={patch.id === selectedId}
                checked={checked.has(patch.id)}
                busy={busyIds.has(patch.id)}
                onSelect={() => { setSelectedId(patch.id); setMobileDetail(true); }}
                onToggle={() =>
                  setChecked((prev) => {
                    const next = new Set(prev);
                    if (next.has(patch.id)) next.delete(patch.id);
                    else next.add(patch.id);
                    return next;
                  })
                }
              />
            ))}
          </ul>
        ) : (
          <EmptyState
            title={patches.length ? "No patches match" : "No patches yet"}
            body={patches.length ? "Try another status, filter or search." : "Readers submit patches from any chapter with Edit components in the header."}
            action={patches.length && (activeFilters || query) ? <button type="button" className={buttonClass.secondary} onClick={clearFilters}>Clear filters</button> : null}
          />
        )}

        <Pagination
          page={safePage}
          pageCount={pageCount}
          pageSize={pageSize}
          total={visible.length}
          onPage={(next) => {
            setPage(next);
            const first = visible[next * pageSize];
            if (first) setSelectedId(first.patch.id);
          }}
          onPageSize={setPageSize}
        />
      </section>

      <div {...handleProps} />

      {/* Detail */}
      <section aria-label="Patch details" className={cn("@container min-w-0 flex-1 flex-col bg-paper lg:flex", mobileDetail ? "flex" : "hidden")}>
        {selected ? (
          <PatchDetail
            key={selected.patch.id}
            patch={selected.patch}
            info={selected.info}
            position={`${selectedIndex + 1} of ${visible.length.toLocaleString()}`}
            onBack={() => setMobileDetail(false)}
            onPrev={selectedIndex > 0 ? () => move(-1) : undefined}
            onNext={selectedIndex < visible.length - 1 ? () => move(1) : undefined}
            {...handlers}
          />
        ) : (
          <EmptyState title="Nothing selected" body="Pick a patch from the list to review it." />
        )}
      </section>
    </div>
  );
}

/** Draggable divider between list and detail. Width persists per browser. */
function useResizableSplit() {
  const containerRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLElement>(null);
  const live = useRef(DEFAULT_LIST_WIDTH);
  const [width, setWidth] = useState(DEFAULT_LIST_WIDTH);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const saved = Number(window.localStorage.getItem(LIST_WIDTH_KEY));
    if (saved >= 20 && saved <= 75) {
      live.current = saved;
      setWidth(saved);
    }
  }, []);

  const clamp = (value: number) => {
    const total = containerRef.current?.clientWidth ?? 1200;
    const min = (340 / total) * 100;
    const max = 100 - (380 / total) * 100;
    return Math.min(Math.max(value, min), Math.max(min, max));
  };
  const commit = (value: number) => {
    const next = clamp(value);
    live.current = next;
    if (listRef.current) listRef.current.style.width = "";
    setWidth(next);
    try {
      window.localStorage.setItem(LIST_WIDTH_KEY, next.toFixed(2));
    } catch {}
  };

  const handleProps = {
    role: "separator",
    "aria-orientation": "vertical" as const,
    "aria-label": "Resize patch list",
    "aria-valuenow": Math.round(width),
    "aria-valuemin": 20,
    "aria-valuemax": 75,
    tabIndex: 0,
    title: "Drag to resize, double-click to reset",
    "data-dragging": dragging || undefined,
    className:
      "group relative z-10 hidden w-px shrink-0 cursor-col-resize touch-none bg-zinc-200/80 outline-none lg:block before:absolute before:inset-y-0 before:-left-1 before:-right-1 before:content-[''] after:absolute after:inset-y-0 after:left-1/2 after:w-[3px] after:-translate-x-1/2 after:rounded-full after:bg-zinc-900/0 after:transition-colors after:duration-150 hover:after:bg-zinc-900/15 focus-visible:after:bg-zinc-900/30 data-[dragging]:after:bg-zinc-900/30",
    onPointerDown: (event: React.PointerEvent<HTMLDivElement>) => {
      if (event.button !== 0) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      setDragging(true);
      document.body.style.userSelect = "none";
      document.body.style.cursor = "col-resize";
    },
    onPointerMove: (event: React.PointerEvent<HTMLDivElement>) => {
      if (!dragging || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      // Write straight to the element while dragging; React state updates once on release.
      live.current = clamp(((event.clientX - rect.left) / rect.width) * 100);
      if (listRef.current) listRef.current.style.width = `${live.current}%`;
    },
    onPointerUp: (event: React.PointerEvent<HTMLDivElement>) => {
      if (!dragging) return;
      event.currentTarget.releasePointerCapture(event.pointerId);
      setDragging(false);
      document.body.style.userSelect = "";
      document.body.style.cursor = "";
      commit(live.current);
    },
    onDoubleClick: () => commit(DEFAULT_LIST_WIDTH),
    onKeyDown: (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.key === "ArrowLeft") commit(width - 2);
      else if (event.key === "ArrowRight") commit(width + 2);
      else return;
      event.preventDefault();
    },
  };

  return { containerRef, listRef, width, handleProps };
}

function PatchRow({
  patch,
  title,
  subject,
  active,
  checked,
  busy,
  onSelect,
  onToggle,
}: {
  patch: AdminPatchRow;
  title: string;
  subject: string;
  active: boolean;
  checked: boolean;
  busy: boolean;
  onSelect: () => void;
  onToggle: () => void;
}) {
  const votes = patch.positive + patch.negative;
  const rowRef = useRef<HTMLLIElement>(null);
  useEffect(() => {
    if (active) rowRef.current?.scrollIntoView({ block: "nearest" });
  }, [active]);
  return (
    <li
      ref={rowRef}
      className={cn(
        "group relative flex items-start gap-3 rounded-xl px-2.5 py-2.5 transition-colors duration-100",
        active ? "bg-zinc-100" : "hover:bg-zinc-50",
        busy && "opacity-60",
      )}
    >
      <span className={cn("pt-px transition-opacity duration-100", checked || active ? "opacity-100" : "opacity-40 group-hover:opacity-100")}>
        <Checkbox label={`Select patch on ${title}`} checked={checked} onChange={onToggle} />
      </span>
      <button
        type="button"
        onClick={onSelect}
        aria-current={active ? "true" : undefined}
        className="flex min-w-0 flex-1 flex-col gap-1 text-left outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-2 focus-visible:after:ring-zinc-900/15"
      >
        <span className="flex w-full items-center gap-2">
          <span className={cn("size-1.5 shrink-0 rounded-full", STATUS_META[patch.status].dot)} aria-hidden="true" />
          <span className="sr-only">{STATUS_META[patch.status].label}:</span>
          <span className="truncate text-[0.8125rem] font-medium text-zinc-900">{title}</span>
          <time
            suppressHydrationWarning
            dateTime={patch.created_at}
            title={formatDate(patch.created_at)}
            className="ml-auto shrink-0 text-[0.75rem] tabular-nums text-zinc-400"
          >
            {timeAgo(patch.created_at)}
          </time>
        </span>
        <span className="truncate pl-3.5 text-[0.8125rem] leading-[1.4] text-zinc-500">
          {patch.kind === "illustration" ? "Illustration replaced" : patch.replacement}
        </span>
        <span className="flex items-center gap-1.5 pl-3.5 text-[0.75rem] text-zinc-400">
          <span className="truncate">{subject}</span>
          <span aria-hidden="true">·</span>
          <span className="truncate">{patch.author_name}</span>
          {votes > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="shrink-0 tabular-nums">{Math.round((patch.positive / votes) * 100)}% helpful</span>
            </>
          )}
          {patch.status === "trial" && (
            <>
              <span aria-hidden="true">·</span>
              <span className="shrink-0 tabular-nums">{patch.audience}% audience</span>
            </>
          )}
        </span>
      </button>
    </li>
  );
}

function Pagination({
  page,
  pageCount,
  pageSize,
  total,
  onPage,
  onPageSize,
}: {
  page: number;
  pageCount: number;
  pageSize: number;
  total: number;
  onPage: (page: number) => void;
  onPageSize: (size: number) => void;
}) {
  // Compact page list: first, last, current ±1, with gaps.
  const pages: Array<number | "gap"> = [];
  for (let i = 0; i < pageCount; i++) {
    if (i === 0 || i === pageCount - 1 || Math.abs(i - page) <= 1) pages.push(i);
    else if (pages[pages.length - 1] !== "gap") pages.push("gap");
  }
  return (
    <nav aria-label="Pagination" className="flex h-12 shrink-0 items-center gap-2 border-t border-zinc-200/80 px-3">
      <Select value={String(pageSize)} onValueChange={(value) => onPageSize(Number(value))}>
        <SelectTrigger size="sm" aria-label="Rows per page" className="text-zinc-600">
          <SelectValue />
        </SelectTrigger>
        <SelectContent side="top">
          {PAGE_SIZES.map((size) => (
            <SelectItem key={size} value={String(size)}>{size} per page</SelectItem>
          ))}
        </SelectContent>
      </Select>
      <span className="hidden text-[0.75rem] tabular-nums text-zinc-400 sm:inline">{total.toLocaleString()} total</span>
      <div className="ml-auto flex items-center gap-0.5">
        <button type="button" className={cn(buttonClass.icon, "size-7")} disabled={page === 0} onClick={() => onPage(page - 1)} aria-label="Previous page">
          <ChevronLeft size={15} strokeWidth={1.75} />
        </button>
        {pages.map((item, index) =>
          item === "gap" ? (
            <span key={`gap-${index}`} className="w-5 text-center text-[0.75rem] text-zinc-400" aria-hidden="true">…</span>
          ) : (
            <button
              key={item}
              type="button"
              onClick={() => onPage(item)}
              aria-current={item === page ? "page" : undefined}
              aria-label={`Page ${item + 1}`}
              className={cn(
                "inline-flex h-7 min-w-7 items-center justify-center rounded-full px-1.5 text-[0.75rem] tabular-nums transition-[background-color,color,transform] duration-150 ease-out active:scale-[0.97]",
                item === page ? "bg-zinc-900 font-medium text-white" : "text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900",
              )}
            >
              {item + 1}
            </button>
          ),
        )}
        <button type="button" className={cn(buttonClass.icon, "size-7")} disabled={page >= pageCount - 1} onClick={() => onPage(page + 1)} aria-label="Next page">
          <ChevronRight size={15} strokeWidth={1.75} />
        </button>
      </div>
    </nav>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
  allLabel,
  allValue = "all",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<[string, string]>;
  allLabel: string;
  allValue?: string;
}) {
  const active = value !== allValue;
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger
        size="sm"
        aria-label={label}
        className={cn("max-w-48", active && "border-zinc-900/15 bg-zinc-100 text-zinc-900")}
      >
        {active ? (
          <span className="flex min-w-0 items-center gap-1">
            <span className="text-zinc-500">{label}:</span>
            <span className="truncate"><SelectValue /></span>
          </span>
        ) : (
          <SelectValue />
        )}
      </SelectTrigger>
      <SelectContent className="max-w-80">
        <SelectItem value={allValue}>{active ? `Any ${label.toLowerCase()}` : allLabel}</SelectItem>
        {options.length > 0 && <SelectSeparator />}
        {options.map(([optionValue, optionLabel]) => (
          <SelectItem key={optionValue} value={optionValue}>{optionLabel}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function Checkbox({ label, checked, indeterminate, onChange }: { label: string; checked: boolean; indeterminate?: boolean; onChange: () => void }) {
  return (
    <input
      type="checkbox"
      aria-label={label}
      checked={checked}
      ref={(el) => { if (el) el.indeterminate = Boolean(indeterminate); }}
      onChange={onChange}
      className="relative z-[1] size-3.5 cursor-pointer rounded-[4px] accent-zinc-900"
    />
  );
}

function BulkButton({ count, disabled, onClick, danger, children }: { count: number; disabled: boolean; onClick: () => void; danger?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      disabled={disabled || count === 0}
      onClick={onClick}
      className={cn(buttonClass.secondary, "h-7 shrink-0 px-2.5 text-[0.75rem]", danger && "text-rose-700 hover:border-rose-200 hover:bg-rose-50")}
    >
      {children}
      {count > 0 && <span className="tabular-nums text-zinc-400">{count}</span>}
    </button>
  );
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-2 px-6 py-16 text-center">
      <span className="mb-1 flex size-9 items-center justify-center rounded-full bg-zinc-100 text-zinc-400">
        <Inbox size={16} strokeWidth={1.75} aria-hidden="true" />
      </span>
      <p className="text-[0.8125rem] font-medium text-zinc-900">{title}</p>
      <p className="max-w-[32ch] text-balance text-[0.8125rem] leading-[1.5] text-zinc-500">{body}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
