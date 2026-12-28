# Napoleon, 10 second 3D test

A test of a rounded 3D toy style: sculpted characters, soft matte light, no ink outlines, fast cuts, silent reaction shots. The joke is original and comes from `../napoleon/` ("We invade Tuesday." "It is Tuesday.").

- `sdf.ts`: characters are shaped from smooth blended solids and turned into meshes, with soft shading baked into the creases.
- `toy.ts`: Napoleon and the guard, and `pose()` for eyes, lids, brows, mouth and head. `L.set` and `R.set` place the hands.
- `film.ts`: the room, lights, `SHOTS` (cuts and cameras), the acting, captions and lens. Everything depends only on the time.
- `voice/make_voice.py`: cuts the four voice takes out of the longer short and measures how open each mouth is. Run `../napoleon/voice/make_voice.py` first.
- `sound.py`: sound effects and mix, no music.

```bash
export VIDEO_DIR=src/videos/napoleon3d
node src/videos/crijnssen/render.mjs stills n3d 0.8,3.2,5.6 out/n3d/a_ 0.5
node src/videos/crijnssen/render.mjs shots n3d
node src/videos/crijnssen/render.mjs video n3d out/n3d/v.mp4 --piece 2.5
python src/videos/napoleon3d/sound.py out/n3d/mix.wav
ffmpeg -i out/n3d/v.mp4 -i out/n3d/mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k out/n3d/final.mp4
```
