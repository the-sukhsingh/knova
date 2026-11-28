import type { ReactNode } from "react";
import type { AdminPatchRow } from "#/lib/content-edits.functions";
import { getAllChaptersFlattened } from "#/tensorium/reference/data/mock";

export type PatchStatus = AdminPatchRow["status"];

export const STATUS_META: Record<
  PatchStatus,
  { label: string; dot: string; pill: string }
> = {
  submitted: {
    label: "Needs review",
    dot: "bg-amber-500",
    pill: "bg-amber-50 text-amber-800 ring-amber-200",
  },
  trial: {
    label: "In trial",
    dot: "bg-sky-500",
    pill: "bg-sky-50 text-sky-800 ring-sky-200",
  },
  published: {
    label: "Published",
    dot: "bg-emerald-500",
    pill: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  },
  paused: {
    label: "Paused",
    dot: "bg-zinc-400",
    pill: "bg-zinc-100 text-zinc-700 ring-zinc-200",
  },
  rejected: {
    label: "Rejected",
    dot: "bg-rose-500",
    pill: "bg-rose-50 text-rose-700 ring-rose-200",
  },
};

export function StatusPill({ status }: { status: PatchStatus }) {
  const meta = STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${meta.pill}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} aria-hidden="true" />
      {meta.label}
    </span>
  );
}

export type ChapterInfo = { title: string; subject: string; section: string };

let chapterIndex: Map<string, ChapterInfo> | null = null;

export function chapterInfo(slug: string): ChapterInfo {
  if (!chapterIndex) {
    chapterIndex = new Map(
      getAllChaptersFlattened().map(({ subject, section, chapter }) => [
        chapter.slug,
        { title: chapter.title, subject: subject.title, section: section.title },
      ]),
    );
  }
  return (
    chapterIndex.get(slug) ?? {
      title: slug.replace(/-/g, " ").replace(/^\w/, (c) => c.toUpperCase()),
      subject: "Other",
      section: "",
    }
  );
}

const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
const absolute = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeStyle: "short",
});

export function timeAgo(iso: string) {
  const seconds = (new Date(iso).getTime() - Date.now()) / 1000;
  const steps: Array<[number, Intl.RelativeTimeFormatUnit]> = [
    [60, "second"],
    [60, "minute"],
    [24, "hour"],
    [7, "day"],
    [4.35, "week"],
    [12, "month"],
    [Infinity, "year"],
  ];
  let value = seconds;
  for (const [size, unit] of steps) {
    if (Math.abs(value) < size) return relative.format(Math.round(value), unit);
    value /= size;
  }
  return "";
}

export const formatDate = (iso: string | null) =>
  iso ? absolute.format(new Date(iso)) : "—";

export function PageHeader({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <header className="flex h-12 shrink-0 items-center gap-3 border-b border-zinc-200 px-5">
      <h1 className="text-[13px] font-semibold text-zinc-900">{title}</h1>
      {description && (
        <p className="hidden truncate text-[12.5px] text-zinc-500 md:block">{description}</p>
      )}
      <div className="ml-auto flex items-center gap-2">{children}</div>
    </header>
  );
}

export const buttonClass = {
  primary:
    "inline-flex h-7 items-center gap-1.5 rounded-md bg-zinc-900 px-2.5 text-[12.5px] font-medium text-white transition hover:bg-zinc-800 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50",
  secondary:
    "inline-flex h-7 items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-2.5 text-[12.5px] font-medium text-zinc-700 shadow-[0_1px_0_rgba(0,0,0,0.03)] transition hover:bg-zinc-50 hover:text-zinc-900 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50",
  danger:
    "inline-flex h-7 items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-2.5 text-[12.5px] font-medium text-rose-700 transition hover:border-rose-200 hover:bg-rose-50 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50",
  ghost:
    "inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-[12.5px] text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-900 disabled:opacity-50",
};
