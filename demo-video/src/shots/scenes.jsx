import React from 'react';
import plan from '../../plan.json';
import {shot, onDrive} from '../engine.js';
import {camera, seekVideo, videoReady, fade} from '../kit/fx.js';

const sec = id => document.querySelector(`section[data-shot="${id}"]`);
const q = (id, k) => sec(id).querySelector(`[data-k="${k}"]`);
const qa = (id, sel) => [...sec(id).querySelectorAll(sel)];
const at = (id, a) => { const s = shot(id), x = s.actions.find(y => y.id === a); return x ? s.start + x.at : s.start; };

/* Paper slide: each shot rises a little and fades in over the previous page; it never wipes. */
function enter(tl, id, s, {from = 40} = {}) {
  const el = sec(id).firstElementChild;
  tl.fromTo(el, {opacity: 0, y: from, filter: 'blur(6px)'}, {opacity: 1, y: 0, filter: 'blur(0px)', duration: .7, ease: 'power3.out'}, s.start - .05);
  tl.set(sec(id), {opacity: 1}, s.start - .05);
  tl.set(sec(id), {opacity: 0}, s.end + .75);
}
const rise = (tl, el, t, {y = 24, dur = .7} = {}) => el && tl.fromTo(el, {opacity: 0, y}, {opacity: 1, y: 0, duration: dur, ease: 'power3.out'}, t);

export const NibMark = ({size = 40, color = '#365b42'}) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
  <path d="M12 21.25 7.25 11.6 12 2.75l4.75 8.85L12 21.25Z" /><path d="M12 21.25v-7.4" /><circle cx="12" cy="11.6" r="1.35" />
</svg>;
/** Hand-drawn underline, revealed with stroke-dashoffset. */
const Stroke = ({k, w = 600, style}) => <svg data-k={k} width={w} height="28" viewBox={`0 0 ${w} 28`} style={{position: 'absolute', overflow: 'visible', ...style}}>
  <path d={`M4 18 C ${w * .3} 8, ${w * .62} 26, ${w - 6} 12`} fill="none" stroke="#365b42" strokeWidth="5" strokeLinecap="round" pathLength="1" strokeDasharray="1" strokeDashoffset="1" />
</svg>;
function drawStroke(tl, el, t, dur = .9) { if (el) tl.to(el.querySelector('path'), {strokeDashoffset: 0, duration: dur, ease: 'power2.inOut'}, t); }

/* ================= 1. HOOK ================= */
const ORIGINAL_A = 'The Intel 8085 is an 8-bit, general-purpose microprocessor ';
const STRUCK = 'fabricated using high-density N-channel silicon-gate MOS (NMOS) technology';
const REWRITE = 'built with NMOS, a dense, fast transistor process of its time';
const ORIGINAL_B = '. Packaged in a 40-pin Dual In-Line Package (DIP), it operates on a single +5 V DC power supply, overcoming the multi-voltage requirement of its predecessor, the 8080.';
export function HookView() {
  return <div className="scene paperbg">
    <div className="page" data-k="page" style={{left: 260, top: 150, width: 1400}}>
      <div className="meta" data-k="meta">Advanced Microprocessor · Chapter 1 · 8085 architecture</div>
      <p className="para" data-k="para">
        {ORIGINAL_A}
        <span className="struck" data-k="struck">{STRUCK}<i data-k="strike" /></span>{' '}
        <span className="ins" data-k="ins">{[...REWRITE].map((ch, i) => <span key={i} className="ch">{ch}</span>)}</span>
        {ORIGINAL_B}
      </p>
      <div className="note" data-k="note"><NibMark size={26} /> Rewritten by a reader</div>
    </div>
  </div>;
}
export function buildHook(tl) {
  const id = 'hook', s = shot(id);
  tl.set(sec(id), {opacity: 1}, 0);                      // first frame is a complete picture
  tl.set(sec(id), {opacity: 0}, s.end + .75);
  tl.fromTo(q(id, 'page'), {scale: 1.04}, {scale: 1, duration: s.end - s.start, ease: 'none'}, 0);
  const ins = q(id, 'ins'), chars = qa(id, '.ins .ch');
  tl.set(ins, {display: 'none'}, 0);
  tl.set(q(id, 'note'), {opacity: 0}, 0);
  tl.fromTo(q(id, 'strike'), {scaleX: 0}, {scaleX: 1, duration: .8, ease: 'power2.inOut'}, at(id, 'hook-strike'));
  tl.to(q(id, 'struck'), {color: '#a7b0a2', duration: .6}, at(id, 'hook-strike') + .2);
  tl.set(ins, {display: 'inline'}, at(id, 'hook-type'));
  chars.forEach((c, i) => tl.fromTo(c, {display: 'none'}, {display: 'inline', duration: 0.001, immediateRender: true}, at(id, 'hook-type') + i * 0.04));
  rise(tl, q(id, 'note'), at(id, 'hook-done'), {y: 10, dur: .5});
}

