# Text to speech worker for the web server (server/tts.mjs starts two: one 'piper', one 'edge').
# Reads one JSON request per line on stdin:
#   piper (offline): {"id": 1, "lang": "vi" | "en", "text": "...", "out": ".../abc.wav", "speed": 1.0}
#   edge (online):   {"id": 2, "voice": "vi-VN-HoaiMyNeural", "text": "...", "out": ".../abc.mp3", "rate": "+0%"}
# and answers one JSON line on stdout: {"id": 1, "ok": true} or {"id": 1, "ok": false, "error": "..."}.
# Piper works one text at a time (it uses the CPU); edge works on several at once (it waits on the network).
# Piper voices: <tts>/voices/vi_VN-vais1000-medium.onnx and en_US-lessac-medium.onnx (+ .onnx.json), see deploy/HUONG-DAN.md.
import asyncio
import json
import os
import sys
import wave

ROLE = sys.argv[1]    # 'piper' or 'edge'
VOICES = sys.argv[2]  # the Piper voices folder
FILES = {'vi': 'vi_VN-vais1000-medium.onnx', 'en': 'en_US-lessac-medium.onnx'}
EDGE_AT_ONCE = 4

sys.stdout.reconfigure(encoding='utf-8')
sys.stdin.reconfigure(encoding='utf-8')


def answer(rid, ok, error=''):
    print(json.dumps({'id': rid, 'ok': True} if ok else {'id': rid, 'ok': False, 'error': str(error)[:200]}), flush=True)


def drop(path):
    try:
        os.remove(path)
    except OSError:
        pass


if ROLE == 'edge':
    import edge_tts

    async def one(req, gate):
        rid, out = req.get('id'), req.get('out', '')
        async with gate:
            try:
                await edge_tts.Communicate(str(req['text']), req['voice'], rate=req.get('rate', '+0%')).save(out + '.part')
                if os.path.getsize(out + '.part') < 200:
                    raise RuntimeError('empty audio')
                os.replace(out + '.part', out)
                answer(rid, True)
            except Exception as e:  # keep serving the next request
                drop(out + '.part')
                answer(rid, False, e)

    async def main():
        gate = asyncio.Semaphore(EDGE_AT_ONCE)
        loop = asyncio.get_running_loop()
        print(json.dumps({'ready': True}), flush=True)
        while True:
            line = await loop.run_in_executor(None, sys.stdin.readline)
            if not line:
                break
            try:
                req = json.loads(line)
            except ValueError:
                continue
            asyncio.ensure_future(one(req, gate))

    asyncio.run(main())
else:
    from piper_tts import PiperVoice, SynthesisConfig
    voices = {lang: PiperVoice.load(os.path.join(VOICES, name)) for lang, name in FILES.items()}
    print(json.dumps({'ready': True}), flush=True)
    for line in sys.stdin:
        try:
            req = json.loads(line)
        except ValueError:
            continue
        rid, out = req.get('id'), req.get('out', '')
        try:
            # length_scale > 1 reads slower; kids get a slightly slow voice
            cfg = SynthesisConfig(length_scale=1 / max(0.5, min(1.5, float(req.get('speed', 1)))))
            with wave.open(out + '.part', 'wb') as w:
                voices[req['lang']].synthesize_wav(str(req['text']), w, syn_config=cfg)
            os.replace(out + '.part', out)
            answer(rid, True)
        except Exception as e:  # keep serving the next request
            drop(out + '.part')
            answer(rid, False, e)
