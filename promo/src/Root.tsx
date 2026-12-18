import {Composition} from 'remotion';
import {HubTitle} from './HubTitle';
import {MYDAY_FRAMES, MyDay} from './MyDay';
import {FAB_FRAMES, FabiolaGuide} from './FabiolaGuide';
import {BETWEEN60_FRAMES, BETWEEN_FRAMES, BetweenAssignments, BetweenAssignments60} from './BetweenAssignments';

// 720p at 30 fps, the same frame as media/hub-promo.mp4.
export const Root = () => (
  <>
    <Composition id="HubTitle" component={HubTitle} durationInFrames={90} fps={30} width={1280} height={720} />
    {/* Wide: between-assignments/SCRIPT.md. */}
    <Composition id="BetweenAssignments" component={BetweenAssignments} durationInFrames={BETWEEN_FRAMES} fps={30} width={1920} height={1080} />
    {/* The same video cut to 60 seconds (the timeline's SHORT). */}
    <Composition id="BetweenAssignments60" component={BetweenAssignments60} durationInFrames={BETWEEN60_FRAMES} fps={30} width={1920} height={1080} />
    {/* "My Day, explained": my-day/SCRIPT.md. */}
    <Composition id="MyDay" component={MyDay} durationInFrames={MYDAY_FRAMES} fps={30} width={1920} height={1080} defaultProps={{sound: 'music' as const}} />
    {/* The same video, tall, for a phone held upright: the one the app plays (media/my-day.mp4). */}
    <Composition id="MyDayTall" component={MyDay} durationInFrames={MYDAY_FRAMES} fps={30} width={1080} height={1920} defaultProps={{sound: 'voice' as const}} />
    {/* "The Hub, explained by Fabiola": fabiola-guide/SCRIPT.md. Tall. */}
    <Composition id="FabiolaGuide" component={FabiolaGuide} durationInFrames={FAB_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
