// Only "The Hub, explained by Fabiola", so it renders without the other videos' made files (public/myday, public/between).
//   npx remotion render src/fabiola-index.ts FabiolaGuide out/fabiola-guide.mp4
import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {FAB_FRAMES, FabiolaGuide} from './FabiolaGuide';

registerRoot(() => React.createElement(Composition, {id: 'FabiolaGuide', component: FabiolaGuide, durationInFrames: FAB_FRAMES, fps: 30, width: 1080, height: 1920}));
