"""Music, sound effects and final mix for the Postmaster short; everything is synthesised, the voice is voice/voice.wav.
usage: python src/videos/postmaster/sound.py <out.wav>
Times are frames / 30 and mirror story.ts (cuts are read off the same word timings)."""
import json, os, sys
import numpy as np
from scipy import ndimage, signal
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "../../../templates/audio"))
from dsp import (SR, TAU, ns, tt, rng, lp, hp, bp, modal, colored, smooth_noise, fades, phase, pan, st, place, widen, dbg, make_ir, convolve_st,
                 read_wav, write_wav, integrated, momentary_max, true_peak, norm_to)
import instruments as I
import sfx_gen as S

DUR = 60.0
N = ns(DUR)
WORDS = json.load(open(os.path.join(HERE, "voice/words.json")))


def W(line, word, n=0):
    return round([w["s"] for w in WORDS if w["line"] == line and w["w"].lower() == word.lower()][n] * 30) / 30


F = 1 / 30
CUT = dict(dinner=W(1, "while") - 3 * F, island=W(2, "The") - 3 * F, guard=W(2, "Spain") - 3 * F, agent=W(3, "So") - 3 * F, wine=W(3, "wine") - 4 * F,
           backs=W(3, "every") - 3 * F, sneak=W(4, "Which") - 3 * F, kayak=W(5, "Commandos") - 3 * F, watch=W(5, "watchmen") - 4 * F, climb=W(6, "More") - 3 * F,
           crew=W(6, "and") - 2 * F, bow=W(7, "Just") - 3 * F, deep=W(7, "ships") - 2 * F, plunger=W(7, "So") - 3 * F, town=W(8, "The") - 3 * F, flak=W(8, "guns") - 6 * F,
           bird=W(8, "empty") - 4 * F, slide=W(9, "Meanwhile") - 3 * F, leave=W(10, "Thirty") - 3 * F, cheer=W(10, "Not") - 3 * F, storm=W(11, "The") - 3 * F,
           revolver=W(11, "Then") - 2 * F, heap=W(11, "collapses") - 9 * F, london=W(12, "And") - 3 * F, navy=W(12, "But") - 3 * F, lookout=W(12, "take") - 4 * F,
           found=W(13, "They") - 4 * F)
BOOM = round(max(w["e"] for w in WORDS if w["line"] == 7) * 30) / 30 + 5 * F
JUMP, LOOK, GUNS, FALL = W(5, "jump"), W(5, "one"), W(8, "guns"), W(11, "collapses")

# ================================================================ music
# "Neutral Waters": a tiptoeing C minor heist tune (pizzicato bass, vibes, brushes) that turns into a cafe song in the
# restaurant (C major, same tune) and a brass march when the ships get away. 116 bpm.
B = 60 / 116
CH = {"Cm": (36, [51, 55, 60]), "Ab": (32, [51, 56, 60]), "Fm": (29, [53, 56, 60]), "G7": (31, [53, 55, 59]), "C": (36, [52, 55, 60]), "F": (29, [53, 57, 60]),
      "Am": (33, [52, 57, 60]), "G": (31, [50, 55, 59]), "Eb": (39, [51, 55, 58]), "Bb": (34, [50, 53, 58])}
MINOR = ["Cm", "Cm", "Ab", "G7", "Cm", "Fm", "G7", "Cm"]
MAJOR = ["C", "Am", "F", "G", "C", "F", "G", "C"]
# (beat, length, midi) over 8 bars of 4
SNEAK = [(0, .5, 72), (.5, .5, 75), (1.5, .5, 74), (2, .5, 72), (3, .5, 67), (4, .5, 72), (4.5, .5, 75), (5.5, .5, 77), (6, 1, 79), (8, .5, 80), (8.5, .5, 79), (9.5, .5, 77), (10, .5, 75), (11, .5, 72),
         (12, .5, 74), (12.5, .5, 71), (13.5, .5, 67), (14, 1.5, 71), (16, .5, 72), (16.5, .5, 75), (17.5, .5, 74), (18, .5, 72), (19, .5, 79), (20, .5, 80), (20.5, .5, 77), (21.5, .5, 75), (22, 1, 77),
         (24, .5, 74), (24.5, .5, 77), (25, .5, 74), (25.5, .5, 71), (26, .5, 67), (27, .5, 71), (28, 1.5, 72)]
_MAJ = {75: 76, 80: 81, 68: 69, 70: 71, 63: 64}


