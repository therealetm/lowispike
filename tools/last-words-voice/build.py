#!/usr/bin/env python3
"""Records the companion's voice for the guided My last words (life-tree.js guide, 30 Nov 2026).

Same voices and settings as the tutorial (tools/tutorial-voice/build.py, Emmanuel Oct 24 2026: "Only utilize that voice from now on"):
    en  en-US-AvaNeural    de  de-DE-SeraphinaMultilingualNeural    es  es-ES-XimenaNeural    rate/pitch/volume +0
The words come from life-tree-core.js GUIDE (via node), so the app and the clips can never disagree: each clip's file name carries the
hash of its exact words (guideClip). Writes last-words-voice/<lang>/<key>-<hash>.mp3 and removes clips no sentence uses.

Usage:  python3 tools/last-words-voice/build.py     (needs: pip install --user edge-tts; the clips are committed)
"""
import asyncio, json, os, subprocess, sys

VOICES = {'en': 'en-US-AvaNeural', 'de': 'de-DE-SeraphinaMultilingualNeural', 'es': 'es-ES-XimenaNeural'}
PROXY = os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy') or None
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'last-words-voice')


def plan():
    js = ("const C=require('./life-tree-core.js');const o=[];C.GUIDE_KEYS.forEach(k=>[0,1,2].forEach(li=>o.push({k,li,lang:['en','de','es'][li],"
          "text:C.guideSay(k,li),file:C.guideClip(k,li)})));process.stdout.write(JSON.stringify(o))")
    return json.loads(subprocess.check_output(['node', '-e', js], cwd=ROOT))


async def record(voice, text, path):
    import edge_tts
    for attempt in range(4):
        try:
            com = edge_tts.Communicate(text, voice, rate='+0%', pitch='+0Hz', volume='+0%')
            if PROXY:
                com.proxy = PROXY
            audio = bytearray()
            async for ch in com.stream():
                if ch['type'] == 'audio':
                    audio.extend(ch['data'])
            if not audio:
                raise RuntimeError('no audio')
            with open(path, 'wb') as f:
                f.write(audio)
            return
        except Exception as e:
            if attempt == 3:
                raise
            await asyncio.sleep(2 + attempt * 2)


async def main():
    p = plan()
    want = set()
    for c in p:
        path = os.path.join(ROOT, c['file'])
        want.add(os.path.abspath(path))
        if os.path.exists(path):
            continue
        os.makedirs(os.path.dirname(path), exist_ok=True)
        await record(VOICES[c['lang']], c['text'], path)
        print('recorded', c['file'])
    for lang in VOICES:
        d = os.path.join(OUT, lang)
        if not os.path.isdir(d):
            continue
        for f in os.listdir(d):
            fp = os.path.abspath(os.path.join(d, f))
            if fp not in want:
                os.remove(fp)
                print('removed', fp)

asyncio.run(main())