/* ================= 2. TITLE ================= */
export function TitleView() {
  return <div className="scene paperbg center">
    <div className="wordmark" data-k="mark"><NibMark size={120} /><span>Knova</span></div>
    <Stroke k="stroke" w={560} style={{left: 760, top: 640}} />
    <div className="tagline" data-k="tag">Course notes that get <em>clearer</em> every time someone reads them.</div>
  </div>;
}
export function buildTitle(tl) {
  const id = 'title', s = shot(id);
  enter(tl, id, s, {from: 0});
  rise(tl, q(id, 'mark'), s.start + .1, {y: 30, dur: .9});
  drawStroke(tl, q(id, 'stroke'), at(id, 'title-nib'), 1.1);
  rise(tl, q(id, 'tag'), at(id, 'title-tag') - .2);
}

/* ================= CHAPTER CARD ================= */
export function ChapterView() {
  return <div className="scene paperbg center">
    <div className="kicker" data-k="kick">Part two</div>
    <div className="chtitle" data-k="t">The admin side</div>
    <Stroke k="stroke" w={480} style={{left: 720, top: 610}} />
    <div className="chsub" data-k="sub">Review, roll out, measure.</div>
  </div>;
}
export function buildChapter(tl) {
  const id = 'ch_admin', s = shot(id);
  enter(tl, id, s, {from: 0});
  rise(tl, q(id, 'kick'), s.start + .05, {y: 10});
  rise(tl, q(id, 't'), s.start + .15);
  drawStroke(tl, q(id, 'stroke'), s.start + .5, .8);
  rise(tl, q(id, 'sub'), s.start + .7, {y: 10});
}

