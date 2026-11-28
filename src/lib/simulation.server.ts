// Simulated traffic for demos and the Toggle Wars Track 01 experiment.
// Data comes from scripts/simulate-traffic.mjs (seeded). Only active when KNOVA_SIMULATION=1
// outside production, so a deployed site can never serve simulated readers or skip sign-in.
import data from "../data/simulated-traffic.json";
import { lessons } from "../data/lessons";
import { ALL_UP_CHAPTERS } from "../tensorium/lib/content-service";
import { parseLatexNodes } from "../tensorium/lib/document-compiler";
import {
  blockKey,
  contentHash,
  rolloutPercent,
  type RolloutPolicy,
  type ServedEdit,
} from "./content-rollout";
import type { AdminPatchRow, AdminAccountRow } from "./content-edits.functions";

export const isSimulation = () =>
  process.env.KNOVA_SIMULATION === "1" && process.env.NODE_ENV !== "production";

export const SIMULATED_ADMIN_EMAIL = data.admins[0].email;
export const SIMULATED_USER_ID = "00000000-0000-4000-8000-00000000a11c";

type Status = AdminPatchRow["status"];

// In-memory edits made while the dev server runs (decisions, pinned audiences, stars).
const state = {
  status: new Map<string, Status>(),
  replacement: new Map<string, string>(),
  override: new Map<string, number | null>(),
  reviewedAt: new Map<string, string>(),
  starred: new Set<string>(),
  autonomous: false,
};

type Block = { key: string; original: string };
type Chapter = { slug: string; title: string; version: string; blocks: Block[] };

let chapterCache: Chapter[] | null = null;
function chapters(): Chapter[] {
  if (chapterCache) return chapterCache;
  chapterCache = ALL_UP_CHAPTERS.flatMap((chapter) => {
    const starter = lessons.find((lesson) => lesson.slug === chapter.slug);
    if (!starter) return [];
    const blocks: Block[] = [];
    parseLatexNodes(chapter.source, chapter.title).forEach((node, index) => {
      if (node.type === "paragraph" && node.text.length > 120)
        blocks.push({ key: blockKey(index, node.text), original: node.text });
    });
    if (!blocks.length) return [];
    return [
      {
        slug: chapter.slug,
        title: chapter.title,
        version: `${starter.revisionId}:${contentHash(chapter.source)}`,
        blocks,
      },
    ];
  });
  return chapterCache;
}

// ── plausible reader rewrites ────────────────────────────────────────────
const PLAIN: Array<[RegExp, string]> = [
  [/\butili[sz]es\b/g, "uses"],
  [/\butili[sz]e\b/g, "use"],
  [/\bin order to\b/g, "to"],
  [/\bapproximately\b/g, "about"],
  [/\bsubsequently\b/gi, "then"],
  [/\bconsequently\b/gi, "so"],
  [/\bfacilitates\b/g, "helps"],
  [/\bcomprises\b/g, "is made of"],
  [/\bprincipal\b/g, "main"],
  [/\bcommences\b/g, "starts"],
  [/\bterminates\b/g, "ends"],
  [/\bdesignated\b/g, "called"],
  [/\bprior to\b/g, "before"],
  [/\bin conjunction with\b/g, "together with"],
  [/\bis capable of\b/g, "can"],
  [/\bnumerous\b/g, "many"],
  [/\bhence\b/g, "so"],
];
const ACRONYMS: Record<string, string> = {
  ALU: "arithmetic logic unit",
  ALE: "Address Latch Enable",
  DMA: "direct memory access",
  PPI: "programmable peripheral interface",
  ISR: "interrupt service routine",
  IVT: "interrupt vector table",
  BIU: "bus interface unit",
  USART: "universal synchronous/asynchronous receiver-transmitter",
  PIC: "programmable interrupt controller",
  RISC: "reduced instruction set computer",
  CISC: "complex instruction set computer",
  SFR: "special function register",
  TTL: "transistor-transistor logic",
};

