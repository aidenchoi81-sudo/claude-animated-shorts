// Lists the Kenney 3D props the bridge world loads and reports which .glb files are missing. A missing prop is
// left out of the picture without failing the render. Usage: npm run props  (exits 1 when something is missing)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
const bridge = path.join(here, "../bridge");
const read = (f) => fs.readFileSync(path.join(bridge, f), "utf8");
const names = [...read("world.ts").match(/const KENNEY = \[([\s\S]*?)\];/)[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
// trees, bushes, hedges and banners are drawn in code (build.ts), so their files are never used
const veg = read("build.ts").match(/const VEG[^=]*= \{([\s\S]*?)\};/)[1];
const drawn = new Set([...veg.matchAll(/(?:"([^"]+)"|(\w+)): "/g)].map((m) => m[1] ?? m[2]));
const needed = names.filter((n) => !drawn.has(n) && !n.startsWith("banner"));
const dir = path.resolve(here, "../../public/bridge/kenney");
const missing = needed.filter((n) => !fs.existsSync(path.join(dir, `${n}.glb`)));
console.log(`${needed.length - missing.length} of ${needed.length} props found in ${dir}`);
if (missing.length) { console.log("missing:\n  " + missing.map((n) => n + ".glb").join("\n  ")); process.exit(1); }
