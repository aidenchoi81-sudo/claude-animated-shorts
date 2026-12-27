// Browser side of render.mjs: draws frames on request and hands them back as JPEG.
import { Film, loadFont, type Story } from "./film";
import { LONG } from "./long";
import { SHORT } from "./short";

const STORIES: Record<string, Story> = { long: LONG, short: SHORT };
let film: Film;
Object.assign(window, {
  start: async (name: string, scale: number, samples: number) => { await loadFont("/Anton-Regular.ttf"); film = new Film(STORIES[name], scale, samples); return { length: film.story.voice.length, shots: film.story.shots.map((s) => ({ id: s.id, a: s.a, b: s.b, place: s.place })) }; },
  frame: (T: number, q: number) => film.draw(T).toDataURL("image/jpeg", q).slice(23),
});
