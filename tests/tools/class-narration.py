#!/usr/bin/env python3
"""Records a class's narration, one mp3 per slide, into classes/<id>/audio/.

Each slide's clip says its `say` text from class.json: English, a short
pause, then Spanish (Spanish first when the slide has "spanishFirst").
A clip is named <slide id>.<hash>.mp3, the hash covering the voices and the
words, so re-recording with new words or a new voice gives a new name and no
phone can keep an old clip; moving a slide re-records nothing. The tool writes each clip's path and length
(`audio`, `seconds`) and the voices used (`voices`) back into class.json, and
removes clips no slide points at any more.

    python3 tests/tools/class-narration.py lvad            record what changed
    python3 tests/tools/class-narration.py lvad --dry      list it, count characters

Voice engine: Kokoro (free, runs on this machine). Needs
`pip install kokoro-onnx soundfile` and the model files kokoro-v1.0.onnx and
voices-v1.0.bin from the kokoro-onnx GitHub release model-files-v1.0 (about
350 MB) in the folder named by KOKORO_DIR. ffmpeg makes the mp3.
English voice af_heart, Spanish ef_dora read as Latin American (es-419), the
settings the LVAD deck was made with (docs/features/classes-lvad-source/).
Jose checks the voices by ear before a class goes to the team.
"""
import hashlib, json, os, subprocess, sys, tempfile

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
VOICES = {
    "engine": "Kokoro v1.0",
    "en": {"voice": "af_heart", "lang": "en-us", "speed": 0.95},
    "es": {"voice": "ef_dora", "lang": "es-419", "speed": 0.92},
}
GAP, HEAD, TAIL = 0.9, 0.3, 0.4  # seconds of silence: between languages, before, after


def whole(v):
    # 1.0 is written as 1, the way JavaScript reads it back
    # (tests/suites/classes-format.mjs recomputes this hash).
    if isinstance(v, float) and v.is_integer(): return int(v)
    if isinstance(v, dict): return {k: whole(x) for k, x in v.items()}
    if isinstance(v, list): return [whole(x) for x in v]
    return v


def clip_hash(slide):
    say = slide["say"]
    blob = json.dumps(whole([VOICES, say["en"], say["es"], bool(slide.get("spanishFirst"))]), ensure_ascii=False, sort_keys=True)
    return hashlib.sha1(blob.encode("utf-8")).hexdigest()[:8]


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    dry = "--dry" in sys.argv
    if len(args) != 1:
        sys.exit(__doc__)
    cid = args[0]
    cdir = os.path.join(ROOT, "classes", cid)
    path = os.path.join(cdir, "class.json")
    with open(path, encoding="utf-8") as f:
        doc = json.load(f)
    adir = os.path.join(cdir, "audio")
    os.makedirs(adir, exist_ok=True)

    def save():
        with open(path, "w", encoding="utf-8") as f:
            json.dump(doc, f, ensure_ascii=False, indent=1)
            f.write("\n")

    todo, moved = [], False
    for s in doc["slides"]:
        name = f"audio/{s['id']}.{clip_hash(s)}.mp3"
        if os.path.exists(os.path.join(cdir, name)):
            if s.get("audio") != name and not dry:
                s["audio"] = name; moved = True  # the same words, already recorded
        else:
            todo.append((s, name))
    if moved:
        save()
    chars = sum(len(s["say"]["en"]) + len(s["say"]["es"]) for s, _ in todo)
    print(f"{len(todo)} of {len(doc['slides'])} clips to record, {chars} characters")
    if dry:
        return
    if not todo:
        tidy(doc, adir)
        return

    import numpy as np, soundfile as sf
    from kokoro_onnx import Kokoro
    kdir = os.environ.get("KOKORO_DIR", ".")
    k = Kokoro(os.path.join(kdir, "kokoro-v1.0.onnx"), os.path.join(kdir, "voices-v1.0.bin"))

    def speak(text, lang):
        v = VOICES[lang]
        a, sr = k.create(text, voice=v["voice"], speed=v["speed"], lang=v["lang"])
        return a, sr

    for s, name in todo:
        en, sr = speak(s["say"]["en"], "en")
        es, _ = speak(s["say"]["es"], "es")
        z = lambda sec: np.zeros(int(sr * sec), dtype=en.dtype)
        parts = [z(HEAD)] + ([es, z(GAP), en] if s.get("spanishFirst") else [en, z(GAP), es]) + [z(TAIL)]
        wav = np.concatenate(parts)
        with tempfile.NamedTemporaryFile(suffix=".wav") as t:
            sf.write(t.name, wav, sr)
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", t.name, "-ac", "1", "-ar", "24000",
                            "-c:a", "libmp3lame", "-b:a", "56k", os.path.join(cdir, name)], check=True)
        s["audio"] = name
        s["seconds"] = round(len(wav) / sr, 1)
        doc["voices"] = VOICES
        save()  # after every clip
        print(f"  {name}  {s['seconds']} s", flush=True)
    tidy(doc, adir)


def tidy(doc, adir):
    keep = {os.path.basename(s["audio"]) for s in doc["slides"] if s.get("audio")}
    for fn in os.listdir(adir):
        if fn.endswith(".mp3") and fn not in keep:
            os.remove(os.path.join(adir, fn))
            print("  removed", fn)
    total = sum(s.get("seconds", 0) for s in doc["slides"])
    print(f"done: {round(total / 60, 1)} minutes of narration")


if __name__ == "__main__":
    main()
