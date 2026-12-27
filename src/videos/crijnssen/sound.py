"""Music, sound effects and final mix for both Crijnssen videos; everything is synthesised, the voice is voice/<name>.wav.
usage: python src/videos/crijnssen/sound.py <short|long> <out.wav> [music|effects]
With the third word only that layer is made and kept as <out>_<layer>.npy, so both can run side by side; the mix picks up kept layers.
Cut times come from voice/<name>_shots.json (node render.mjs shots <name>), word times from voice/<name>.json, so a new voice take
moves the music sections and the effects along with the picture."""
import json, os, sys
import numpy as np
from scipy import ndimage, signal
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "../../../templates/audio")); sys.path.insert(0, os.path.join(HERE, "../postmaster"))
from dsp import SR, TAU, ns, tt, rng, lp, hp, bp, modal, colored, smooth_noise, fades, phase, pan, st, place, widen, dbg, make_ir, convolve_st, read_wav, write_wav, integrated, momentary_max
import instruments as I
import sfx_gen as S
from sound import boom, clink, engine, gull_cry, horn, murmur, shot_gun, splash, stroke  # the Postmaster short's effects

NAME, OUT = sys.argv[1], sys.argv[2]
VOICE, SHOTS = (json.load(open(os.path.join(HERE, f"voice/{NAME}{x}.json"))) for x in ("", "_shots"))
DUR, WORDS, LINES = VOICE["length"], VOICE["words"], VOICE["lines"]
N, CUT, END = ns(DUR), {s["id"]: s["a"] for s in SHOTS}, {s["id"]: s["b"] for s in SHOTS}


def W(line, word, n=0):
    return [w["s"] for w in WORDS if w["line"] == line and w["w"].lower() == word.lower()][n]


# ================================================================ music
# One unbroken piece on a single beat grid. Plucked pulse, bass and strings run from the first frame to the last chord. A section
# only changes the chords, the tune and what plays on top, always on a bar line.
CH = {"Cm": (36, [51, 55, 60]), "Ab": (32, [51, 56, 60]), "Fm": (29, [53, 56, 60]), "G7": (31, [53, 55, 59]), "Eb": (39, [51, 55, 58]), "Bb": (34, [50, 53, 58]),
      "C": (36, [52, 55, 60]), "F": (41, [53, 57, 60]), "G": (31, [50, 55, 59]), "Am": (33, [52, 57, 60]), "Dm": (38, [50, 53, 57])}
MINOR, MAJOR = {0, 2, 3, 5, 7, 8, 10}, {0, 2, 4, 5, 7, 9, 11}
# mood: chords for 8 bars, scale, the tune's shape (one height per note), its rhythm over two bars, what plays on top
MOODS = {
    "sneak": ("Cm Cm Ab G7 Cm Fm G7 Cm", MINOR, [72, 74, 75, 72, 67, 68, 71, 72], [(0, .5), (1, .5), (1.5, .5), (2, 1), (4, .5), (5, .5), (5.5, .5), (6, 1.5)], "vibes"),
    "dark": ("Cm Ab Fm G7 Cm Eb Fm G7", MINOR, [67, 70, 72, 75, 74, 71], [(0, 1.5), (2, 1), (3, 1), (4, 1.5), (6, 1), (7, 1)], "vibes horn drums"),
    "jaunty": ("Eb Bb Cm Ab Eb Ab Bb Eb", MINOR, [70, 75, 74, 72, 70, 67, 68, 70], [(0, .5), (.5, .5), (1.5, .5), (2, 1), (4, .5), (4.5, .5), (5.5, .5), (6, 1)], "vibes tuba"),
    "curious": ("Fm Bb Eb Ab Fm G7 Cm Cm", MINOR, [72, 77, 75, 74, 70, 72, 68], [(0, 1), (1.5, .5), (2, 1.5), (4, 1), (5, .5), (5.5, .5), (6, 1.5)], "vibes box"),
    "warm": ("Ab Eb Fm Cm Ab Eb Bb Bb", MINOR, [72, 75, 77, 75, 70], [(0, 1.5), (1.5, .5), (2, 2), (4, 2), (6, 2)], "vibes horn box"),
    "run": ("Cm Cm Fm Fm Ab Bb G7 G7", MINOR, [72, 75, 74, 72, 77, 75, 74], [(0, .5), (.5, .5), (1.5, .5), (2, 1), (4, .5), (4.5, .5), (6, 1.5)], "vibes drums"),
    "sad": ("Cm Fm Cm G7 Ab Eb Fm G7", MINOR, [75, 74, 72, 68, 67], [(0, 2), (2, 1), (3, 1), (4, 2), (6, 2)], "vibes horn"),
    "beach": ("C F C G C F G C", MAJOR, [76, 79, 77, 76, 72, 74, 76, 79], [(0, .5), (.5, .5), (1.5, .5), (2.5, .5), (4, .5), (4.5, .5), (5.5, .5), (6.5, .5)], "vibes box tuba"),
    "march": ("C G Am F C F G C", MAJOR, [72, 76, 79, 81, 79, 76, 74], [(0, 1.5), (1.5, .5), (2, 1), (3, 1), (4, 1.5), (5.5, .5), (6, 2)], "vibes horn tuba snare"),
    "glow": ("F C Dm Am F C G C", MAJOR, [77, 76, 72, 74, 79], [(0, 2), (2, 1), (3, 1), (4, 2), (6, 2)], "vibes horn box"),
}
if NAME == "short":
    BPM, PLAN = 116, [(0, "sneak"), (CUT["2"], "dark"), (CUT["3-So"], "curious"), (CUT["5"], "run"), (CUT["6-And"], "dark"), (CUT["7"], "sneak")]
