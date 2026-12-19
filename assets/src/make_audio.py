"""Synthesize the background music + transition SFX for the IntentLoc promo video."""
import numpy as np, wave, sys

SR = 44100
DUR = 108.0
N = int(SR * DUR)
rng = np.random.default_rng(7)

L = np.zeros(N)
R = np.zeros(N)

def mtof(n):
    return 440.0 * 2.0 ** ((n - 69) / 12.0)

def add(sig, start, pan=0.0, gain=1.0):
    i = int(round(start * SR))
    if i >= N or i < 0:
        return
    j = min(N, i + len(sig))
    s = sig[: j - i] * gain
    gl = np.cos((pan + 1) * np.pi / 4)
    gr = np.sin((pan + 1) * np.pi / 4)
    L[i:j] += s * gl
    R[i:j] += s * gr

def env_ar(n, a, r):
    e = np.ones(n)
    na = min(n, int(a * SR)); nr = min(n, int(r * SR))
    if na > 0:
        e[:na] = 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, na))
    if nr > 0:
        e[-nr:] *= 0.5 + 0.5 * np.cos(np.linspace(0, np.pi, nr))
    return e

BPM = 92.0
BEAT = 60.0 / BPM
BAR = 4 * BEAT

# F major progression: Fmaj9 - Am7 - Dm9 - Bbmaj9
CHORDS = [
    [53, 57, 60, 64, 67],  # F A C E G
    [57, 60, 64, 67, 71],  # A C E G B
    [50, 53, 57, 60, 64],  # D F A C E
    [46, 50, 53, 57, 60],  # Bb D F A C
]
ROOTS = [41, 45, 38, 34]  # F2, A2, D2, Bb1

nbars = int(np.ceil(DUR / BAR)) + 1

# ---------- pad ----------
for b in range(nbars):
    chord = CHORDS[b % 4]
    t0 = b * BAR
    for k, m in enumerate(chord):
        f = mtof(m)
        n = int((BAR + 0.9) * SR)
        t = np.arange(n) / SR
        w = (np.sin(2 * np.pi * f * 1.0015 * t) + np.sin(2 * np.pi * f * 0.9985 * t)) * 0.5
        w += 0.18 * np.sin(2 * np.pi * 2 * f * t) + 0.05 * np.sin(2 * np.pi * 3 * f * t)
        e = env_ar(n, 0.55, 1.0)
        pan = -0.45 + 0.9 * (k / (len(chord) - 1))
        add(w * e, t0, pan=pan, gain=0.032)

# ---------- bass ----------
for b in range(nbars):
    root = ROOTS[b % 4]
    f = mtof(root)
    for beat, length, gain in [(0, 1.5, 0.16), (2, 1.3, 0.13)]:
        n = int(length * BEAT * SR)
        t = np.arange(n) / SR
        w = np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * 2 * f * t)
        e = np.exp(-t / 0.9) * (1 - np.exp(-t / 0.012))
        e *= env_ar(n, 0.0, 0.08)
        add(w * e, b * BAR + beat * BEAT, pan=0.0, gain=gain)

# ---------- pluck arpeggio ----------
PAT = [0, 2, 4, 2, 1, 3, 2, 4]
for b in range(nbars):
    chord = CHORDS[b % 4]
    for i in range(8):
        m = chord[PAT[i] % len(chord)] + 12
        f = mtof(m)
        n = int(0.55 * SR)
        t = np.arange(n) / SR
        w = np.sin(2 * np.pi * f * t) + 0.32 * np.sin(2 * np.pi * 2 * f * t) + 0.10 * np.sin(2 * np.pi * 3 * f * t)
        e = np.exp(-t / 0.16) * (1 - np.exp(-t / 0.004))
        pan = 0.38 if i % 2 == 0 else -0.38
        add(w * e, b * BAR + i * BEAT / 2, pan=pan, gain=0.055)
        # soft echo (dotted 8th)
        add(w * e, b * BAR + i * BEAT / 2 + 1.5 * BEAT, pan=-pan, gain=0.016)

# ---------- kick ----------
for b in range(nbars):
    for beat in (0, 2):
        n = int(0.32 * SR)
        t = np.arange(n) / SR
        f = 45 + 85 * np.exp(-t / 0.035)
        ph = 2 * np.pi * np.cumsum(f) / SR
        w = np.sin(ph) * np.exp(-t / 0.11)
        add(w, b * BAR + beat * BEAT, gain=0.22)

# ---------- hat (soft) ----------
for b in range(nbars):
    for i in range(8):
        if i % 2 == 1:
            n = int(0.06 * SR)
            t = np.arange(n) / SR
            noise = rng.standard_normal(n)
            hp = np.diff(noise, prepend=0.0)
            w = hp * np.exp(-t / 0.018)
            add(w, b * BAR + i * BEAT / 2, pan=0.15, gain=0.022)

# ---------- chapter whooshes + bells ----------
# scene boundaries: 7, 23, 41, 65, 84, 93 (and 0)
BOUNDS = [7.0, 23.0, 41.0, 65.0, 84.0, 93.0]
BELLS = [77, 81, 84, 86, 79, 84]
for idx, b in enumerate(BOUNDS):
    # whoosh: 1.0 s rising into the boundary, 0.25 s tail
    n = int(1.25 * SR)
    t = np.arange(n) / SR
    noise = rng.standard_normal(n)
    # smooth the noise progressively (low -> high frequency feel)
    lp = np.convolve(noise, np.ones(24) / 24, mode="same")
    mixp = np.clip(t / 1.0, 0, 1) ** 2
    w = lp * (1 - mixp) + noise * mixp * 0.6
    swell = np.where(t < 1.0, (t / 1.0) ** 2.2, np.exp(-(t - 1.0) / 0.09))
    e = swell * 0.075
    add(w * e, b - 1.0, pan=-0.25, gain=1.0)
    add(w[::-1] * 0.4 * e, b - 1.0, pan=0.25, gain=1.0)
    # bell
    f = mtof(BELLS[idx])
    nb = int(1.6 * SR)
    tb = np.arange(nb) / SR
    bw = np.sin(2 * np.pi * f * tb) + 0.5 * np.sin(2 * np.pi * 2.0 * f * tb) * np.exp(-tb / 0.25) + 0.2 * np.sin(2 * np.pi * 3.0 * f * tb)
    be = np.exp(-tb / 0.55) * (1 - np.exp(-tb / 0.004))
    add(bw * be, b, pan=0.1, gain=0.045)

# ---------- master ----------
st = np.stack([L, R], axis=1)
# gentle soft clip
st = np.tanh(st * 1.1) / 1.1
# fades
fi = int(1.2 * SR); fo = int(2.8 * SR)
env = np.ones(N)
env[:fi] = np.linspace(0, 1, fi) ** 1.5
env[-fo:] = np.linspace(1, 0, fo) ** 1.5
st *= env[:, None]
peak = np.abs(st).max()
st = st / peak * 0.86
rms = np.sqrt((st ** 2).mean())
print("peak", round(float(np.abs(st).max()), 3), "rms_db", round(20 * np.log10(rms), 1))

out = sys.argv[1] if len(sys.argv) > 1 else "audio.wav"
pcm = (np.clip(st, -1, 1) * 32767).astype(np.int16)
with wave.open(out, "w") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print("wrote", out, f"{len(pcm)/SR:.1f}s")
