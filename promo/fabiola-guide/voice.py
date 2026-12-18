"""The one voice of the Hub's tour, guided by Valentina (fabiola-guide/SCRIPT.md).

  python3 fabiola-guide/voice.py          writes out/fabiola/valentina/voice/*.mp3 and public/fabiola/voice.json

Kling writes a new voice for each of her clips, so every clip's speech is changed to one stand-in
voice (ElevenLabs speech to speech: her timing is kept, so her lips still match), and the lines
over the app are read by the same voice. Each result is then transcribed, so voice.json records
the words that were actually said and when the speech starts and ends. The clips and the voice
are bought: they stay in out/, never in the repo. Made lines are kept; delete one to make it again.
In a cloud session the key is added by the proxy; elsewhere set ELEVEN_API_KEY.
"""
import re, json, os, subprocess, sys
VOICE = 'FGLJyeekUzxl8M3CTG9M'          # "Laura", a warm bilingual Latina voice from ElevenLabs' library, for Valentina the invented guide (2026-12-18). The first cut used Fabiola's own cloned voice; she asked for her face and voice to come out.
KEY = os.environ.get('ELEVEN_API_KEY', 'dummy')
here = os.path.dirname(os.path.abspath(__file__)); out = os.path.join(here, '..', 'out', 'fabiola', 'valentina'); vo = os.path.join(out, 'voice')
os.makedirs(vo, exist_ok=True)
# Her clips (the file in out/fabiola/valentina/), then the lines over the app.
CLIPS = {'f0': 'intro-draft.mp4', 'f1': 'line1-draft.mp4', 'f2': 'line2-draft.mp4', 'f3': 'line3-draft.mp4', 'f4': 'line4-draft.mp4', 'f5': 'line5-draft.mp4', 'f6': 'line6-draft.mp4', 'f7': 'line7-draft.mp4'}
# A clip finished in full quality (lineN-final.mp4) takes its draft's place: its speech is timed a little differently, so its voice is made from its own sound.
CLIPS = {k: (f.replace('-draft', '-final') if os.path.exists(os.path.join(out, f.replace('-draft', '-final'))) else f) for k, f in CLIPS.items()}
LINES = {
 'a1a': "Our glossary is sorted by specialty. Search without accents, tap to hear a term out loud, and when you add or fix one, every teammate's phone gets it.",
 'a1b': "Not in the glossary yet? Look up a term searches trusted sources. And Translate gives you a quick rendering of a short text, and tells you when not to rely on it.",
 'a2a': "He answers from our own terms and approved team notes, shows where the answer came from, and you can correct him.",
 'a3a': "Find the doctor by region and place. You get their likely terms, and the tips your teammates left.",
 'a4a': "In the 3D Body, tap a body part and read its name in English and Spanish.",
 'a4b': "Documents holds blank hospital forms, like the Spanish advance directive. And Classes are mini lessons you watch and hear, slide by slide, in both languages.",
 'a5a': "The Daily Drill is three short rounds a day. Term Review brings back the terms you need to repeat, and your knowledge brain grows as you learn.",
 # "deetchos" is how the voice has to be given "dichos" to say it the Spanish way.
 'a5b': "Practice false friends, sound-alikes by ear, deetchos and what doctors say, and train your memory for consecutive interpreting.",
 'a5c': "Studying for the Core C.H.I. exam? Take practice quizzes, see what to study next, and watch your own hospital campus grow as you practice.",
 'a6a': "Team Chat has a channel for each region, with mentions and announcements that reach your phone even when it is locked. Training and Events shows new continuing education as it is posted.",
 'a6b': "And My Day keeps your own cases on your phone, with an alert before each one. They are your reminders, not the official schedule.",
}
def curl(*a): return subprocess.run(['curl', '-sS', '--fail-with-body', '-H', 'xi-api-key: ' + KEY, *a], check=True, capture_output=True).stdout
def heard(mp3):
    d = json.loads(curl('-X', 'POST', 'https://api.elevenlabs.io/v1/speech-to-text', '-F', 'model_id=scribe_v1', '-F', 'file=@' + mp3))
    w = [x for x in d['words'] if x['type'] == 'word']
    return {'said': d['text'], 'from': w[0]['start'], 'to': w[-1]['end']}
