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
from sound import boom, clink, gull_cry, limiter, splash

VOICE, SHOTS = (json.load(open(os.path.join(HERE, "voice", f))) for f in ("voice.json", "nap_shots.json"))
DUR, WORDS, LINES = VOICE["length"], VOICE["words"], VOICE["lines"]; N = ns(DUR); CUT = {s["id"]: s["a"] for s in SHOTS}; END = {s["id"]: s["b"] for s in SHOTS}
def W(line, word): return next((w["s"] for w in WORDS if w["line"] == line and w["w"].lower() == word), None) or sys.exit(f"sound.py: no word '{word}' in script line {line}")
E = lambda line: LINES[line - 1]["e"]
r = rng(12)


def slide(f0, f1, d, tau=.3):
    """cartoon slide whistle"""
    t = tt(d); p = phase(f0 * (f1 / f0) ** (t / d) * (1 + .012 * np.sin(TAU * 6 * t))); return fades((np.sin(p) + .18 * np.sin(2 * p) + .03 * r.standard_normal(len(t))) * np.exp(-t * tau), .02, .06)


def pop(f=420): t = tt(.09); return fades(np.sin(phase(f * (1 + 1.6 * t / .09))) * np.exp(-t / .035), .002, .02)
def ding(f=2350): return modal(1.1, [(f, 1, .4), (f * 1.5, .5, .25), (f * 2, .25, .15)], r)
def boing(): t = tt(.7); return fades(np.sin(phase(190 * (1 + .5 * np.exp(-t * 5)) * (1 + .22 * np.sin(TAU * 13 * t) * np.exp(-t * 4)))) * np.exp(-t * 5.5), .003, .05)
def puff(d):
    """a long breath in, then far too much coming out"""
    t = tt(d); return bp(r.standard_normal(len(t)), 500, 5200) * np.clip(t / .06, 0, 1) * np.exp(-t * 1.6)
def inhale(d): t = tt(d); return fades(bp(r.standard_normal(len(t)), 900, 6500) * (t / d) ** 1.5 + .12 * np.sin(phase(300 + 500 * (t / d) ** 2)) * (t / d), .03, .04)
def crackle(d): return S.rattle(d, r, 24)
def wobble(d):
    """a slow, seasick synth note: how his head feels"""
    t = tt(d); return fades(sum(np.sin(phase(f * (1 + .035 * np.sin(TAU * 1.3 * t + k)))) for k, f in enumerate((220, 277.2, 329.6, 415.3))), .3, .4)
def drum(d): return np.concatenate([lp(boom(r), 200)[:ns(.13)] * (.5 + .5 * i * .13 / d) for i in range(int(d / .13))])
def sting(): """two low notes: dun dun"""; return np.concatenate([fades(sum(np.sin(TAU * f * k * tt(d)) / k ** 1.3 for f in (73.4, 77.8) for k in range(1, 9)) * np.exp(-tt(d) * 2), .01, .08) for d in (.24, .8)])