def chord_at(bar, major):
    return CH[(MAJOR if major else MINOR)[bar % 8]]


def section(buf, t0, t1, style, bar0=0, vel=1.0, seed=1):
    """fills [t0, t1) from bar `bar0` of the tune; notes stop at the cut, tails ring a little"""
    r, major = rng(seed), style in ("cafe", "island", "march")
    out = np.zeros_like(buf)
    beats = int(np.ceil((t1 - t0) / B))
    for b in range(beats):
        t, bar, q = t0 + b * B, bar0 + b // 4, b % 4
        root, ch = chord_at(bar, major)
        if t > t1 - 0.12:
            break
        if style in ("sneak", "climb"):
            place(out, pan(I.pluck(I.m2f(root + (12 if q in (0, 3) else 7 if q == 2 else 12)), 0.9 if q == 0 else 0.6, r), -0.15), t, 0.9 if q != 1 else 0.0)
            place(out, pan(I.brush(0.5, r), 0.3), t + B / 2, 0.55)
            if q in (1, 3):
                for m in ch:
                    place(out, pan(I.pluck(I.m2f(m), 0.35, r, 0.4), 0.25), t, 0.6)
            if style == "climb":
                place(out, pan(I.snare(0.25 + 0.3 * b / max(beats, 1), r, tune=1.1), 0.1), t, 0.35); place(out, pan(I.snare(0.2, r), 0.1), t + B * .75, 0.25)
        elif style in ("cafe", "island"):
            place(out, pan(I.pluck(I.m2f(root + (12 if q == 0 else 7 if q == 2 else 12)), 0.8, r), -0.1), t, 1.0 if q in (0, 2) else 0)
            if q in (1, 3):
                for m in ch:
                    place(out, pan(I.pluck(I.m2f(m + 12), 0.5, r, 0.5, 0.8), 0.3), t, 0.55)
            place(out, pan(I.brush(0.35, r, swish=q % 2 == 1), 0.35), t, 0.5)
        elif style == "march":
            if q in (0, 2):
                place(out, pan(I.brass(I.m2f(root + (0 if q == 0 else 7) + (12 if root < 33 else 0)), B * .6, 0.7, r, "tuba"), -0.1), t, 0.5)
            else:
                for m in ch:
                    place(out, pan(I.brass(I.m2f(m), B * .35, 0.5, r, "horn"), 0.3), t, 0.22)
            for k, v in ((0, .6), (.5, .35), (.75, .3)):
                place(out, pan(I.snare(v, r), 0.12), t + k * B, 0.32)
        elif style == "alarm":
            for k in (0, .25, .5, .75):
                place(out, pan(I.snare(0.5 if k == 0 else 0.3, r), 0.1), t + k * B, 0.4)
            place(out, st(I.timpani(I.m2f(43 if q % 2 else 36), 0.7, r, 1.0)), t, 0.4)
            if q == 0:
                for m in (55, 61, 67) if bar % 2 else (55, 60, 63):
                    place(out, pan(I.brass(I.m2f(m), B * 1.4, 0.8, r, "stab"), -0.2), t, 0.25)
    if style != "alarm":
        for bt, ln, m in SNEAK:
            for rep in (0, 32):
                t = t0 + (bt + rep - 4 * bar0) * B
                if t < t0 - 1e-6 or t > t1 - 0.12:
                    continue
                mm = _MAJ.get(m, m) if major else m
                if style == "cafe":
                    place(out, pan(I.vibes(I.m2f(mm), 0.6, r, 1.0, damp=ln * B + .15), 0.1), t, 0.55); place(out, pan(I.pluck(I.m2f(mm + 12), .5, r, .4, .9), -.3), t, 0.3)
                elif style == "island":
                    place(out, pan(I.glock(I.m2f(mm + 12), 0.4, r, 0.9), 0.2), t, 0.25); place(out, pan(I.pluck(I.m2f(mm), .8, r, .8, .8), -.2), t, 0.6)
                elif style == "march":
                    place(out, pan(I.brass(I.m2f(mm), ln * B * .85, 0.75, r, "horn"), -0.15), t, 0.42); place(out, pan(I.fife(I.m2f(mm + 12), ln * B * .85, .6, r), .3), t, 0.16)
                else:
                    place(out, pan(I.vibes(I.m2f(mm), 0.6, r, 1.0, damp=ln * B + .1), 0.15), t, 0.6); place(out, pan(I.pluck(I.m2f(mm), .6, r, .5), -.25), t, 0.35)
    k, e = ns(t1), ns(0.25)
    env = np.ones(N); env[k:] = 0; a = max(0, k - ns(0.02)); env[a:a + e] = np.linspace(1, 0, len(env[a:a + e])) ** 2
    buf += vel * out * env[None, :]


