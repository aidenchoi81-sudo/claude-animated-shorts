"""Sound for the raincoat scene, synthesised from scratch and muxed onto the rendered picture.
usage: python src/videos/raincoat/sound.py <picture.mp4> <final.mp4>
Timing constants mirror story.ts: change them together."""
import os, subprocess, sys
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../templates/audio"))
from dsp import SR, bp, convolve_st, hp, lp, make_ir, norm_to, ns, pan, rng, true_peak, tt, write_wav

FPS, TOTAL, CYCLE, SPLASH = 30, 255, 26, 178
SHOTS = [0, 84, 168, 195]
DUR = TOTAL / FPS
N = ns(DUR)
r = rng(7)
mix = np.zeros((2, N))


def add(x, t, gain=1.0, p=0.0):
    x = pan(x, p) if x.ndim == 1 else x
    i = ns(t); j = max(0, -i); n = min(x.shape[1] - j, N - max(i, 0))
    if n > 0: mix[:, max(i, 0):max(i, 0) + n] += gain * x[:, j:j + n]


def env(n, a, d):
    t = np.arange(n) / SR
    return np.minimum(1, t / a) * np.exp(-t / d)


# ---- rain: soft hiss, a lower wash and thousands of separate drops ----
noise = r.standard_normal((2, N))
add(bp(noise, 1800, 9000) * 0.046 + bp(r.standard_normal((2, N)), 250, 900) * 0.030, 0)
for _ in range(620):
    d = 0.012 + 0.03 * r.random(); f0 = 900 + 3800 * r.random() ** 1.6; t = tt(d)
    add(np.sin(2 * np.pi * (f0 * t + 0.25 * f0 * t * t / d)) * np.exp(-t / (d * 0.28)), r.random() * DUR, 0.012 + 0.03 * r.random() ** 3, r.random() * 1.6 - 0.8)
# drops tapping the hood, closer in the tight shots
for _ in range(90):
    t0 = r.random() * DUR; k = 1.0 if t0 * FPS > SHOTS[1] else 0.5; n = ns(0.03)
    add(bp(r.standard_normal(n), 500, 1900) * env(n, 0.0006, 0.007), t0, 0.10 * k * (0.4 + 0.6 * r.random()), 0.3 * r.random() - 0.15)

# ---- a car on the wet road during the first shot ----
n = ns(4.4); t = np.arange(n) / SR
add(bp(r.standard_normal(n), 350, 2400) * np.exp(-((t - 2.5) / 0.95) ** 2) * 0.10 + lp(r.standard_normal(n), 130) * np.exp(-((t - 2.5) / 1.1) ** 2) * 0.35, 0, 1.0, -0.5)


# ---- rubber boots on wet slabs, one per step, on the drawn contact frames ----
def step(wet, seed):
    q = rng(seed); n = ns(0.22)
    heel = np.sin(2 * np.pi * (78 * tt(0.22) + 26 * 0.02 * (1 - np.exp(-tt(0.22) / 0.02)))) * env(n, 0.002, 0.035)
    slap = bp(q.standard_normal(n), 500, 2600) * env(n, 0.001, 0.018)
    squish = np.pad(bp(q.standard_normal(n), 1200, 5200) * env(n, 0.02, 0.05), (ns(0.018), 0))[:n]
    return 0.55 * heel + 0.4 * slap + wet * 0.22 * squish


for k in range(-14, 7):
    f = SPLASH + k * CYCLE / 2
    if 0 <= f < TOTAL and k != 0:
        shot = max(i for i, a in enumerate(SHOTS) if f >= a)
        g = [0.22 + 0.24 * f / 84, 0.5, 0.62, 0.5 - 0.2 * (f - 195) / 60][shot]
        add(step(0.8 + 0.5 * r.random(), 100 + k), f / FPS, g * (1 if k % 2 else 0.9), 0.06 if k % 2 else -0.06)

# ---- the puddle ----
n = ns(1.1); t = np.arange(n) / SR
body = bp(r.standard_normal((2, n)), 300, 3200) * np.minimum(1, t / 0.006) * np.exp(-t / 0.13)
spray = hp(r.standard_normal((2, n)), 2800) * np.minimum(1, t / 0.05) * np.exp(-t / 0.2)
add(body * 0.62 + spray * 0.16, SPLASH / FPS)
m = ns(0.3); add(np.sin(2 * np.pi * np.cumsum(150 * np.exp(-np.arange(m) / SR / 0.09) + 42) / SR) * env(m, 0.002, 0.08), SPLASH / FPS, 0.6)
for i in range(26):
    d = 0.05 + 0.05 * r.random(); f0 = 420 + 1500 * r.random(); u = tt(d)
    add(np.sin(2 * np.pi * (f0 * u + 1.1 * f0 * u * u / d / 2)) * np.exp(-u / (d * 0.3)), SPLASH / FPS + 0.08 + 0.62 * r.random() ** 1.3, 0.07 + 0.07 * r.random(), 1.2 * r.random() - 0.6)

# ---- music: a small mellow electric-piano figure that brightens after the splash ----
music = np.zeros((2, N))


def key(midi, t0, dur, g, p=0.0):
    f = 440 * 2 ** ((midi - 69) / 12); q = tt(dur)
    x = np.sin(2 * np.pi * f * q + 1.3 * np.exp(-q / 0.25) * np.sin(2 * np.pi * f * q)) + 0.16 * np.sin(2 * np.pi * 4 * f * q) * np.exp(-q / 0.12)
    x *= np.minimum(1, q / 0.004) * np.exp(-q / (0.55 * dur)) * np.minimum(1, (dur - q) / 0.06)
    y = pan(x, p); i = ns(t0); k = min(y.shape[1], N - i)
    if k > 0: music[:, i:i + k] += g * y[:, :k]


beat = CYCLE / 2 / FPS  # one beat per footstep
t0 = (SPLASH % (CYCLE / 2)) / FPS
# 13 beats lead to the splash; Dm9 | Bbmaj7 | Gm(add9) | (rest) | Fadd9 on the splash
for b, notes in [(0, (50, 60, 64, 65)), (4, (46, 57, 62, 65)), (8, (43, 58, 62, 69)), (13, (41, 57, 60, 67)), (17, (46, 58, 62, 69))]:
    for i, m_ in enumerate(notes): key(m_, t0 + b * beat + 0.012 * i, 4.2 * beat, 0.10 if i else 0.15, -0.2 + 0.13 * i)
for b, m_ in [(1, 69), (2, 72), (3, 69), (5, 74), (6, 72), (7, 69), (9, 70), (10, 69), (11, 65), (14, 72), (14.5, 74), (15, 77), (16, 79), (17, 81), (18, 77)]:
    key(m_, t0 + b * beat, 1.6 * beat, 0.085, 0.25)
music = lp(music, 5200)
music = music + 0.22 * convolve_st(music, make_ir(1.6, 5))[:, :N]

room = convolve_st(mix, make_ir(0.7, 3))[:, :N]
out = mix + 0.10 * room + 0.62 * music
t = np.arange(N) / SR
out *= np.minimum(1, t / 0.12) * np.minimum(1, (DUR - t) / 0.45)
out = norm_to(out, -16, "integrated")
out = np.tanh(out / 0.84) * 0.84  # soft ceiling
print("true peak", true_peak(out))
pic, final = sys.argv[1:3]
wav = os.path.splitext(final)[0] + ".wav"
write_wav(wav, out)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", pic, "-i", wav, "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", final], check=True)
