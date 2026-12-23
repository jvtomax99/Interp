# The right word: a 14-second film made entirely in code

A rainy window before dawn, an interpreter's desk. The phone buzzes, **dolor**
lifts off the screen, the Hub's sixteen tiles fly up and lock into the logo's
ring, the word goes through it and comes out as **pain** as the sun comes up.
Jose's ask, 2026-12-23, after seeing Alex Albert's pelican film: the same
method (Python driving Blender, no image, video or audio generator), on the
Hub's theme. A test shot, not in the app.

| File | What it does |
|---|---|
| `textures.py` | Draws the flat pictures: the phone screen (a real screenshot of the app, searched for "dolor"), the badge, the notepad, the city's windows |
| `scene.py` | The whole set, modelled, lit and animated; renders the frames with Blender's Cycles |
| `sound.py` | Every sound, synthesized |
| `finish.py` | Glow, vignette, grain, the end card; writes the mp4 |

```
pip install bpy numpy scipy pillow opencv-python-headless    # Blender 5.3 as a Python package
python3 textures.py <app screenshot, 1179 wide>
python3 scene.py frames 1 288 --w 1280 --spp 20 --noise .06  # about 25 s a frame on 4 cores; stops and resumes
python3 sound.py sound.wav
python3 finish.py frames sound.wav right-word.mp4
```

One frame: `python3 scene.py test 232,20 --w 640` (a comma list). A quick look
at the motion: `1 288 2 --w 384 --spp 6 --noise .3`.

- **Dr. Smiley is not in it**: he is drawn art, and a 3D copy would be off-model.
- **No patient information**: the notepad holds only note-taking symbols, the badge has no name or photo.
- The logo's tiles come from `../hub-blend/assets/icon-tiles.json`; the lettering is Inter (OFL).
- The words are clipped at the ring's plane in their material (`word_mat`), so one word turns into the other with no cut.
