"""Original score for the Knova film: soft felt keys, warm pad, brushed pulse. 96 BPM, D major.
Code-synthesised with numpy, fixed seed, no samples. Run: python score.py -> assets/music.wav
Sections follow plan.json: hook+title (sparse), reader (keys + pulse), admin (adds bass),
experiment (tension, single sustained notes), skill (full), outro (resolves)."""
import wave, json, numpy as np
from pathlib import Path

PLAN = json.loads(Path('plan.json').read_text(encoding='utf-8'))
SH = {s['id']: s for s in PLAN['shots']}
SR = 48000; BPM = 96; BEAT = 60 / BPM; BAR = BEAT * 4; DUR = float(PLAN['duration'])
N = int(SR * DUR); L = np.zeros(N); R = np.zeros(N)
rng = np.random.default_rng(1126)

def hz(m): return 440.0 * 2 ** ((m - 69) / 12)
def tvec(d): return np.arange(int(d * SR)) / SR
def put(t0, sig, gain=1.0, pan=0.0):
    i = int(t0 * SR)
    if i >= N or i < 0: return
    sig = sig[: N - i]
    L[i:i + len(sig)] += sig * gain * np.sqrt((1 - pan) / 2); R[i:i + len(sig)] += sig * gain * np.sqrt((1 + pan) / 2)

def keys(m, d=1.6):  # felt piano: soft attack, two partials, gentle decay
    t = tvec(d); f = hz(m)
    s = np.sin(2*np.pi*f*t) + .28*np.sin(2*np.pi*2*f*t)*np.exp(-3*t) + .08*np.sin(2*np.pi*3.01*f*t)*np.exp(-6*t)
    return s * np.exp(-2.2*t) * np.minimum(1, t/.012)
def pad(m, d):
    t = tvec(d); f = hz(m)
    s = np.sin(2*np.pi*f*t) + .5*np.sin(2*np.pi*f*1.003*t) + .2*np.sin(2*np.pi*2*f*t)
    return s * np.minimum(1, t/.9) * np.minimum(1, np.maximum(0, d - t)/1.0)
def bass(m, d=0.9):
    t = tvec(d); f = hz(m)
    return (np.sin(2*np.pi*f*t) + .2*np.sin(2*np.pi*2*f*t)) * np.exp(-2.4*t) * np.minimum(1, t/.01)
def kick(d=.3):
    t = tvec(d); ph = 2*np.pi*(44*t + 40*.03*(1-np.exp(-t/.03)))
    return np.sin(ph) * np.exp(-12*t)
def brush(d=.12):
    t = tvec(d); n = np.diff(rng.uniform(-1, 1, len(t)), prepend=0)
    return n * np.exp(-30*t) * np.minimum(1, t/.01) * .5
def swell(d):
    t = tvec(d); n = np.convolve(rng.uniform(-1, 1, len(t)), np.ones(20)/20, 'same')
    return n * (t/d)**2 * .6

D = (50, [62, 66, 69, 73]); Bm = (47, [59, 62, 66, 69]); G = (43, [59, 62, 67, 71]); A = (45, [61, 64, 69, 73])
LOOP = [D, Bm, G, A]
def section(t):
    if t < SH['k_home']['start']: return 'intro'
    if t < SH['ch_admin']['start']: return 'reader'
    if t < SH['exp_card']['start']: return 'admin'
    if t < SH['skill']['start']: return 'experiment'
    if t < SH['outro']['start']: return 'skill'
    return 'outro'

for bar in range(int(DUR / BAR) + 1):
    t0 = bar * BAR; sec = section(t0)
    root, tones = LOOP[bar % 4]
    if sec == 'outro' and t0 >= DUR - 5: root, tones = D
    for i, m in enumerate(tones[:3]): put(t0, pad(m - 12, BAR + .8), .045, (i - 1) * .35)
    if sec == 'experiment':
        put(t0, keys(tones[bar % 3] + 12, 3.0), .10, .2)        # one held note per bar: suspense
        put(t0, bass(root, 2.0), .22)
        for b in range(4): put(t0 + b*BEAT, brush(), .05, .3)
        continue
    pattern = [0, 2, 1, 3, 2, 1, 3, 2] if sec != 'intro' else [0, 2, 1, 2]
    step = BAR / len(pattern)
    for s, idx in enumerate(pattern):
        put(t0 + s*step, keys(tones[idx] + (12 if sec in ('skill', 'outro') and s % 2 else 0)), .10 if sec != 'intro' else .085, (-1)**s * .25)
    if sec in ('admin', 'skill', 'outro', 'reader'):
        for off in (0, BEAT*2.5): put(t0 + off, bass(root), .26 if sec != 'reader' else .18)
    if sec in ('reader', 'admin', 'skill'):
        for b in range(4):
            if b in (0, 2): put(t0 + b*BEAT, kick(), .26 if sec == 'skill' else .18)
            put(t0 + b*BEAT + BEAT/2, brush(), .06, .3)

for hit in (SH['ch_admin']['start'], SH['exp_card']['start'], SH['skill']['start']):
    put(hit - 1.6, swell(1.6), .12); put(hit, kick(.5), .35)
for k, m in enumerate((50, 62, 66, 69, 74, 78)):
    put(DUR - 5 + k*.08, keys(m, 4.6), .11, (k - 2.5) * .15)
put(DUR - 5, pad(62, 4.8), .06)

def bus(x):
    x = np.tanh(x * 1.2)
    f = np.ones(N); f[:int(.05*SR)] = np.linspace(0, 1, int(.05*SR)); f[-int(1.5*SR):] = np.linspace(1, 0, int(1.5*SR))
    return x * f
L, R = bus(L), bus(R)
peak = max(np.abs(L).max(), np.abs(R).max()); L, R = L/peak*.9, R/peak*.9
Path('assets').mkdir(exist_ok=True)
with wave.open('assets/music.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.stack([L, R], 1)*32767).astype('<i2').tobytes())
print('assets/music.wav', DUR, 's')
