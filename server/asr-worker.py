# Speech recognition worker for the web server (server/asr.mjs starts one). English speaking practice (THIET-KE-BAI-NOI.md).
# Reads one JSON request per line on stdin:
#   {"id": 1, "in": ".../take.webm", "prompt": "This is my school bag.", "out": ".../abc.ogg"}
# hears the recording with faster-whisper (CPU, int8, English), and when "out" is given also writes the recording again
# as small Opus (mono, 16 kHz, 16 kbit/s, Ogg) for parents / the teacher to listen to later.
# Answers one JSON line on stdout: {"id": 1, "ok": true, "text": "this is my school bag", "sec": 2.4}
# or {"id": 1, "ok": false, "error": "..."}.
# The model lives in <asr dir> (downloaded once by deploy/cai-nghe-noi.ps1, or on the first start when it is missing).
import json
import os
import sys

MODEL_DIR = sys.argv[1]           # <tts>/asr
MODEL = sys.argv[2] if len(sys.argv) > 2 else 'base.en'
MAX_SEC = 20.0                     # a longer recording is refused (the page stops at 15 s)

sys.stdout.reconfigure(encoding='utf-8')
sys.stdin.reconfigure(encoding='utf-8')


def answer(rid, **kw):
    print(json.dumps({'id': rid, **kw}), flush=True)


def drop(path):
    try:
        os.remove(path)
    except OSError:
        pass


def to_opus(src, out):
    """The recording again as Ogg Opus, mono 16 kHz, 16 kbit/s (about 2 KB a second)."""
    import av
    part = out + '.part'
    with av.open(src) as inp, av.open(part, mode='w', format='ogg') as dst:
        stream = dst.add_stream('libopus', rate=16000)
        stream.bit_rate = 16000
        stream.layout = 'mono'
        res = av.AudioResampler(format='s16', layout='mono', rate=16000)
        for frame in inp.decode(audio=0):
            for f in res.resample(frame):
                for p in stream.encode(f):
                    dst.mux(p)
        for f in res.resample(None):
            for p in stream.encode(f):
                dst.mux(p)
        for p in stream.encode(None):
            dst.mux(p)
    os.replace(part, out)


def main():
    from faster_whisper import WhisperModel
    model = WhisperModel(MODEL, device='cpu', compute_type='int8', download_root=MODEL_DIR, cpu_threads=max(1, (os.cpu_count() or 2) // 2))
    print(json.dumps({'ready': True}), flush=True)
    for line in sys.stdin:
        try:
            req = json.loads(line)
        except ValueError:
            continue
        rid = req.get('id')
        try:
            src = req['in']
            # the sentence the child was asked to say helps the model with a child's voice and a Vietnamese accent
            segs, info = model.transcribe(src, language='en', beam_size=1, temperature=0.0,
                                          initial_prompt=str(req.get('prompt', ''))[:200] or None,
                                          condition_on_previous_text=False, vad_filter=False)
            if info.duration > MAX_SEC:
                raise ValueError('too_long')
            text = ' '.join(s.text.strip() for s in segs).strip()
            if req.get('out'):
                to_opus(src, req['out'])
            answer(rid, ok=True, text=text, sec=round(info.duration, 2))
        except Exception as e:  # keep serving the next request
            if req.get('out'):
                drop(req['out'] + '.part')
            answer(rid, ok=False, error=str(e)[:200])


main()