def music():
    m = np.zeros((2, N)); r = rng(5)
    hit = lambda t, notes, d=.5, g=.35, kind="stab": [place(m, pan(I.brass(I.m2f(n), d, 0.9, r, kind), (i - 1) * .25), t, g) for i, n in enumerate(notes)]
    hit(0.03, (48, 55, 63), .35); place(m, st(I.timpani(65.4, .8, r)), 0.03, .5)
    section(m, 0.03, CUT["dinner"], "sneak", 0, seed=2)
    section(m, CUT["dinner"], CUT["island"], "cafe", 4, seed=3)
    section(m, CUT["island"], CUT["guard"], "island", 0, seed=4)
    section(m, CUT["guard"], CUT["agent"], "sneak", 4, .9, seed=5)
    section(m, CUT["agent"], CUT["sneak"], "cafe", 0, seed=6)
    section(m, CUT["sneak"], LOOK, "sneak", 0, seed=7)           # the tune stops dead when they are seen
    section(m, JUMP + 1.0, CUT["bow"], "climb", 0, seed=8)
    hit(CUT["bow"], (43, 49, 55), .7, .3)                         # "just one problem"
    section(m, CUT["bow"] + .9, CUT["deep"], "sneak", 7, .7, seed=9)
    place(m, I.pad([65.4, 98, 155.6], CUT["plunger"] - CUT["deep"] - .3, .5, r, .3, .5, 700), CUT["deep"], .9)
    for i, t in enumerate(np.arange(CUT["plunger"], BOOM - .25, B / 2)):  # ticking up to the bang
        place(m, pan(I.pluck(I.m2f(60 + i), .6, r, .3), .2 * (-1) ** i), t, .8)
    section(m, CUT["town"] + .1, CUT["slide"], "alarm", 0, .85, seed=10)
    section(m, CUT["slide"], CUT["leave"], "cafe", 0, seed=11)
    section(m, CUT["leave"], CUT["storm"], "march", 0, seed=12)
    section(m, W(11, "drunk") - .1, CUT["revolver"], "sneak", 4, .8, seed=13)
    hit(CUT["storm"] + W(11, "storms") - CUT["storm"], (36, 42, 48), .6, .35, "tuba")
    slide = np.concatenate([np.linspace(1500, 380, ns(.42))]); place(m, st(fades(np.sin(phase(slide)) * .5, .02, .05)), FALL - .02, .28)  # slide whistle
    for i, c in enumerate([(48, 55, 64), (50, 55, 65), (52, 60, 67)]):  # pompous little fanfare for the Admiralty
        for j, n in enumerate(c): place(m, pan(I.brass(I.m2f(n), .34 if i < 2 else 1.2, .5, r, "horn"), (j - 1) * .3), CUT["london"] + .05 + i * .42, .24)
    section(m, W(12, "no"), CUT["navy"], "sneak", 4, .6, seed=14)
    section(m, CUT["navy"], CUT["found"], "march", 4, .85, seed=15)
    end = W(13, "them") + .55
    section(m, CUT["found"], end, "march", 6, seed=16)
    hit(end, (48, 55, 64, 72), .22, .4); hit(end + B, (48, 60, 64, 72), .5, .42); place(m, st(I.cymbal(.5, r)), end + B, .25); place(m, st(I.timpani(65.4, .9, r)), end + B, .6)
    m = m + .22 * convolve_st(m, make_ir(1.1, 9))[:, :N]
    return m


# ================================================================ effects
def boom(r, d=3.2):
    t = tt(d); n = len(t)
    crack = hp(r.standard_normal(n), 900) * np.exp(-t / .03)
    body = lp(colored(n, r, 1.2), 900) * np.exp(-t / .45) * 1.1
    sub = np.sin(phase(38 + 60 * np.exp(-t / .07))) * np.exp(-t / .5) * 1.8
    debris = bp(r.standard_normal(n), 700, 5000) * np.exp(-((t - .6) / .5) ** 2) * .12 * (1 + smooth_noise(n, r, 25))
    return fades(np.tanh(1.6 * (crack + body + sub)) + debris, .0005, .4)


