// Settings for the Remotion CLI (studio, render). bridge-stills.mjs reads the same environment variables.
import { Config } from "@remotion/cli/config";

// GPU through ANGLE on Windows and Mac; software rendering on Linux servers without a GPU.
const gl = process.env.REMOTION_GL ?? (process.platform === "linux" ? "swangle" : "angle");
Config.setChromiumOpenGlRenderer(gl as "angle" | "swangle");
Config.setDelayRenderTimeoutInMilliseconds(180000);
// Without this, Remotion downloads its own headless browser on first use.
if (process.env.REMOTION_BROWSER) Config.setBrowserExecutable(process.env.REMOTION_BROWSER);
