"""Sound effects and mix for the 10 s Napoleon test. No music: Aiden adds that by hand.
usage: python src/videos/napoleon3d/sound.py <out.wav>
Cut times come from voice/n3d_shots.json (render.mjs shots n3d), word times from voice/voice.json."""
import json, os, sys
import numpy as np
from scipy import ndimage
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [os.path.join(HERE, "../../../templates/audio"), os.path.join(HERE, "../postmaster")]
from dsp import SR, TAU, ns, tt, rng, lp, hp, bp, modal, fades, phase, pan, st, place, widen, dbg, integrated, momentary_max, read_wav, write_wav
import instruments as I
import sfx_gen as S
from sound import boom, limiter

V, SHOTS = (json.load(open(os.path.join(HERE, "voice", f))) for f in ("voice.json", "n3d_shots.json"))
N = ns(V["length"]); C = {s["id"]: s["a"] for s in SHOTS}; r = rng(7)
W = lambda line, word: next(w["s"] for w in V["words"] if w["line"] == line and w["w"].lower() == word)


def pop(f): t = tt(.09); return fades(np.sin(phase(f * (1 + 1.6 * t / .09))) * np.exp(-t / .035), .002, .02)
def ding(f): return modal(1.1, [(f, 1, .4), (f * 1.5, .5, .25), (f * 2, .25, .15)], r)
def puff(d): t = tt(d); return bp(r.standard_normal(len(t)), 500, 5200) * np.clip(t / .06, 0, 1) * np.exp(-t * 2.4)
def inhale(d): t = tt(d); return fades(bp(r.standard_normal(len(t)), 900, 6500) * (.25 + .75 * t / d), .03, .04)
def slide(f0, f1, d): t = tt(d); p = phase(f0 * (f1 / f0) ** (t / d)); return fades((np.sin(p) + .18 * np.sin(2 * p)) * np.exp(-t * .3), .02, .06)
def swish(d): t = tt(d); return bp(r.standard_normal(len(t)), 700, 3800) * np.sin(np.pi * t / d) ** 2


def effects(v):
    """v = voice loudness; each level is relative to it"""
    x = np.zeros((2, N), np.float32); flag = W(2, "tuesday") + .12

    def ev(t, y, db, p=0.0):
        y = pan(y, p) if np.ndim(y) == 1 else y; loud = momentary_max(np.pad(y, ((0, 0), (0, max(0, ns(.45) - y.shape[1]))))); place(x, y * dbg(v + db - loud), max(0, t))
    room = st(lp(r.standard_normal(N), 260)) + .25 * S.water_bed(V["length"], r, .4)[:, :N]; x += (room * dbg(v - 27 - integrated(room))).astype(np.float32)
    ev(0, inhale(.32), -11); ev(.02, S.rattle(.3, r, 24), -15); ev(.52, widen(puff(1.0), r), -9)       # draw, crackle, cloud
    ev(1.62, pop(520), -9, .1); ev(1.66, I.glock(I.m2f(91), .8, r, 1.2), -11, .1)                        # the finger goes up: idea
    ev(C["plan"], swish(.22), -14, .3); ev(flag - .24, swish(.2), -10); ev(flag, S.hammer_hit(r, 1), -4); ev(flag, lp(boom(r), 260), -6)
    ev(flag + .03, slide(330, 290, .25), -19); ev(C["guard"] + .06, S.crickets(.5, r), -13, -.3)         # the flag quivers, then nobody speaks
    ev(4.98, pop(300), -17, .1); ev(5.16, pop(300), -17, .1)                                             # two blinks
    ev(C["oh"], pop(190), -7); ev(C["oh"] + .02, slide(420, 980, .22), -12); ev(C["oh"] + .42, pop(640), -14)  # it dawns on him
    ev(C["late"] + .1, slide(560, 200, .55), -15); ev(9.36, S.creak(.3, r, 300, 520), -13); ev(9.7, S.hammer_hit(r, 1), -11); ev(9.78, pop(240), -15)
    ev(9.46, S.rattle(.4, r, 24), -15, -.2); ev(9.52, ding(1500), -14, .2)                                # one more puff; the guard looks at us
    return x


if __name__ == "__main__":
    vo, sr = read_wav(os.path.join(HERE, "voice/voice.wav")); assert sr == SR; v = -15.5
    vo = hp(np.pad(st(vo.mean(0)), ((0, 0), (0, ns(1))))[:, :N], 75); vo = (vo * dbg(v - integrated(vo))).astype(np.float32); fx = effects(v)
    key = np.zeros(N, np.float32)
    for w in V["words"]: key[ns(max(0, w["s"] - .06)):ns(w["e"] + .08)] = 1
    fx = fx * dbg(-3 * ndimage.uniform_filter1d(key, ns(.14))).astype(np.float32); g = np.float32(dbg(-14.3 - integrated(vo + fx))); mix = limiter((vo + fx) * g); f = ns(.06); mix[:, -f:] *= np.linspace(1, 0, f)
    write_wav(sys.argv[1], mix); print("mix %.1f LUFS, voice %.1f, effects %.1f" % tuple(integrated(y) for y in (mix, vo, fx)))
