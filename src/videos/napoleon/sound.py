"""Sound effects and final mix for the Napoleon short. No music on purpose: Aiden lays that over by hand.
usage: python src/videos/napoleon/sound.py <out.wav>    (writes the mix, plus <out>_effects.wav on its own)
Cut times come from voice/nap_shots.json (render.mjs shots nap), word times from voice/voice.json, so a new voice take moves the effects too."""
import json, os, sys
import numpy as np
from scipy import ndimage, signal
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = sys.argv[1]
sys.path[:0] = [os.path.join(HERE, "../../../templates/audio"), os.path.join(HERE, "../postmaster")]
from dsp import SR, TAU, ns, tt, rng, lp, hp, bp, modal, smooth_noise, fades, phase, pan, st, place, widen, dbg, integrated, momentary_max, read_wav, write_wav
import instruments as I
import sfx_gen as S
from sound import boom, clink, engine, gull_cry, limiter, splash

VOICE, SHOTS = (json.load(open(os.path.join(HERE, "voice", f))) for f in ("voice.json", "nap_shots.json"))
DUR, WORDS, LINES = VOICE["length"], VOICE["words"], VOICE["lines"]; N = ns(DUR); CUT = {s["id"]: s["a"] for s in SHOTS}; END = {s["id"]: s["b"] for s in SHOTS}
W = lambda line, word: next(w["s"] for w in WORDS if w["line"] == line and w["w"].lower() == word)
E = lambda line: LINES[line - 1]["e"]
r = rng(12)


def slide(f0, f1, d, tau=.3):
    """cartoon slide whistle"""
    t = tt(d); p = phase(f0 * (f1 / f0) ** (t / d) * (1 + .012 * np.sin(TAU * 6 * t))); return fades((np.sin(p) + .18 * np.sin(2 * p) + .03 * r.standard_normal(len(t))) * np.exp(-t * tau), .02, .06)


def pop(f=420): t = tt(.09); return fades(np.sin(phase(f * (1 + 1.6 * t / .09))) * np.exp(-t / .035), .002, .02)
def ding(f=2350): return modal(1.1, [(f, 1, .4), (f * 1.5, .5, .25), (f * 2, .25, .15)], r)
def boing(): t = tt(.7); return fades(np.sin(phase(190 * (1 + .5 * np.exp(-t * 5)) * (1 + .22 * np.sin(TAU * 13 * t) * np.exp(-t * 4)))) * np.exp(-t * 5.5), .003, .05)
def ship_horn(d):
    """three brassy ship's horns at once, far too loud"""
    t = tt(d); y = 0
    for f in (110, 138.6, 164.8, 55): p = phase(f * (1 + .004 * smooth_noise(len(t), r, 6))); y = y + sum(np.sin(k * p + k) / k ** .75 for k in range(1, 16))
    return fades(np.tanh(lp(y, 3200) * .35), .03, .18)
def jet(d): t = tt(d); p = phase(np.interp(t, [0, .5, d], [70, 170, 190]) * (1 + .1 * np.sin(TAU * 2.6 * t))); return fades(np.tanh(sum(np.sin(k * p) / k ** .7 for k in range(1, 10)) * .8) + .5 * bp(r.standard_normal(len(t)), 700, 5000), .04, .12)
def drum(d): return np.concatenate([lp(boom(r), 200)[:ns(.13)] * (.5 + .5 * i * .13 / d) for i in range(int(d / .13))])
def sting(): """two low notes: dun dun"""; return np.concatenate([fades(sum(np.sin(TAU * f * k * tt(d)) / k ** 1.3 for f in (73.4, 77.8) for k in range(1, 9)) * np.exp(-tt(d) * 2), .01, .08) for d in (.24, .8)])
def zip_(): return widen(S.whoosh(.35, r), r)


