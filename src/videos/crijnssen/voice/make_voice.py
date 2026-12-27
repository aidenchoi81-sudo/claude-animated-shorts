"""Narration for both videos: one take per script line, joined with set pauses, then force-aligned to word times.
Usage: python make_voice.py short|long [--takes]   (needs ffmpeg; pip install kokoro-onnx pocketsphinx soundfile scipy)
short: takes are short/lineN.mp3, the vidIQ stock voice "Adam".
long:  --takes records long/lineNN.wav with the free Kokoro voice (KOKORO = folder with kokoro-v1.0.onnx and voices-v1.0.bin).
Writes <kind>.wav (48 kHz mono) and <kind>.json ({lines: [{s, e, text}], words: [{w, s, e, line}]}, seconds)."""
import json, os, pathlib, re, subprocess, sys
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
from pocketsphinx import Decoder

HERE = pathlib.Path(__file__).parent
KIND = sys.argv[1]
SR = 48000
S = {"short": dict(speed=1.09, max_pause=0.17, lead=0.12, gap=0.2, gaps={5: 0.3}, tail=0.75),
     "long": dict(speed=1.0, max_pause=0.42, lead=0.5, gap=0.5, gaps={}, tail=3.0)}[KIND]
script = (HERE.parent / f"SCRIPT_{KIND}.md").read_text()
lines = re.findall(r"^\d+\. (.+)$", script, re.M)
if KIND == "long":  # a breath before each chapter
    n, chapters = 0, {}
    for row in script.splitlines():
        if row.startswith("## ") and "Facts" not in row:
            chapters[n + 1] = row[3:]
            if n: S["gaps"][n] = 1.5
        elif re.match(r"\d+\. ", row): n += 1
else: chapters = {}

# how the voice says the Dutch, Indonesian and Japanese names (espeak phonemes, and ARPAbet for the word aligner)
SAY = [("kɹˈeɪnsən", "kɹˈaɪnsən"), ("bˈaʊwmiːstɚ", "bˈaʊmeɪstɚ"), ("dʒˈæn vˈæn", "jˈɑːn vɑn"), ("vˈæn mˈɪɹt", "vɑn mˈɪɹt"), ("ᵻlˈænd", "ˈeɪlɑːnt"), ("pˈaɪəɾɚ", "pˈiːtɚ"),
       ("æɹˈæʃɪˌoʊ", "ˌɑːɹɑːʃˈiːoʊ"), ("sˈɜːɹɐbˌeɪə", "sˌʊɹəbˈaɪə"), ("ˈænθoʊni", "ɑːntˈoʊni"), ("kˈændʒiən", "kˈɑːŋeɪˌɑːn"), ("bˈælɪkpˌæpæn", "bˌɑːlɪkpˈɑːpɑːn"), ("sʌmbˈɑːwə", "suːmbˈɑːwə")]
ARPA = {"crijnssen": "K R AY N S AH N", "bouwmeester": "B AW M EY S T ER", "miert": "M IH R T", "eland": "EY L AA N T", "dubois": "D UW B W AA", "pieter": "P IY T ER", "arashio": "AA R AA SH IY OW",
        "surabaya": "S UH R AH B AY AH", "anthonie": "AA N T OW N IY", "kangean": "K AA NG EY AA N", "balikpapan": "B AA L IH K P AA P AA N", "sumbawa": "S UW M B AA W AH", "fulco": "F UH L K OW",
        "geraldton": "JH EH R AH L D T AH N", "karel": "K AE R AH L", "doorman": "D AO R M AH N", "amstel": "AE M S T AH L", "dekker": "D EH K ER", "minesweeper": "M AY N S W IY P ER", "minesweepers": "M AY N S W IY P ER Z",
        "helder": "HH EH L D ER", "outfight": "AW T F AY T", "rita": "R IY T AH", "hayworth": "HH EY W ER TH"}
SPOKEN = {"1942": "nineteen forty two", "1943": "nineteen forty three", "27th": "twenty seventh", "6th": "sixth", "8th": "eighth", "15th": "fifteenth"}

def record():
    from kokoro_onnx import Kokoro
    from kokoro_onnx.tokenizer import Tokenizer
    d = pathlib.Path(os.environ["KOKORO"]); k = Kokoro(str(d / "kokoro-v1.0.onnx"), str(d / "voices-v1.0.bin")); tk = Tokenizer()
    for i, line in enumerate(lines, 1):
        p = tk.phonemize(line, "en-us")
        for a, b in SAY: p = p.replace(a, b)
        x, sr = k.create(p, voice="am_michael", speed=1.06, is_phonemes=True)
        sf.write(HERE / "long" / f"line{i:02d}.wav", x, sr)
        print(i, round(len(x) / sr, 2), flush=True)

