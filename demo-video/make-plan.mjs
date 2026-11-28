// Generates plan.json from one timing table. Narration is laid back to back from the TTS durations,
// shots follow the narration, and sound cues sit against cue times so nothing drifts.
import fs from 'node:fs';
import {CUES} from './script.mjs';

const vo = JSON.parse(fs.readFileSync('assets/vo/manifest.json', 'utf8'));
const GAP = 0.45, LEAD = 0.6, TAIL = 3.2;
const EXTRA = {c02: 0.6, c03: 0.8, c10: 0.6, c11: 0.4, c14: 0.6, c17: 1.0, c19: 0.6, c22: 0.6};
const VO_START = {};
let t = LEAD;
for (const c of CUES) { VO_START[c.id] = +t.toFixed(3); t += vo[c.id] + GAP + (EXTRA[c.id] || 0); if (c.id === 'c11') t += 2.2; }
const S = id => VO_START[id], E = id => VO_START[id] + vo[id];

const SFX = {
  whoosh: {file: 'assets/sfx/whoosh.wav', off: 0.202, gain: 1.1},
  pop: {file: 'assets/sfx/pop.wav', off: 0.001, gain: 1.0},
  click: {file: 'assets/sfx/click.wav', off: 0.001, gain: 1.2},
  success: {file: 'assets/sfx/success.wav', off: 0.003, gain: 0.9},
  sweep: {file: 'assets/sfx/sweep.wav', off: 0.135, gain: 1.1},
  typing: {file: 'assets/sfx/typing.wav', off: 0.001, gain: 2.2},
  toggle: {file: 'assets/sfx/toggle.wav', off: 0.001, gain: 1.2},
  dingdong: {file: 'assets/sfx/ding-dong.wav', off: 0.002, gain: 0.8, kind: 'ding-dong'},
};
const when = (spec, shotStart) => {
  if (typeof spec === 'number') return shotStart + spec;
  const m = /^(c\d+)(e?)([+-][\d.]+)$/.exec(spec);
  if (!m) throw new Error('bad time ' + spec);
  return (m[2] ? E(m[1]) : S(m[1])) + parseFloat(m[3]);
};
const R = 'repo:';
const SHOTS = [
  {id: 'hook', type: 'title', title: 'A paragraph nobody can follow', say: ['c01', 'c02'], until: 'c02',
   actions: [['hook-strike', 'c02+0.6', 'sweep'], ['hook-type', 'c02+1.6', 'typing'], ['hook-done', 'c02e-0.4', 'pop']]},
  {id: 'title', type: 'title', title: 'Knova', say: ['c03'], until: 'c03',
   actions: [['title-nib', 'c03+0.3', 'sweep'], ['title-tag', 'c03+1.6', 'dingdong']]},
  {id: 'k_home', type: 'product', title: 'Landing page', say: ['c04'], until: 'c04', claim: true, source: [R + 'src/routes/index.tsx'], actions: []},
  {id: 'k_course', type: 'product', title: 'Course overview', say: ['c05'], until: 'c05', claim: true, source: [R + 'src/tensorium/reference/subject-overview.tsx'],
   actions: [['course-click', 1.3, 'click']]},
  {id: 'k_chapter', type: 'product', title: 'Chapter reader', say: ['c06'], until: 'c06', claim: true, source: [R + 'src/routes/lessons.$slug.tsx'], actions: []},
  {id: 'k_community', type: 'product', title: 'Community improvement', say: ['c07'], until: 'c07', claim: true, source: [R + 'src/components/community-edit.tsx'],
   actions: [['community-original', 1.9, 'click'], ['community-yes', 5.4, 'pop']]},
  {id: 'k_check', type: 'product', title: 'Quick check', say: ['c08'], until: 'c08', claim: true, source: [R + 'src/tensorium/components/interactive/self-check.tsx'],
   actions: [['check-pick', 2.0, 'click'], ['check-correct', 3.0, 'success']]},
  {id: 'k_edit', type: 'product', title: 'Edit components', say: ['c09', 'c10'], until: 'c10', claim: true, source: [R + 'src/components/anchored-suggestions.tsx'],
   actions: [['edit-toggle', 1.3, 'toggle'], ['edit-type', 5.0, 'typing'], ['edit-done', 'c10+0.8', 'success']]},
  {id: 'k_bottom', type: 'product', title: 'Chapter end', say: ['c11'], until: 'c11', claim: true, source: [R + 'src/components/chapter-stars.tsx'],
   actions: [['bottom-yes', 1.7, 'pop'], ['bottom-star', 2.9, 'pop'], ['bottom-read', 4.1, 'pop']]},
  {id: 'ch_admin', type: 'title', title: 'The admin side', say: [], len: 2.2, actions: []},
  {id: 'a_patches', type: 'product', title: 'Patch inbox', say: ['c12'], until: 'c12', claim: true, source: [R + 'src/components/admin/patches-view.tsx'],
   actions: [['patches-filter', 3.4, 'click']]},
  {id: 'a_diff', type: 'product', title: 'Preview and diff', say: ['c13'], until: 'c13', claim: true, source: [R + 'src/components/admin/diff-view.tsx'],
   actions: [['diff-source', 2.2, 'click']]},
  {id: 'a_rollout', type: 'product', title: 'Rollout share', say: ['c14'], until: 'c14', claim: true, source: [R + 'src/components/admin/patch-detail.tsx', R + 'src/lib/flagsmith.server.ts'],
   actions: [['rollout-manual', 2.4, 'toggle'], ['rollout-save', 5.0, 'success']]},
  {id: 'exp_card', type: 'explainer', title: 'The experiment', say: ['c15', 'c16'], until: 'c16', claim: true, source: [R + 'scripts/simulate-traffic.mjs', R + 'src/routes/lessons.$slug.tsx'],
   actions: [['exp-hypo', 'c15+0.3', 'pop'], ['exp-split', 'c16+1.2', 'sweep'], ['exp-metric', 'c16e-3.0', 'pop']]},
  {id: 'a_experiment', type: 'product', title: 'Experiment results', say: ['c17'], until: 'c17', claim: true, source: [R + 'src/components/admin/experiments-view.tsx', R + 'src/data/simulated-traffic.json'],
   actions: [['exp-win', 'c17+6.5', 'pop']]},
  {id: 'a_ship', type: 'product', title: 'Ship the winner', say: ['c18'], until: 'c18', claim: true, source: [R + 'src/components/admin/experiments-view.tsx'],
   actions: [['ship-click', 1.6, 'success']]},
  {id: 'a_settings', type: 'product', title: 'Rollout settings', say: ['c19'], until: 'c19', claim: true, source: [R + 'src/components/admin/rollout-view.tsx'],
   actions: [['settings-toggle', 1.8, 'toggle']]},
  {id: 'skill', type: 'explainer', title: 'Flagsmith agent skill', say: ['c20', 'c21', 'c22'], until: 'c22', claim: true, source: [R + '.agents/skills/flagsmith/SKILL.md'],
   actions: [['skill-file', 'c20+0.4', 'typing'], ['skill-route', 'c21+0.3', 'pop'], ['skill-safety', 'c22+0.3', 'sweep'], ['skill-rollback', 'c22e-1.6', 'success']]},
  {id: 'outro', type: 'end', title: 'Knova', say: ['c23'], tail: TAIL,
   actions: [['outro-mark', 'c23+0.2', 'sweep'], ['outro-end', 'c23e+0.2', 'dingdong']]},
];

