import numpy as np, wave, sys
from scipy.signal import butter, lfilter
SR = 22050
OUT = sys.argv[1]
BPM = 128; BEAT = 60 / BPM
rng = np.random.default_rng(7)

def t(d): return np.arange(int(d * SR)) / SR
def save(name, x, peak=0.9):
    x = x / (np.max(np.abs(x)) + 1e-9) * peak
    with wave.open(f'{OUT}/{name}.wav', 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((x * 32767).astype('<i2').tobytes())
def bp(x, lo, hi, o=2): b, a = butter(o, [lo / (SR/2), hi / (SR/2)], 'band'); return lfilter(b, a, x)
def hp(x, f, o=2): b, a = butter(o, f / (SR/2), 'high'); return lfilter(b, a, x)
def lp(x, f, o=2): b, a = butter(o, f / (SR/2), 'low'); return lfilter(b, a, x)
def saw(f, tt): ph = np.cumsum(np.full_like(tt, 1.0) * f / SR) if np.isscalar(f) else np.cumsum(f / SR); return 2 * (ph % 1) - 1
def note(n): return 440 * 2 ** ((n - 69) / 12)
def put(buf, x, at):
    i = int(at * SR); j = min(len(buf), i + len(x)); buf[i:j] += x[: j - i]

# ---- dance loop: 8 beats, four-on-the-floor ----
L = int(8 * BEAT * SR); mix = np.zeros(L)
tk = t(0.32); kick = np.sin(2*np.pi*np.cumsum(45 + 110*np.exp(-tk*30))/SR) * np.exp(-tk*9)
th = t(0.05); hat = hp(rng.standard_normal(len(th)), 7000) * np.exp(-th*70)
tc = t(0.18); clap = bp(rng.standard_normal(len(tc)), 900, 2600) * (np.exp(-tc*25) + 0.6*np.exp(-np.maximum(tc-0.012,0)*30)*(tc>0.012))
bass_line = [45, 45, 48, 45, 43, 43, 47, 48]  # A1.. one per beat on the off-beat
arp = [69, 72, 76, 72, 69, 72, 76, 79, 67, 71, 74, 71, 67, 71, 74, 76]
for b in range(8):
    put(mix, kick * 1.0, b * BEAT)
    put(mix, hat * 0.35, (b + 0.5) * BEAT)
    put(mix, hat * 0.15, (b + 0.25) * BEAT); put(mix, hat * 0.15, (b + 0.75) * BEAT)
    if b % 2: put(mix, clap * 0.55, b * BEAT)
    tb = t(BEAT * 0.45); f = note(bass_line[b])
    bass = lp(saw(f, tb) + 0.5*saw(f*1.005, tb), 600) * np.minimum(1, tb*80) * np.exp(-tb*4)
    put(mix, bass * 0.45, (b + 0.5) * BEAT)
for i in range(16):
    tp = t(BEAT * 0.45); f = note(arp[i])
    pl = lp(saw(f, tp), 2500) * np.exp(-tp*14)
    put(mix, pl * 0.12, i * BEAT / 2)
save('beat', np.tanh(mix * 1.3), 0.85)

# ---- air horn: BWAP BWAP BWAAAAP ----
out = np.zeros(int(1.5 * SR))
for at, d in [(0, 0.16), (0.22, 0.16), (0.44, 0.75)]:
    tt = t(d); f = 466 * (1 - 0.03*np.minimum(tt/d, 1))
    x = sum(saw(f*m, tt) for m in (1, 1.007, 1.5, 0.5))
    x = np.tanh(bp(x, 300, 3500) * 3) * np.minimum(1, tt*200) * np.minimum(1, (d - tt)*40)
    put(out, x, at)
save('airhorn', out, 0.8)

# ---- voice blips (glottal buzz through vowel formants) ----
def voice(f0, formants, d, slide=0.0, seed=0):
    tt = t(d); f = f0 * (1 + slide * tt / d) * (1 + 0.03*np.sin(2*np.pi*7*tt))
    src = saw(f, tt) + 0.05 * np.random.default_rng(seed).standard_normal(len(tt))
    x = sum(g * bp(src, fc*0.85, fc*1.15) for fc, g in formants)
    env = np.minimum(1, tt*60) * np.minimum(1, (d - tt)*25)
    return x * env
A = [(800, 1), (1200, 0.6), (2500, 0.2)]; E = [(500, 1), (1800, 0.5), (2500, 0.2)]; O = [(500, 1), (900, 0.6)]
save('timmy-1', voice(330, A, 0.17, 0.15))
save('timmy-2', voice(370, E, 0.15, -0.1, 1))
save('timmy-3', voice(300, O, 0.19, 0.25, 2))
save('jimmy-1', voice(190, A, 0.17, -0.12))
save('jimmy-2', voice(215, E, 0.15, 0.08, 1))
save('jimmy-3', voice(175, O, 0.2, -0.2, 2))

# ---- boing for the wheelie ----
tt = t(0.6); f = 140 + 160*np.minimum(tt*6, 1) + 40*np.sin(2*np.pi*14*tt)*np.exp(-tt*5)
save('boing', np.sin(2*np.pi*np.cumsum(f)/SR) * np.exp(-tt*5) * np.minimum(1, tt*200), 0.7)
print('ok')
