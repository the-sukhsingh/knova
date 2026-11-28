// Small, dependency-free diff used by the admin patch viewer.
// Line-level LCS with word-level highlights inside changed line pairs.

type Op<T> = { type: "equal" | "delete" | "insert"; items: T[] };

const MAX_CELLS = 2_500_000;

function lcs<T>(a: T[], b: T[]): Op<T>[] {
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  let endA = a.length;
  let endB = b.length;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA--;
    endB--;
  }

  const ops: Op<T>[] = [];
  const push = (type: Op<T>["type"], item: T) => {
    const last = ops[ops.length - 1];
    if (last && last.type === type) last.items.push(item);
    else ops.push({ type, items: [item] });
  };

  for (let i = 0; i < start; i++) push("equal", a[i]);

  const midA = a.slice(start, endA);
  const midB = b.slice(start, endB);
  const n = midA.length;
  const m = midB.length;

  if (n * m > MAX_CELLS) {
    midA.forEach((item) => push("delete", item));
    midB.forEach((item) => push("insert", item));
  } else if (n || m) {
    const width = m + 1;
    const table = new Uint32Array((n + 1) * width);
    for (let i = n - 1; i >= 0; i--)
      for (let j = m - 1; j >= 0; j--)
        table[i * width + j] =
          midA[i] === midB[j]
            ? table[(i + 1) * width + j + 1] + 1
            : Math.max(table[(i + 1) * width + j], table[i * width + j + 1]);
    let i = 0;
    let j = 0;
    while (i < n && j < m) {
      if (midA[i] === midB[j]) {
        push("equal", midA[i]);
        i++;
        j++;
      } else if (table[(i + 1) * width + j] >= table[i * width + j + 1]) {
        push("delete", midA[i++]);
      } else {
        push("insert", midB[j++]);
      }
    }
    while (i < n) push("delete", midA[i++]);
    while (j < m) push("insert", midB[j++]);
  }

  for (let i = endA; i < a.length; i++) push("equal", a[i]);
  return ops;
}

export type Part = { text: string; changed: boolean };
export type Side = { no: number; parts: Part[] } | null;
export type DiffRow = { type: "equal" | "change"; left: Side; right: Side };

const tokenize = (text: string) => text.match(/\s+|[\p{L}\p{N}_]+|[^\s\p{L}\p{N}_]/gu) ?? [];

function wordParts(a: string, b: string): [Part[], Part[]] {
  const left: Part[] = [];
  const right: Part[] = [];
  const add = (list: Part[], text: string, changed: boolean) => {
    const last = list[list.length - 1];
    if (last && last.changed === changed) last.text += text;
    else list.push({ text, changed });
  };
  for (const op of lcs(tokenize(a), tokenize(b))) {
    const text = op.items.join("");
    if (op.type === "equal") {
      add(left, text, false);
      add(right, text, false);
    } else if (op.type === "delete") add(left, text, true);
    else add(right, text, true);
  }
  return [left, right];
}

export type LineDiff = { rows: DiffRow[]; additions: number; deletions: number };

export function diffText(before: string, after: string): LineDiff {
  const ops = lcs(before.split("\n"), after.split("\n"));
  const rows: DiffRow[] = [];
  let leftNo = 1;
  let rightNo = 1;
  let additions = 0;
  let deletions = 0;

  for (let k = 0; k < ops.length; k++) {
    const op = ops[k];
    if (op.type === "equal") {
      for (const line of op.items)
        rows.push({
          type: "equal",
          left: { no: leftNo++, parts: [{ text: line, changed: false }] },
          right: { no: rightNo++, parts: [{ text: line, changed: false }] },
        });
      continue;
    }
    // Pair a deletion block with the insertion block that follows it.
    const deleted = op.type === "delete" ? op.items : [];
    const inserted =
      op.type === "insert"
        ? op.items
        : ops[k + 1]?.type === "insert"
          ? ops[++k].items
          : [];
    deletions += deleted.length;
    additions += inserted.length;
    const count = Math.max(deleted.length, inserted.length);
    for (let i = 0; i < count; i++) {
      const a = deleted[i];
      const b = inserted[i];
      const [lp, rp] =
        a !== undefined && b !== undefined
          ? wordParts(a, b)
          : [
              [{ text: a ?? "", changed: false }],
              [{ text: b ?? "", changed: false }],
            ];
      rows.push({
        type: "change",
        left: a !== undefined ? { no: leftNo++, parts: lp } : null,
        right: b !== undefined ? { no: rightNo++, parts: rp } : null,
      });
    }
  }
  return { rows, additions, deletions };
}
