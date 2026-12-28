"""Voice track for the 10 s test: four takes from the Napoleon short, set to this scene's timing.
Run ../napoleon/voice/make_voice.py first (it writes the voice.wav this cuts from). Writes voice.wav and voice.json (lines, words, and how open the mouth is on each frame)."""
import json, pathlib
import numpy as np, soundfile as sf
HERE = pathlib.Path(__file__).parent; SRC = HERE.parent.parent / "napoleon/voice"; LENGTH, FPS = 10.0, 30
START = {13: .05, 14: 2.36, 15: 5.3, 16: 6.8}  # line in the short: when it starts here
src, sr = sf.read(SRC / "voice.wav"); J = json.loads((SRC / "voice.json").read_text())
out = np.zeros(int(LENGTH * sr)); lines, words, mouth = [], [], {}
for n, (i, at) in enumerate(START.items(), 1):
    L = J["lines"][i - 1]; a = src[int(L["s"] * sr):int(L["e"] * sr)]; k = int(at * sr); out[k:k + len(a)] += a; d = at - L["s"]
    lines.append({"s": round(at, 3), "e": round(L["e"] + d, 3), "text": L["text"], "who": L["who"]})
    words += [{"w": w["w"], "s": round(w["s"] + d, 2), "e": round(w["e"] + d, 2), "line": n} for w in J["words"] if w["line"] == i]
for who in "BG":
    x = np.zeros(len(out))
    for l in lines:
        if l["who"] == who: s, e = int(l["s"] * sr), int(l["e"] * sr); x[s:e] = out[s:e]
    h = sr // FPS; r = np.array([np.sqrt((x[max(0, f * h - h // 2):f * h + h] ** 2).mean()) for f in range(int(LENGTH * FPS))])
    r = np.clip(r / np.percentile(r[r > .01], 85), 0, 1) ** .7; mouth[who] = [round(float(v), 2) for v in np.convolve(np.pad(r, 1, "edge"), [.2, .6, .2], "valid")]
sf.write(HERE / "voice.wav", out, sr, subtype="PCM_16"); (HERE / "voice.json").write_text(json.dumps({"length": LENGTH, "lines": lines, "words": words, "mouth": mouth}))
for l in lines: print(l)