else:
    BPM, PLAN = 108, [(0, "sneak"), (CUT["3"], "run"), (CUT["5"], "sneak"), (CUT["7"], "dark"), (CUT["14"], "jaunty"), (CUT["19-And"], "run"), (CUT["21"], "curious"), (CUT["25"], "jaunty"),
                      (CUT["28"], "sneak"), (CUT["30"], "warm"), (CUT["33"], "jaunty"), (CUT["34"], "run"), (CUT["35"], "sad"), (CUT["38"], "sneak"), (CUT["45"], "run"), (CUT["48"], "sad"), (CUT["51"], "dark"),
                      (CUT["53"], "warm"), (CUT["54"], "curious"), (CUT["56"], "run"), (CUT["59"], "glow"), (CUT["60"], "beach"), (CUT["66"], "sneak"), (CUT["69"], "curious"), (CUT["70"], "beach"), (CUT["72"], "march"),
                      (CUT["78"], "jaunty"), (CUT["81"], "run"), (CUT["82"], "warm"), (CUT["84"], "sad"), (CUT["85"], "warm"), (CUT["86"], "glow"), (CUT["89"], "march")]
BARS = round(DUR * BPM / 240); BAR = DUR / BARS; B = BAR / 4  # a whole number of bars, so the last chord lands on the last bar


