// "Yellow raincoat": an 8.5 s scene, a flat ink-lined man walking through a rainy 3D street at blue hour.
// Post chain as in templates/bridge: world ink -> lens blur -> bloom + neutral tone map + grade.
// Render: npm run render -- src/index.ts RaincoatWalk out/raincoat/picture.mp4 --crf 16 --muted --timeout 240000
//         python src/videos/raincoat/sound.py out/raincoat/picture.mp4 out/raincoat/final.mp4
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, getInputProps, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { InkPass } from "../../../templates/bridge/ink";
import { LensBlur } from "../../../templates/bridge/lensblur";
import { GradeEffect } from "../../../templates/bridge/grade";
import { Street } from "./street";
import { MAN_Z, applyCam, manX } from "./story";

const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.55, luminanceThreshold: 0.95, luminanceSmoothing: 0.25, mipmapBlur: true, levels: 6, radius: 0.65 });
  const mip = b.mipmapBlurPass, setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920); // same glow at every output size
  return b;
};

const Inner: React.FC = () => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const street = useMemo(() => new Street(), []);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, cam, { widthNear: 4.6, widthFar: 2.2, distFar: 60, fadeNear: 60, fadeFar: 130 }),
    lens: new LensBlur({ maxCoC: 22, nearScale: 1.2 }),
    bloom: makeBloom(),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade: new GradeEffect({ ky: [0, 0.095, 0.26, 0.54, 0.79, 0.925, 1], sat: [1.05, 1.1, 1.08], tintS: [0.02, 0], tintM: [0, 0], tintH: [-0.006, 0.003], vig: [0.26, 0.42] }),
  }), [cam, scene]);
  useEffect(() => () => { street.dispose(); fx.ink.dispose(); fx.lens.dispose(); fx.bloom.dispose(); fx.tone.dispose(); fx.grade.dispose(); }, [street, fx]);
  const post = useMemo(() => (
    <EffectComposer multisampling={4}>
      <primitive object={fx.ink} dispose={null} />
      <primitive object={fx.lens.pre} dispose={null} />
      <primitive object={fx.lens.main} dispose={null} />
      <primitive object={fx.bloom} dispose={null} />
      <primitive object={fx.tone} dispose={null} />
      <primitive object={fx.grade} dispose={null} />
    </EffectComposer>
  ), [fx]);
  const c = applyCam(cam, f);
  street.update(f, cam);
  const fwd = cam.getWorldDirection(new THREE.Vector3());
  fx.lens.focus = new THREE.Vector3(manX(f), 1.2, MAN_Z).sub(cam.position).dot(fwd);
  fx.lens.cInf = c.blur;
  useFrame(({ gl }) => street.reflect(gl, scene, cam), 0.5); // before the composer (priority 1)
  return <><primitive object={street.root} dispose={null} />{post}</>;
};

/** fast motion previews: `--props '{"post":{"dpr":0.5}}' --scale 0.5` draws a quarter of the pixels */
const dpr = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;

export const RaincoatWalk: React.FC = () => (
  <AbsoluteFill style={{ background: "#141c48" }}>
    <ThreeCanvas width={1080} height={1920} {...(dpr() ? { dpr: dpr() } : {})} gl={{ antialias: false, stencil: false }} camera={{ fov: 40, near: 0.15, far: 400 }}>
      <Inner />
    </ThreeCanvas>
  </AbsoluteFill>
);