def effects(v):
    """v = voice loudness; levels are relative to it (events: peak momentary, beds: integrated)"""
    x = np.zeros((2, N), np.float32); C = CUT

    def ev(t, y, db, p=0.0):
        y = pan(y, p) if np.ndim(y) == 1 else y; loud = momentary_max(np.pad(y, ((0, 0), (0, max(0, ns(.45) - y.shape[1]))))); place(x, y * dbg(v + db - loud), max(0, t))

    def bed(t0, t1, make, db, over=.12):
        t0, t1 = max(0, t0 - over), min(DUR, t1 + over); d = t1 - t0; y = st(make(d))[:, :ns(d)]; y = np.stack([fades(c, 2 * over, 2 * over) for c in y]); place(x, y * dbg(v + db - integrated(y)), t0)
    sea = lambda d: S.water_bed(d, r, .6)
    bed(0, C["19"], sea, -22); bed(C["20"], DUR, sea, -22); bed(C["19"], END["19-by"], lambda d: widen(S.bird_chirps(d, r, .5), r), -20)
    ev(.05, puff(1.2), -14); bed(0, END["1"], wobble, -20)
    ev(W(2, "dumped"), widen(boom(r), r), -10); ev(C["2-most"] + .3, gull_cry(r, 2), -13, .5)
    # it washes up, and he notices
    ev(C["3"] + .1, splash(r, 1.6), -10); ev(C["3"] + 1.35, ding(), -9, .2); ev(C["3"] + 1.45, pop(700), -11)
    # not a flute: breath in, crackle, cloud, silence
    ev(C["4"] + .05, pop(500), -13); ev(W(4, "flute") - .1, I.glock(I.m2f(84), .8, r, 1), -13)
    e = E(5); ev(C["5"] + .1, inhale(e - C["5"] - .05), -11); ev(e - .5, crackle(.5), -15); ev(e + .05, widen(puff(1.9), r), -2); ev(e + .05, lp(boom(r), 300), -5); ev(e + .7, gull_cry(r, 3), -11, -.5)
    bed(C["6"], END["6"], wobble, -15); ev(W(6, "hat"), boing(), -12)
    ev(E(7) + .15, S.crickets(.5, r), -12); ev(C["8"] + .04, pop(260), -13); ev(C["9"] + .16, pop(200), -9); ev(C["9"] + .18, slide(400, 900, .3), -14)
    # munchies
    ev(C["10"] + .25, slide(300, 950, .55), -10); ev(E(10) - .05, ding(1900), -12)
    n = W(11, "conquered") - .12; [ev(C["11"] + .05 + .13 * k, S.rattle(.12, r, 60) if k % 2 else clink(r), -11, r.uniform(-.6, .6)) for k in range(max(1, int((n - C["11"]) / .13)))]
    ev(n, pop(180), -6); ev(n + .06, S.hurrah(r, 118, 1.0), -12, -.3); ev(n + .1, S.hurrah(r, 140, 1.0), -13, .3); ev(E(12) + .03, S.rattle(.25, r, 50), -12)
    # the plan
    ev(C["13"] + .05, lp(boom(r), 700), -11); ev(W(13, "genius"), I.glock(I.m2f(91), .8, r, 1.4), -13); ev(W(14, "tuesday") - .08, S.hammer_hit(r, 1), -7); ev(W(14, "tuesday") + .55, ding(1500), -13)
    bed(E(14) + .05, C["15"] + .2, lambda d: S.crickets(d, r), -15, .05); bed(E(15), C["16"] + .2, lambda d: S.crickets(d, r), -15, .05); ev(E(16) - .15, slide(620, 180, .6), -10)
    # paranoia: heartbeat, then the rabbit
    for k in range(int((END["18"] - C["17"]) / .62)): [ev(C["17"] + .1 + .62 * k + o, lp(boom(r), 160), g) for o, g in ((0, -8), (.17, -11))]
    ev(E(18) - .25, sting(), -8)
    at = W(19, "attacked"); [ev(at + .1 + .13 * k, pop(380 + 60 * (k % 5)), -13, r.uniform(-.7, .7)) for k in range(10)]; bed(C["19-by"], END["19-by"], lambda d: np.concatenate([drum(d), np.zeros(ns(.3))]), -8, .05); ev(C["19-by"] + .1, S.whoa(r, 170, 1.2), -11)
    [ev(C["20"] + .03 + .04 * k, pop(260 + 40 * (k % 6)), -10, r.uniform(-.8, .8)) for k in range(14)]; ev(E(20) - .05, sting(), -6)
    # the getaway: brisk footsteps promised, one squeaky step a second delivered
    ev(C["21"], widen(S.whoosh(.35, r), r), -11); [ev(C["22"] + .35 + .75 * k, S.creak(.3, r, 300, 520), -14, -.2) for k in range(4)]; ev(E(22) + .15, clink(r), -12, .5); ev(E(22) + .45, S.oof(r, "oh", 150), -13, .5)
    ev(C["23"] + .02, ding(), -10, .2); bed(C["23"], DUR, wobble, -18); ev(E(23) + .1, crackle(.35), -14); ev(E(23) + .42, widen(puff(.9), r), -8)
    return x


if __name__ == "__main__":
    vo, sr = read_wav(os.path.join(HERE, "voice/voice.wav")); assert sr == SR; v = -15.5
    vo = hp(np.pad(st(vo.mean(0)), ((0, 0), (0, ns(1))))[:, :N], 75); vo = (vo * dbg(v - integrated(vo))).astype(np.float32); fx = effects(v)
    key = np.zeros(N, np.float32)
    for w in WORDS: key[ns(max(0, w["s"] - .06)):ns(w["e"] + .08)] = 1
    fx = fx * dbg(-3 * ndimage.uniform_filter1d(key, ns(.14))).astype(np.float32); g = np.float32(dbg(-14.3 - integrated(vo + fx))); mix = limiter((vo + fx) * g); f = ns(.08); mix[:, -f:] *= np.linspace(1, 0, f)
    write_wav(OUT, mix); write_wav(OUT[:-4] + "_effects.wav", limiter(fx * g)); print("mix %.1f LUFS, voice %.1f, effects %.1f" % tuple(integrated(y) for y in (mix, vo, fx)))