def tune(mood, chords, scale):
    """an 8-bar melody: a two-bar idea, answered, lifted, brought home; strong beats sit on chord notes"""
    shape, rhythm = MOODS[mood][2:4]; out = []
    for part, lift in enumerate((0, -2, 3, 0)):
        for i, ((b, ln), h) in enumerate(zip(rhythm, shape)):
            beat = part * 8 + b; root, ch = CH[chords[int(beat // 4)]]; tones = {n % 12 for n in ch}; want = h + lift
            if part == 3 and i == len(rhythm) - 1: want, tones = 72, {CH[chords[-1]][0] % 12}  # home
            pool = tones if b % 2 == 0 or ln >= 1 else scale
            out.append((beat, ln, min((n for n in range(60, 87) if n % 12 in pool), key=lambda n: (abs(n - want), n))))
    return out


def music():
    m, r, cache = np.zeros((2, N + ns(4)), np.float32), rng(5), {}

    def play(key, make, t, g, p=0.0):  # two takes of every note, so repeats don't sound pasted
        k = (*key, int(r.integers(2)))
        if k not in cache: cache[k] = make().astype(np.float32)
        x = cache[k]; place(m, pan(x, p) if x.ndim == 1 else x, t, g)
    pluck = lambda n, t, v, d, p, g=1.0: play(("pl", n, v, d), lambda: I.pluck(I.m2f(n), v, r, d), t, g, p)
    starts = list({int(round(t / BAR)): mood for t, mood in PLAN}.items())  # two moods in one bar: the later one plays
    sect = [max((s for s in starts if s[0] <= k), key=lambda s: s[0]) for k in range(BARS)]
    for k, (k0, mood) in enumerate(sect):
        chords, scale, *_ , parts = MOODS[mood]; chords = chords.split(); i = (k - k0) % 8; last = k == BARS - 1
        nxt = sect[k + 1][0] if k + 1 < BARS else None
        name = chords[i]
        if last: name = "C" if scale is MAJOR else "Cm"
        root, ch = CH[name]; t0 = k * BAR; bass = root + 12 if root < 36 else root
        chord = (bass + 12 if bass < 41 else bass, *ch)
        play(("pad", name), lambda: I.pad([I.m2f(n) for n in chord], BAR + .1, .42, r, .35, .55), max(0, t0 - .18), .62)  # chords overlap: the bed never drops
        if last:
            for q, n in enumerate((36, 48, *ch, 72)): pluck(n, t0 + .012 * q, .75, 1.7, -.3 + .12 * q, .8)
            play(("tim", 0), lambda: I.timpani(65.4, .8, r), t0, .5); play(("cym",), lambda: I.cymbal(.4, r), t0, .2); break
        for e in range(8):
            t = t0 + e * B / 2
            if e in (0, 4): pluck(bass if e == 0 else bass + (7 if bass < 40 else -5), t, .7, 1.1, -.1)
            elif e % 2 == 0: [pluck(n, t + .006 * q, .3, .6, -.25 + .25 * q) for q, n in enumerate(ch)]
            else: pluck(ch[(e // 2) % 3] + 12, t, .22, .5, .3 if e % 4 == 1 else -.3)
            if e % 2 == 0: play(("br",), lambda: I.brush(.35, r), t, .3, .3)
            if "drums" in parts:
                if e in (0, 3, 6): n = 43 if name == "G7" else 36; play(("tim", n), lambda: I.timpani(I.m2f(n), .5, r, 1.2), t, .36)
                if e % 2: play(("sn",), lambda: I.snare(.24, r), t, .24, .15)
            if "snare" in parts and e in (2, 5, 6): play(("sn2",), lambda: I.snare(.3, r), t, .26, .15)
            if "tuba" in parts:
                if e in (0, 4): n = bass if e == 0 else bass + (7 if bass < 40 else -5); play(("tu", n), lambda: I.brass(I.m2f(n), B * .7, .55, r, "tuba"), t, .26, -.1)
                if e in (2, 6):
                    for n in ch: play(("hs", n), lambda: I.brass(I.m2f(n), B * .4, .4, r, "horn"), t, .08, .3)
        # the tune plays for eight bars and rests for eight, so eleven minutes of it doesn't wear thin
        if i == 0 and (k - k0) % 16 == 0:
            for b, ln, n in tune(mood, chords, scale):
                t = t0 + b * B; kk = k + int(b // 4)
                if kk >= BARS - 1 or sect[kk] != (k0, mood): break
                pluck(n, t, .5, round(.5 + .25 * ln, 2), -.2, .7); play(("vb", n, ln), lambda: I.vibes(I.m2f(n), .55, r, 1.0, damp=ln * B + .2), t, .46, .15)
                if "horn" in parts: play(("ho", n, ln), lambda: I.brass(I.m2f(n - 12), ln * B * .9, .5, r, "horn"), t, .15, -.15)
                if "box" in parts: play(("bx", n), lambda: I.musicbox(I.m2f(n + 12), .3, r), t, .32, .3)
    ir, step = make_ir(1.6, 9), ns(45)
    dry = m.copy()
    for a in range(0, m.shape[1], step):  # reverb in pieces, tails overlap
        x = np.pad(lp(dry[:, a:a + step], 9000), ((0, 0), (0, ir.shape[1]))); wet = .22 * convolve_st(x, ir); e = min(m.shape[1], a + wet.shape[1]); m[:, a:e] += wet[:, :e - a]
    m = lp(m[:, :N], 9000).astype(np.float32); h = 480
    p = (m[:, :N // h * h] ** 2).mean(0).reshape(-1, h).mean(1); slow = np.sqrt(np.maximum(ndimage.gaussian_filter1d(p, 70), 1e-9)); mid = np.median(slow)
    g = (mid / np.maximum(slow, .3 * mid)) ** .75; return m * np.interp(np.arange(N) / h, np.arange(len(g)) + .5, g).astype(np.float32)  # an even level from scene to scene


# ================================================================ effects
def rustle(r, d=.7):
    t = tt(d); return fades(bp(r.standard_normal(len(t)), 1800, 8000) * (.35 + np.abs(smooth_noise(len(t), r, 22))) * np.sin(np.pi * t / d) ** .7, .01, .08)


def plane(d, r):
    """radial engine passing: a buzz that swells and drops a little in pitch"""
    t = tt(d); u = t / d; f = 92 * (1.05 - .1 / (1 + np.exp(-(u - .5) * 9))); p = phase(f + 1.2 * smooth_noise(len(t), r, 9))
    y = sum(np.sin(k * p + k * k) / k ** .8 for k in range(1, 12)) + .5 * bp(r.standard_normal(len(t)), 300, 1800) * (1 + np.sin(p))
    return fades(lp(y, 1500) * np.exp(-((u - .5) / .33) ** 2), .1, .2)


def morse(code):
    out, u = [], .062
    for c in code: d = u if c == "." else 3 * u; out += [fades(np.sin(TAU * 720 * tt(d)), .004, .006), np.zeros(ns(u))]
    return np.concatenate(out)


def monkey(r):
    out = np.zeros(ns(1.2))
    for i, (a, d, f) in enumerate([(0, .11, 620), (.17, .11, 700), (.34, .12, 780), (.52, .2, 1150), (.78, .22, 1000)]):
        t = tt(d); y = sum(np.sin(k * phase(f * r.uniform(.96, 1.04) * (1 + .35 * np.sin(np.pi * t / d)))) / k ** 1.4 for k in range(1, 5)) * np.sin(np.pi * t / d) ** .5; j = ns(a); out[j:j + len(y)] += y
    return out


bell = lambda r, f=520, d=2.2: modal(d, [(f, 1, 1.0), (f * 2, .6, .7), (f * 2.4, .5, .5), (f * 3, .35, .4), (f * 4, .2, .25)], r)
ding = lambda r: modal(.8, [(2350, 1, .3), (3520, .5, .2), (4700, .25, .12)], r)
stamp = lambda r: S.boot(r, 1.1)


def effects(v):
    """v = voice loudness; levels are loudness relative to it (events: peak momentary, beds: integrated)"""
    x, r, C = np.zeros((2, N), np.float32), rng(11), CUT

    def ev(t, y, db, p=0.0):
        y = pan(y, p) if np.ndim(y) == 1 else y; loud = momentary_max(np.pad(y, ((0, 0), (0, max(0, ns(.45) - y.shape[1]))))); place(x, y * dbg(v + db - loud), t)

    def bed(t0, t1, make, db, over=.2):  # beds overlap across a cut, so a cut never opens a hole
        t0, t1 = max(0, t0 - over), min(DUR, t1 + over); d = t1 - t0; y = st(make(d))[:, :ns(d)]; y = np.stack([fades(c, 2 * over, 2 * over) for c in y]); place(x, y * dbg(v + db - integrated(y)), t0)
    for a in np.arange(0, DUR, 40): bed(a, min(DUR, a + 40), lambda d: S.water_bed(d, r, .4), -25, .5)  # quiet water under everything
    sea, eng, room, bugs = (lambda d: S.water_bed(d, r, .6)), (lambda d: engine(d, r)), (lambda d: murmur(d, r)), (lambda d: S.crickets(d, r))
    birds = lambda d: widen(S.bird_chirps(d, r, .35), r)
    drone = lambda t0, t1, db=-13, p=0: bed(t0, t1, lambda d: pan(plane(d, r), p), db)
    leaves = lambda t, n=2, db=-13: [ev(t + .28 * i, rustle(r), db - i, r.uniform(-.6, .6)) for i in range(n)]
    cheers = lambda t, k=4, db=-11: [ev(t + .08 * i, S.hurrah(r, 105 + 22 * i, 1.0), db, (i - (k - 1) / 2) * .4) for i in range(k)]
    night = {"short": {"4-By", "6-And", "7", "7-sail"}, "long": {"29", "38", "50", "51", "52", "53", "56", "58", "58-Somewhere", "66", "84-And"}}[NAME]
    # background of each place; neighbouring shots in the same place share one bed
    i = 0
    while i < len(SHOTS):
        j = i
        while j + 1 < len(SHOTS) and (SHOTS[j + 1]["place"], SHOTS[j + 1]["id"] in night) == (SHOTS[i]["place"], SHOTS[i]["id"] in night): j += 1
        a, b, pl, dark = SHOTS[i]["a"], SHOTS[j]["b"], SHOTS[i]["place"], SHOTS[i]["id"] in night
        for kind, mk, db in {"arch": [("sea", sea, -21)] + ([] if dark else [("birds", birds, -27)]), "sea": [("sea", sea, -19)], "dock": [("sea", sea, -22), ("room", room, -27)], "ger": [("sea", sea, -21)], "mus": [("sea", sea, -22), ("birds", birds, -27)],
                             "engine": [("eng", eng, -12)], "sky": [("wind", lambda d: S.breeze(d, r), -20)], "galley": [("room", room, -24)], "ward": [("sea", sea, -25), ("room", room, -26)], "office": [("room", room, -26)]}.get(pl, []): bed(a, b, mk, db)
        if dark and pl != "engine": bed(a, b, bugs, -31)
        i = j + 1
    if NAME == "short":
        drone(0, C["2"], -11, .2); ev(W(1, "warship") + .1, horn(.45, r, 98), -12); leaves(C["1-And"] + .5)
        drone(C["2"], C["3"], -14); [ev(C["2"] + .5 + .5 * k, lp(boom(r), 400), -15, r.uniform(-.6, .6)) for k in range(3)]
        bed(C["3"], C["3-So"], eng, -18); ev(W(3, "strange"), I.glock(I.m2f(88), .6, r, 1), -12); ev(W(3, "strange") + .12, I.glock(I.m2f(95), .6, r, 1), -13)
        for k in range(6): ev(C["4"] + .15 + .42 * k, rustle(r), -11, r.uniform(-.7, .7))
        for k in range(3): ev(C["4"] + .35 + .7 * k, S.wood_crack(r), -14, r.uniform(-.5, .5))
        ev(C["4-By"] + .3, gull_cry(r, 2), -17, .4); n = W(4, "By", 1); ev(n - .5, widen(S.whoosh(.9, r), r), -11); bed(n, END["4-By"], eng, -17)
        s = W(5, "spots"); drone(C["5"] + .6, END["5-That"], -11, -.1); ev(s, horn(.35, r, 147), -10); ev(s + .3, horn(.35, r, 147), -10)
        bed(C["6"], END["6"], eng, -18); o = W(6, "only"); ev(o, lp(boom(r), 900), -4, -.3); ev(o + .5, lp(boom(r), 900), -4, .3)
        bed(C["7"], DUR, eng, -19); ev(W(7, "Tap") if any(w["line"] == 7 and w["w"].lower() == "tap" for w in WORDS) else C["7-sail"], ding(r), -13); leaves(C["7-sail"] + .5, 1, -16)
        return x
    # ---- long
    ev(.4, gull_cry(r), -16, .4); ev(C["2-crew"] + .8, S.oof(r, "ugh", 100), -13); leaves(C["2-three"] + .2); drone(C["3"], END["3"], -17); ev(C["3-Four"] + .3, horn(.6, r, 98), -13, -.3); ev(W(3, "escape"), horn(.5, r, 110), -14, .3)
    for w in ("never", "other"): ev(W(4, w), stamp(r), -11)
    ev(W(4, "only"), ding(r), -12); t = W(5, "strange"); ev(t, I.glock(I.m2f(88), .6, r, 1), -12); ev(t + .12, I.glock(I.m2f(95), .6, r, 1), -13); bed(C["6"], END["6"], eng, -19)
    drone(C["7"], END["7"], -14); [ev(C["7"] + .5 + .8 * k, lp(boom(r), 400), -13, r.uniform(-.7, .7)) for k in range(4)]
    [ev(W(8, "oil") + .15 * k, clink(r), -13, r.uniform(-.5, .5)) for k in range(4)]; ev(W(9, "Balikpapan") + .1, stamp(r), -9); ev(W(9, "Sumatra") + .1, stamp(r), -9); drone(C["9"], END["9"], -18)
    bed(C["10"], END["10-all"], eng, -18); ev(C["10"] + .3, horn(.9, r, 82), -11)
    for t, p in ((.9, -.6), (1.6, .3), (2.2, 0), (2.6, -.8), (3.2, .5), (3.9, -.3), (4.6, .4)): ev(C["11"] + t - .25, lp(boom(r), 700), -9, p); ev(C["11"] + t, splash(r, 1.6), -9, p)
    ev(C["12"] + .1, boom(r), -5); bed(C["12"], END["12"], lambda d: S.bubbles(d, r, 14, 200, 900, (.02, .06)), -20); [ev(C["12"] + 1.2 + 2.1 * k, S.chain_groan(1.2, r), -15, (-.4, .4, 0)[k]) for k in range(3)]
    drone(C["13"], END["13"], -17); ev(W(14, "Abraham"), horn(.5, r, 98), -13); ev(C["14-day"] + .9, clink(r), -11); ev(W(15, "shorter") - .1, widen(S.whoosh(1.2, r, .5), r), -8)
    [ev(W(16, "bicycle") + d, ding(r), -10, .3) for d in (0, .22)]; bed(C["16"], END["16"], eng, -19); s = W(17, "sky"); [ev(s + .14 * k, shot_gun(r), -9, .2) for k in range(6)]; drone(s - 1.5, END["17"], -16)
    bed(C["18"], END["18"], eng, -16); ev(C["18"] + 1.2, lp(boom(r), 700), -10, .5)
    code = {"K": "-.-", "P": ".--.", "X": "-..-"}
    for ln in (19, 34):
        for q in code: ev(W(ln, q) - .05, morse(code[q]), -13, .25)
    ev(W(34, "K") - 1.6, S.rattle(.4, r, 30), -18, .2); drone(C["20"], END["20"], -17); drone(C["22"] + .3, END["22"], -14); [ev(W(22, w), stamp(r), -13) for w in ("grey", "straight", "wake")]; drone(C["23"], END["24"], -13)
    for k in range(6): ev(C["25"] + .3 + .62 * k, bp(r.standard_normal(ns(.4)), 900, 4200) * np.sin(np.pi * tt(.4) / .4) ** 2, -16, -.3 + .1 * k)
    leaves(C["26"] + .4, 3); [ev(C["26-Then"] + .3 + .6 * k, S.wood_crack(r), -12, r.uniform(-.6, .6)) for k in range(4)]; [leaves(W(27, "Leaves", k), 2, -11) for k in range(3)]; leaves(W(27, "gone") - .3, 2, -13)
    ev(C["28"] + 1.2, gull_cry(r, 2), -14, .4); ev(C["28"] + 5, gull_cry(r, 2), -15, -.4); bed(C["29"] + 1.5, END["29"], eng, -19)
    bed(C["30"], END["30"], room, -21); [ev(C["31"] + .4 + .36 * k, S.stroll_step(r, .6), -14, -.5 + .07 * k) for k in range(12)]; [ev(W(33, "Monkeys") + d, monkey(r), -12, p) for d, p in ((.2, -.3), (2.0, .4))]
    b = C["35-sinks"]; ev(b, widen(boom(r), r), 2); ev(b + .3, splash(r, 1.6), -6, -.3); ev(b + .8, S.rattle(.7, r, 22, heavy=True), -11, .3); ev(C["36"] + 1.0, stamp(r), -9); bed(C["36-Remember"], END["36-Remember"], lambda d: S.bubbles(d, r, 10, 200, 900, (.02, .06)), -21)
    bed(C["38"], END["38"], eng, -19); [ev(C["39"] + .6 + 1.3 * k, S.creak(.3, r, 80, 160), -17, (-1) ** k * .4) for k in range(6)]; bed(C["40"], C["41"], eng, -21)
    ev(W(41, "sees") + .3, S.oof(r, "oh", 120), -13); ev(C["43"] + .3, splash(r), -12, .5); ev(C["43"] + .1, S.chain_groan(.8, r), -14, .5); leaves(C["43"] + 1.6, 3); drone(C["45"], END["47"], -10); s = W(46, "spots"); ev(s, horn(.3, r, 147), -11); ev(s + .35, horn(.3, r, 147), -11)
    [ev(W(48, "boiler") + .7 * k, hp(r.standard_normal(ns(.6)), 2500) * np.exp(-tt(.6) / .2), -15, -.2) for k in range(3)]; [ev(C["49"] + .5 + 1.2 * k, S.bubbles(1.1, r, 30, 200, 900, (.02, .06)), -13, .4) for k in range(5)]; ev(C["49"] + 1, S.chain_groan(1.2, r), -14, .4)
    leaves(C["50"] + .4, 3); bed(C["51"], END["52"], eng, -19); ev(W(51, "Arashio") - .2, horn(1.0, r, 73), -10, -.4)
    for k in range(4): ev(C["52"] + .2 + .7 * k, lp(boom(r), 1200), -5, -.4)
    ev(C["52"] + .9, splash(r, 1.6), -9, .4); ev(C["52"] + 1.6, splash(r, 1.6), -9, -.3); g = W(52, "goes"); ev(g - .25, boom(r), 0); ev(g + 1, S.chain_groan(1.4, r), -13); bed(g + .5, END["52"], lambda d: S.bubbles(d, r, 18, 200, 900, (.02, .06)), -18)
    bed(C["53"], END["53"], eng, -21); leaves(C["54-By"] + .6, 3); ev(W(54, "picky") - .1, S.oof(r, "ugh", 95), -12); leaves(C["55"] + .5, 3, -14); bed(C["56"], END["57"], eng, -18); bed(C["58"], END["58-Somewhere"], eng, -20); ev(W(58, "turn") if any(w["line"] == 58 and w["w"].lower() == "turn" for w in WORDS) else C["58-Somewhere"], horn(.8, r, 73), -15, .5)
    ev(C["59"] + .8, gull_cry(r), -15, -.3); ev(C["60"] + .4, S.chain_groan(.7, r), -14, .4); ev(C["60"] + 1.0, splash(r), -11, .4); [ev(C["61"] + .2 + .75 * k, stroke(r), -12, -.3 + .15 * k) for k in range(4)]
    cheers(W(63, "No", 1) - .05, 3, -14); [ev(C["64"] + .2 + .75 * k, stroke(r), -13, -.3 + .15 * k) for k in range(4)]; drone(C["65"], END["65"], -14); bed(C["66"], END["66"], eng, -19); ev(W(67, "slows"), S.creak(.6, r, 60, 160), -14); leaves(C["69"] + .5, 3)
    [ev(C["70"] + .8 + .8 * k, splash(r), -10, r.uniform(-.7, .7)) for k in range(6)]; leaves(C["70"] + .3, 3); [ev(C["71"] + .5 + 1.0 * k, splash(r), -12, r.uniform(-.7, .7)) for k in range(4)]; cheers(W(71, "ship") - .3); bed(C["71"], END["73"], eng, -19)
    ev(W(72, "Australia"), gull_cry(r), -13, .4); [ev(W(73, "past") + .9 * k, stamp(r), -13) for k in range(2)]; ev(C["74"] + .3, horn(1.1, r, 98), -9, -.2); cheers(C["74"] + 1.8); ev(W(74, "Geraldton"), gull_cry(r), -15, .5); cheers(W(75, "Hurrah") - .05, 5, -8); ev(C["76"] + .8, horn(.7, r, 98), -14)
    [ev(W(77, "free") + d, monkey(r), -11, p) for d, p in ((-3.2, -.3), (-.2, .3), (.7, -.3))]; bed(C["78"], END["78"], eng, -19); [ev(C["79"] + .5 + .4 * k, S.hammer_hit(r, .5), -13) for k in range(3)]; ev(W(80, "Rita"), S.whistle(r) if hasattr(S, "whistle") else ding(r), -13)
    for k in range(4): ev(C["81"] + 1.6 + .95 * k, lp(boom(r), 500), -3, -.4); ev(C["81"] + 1.8 + .95 * k, splash(r, 1.6), -9, -.4)
    b = W(81, "But"); ev(b, S.rattle(.6, r, 40), -10); ev(b + .5, S.rattle(.5, r, 60), -12, .3); ev(C["82"] + .4, S.applause(2.4, r), -14); ev(W(83, "three"), modal(1.6, [(210, 1, .5), (530, .7, .4), (1240, .5, .25), (2300, .3, .15)], r), -9); ev(W(83, "threw"), S.hammer_hit(r, 1), -10)
    leaves(C["85"] + .6, 2, -16); ev(C["86"] + .6, gull_cry(r), -14, .5); ev(C["86"] + 3, bell(r), -17, -.4); cheers(W(87, "hundred") + .3, 3, -15); ev(C["88"] + 2.5, gull_cry(r, 2), -17, -.4); leaves(C["89"] + .8, 2, -16); ev(W(89, "Tell"), ding(r), -14)
    return x


def limiter(x, ceil=-1.3):
    """1 ms steps, looks ahead 4 ms, recovers in 80 ms"""
    c, h, n = dbg(ceil), 48, x.shape[1]; k = int(np.ceil(n / h)); pk = np.zeros(k)
    for a in range(0, n, ns(20)):  # oversampled peaks, in pieces
        y = np.abs(signal.resample_poly(x[:, a:a + ns(20)], 4, 1, axis=-1)).max(0); y = np.pad(y, (0, -len(y) % (4 * h))).reshape(-1, 4 * h).max(1); pk[a // h:a // h + len(y)] = np.maximum(pk[a // h:a // h + len(y)], y[:k - a // h])
    g = ndimage.minimum_filter1d(np.minimum(1, c / np.maximum(pk, 1e-9)), 9); slow = g.copy(); f = np.exp(-1 / 80)
    for i in range(1, k): slow[i] = min(g[i], 1 - (1 - slow[i - 1]) * f)
    return x * np.interp(np.arange(n) / h, np.arange(k) + .5, ndimage.uniform_filter1d(slow, 5)).astype(np.float32)


if __name__ == "__main__":
    def layer(name, make):
        path = f"{OUT[:-4]}_{name}.npy"
        if len(sys.argv) > 3:
            if sys.argv[3] == name: np.save(path, make())
            return None
        return np.load(path) if os.path.exists(path) else make()
    mu, fx = layer("music", music), layer("effects", lambda: effects(-15.5))
    if len(sys.argv) > 3: sys.exit()
    vo, sr = read_wav(os.path.join(HERE, f"voice/{NAME}.wav"))
    if sr != SR: vo = signal.resample_poly(vo, SR, sr, axis=-1)
    vo = st(vo.mean(0)); vo = hp(np.pad(vo, ((0, 0), (0, max(0, N - vo.shape[1]))))[:, :N], 75); v = -15.5; vo = (vo * dbg(v - integrated(vo))).astype(np.float32)
    key = np.zeros(N, np.float32)
    for w in WORDS: key[ns(max(0, w["s"] - .08)):ns(w["e"] + .12)] = 1
    key = ndimage.uniform_filter1d(key, ns(.18))
    mu *= np.float32(dbg(v - 12.5 - integrated(mu)))  # steady under the voice: no dipping between lines
    fx = fx * dbg(-2.5 * key).astype(np.float32)
    mix = vo + mu + fx; mix = limiter(mix * np.float32(dbg(-14.3 - integrated(mix))))
    f = ns(.6 if NAME == "long" else .25); mix[:, -f:] *= np.linspace(1, 0, f) ** 1.5
    write_wav(OUT, mix); write_wav(OUT[:-4] + "_music.wav", mu)
    sec = lambda y: [round(integrated(y[:, a:a + ns(30)]), 1) for a in range(0, N - ns(10), ns(30))]
    print("bars", BARS, "bpm %.1f" % (60 / B), "mix %.1f LUFS, voice %.1f, music %.1f, effects %.1f" % tuple(integrated(y) for y in (mix, vo, mu, fx))); print("music by 30 s:", sec(mu))
