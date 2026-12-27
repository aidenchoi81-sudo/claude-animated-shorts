"""Voice + synthesized effects + an original sneaky pizzicato score for the spy-tree short, muxed onto the picture.
Usage: python src/videos/spytree/sound.py out/spytree/picture.mp4 out/spytree/final.mp4
Hit frames repeat story.ts: change both together. voice.flac / voice.json: made with the open Kokoro-82M model
(Apache 2.0), voice bm_george, speed 1.24, one clip per line."""
import json, os, subprocess, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "..", "..", "templates", "audio"))
from scipy.signal import resample_poly
from dsp import SR, ns, tt, rng, lp, hp, bp, peq, pan, st, place, make_ir, convolve_st, integrated, true_peak, norm_to, write_wav, momentary_max, dbg
from instruments import pluck, vibes, timpani, snare, snare_roll, pad, cymbal, brush, m2f, musicbox
from sfx_gen import creak, clink, whoosh, timber_tear, wood_crack, oof, bird_chirps, crickets, breeze, hammer_hit, boot, push_thump

FPS, TOTAL = 30, 1305
DUR = TOTAL / FPS; N = ns(DUR); r = rng(1916)
F = lambda f: f / FPS
PANEL, PING, DROPS, WRAP = 48, 246, [527, 541, 555, 569], [590, 598, 606, 614, 622, 632]
GUNS, CRACK, THUD, OPEN = [868, 893, 918], 976, 1034, 1138
FAR = [944, 951, 958, 966, 973, 981, 990, 998, 1007, 1016, 1024, 1033]

# ---- voice ----
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", os.path.join(HERE, "voice.flac"), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
v = np.frombuffer(raw, "<f4").astype(float); v = np.pad(v, (0, max(0, N - len(v))))[:N]
v = peq(peq(hp(v, 75), 220, 1.5, 0.9), 3400, 2.0, 0.8)
e = np.sqrt(np.maximum(lp(v ** 2, 12, 1), 1e-9)); v = v * np.minimum(1, (0.07 / np.maximum(e, 0.07)) ** 0.45)  # gentle levelling
voice = norm_to(st(v), -15.5, "integrated")

# ---- effects ----
fx = np.zeros((2, N))
def add(x, f, lufs=-22, p=0.0):
    """put a sound at frame f, its loudest moment at `lufs`"""
    x = np.asarray(x); x = pan(x, p) if x.ndim == 1 else x
    y = np.pad(x, ((0, 0), (0, max(0, ns(0.45) - x.shape[1])))); place(fx, x * dbg(lufs - momentary_max(y)), F(f))
