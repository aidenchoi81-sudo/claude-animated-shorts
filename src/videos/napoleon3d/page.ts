// Browser side of ../crijnssen/render.mjs for this scene.
import { Film, SHOTS } from "./film";
import V from "./voice/voice.json";

let film: Film;
Object.assign(window, {
  start: async (_name: string, scale: number, samples: number) => { const f = new FontFace("Montserrat", "url(/Montserrat-ExtraBold.woff2)", { weight: "800" }); await f.load(); (document.fonts as unknown as { add: (x: FontFace) => void }).add(f); film = new Film(scale, samples); return { length: V.length, shots: SHOTS.map((s, i) => ({ id: s.id, a: s.a, b: SHOTS[i + 1]?.a ?? V.length, place: "room" })) }; },
  frame: (T: number, q: number) => film.draw(T).toDataURL("image/jpeg", q).slice(23),
});