/* ================= PRODUCT RECORDINGS ================= */
// Camera keys use source px of the 1920x1080 recording: {t, z, x, y} (focus point).
const V = {
  k_home: {clip: 'k_home', path: '/', side: 'Reader', from: 0.4, rate: 1.9,
    cam: [{t: 0, z: 1.08, x: 760, y: 420}, {t: 2.6, z: 1.0, x: 960, y: 540}, {t: 6, z: 1.0, x: 960, y: 540}]},
  k_course: {clip: 'k_course', path: '/lessons/advanced-microprocessor', side: 'Reader', from: 0.6, rate: 1.7,
    cam: [{t: 0, z: 1.0, x: 960, y: 540}, {t: 3.4, z: 1.15, x: 1000, y: 560}, {t: 6, z: 1.15, x: 1000, y: 600}]},
  k_chapter: {clip: 'k_chapter', path: '/lessons/architecture-and-registers', side: 'Reader', from: 0.2, rate: 0.95,
    cam: [{t: 0, z: 1.25, x: 1000, y: 380}, {t: 4, z: 1.15, x: 1060, y: 620}, {t: 7, z: 1.15, x: 1060, y: 640}]},
  k_community: {clip: 'k_community', path: '/lessons/architecture-and-registers', side: 'Reader', from: 0.3, rate: 1.35,
    cam: [{t: 0, z: 1.3, x: 1150, y: 640}, {t: 6.6, z: 1.35, x: 1180, y: 700}]},
  k_check: {clip: 'k_check', path: '/lessons/architecture-and-registers', side: 'Reader', from: 0.3, rate: 0.85,
    cam: [{t: 0, z: 1.25, x: 1150, y: 560}, {t: 3.5, z: 1.35, x: 1150, y: 640}, {t: 7, z: 1.35, x: 1150, y: 680}]},
  k_edit: {clip: 'k_edit', path: '/lessons/architecture-and-registers', side: 'Reader', from: 0.2, rate: 1.1,
    cam: [{t: 0, z: 1.0, x: 960, y: 540}, {t: 2.6, z: 1.0, x: 960, y: 540}, {t: 4.6, z: 1.3, x: 1100, y: 640}, {t: 15, z: 1.35, x: 1120, y: 660}]},
  k_bottom: {clip: 'k_bottom', path: '/lessons/architecture-and-registers', side: 'Reader', from: 0.3, rate: 1.0,
    cam: [{t: 0, z: 1.15, x: 1150, y: 500}, {t: 7.5, z: 1.2, x: 1150, y: 520}]},
  a_patches: {clip: 'a_patches', path: '/admin', side: 'Admin', from: 0.3, rate: 1.6,
    cam: [{t: 0, z: 1.0, x: 960, y: 540}, {t: 3, z: 1.3, x: 640, y: 380}, {t: 6.4, z: 1.3, x: 640, y: 420}, {t: 8.5, z: 1.0, x: 960, y: 540}]},
  a_diff: {clip: 'a_diff', path: '/admin', side: 'Admin', from: 0.6, rate: 1.4,
    cam: [{t: 0, z: 1.2, x: 1330, y: 520}, {t: 5.6, z: 1.3, x: 1330, y: 560}]},
  a_rollout: {clip: 'a_rollout', path: '/admin', side: 'Admin', from: 0.2, rate: 0.68,
    cam: [{t: 0, z: 1.0, x: 960, y: 540}, {t: 2.4, z: 1.4, x: 1460, y: 520}, {t: 10, z: 1.45, x: 1460, y: 540}]},
  a_experiment: {clip: 'a_experiment', path: '/admin?view=experiments', side: 'Admin', from: 0.2, rate: 0.95,
    cam: [{t: 0, z: 1.15, x: 1060, y: 400}, {t: 4, z: 1.25, x: 1150, y: 560}, {t: 8, z: 1.25, x: 1150, y: 620}, {t: 12.7, z: 1.1, x: 1060, y: 560}]},
  a_ship: {clip: 'a_ship', path: '/admin?view=experiments', side: 'Admin', from: 0.4, rate: 1.4,
    cam: [{t: 0, z: 1.3, x: 1060, y: 640}, {t: 2.2, z: 1.3, x: 1060, y: 640}, {t: 4, z: 1.0, x: 960, y: 540}]},
  a_settings: {clip: 'a_settings', path: '/admin?view=rollout', side: 'Admin', from: 0.3, rate: 0.9,
    cam: [{t: 0, z: 1.25, x: 1000, y: 520}, {t: 5, z: 1.25, x: 1000, y: 600}, {t: 9, z: 1.0, x: 960, y: 540}, {t: 11.5, z: 1.0, x: 960, y: 540}]},
};
export const VIDEO_IDS = Object.keys(V);
export function VideoView({shot: s}) {
  const c = V[s.id];
  return <div className="scene paperbg">
    <div className="side" data-k="side"><i />{c.side}</div>
    <div className="win" data-k="win">
      <div className="bar"><b /><b /><b /><span className="url"><NibMark size={16} />knova.sukhjitsingh.tech{c.path === '/' ? '' : c.path}</span></div>
      <div className="stage"><div className="cam" data-k="cam"><video src={`clips/${c.clip}.webm`} muted playsInline preload="auto" /></div></div>
    </div>
    {c.side === 'Admin' && <div className="simtag" data-k="sim">Simulated traffic</div>}
  </div>;
}
export const buildVideo = id => async tl => {
  const s = shot(id), c = V[id];
  enter(tl, id, s);
  tl.fromTo(q(id, 'side'), {opacity: 0, x: -14}, {opacity: 1, x: 0, duration: .5, ease: 'power3.out'}, s.start + .3);
  camera(tl, q(id, 'cam'), s.start, c.cam);
  const v = sec(id).querySelector('video');
  await videoReady(v);
  onDrive(id, local => seekVideo(v, c.from + Math.max(0, local) * c.rate));
};

