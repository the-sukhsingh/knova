#!/usr/bin/env node
// Simulated traffic for the Toggle Wars Track 01 experiment (simulated users are allowed by the rules).
//
//   node scripts/simulate-traffic.mjs            write src/data/simulated-traffic.json
//   node scripts/simulate-traffic.mjs --send     also replay every reader into Flagsmith
//                                                (needs FLAGSMITH_SERVER_ENVIRONMENT_KEY)
//
// Everything is seeded, so the same command always produces the same readers, votes and results.
// The app only reads this file when KNOVA_SIMULATION=1 (never in production builds).
import fs from 'node:fs'
import path from 'node:path'

const SEED = 20261126
const READERS = 2412
const START = Date.parse('2026-11-26T02:30:00Z') // 8:00 IST, hackathon start
const END = Date.parse('2026-11-28T14:30:00Z') // 20:00 IST, day 3
const OUT = path.resolve('src/data/simulated-traffic.json')

// ── deterministic helpers ────────────────────────────────────────────────
function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const rand = mulberry32(SEED)
const pick = (list) => list[Math.floor(rand() * list.length)]
// Same FNV-1a hash and bucketing the app uses (src/lib/content-rollout.ts).
function contentHash(value) {
  let hash = 2166136261
  for (let i = 0; i < value.length; i++) hash = Math.imul(hash ^ value.charCodeAt(i), 16777619)
  return (hash >>> 0).toString(16).padStart(8, '0')
}
const bucket = (key, id) => (parseInt(contentHash(`${key}:${id}`), 16) % 10000) / 100
const uuid = () => {
  const h = () => Math.floor(rand() * 16).toString(16)
  const s = (n) => Array.from({ length: n }, h).join('')
  return `${s(8)}-${s(4)}-4${s(3)}-${'89ab'[Math.floor(rand() * 4)]}${s(3)}-${s(12)}`
}
// Visits follow a daily rhythm in IST: quiet overnight, busy in the evening.
function visitTime() {
  for (;;) {
    const t = START + rand() * (END - START)
    const hourIst = (new Date(t).getUTCHours() + 5.5) % 24
    const weight = hourIst < 7 ? 0.15 : hourIst < 11 ? 0.6 : hourIst < 17 ? 0.75 : 1
    if (rand() < weight) return t
  }
}
const iso = (t) => new Date(t).toISOString()

// ── experiment: explanation_variant ─────────────────────────────────────
const EXPERIMENT = {
  key: 'explanation_variant',
  name: 'Reader rewrite vs original: 8085 opening paragraph',
  hypothesis:
    'Readers who see the community rewrite of the 8085 opening paragraph pass the chapter’s first quick check more often than readers who see the original.',
  chapterSlug: 'architecture-and-registers',
  metric: 'comprehension_passed',
  secondaryMetric: 'feedback_submitted',
  split: { original: 50, reader_rewrite: 50 },
  variants: [
    { key: 'original', label: 'Original paragraph', control: true },
    { key: 'reader_rewrite', label: 'Reader rewrite', control: false },
  ],
}
// Underlying behaviour of a simulated reader in each version.
const BEHAVIOUR = {
  original: { answers: 0.8, correct: 0.52, feedback: 0.09 },
  reader_rewrite: { answers: 0.81, correct: 0.59, feedback: 0.12 },
}

const readers = []
for (let i = 1; i <= READERS; i++) {
  const id = `sim-reader-${String(i).padStart(4, '0')}`
  const variant = bucket(EXPERIMENT.key, id) < EXPERIMENT.split.original ? 'original' : 'reader_rewrite'
  const b = BEHAVIOUR[variant]
  const at = visitTime()
  const answered = rand() < b.answers
  const passed = answered && rand() < b.correct
  const feedback = rand() < b.feedback
  readers.push({ id, variant, at, answered, passed, feedback })
}
readers.sort((a, b) => a.at - b.at)

