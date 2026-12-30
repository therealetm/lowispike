#!/usr/bin/env python3
"""Records the Creator Studio tour (30 Dec 2026): studio/tour-voice/<lang>/<card>.mp3, one per card of studio/tour-words.js.

30 Dec 2026 (the owner: "Why is the tutorial voice still the old one & not [the assistant's] deep English voice"): the assistant recorded the
app's tour and the School, but not these cards (they came later). Until its recordings are in, one deep voice reads them in every language:
of all ready-made voices the one nearest to its recordings, at the same pitch (about 104 Hz; before: three women's voices at about 205 Hz).
Also writes voices/studio-tour.json, the words for whoever records them (voices/README.md), and voices/studio-tour-notes.json: what
each file on disk says ({"de/hello": sha}); "own" lists the files somebody recorded, which are never recorded over.

Usage:  python3 tools/studio-tour-voice/build.py     records only the cards whose words changed, removes files no card uses
Needs:  pip install --user edge-tts, node
"""
import asyncio, hashlib, json, os, subprocess

ROOT = os.environ.get('LOWI_ROOT') or os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
VOICES = {l: 'en-AU-WilliamMultilingualNeural' for l in ('en', 'de', 'es')}
PITCH = {'en': '-16Hz', 'de': '-12Hz', 'es': '-10Hz'}
PROXY = os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy') or None
OUT = os.path.join(ROOT, 'studio', 'tour-voice')
NOTES = os.path.join(ROOT, 'voices', 'studio-tour-notes.json')


async def record(lang, text, path):
    import edge_tts
    for attempt in range(4):
        try:
            com = edge_tts.Communicate(text, VOICES[lang], pitch=PITCH[lang])
            if PROXY:
                com.proxy = PROXY
            return await com.save(path)
        except Exception:
            if attempt == 3:
                raise
            await asyncio.sleep(2 + 3 * attempt)


async def main():
    # {n} is the one name in studio/connect-core.js HELPER (the page fills it in the same way, studio/tour.js)
    js = "process.stdout.write(JSON.stringify(require('./studio/tour-words.js')).replace(/\\{n\\}/g, require('./studio/connect-core.js').HELPER.name))"
    w = json.loads(subprocess.check_output(['node', '-e', js], cwd=ROOT))
    notes = json.load(open(NOTES, encoding='utf-8')) if os.path.exists(NOTES) else {'own': []}
    jobs, keep, cards = [], set(), {}
    same = notes.get('voice') == [VOICES[l] + PITCH[l] for l in VOICES]   # another voice: every card that nobody recorded is read again
    notes['voice'] = [VOICES[l] + PITCH[l] for l in VOICES]
    for s in w['STEPS']:
        cards[s['id']] = {l: {'title': s['t'][i], 'say': s['s'][i]} for i, l in enumerate(w['LANGS'])}
        for i, lang in enumerate(w['LANGS']):
            k, t = lang + '/' + s['id'], s['s'][i]
            p, sha = os.path.join(OUT, k + '.mp3'), hashlib.sha256(t.encode()).hexdigest()[:12]
            keep.add(k)
            if os.path.exists(p) and notes.get(k) == sha and (same or k in notes['own']):
                continue
            os.makedirs(os.path.dirname(p), exist_ok=True)
            notes['own'] = [x for x in notes['own'] if x != k]   # its words changed: the old recording is no longer true
            jobs.append((k, lang, t, p, sha))
    gate = asyncio.Semaphore(4)

    async def one(k, lang, t, p, sha):
        async with gate:
            await record(lang, t, p)
            notes[k] = sha
    await asyncio.gather(*[one(*j) for j in jobs])
    for lang in w['LANGS']:
        d = os.path.join(OUT, lang)
        for f in os.listdir(d) if os.path.isdir(d) else []:
            if lang + '/' + f[:-4] not in keep:
                os.remove(os.path.join(d, f))
    notes = {k: v for k, v in notes.items() if k in ('own', 'voice') or k in keep}
    json.dump(notes, open(NOTES, 'w', encoding='utf-8'), indent=1, sort_keys=True)
    open(NOTES, 'a').write('\n')
    about = "The guided tour of the Creator Studio. Only 'say' is spoken; the title is shown on the card. File name of a recording: audio/<language>/studio-<card>.mp3"
    json.dump({'about': about, 'cards': cards}, open(os.path.join(ROOT, 'voices', 'studio-tour.json'), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    print('cards', len(w['STEPS']), 'recorded', len(jobs))

asyncio.run(main())