/* ================= EXPERIMENT EXPLAINER ================= */
const DOTS = 50;
export function ExperimentView() {
  const half = (key, label, pass, cls) => <div className="arm" data-k={'arm-' + key}>
    <div className="armhead"><span className={'sw ' + cls} />{label}</div>
    <div className="dots">{Array.from({length: DOTS}, (_, i) => <i key={i} data-pass={i < pass ? '1' : '0'} className={cls} />)}</div>
    <div className="armfoot" data-k={'foot-' + key}>reads the {key === 'o' ? 'original paragraph' : 'reader rewrite'}</div>
  </div>;
  return <div className="scene paperbg">
    <div className="kicker" style={{position: 'absolute', left: 140, top: 110}} data-k="kick">Experiment · explanation_variant</div>
    <div className="hypo" data-k="hypo">Does a reader’s rewrite help people <em>learn</em>, or does it only read nicer?</div>
    <div className="flagpill" data-k="flag"><span className="dot" />Flagsmith multivariate flag · 50 / 50</div>
    <div className="arms" data-k="arms">{half('o', 'Original', 21, 'grey')}{half('r', 'Reader rewrite', 23, 'moss')}</div>
    <div className="metric" data-k="metric">Metric: <code>comprehension_passed</code> on the next quick check</div>
  </div>;
}
export function buildExperiment(tl) {
  const id = 'exp_card', s = shot(id);
  enter(tl, id, s);
  rise(tl, q(id, 'kick'), s.start + .2, {y: 10});
  rise(tl, q(id, 'hypo'), at(id, 'exp-hypo'));
  rise(tl, q(id, 'flag'), at(id, 'exp-split') - .6, {y: 10});
  const arms = q(id, 'arms');
  tl.fromTo(arms, {opacity: 0}, {opacity: 1, duration: .4}, at(id, 'exp-split') - .3);
  tl.fromTo(q(id, 'arm-o'), {x: 230}, {x: 0, duration: 1.0, ease: 'power3.inOut'}, at(id, 'exp-split'));
  tl.fromTo(q(id, 'arm-r'), {x: -230}, {x: 0, duration: 1.0, ease: 'power3.inOut'}, at(id, 'exp-split'));
  qa(id, '.dots i').forEach((d, i) => tl.fromTo(d, {scale: 0.4, opacity: 0}, {scale: 1, opacity: 1, duration: .3, ease: 'power2.out'}, at(id, 'exp-split') - .3 + (i % DOTS) * .012));
  const fill = at(id, 'exp-metric');
  qa(id, '.dots i[data-pass="1"]').forEach((d, i) => tl.to(d, {backgroundColor: d.classList.contains('moss') ? '#365b42' : '#7a8577', duration: .2}, fill + .2 + (i % 23) * .05));
  rise(tl, q(id, 'metric'), fill, {y: 10});
}

