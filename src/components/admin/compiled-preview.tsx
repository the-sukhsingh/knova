import { memo } from "react";
import { renderInlineLatex } from "#/tensorium/lib/document-compiler";
import { cn } from "#/lib/utils";

/** Renders chapter source (prose with $…$ / \[…\] LaTeX) the way readers see it. */
const Compiled = memo(function Compiled({ text }: { text: string }) {
  const paragraphs = text.split(/\n{2,}/).filter((part) => part.trim());
  if (!paragraphs.length) return <p className="text-zinc-400">Empty</p>;
  return (
    <>
      {paragraphs.map((paragraph, index) => (
        <p key={index} className="text-pretty [overflow-wrap:anywhere]">
          {renderInlineLatex(paragraph)}
        </p>
      ))}
    </>
  );
});

export function CompiledPreview({ before, after }: { before: string; after: string }) {
  return (
    <div className="grid gap-3 @7xl:grid-cols-2">
      <Panel label="Original" tone="before" text={before} />
      <Panel label="Proposed" tone="after" text={after} />
    </div>
  );
}

function Panel({ label, tone, text }: { label: string; tone: "before" | "after"; text: string }) {
  return (
    <figure className="min-w-0 overflow-hidden rounded-2xl border border-zinc-200/80 bg-paper">
      <figcaption className="flex items-center gap-2 border-b border-zinc-100 px-4 py-2.5 text-[0.75rem] font-medium text-zinc-500">
        <span className={cn("size-1.5 rounded-full", tone === "before" ? "bg-rose-400" : "bg-emerald-500")} aria-hidden="true" />
        {label}
      </figcaption>
      <div className="space-y-3 px-4 py-3.5 text-[0.875rem] leading-[1.6] text-zinc-800 [&_.katex]:text-[1.05em]">
        <Compiled text={text} />
      </div>
    </figure>
  );
}