def bed(x, a, b, lufs, fade=0.25):
    x = st(x)[:, : ns(F(b - a))]; n = x.shape[1]; k = min(ns(fade), n // 2); w = np.ones(n); w[:k] = np.linspace(0, 1, k); w[-k:] = np.linspace(1, 0, k)
    place(fx, norm_to(x, lufs, "integrated") * w, F(a))
def boom(big=1.0, dur=1.6):
    t = tt(dur); q = np.sin(2 * np.pi * np.cumsum(38 + 70 * np.exp(-t / 0.05)) / SR) * np.exp(-t / (0.32 * big))
    z = r.standard_normal(len(t)); return q * 1.2 + lp(z, 420) * np.exp(-t / 0.2) * 2.2 + bp(z, 500, 3500) * np.exp(-t / 0.035) * 0.9 * big
def pop(f0=420, dur=0.12):
    t = tt(dur); return np.sin(2 * np.pi * np.cumsum(f0 * (1 + 1.2 * t / dur)) / SR) * np.exp(-t / 0.035)

wind = lambda a, b: breeze(F(b - a) + 0.3, r, 1.0)
bed(wind(0, 107), 0, 107, -38); bed(crickets(3.6, r), 0, 107, -44)
bed(wind(107, 519), 107, 519, -39); bed(bird_chirps(9, r, 0.5), 281, 519, -41)
bed(wind(698, 862), 698, 862, -39); bed(bird_chirps(5, r, 0.6), 698, 815, -40)
bed(crickets(3, r), 822, 862, -40); bed(wind(862, 1045), 862, 1045, -37)
bed(bird_chirps(8, r, 0.7), 1045, 1181, -38); bed(wind(1181, TOTAL), 1181, TOTAL, -38); bed(crickets(4.5, r), 1181, TOTAL, -43)
add(creak(0.55, r, 60, 120), PANEL - 3, -25, -0.3); add(whoosh(0.5, r, 0.2), PANEL, -26, -0.4)
add(whoosh(0.7, r, 0.35), 104, -27); add(boom(0.6, 1.2), 140, -35, 0.4); add(boom(0.5, 1.2), 176, -36, -0.5)
add(whoosh(0.4, r, 0.2, 500, 1800), 212, -30)
z = tt(0.28); add(bp(r.standard_normal(len(z)), 2500, 9000) * np.exp(-((z - 0.14) / 0.045) ** 2), PING - 5, -27, 0.5)
z = tt(0.9); add(sum(a * np.sin(2 * np.pi * q * z) * np.exp(-z / d) for q, a, d in [(1870, 1, .3), (4210, .6, .16), (6900, .35, .08), (930, .4, .1)]), PING, -20)
add(oof(r, "oh"), PING + 3, -26); add(clink(r, 1500, 0.2), 276, -30, 0.3)
add(whoosh(0.8, r, 0.3), 278, -29); add(creak(0.5, r, 90, 150), 380, -29); add(creak(0.4, r, 130, 90), 399, -30)
for i, f in enumerate([410, 411, 412, 414, 416]): add(pop(300 + 60 * i), f, -29, [0, -.3, .3, -.6, .6][i])
for i in range(16):  # pencil on paper
    f = 448 + i * 4.4; d = 0.07 + 0.05 * r.random(); q = tt(d); add(bp(r.standard_normal(len(q)), 1800, 6500) * np.sin(np.pi * q / d) ** 0.7, f, -37 if f < 488 else -33, 0.15)
add(whoosh(0.35, r, 0.2, 900, 4000), 517, -29)
for i, f in enumerate(DROPS):
    q = tt(1.1); add(sum(a * np.sin(2 * np.pi * (h * (1 + 0.05 * i)) * q) * np.exp(-q / d) for h, a, d in [(196, 1, .35), (523, .8, .28), (1130, .5, .18), (2470, .3, .09)]) + lp(r.standard_normal(len(q)), 300) * np.exp(-q / 0.05) * 4, f, -22)
for i, f in enumerate(WRAP): add(boot(r, 0.8), f, -26, 0.2 * (-1) ** i); add(pop(260 + 45 * i), f, -29)
for f in range(588, 648, 8): add(brush(0.5, r, 0.24, True), f, -36, -0.4)
add(pop(520, 0.18)[::-1], 662, -28)
add(whoosh(0.5, r, 0.4), 676, -27)
q = tt(0.32)  # crow
for f in (729, 739): add(bp(np.sign(np.sin(2 * np.pi * np.cumsum(560 - 260 * q) / SR)) * (0.6 + 0.4 * r.random(len(q))), 700, 2600) * np.sin(np.pi * q / 0.32) ** 0.6, f, -31, 0.35)
add(whoosh(1.0, r, 0.6, 150, 700), 828, -32)
for f in GUNS: add(boom(1.5, 2.4), f, -14.5, -0.15); add(clink(r, 1700, 0.25), f + 9, -31, 0.3)
for i, f in enumerate(FAR): add(lp(boom(1.1, 1.6), 500), f, -26 if i % 3 else -23.5, 0.7 * np.sin(i * 2.4))
for i in range(7):  # saw strokes
    q = tt(0.17); add(bp(r.standard_normal(len(q)) * (0.55 + 0.45 * np.sign(np.sin(2 * np.pi * (88 if i % 2 else 72) * q))), 900, 5200) * np.sin(np.pi * q / 0.17) ** 0.5, 940 + i * 5.07, -28, 0.25 * (-1) ** i)
add(timber_tear(r, 0.8), CRACK - 2, -21, 0.1); add(wood_crack(r), CRACK + 23, -18, 0.4)
add(creak(0.9, r, 40, 100), 1006, -26); add(boom(0.9, 1.2), THUD, -18); add(push_thump(r), THUD, -22)
add(whoosh(1.2, r, 0.7, 250, 1200), 1108, -30)
add(creak(0.3, r, 150, 260), OPEN - 1, -26); add(pop(330, 0.16), OPEN + 2, -24)
for f, p in ((1150, 0), (1153, -.35), (1160, .35), (1171, 0)): add(pop(700 if p else 480, 0.07), f, -30, p)
for i, f in enumerate((1251, 1265)): add(pop(380 + 90 * i, 0.16), f, -26, -0.4 + 0.8 * i)
fx += 0.12 * convolve_st(fx, make_ir(1.1, 3))[:, :N]

# ---- music: D minor, 112 bpm, eighth-note pizzicato with holes for the jokes ----
mu = np.zeros((2, N)); B = 60 / 112
def note(m, t, g=0.6, d=0.8, p=0.0, fn=pluck): place(mu, pan(fn(m2f(m), g, r, d), p), t, 1.0)
def groove(t0, t1, bars, mel=None, vel=0.55):
    """bass on 1 and 3, off-beat chord plucks, optional tune (beat, midi)"""
    k = 0
    while t0 + k * B / 2 < t1 - 0.05:
        t = t0 + k * B / 2; root, ch = bars[(k // 8) % len(bars)]; s = k % 8
        if s in (0, 4): note(root if s == 0 else root + 7 - 12 * (root > 40), t, vel * 1.15, 0.9)
        elif s % 2 == 0 or s == 7: [note(m, t + 0.006 * i, vel * 0.42, 0.35, -0.25 + 0.25 * i) for i, m in enumerate(ch)]
        if s in (2, 6): place(mu, pan(brush(0.3, r, 0.2), 0.3), t, 0.25)
        k += 1
    for b, m in mel or []:
        if t0 + b * B < t1 - 0.1: note(m, t0 + b * B, vel * 0.95, 0.7, 0.2); place(mu, pan(vibes(m2f(m), 0.22, r, 1.0), 0.25), t0 + b * B)
Dm, Gm, A7, Bb = (38, (57, 62, 65)), (43, (58, 62, 67)), (45, (57, 61, 67)), (46, (58, 62, 65))
tune = [(0, 74), (0.5, 77), (1, 76), (1.5, 74), (2.5, 69), (4, 70), (4.5, 74), (5, 73), (5.5, 70), (6.5, 69), (8, 74), (8.5, 77), (9, 81), (9.5, 80), (10, 81), (11, 77), (12, 76), (12.5, 73), (13, 69)]
groove(0.0, F(104), [Dm, A7], [(0, 74), (0.5, 73), (1, 74), (2, 69), (3, 65), (4, 64)])
groove(F(107), F(243), [Dm, Gm, A7], tune[:11])
groove(F(281), F(408), [Bb, Gm, A7], [(0, 74), (1, 77), (2, 82), (3, 81), (4, 79), (4.5, 77), (5, 74), (6, 73)])
note(33, F(411), 0.9, 1.6); note(32, F(429), 0.8, 1.4)
groove(F(446), F(655), [Dm, Gm, Bb, A7], tune, 0.6)
for i, m in enumerate((62, 61, 60, 59)): note(m, F(664) + i * 0.14, 0.75, 0.5)
place(mu, pad([m2f(m) for m in (50, 57, 65)], F(120), 0.35, r), F(700), 0.5)
groove(F(700), F(824), [Dm, Bb], [(0, 74), (1.5, 73), (2, 74), (4, 77), (5.5, 76), (6, 74)], 0.42)
place(mu, pad([m2f(m) for m in (38, 45, 50, 53)], F(200), 0.5, r), F(832), 0.7)
t = F(862); k = 0
while t < F(1030):  # night work: drums under a rising bass
    root = [38, 38, 41, 43, 45, 46][min(5, int((t - F(862)) / 0.95))]
    if k % 4 == 0: place(mu, st(timpani(m2f(root), 0.7, r, 1.2)), t, 0.8)
    note(root + 12, t, 0.6, 0.3, -0.2); note(root + (19 if k % 2 else 24), t, 0.35, 0.25, 0.25)
    if k % 2: place(mu, pan(snare(0.28, r), 0.15), t, 0.5)
    t += B / 2; k += 1
for q, a in snare_roll(F(1000), F(1033), 0.1, 0.5, r): place(mu, pan(snare(a, r, buzz=True), 0.1), q, 0.5)
place(mu, st(cymbal(0.45, r)), F(THUD), 0.4)
place(mu, pad([m2f(m) for m in (50, 57, 62, 66)], F(70), 0.45, r), F(1046), 0.8)
for i, m in enumerate((62, 66, 69, 74, 78, 81)): place(mu, pan(musicbox(m2f(m), 0.4, r), 0.1 * i - 0.3), F(1050) + i * B / 2, 0.7)
place(mu, pad([m2f(m) for m in (38, 44, 50)], F(62), 0.4, r, trem=lambda q: 0.6 + 0.4 * np.sin(2 * np.pi * 7 * q)), F(1116), 0.7)
for f, m in ((1140, 80), (1153, 74), (1160, 75)): note(m, F(f), 0.7, 0.6)
groove(F(1181), F(1290), [Dm, A7], tune[:9])
mu = lp(mu, 9000); mu += 0.2 * convolve_st(mu, make_ir(1.4, 5))[:, :N]
mu = norm_to(mu, -24.5, "integrated")
lev = np.sqrt(np.maximum(lp(np.abs(voice[0]), 3, 1), 0)); duck = 1 - 0.45 * np.clip(lev / 0.22, 0, 1)

out = voice + fx * dbg(-1) + mu * duck
t = np.arange(N) / SR; out *= np.minimum(1, t / 0.01) * np.minimum(1, (DUR - t) / 0.12)
out = norm_to(out, -14, "integrated")
C = dbg(-1.8); a = np.abs(out); out = np.where(a > 0.6, np.sign(out) * (0.6 + (C - 0.6) * np.tanh((a - 0.6) / (C - 0.6))), out)
print("LUFS %.1f  true peak %.1f dB  voice over music %.1f dB  voice over effects %.1f dB" % (integrated(out), true_peak(out), integrated(voice) - integrated(mu * duck), integrated(voice) - integrated(fx)))
pic, final = sys.argv[1:3]; wav = os.path.splitext(final)[0] + ".wav"; write_wav(wav, out)
if os.path.exists(pic):
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", pic, "-i", wav, "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", final], check=True)
