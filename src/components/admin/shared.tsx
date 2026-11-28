import type { ReactNode } from "react";
import type { AdminPatchRow } from "#/lib/content-edits.functions";
import { getAllChaptersFlattened } from "#/tensorium/reference/data/mock";
import { cn } from "#/lib/utils";

export type PatchStatus = AdminPatchRow["status"];

export const STATUS_META: Record<PatchStatus, { label: string; dot: string; pill: string }> = {
  submitted: { label: "Needs review", dot: "bg-amber-500", pill: "bg-amber-50 text-amber-800" },
  trial: { label: "In trial", dot: "bg-sky-500", pill: "bg-sky-50 text-sky-800" },
  published: { label: "Published", dot: "bg-emerald-500", pill: "bg-emerald-50 text-emerald-800" },
  paused: { label: "Paused", dot: "bg-zinc-400", pill: "bg-zinc-100 text-zinc-700" },
  rejected: { label: "Rejected", dot: "bg-rose-500", pill: "bg-rose-50 text-rose-700" },
};

export type Decision = "trial" | "published" | "paused" | "rejected";

export type PatchHandlers = {
  busyIds: Set<string>;
  onDecision: (patch: AdminPatchRow, decision: Decision, replacement: string) => Promise<void>;
  onBulkDecision: (patches: AdminPatchRow[], decision: Decision) => Promise<void>;
  onRollout: (patch: AdminPatchRow, percent: number | null) => Promise<boolean>;
};
export const allowedDecisions = (status: PatchStatus): Decision[] =>
  ({
    submitted: ["trial", "published", "rejected"],
    trial: ["published", "paused"],
    published: ["paused"],
    paused: ["trial", "published"],
    rejected: [],
  })[status] as Decision[];
export const STATUS_ORDER: PatchStatus[] = ["submitted", "trial", "published", "paused", "rejected"];

export function StatusPill({ status, className }: { status: PatchStatus; className?: string }) {
  const meta = STATUS_META[status];
  return (
    <span
      className={cn(
        "inline-flex h-5 items-center gap-1.5 whitespace-nowrap rounded-full px-2 text-[0.6875rem] font-medium",
        meta.pill,
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", meta.dot)} aria-hidden="true" />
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

const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto", style: "short" });
const absolute = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" });

export function timeAgo(iso: string) {
  let value = (new Date(iso).getTime() - Date.now()) / 1000;
  const steps: Array<[number, Intl.RelativeTimeFormatUnit]> = [
    [60, "second"],
    [60, "minute"],
    [24, "hour"],
    [7, "day"],
    [4.35, "week"],
    [12, "month"],
    [Infinity, "year"],
  ];
  for (const [size, unit] of steps) {
    if (Math.abs(value) < size) return relative.format(Math.round(value), unit);
    value /= size;
  }
  return "";
}

export const formatDate = (iso: string | null) => (iso ? absolute.format(new Date(iso)) : "—");

/** Top bar shared by every admin view. 48px tall, hairline bottom border. */
export function PageHeader({ title, description, children }: { title: string; description?: string; children?: ReactNode }) {
  return (
    <header className="flex h-12 shrink-0 items-center gap-3 border-b border-zinc-200/80 px-5">
      <h1 className="text-[0.8125rem] font-semibold text-zinc-900">{title}</h1>
      {description && <p className="hidden truncate text-[0.8125rem] text-zinc-500 md:block">{description}</p>}
      <div className="ml-auto flex items-center gap-2">{children}</div>
    </header>
  );
}

const press =
  "transition-[background-color,border-color,color,box-shadow,transform] duration-150 ease-out active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 [&_svg]:shrink-0";

export const buttonClass = {
  primary: cn(
    "inline-flex h-8 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-zinc-900 pl-3 pr-3.5 text-[0.8125rem] font-medium text-white shadow-[0_1px_2px_rgb(0_0_0/0.12),inset_0_1px_0_rgb(255_255_255/0.08)] hover:bg-zinc-800",
    press,
  ),
  secondary: cn(
    "inline-flex h-8 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-zinc-200 bg-white pl-3 pr-3.5 text-[0.8125rem] font-medium text-zinc-700 shadow-[0_1px_2px_rgb(0_0_0/0.04)] hover:border-zinc-300 hover:text-zinc-900",
    press,
  ),
  danger: cn(
    "inline-flex h-8 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-zinc-200 bg-white pl-3 pr-3.5 text-[0.8125rem] font-medium text-rose-700 shadow-[0_1px_2px_rgb(0_0_0/0.04)] hover:border-rose-200 hover:bg-rose-50",
    press,
  ),
  ghost: cn(
    "inline-flex h-8 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[0.8125rem] text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900",
    press,
  ),
  icon: cn(
    "inline-flex size-8 items-center justify-center rounded-full text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900",
    press,
  ),
};

export const inputClass =
  "h-8 rounded-full border border-zinc-200 bg-white px-3.5 text-base text-zinc-900 outline-none transition-[border-color,box-shadow] duration-150 ease-out placeholder:text-zinc-400 hover:border-zinc-300 focus:border-zinc-400 focus:ring-[3px] focus:ring-zinc-900/8 sm:text-[0.8125rem]";

/** Open settings-style section: heading + description, then content. No card. */
export function Section({ title, description, children, className }: { title: string; description?: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn("space-y-4", className)}>
      <div className="space-y-1">
        <h2 className="text-[0.9375rem] font-semibold leading-[1.3] text-zinc-900">{title}</h2>
        {description && <p className="max-w-[60ch] text-pretty text-[0.8125rem] leading-[1.5] text-zinc-500">{description}</p>}
      </div>
      {children}
    </section>
  );
}

/** One label/description/control row inside a Section. */
export function SettingRow({ label, description, children }: { label: ReactNode; description?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex items-start gap-8 border-t border-zinc-100 py-4 first:border-t-0 first:pt-0">
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="text-[0.8125rem] font-medium leading-[1.4] text-zinc-900">{label}</p>
        {description && <p className="max-w-[56ch] text-pretty text-[0.8125rem] leading-[1.5] text-zinc-500">{description}</p>}
      </div>
      {children && <div className="flex shrink-0 items-center gap-2 pt-0.5">{children}</div>}
    </div>
  );
}

export function Switch({ checked, disabled, onChange, label }: { checked: boolean; disabled?: boolean; onChange: () => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onChange}
      className={cn(
        "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-200 ease-out disabled:opacity-50",
        checked ? "bg-zinc-900" : "bg-zinc-200",
      )}
    >
      <span
        className={cn(
          "inline-block size-4 rounded-full bg-white shadow-[0_1px_2px_rgb(0_0_0/0.2)] transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]",
          checked ? "translate-x-[18px]" : "translate-x-0.5",
        )}
      />
    </button>
  );
}
