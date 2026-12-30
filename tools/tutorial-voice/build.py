#!/usr/bin/env python3
"""Records the tutorial's voice clips (tutorial-voice.js reads them; TUTORIAL.md "Voice").

THE TUTORIAL VOICE (Oct 24 2026, Emmanuel: "Only utilize that voice from now on going, and make sure it's saved in the files"):
only these recorded Microsoft neural voices, made only with this script, never the old text-to-speech (device / Web Speech) voice:
    en  en-US-AvaNeural                    de  de-DE-SeraphinaMultilingualNeural          es  es-ES-XimenaNeural
    engine edge-tts (pip, tested with 7.x), rate +0%, pitch +0Hz, volume +0%, its default 24 kHz mono 48 kbit/s mp3, WordBoundary
    timings. Every tour card is recorded, including the What's New card of the current release (version.json news) that a release
    without a tour step shows. tests/tutorial-voice-only.test.cjs fails when a card has no clip from these voices.
    30 Dec 2026 (the owner wants the tutorial in the assistant's own voice): the tour's cards are recordings made for us and marked own: 1;
    tools/own-voice/take.py puts them in, this script keeps them. The voices above read every other card.

Usage:  python3 tools/tutorial-voice/build.py            # records only cards whose words changed, removes clips no card uses
        python3 tools/tutorial-voice/build.py --all      # records everything again
Needs:  pip install --user edge-tts   (Microsoft's neural voices; the clips are committed, so the app needs nothing at runtime)

What is said for each card comes from tutorial-voice.js spoken() (via node), so the app and the clips can never disagree about the
words. Writes tutorial-voice/<lang>/<key>.mp3 and tutorial-voice-data.js (per clip: file, hash, the exact words said, length and
each word's start in ms with its place in the words). tests/tutorial-voice.test.cjs fails when a card's words and its clip differ.
"""
import asyncio, hashlib, json, os, subprocess, sys

APPROVED = {'en': 'en-US-AvaNeural', 'de': 'de-DE-SeraphinaMultilingualNeural', 'es': 'es-ES-XimenaNeural'}
SETTINGS = {'rate': '+0%', 'pitch': '+0Hz', 'volume': '+0%'}
# Nov 6 2026: a cloud session reaches the voices only through its HTTPS proxy (edge-tts does not read it from the environment)
PROXY = os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy') or None
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'tutorial-voice')
DATA = os.path.join(ROOT, 'tutorial-voice-data.js')
OWN = os.path.join(ROOT, 'voices', 'tour-notes.json')  # 30 Dec 2026: the cards somebody recorded for us (tools/own-voice/take.py), used as long as the words are the same
SIDE = '/tmp/lowi-tutorial-voice'  # each clip's timings as soon as it is recorded, so an interrupted run picks up where it stopped


def plan():
    """every tour card in every language, plus the current What's New card (tutorial-voice.js cards())"""
    js = ("const V=require('./tutorial-voice.js'),S=require('./tutorial-steps.js'),ver=require('./version.json');"
          "process.stdout.write(JSON.stringify({voices:V.VOICES,plan:V.plan(V.cards(S,ver.news))}))")
    p = json.loads(subprocess.check_output(['node', '-e', js], cwd=ROOT))
    if p['voices'] != APPROVED:  # the voice is fixed; a different one needs Emmanuel's say-so (DECISIONS.md, Oct 24 2026)
        sys.exit('tutorial-voice.js VOICES %r are not the approved tutorial voices %r' % (p['voices'], APPROVED))
    return p


def load_old():
    if not os.path.exists(DATA):
        return {}
    js = "global.window=undefined;const d=require('./tutorial-voice-data.js');process.stdout.write(JSON.stringify(d.clips||{}))"
    try:
        return json.loads(subprocess.check_output(['node', '-e', js], cwd=ROOT))
    except Exception:
        return {}


def locate(text, words):
    """each spoken word's [start ms, char start, char end] in text"""
    out, pos = [], 0
    for ms, w in words:
        i = text.find(w, pos)
        if i < 0:
            i = text.lower().find(w.lower(), pos)
        if i < 0:
            continue
        out.append([ms, i, i + len(w)])
        pos = i + len(w)
    return out


async def record(voice, text, path):
    import edge_tts
    for attempt in range(4):
        try:
            com = edge_tts.Communicate(text, voice, boundary='WordBoundary', **SETTINGS)
            if PROXY:
                com.proxy = PROXY
            words, audio = [], bytearray()
            async for ch in com.stream():
                if ch['type'] == 'audio':
                    audio.extend(ch['data'])
                elif ch['type'] == 'WordBoundary':
                    words.append((round(ch['offset'] / 10000), ch['text']))
            if not audio:
                raise RuntimeError('no audio')
            with open(path, 'wb') as f:
                f.write(audio)
            return words
        except Exception as e:  # network hiccup: try again
            if attempt == 3:
                raise
            await asyncio.sleep(2 + attempt * 2)


