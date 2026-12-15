# Text to speech worker for the web server (server/tts.mjs starts it). Reads one JSON request per line on stdin:
#   Piper (offline): {"id": 1, "engine": "piper", "lang": "vi" | "en", "text": "...", "out": ".../abc.wav", "speed": 1.0}
#   online voice:    {"id": 2, "engine": "edge", "voice": "vi-VN-HoaiMyNeural", "text": "...", "out": ".../abc.mp3", "rate": "+0%"}
# and answers one JSON line on stdout: {"id": 1, "ok": true} or {"id": 1, "ok": false, "error": "..."}.
# Piper voices: <tts>/voices/vi_VN-vais1000-medium.onnx and en_US-lessac-medium.onnx (+ .onnx.json), see deploy/HUONG-DAN.md.
# The online voice uses the package edge-tts (needs the internet); either part may be missing.
import asyncio
import json
import os
import sys
import wave

VOICES = sys.argv[1]  # the voices folder
FILES = {'vi': 'vi_VN-vais1000-medium.onnx', 'en': 'en_US-lessac-medium.onnx'}

voices = {}
try:
    from piper_tts import PiperVoice, SynthesisConfig
    if all(os.path.exists(os.path.join(VOICES, f)) for f in FILES.values()):
        voices = {lang: PiperVoice.load(os.path.join(VOICES, name)) for lang, name in FILES.items()}
except ImportError:
    pass
try:
    import edge_tts
except ImportError:
    edge_tts = None

sys.stdout.reconfigure(encoding='utf-8')
sys.stdin.reconfigure(encoding='utf-8')
print(json.dumps({'ready': True, 'piper': bool(voices), 'edge': bool(edge_tts)}), flush=True)


async def edge(req, tmp):
    await edge_tts.Communicate(str(req['text']), req['voice'], rate=req.get('rate', '+0%')).save(tmp)


for line in sys.stdin:
    try:
        req = json.loads(line)
    except ValueError:
        continue
    rid = req.get('id')
    out = req.get('out', '')
    try:
        tmp = out + '.part'
        if req.get('engine') == 'edge':
            if not edge_tts:
                raise RuntimeError('edge-tts is not installed')
            asyncio.run(edge(req, tmp))
            if os.path.getsize(tmp) < 200:
                raise RuntimeError('empty audio')
        else:
            if not voices:
                raise RuntimeError('no Piper voices')
            # length_scale > 1 reads slower; kids get a slightly slow voice
            cfg = SynthesisConfig(length_scale=1 / max(0.5, min(1.5, float(req.get('speed', 1)))))
            with wave.open(tmp, 'wb') as w:
                voices[req['lang']].synthesize_wav(str(req['text']), w, syn_config=cfg)
        os.replace(tmp, out)
        print(json.dumps({'id': rid, 'ok': True}), flush=True)
    except Exception as e:  # keep serving the next request
        try:
            os.remove(out + '.part')
        except Exception:
            pass
        print(json.dumps({'id': rid, 'ok': False, 'error': str(e)[:200]}), flush=True)
