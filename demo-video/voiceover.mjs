// One WAV per narration cue (Sarvam bulbul TTS) + assets/vo/manifest.json with durations.
// The API key is read from ../.env (SARVAM_API_KEY) and never printed.
import fs from 'node:fs';
import {execSync} from 'node:child_process';
import {CUES} from './script.mjs';

const env = fs.existsSync('../.env') ? fs.readFileSync('../.env', 'utf8') : '';
const line = env.split(/\r?\n/).find(l => l.startsWith('SARVAM_API_KEY='));
const KEY = (process.env.SARVAM_API_KEY || (line ? line.slice(15) : '')).trim().replace(/^["']|["']$/g, '');
if (!KEY) throw new Error('SARVAM_API_KEY missing (set it in ../.env)');
const SPEAKER = process.env.SARVAM_SPEAKER || 'kalpit_en_edtech';
const only = process.argv[2] ? new Set(process.argv[2].split(',')) : null;
fs.mkdirSync('assets/vo', {recursive: true});
const dur = f => parseFloat(execSync(`ffprobe -v error -show_entries format=duration -of csv=p=0 "${f}"`, {encoding: 'utf8'}));

async function tts(text, out) {
  let err;
  for (let i = 1; i <= 3; i++) {
    try {
      const r = await fetch('https://api.sarvam.ai/text-to-speech', {
        method: 'POST', headers: {'api-subscription-key': KEY, 'content-type': 'application/json'},
        signal: AbortSignal.timeout(45000),
        body: JSON.stringify({text, language_code: 'en-IN', model: 'bulbul:v4-flash', speaker: SPEAKER, pace: 1.0, enable_preprocessing: true, speech_sample_rate: 24000}),
      });
      if (!r.ok) throw new Error(`${r.status} ${(await r.text()).slice(0, 200)}`);
      const d = await r.json();
      fs.writeFileSync(out, Buffer.from(d.audios[0], 'base64'));
      return;
    } catch (e) { err = e; await new Promise(r => setTimeout(r, 1500 * i)); }
  }
  throw err;
}

const manifest = fs.existsSync('assets/vo/manifest.json') ? JSON.parse(fs.readFileSync('assets/vo/manifest.json', 'utf8')) : {};
for (const c of CUES) {
  const raw = `assets/vo/${c.id}.raw.wav`, out = `assets/vo/${c.id}.wav`;
  if (only?.has(c.id) && fs.existsSync(out)) fs.rmSync(out);
  if (!fs.existsSync(out)) {
    await tts(c.say ?? c.text, raw);
    execSync(`ffmpeg -y -v error -i "${raw}" -af "silenceremove=start_periods=1:start_silence=0.03:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_silence=0.05:start_threshold=-45dB,areverse,aresample=48000" -ac 1 "${out}"`);
    fs.rmSync(raw);
  }
  manifest[c.id] = +dur(out).toFixed(3);
  console.log(c.id, manifest[c.id]);
}
fs.writeFileSync('assets/vo/manifest.json', JSON.stringify(manifest, null, 2));
const total = Object.values(manifest).reduce((a, b) => a + b, 0);
console.log(`total narration ${total.toFixed(1)} s`);