def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-af", f"aresample={SR},atempo={S['speed']}", "-ac", "1", "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, "<f4").astype(float)

def tighten(a):
    """shorten silences inside a take to max_pause, with a 5 ms fade on both sides of each cut"""
    n, k5 = SR // 100, SR // 200
    quiet = np.array([np.abs(a[k:k + n]).max() for k in range(0, len(a), n)]) < 0.012
    parts, start, run = [], 0, 0
    for k, q in enumerate(np.append(quiet, False)):
        if q: run += 1; continue
        if run > S["max_pause"] * 100:
            half = int(S["max_pause"] * 50) * n
            parts.append(a[start:(k - run) * n + half]); start = k * n - half
        run = 0
    parts.append(a[start:])
    for i, p in enumerate(parts):
        p = parts[i] = p.copy()
        if i: p[:k5] *= np.linspace(0, 1, k5)
        if i < len(parts) - 1: p[-k5:] *= np.linspace(1, 0, k5)
    return np.concatenate(parts)

if "--takes" in sys.argv: record()
dec = Decoder(samprate=16000, loglevel="FATAL")
for w, p in ARPA.items():
    if dec.lookup_word(w) is None: dec.add_word(w, p, True)
out, words, rows, t = [np.zeros(int(S["lead"] * SR))], [], [], S["lead"]
for i, line in enumerate(lines, 1):
    a = load(HERE / KIND / (f"line{i}.mp3" if KIND == "short" else f"line{i:02d}.wav"))
    a = a * 0.89 / np.abs(a).max()
    loud = np.flatnonzero(np.abs(a) > 0.012)
    a = tighten(a[max(0, loud[0] - int(0.02 * SR)): loud[-1] + int(0.06 * SR)])
    toks = re.findall(r"[A-Za-z0-9']+", line)
    spoken = [(k, w) for k, tok in enumerate(toks) for w in SPOKEN.get(tok, tok).lower().split()]
    missing = [w for _, w in spoken if dec.lookup_word(w) is None]
    if missing: sys.exit(f"line {i}: {missing} not in the pronunciation dictionary; add them to ARPA or SPOKEN")
    pcm = (np.clip(np.pad(resample_poly(a, 1, 3), (0, 4800)), -1, 1) * 32767).astype(np.int16).tobytes()
    dec.set_align_text(" ".join(w for _, w in spoken))
    dec.start_utt(); dec.process_raw(pcm, full_utt=True); dec.end_utt()
    segs = [s for s in dec.seg() if not s.word.startswith("<") and not s.word.startswith("[")]
    span = [(s.start_frame / 100, (s.end_frame + 1) / 100) for s in segs]
    if len(segs) != len(spoken):  # fall back to times in proportion to word length
        print(f"line {i}: {len(segs)} of {len(spoken)} words aligned, timing it by word length")
        c = np.cumsum([0] + [len(w) + 1.5 for _, w in spoken]); c = c / c[-1] * len(a) / SR; span = list(zip(c[:-1], c[1:]))
    for k, tok in enumerate(toks):
        own = [s for s, (kk, _) in zip(span, spoken) if kk == k]
        words.append({"w": tok, "s": round(float(t + own[0][0]), 2), "e": round(float(t + own[-1][1]), 2), "line": i})
    rows.append({"s": round(t, 3), "e": round(t + len(a) / SR, 3), "text": line, **({"chapter": chapters[i]} if i in chapters else {})})
    gap = np.zeros(int((S["tail"] if i == len(lines) else S["gaps"].get(i, S["gap"])) * SR))
    out += [a, gap]; t += (len(a) + len(gap)) / SR
v = np.concatenate(out)
sf.write(HERE / f"{KIND}.wav", v, SR, subtype="PCM_16")
J = lambda x: ",\n".join(json.dumps(r, ensure_ascii=False) for r in x)
(HERE / f"{KIND}.json").write_text(f'{{"length": {round(len(v) / SR, 3)},\n"lines": [\n{J(rows)}\n],\n"words": [\n{J(words)}\n]}}\n')
print(KIND, "length", round(len(v) / SR, 2), "words", len(words))
