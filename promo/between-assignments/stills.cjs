// Draws single frames of the video, for checking a change without rendering it all.
//
//   node between-assignments/stills.cjs <folder> <scale> <frame> [frame...]
//   node between-assignments/stills.cjs /tmp/look 0.5 544 550 572
//   node between-assignments/stills.cjs /tmp/look 0.5 --cut=60 908 934      frames of the 60-second cut
//
// Writes <folder>/fNNNN.png. One bundle and one browser for all of them, so twenty
// stills cost about as much as three. sheet.py puts them on one page.
// In a cloud session set REMOTION_BROWSER first (README, "Between assignments").
const fs = require('fs');
const path = require('path');
const {bundle} = require('@remotion/bundler');
const {renderStill, selectComposition, openBrowser} = require('@remotion/renderer');

const root = path.join(__dirname, '..');

(async () => {
	const short = process.argv.includes('--cut=60');
	const [outDir, scale, ...frames] = process.argv.slice(2).filter((a) => a !== '--cut=60');
	if (!outDir || !Number(scale) || !frames.length) {
		console.error('usage: node between-assignments/stills.cjs <folder> <scale> <frame> [frame...]');
		process.exit(1);
	}
	fs.mkdirSync(outDir, {recursive: true});
	const exe = process.env.REMOTION_BROWSER || undefined;
	const chromiumOptions = {gl: 'swangle'};
	const serveUrl = await bundle({entryPoint: path.join(root, 'src/index.ts'), publicDir: path.join(root, 'public')});
	const browser = await openBrowser('chrome', {browserExecutable: exe, chromiumOptions});
	const shared = {serveUrl, puppeteerInstance: browser, browserExecutable: exe, chromiumOptions};
	const composition = await selectComposition({...shared, id: short ? 'BetweenAssignments60' : 'BetweenAssignments'});
	const t0 = Date.now();
	for (const f of frames) {
		const output = path.join(outDir, 'f' + String(f).padStart(4, '0') + '.png');
		try {
			await renderStill({...shared, composition, output, frame: Number(f), scale: Number(scale), logLevel: 'error'});
		} catch (e) {
			console.log('frame', f, 'failed:', String((e && e.message) || e).slice(0, 1500));
		}
	}
	console.log(frames.length, 'stills in', ((Date.now() - t0) / 1000).toFixed(1), 's, in', outDir);
	await browser.close({silent: true});
})().catch((e) => {
	console.error(String((e && e.stack) || e).slice(0, 3000));
	process.exit(1);
});
