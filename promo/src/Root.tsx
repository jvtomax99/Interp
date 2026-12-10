import {Composition} from 'remotion';
import {HubTitle} from './HubTitle';
import {BETWEEN_FRAMES, BetweenAssignments} from './BetweenAssignments';

// 720p at 30 fps, the same frame as media/hub-promo.mp4.
export const Root = () => (
  <>
    <Composition id="HubTitle" component={HubTitle} durationInFrames={90} fps={30} width={1280} height={720} />
    {/* Wide: between-assignments/SCRIPT.md. */}
    <Composition id="BetweenAssignments" component={BetweenAssignments} durationInFrames={BETWEEN_FRAMES} fps={30} width={1920} height={1080} />
  </>
);
