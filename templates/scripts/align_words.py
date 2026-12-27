"""Word times for a finished narration that only has line times.
Usage: python templates/scripts/align_words.py <voice audio> <lines.json> <words.json>   (needs ffmpeg; pip install pocketsphinx numpy)
lines.json: [{text, a, b}] in seconds. Writes [{w, s, e, line}], the format captions.py and story files read."""
import json, re, subprocess, sys
import numpy as np
from pocketsphinx import Decoder

audio, lines, out = sys.argv[1:4]
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", audio, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True, check=True).stdout
v = np.frombuffer(raw, "<f4"); v = v * 0.89 / np.abs(v).max()
dec, words = Decoder(samprate=16000, loglevel="FATAL"), []
for i, l in enumerate(json.load(open(lines)), 1):
    toks = re.findall(r"[A-Za-z0-9']+", l["text"]); t0 = max(0, l["a"] - 0.05)
    for w in toks:
        if dec.lookup_word(w.lower()) is None: sys.exit(f"line {i}: '{w}' is not in the pronunciation dictionary")
    dec.set_align_text(" ".join(toks).lower())
    a = v[int(t0 * 16000):int((l["b"] + 0.05) * 16000)]
    dec.start_utt(); dec.process_raw((np.pad(a, (0, 1600)) * 32767).astype(np.int16).tobytes(), full_utt=True); dec.end_utt()
    segs = [s for s in dec.seg() if s.word[0] not in "<["]
    if len(segs) != len(toks): sys.exit(f"line {i}: {len(segs)} of {len(toks)} words aligned; nothing was written")
    words += [{"w": w, "s": round(t0 + s.start_frame / 100, 3), "e": round(t0 + (s.end_frame + 1) / 100, 3), "line": i} for w, s in zip(toks, segs)]
open(out, "w").write("[\n" + ",\n".join(json.dumps(w) for w in words) + "\n]\n")
print(len(words), "words")