/** Apply plain-language edits outside $…$ math so LaTeX stays intact. */
function rewrite(text: string): string | null {
  const parts = text.split(/(\$[^$]*\$)/g);
  let expanded = false;
  const out = parts
    .map((part, i) => {
      if (i % 2) return part;
      let next = part;
      for (const [pattern, plain] of PLAIN) next = next.replace(pattern, plain);
      if (!expanded) {
        for (const [short, long] of Object.entries(ACRONYMS)) {
          const re = new RegExp(`\\b${short}\\b(?!\\s*\\()`);
          if (re.test(next) && !text.toLowerCase().includes(long.toLowerCase())) {
            next = next.replace(re, `${short} (${long})`);
            expanded = true;
            break;
          }
        }
      }
      return next;
    })
    .join("");
  if (out !== text) return out;
  return null;
}

/** Plain-language rewrite, or a lead-with-the-point fallback when no wording can be simplified. */
function fallbackRewrite(text: string, seed: number) {
  // Keep the order; open with a plain signpost the way many reader edits do.
  const lead = ["In short, ", "Put simply, ", "The key idea: "][seed % 3];
  return `${lead}${text.charAt(0).toLowerCase()}${text.slice(1)}`;
}

type Skeleton = {
  id: string;
  slug: string;
  block: Block;
  version: string;
  replacement: string;
  author: number;
  status: Status;
  createdAt: string;
  reviewedAt: string | null;
  positive: number;
  negative: number;
  audienceOverride: number | null;
};

let skeletonCache: Skeleton[] | null = null;
function skeletons(): Skeleton[] {
  if (skeletonCache) return skeletonCache;
  const list = chapters();
  const live = new Set<string>();
  const result: Skeleton[] = [];
  const f = data.featured;
  const featuredChapter = list.find((c) => c.slug === f.chapterSlug);
  const featuredBlock = featuredChapter?.blocks.find((b) => b.original.startsWith(f.blockStartsWith));
  if (featuredChapter && featuredBlock) {
    live.add(`${featuredChapter.slug}:${featuredBlock.key}`);
    result.push({
      id: f.id,
      slug: featuredChapter.slug,
      block: featuredBlock,
      version: featuredChapter.version,
      replacement: f.replacement,
      author: f.author,
      status: f.status as Status,
      createdAt: f.createdAt,
      reviewedAt: f.reviewedAt,
      positive: f.positive,
      negative: f.negative,
      audienceOverride: f.audienceOverride,
    });
  }
  for (const p of data.patches) {
    const chapter = list[p.chapterIndex % list.length];
    // Prefer a paragraph whose wording can genuinely be simplified.
    let block = chapter.blocks[p.blockPick % chapter.blocks.length];
    let replacement: string | null = null;
    for (let k = 0; k < chapter.blocks.length && !replacement; k++) {
      const candidate = chapter.blocks[(p.blockPick + k) % chapter.blocks.length];
      const next = rewrite(candidate.original);
      if (next) {
        block = candidate;
        replacement = next;
      }
    }
    replacement ??= fallbackRewrite(block.original, p.rewriteSeed);
    let status = p.status as Status;
    const slot = `${chapter.slug}:${block.key}`;
    // One live edit per block, like the database's unique index.
    if (status === "trial" || status === "published") {
      if (live.has(slot)) status = "submitted";
      else live.add(slot);
    }
    result.push({
      id: p.id,
      slug: chapter.slug,
      block,
      version: chapter.version,
      replacement,
      author: p.author,
      status,
      createdAt: p.createdAt,
      reviewedAt: status === "submitted" ? null : p.reviewedAt,
      positive: status === "submitted" ? 0 : p.positive,
      negative: status === "submitted" ? 0 : p.negative,
      audienceOverride: p.audienceOverride,
    });
  }
  skeletonCache = result;
  return result;
}

