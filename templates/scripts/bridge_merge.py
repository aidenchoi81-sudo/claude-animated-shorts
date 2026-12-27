# Merge the four look sandboxes back into the main bridge folder, by owned files.
# Backs up main first (backup/bridge_<time>/), copies each sandbox's owned files, reports which owned files are
# missing or unchanged. Usage: python templates/scripts/bridge_merge.py [cam,world,mat,char,post]
# Run from the project root. SHORT_NAME=<name> picks src/videos/<name> (default bridge) and its <name>_<box> sandboxes.
import os, shutil, sys, time, filecmp

ROOT = os.getcwd()
NAME = os.environ.get("SHORT_NAME", "bridge")
MAIN = os.path.join(ROOT, "src/videos", NAME)
if not os.path.isdir(MAIN):
    sys.exit(f"no such folder: {MAIN} (run from the project root and set SHORT_NAME)")
OWN = {  # round 2 ownership (round 1: world also owned paint/build, post owned grade)
    "cam": ["story.ts"],
    "world": ["world.ts", "lights.ts", "shade.ts", "grade.ts"],
    "mat": ["paint.ts", "build.ts"],
    "char": ["toon.ts", "cast.ts", "cardshade.ts"],
    "post": ["ink.ts", "Bridge.tsx", "lensblur.ts"],
}
which = [x.strip() for x in sys.argv[1].split(",")] if len(sys.argv) > 1 else list(OWN)
unknown = [x for x in which if x not in OWN]
if unknown:
    sys.exit(f"unknown sandbox: {', '.join(unknown)} (choose from {', '.join(OWN)})")
bak = os.path.join(ROOT, "backup", NAME + time.strftime("_%Y%m%d_%H%M%S"))
shutil.copytree(MAIN, bak)
print("backup ->", bak)
for box in which:
    src = os.path.join(ROOT, f"src/videos/{NAME}_{box}")
    for f in OWN[box]:
        a, b = os.path.join(src, f), os.path.join(MAIN, f)
        if not os.path.exists(a):
            print(f"  {box}: {f} not in sandbox (skipped)")
            continue
        if os.path.exists(b) and filecmp.cmp(a, b, shallow=False):
            print(f"  {box}: {f} unchanged")
            continue
        shutil.copy2(a, b)
        print(f"  {box}: {f} -> main")
