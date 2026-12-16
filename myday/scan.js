// My Day (docs/features/my-day.md).
// Reads the text in a picture on the phone itself, with Tesseract (Apache 2.0, ocr7/LICENSE).
// A new version of it goes in a folder with a new name: sw.js keeps these big files and never fetches them again. The picture is never sent, and never saved by the app.
const here = new URL("./ocr7/", import.meta.url).href;

// Dark screenshots are turned to light ones, and small ones are made larger: the reader is best at dark text on white.
async function prepare(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    // A phone screenshot of an email table has letters about 10 pixels tall: doubled, the reader stops missing
    // short words ("FL", "IMUS"). Kept under 10 million pixels and 4096 a side, what an iPhone canvas can hold.
    const scale = Math.min(img.width < 1600 ? 2 : 1, 4096 / Math.max(img.width, img.height), Math.sqrt(1e7 / (img.width * img.height)));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
    const g = c.getContext("2d", { willReadFrequently: true });
    g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
    g.imageSmoothingQuality = "high";
    g.drawImage(img, 0, 0, c.width, c.height);
    const data = g.getImageData(0, 0, c.width, c.height), d = data.data;
    let sum = 0;
    for (let i = 0; i < d.length; i += 4) { const y = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]; d[i] = y; sum += y; }
    const flip = sum / (d.length / 4) < 110;
    // Grey text is made darker, so thin small letters do not fade into the page.
    for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = Math.max(0, Math.min(255, ((flip ? 255 - d[i] : d[i]) - 90) * 1.6));
    g.putImageData(data, 0, 0);
    return c;
  } finally { URL.revokeObjectURL(url); }
}

// Each picture gets a reader of its own, closed afterwards, so nothing of the picture stays in memory.
// signal: the person closed the sheet or chose another picture. QUIET: no sign of life for this long is a lost
// connection (the reader's files are 7 MB the first time), and the library itself would wait for ever.
const QUIET = 90000;
export async function wordsIn(file, onProgress = () => {}, signal) {
  const picture = await prepare(file);
  let fail, timer;
  const broken = new Promise((_, no) => { fail = no; });
  broken.catch(() => {});
  const alive = () => { clearTimeout(timer); timer = setTimeout(() => fail(new Error("the reader went quiet")), QUIET); };
  if (signal?.aborted) fail(new Error("stopped")); else signal?.addEventListener("abort", () => fail(new Error("stopped")), { once: true });
  alive();
  let reader = null;
  try {
    const { createWorker } = await Promise.race([broken, import("./ocr7/tesseract.js").then((m) => m.default ?? m)]);
    reader = createWorker("eng", 1, {
      workerPath: here + "worker.js", corePath: here + "core.js", langPath: here.slice(0, -1), workerBlobURL: false, cacheMethod: "none",
      logger: (m) => { alive(); if (m.status === "recognizing text") onProgress(m.progress); },
      errorHandler: (e) => fail(new Error(String(e))),
    });
    const worker = await Promise.race([broken, reader]);
    await Promise.race([broken, worker.setParameters({ tessedit_pageseg_mode: "11", preserve_interword_spaces: "1" })]);
    const { data } = await Promise.race([broken, worker.recognize(picture, {}, { text: false, blocks: true })]);
    // The words, and the picture's height, which tells the phone's own clock at the top from a case.
    return Object.assign((data.blocks ?? []).flatMap((b) => b.paragraphs).flatMap((p) => p.lines).flatMap((l) => l.words).filter((w) => w.confidence > 25).map((w) => ({ text: w.text, ...w.bbox })), { height: picture.height });
  } finally {
    clearTimeout(timer);
    reader?.then((w) => w.terminate()).catch(() => {});
    picture.width = picture.height = 0;
  }
}