let cursor = 0;
for (const s of SHOTS) {
  s.start = +cursor.toFixed(3);
  s.end = +(s.len ? s.start + s.len : s.tail ? E(s.say.at(-1)) + s.tail : E(s.until) + (EXTRA[s.until] || 0) + GAP / 2).toFixed(3);
  cursor = s.end;
}
// shift narration that follows the inserted admin card
const DURATION = Math.ceil(cursor * 30) / 30;
SHOTS.at(-1).end = DURATION;

const cues = [];
const shots = SHOTS.map((s, i) => {
  const cue = CUES.filter(c => s.say.includes(c.id));
  const actions = [];
  if (i > 0) actions.push({id: `${s.id}-enter`, at: 0, action: 'paper slide into the shot', soundRequired: true, kind: 'whoosh'});
  for (const [id, spec, kind] of s.actions) actions.push({id, at: +(when(spec, s.start) - s.start).toFixed(3), action: id.replace(/-/g, ' '), soundRequired: true, kind});
  for (const a of actions) {
    const f = SFX[a.kind], abs = s.start + a.at - f.off;
    cues.push({at: +abs.toFixed(3), actionId: a.id, file: f.file, gain: f.gain, role: 'sfx', kind: f.kind || a.kind, syncOffset: f.off});
    delete a.kind;
  }
  const text = cue.map(c => c.text).join(' ') || s.title;
  return {
    id: s.id, start: s.start, end: s.end, type: s.type, headlineEn: s.title, headline: s.title,
    plainExplanation: text, description: text, descriptionAt: s.say.length ? Math.max(0, Math.min(...s.say.map(c => S(c))) - s.start) : 0,
    claim: !!s.claim, source: s.source || [], component: s.type === 'product' ? 'live screen recording of the running app (simulated traffic)' : null, actions,
  };
});
cues.sort((a, b) => a.at - b.at);
for (const c of cues) if (c.at < 0) { c.syncOffset = +(c.syncOffset + c.at).toFixed(3); c.at = 0; }

const plan = {
  demo: false, product: 'Knova Â· Flagsmith agent skill', style: 'repo', width: 1920, height: 1080, fps: 30, duration: DURATION,
  repo: '..', audioRequired: true, sfxRequired: true,
  scope: {versions: 'current main', platforms: ['web'], tracks: ['Track 01 Test Something Real', 'Track 04 Flagsmith Agent Skills']},
  typography: {mode: 'monolingual', enFont: 'Instrument Serif (titles) + Inter (text)', zhFont: null, zhStyle: 'sans-serif', exceptionReason: 'English-only video, requested by the user.'},
  audio: {
    ducking: {enabled: false, reason: 'Music is already sidechain-ducked under narration in bed.mjs; SFX are soft and sit between phrases.'},
    music: {file: 'assets/bed.wav', gain: 1},
    beatGrid: {bpm: 96, offset: 0},
    cues,
  },
  voice: Object.fromEntries(CUES.map(c => [c.id, {start: S(c.id), end: +E(c.id).toFixed(3), text: c.text}])),
  shots,
};
fs.writeFileSync('plan.json', JSON.stringify(plan, null, 2));
console.log(`plan.json: ${shots.length} shots, ${cues.length} sfx cues, ${DURATION.toFixed(2)} s`);
for (const s of shots) console.log(s.id.padEnd(13), s.start.toFixed(1).padStart(6), s.end.toFixed(1).padStart(6), (s.end - s.start).toFixed(1).padStart(5));