def effects(v):
    """v = voice loudness; levels are relative to it (events: peak momentary, beds: integrated)"""
    x = np.zeros((2, N), np.float32); C = CUT

    def ev(t, y, db, p=0.0):
        y = pan(y, p) if np.ndim(y) == 1 else y; loud = momentary_max(np.pad(y, ((0, 0), (0, max(0, ns(.45) - y.shape[1]))))); place(x, y * dbg(v + db - loud), max(0, t))

    def bed(t0, t1, make, db, over=.12):
        t0, t1 = max(0, t0 - over), min(DUR, t1 + over); d = t1 - t0; y = st(make(d))[:, :ns(d)]; y = np.stack([fades(c, 2 * over, 2 * over) for c in y]); place(x, y * dbg(v + db - integrated(y)), t0)
    sea, eng = (lambda d: S.water_bed(d, r, .6)), (lambda d: engine(d, r))
    bed(0, C["20"], sea, -22); bed(C["21"], DUR, sea, -22); bed(C["20"], END["20-by"], lambda d: widen(S.bird_chirps(d, r, .5), r), -20)
    bed(0, END["1"], eng, -20); ev(.05, ding(), -13, .3); ev(.7, gull_cry(r), -17, .4)
    ev(W(2, "dumped"), widen(boom(r), r), -10); ev(C["2-most"] + .3, gull_cry(r, 2), -13, .5)
    # it washes up: a long creak, then a soft bump
    ev(C["3"], S.creak(1.5, r, 60, 130), -13, -.3); ev(C["3"] + 1.6, lp(boom(r), 500), -5); ev(C["3"] + 1.75, boing(), -11); ev(C["4"] + .05, ding(), -13, .3)
    bed(E(5) - .5, C["6"] + .1, lambda d: S.crickets(d, r), -14)
    n = W(6, "does"); ev(n - .45, slide(500, 1100, .4), -14); ev(n + .05, pop(300), -7); ev(n + .12, ding(1900), -11); ev(W(7, "promotion"), I.glock(I.m2f(84), .8, r, 1), -11); ev(W(7, "promotion") + .16, I.glock(I.m2f(91), .8, r, 1.4), -10)
    ev(C["8"] + .15, ding(2700), -11, .3); bed(C["9"], END["9"], jet, -8, .04)
    for k in range(5): ev(C["9"] + .2 + .55 * k, splash(r), -9, (-1) ** k * .5)
    ev(C["9"] + .9, gull_cry(r, 3), -11, -.4)
    bed(C["10"], END["11"], lambda d: S.bubbles(d, r, 26, 200, 900, (.02, .06)), -13); ev(E(11) + .02, clink(r), -13, .3)
    n = W(12, "conquered"); [ev(C["12"] + .15 + .16 * k, clink(r), -12, r.uniform(-.6, .6)) for k in range(5)]; ev(n + .08, S.rattle(.5, r, 40), -9); ev(n + .12, S.hurrah(r, 118, 1.0), -12, -.3); ev(n + .16, S.hurrah(r, 140, 1.0), -13, .3)
    [ev(E(13) + .08 + .12 * k, clink(r), -14, .3) for k in range(2)]
    # the chase, the button, the horn
    bed(C["14"], W(14, "so"), eng, -17); ev(C["14"] + .5, lp(boom(r), 700), -8, -.5); ev(W(14, "so") + .55, ding(1500), -12)
    b = W(14, "button") + .4; ev(b - .2, zip_(), -12); ev(b, S.hammer_hit(r, 1), -6); ev(b, pop(160), -6)
    h = E(14) + .42; ev(h + .1, ship_horn(max(.9, C["15"] - h - .15)), 3); ev(h + .15, S.oof(r, "oh", 110), -4, .4); ev(h + .2, S.oof(r, "oh", 150), -5, -.4); ev(h + .9, slide(1500, 300, .8), -3, -.4); ev(h + 1.0, splash(r, 1.6), -5, -.4); ev(h + 1.4, splash(r, 1.6), -7, -.5)
    ev(E(15) + .06, pop(700), -14); bed(C["16"], END["17"], eng, -14); ev(C["16"] + .1, widen(S.whoosh(1.1, r), r), -10); ev(W(17, "paris") - .3, modal(.7, [(3100, 1, .35), (4650, .6, .25), (6900, .3, .15)], r), -10, .3)
    # the other passenger
    ev(E(18) + .15, pop(900), -9); ev(E(18) + .5, pop(1000), -11); ev(C["19"] + .02, sting(), -6)
    at = W(20, "attacked"); [ev(at + .1 + .13 * k, pop(380 + 60 * (k % 5)), -13, r.uniform(-.7, .7)) for k in range(10)]; bed(C["20-by"], END["20-by"], lambda d: np.concatenate([drum(d), np.zeros(ns(.3))]), -7, .05); ev(C["20-by"] + .1, S.whoa(r, 170, 1.2), -9)
    [ev(C["21"] + .03 + .05 * k, pop(260 + 40 * (k % 6)), -10, r.uniform(-.8, .8)) for k in range(12)]; ev(E(21) + .1, sting(), -6)
    j = C["22"]; ev(j + .1, S.whoa(r, 180, .8), -9); ev(j + .35, slide(1300, 260, .62), -8); ev(j + .95, widen(splash(r, 1.6), r), 0); ev(j + .95, lp(boom(r), 600), -5); ev(j + 1.52, pop(520), -8); ev(j + 1.56, ding(), -12)
    [ev(C["23"] + .1 + .33 * k, pop(1300 + 200 * (k % 3)), -19, r.uniform(-.3, .3)) for k in range(int((C["24"] - C["23"]) / .33))]; ev(C["23"] + .5, gull_cry(r, 2), -16, -.4)
    ev(C["24"] + .03, ding(), -11, .3); bed(C["24"], DUR, eng, -20); ev(E(24) + .1, I.glock(I.m2f(84), .8, r, 1), -12); ev(E(24) + .26, I.glock(I.m2f(91), .8, r, 1.4), -11)
    return x


if __name__ == "__main__":
    vo, sr = read_wav(os.path.join(HERE, "voice/voice.wav")); assert sr == SR; v = -15.5
    vo = hp(np.pad(st(vo.mean(0)), ((0, 0), (0, ns(1))))[:, :N], 75); vo = (vo * dbg(v - integrated(vo))).astype(np.float32); fx = effects(v)
    key = np.zeros(N, np.float32)
    for w in WORDS: key[ns(max(0, w["s"] - .06)):ns(w["e"] + .08)] = 1
    fx = fx * dbg(-3 * ndimage.uniform_filter1d(key, ns(.14))).astype(np.float32); g = np.float32(dbg(-14.3 - integrated(vo + fx))); mix = limiter((vo + fx) * g); f = ns(.08); mix[:, -f:] *= np.linspace(1, 0, f)
    write_wav(OUT, mix); write_wav(OUT[:-4] + "_effects.wav", limiter(fx * g)); print("mix %.1f LUFS, voice %.1f, effects %.1f" % tuple(integrated(y) for y in (mix, vo, fx)))