/* ================= AGENT SKILL ================= */
const ROUTES = [['SDK integration', 'references/sdks.md'], ['Flag management / CLI', 'references/flag-management.md'], ['MCP server', 'references/mcp.md'], ['Experimentation', 'references/experiments.md']];
const SAFETY = [['Identify', 'Confirm env name + ID explicitly; never infer'], ['Read first', 'Fetch current state before any mutation'], ['Confirm', 'One-line summary, then wait for approval'], ['Verify', 'Read back after mutation'], ['Rollback', 'Record the previous state to revert to']];
export function SkillView() {
  return <div className="scene paperbg">
    <div className="kicker" style={{position: 'absolute', left: 140, top: 110}} data-k="kick">Track 04 · Flagsmith agent skill</div>
    <div className="skilltitle" data-k="title">One skill file.<br /><em>Every Flagsmith job.</em></div>
    <div className="file" data-k="file">
      <div className="filebar"><span>.agents/skills/flagsmith/SKILL.md</span></div>
      <div className="filebody">
        <div className="fm" data-k="fm"><span className="c">---</span><br />name: <b>flagsmith</b><br />description: Implement and operate Flagsmith feature flags, remote config, targeting and experimentation…<br /><span className="c">---</span></div>
        <div className="h" data-k="h-route">## Route the task</div>
        {ROUTES.map(([a, b], i) => <div className="row" key={a} data-k={'route-' + i}><span>{a}</span><span className="arrow">→</span><code>{b}</code></div>)}
        <div className="h" data-k="h-safe">## Production safety</div>
        {SAFETY.map(([a, b], i) => <div className="row safe" key={a} data-k={'safe-' + i}><i className="mark" /><span className="b">{a}</span><span>{b}</span></div>)}
      </div>
    </div>
  </div>;
}
export function buildSkill(tl) {
  const id = 'skill', s = shot(id);
  enter(tl, id, s);
  rise(tl, q(id, 'kick'), s.start + .2, {y: 10});
  rise(tl, q(id, 'title'), s.start + .35);
  rise(tl, q(id, 'file'), at(id, 'skill-file'), {y: 40, dur: .8});
  tl.fromTo(q(id, 'fm'), {clipPath: 'inset(0 0 100% 0)'}, {clipPath: 'inset(0 0 0% 0)', duration: 1.4, ease: 'steps(4)'}, at(id, 'skill-file') + .4);
  fade(tl, q(id, 'h-route'), at(id, 'skill-route') - .3, .3);
  ROUTES.forEach((_, i) => rise(tl, q(id, 'route-' + i), at(id, 'skill-route') + i * .45, {y: 12, dur: .5}));
  fade(tl, q(id, 'h-safe'), at(id, 'skill-safety') - .4, .3);
  SAFETY.forEach((_, i) => {
    const t0 = at(id, 'skill-safety') + i * 1.05;
    rise(tl, q(id, 'safe-' + i), t0, {y: 12, dur: .5});
    tl.fromTo(q(id, 'safe-' + i).querySelector('.mark'), {scaleX: 0}, {scaleX: 1, duration: .6, ease: 'power2.inOut'}, t0 + .3);
  });
}

/* ================= OUTRO ================= */
export function OutroView() {
  return <div className="scene paperbg center">
    <div className="wordmark small" data-k="mark"><NibMark size={84} /><span>Knova</span></div>
    <Stroke k="stroke" w={420} style={{left: 790, top: 560}} />
    <div className="url-big" data-k="url">knova.sukhjitsingh.tech</div>
    <div className="tracks" data-k="tracks"><span>Track 01 · Test Something Real</span><span>Track 04 · Flagsmith Agent Skills</span></div>
    <div className="built" data-k="built">Feature flags, rollouts and experiments by Flagsmith</div>
  </div>;
}
export function buildOutro(tl) {
  const id = 'outro', s = shot(id);
  enter(tl, id, s, {from: 0});
  rise(tl, q(id, 'mark'), s.start + .1);
  drawStroke(tl, q(id, 'stroke'), at(id, 'outro-mark'), 1.0);
  rise(tl, q(id, 'url'), s.start + 1.0, {y: 12});
  rise(tl, q(id, 'tracks'), s.start + 1.6, {y: 12});
  rise(tl, q(id, 'built'), s.start + 2.2, {y: 12});
}

/* ================= CAPTIONS ================= */
function splitCue(v) {
  const parts = v.text.match(/[^.?!]+[.?!]+/g)?.map(x => x.trim()) ?? [v.text];
  const merged = [];
  for (const p of parts) { if (merged.length && (merged.at(-1).length < 28 || p.length < 18)) merged[merged.length - 1] += ' ' + p; else merged.push(p); }
  const total = merged.reduce((n, p) => n + p.length, 0);
  let t = v.start;
  return merged.map(text => { const dur = (v.end - v.start) * text.length / total; const r = {text, start: t, end: t + dur}; t += dur; return r; });
}
export function SubsView() {
  return <div className="subs" data-k="subs">{Object.entries(plan.voice).flatMap(([id, v]) => splitCue(v).map((p, i) => <div className="sub" key={id + i} data-sub={id + '-' + i}><span>{p.text}</span></div>))}</div>;
}
export function buildSubs(tl) {
  const root = document.querySelector('[data-k="subs"]');
  for (const [id, v] of Object.entries(plan.voice)) splitCue(v).forEach((p, i) => {
    const el = root.querySelector(`[data-sub="${id}-${i}"]`);
    tl.fromTo(el, {opacity: 0, y: 12}, {opacity: 1, y: 0, duration: .22, ease: 'power2.out'}, p.start + .05);
    tl.to(el, {opacity: 0, duration: .14, ease: 'power1.in'}, p.end - .06);
  });
}
