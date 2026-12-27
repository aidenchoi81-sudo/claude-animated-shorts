"""Narration: one recorded take per script line, sped up, joined with set pauses, then force-aligned to word times.
Usage: python make_voice.py   (needs ffmpeg; pip install pocketsphinx soundfile scipy)
Takes: lines/NN.mp3, the vidIQ stock voice "Adam" (the spy tree short's narrator), one file per numbered line of SCRIPT.md.
Writes voice.wav (48 kHz mono) and words.json ([{w, s, e, line}], seconds)."""
import json, pathlib, re, subprocess, sys
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
from pocketsphinx import Decoder

HERE = pathlib.Path(__file__).parent
SPEED, SR = 1.28, 48000
MAX_PAUSE = 0.12  # pauses inside a line are cut to this (seconds)
LEAD = 0.1  # the voice starts a few frames in
GAP = {7: 1.2}  # pause after a line; line 7 leaves room for the explosion
DEFAULT_GAP = 0.12

def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-af", f"aresample={SR},atempo={SPEED}", "-ac", "1", "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, "<f4").astype(float)

def tighten(a):
    """shorten silences inside a take to MAX_PAUSE, with a 5 ms fade on both sides of each cut"""
    n, k5 = SR // 100, SR // 200
    quiet = np.array([np.abs(a[k:k + n]).max() for k in range(0, len(a), n)]) < 0.012
    parts, start, run = [], 0, 0
    for k, q in enumerate(np.append(quiet, False)):
        if q: run += 1; continue
        if run > MAX_PAUSE * 100:  # keep half the allowed pause on each side
            half = int(MAX_PAUSE * 50) * n
            parts.append(a[start:(k - run) * n + half]); start = k * n - half
        run = 0
    parts.append(a[start:])
    for i, p in enumerate(parts):
        p = parts[i] = p.copy()
        if i: p[:k5] *= np.linspace(0, 1, k5)
        if i < len(parts) - 1: p[-k5:] *= np.linspace(1, 0, k5)
    return np.concatenate(parts)

lines = re.findall(r"^\d+\. (.+)$", (HERE.parent / "SCRIPT.md").read_text(), re.M)
dec = Decoder(samprate=16000, loglevel="FATAL")
SPOKEN = {"1942": "nineteen forty two"}
out, words, t = [np.zeros(int(LEAD * SR))], [], LEAD
for i, line in enumerate(lines, 1):
    a = load(HERE / "lines" / f"{i:02d}.mp3")
    a = a * 0.89 / np.abs(a).max()
    loud = np.flatnonzero(np.abs(a) > 0.012)
    a = tighten(a[max(0, loud[0] - int(0.02 * SR)): loud[-1] + int(0.06 * SR)])
    toks = re.findall(r"[A-Za-z0-9']+", line)
    spoken = [(k, w) for k, tok in enumerate(toks) for w in SPOKEN.get(tok, tok).lower().split()]
    pcm = (np.clip(np.pad(resample_poly(a, 1, 3), (0, 4800)), -1, 1) * 32767).astype(np.int16).tobytes()
    for _, w in spoken:
        if dec.lookup_word(w) is None: sys.exit(f"line {i}: '{w}' is not in the pronunciation dictionary; add how it is spoken to SPOKEN")
    dec.set_align_text(" ".join(w for _, w in spoken))
    dec.start_utt(); dec.process_raw(pcm, full_utt=True); dec.end_utt()
    segs = [s for s in dec.seg() if not s.word.startswith("<") and not s.word.startswith("[")]
    if len(segs) != len(spoken): sys.exit(f"line {i}: {len(segs)} of {len(spoken)} words aligned, so the timings would be wrong; nothing was written")
    for k, tok in enumerate(toks):
        own = [s for s, (kk, _) in zip(segs, spoken) if kk == k]
        if own: words.append({"w": tok, "s": round(t + own[0].start_frame / 100, 3), "e": round(t + (own[-1].end_frame + 1) / 100, 3), "line": i})
    gap = np.zeros(int(GAP.get(i, DEFAULT_GAP) * SR))
    out += [a, gap]; t += (len(a) + len(gap)) / SR
v = np.concatenate(out)
sf.write(HERE / "voice.wav", v, SR, subtype="PCM_16")
(HERE / "words.json").write_text("[\n" + ",\n".join(json.dumps(w) for w in words) + "\n]\n")
print("length", round(t, 2), "words", len(words))
