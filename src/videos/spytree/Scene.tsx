// "The Tree That Was a Spy" (43.5 s, 1080x1920). Post chain as in templates/bridge: ink -> lens blur -> bloom, neutral
// tone map and grade. Render: npm run render -- src/index.ts SpyTree out/spytree/picture.mp4 --crf 16 --muted --timeout 240000
//                     then: python src/videos/spytree/sound.py out/spytree/picture.mp4 out/spytree/final.mp4
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, getInputProps, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { InkPass, NOINK } from "../../../templates/bridge/ink";
import { LensBlur } from "../../../templates/bridge/lensblur";
import { GradeEffect } from "../../../templates/bridge/grade";
import { World } from "./world";
import { TEXTS, applyCam, easeOut } from "./story";

const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
  const mip = b.mipmapBlurPass, setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};

const Inner: React.FC = () => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree(), cam = camera as THREE.PerspectiveCamera;
  const world = useMemo(() => new World(scene), [scene]);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, cam, { widthNear: 5.2, widthFar: 2.4, distFar: 70, fadeNear: 90, fadeFar: 220 }),
    lens: new LensBlur({ maxCoC: 20, nearScale: 1.1 }), bloom: makeBloom(), tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade: new GradeEffect({ ky: [0, 0.095, 0.26, 0.55, 0.8, 0.935, 1], sat: [1.05, 1.14, 1.12], tintS: [0.02, 0.0], tintM: [0, 0], tintH: [-0.006, 0.003], vig: [0.18, 0.45] }),
  }), [cam, scene]);
  useEffect(() => () => { fx.ink.dispose(); }, [fx]);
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
  const c = applyCam(cam, f); cam.layers.enable(NOINK);
  world.update(f, cam);
  const fwd = cam.getWorldDirection(new THREE.Vector3());
  fx.lens.focus = Math.max(0.3, new THREE.Vector3(...(c.focus ?? c.look)).sub(cam.position).dot(fwd)); fx.lens.cInf = c.blur ?? 0;
  return <><primitive object={world.root} dispose={null} />{post}</>;
};

/** the few on-screen words of the approved script, clear of the Shorts buttons (right edge and bottom) */
const Words: React.FC = () => {
  const f = useCurrentFrame();
  return <>{TEXTS.filter((t) => f >= t.a && f < t.b).map((t) => {
    const d = f - t.a, k = d < 6 ? 0.6 + 0.48 * easeOut(d / 5) : 1 + 0.08 * Math.max(0, 1 - (d - 5) / 4), size = t.size ?? 165;
    return <div key={t.s} style={{ position: "absolute", left: `${t.x ?? 50}%`, top: `${t.y ?? 10.5}%`, transform: `translateX(-50%) scale(${k})`, transformOrigin: "50% 40%", fontFamily: "Anton", fontSize: size, lineHeight: 1.12, letterSpacing: size * 0.012, textAlign: "center", whiteSpace: "pre", color: t.col ?? "#fff", WebkitTextStroke: `${size * 0.17}px #241726`, paintOrder: "stroke fill", strokeLinejoin: "round", filter: `drop-shadow(0 ${size * 0.05}px 0 #241726)` } as React.CSSProperties}>{t.s}</div>;
  })}</>;
};

const useFont = () => { const [h] = useState(() => delayRender("font")); useEffect(() => { new FontFace("Anton", `url(${staticFile("fonts/Anton-Regular.ttf")})`).load().then((x) => { (document.fonts as unknown as { add(f: FontFace): void }).add(x); continueRender(h); }); }, [h]); };
const dpr = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;

export const SpyTree: React.FC = () => {
  useFont();
  return (
    <AbsoluteFill style={{ background: "#241726" }}>
      <ThreeCanvas width={1080} height={1920} shadows {...(dpr() ? { dpr: dpr() } : {})} gl={{ antialias: false, stencil: false }} camera={{ fov: 42, near: 0.15, far: 700 }}><Inner /></ThreeCanvas>
      <Words />
    </AbsoluteFill>
  );
};
