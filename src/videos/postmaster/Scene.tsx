// "Operation Postmaster": a 60 s vertical short, 1080 x 1920 at 30 fps. Script and sources: SCRIPT.md.
// Post chain as in templates/bridge: world ink -> lens blur (only where a shot uses it) -> bloom + neutral tone map + grade.
// Render: `npm run render -- src/index.ts Postmaster out/postmaster/picture.mp4 --codec h264 --crf 16 --muted`, then `python src/videos/postmaster/sound.py out/postmaster/mix.wav`
// and mux the two with ffmpeg. With software WebGL, render each shot (--frames) in its own process: one browser uses one core.
import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { AbsoluteFill, getInputProps, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { InkPass } from "../../../templates/bridge/ink";
import { LensBlur } from "../../../templates/bridge/lensblur";
import { GradeEffect } from "../../../templates/bridge/grade";
import { World } from "./world";
import { flashAt, layersAt, type Shot } from "./story";

const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.0, luminanceSmoothing: 0.25, mipmapBlur: true, levels: 6, radius: 0.62 });
  const mip = b.mipmapBlurPass, setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920); // same glow at every output size
  return b;
};

const BLURRED = new Set(["hookDinner", "guard", "dinner", "kayak", "watch", "crew", "plunger", "slide", "cheer", "storm", "heap", "london", "navy"]);

const Inner: React.FC<{ shot: Shot }> = ({ shot }) => {
  const f = useCurrentFrame(), blur = BLURRED.has(shot.id), { camera, scene } = useThree(), cam = camera as THREE.PerspectiveCamera;
  const world = useMemo(() => new World(), []);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, cam, { widthNear: 4.6, widthFar: 2.2, distFar: 70, fadeNear: 110, fadeFar: 330 }),
    lens: new LensBlur({ maxCoC: 14, nearScale: 1.1, taps: 0.45 }), bloom: makeBloom(), tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade: new GradeEffect({ ky: [0, 0.1, 0.27, 0.57, 0.82, 0.94, 1], sat: [1.05, 1.1, 1.06], tintS: [0.012, 0], tintM: [0, 0], tintH: [0, 0], vig: [0.16, 0.45] }),
  }), [cam, scene]);
  const post = useMemo(() => (
    <EffectComposer multisampling={4}>
      <primitive object={fx.ink} dispose={null} />
      {blur ? <primitive object={fx.lens.pre} dispose={null} /> : null}
      {blur ? <primitive object={fx.lens.main} dispose={null} /> : null}
      <primitive object={fx.bloom} dispose={null} />
      <primitive object={fx.tone} dispose={null} />
      <primitive object={fx.grade} dispose={null} />
    </EffectComposer>
  ), [fx, blur]);
  useEffect(() => () => { for (const e of [fx.ink, fx.lens, fx.bloom, fx.tone, fx.grade]) e.dispose(); }, [fx]);
  const now = useRef({ shot, f }); now.current = { shot, f };
  // posed right before this canvas draws: the look, light and flash uniforms are shared, and a crossfade has two canvases
  useFrame(({ gl }) => {
    const c = world.update(now.current.shot, now.current.f, cam, scene);
    fx.lens.focus = Math.max(0.3, new THREE.Vector3(...(c.focus ?? c.look)).sub(cam.position).dot(cam.getWorldDirection(new THREE.Vector3()))); fx.lens.cInf = c.blur;
    world.reflect(gl, scene, cam);
  }, 0.5); // before the composer (priority 1)
  return <><primitive object={world.root} dispose={null} />{post}</>;
};

/** fast previews: `--props '{"post":{"dpr":0.5}}' --scale 0.5` draws a quarter of the pixels */
const dpr = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;

export const Postmaster: React.FC = () => {
  const f = useCurrentFrame(), a = flashAt(f);
  return (
    <AbsoluteFill style={{ background: "#0d1a52" }}>
      {layersAt(f).map((l, i) => (
        <AbsoluteFill key={i} style={{ opacity: l.alpha }}>
          <ThreeCanvas width={1080} height={1920} {...(dpr() ? { dpr: dpr() } : {})} gl={{ antialias: false, stencil: false }} camera={{ fov: 40, near: 0.2, far: 1500 }}>
            <Inner shot={l.shot} />
          </ThreeCanvas>
        </AbsoluteFill>
      ))}
      {a > 0 ? <AbsoluteFill style={{ background: "#fffbe8", opacity: a }} /> : null}
    </AbsoluteFill>
  );
};
