import { useMemo } from "react";
import { diffText, type DiffRow, type Part, type Side } from "./text-diff";

export type DiffMode = "split" | "unified";

function Parts({ parts, tone }: { parts: Part[]; tone: "add" | "del" | null }) {
  return (
    <>
      {parts.map((part, index) =>
        part.changed && tone ? (
          <mark
            key={index}
            className={
              tone === "add"
                ? "rounded-[2px] bg-emerald-200/80 text-inherit"
                : "rounded-[2px] bg-rose-200/80 text-inherit line-through decoration-rose-400/60"
            }
          >
            {part.text}
          </mark>
        ) : (
          <span key={index}>{part.text}</span>
        ),
      )}
      {parts.every((part) => !part.text) && <span>&nbsp;</span>}
    </>
  );
}

const rowTone = {
  add: "bg-emerald-50",
  del: "bg-rose-50",
  empty: "bg-zinc-50/70",
  equal: "",
};

function Cell({ side, tone }: { side: Side; tone: "add" | "del" | null }) {
  const bg = !side ? rowTone.empty : tone ? rowTone[tone] : rowTone.equal;
  return (
    <>
      <td
        className={`w-10 select-none border-r border-zinc-100 px-2 text-right align-top text-[11px] tabular-nums text-zinc-400 ${bg}`}
      >
        {side?.no}
      </td>
      <td className={`w-4 select-none align-top text-center text-zinc-400 ${bg}`}>
        {side && tone === "add" ? "+" : side && tone === "del" ? "−" : ""}
      </td>
      <td
        className={`whitespace-pre-wrap break-words px-2 align-top text-zinc-800 [overflow-wrap:anywhere] ${bg}`}
      >
        {side && <Parts parts={side.parts} tone={tone} />}
      </td>
    </>
  );
}

function SplitRows({ rows }: { rows: DiffRow[] }) {
  return (
    <table className="w-full table-fixed border-collapse">
      <colgroup>
        <col className="w-10" />
        <col className="w-4" />
        <col />
        <col className="w-10" />
        <col className="w-4" />
        <col />
      </colgroup>
      <tbody>
        {rows.map((row, index) => (
          <tr key={index} className="leading-6">
            <Cell side={row.left} tone={row.type === "change" ? "del" : null} />
            <Cell side={row.right} tone={row.type === "change" ? "add" : null} />
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function UnifiedRows({ rows }: { rows: DiffRow[] }) {
  // Show all removed lines of a hunk before its added lines, like GitHub.
  const lines: Array<{ side: Side; tone: "add" | "del" | null; old?: number }> = [];
  for (let i = 0; i < rows.length; i++) {
    if (rows[i].type === "equal") {
      lines.push({ side: rows[i].right, tone: null, old: rows[i].left?.no });
      continue;
    }
    const hunk: DiffRow[] = [];
    while (i < rows.length && rows[i].type === "change") hunk.push(rows[i++]);
    i--;
    hunk.forEach((row) => row.left && lines.push({ side: row.left, tone: "del", old: row.left.no }));
    hunk.forEach((row) => row.right && lines.push({ side: row.right, tone: "add" }));
  }
  return (
    <table className="w-full table-fixed border-collapse">
      <colgroup>
        <col className="w-10" />
        <col className="w-10" />
        <col className="w-4" />
        <col />
      </colgroup>
      <tbody>
        {lines.map((line, index) => {
          const bg = line.tone ? rowTone[line.tone] : "";
          return (
            <tr key={index} className="leading-6">
              <td className={`select-none px-2 text-right align-top text-[11px] tabular-nums text-zinc-400 ${bg}`}>
                {line.tone === "add" ? "" : line.old}
              </td>
              <td className={`select-none border-r border-zinc-100 px-2 text-right align-top text-[11px] tabular-nums text-zinc-400 ${bg}`}>
                {line.tone === "del" ? "" : line.side?.no}
              </td>
              <td className={`select-none text-center align-top text-zinc-400 ${bg}`}>
                {line.tone === "add" ? "+" : line.tone === "del" ? "−" : ""}
              </td>
              <td className={`whitespace-pre-wrap break-words px-2 align-top text-zinc-800 [overflow-wrap:anywhere] ${bg}`}>
                {line.side && <Parts parts={line.side.parts} tone={line.tone} />}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export function DiffView({
  before,
  after,
  mode,
  fileLabel,
}: {
  before: string;
  after: string;
  mode: DiffMode;
  fileLabel: string;
}) {
  const diff = useMemo(() => diffText(before, after), [before, after]);
  const unchanged = before === after;
  return (
    <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white">
      <div className="flex items-center gap-3 border-b border-zinc-200 bg-zinc-50 px-3 py-2 text-xs">
        <span className="font-mono text-zinc-600 truncate">{fileLabel}</span>
        <span className="ml-auto flex items-center gap-2 tabular-nums">
          <span className="text-emerald-700">+{diff.additions}</span>
          <span className="text-rose-700">−{diff.deletions}</span>
          <DiffBar additions={diff.additions} deletions={diff.deletions} />
        </span>
      </div>
      {unchanged ? (
        <p className="px-4 py-6 text-center text-sm text-zinc-500">No changes.</p>
      ) : (
        <div className="max-h-full overflow-auto font-mono text-[12.5px]">
          {mode === "split" ? <SplitRows rows={diff.rows} /> : <UnifiedRows rows={diff.rows} />}
        </div>
      )}
    </div>
  );
}

function DiffBar({ additions, deletions }: { additions: number; deletions: number }) {
  const total = additions + deletions || 1;
  const green = Math.round((additions / total) * 5);
  return (
    <span className="flex gap-px" aria-hidden="true">
      {Array.from({ length: 5 }, (_, i) => (
        <span
          key={i}
          className={`h-2 w-2 rounded-[1px] ${i < green ? "bg-emerald-500" : "bg-rose-500"}`}
        />
      ))}
    </span>
  );
}

export function ImageDiff({ before, after }: { before: string; after: string }) {
  const isUrl = (value: string) => /^https:\/\//i.test(value.trim());
  return (
    <div className="grid grid-cols-2 gap-3">
      {[
        { label: "Before", value: before, tone: "border-rose-200 bg-rose-50/50" },
        { label: "After", value: after, tone: "border-emerald-200 bg-emerald-50/50" },
      ].map((side) => (
        <figure key={side.label} className={`overflow-hidden rounded-lg border ${side.tone}`}>
          <figcaption className="border-b border-inherit px-3 py-1.5 text-xs font-medium text-zinc-600">
            {side.label}
          </figcaption>
          <div className="flex min-h-40 items-center justify-center p-3">
            {isUrl(side.value) ? (
              <img src={side.value} alt={`${side.label} illustration`} className="max-h-64 max-w-full rounded" />
            ) : (
              <p className="line-clamp-6 text-xs text-zinc-500">{side.value || "Empty"}</p>
            )}
          </div>
        </figure>
      ))}
    </div>
  );
}