def shot_gun(r, size=1.0):
    t = tt(.4); return fades(np.tanh(2 * (bp(r.standard_normal(len(t)), 200, 5000) * np.exp(-t / .035) + np.sin(phase(70 + 120 * np.exp(-t / .02))) * np.exp(-t / .07) * size)), .0005, .05)


def clink(r):
    f = r.uniform(2100, 2900); return modal(.7, [(f, 1, .25), (f * 1.51, .5, .16), (f * 2.7, .3, .08)], r)


def splash(r, d=1.3):
    t = tt(d); y = bp(r.standard_normal(len(t)), 350, 6500) * (np.exp(-t / .09) + .5 * np.exp(-((t - .28) / .2) ** 2)); y += np.sin(phase(75 + 60 * np.exp(-t / .03))) * np.exp(-t / .1) * 1.2
    return fades(y + .5 * S.bubbles(d, r, 60, env=np.exp(-t / .5)), .001, .2)


def stroke(r):
    t = tt(.55); return fades(bp(r.standard_normal(len(t)), 300, 2600) * np.sin(np.pi * t / .55) ** 2 * .5 + .7 * S.bubbles(.55, r, 22, 300, 1300), .01, .1)


def engine(d, r, rate=5.0):
    t = tt(d); p = (t * rate) % 1; y = lp(colored(len(t), r, 1.0), 420) * np.exp(-p / .22) + .8 * np.sin(TAU * 62 * t) * np.exp(-p / .25); return fades(y, .08, .15)


def gull_cry(r, n=3):
    out = np.zeros(ns(.28 * n + .4))
    for i in range(n):
        d = .24; t = tt(d); f = 1150 * (1 + .5 * np.sin(np.pi * np.clip(t / d, 0, 1)) ** .7) * r.uniform(.95, 1.05); y = sum(np.sin(k * phase(f)) / k ** 1.1 for k in range(1, 5)) * np.sin(np.pi * t / d) ** .6 * (1 + .4 * np.sin(TAU * 45 * t)); a = ns(.28 * i); out[a:a + len(y)] += y
    return out


def horn(d, r, f=98):
    return I.brass(f, d, .7, r, "tuba", scoop=-60, rel=.3) + .8 * I.brass(f * 1.5, d, .6, r, "tuba", scoop=-50, rel=.3)


def murmur(d, r, k=6):
    y = np.zeros((2, ns(d)))
    for i in range(k): y += pan(S.babble(d, r, r.uniform(90, 150), r.uniform(.95, 1.1)), r.uniform(-.8, .8))
    return y