function summarise(list) {
  const out = {}
  for (const v of EXPERIMENT.variants) {
    const rows = list.filter((r) => r.variant === v.key)
    out[v.key] = {
      exposures: rows.length,
      conversions: rows.filter((r) => r.passed).length,
      needsHelp: rows.filter((r) => r.answered && !r.passed).length,
      feedback: rows.filter((r) => r.feedback).length,
    }
  }
  return out
}
// Chance the rewrite beats the original: Monte Carlo over Beta posteriors (uniform prior).
function gammaSample(k) {
  // Marsaglia–Tsang, k >= 1
  const d = k - 1 / 3, c = 1 / Math.sqrt(9 * d)
  for (;;) {
    let x, v
    do {
      const u1 = rand(), u2 = rand()
      x = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2)
      v = 1 + c * x
    } while (v <= 0)
    v = v * v * v
    const u = rand()
    if (u < 1 - 0.0331 * x ** 4 || Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v
  }
}
const betaSample = (a, b) => { const x = gammaSample(a); return x / (x + gammaSample(b)) }
function chanceToWin(totals, draws = 20000) {
  const o = totals.original, r = totals.reader_rewrite
  let wins = 0
  for (let i = 0; i < draws; i++) {
    if (betaSample(r.conversions + 1, r.exposures - r.conversions + 1) > betaSample(o.conversions + 1, o.exposures - o.conversions + 1)) wins++
  }
  return wins / draws
}

const totals = summarise(readers)
const timeline = []
for (let t = START + 6 * 3600e3; t <= END + 1; t += 6 * 3600e3) {
  const s = summarise(readers.filter((r) => r.at <= t))
  timeline.push({
    at: iso(t),
    original: s.original.exposures ? +(s.original.conversions / s.original.exposures).toFixed(4) : 0,
    reader_rewrite: s.reader_rewrite.exposures ? +(s.reader_rewrite.conversions / s.reader_rewrite.exposures).toFixed(4) : 0,
    exposures: s.original.exposures + s.reader_rewrite.exposures,
  })
}
const winProbability = +chanceToWin(totals).toFixed(4)

// ── community: authors, patches, votes, stars ───────────────────────────
const NAMES = ['Aarav Mehta', 'Diya Nair', 'Kabir Singh', 'Meera Iyer', 'Rohan Das', 'Ananya Rao', 'Ishaan Gupta', 'Sara Thomas', 'Vikram Joshi', 'Priya Menon', 'Arjun Reddy', 'Nisha Kulkarni', 'Dev Malhotra', 'Tara Bose', 'Kunal Shah', 'Riya Kapoor', 'Aditya Verma', 'Zoya Khan', 'Neel Patel', 'Sneha Pillai', 'Omar Siddiqui', 'Leah Fernandes', 'Harsh Agarwal', 'Ira Banerjee', 'Yash Chauhan', 'Mira Saxena', 'Rahul Pandey', 'Anika Bhatt', 'Samar Gill', 'Kavya Hegde', 'Jay Desai', 'Pooja Mishra', 'Nikhil Bhat', 'Esha Ghosh', 'Varun Sethi', 'Alina D’Souza', 'Manav Arora', 'Sanya Chopra', 'Rehan Ali', 'Tanvi Jain']
const authors = NAMES.map((name, index) => ({ id: uuid(), name, index }))

const STATUS_PLAN = [['submitted', 38], ['trial', 21], ['published', 43], ['paused', 12], ['rejected', 19]]
const CHAPTERS = 20
const patches = []
for (const [status, count] of STATUS_PLAN) {
  for (let i = 0; i < count; i++) {
    const created = visitTime()
    const votes = status === 'submitted' || status === 'rejected' ? 0 : status === 'trial' ? 6 + Math.floor(rand() * 34) : 20 + Math.floor(rand() * 70)
    const helpfulRate = status === 'paused' ? 0.35 + rand() * 0.3 : 0.72 + rand() * 0.25
    const positive = Math.round(votes * helpfulRate)
    patches.push({
      id: uuid(),
      chapterIndex: Math.floor(rand() * CHAPTERS),
      blockPick: Math.floor(rand() * 1000),
      rewriteSeed: Math.floor(rand() * 1000),
      author: pick(authors).index,
      status,
      createdAt: iso(created),
      reviewedAt: status === 'submitted' ? null : iso(Math.min(END, created + (1 + rand() * 20) * 3600e3)),
      positive,
      negative: votes - positive,
      audienceOverride: status === 'trial' && rand() < 0.25 ? pick([5, 10, 25]) : null,
    })
  }
}

