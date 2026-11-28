import gsap from 'gsap';

/** Bouncy entrance: scale + fade (+ optional rotation settle). */
export function pop(tl, el, at, {from = 0.3, rot = 0, dur = 0.55, ease = 'back.out(2.4)', y = 0} = {}) {
  if (!el) return;
  tl.fromTo(el, {scale: from, opacity: 0, rotation: rot + (rot ? -6 : 0), y}, {scale: 1, opacity: 1, rotation: rot, y: 0, duration: dur, ease}, at);
}
export const fade = (tl, el, at, dur = 0.35, to = 1) => el && tl.fromTo(el, {opacity: 0}, {opacity: to, duration: dur, ease: 'power2.out'}, at);
export const hide = (tl, el, at, dur = 0.3) => el && tl.to(el, {opacity: 0, duration: dur, ease: 'power2.in'}, at);

function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** Confetti burst from (x,y) inside `host`. Pure timeline tweens; seed fixes the look. */
export function confetti(tl, host, at, x, y, {n = 22, seed = 1, spread = 360, up = 260, colors = ['#ffc83d', '#e8561f', '#2cc08c', '#2f6bff', '#ff8fb1']} = {}) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const el = document.createElement('i');
    el.className = 'confetti';
    el.style.background = colors[i % colors.length];
    if (i % 3 === 0) { el.style.borderRadius = '50%'; el.style.width = el.style.height = '18px'; }
    host.appendChild(el);
    const dx = (r() - 0.5) * spread * 2, peak = -(up * (0.5 + r() * 0.7)), fall = 140 + r() * 220, rot = (r() - 0.5) * 900;
    tl.set(el, {x, y, opacity: 1, scale: 0.4 + r() * 0.8, rotation: 0}, at);
    tl.to(el, {x: x + dx, duration: 1.5, ease: 'power1.out'}, at);
    tl.to(el, {y: y + peak, duration: 0.55, ease: 'power2.out'}, at);
    tl.to(el, {y: y + peak + fall + -peak, duration: 0.95, ease: 'power2.in'}, at + 0.55);
    tl.to(el, {rotation: rot, duration: 1.5, ease: 'none'}, at);
    tl.to(el, {opacity: 0, duration: 0.35, ease: 'none'}, at + 1.15);
  }
}

// Camera over a video clip that is 1920x1080 source px shown in a 1500x844 box.
const K = 1560 / 1920, BW = 1560, BH = 836, VH = 878;
/** keys: [{t, z, x, y}] (t = seconds from `start`, focus point x,y in source px). */
export function camera(tl, el, start, keys, {ease = 'power2.inOut'} = {}) {
  const pos = k => {
    const z = k.z ?? 1;
    let tx = BW / 2 - k.x * K * z, ty = BH / 2 - k.y * K * z;
    tx = Math.min(0, Math.max(BW - BW * z, tx)); ty = Math.min(0, Math.max(BH - VH * z, ty));
    return {scale: z, x: tx, y: ty};
  };
  tl.set(el, {transformOrigin: '0 0', ...pos(keys[0])}, start);
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1], b = keys[i];
    tl.fromTo(el, pos(a), {...pos(b), duration: Math.max(0.01, b.t - a.t), ease}, start + a.t);
  }
}

/** Seek a <video> to `time` and wait for a presented frame. */
export async function seekVideo(v, time) {
  if (!v || !v.duration) return;
  const target = Math.max(0, Math.min(time, v.duration - 0.04));
  if (Math.abs(v.currentTime - target) > 0.0005) {
    await new Promise(res => {
      const done = () => { v.removeEventListener('seeked', done); res(); };
      v.addEventListener('seeked', done);
      v.currentTime = target;
      setTimeout(done, 4000);
    });
  }
  await new Promise(r => { let done = false; const fin = () => { if (!done) { done = true; r(); } }; if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(fin); setTimeout(fin, 250); });
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r())));
}
export const videoReady = v => new Promise(res => { if (v.readyState >= 2) return res(); v.addEventListener('loadeddata', () => res(), {once: true}); v.load(); setTimeout(res, 15000); });
export { gsap };
