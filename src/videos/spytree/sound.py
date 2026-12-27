"""Voice + synthesized effects + an original sneaky pizzicato score for the spy-tree short, muxed onto the picture.
Usage: python src/videos/spytree/sound.py out/spytree/picture.mp4 out/spytree/final.mp4
Hit frames repeat story.ts: change both together. voice.flac / voice.json: vidIQ stock
voice "Adam", one clip per line, all at 1.15x speed so they fit the picture."""
import json, os, subprocess, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "..", "..", "templates", "audio"))
from scipy.signal import resample_poly
from dsp import SR, ns, tt, rng, lp, hp, bp, peq, pan, st, place, make_ir, convolve_st, integrated, true_peak, norm_to, write_wav, momentary_max, dbg
from instruments import pluck, vibes, timpani, snare, pad, cymbal, brush, m2f, musicbox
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

# ---- music: one unbroken piece in D minor on a single 118 bpm grid ----
# Bar lines sit at T0 + k * BAR, so bar 14 starts with the guns and bar 17 with the sunrise. The pulse, the bass and
# the sustained strings run from the first frame to the last chord; scenes only add or change colour on top.
mu = np.zeros((2, N)); B = 60 / 118; BAR = 4 * B; T0 = F(862) - 14 * BAR
def note(m, t, g=0.6, d=0.8, p=0.0, gain=1.0): place(mu, pan(pluck(m2f(m), g, r, d), p), t, gain)
Dm, Gm, A7, Bb, FM, D, G = (38, (57, 62, 65)), (43, (58, 62, 67)), (45, (57, 61, 67)), (46, (58, 62, 65)), (41, (57, 60, 65)), (38, (57, 62, 66)), (43, (59, 62, 67))
#        pickup | hook     | trenches        | willow    | sketch, workshop     | problem, enemy | night      | sunrise | eyes, choice
CHORDS = [A7,     Dm, A7,    Dm, Gm, A7, Dm,   Bb, Gm,     A7, Dm, FM, Bb,        Gm, A7,          Dm, Bb, A7,  D, G,     Dm, A7, Dm]
bar = lambda k: T0 + k * BAR
for i, (root, ch) in enumerate(CHORDS):
    k = i - 1; last = k == 21; night = 14 <= k < 17; sun = 17 <= k < 19
    # strings: each chord fades in while the one before fades out, so the bed never drops
    place(mu, pad([m2f(m) for m in (root + 12, *ch)], BAR + (0.1 if not last else 0.6), 0.42, r, att=0.35, rel=0.55), bar(k) - 0.18, 0.62)
    if last: note(38, bar(k), 0.8, 1.6); note(26, bar(k), 0.7, 1.6); [note(m, bar(k) + 0.012 * j, 0.45, 1.4, -0.2 + 0.2 * j) for j, m in enumerate(ch)]; break
    for e in range(8):  # eighth notes, every bar the same pulse
        t = bar(k) + e * B / 2
        if e in (0, 4): note(root if e == 0 else root + (7 if root < 41 else -5), t, 0.66, 1.1)
        elif e % 2 == 0: [note(m, t + 0.006 * j, 0.27, 0.6, -0.25 + 0.25 * j) for j, m in enumerate(ch)]
        else: note(ch[(e // 2) % 3] + 12, t, 0.2, 0.5, 0.3 if e % 4 == 1 else -0.3)
        if e % 2 == 0: place(mu, pan(brush(0.28, r, 0.2), 0.3), t, 0.25)
        if night:  # drums join the same pulse
            if e in (0, 3, 6): place(mu, st(timpani(m2f(38 if root != 45 else 45), 0.5, r, 1.2)), t, 0.55)
            if e % 2: place(mu, pan(snare(0.24, r), 0.15), t, 0.4)
        if sun: place(mu, pan(musicbox(m2f(ch[(e * 2) % 3] + 12 * (1 + (e % 4 > 1))), 0.3, r), 0.25 - 0.07 * e), t, 0.5)
# one tune over the whole piece: (bar, beat, midi, length in beats)
TUNE = [(0, 0, 74, 1.5), (0, 1.5, 73, .5), (0, 2, 74, 1), (0, 3, 69, 1), (1, 0, 67, 1.5), (1, 1.5, 69, .5), (1, 2, 73, 2), (2, 0, 74, 1), (2, 1, 77, 1), (2, 2, 76, 1), (2, 3, 74, 1),
        (3, 0, 70, 1.5), (3, 1.5, 72, .5), (3, 2, 74, 2), (4, 0, 73, 1), (4, 1, 76, 1), (4, 2, 69, 2), (5, 0, 74, 1.5), (5, 1.5, 76, .5), (5, 2, 77, 1), (5, 3, 76, 1),
        (6, 0, 74, 1), (6, 1, 77, 1), (6, 2, 82, 2), (7, 0, 79, 1.5), (7, 1.5, 77, .5), (7, 2, 74, 2), (8, 0, 76, 1), (8, 1, 73, 1), (8, 2, 69, 2), (9, 0, 74, 1), (9, 1, 77, 1), (9, 2, 81, 1), (9, 3, 77, 1),
        (10, 0, 84, 1.5), (10, 1.5, 81, .5), (10, 2, 77, 2), (11, 0, 82, 1), (11, 1, 81, 1), (11, 2, 77, 2), (12, 0, 74, 1.5), (12, 1.5, 72, .5), (12, 2, 70, 2), (13, 0, 69, 1), (13, 1, 73, 1), (13, 2, 76, 2),
        (14, 0, 74, 2), (14, 2, 69, 2), (15, 0, 77, 2), (15, 2, 74, 2), (16, 0, 76, 2), (16, 2, 73, 2), (17, 0, 78, 1), (17, 1, 81, 1), (17, 2, 78, 1), (17, 3, 74, 1), (18, 0, 79, 1.5), (18, 1.5, 78, .5), (18, 2, 74, 2),
        (19, 0, 74, 1.5), (19, 1.5, 73, .5), (19, 2, 74, 1), (19, 3, 77, 1), (20, 0, 76, 1.5), (20, 1.5, 74, .5), (20, 2, 73, 2), (21, 0, 74, 2)]
for k, b, m, d in TUNE: note(m, bar(k) + b * B, 0.5, 0.5 + 0.4 * d, 0.2); place(mu, pan(vibes(m2f(m), 0.2, r, 0.8 + B * d), 0.22), bar(k) + b * B)
place(mu, st(cymbal(0.3, r)), bar(17), 0.3)
mu = lp(mu, 9000); mu += 0.25 * convolve_st(mu, make_ir(1.8, 5))[:, :N]
lev = np.sqrt(np.mean(mu ** 2, axis=0)); slow = np.sqrt(np.maximum(lp(lev ** 2, 0.35, 1), 1e-9)); mu *= (np.median(slow) / np.maximum(slow, 0.3 * np.median(slow))) ** 0.7  # even level from scene to scene
mu = norm_to(mu, -28, "integrated"); duck = 1.0  # steady under the voice: no dipping between lines

out = voice + fx * dbg(-1) + mu * duck
t = np.arange(N) / SR; out *= np.minimum(1, t / 0.01) * np.minimum(1, (DUR - t) / 0.12)
out = norm_to(out, -14, "integrated")
C = dbg(-1.8); a = np.abs(out); out = np.where(a > 0.6, np.sign(out) * (0.6 + (C - 0.6) * np.tanh((a - 0.6) / (C - 0.6))), out)
print("LUFS %.1f  true peak %.1f dB  voice over music %.1f dB  voice over effects %.1f dB" % (integrated(out), true_peak(out), integrated(voice) - integrated(mu * duck), integrated(voice) - integrated(fx)))
pic, final = sys.argv[1:3]; wav = os.path.splitext(final)[0] + ".wav"; write_wav(wav, out); write_wav(wav[:-4] + "_music.wav", mu)
if os.path.exists(pic):
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", pic, "-i", wav, "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", final], check=True)
