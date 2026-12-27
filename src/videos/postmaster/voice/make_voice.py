"""Narration: one Kokoro take per script line, joined with set pauses, then force-aligned to word times.
Usage: python make_voice.py <folder with kokoro-v1.0.onnx and voices-v1.0.bin>   (pip install kokoro-onnx pocketsphinx soundfile scipy)
Models: https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0
Writes voice.wav (48 kHz mono) and words.json ([{w, s, e, line}], seconds)."""
import json, pathlib, re, sys
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
from kokoro_onnx import Kokoro
from pocketsphinx import Decoder

HERE = pathlib.Path(__file__).parent
SPEED, SR = 1.33, 48000
MAX_PAUSE = 0.18  # pauses inside a line are cut to this (seconds)
LEAD = 0.1  # the voice starts a few frames in
GAP = {2: 0.25, 7: 1.15, 9: 0.25, 10: 0.35, 12: 0.5, 13: 0.2}  # pause after a line; line 7 leaves room for the explosion
DEFAULT_GAP = 0.14

def tighten(a, sr):
    """shorten silences inside a take to MAX_PAUSE"""
    n = sr // 100; e = np.array([np.abs(a[k:k + n]).max() for k in range(0, len(a), n)]) < 0.012
    keep, run = [], 0
    for k, quiet in enumerate(e):
        run = run + 1 if quiet else 0
        if run <= MAX_PAUSE * 100: keep.append(a[k * n:(k + 1) * n])
    return np.concatenate(keep)

models = pathlib.Path(sys.argv[1])
lines = re.findall(r"^\d+\. (.+)$", (HERE.parent / "SCRIPT.md").read_text(), re.M)
tts = Kokoro(str(models / "kokoro-v1.0.onnx"), str(models / "voices-v1.0.bin"))
dec = Decoder(samprate=16000, loglevel="FATAL")
SPOKEN = {"1942": "nineteen forty two"}
out, words, t = [np.zeros(int(LEAD * SR))], [], LEAD
for i, line in enumerate(lines, 1):
    a, sr = tts.create(line, voice="bm_george", speed=SPEED, lang="en-gb")
    loud = np.flatnonzero(np.abs(a) > 0.012)
    a = a[max(0, loud[0] - int(0.02 * sr)): loud[-1] + int(0.06 * sr)]
    a = tighten(a, sr)
    toks = re.findall(r"[A-Za-z0-9']+", line)
    spoken = [(k, w) for k, tok in enumerate(toks) for w in SPOKEN.get(tok, tok).lower().split()]
    pcm = (np.clip(np.pad(resample_poly(a, 2, 3), (0, 4800)), -1, 1) * 32767).astype(np.int16).tobytes()
    for _, w in spoken:
        if dec.lookup_word(w) is None: sys.exit(f"line {i}: '{w}' is not in the pronunciation dictionary; add how it is spoken to SPOKEN")
    dec.set_align_text(" ".join(w for _, w in spoken))
    dec.start_utt(); dec.process_raw(pcm, full_utt=True); dec.end_utt()
    segs = [s for s in dec.seg() if not s.word.startswith("<") and not s.word.startswith("[")]
    if len(segs) != len(spoken): sys.exit(f"line {i}: {len(segs)} of {len(spoken)} words aligned, so the timings would be wrong; nothing was written")
    for k, tok in enumerate(toks):
        own = [s for s, (kk, _) in zip(segs, spoken) if kk == k]
        if own: words.append({"w": tok, "s": round(t + own[0].start_frame / 100, 3), "e": round(t + (own[-1].end_frame + 1) / 100, 3), "line": i})
    b = resample_poly(a, 2, 1); g = GAP.get(i, DEFAULT_GAP)
    out += [b, np.zeros(int(g * SR))]; t += (len(b) + int(g * SR)) / SR
v = np.concatenate(out); v *= 0.89 / np.abs(v).max()
sf.write(HERE / "voice.wav", v, SR, subtype="PCM_16")
(HERE / "words.json").write_text("[\n" + ",\n".join(json.dumps(w) for w in words) + "\n]\n")
print("length", round(t, 2), "words", len(words))
