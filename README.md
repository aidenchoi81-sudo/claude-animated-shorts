# Claude Animated Shorts

The free Claude skill from the video **"How to Make Viral Animated Shorts Using Claude (Full Workflow)"**.

It makes 55-70 s vertical animated story shorts: 2D characters in a colourful 3D world, with ink outlines, a painted town, lens blur, gliding cameras, a march score and sound effects. Everything is rendered with three.js inside Remotion on your own PC, with no AI video generator.

Proven on **The Bridge That Fell for a Song**, a 67 s short about the 1831 Broughton bridge.

## What's inside
| Path | What it is |
|---|---|
| `SKILL.md` | The skill: the full pipeline, every rule, every fix, and the final look values |
| `templates/bridge/` | The full source of the bridge short: world, characters, ink, lens blur, grade, story/camera |
| `templates/audio/` | The synthesized sound: SFX, march music, the mix with ducking and loudness |
| `templates/scripts/` | Stills, side-by-side sheets, shot merge and frame-by-frame QA helpers |
| `references/STYLE_BIBLE.md` | The script and visual formula measured from 20 reference shorts |
| `references/reports/` | Seven measured reports: motion, depth, textures, characters, lighting, outlines, grade |
| `references/frames/` | 38 full-size reference frames (540x960) to compare your frames against |
| `references/sheets/` | 20 contact sheets, one per reference short, 60 frames each (1,200 frames) |

## Install
1. Copy this folder to `~/.claude/skills/cartoon-3d-short/` (clone it there, or download the ZIP).
2. You need Node, Python 3 and ffmpeg. The Remotion project is included: see "Run it" below.
3. In Claude Code, say: *"Use the cartoon short skill and make a short about …"*.

Claude then follows `SKILL.md`: topic and facts, then script, then voice, then the shot plan in `story.ts`, then stills, then renders. Agents check your frames against the reports and the frames, and you get the final 2K render and sound mix.

## Run it
This folder is a working Remotion project. From its root:
```bash
npm ci                                                   # Remotion, three.js and the rest, at pinned versions
pip install -r requirements.txt                          # for the audio, merge and QA scripts
npm run props                                            # lists any missing 3D props
npm run typecheck
npm run stills -- out/x_ 100,1100 0.5                    # test frames: out/x_100.jpg, out/x_1100.jpg
npm run render -- src/index.ts BridgeShort out/bridge/video.mp4 --codec h264 --crf 16 --scale 1.3333
```
- `src/Root.tsx` lists the compositions. The bridge short is loaded straight from `templates/bridge/`. For a new short, copy that folder to `src/videos/<name>/` and register it next to it.
- **Props:** the world uses 13 models from Kenney's CC0 [Nature Kit](https://kenney.nl/assets/nature-kit) and [Fantasy Town Kit](https://kenney.nl/assets/fantasy-town-kit). They are included in `public/bridge/kenney/`. If you remove one, it is left out of the picture without an error. Renders also log 404 lines for trees, bushes, hedges and banners. Those are harmless, because the code draws them itself.
- **Voice:** `mix.py` needs `voice/voice.wav` (48 kHz) and `voice/words.json` in a folder next to `audio/`. No voice recording is included.
- **Browser:** Remotion downloads its own on first use. Set `REMOTION_BROWSER` to use an installed one, and `REMOTION_GL` to change the WebGL backend (`angle` uses the GPU, `swangle` is software rendering and the default on Linux).

## Notes
- Set `REMOTION_TMP` to a folder on a big drive. Every Remotion bundle copies `public/` (~1.3 GB) into the temp folder.
- Story, characters and voice should always be your own. Use the references for the look, not the content.

## License
The code and docs are MIT (see `LICENSE`). The reference frames are included for style study only.