def secs(f): return float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], capture_output=True, text=True).stdout)
# Every line gets the same finish, so her on-camera lines and the lines over the app sound like one recording:
# rumble and hiss out, sharp S's tamed, a little mud out and a little clarity and air in, the level evened,
# then set to one loudness without the pumping a one-pass loudness filter adds (measured first, then moved).
TONE = 'highpass=f=85,afftdn=nr=8:nf=-52,deesser=i=0.35,equalizer=f=260:t=q:w=1.1:g=-1.5,equalizer=f=3200:t=q:w=1.0:g=2,highshelf=f=9000:g=2.5,acompressor=threshold=-21dB:ratio=3:attack=8:release=140:makeup=2'
def master(src, dst):
    m = subprocess.run(['ffmpeg', '-hide_banner', '-i', src, '-af', TONE + ',loudnorm=I=-16:TP=-1.5:LRA=7:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
    j = json.loads(m[m.rindex('{'):m.rindex('}') + 1])
    norm = f"loudnorm=I=-16:TP=-1.5:LRA=7:linear=true:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}"
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', src, '-af', TONE + ',' + norm + ',alimiter=limit=0.84', '-ar', '48000', '-b:a', '192k', dst], check=True)
res = {}
for k, f in CLIPS.items():
    src = os.path.join(out, f); mp3 = os.path.join(vo, k + '.mp3')
    if not os.path.exists(src): print('missing', f); continue
    if not os.path.exists(mp3) or os.path.getmtime(mp3) < os.path.getmtime(src):
        wav = os.path.join(vo, k + '.src.wav'); subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', src, '-vn', '-ac', '1', '-ar', '44100', wav], check=True)
        # Kling's draft sound is rough, so it is cleaned to the bare voice first; the change of voice then has less to copy wrong.
        clean = os.path.join(vo, k + '.clean.mp3'); open(clean, 'wb').write(curl('-X', 'POST', 'https://api.elevenlabs.io/v1/audio-isolation', '-F', 'audio=@' + wav))
        open(mp3, 'wb').write(curl('-X', 'POST', f'https://api.elevenlabs.io/v1/speech-to-speech/{VOICE}?output_format=mp3_44100_128', '-F', 'model_id=eleven_multilingual_sts_v2', '-F', 'remove_background_noise=true',
            '-F', 'voice_settings=' + json.dumps({'stability': 0.55, 'similarity_boost': 0.85, 'style': 0.0, 'use_speaker_boost': True}), '-F', 'audio=@' + clean)); os.remove(wav); os.remove(clean)
    res[k] = {'clip': f, 'secs': secs(src), **heard(mp3)}; print(k, res[k])
for k, text in LINES.items():
    mp3 = os.path.join(vo, k + '.mp3')
    # A cloned voice can open a line with a filler ("Eh,") or misread a word, so a take is kept only when what
    # was heard has the line's own first word and no extra words; up to six takes, then the last one stands.
    words = lambda t: re.findall(r"[a-z0-9']+", t.lower())
    for take in range(6):
        pace = os.path.join(out, '..', 'voice', k + '.mp3')   # the first cut's reading of this line
        if not os.path.exists(mp3) and os.path.exists(pace):
            # The film is cut to that reading's rhythm (a slower voice made it 35 s longer and the cuts dragged),
            # so the new voice is laid over it: same timing and melody, the new voice's sound.
            open(mp3, 'wb').write(curl('-X', 'POST', f'https://api.elevenlabs.io/v1/speech-to-speech/{VOICE}?output_format=mp3_44100_128', '-F', 'model_id=eleven_multilingual_sts_v2',
                '-F', 'voice_settings=' + json.dumps({'stability': 0.55, 'similarity_boost': 0.85, 'style': 0.0, 'use_speaker_boost': True}), '-F', 'audio=@' + pace))
        if not os.path.exists(mp3):
            body = json.dumps({'text': text, 'model_id': 'eleven_multilingual_v2', 'seed': 1000 + take, 'voice_settings': {'stability': 0.6, 'similarity_boost': 0.8, 'style': 0.15}})
            open(mp3, 'wb').write(curl('-X', 'POST', f'https://api.elevenlabs.io/v1/text-to-speech/{VOICE}?output_format=mp3_44100_128', '-H', 'Content-Type: application/json', '-d', body))
        h = heard(mp3); w, g = words(text), words(h['said'])
        if g[:1] == w[:1] and len(g) <= len(w) + 1 and not {'chai', 'eh', 'uh', 'um', 'details'} & set(g): break
        print(k, 'take', take, 'not kept:', h['said'][:60]); os.remove(mp3) if take < 5 else None
    res[k] = {'secs': secs(mp3), 'want': text, **h}; print(k, res[k])
pub = os.path.join(here, '..', 'public', 'fabiola'); os.makedirs(pub, exist_ok=True)
json.dump(res, open(os.path.join(pub, 'voice.json'), 'w'), indent=1)
# What the video loads: her clips as they are (their own sound is not used) and every line at one loudness.
med = os.path.join(pub, 'media'); os.makedirs(med, exist_ok=True)
for k, v in res.items():
    if 'clip' in v: subprocess.run(['cp', os.path.join(out, v['clip']), os.path.join(med, k + '.mp4')], check=True)
    master(os.path.join(vo, k + '.mp3'), os.path.join(med, k + '.mp3'))
