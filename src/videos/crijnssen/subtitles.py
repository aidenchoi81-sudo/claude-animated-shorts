"""Subtitle file and YouTube chapter list for the long-form video. usage: python subtitles.py <out.srt>"""
import json, os, re, sys
D = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "voice/long.json")))
ts = lambda s: "%02d:%02d:%02d,%03d" % (s // 3600, s // 60 % 60, s % 60, round(s * 1000) % 1000)
cues = []
for i, line in enumerate(D["lines"], 1):
    timed, toks = [w for w in D["words"] if w["line"] == i], line["text"].split()
    n = [len(re.findall(r"[A-Za-z0-9']+", t)) for t in toks]  # "twenty-three" is two timed words
    if sum(n) != len(timed): sys.exit(f"line {i}: the text and the timed words differ")
    k, cur, start = 0, [], None
    for t, c in zip(toks, n):
        if not cur: start = timed[min(k, len(timed) - 1)]["s"]
        cur.append(t); k += c; end = timed[k - 1]["e"]; text = " ".join(cur)
        if re.search(r"[.?!]$", t) and len(text) > 24 or len(text) > 62 or re.search(r",$", t) and len(text) > 40: cues.append([start, end, text]); cur = []
    if cur: cues.append([start, end, " ".join(cur)])
for a, b in zip(cues, cues[1:]): a[1] = min(a[1] + .3, b[0])
two = lambda t: t if len(t) <= 42 else min((t[:i] + "\n" + t[i + 1:] for i, c in enumerate(t) if c == " "), key=lambda x: abs(len(x.split("\n")[0]) - len(x.split("\n")[1])))
open(sys.argv[1], "w").write("\n".join(f"{i}\n{ts(a)} --> {ts(b)}\n{two(t)}\n" for i, (a, b, t) in enumerate(cues, 1)))
for i, l in enumerate(D["lines"]):
    if l.get("chapter"): s = 0 if i == 0 else int(l["s"] - .2); print("%d:%02d %s" % (s // 60, s % 60, l["chapter"]))
