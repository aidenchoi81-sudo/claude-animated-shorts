// Browser side of ../crijnssen/render.mjs for this short.
import { Film, loadFont } from "../crijnssen/film";
import { NAPOLEON } from "./story";

let film: Film;
Object.assign(window, {
  start: async (_name: string, scale: number, samples: number) => { await loadFont("/Anton-Regular.ttf"); film = new Film(NAPOLEON, scale, samples); return { length: NAPOLEON.voice.length, shots: NAPOLEON.shots.map((s) => ({ id: s.id, a: s.a, b: s.b, place: s.place })) }; },
  frame: (T: number, q: number) => film.draw(T).toDataURL("image/jpeg", q).slice(23),
});
