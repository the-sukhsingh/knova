export type EditKind = "paragraph" | "illustration";
export type ContentBlock = { key: string; original: string; kind: EditKind };
export type ServedEdit = {
  id: string;
  blockKey: string;
  original: string;
  replacement: string;
  kind: EditKind;
};
export type RolloutPolicy = {
  maxPercent: number;
  minimumVotes: number;
  minimumHelpful: number;
};
export const DEFAULT_ROLLOUT_POLICY: RolloutPolicy = {
  maxPercent: 100,
  minimumVotes: 20,
  minimumHelpful: 0.8,
};

// Stable content identity, not a security hash. Authorization always happens on the server.
export function contentHash(value: string) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index++)
    hash = Math.imul(hash ^ value.charCodeAt(index), 16777619);
  return (hash >>> 0).toString(16).padStart(8, "0");
}
export function blockKey(index: number, original: string) {
  return `${index}-${contentHash(original)}`;
}
export function readerBucket(userId: string, editId: string) {
  return (parseInt(contentHash(`${editId}:${userId}`), 16) % 10000) / 100;
}
export function parseRolloutPolicy(value: unknown): RolloutPolicy {
  try {
    const raw = typeof value === "string" ? JSON.parse(value) : value;
    if (!raw || typeof raw !== "object") return DEFAULT_ROLLOUT_POLICY;
    const number = (key: string, fallback: number, min: number, max: number) =>
      typeof raw[key] === "number" && Number.isFinite(raw[key])
        ? Math.min(max, Math.max(min, raw[key]))
        : fallback;
    return {
      maxPercent: number("maxPercent", 100, 0, 100),
      minimumVotes: Math.ceil(number("minimumVotes", 20, 10, 10000)),
      minimumHelpful: number("minimumHelpful", 0.8, 0.7, 0.99),
    };
  } catch {
    return DEFAULT_ROLLOUT_POLICY;
  }
}
export function rolloutPercent(
  positive: number,
  negative: number,
  policy: RolloutPolicy,
) {
  const total = positive + negative;
  if (total >= 10 && positive / total < 0.5) return 0;
  let percent = 10;
  // Each audience increase requires more independent votes. Negative feedback can reduce it.
  if (total >= policy.minimumVotes && positive / total >= policy.minimumHelpful)
    percent = 25;
  if (
    total >= policy.minimumVotes * 3 &&
    positive / total >= policy.minimumHelpful
  )
    percent = 50;
  if (
    total >= policy.minimumVotes * 6 &&
    positive / total >= policy.minimumHelpful
  )
    percent = 100;
  return Math.min(percent, policy.maxPercent);
}
export function replaceQuote(
  original: string,
  quote: string,
  replacement: string,
) {
  if (!quote || !replacement.trim() || replacement.trim() === quote.trim())
    throw new Error("Write a changed replacement.");
  const start = original.indexOf(quote);
  if (start < 0 || original.indexOf(quote, start + 1) >= 0)
    throw new Error("Select a unique passage or edit the whole paragraph.");
  return (
    original.slice(0, start) +
    replacement.trim() +
    original.slice(start + quote.length)
  );
}
export function safeIllustrationUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password
      ? url.href
      : null;
  } catch {
    return null;
  }
}
