"""Burn word-by-word captions into a finished video: bold white capitals with a black outline; each word is red while it is spoken.
Usage: python templates/scripts/captions.py <in.mp4> <captions.json> <out.mp4>
captions.json: {"words": "<words.json, relative to this file>", "text": ["script line 1", ...], "y": 0.74, "moves": [[from s, to s, y]], "as": [["nineteen sixteen", "1916"]]}
y is the caption centre as a share of the height; `moves` shifts it where it would cover a face; `as` shows spoken words another way."""
import json, os, re, subprocess, sys, tempfile

src, conf, out = sys.argv[1:4]
C = json.load(open(conf)); WORDS = json.load(open(os.path.join(os.path.dirname(conf), C["words"]))); WORDS = WORDS["words"] if isinstance(WORDS, dict) else WORDS
FONTS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../public/fonts")
W, H, MAX_WORDS, MAX_CHARS = 1080, 1920, 4, 18
WHITE, RED = r"{\1c&HFFFFFF&}", r"{\1c&H1E00F0&}"  # ASS colours are BGR; this red shows as (255, 24, 28) in the video

# words with the script's punctuation: a mark ends a caption, and only ? and ! are shown
toks = [(m[0], m[1]) for line in C["text"] for m in re.findall(r"([A-Za-z0-9']+)([^A-Za-z0-9']*)", line)]
if [t[0].lower() for t in toks] != [w["w"].lower() for w in WORDS]: sys.exit("the script text and the timed words differ")
items = [{"t": t.upper() + "".join(c for c in p if c in "?!"), "stop": bool(re.search(r"[.,:;?!]", p)), "s": w["s"], "e": w["e"], "line": w["line"]} for (t, p), w in zip(toks, WORDS)]
for said, shown in C.get("as", []):
    k = said.upper().split()
    for i in range(len(items) - len(k), -1, -1):
        if [x["t"] for x in items[i:i + len(k)]] == k: items[i:i + len(k)] = [{**items[i + len(k) - 1], "t": shown, "s": items[i]["s"]}]

# split each phrase (up to a punctuation mark) into captions that fit one line; avoid lone words and lines that end on "the", "a", ...
WEAK = set("A AN THE OF TO IN ON AT AND OR SO BUT ITS HIS IS ARE WAS WERE INTO WHILE FOR WITH MY AS".split())
def split(ph):
    best = [(0.0, [])]
    for j in range(1, len(ph) + 1):
        opts = []
        for i in range(max(0, j - MAX_WORDS), j):
            t = " ".join(x["t"] for x in ph[i:j])
            if len(t) > MAX_CHARS and j - i > 1: continue
            cost = 1 + (2 if j - i == 1 and len(ph) > 1 else 0) + (2.5 if ph[j - 1]["t"] in WEAK and j < len(ph) else 0) + ((MAX_CHARS - len(t)) / MAX_CHARS) ** 2
            opts.append((best[i][0] + cost, best[i][1] + [ph[i:j]]))
        best.append(min(opts, key=lambda o: o[0]))
    return best[-1][1]
cues, ph = [], []
for i, x in enumerate(items):
    ph.append(x)
    if x["stop"] or i + 1 == len(items) or items[i + 1]["line"] != x["line"]: cues += split(ph); ph = []

ts = lambda s: f"{int(s // 3600)}:{int(s // 60) % 60:02d}:{s % 60:05.2f}"
ev = []
for i, c in enumerate(cues):
    nxt = cues[i + 1][0]["s"] if i + 1 < len(cues) else 1e9
    end = nxt if nxt - c[-1]["e"] < 0.4 else c[-1]["e"] + 0.25  # hold through short pauses, clear in long ones
    y = next((m[2] for m in C.get("moves", []) if m[0] <= c[0]["s"] < m[1]), C["y"])
    for j, w in enumerate(c):
        a, b = w["s"], c[j + 1]["s"] if j + 1 < len(c) else end
        text = " ".join((RED if k == j else WHITE) + x["t"] for k, x in enumerate(c))
        ev.append(f"Dialogue: 0,{ts(a)},{ts(b)},C,,0,0,0,,{{\\pos({W // 2},{round(y * H)})}}{text}")
ass = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {W}
PlayResY: {H}
WrapStyle: 2
ScaledBorderAndShadow: yes
YCbCr Matrix: TV.709

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: C,Anton,204,&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,0,0,0,0,100,100,2,0,1,12,0,5,0,0,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
""" + "\n".join(ev) + "\n"
with tempfile.TemporaryDirectory() as d:
    p = os.path.join(d, "c.ass"); open(p, "w").write(ass)
    if out.endswith(".ass"): open(out, "w").write(ass)
    else: subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-vf", f"ass={p}:fontsdir={FONTS},format=yuv420p", "-c:v", "libx264", "-preset", "fast", "-crf", "16",
                          "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-color_range", "tv", "-c:a", "copy", "-movflags", "+faststart", out], check=True)
print(len(cues), "captions, longest:", max((" ".join(w["t"] for w in c) for c in cues), key=len))
