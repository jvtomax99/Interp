import {Composition} from 'remotion';
import {HubTitle} from './HubTitle';
import {SMILEY_CLOCK_FRAMES, SmileyClock} from './SmileyClock';

// 720p at 30 fps, the same frame as media/hub-promo.mp4.
export const Root = () => (
  <>
    <Composition id="HubTitle" component={HubTitle} durationInFrames={90} fps={30} width={1280} height={720} />
    {/* Upright, for phones: smiley-clock/SCRIPT.md. */}
    <Composition id="SmileyClock" component={SmileyClock} durationInFrames={SMILEY_CLOCK_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
