# Text to speech worker for the web server (server/tts.mjs starts it). Uses Piper (offline, free) with one
# Vietnamese and one English voice, loaded once. Reads one JSON request per line on stdin:
#   {"id": 1, "lang": "vi" | "en", "text": "...", "out": "C:/.../cache/abc.wav", "speed": 1.0}
# and answers one JSON line on stdout: {"id": 1, "ok": true} or {"id": 1, "ok": false, "error": "..."}.
# Voices: <tts>/voices/vi_VN-vais1000-medium.onnx and en_US-lessac-medium.onnx (+ .onnx.json), see deploy/HUONG-DAN.md.
import json
import os
import sys
import wave

from piper_tts import PiperVoice, SynthesisConfig

VOICES = sys.argv[1]  # the voices folder
FILES = {'vi': 'vi_VN-vais1000-medium.onnx', 'en': 'en_US-lessac-medium.onnx'}

voices = {lang: PiperVoice.load(os.path.join(VOICES, name)) for lang, name in FILES.items()}
sys.stdout.reconfigure(encoding='utf-8')
sys.stdin.reconfigure(encoding='utf-8')
print(json.dumps({'ready': True}), flush=True)

for line in sys.stdin:
    try:
        req = json.loads(line)
    except ValueError:
        continue
    rid = req.get('id')
    try:
        voice = voices[req['lang']]
        out = req['out']
        tmp = out + '.part'
        # length_scale > 1 reads slower; kids get a slightly slow voice
        cfg = SynthesisConfig(length_scale=1 / max(0.5, min(1.5, float(req.get('speed', 1)))))
        with wave.open(tmp, 'wb') as w:
            voice.synthesize_wav(str(req['text']), w, syn_config=cfg)
        os.replace(tmp, out)
        print(json.dumps({'id': rid, 'ok': True}), flush=True)
    except Exception as e:  # keep serving the next request
        print(json.dumps({'id': rid, 'ok': False, 'error': str(e)[:200]}), flush=True)
