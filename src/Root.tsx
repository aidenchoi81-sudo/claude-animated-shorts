import React from "react";
import { Composition } from "remotion";
import { BridgeShort, BRIDGE_FRAMES } from "../templates/bridge/Bridge";
import { RaincoatWalk } from "./videos/raincoat/Scene";
import { FPS as RAINCOAT_FPS, TOTAL as RAINCOAT_FRAMES } from "./videos/raincoat/story";
import { Postmaster } from "./videos/postmaster/Scene";
import { FPS as POSTMASTER_FPS, TOTAL as POSTMASTER_FRAMES } from "./videos/postmaster/story";
import { SpyTree } from "./videos/spytree/Scene";
import { FPS as SPYTREE_FPS, TOTAL as SPYTREE_FRAMES } from "./videos/spytree/story";

// Every short gets one Composition here. New shorts live in src/videos/<name>/ (copied from templates/bridge/).
export const Root: React.FC = () => (
  <>
    <Composition id="BridgeShort" component={BridgeShort} durationInFrames={BRIDGE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="RaincoatWalk" component={RaincoatWalk} durationInFrames={RAINCOAT_FRAMES} fps={RAINCOAT_FPS} width={1080} height={1920} />
    <Composition id="Postmaster" component={Postmaster} durationInFrames={POSTMASTER_FRAMES} fps={POSTMASTER_FPS} width={1080} height={1920} />
    <Composition id="SpyTree" component={SpyTree} durationInFrames={SPYTREE_FRAMES} fps={SPYTREE_FPS} width={1080} height={1920} />
  </>
);
