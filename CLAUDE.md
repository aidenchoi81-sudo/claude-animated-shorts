# CLAUDE.md

This repo makes 55-70 s vertical animated story shorts: 2D cartoon characters in a 3D world, rendered with three.js inside Remotion. It holds a Claude skill, the full source of one finished short ("The Bridge That Fell for a Song"), and style research.

**It is not a runnable project.** There is no `package.json`, Remotion entry file, voice recording, word timings or 3D props here. Templates are copied into a separate Remotion project and run there.

## Where to look

- `SKILL.md`: the pipeline, look values and known traps. Read it before making or changing a short.
- `templates/bridge/`: the starting point for every new short.
- `templates/audio/`: synthesized sound effects, music and mix.
- `templates/scripts/`: stills, comparison sheets, sandbox merge, video QA.
- `references/STYLE_BIBLE.md`: script and visual formula. `references/reports/`: measurements, one topic per file. These are long, so open only the topic you need.

## Content rules

- Story, script, characters and voice are always original. Use `references/` for the look only; never copy its scripts, characters or shots.
- Never put reference images in a video, upload them elsewhere, or name the reference channel in a voice-over or description.
- Stories are true. Put the facts and their source at the top of the script.
- No captions or labels in the video. English only.

## Setting up a Remotion project

- Needs Node, Python 3 with `numpy`, `scipy` and `pillow`, and ffmpeg.
- Packages: `remotion`, `@remotion/three`, `@remotion/bundler`, `@remotion/renderer`, `@react-three/fiber`, `@react-three/postprocessing`, `postprocessing`, `three`, `react`, `react-dom`. Keep all Remotion packages on the same exact version.
- Tested with Remotion 4.0.551, React 19 and three 0.187. Pin three: postprocessing 6.39.6 needs it below 0.188.
- Copy `templates/bridge/` to `src/videos/<name>/` and `templates/scripts/` to `scripts/`. Register the composition in `src/Root.tsx` at 1080x1920, 30 fps; `templates/sandbox_index_example.tsx` shows how.
- Kenney `.glb` props go in `public/bridge/kenney/`. A missing prop is skipped without an error, so check stills for gaps.
- `voice/` and `audio/` must be sibling folders: `mix.py` reads `../voice/voice.wav` and `../voice/words.json`.

## Commands (run from the Remotion project)

```bash
npx tsc --noEmit
node scripts/bridge-stills.mjs out/<name>/x_ 100,400 0.5     # prefix, frames, scale
npx remotion render src/index.ts <Comp> out/<name>/video.mp4 --codec h264 --crf 16 --scale 1.3333
python <audio folder>/mix.py                                 # writes mix.wav and stems
mkdir -p out/bridge && python scripts/bridge_shots.py src/videos/<name>/story.ts   # writes out/bridge/shots.json
python scripts/short_qa.py final.mp4 out/<name>/qa out/bridge/shots.json
```

Before running the scripts:
- `bridge-stills.mjs` hardcodes a Windows Chrome path and the composition id `BridgeShort`. Change both to match. On a machine without a GPU, use `gl: "swangle"`.
- `bridge_merge.py` has a placeholder `ROOT`. Set it to the project path first.
- Set `REMOTION_TMP` to a folder on a large drive for stills. For `npx remotion render`, set `TEMP` and `TMP` (`TMPDIR` on Mac and Linux). Each bundle copies all of `public/` and is not cleaned up.

## Code rules

- `story.ts` holds the timeline: shots, crossfades, cameras, impact kicks, lens blur, foreground props. Start there for any timing or camera change.
- Every frame must depend only on the frame number and shot. No `Math.random()`, clock time or `useFrame`; use the seeded `rng` in `paint.ts`.
- Shot ids run 1, 2, 3... in order, because the code looks shots up with `SHOTS[id - 1]`.
- `audio/timeline.py` is a hand-made copy of the timing in `story.ts`. When timing changes, update both, delete `audio/_cache/` (it is never invalidated), then run `mix.py` again.
- Keep the post order: ink, lens pre, lens main, bloom, tone map, grade. Ink must stay a separate pass before the blur.
- Give pixel sizes in post effects at 1920 px height and scale them with output height, so stills match the final render.
- Character cards and effects go on the `NOINK` layer, or they get rectangular outlines.

## Checking work

Look at rendered stills before calling a visual change done; type checks don't catch a wrong picture. Compare them with `references/frames/` using `scripts/sbs_sheet.py`. Do the full 2K render only once the stills are right.
