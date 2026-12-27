"""Voices for the Napoleon short: one take per script line, joined with set pauses, then aligned to word times.
Usage: python make_voice.py [--takes]   (needs ffmpeg; pip install kokoro-onnx pocketsphinx soundfile scipy)
The narrator is lines/NN.mp3 (if both exist the mp3 wins, so delete it to use a wav), the vidIQ stock voice "Adam"; Bonaparte is "Guillaume", a French one (14 credits each).
The guard is lines/NN.wav.
--takes records every line without an mp3 with the free Kokoro voices (KOKORO = folder with kokoro-v1.0.onnx and voices-v1.0.bin).
To swap a voice, put your own take at lines/NN.wav or lines/NN.mp3 and run it again without --takes.
Writes voice.wav (48 kHz mono) and voice.json ({length, lines: [{s, e, text, who}], words: [{w, s, e, line}]}, seconds)."""
import json, os, pathlib, re, subprocess, sys
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
from pocketsphinx import Decoder

HERE, SR = pathlib.Path(__file__).parent, 48000
LINES = re.findall(r"^\d+\. ([NBG]): (.+)$", (HERE.parent / "SCRIPT.md").read_text(), re.M)
VOICE = {"N": ("am_michael", 1.22), "B": ("im_nicola", 1.0), "G": ("bm_george", 1.0)}
SLOW = {4: .85, 6: .78, 7: .9, 8: .85, 9: 1.05, 12: .85, 14: .85, 16: .8, 18: .85, 21: .9}
# seconds of silence after a line: room for the cloud and the stares
GAP = {1: .3, 2: .25, 3: .45, 4: .3, 5: 1.7, 6: .45, 7: .55, 8: .5, 9: .5, 10: .2, 11: .2, 12: .45, 13: .2, 14: .7, 15: .5, 16: .5, 17: .25, 18: .5, 19: .2, 20: .6, 21: .15, 22: 1.3}
MP3_SPEED = {"N": 1.28, "B": 1.0}  # the narrator takes are read slowly
LEAD, TAIL, MAX_PAUSE = .1, .9, {"N": .22, "B": .4, "G": .22}  # Bonaparte keeps his dramatic pauses
SPOKEN = {"1815": "eighteen fifteen"}
ARPA = {"waterloo": "W AO T ER L UW", "napoleon": "N AH P OW L IY AH N", "yart": "Y AA R T", "munchies": "M AH N CH IY Z", "buffet": "B AH F EY", "yacht": "Y AA T", "jet": "JH EH T"}


def french(p):
    """a hammy accent: z for th, throaty r, no h, long i"""
    for a, b in (("ð", "z"), ("θ", "s"), ("ɹ", "ʁ"), ("h", ""), ("ʌ", "ɔ"), ("ɪ", "i"), ("ɐ", "a"), ("pˈæʁis", "paʁˈi"), ("æ", "a")): p = p.replace(a, b)
    return p


def record():
    from kokoro_onnx import Kokoro
    d = pathlib.Path(os.environ["KOKORO"]); k = Kokoro(str(d / "kokoro-v1.0.onnx"), str(d / "voices-v1.0.bin"))
    for i, (who, text) in enumerate(LINES, 1):
        if (HERE / "lines" / f"{i:02d}.mp3").exists(): continue
        p = k.tokenizer.phonemize(" ".join(SPOKEN.get(w.strip(".,"), w.strip(".,")) + w[len(w.rstrip(".,")):] for w in text.split()), "en-gb" if who == "G" else "en-us").replace("bˈʌfeɪ", "bəfˈeɪ")
        if who == "B": p = french(p)
        x, sr = k.create(p, voice=VOICE[who][0], speed=VOICE[who][1] * SLOW.get(i, 1), is_phonemes=True)
        sf.write(HERE / "lines" / f"{i:02d}.wav", x, sr); print(i, who, p, round(len(x) / sr, 2), flush=True)


def load(i, who):
    path = next(q for q in (HERE / "lines" / f"{i:02d}.{x}" for x in ("mp3", "wav")) if q.exists())
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-af", f"atempo={MP3_SPEED[who] if path.suffix == '.mp3' else 1}", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    a = np.frombuffer(raw, "<f4").astype(float)
    if not a.any(): sys.exit(f"line {i}: {path.name} is empty or silent")
    a = a / np.abs(a).max() * .89; loud = np.flatnonzero(np.abs(a) > .012); a = a[max(0, loud[0] - 960):loud[-1] + 2880]
    n = SR // 100; quiet = [np.abs(a[k:k + n]).max() < .012 for k in range(0, len(a), n)]; keep, run = [], 0  # shorten long silences
    for k, q in enumerate(quiet):
        run = run + 1 if q else 0
        if run <= MAX_PAUSE[who] * 100: keep.append(a[k * n:(k + 1) * n])
    return np.concatenate(keep)


if "--takes" in sys.argv: record()
dec = Decoder(samprate=16000, loglevel="FATAL")
for w, p in ARPA.items():
    if dec.lookup_word(w) is None: dec.add_word(w, p, True)
out, words, rows, t = [np.zeros(int(LEAD * SR))], [], [], LEAD
for i, (who, text) in enumerate(LINES, 1):
    a = load(i, who); toks = re.findall(r"[A-Za-z0-9']+", text); spoken = [(k, w) for k, tok in enumerate(toks) for w in SPOKEN.get(tok, tok).lower().split()]
    missing = [w for _, w in spoken if dec.lookup_word(w) is None]
    if missing: sys.exit(f"line {i}: add {missing} to ARPA")
    pcm = (np.clip(np.pad(resample_poly(a, 1, 3), (0, 4800)), -1, 1) * 32767).astype(np.int16).tobytes(); span = []
    try:
        dec.set_align_text(" ".join(w for _, w in spoken)); dec.start_utt(); dec.process_raw(pcm, full_utt=True); dec.end_utt()
        span = [(s.start_frame / 100, (s.end_frame + 1) / 100) for s in dec.seg() if s.word[0] not in "<["]
    except (RuntimeError, TypeError): pass
    if len(span) != len(spoken):
        print(f"line {i}: timed by word length"); c = np.cumsum([0] + [len(w) + 1.5 for _, w in spoken]); c = c / c[-1] * len(a) / SR; span = list(zip(c[:-1], c[1:]))
    for k, tok in enumerate(toks):
        own = [s for s, (kk, _) in zip(span, spoken) if kk == k]; words.append({"w": tok, "s": round(float(t + own[0][0]), 2), "e": round(float(t + own[-1][1]), 2), "line": i})
    rows.append({"s": round(t, 3), "e": round(t + len(a) / SR, 3), "text": text, "who": who}); gap = np.zeros(int((TAIL if i == len(LINES) else GAP.get(i, .2)) * SR)); out += [a, gap]; t += (len(a) + len(gap)) / SR
v = np.concatenate(out); sf.write(HERE / "voice.wav", v, SR, subtype="PCM_16"); J = lambda x: ",\n".join(json.dumps(r, ensure_ascii=False) for r in x)
(HERE / "voice.json").write_text(f'{{"length": {round(len(v) / SR, 3)},\n"lines": [\n{J(rows)}\n],\n"words": [\n{J(words)}\n]}}\n')
print("length", round(len(v) / SR, 2), "words", len(words))
for r in rows: print(r["s"], r["e"], r["who"], r["text"])
