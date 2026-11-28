// Builds assets/bed.wav: narration at its planned start times + music ducked under the narration.
import fs from 'node:fs';
import {execSync} from 'node:child_process';
const plan = JSON.parse(fs.readFileSync('plan.json', 'utf8'));
const ids = Object.keys(plan.voice);
const inputs = ids.map(id => `-i assets/vo/${id}.wav`).join(' ');
const delays = ids.map((id, i) => `[${i}:a]aresample=48000,aformat=channel_layouts=stereo,adelay=${Math.round(plan.voice[id].start * 1000)}:all=1[v${i}]`).join(';');
const mixIn = ids.map((_, i) => `[v${i}]`).join('');
const m = ids.length;
const filter = [
  delays,
  `${mixIn}amix=inputs=${m}:normalize=0,apad,atrim=duration=${plan.duration},volume=1.6,asplit=2[vo][vosc]`,
  `[${m}:a]aresample=48000,volume=0.4,atrim=duration=${plan.duration}[mus]`,
  `[mus][vosc]sidechaincompress=threshold=0.02:ratio=6:attack=15:release=450:makeup=1[duck]`,
  `[duck][vo]amix=inputs=2:normalize=0,atrim=duration=${plan.duration}[bed]`,
].join(';');
execSync(`ffmpeg -y -v error ${inputs} -i assets/music.wav -filter_complex "${filter}" -map "[bed]" -ar 48000 -ac 2 -c:a pcm_s16le assets/bed.wav`, {stdio: 'inherit'});
console.log('assets/bed.wav ok');