function current(s: Skeleton) {
  return {
    status: state.status.get(s.id) ?? s.status,
    replacement: state.replacement.get(s.id) ?? s.replacement,
    audienceOverride: state.override.has(s.id) ? state.override.get(s.id)! : s.audienceOverride,
    reviewedAt: state.reviewedAt.get(s.id) ?? s.reviewedAt,
  };
}

export function simulatedPatches(policy: RolloutPolicy): AdminPatchRow[] {
  return skeletons()
    .map((s) => {
      const c = current(s);
      const author = data.authors[s.author];
      const audience =
        c.status === "published"
          ? policy.maxPercent
          : c.status === "trial"
            ? (c.audienceOverride ?? rolloutPercent(s.positive, s.negative, policy))
            : 0;
      return {
        id: s.id,
        lesson_slug: s.slug,
        base_version: s.version,
        block_key: s.block.key,
        kind: "paragraph" as const,
        original: s.block.original,
        replacement: c.replacement,
        status: c.status,
        author_id: author.id,
        author_name: author.name,
        created_at: s.createdAt,
        reviewed_at: c.reviewedAt,
        positive: s.positive,
        negative: s.negative,
        audience,
        audienceOverride: c.audienceOverride,
      };
    })
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export const simulatedAdmins = () => data.admins as AdminAccountRow[];
export const simulatedAutonomous = () => state.autonomous;
export function setSimulatedAutonomous(enabled: boolean) {
  state.autonomous = enabled;
}

export function decideSimulatedPatch(id: string, decision: Status, replacement: string) {
  const patch = skeletons().find((s) => s.id === id);
  if (!patch) return false;
  state.status.set(id, decision);
  if (decision === "trial" && replacement.trim()) state.replacement.set(id, replacement.trim());
  state.reviewedAt.set(id, new Date().toISOString());
  return true;
}

export function setSimulatedRollout(id: string, percent: number | null) {
  if (!skeletons().some((s) => s.id === id)) return false;
  state.override.set(id, percent);
  return true;
}

/** Edits a reader is served on a chapter. The simulated reader sits in the rewrite arm. */
export function simulatedReaderEdits(slug: string, version: string): ServedEdit[] {
  return skeletons()
    .filter((s) => s.slug === slug && s.version === version)
    .filter((s) => {
      const status = current(s).status;
      return status === "published" || (status === "trial" && s.id === data.featured.id);
    })
    .map((s) => ({
      id: s.id,
      blockKey: s.block.key,
      original: s.block.original,
      replacement: current(s).replacement,
      kind: "paragraph" as const,
    }));
}

export function simulatedLeaderboard() {
  return data.leaderboard;
}

export function simulatedStars(slug: string) {
  const index = ALL_UP_CHAPTERS.findIndex((c) => c.slug === slug);
  const base = (data.stars as Record<string, number>)[String(Math.max(0, index) % 20)] ?? 0;
  const starred = state.starred.has(slug);
  const mine = skeletons().filter((s) => s.slug === slug && ["trial", "published"].includes(current(s).status));
  const byAuthor = new Map<number, number>();
  for (const s of mine) byAuthor.set(s.author, (byAuthor.get(s.author) ?? 0) + 1);
  const total = base + (starred ? 1 : 0);
  return {
    enabled: true,
    totalStars: total,
    userStarred: starred,
    uniquePatchers: byAuthor.size,
    patchers: [...byAuthor].map(([author, patchCount]) => ({
      authorId: data.authors[author].id,
      displayName: data.authors[author].name,
      patchCount,
      starsEarned: total,
    })),
  };
}

export function toggleSimulatedStar(slug: string) {
  if (state.starred.has(slug)) state.starred.delete(slug);
  else state.starred.add(slug);
  return simulatedStars(slug);
}

export function simulatedExperiment() {
  const featured = skeletons().find((s) => s.id === data.featured.id);
  const status = featured ? current(featured).status : "trial";
  return {
    ...data.experiment,
    status: status === "published" ? ("concluded" as const) : ("running" as const),
    patchId: data.featured.id,
    patchStatus: status,
    simulated: true,
    window: data.window,
  };
}