def effects(v):
    """v = voice loudness; levels are loudness relative to it (events: peak momentary, beds: integrated)"""
    x = np.zeros((2, N)); r = rng(11)
    ev = lambda t, y, db, p=0.0: place(x, norm_to(pan(y, p) if np.ndim(y) == 1 else y, v + db), t)

    def bed(t0, t1, y, db, fin=.06, fout=.1):
        y = st(y)[:, :ns(t1 - t0)]; ev_ = norm_to(np.stack([fades(c, fin, fout) for c in y]), v + db, "integrated"); place(x, ev_, t0)
    sea = lambda t0, t1, db=-21: bed(t0, t1, S.water_bed(t1 - t0, r, .6), db)
    room = lambda t0, t1, db=-19: bed(t0, t1, murmur(t1 - t0, r), db)
    C = CUT
    # hook and dinner
    sea(0, C["dinner"]); bed(0, C["dinner"], engine(C["dinner"], r), -17); ev(.35, horn(.45, r, 147), -13, -.3)
    room(C["dinner"], C["island"], -16)
    for t in (.12, .3, .75, 1.0): ev(C["dinner"] + t, clink(r), -13, r.uniform(-.6, .6))
    ev(C["dinner"] + .5, sum(np.pad(S.hurrah(r, 120 + 15 * i, 1.0), (0, 60000))[:60000] for i in range(3)), -16)
    # island
    ev(C["island"] - .12, widen(S.whoosh(.55, r), r), -11); sea(C["island"], C["agent"], -20); ev(C["island"] + .5, gull_cry(r), -16, .5); ev(C["island"] + 1.9, gull_cry(r, 2), -19, -.6)
    bed(C["guard"], C["agent"], S.flag_flutter(C["agent"] - C["guard"], r), -26)
    ev(W(2, "touch"), S.oof(r, "ugh", 88), -10, -.4)   # the guard clears his throat
    w0 = W(2, "Or") + .1; s, y = I.whistle([(w0, .22, 84, .8), (w0 + .25, .22, 88, .8), (w0 + .5, .5, 86, .8)], r); ev(s, y, -13, .35)
    # the party
    room(C["agent"], C["sneak"], -18)
    for t in (.5, 1.4, 2.3): ev(C["agent"] + t, clink(r), -15, r.uniform(-.7, .7))
    ev(C["wine"] + .1, S.bubbles(1.0, r, 38, 260, 900, (.02, .05)), -11, .3); ev(C["backs"] + .3, clink(r), -14); ev(C["backs"] + .75, clink(r), -15, .4)
    bed(W(3, "window") - .3, C["sneak"], engine(C["sneak"] - W(3, "window") + .3, r, 4.2), -20)
    # raid
    sea(C["sneak"], C["bow"], -19); bed(C["sneak"], C["kayak"], engine(C["kayak"] - C["sneak"], r, 3.6), -17); bed(C["sneak"], C["climb"], S.crickets(C["climb"] - C["sneak"], r), -28)
    for k in range(5):
        t = C["kayak"] + .15 + k * .6
        if t < C["watch"]: ev(t, stroke(r), -12, -.3 + .15 * k)
    ev(LOOK + .02, S.oof(r, "oh", 170), -8, -.35); ev(LOOK + .1, S.oof(r, "oh", 135), -9, .35)
    ev(JUMP, S.whoa(r, 175, .5), -7, -.4); ev(JUMP + .05, S.whoa(r, 140, .5), -8, .4); ev(JUMP + 14 * F, splash(r), -5, -.45); ev(JUMP + 16 * F, splash(r), -6, .45)
    for k in range(5): ev(C["climb"] + .1 + .42 * k, S.creak(.22, r, 90, 150), -15, -.3 + .15 * k)
    ev(C["crew"] + .1, S.oof(r, "oh", 150), -9, -.3); ev(C["crew"] + .22, S.oof(r, "oh", 118), -10, .3); ev(C["crew"] + .55, S.rattle(.25, r, 60), -14, .3)
    sea(C["bow"], C["deep"]); ev(C["deep"] - .55, S.chain_groan(.9, r), -13)
    d = C["plunger"] - C["deep"]; bed(C["deep"], C["plunger"], lp(colored(ns(d), r, 1.6), 300), -15); bed(C["deep"], C["plunger"], S.bubbles(d, r, 14, 250, 900, (.02, .06)), -14); ev(C["deep"] + .05, S.rattle(.6, r, 26, heavy=True), -14, -.2)
    sea(C["plunger"], C["slide"], -21); ev(BOOM - 11 * F, S.creak(.14, r, 200, 420), -9); ev(BOOM - 7 * F, S.clink(r), -9)
    ev(BOOM, widen(boom(r), r), 5.5); ev(BOOM + .75, splash(r, 1.6), -4, -.2); ev(BOOM + 1.0, S.rattle(.7, r, 22, heavy=True), -9, .3)
    # the town wakes up
    bell = modal(2.5, [(392, 1, 1.2), (784, .6, .8), (940, .5, .7), (1180, .35, .5), (1570, .2, .3)], r)
    for k in range(4): ev(C["town"] + .15 + .45 * k, bell, -14, -.4)
    for k in range(5): ev(C["town"] + .1 + .22 * k, S.oof(r, ("oh", "ow")[k % 2], r.uniform(120, 210)), -14, r.uniform(-.7, .7))
    for k in range(int((C["bird"] - GUNS) / .2) + 1): ev(GUNS + .2 * k, shot_gun(r), -4.5, .2)
    for k in range(int((C["slide"] - C["bird"]) / .2)): ev(C["bird"] + .1 + .2 * k, lp(shot_gun(r), 900), -11, .1)
    for k in range(9): ev(GUNS + .3 + .21 * k, lp(shot_gun(r, 1.6), 500), -12, r.uniform(-.8, .8))
    ev(W(8, "empty") + .12, gull_cry(r, 2), -7)
    # sliding away
    room(C["slide"], C["leave"], -19)
    for k in range(8): ev(C["slide"] + .15 + .37 * k, lp(shot_gun(r, 1.6), 260), -17, r.uniform(-.6, .6))
    ev(W(9, "right") + .1, clink(r), -12); ev(W(9, "right") + .5, clink(r), -13, -.5); ev(C["slide"] + 1.1, S.creak(.8, r, 26, 40, scale=.6), -16)
    sea(C["leave"], C["storm"]); bed(C["leave"], C["storm"], engine(C["storm"] - C["leave"], r), -17); ev(C["leave"] + .1, horn(.4, r, 147), -13, -.2)
    for k in range(4): ev(W(10, "lost") + .1 + .07 * k, S.hurrah(r, 105 + 22 * k, 1.0), -8, (k - 1.5) * .4)
    # consulate
    t = W(11, "storms"); ev(t, S.wood_crack(r), -3, -.3)
    for k in range(5): ev(t + .25 + .27 * k, S.stroll_step(r, .8), -9, -.3)
    ev(W(11, "drunk") + .32, S.oof(r, "ow", 180, .95), -9, -.2)  # hiccup
    for k in range(3): ev(W(11, "demanding") + .1 + .36 * k, S.oof(r, "ugh", 85 + 9 * k), -10, -.2)
    for dt in (0, .11): ev(W(11, "revolver") + dt - .05, modal(.12, [(1900, 1, .012), (3400, .6, .008), (900, .5, .02)], r), -6, .25)
    ev(FALL + 9 * F, S.boot(r, 1.2), -3); ev(FALL + 9 * F, S.oof(r, "oof", 84), -5, -.2)
    for k in range(4): ev(W(11, "heap") + .05 + .13 * k, I.glock(I.m2f(91 + (0, 4, 2, 7)[k]), .5, r, .6), -14, .3 * (-1) ** k)
    # London and the navy
    ev(C["london"] + .1, lp(modal(3, [(165, 1, 1.6), (330, .7, 1.1), (415, .5, .9), (660, .3, .5)], r), 1500), -13)
    ev(C["navy"] - .1, widen(S.whoosh(.5, r), r), -12); sea(C["navy"], DUR, -19); ev(C["navy"] + .25, horn(.7, r, 87), -9, -.2)
    ev(C["found"] - .1, widen(S.whoosh(.5, r), r), -12); ev(C["found"] + 1.5, gull_cry(r, 3), -15, .5)
    for k in range(3): ev(W(13, "them") + .62 + .1 * k, S.hurrah(r, 110 + 25 * k, 1.0), -11, (k - 1) * .5)
    return x