// The experiment's rewrite is a real trial patch on the 8085 chapter.
const exp = totals.reader_rewrite
const featured = {
  id: '5f1c2b0e-8a4d-4c1e-9b7a-2d6e1f3a9c01',
  chapterSlug: EXPERIMENT.chapterSlug,
  blockStartsWith: 'The Intel 8085 is an 8-bit',
  replacement:
    'The Intel 8085 is an 8-bit, general-purpose microprocessor built with NMOS, a dense transistor process that made it fast and cheap for its time. It comes in a 40-pin DIP package and runs from a single $+5\\text{V}$ supply, whereas the 8080 before it needed three ($+5\\text{V}, -5\\text{V}, +12\\text{V}$).',
  author: 0,
  status: 'trial',
  createdAt: iso(START + 2.2 * 3600e3),
  reviewedAt: iso(START + 3.1 * 3600e3),
  positive: exp.feedback + 23,
  negative: Math.round(exp.feedback * 0.18),
  audienceOverride: 50,
}

// Leaderboard: accepted patches and reviews over the last seven days.
const leaderboard = authors
  .map((a) => {
    const mine = patches.filter((p) => p.author === a.index)
    const accepted = mine.filter((p) => p.status === 'trial' || p.status === 'published').length + (a.index === featured.author ? 1 : 0)
    const reviews = Math.floor(rand() * 9)
    return { display_name: a.name, accepted_suggestions: accepted, reviews_completed: reviews, points: accepted * 15 + reviews * 5 }
  })
  .filter((r) => r.points > 0)
  .sort((a, b) => b.points - a.points)
  .slice(0, 6)
  .map((r, i) => ({ rank_position: i + 1, avatar_url: null, ...r }))

const stars = {}
for (let c = 0; c < CHAPTERS; c++) stars[c] = 12 + Math.floor(rand() * 140)

const data = {
  generatedBy: 'scripts/simulate-traffic.mjs',
  seed: SEED,
  window: { start: iso(START), end: iso(END) },
  experiment: {
    ...EXPERIMENT,
    status: 'running',
    readers: READERS,
    totals,
    winProbability,
    timeline,
  },
  authors: authors.map(({ id, name }) => ({ id, name })),
  featured,
  patches,
  leaderboard,
  stars,
  admins: [
    { email: 'admin@knova.sukhjitsingh.tech', added_by: null, is_top_admin: true, active: true, created_at: iso(START - 86400e3) },
    { email: 'editor@knova.sukhjitsingh.tech', added_by: 'admin@knova.sukhjitsingh.tech', is_top_admin: false, active: true, created_at: iso(START + 4 * 3600e3) },
    { email: 'reviewer@knova.sukhjitsingh.tech', added_by: 'admin@knova.sukhjitsingh.tech', is_top_admin: false, active: true, created_at: iso(START + 30 * 3600e3) },
  ],
}
fs.writeFileSync(OUT, JSON.stringify(data, null, 1) + '\n')

const rate = (v) => ((totals[v].conversions / totals[v].exposures) * 100).toFixed(1)
console.log(`Wrote ${path.relative(process.cwd(), OUT)}`)
console.log(`  ${READERS} readers · original ${rate('original')}% (${totals.original.conversions}/${totals.original.exposures}) · rewrite ${rate('reader_rewrite')}% (${totals.reader_rewrite.conversions}/${totals.reader_rewrite.exposures})`)
console.log(`  chance the rewrite wins: ${(winProbability * 100).toFixed(1)}% · ${patches.length + 1} patches · ${authors.length} authors`)

// ── optional: replay the readers into Flagsmith ─────────────────────────
if (process.argv.includes('--send')) {
  const key = process.env.FLAGSMITH_SERVER_ENVIRONMENT_KEY
  if (!key) {
    console.error('--send needs FLAGSMITH_SERVER_ENVIRONMENT_KEY (server-side environment key).')
    process.exit(1)
  }
  const { createFlagsmithInstance } = await import('@flagsmith/flagsmith/isomorphic')
  let sent = 0
  const queue = [...readers]
  async function worker() {
    for (let r = queue.shift(); r; r = queue.shift()) {
      const client = createFlagsmithInstance()
      await client.init({ environmentID: key, identity: r.id, enableEvents: true, cacheFlags: false })
      client.getExperimentFlag?.(EXPERIMENT.key)
      if (r.passed) client.trackEvent(EXPERIMENT.metric)
      else if (r.answered) client.trackEvent('comprehension_needs_help')
      if (r.feedback) client.trackEvent(EXPERIMENT.secondaryMetric)
      await client.flushEvents?.()
      if (++sent % 100 === 0) console.log(`  sent ${sent}/${readers.length}`)
    }
  }
  await Promise.all(Array.from({ length: 8 }, worker))
  console.log(`Replayed ${sent} readers into Flagsmith.`)
}