def duration_ms(path):
    try:
        o = subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path])
        return round(float(o.strip()) * 1000)
    except Exception:  # no ffprobe: stop instead of writing d = 0 (the voice test fails on it; Oct 22 2026)
        sys.exit('ffprobe is needed for clip lengths: sudo apt-get install -y ffmpeg')


async def main():
    every = '--all' in sys.argv
    p = plan()
    voices, old = p['voices'], load_old()
    own = json.load(open(OWN, encoding='utf-8')) if os.path.exists(OWN) else {}
    clips, made, kept = {}, 0, 0
    todo = []
    for item in p['plan']:
        lang, key, text = item['lang'], item['key'], item['s']
        voice = voices.get(lang, '')
        h = hashlib.sha1((voice + '\n' + text).encode('utf-8')).hexdigest()[:10]
        fname = key.replace('~', '_') + '.mp3'
        path = os.path.join(OUT, lang, fname)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        mine = own.get(lang + '/' + key)
        if mine and mine['s'].replace('\u2019', "'") == text.replace('\u2019', "'") and os.path.exists(path) and duration_ms(path) == mine['d']:
            clips.setdefault(lang, {})[key] = {'f': fname, 'h': hashlib.sha1(('own\n' + text).encode('utf-8')).hexdigest()[:10], 's': text, 'd': mine['d'], 'w': mine['w'], 'own': 1}
            kept += 1
            continue
        if not voice:      # Japanese: a recording or silence
            print('no recording', lang, key)
            continue
        prev = old.get(lang, {}).get(key)
        if not every and prev and prev.get('h') == h and os.path.exists(path):
            clips.setdefault(lang, {})[key] = prev
            kept += 1
            continue
        side = os.path.join(SIDE, '%s-%s-%s.json' % (lang, fname, h))
        if not every and os.path.exists(side) and os.path.exists(path):  # recorded by an earlier, interrupted run
            clips.setdefault(lang, {})[key] = json.load(open(side))
            kept += 1
            continue
        todo.append((lang, key, text, voice, h, fname, path))
    sem = asyncio.Semaphore(4)

    async def one(lang, key, text, voice, h, fname, path):
        async with sem:
            words = await record(voice, text, path)
        clips.setdefault(lang, {})[key] = c = {'f': fname, 'h': h, 's': text, 'd': duration_ms(path), 'w': locate(text, words)}
        os.makedirs(SIDE, exist_ok=True)
        with open(os.path.join(SIDE, '%s-%s-%s.json' % (lang, fname, h)), 'w') as f:
            json.dump(c, f, ensure_ascii=False)
        print('recorded', lang, key, len(text), 'chars', flush=True)
    await asyncio.gather(*(one(*t) for t in todo))
    made = len(todo)
    todo = []
    # clips no card uses any more
    used = {(l, c['f']) for l, m in clips.items() for c in m.values()}
    for lang in os.listdir(OUT):
        d = os.path.join(OUT, lang)
        if not os.path.isdir(d):
            continue
        for f in os.listdir(d):
            if (lang, f) not in used:
                os.remove(os.path.join(d, f))
                print('removed', lang, f)
    body = {'voices': voices, 'clips': {l: dict(sorted(clips[l].items())) for l in sorted(clips)}}
    js = ('/* tutorial-voice-data.js: GENERATED by tools/tutorial-voice/build.py, do not edit by hand. The tutorial\'s recorded voice:\n'
          '   per language and card, f = clip file in tutorial-voice/<lang>/, h = hash of voice + words, s = the exact words said,\n'
          '   d = length in ms, w = [start ms, first char, end char] for each word (the card lights up the word being said), own = recorded for us. */\n'
          '(function (root) {\n    const DATA = ' + json.dumps(body, ensure_ascii=False, separators=(',', ':')) + ';\n'
          "    if (typeof module === 'object' && module.exports) module.exports = DATA;\n"
          '    if (root) root.LowiTutorialVoiceData = DATA;\n'
          "})(typeof window !== 'undefined' ? window : null);\n")
    with open(DATA, 'w', encoding='utf-8') as f:
        f.write(js)
    print('clips: %d recorded, %d unchanged' % (made, kept))


if __name__ == '__main__':
    asyncio.run(main())