def limiter(x, ceil=-1.3):
    c, n = dbg(ceil), x.shape[1]
    pk = np.abs(signal.resample_poly(x, 4, 1, axis=-1)).max(0)[: 4 * n].reshape(n, 4).max(1)
    g = ndimage.minimum_filter1d(np.minimum(1, c / np.maximum(pk, 1e-9)), 2 * ns(.004) + 1)
    slow = g.copy(); a = np.exp(-1 / (SR * .08))
    for i in range(1, n): slow[i] = min(g[i], 1 - (1 - slow[i - 1]) * a)
    return x * ndimage.uniform_filter1d(slow, ns(.004))


if __name__ == "__main__":
    vo = st(read_wav(os.path.join(HERE, "voice/voice.wav"))[0]); vo = np.pad(vo, ((0, 0), (0, max(0, N - vo.shape[1]))))[:, :N]
    vo = hp(vo, 75); vo *= dbg(-15.5 - integrated(vo)); v = -15.5
    key = np.zeros(N)
    for w in WORDS: key[ns(max(0, w["s"] - .08)):ns(w["e"] + .12)] = 1
    key = ndimage.uniform_filter1d(key, ns(.18))
    mu = music(); mu *= dbg(v - 7.5 - integrated(mu)); mu = mu * dbg(-4.5 * key)[None, :]
    fx = effects(v); fx = fx * dbg(-2.0 * key)[None, :]
    duck = np.ones(N); a = ns(BOOM); duck[a:a + ns(1.2)] = np.linspace(.25, 1, ns(1.2)); mu *= duck
    mix = vo + mu + fx; mix = limiter(mix * dbg(-14.3 - integrated(mix)))
    mix[:, -ns(.25):] *= np.linspace(1, 0, ns(.25)) ** 1.5
    write_wav(sys.argv[1], mix)
    sp = key > .5
    print("mix %.1f LUFS, true peak %.1f dBTP, music under speech %.1f, fx under speech %.1f (voice %.1f)" % (integrated(mix), true_peak(mix), integrated(mu[:, sp]), integrated(fx[:, sp]), integrated(vo[:, sp])))
