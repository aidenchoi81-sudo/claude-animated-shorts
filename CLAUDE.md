# CLAUDE.md

This repo makes 55-70 s vertical animated story shorts: 2D cartoon characters in a 3D world, rendered with three.js inside Remotion. It holds a Claude skill, the full source of one finished short ("The Bridge That Fell for a Song"), and style research.

The repo is itself a Remotion project: install and render from the root. The bridge short (composition `BridgeShort`) loads straight from `templates/bridge/`. Its voice recording and word timings are not included.

## Where to look

- `SKILL.md`: the pipeline, look values and known traps. Read it before making or changing a short.
- `templates/bridge/`: the starting point for every new short.
- `templates/audio/`: synthesized sound effects, music and mix.
- `templates/scripts/`: stills, comparison sheets, sandbox merge, prop check, video QA.
- `src/Root.tsx`: every composition. `src/videos/<name>/`: one folder per new short.
- `references/STYLE_BIBLE.md`: script and visual formula. `references/reports/`: measurements, one topic per file. These are long, so open only the topic you need.

## Content rules

- Story, script, characters and voice are always original. Use `references/` for the look only; never copy its scripts, characters or shots.
- Never put reference images in a video, upload them elsewhere, or name the reference channel in a voice-over or description.
- Stories are true. Put the facts and their source at the top of the script.
- No captions or labels in the video. English only.

## Setup

- Needs Node, Python 3 and ffmpeg. Run `npm ci` and `pip install -r requirements.txt`.
- Versions in `package.json` are pinned on purpose. Keep all Remotion packages on the same version, and three below 0.188, which postprocessing 6.39.6 requires.
- For a new short, copy `templates/bridge/` to `src/videos/<name>/` and register it in `src/Root.tsx` at 1080x1920, 30 fps.
- Kenney CC0 props are in `public/bridge/kenney/`. The town models need `Textures/colormap.png` beside them. A missing prop is skipped without failing the render, so run `npm run props`.
- `voice/` and `audio/` must be sibling folders: `mix.py` reads `../voice/voice.wav` (48 kHz) and `../voice/words.json`.

## Commands (run from the repo root)

```bash
npm run typecheck
npm run props                                                # lists missing prop files
npm run stills -- out/<name>/x_ 100,400 0.5                  # prefix, frames, scale
npm run render -- src/index.ts <Comp> out/<name>/video.mp4 --codec h264 --crf 16 --scale 1.3333
python <audio folder>/mix.py                                 # writes mix.wav and stems
python templates/scripts/bridge_shots.py src/videos/<name>/story.ts out/<name>/shots.json
python templates/scripts/short_qa.py final.mp4 out/<name>/qa out/<name>/shots.json
```

Environment variables:
- `COMPOSITION`: composition id for stills (default `BridgeShort`).
- `REMOTION_BROWSER`: path to an installed Chrome. Without it, Remotion downloads its own. In Claude's cloud containers, use `/opt/pw-browsers/chromium_headless_shell`.
- `REMOTION_GL`: WebGL backend. The default is `swangle` (software) on Linux and `angle` (GPU) elsewhere.
- `SHORT_NAME`: which `src/videos/<name>` `bridge_merge.py` merges into (default `bridge`).
- `REMOTION_TMP`: temp folder for stills. For renders, set `TEMP` and `TMP` (`TMPDIR` on Mac and Linux). Bundles copy `public/` there and are not cleaned up.

Stills and renders log 404 lines for trees, bushes, hedges and banners. They are harmless, because the code draws those itself.

## Code rules

- `story.ts` holds the timeline: shots, crossfades, cameras, impact kicks, lens blur, foreground props. Start there for any timing or camera change.
- Every frame must depend only on the frame number and shot. No `Math.random()`, clock time or `useFrame`; use the seeded `rng` in `paint.ts`.
- Shot ids run 1, 2, 3... in order, because the code looks shots up with `SHOTS[id - 1]`.
- `audio/timeline.py` is a hand-made copy of the timing in `story.ts`. When timing changes, update both, delete `audio/_cache/` (it is never invalidated), then run `mix.py` again.
- Keep the post order: ink, lens pre, lens main, bloom, tone map, grade. Ink must stay a separate pass before the blur.
- Give pixel sizes in post effects at 1920 px height and scale them with output height, so stills match the final render.
- Character cards and effects go on the `NOINK` layer, or they get rectangular outlines.

## Checking work

Look at rendered stills before calling a visual change done; type checks don't catch a wrong picture. Compare them with `references/frames/` using `templates/scripts/sbs_sheet.py`. Do the full 2K render only once the stills are right.
