import {Config} from '@remotion/cli/config';

Config.setVideoImageFormat('jpeg');
// Cloud sessions have Chromium preinstalled; elsewhere Remotion fetches its own.
if (process.env.REMOTION_BROWSER) Config.setBrowserExecutable(process.env.REMOTION_BROWSER);
// SmileyClock draws with WebGL. A cloud session has no graphics card, so it
// uses the software renderer there; on a real computer, the card.
Config.setChromiumOpenGlRenderer(process.env.REMOTION_BROWSER ? 'swangle' : 'angle');
