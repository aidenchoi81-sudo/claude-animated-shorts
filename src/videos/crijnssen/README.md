# The Warship That Became an Island

Two videos about the Dutch minesweeper *Abraham Crijnssen* (March 1942): a 43 s Short (1080x1920) that stops on a question, and an 11.5 min long-form (1920x1080) that answers it. Scripts, facts and sources are in `SCRIPT_short.md` and `SCRIPT_long.md`.

They use the look of the other shorts (ink, lens, grade from `templates/bridge/`) but not Remotion: `render.mjs` steps a page's clock and pipes frames to ffmpeg, which is several times faster for a film this long.

- `short.ts`, `long.ts`: one entry per shot. A shot starts at a script line or at a word in it, so a new voice take moves the cuts.
- `world.ts`: the stage (`put`, `boat`, `plane`, `card`, `cam`, `mood`). `models.ts`, `art.ts`, `cast.ts`: ships, sets, flags, people. `scenes.ts`: setups that several shots share.
- `film.ts`: draws one frame at time T, with crossfades and on-screen words. Every frame depends only on T.

From the repo root:

```bash
D=src/videos/crijnssen
python $D/voice/make_voice.py long                         # needs the Kokoro model, see the file
node $D/render.mjs stills long 27,45@0.9 out/x_ 0.5         # shot id, optional share of the shot
node $D/render.mjs shots long                              # cut times for the sound
MESA=1 SAMPLES=0 node $D/render.mjs video long out/long.mp4 # stop and rerun: it carries on
python $D/sound.py long out/long.wav
python $D/subtitles.py out/long.srt                        # also prints the chapter list
ffmpeg -i out/long.mp4 -i out/long.wav -c:v copy -c:a aac -b:a 256k final.mp4
python templates/scripts/captions.py short.mp4 $D/captions.json short-captions.mp4   # the Short only
```

`MESA=1` (Linux) and `SAMPLES=0` together draw a 1080p frame in about a third of a second on four cores. Delete a piece from `out/long.mp4.parts/` to redraw only those seconds.
