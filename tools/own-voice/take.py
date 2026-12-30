#!/usr/bin/env python3
"""Takes recordings made by a person or another AI (branch voice-recordings, voices/README.md) into the app (30 Dec 2026).

Usage:  python3 tools/own-voice/take.py RECORDINGS HEARD
          RECORDINGS  a folder with <lang>/tour-<card>.mp3, <lang>/lesson-<n>.mp3 and <lang>/studio-<card>.mp3 (a copy of the branch's voices/audio)
          HEARD       a folder with tr-<lang>.json: what a speech recogniser heard, {"tour-hello": {"d": ms, "w": [[start ms, end ms, word], ...]}}
Then:   python3 tools/tutorial-voice/build.py && python3 tools/school-voice/build.py && python3 tools/studio-tour-voice/build.py

A file is taken only when nearly every word that should be said was heard. The tutorial lights up the word being said, so its cards also get
their word timings here (voices/tour-notes.json); a word the recogniser spelled differently gets the time between its neighbours. When a card's words change later, its recording
no longer fits and tools/tutorial-voice/build.py goes back to the app's own recorded voice for that card.
"""
import difflib, hashlib, json, os, re, shutil, subprocess, sys, unicodedata

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
LANGS = ['en', 'de', 'es', 'ja']   # the languages the app speaks, and Japanese for the tour and the lessons on a Japanese phone
SAME = {'ja': 0.7}           # the recogniser writes other characters for the same sound
ELSE = 0.9                   # numbers and joined words are written differently, so not 1


def put(src, dst):
    """the file as it came, with the mark inside that says how it was made; -> length in ms, as tools/tutorial-voice/build.py measures it"""
    shutil.copyfile(src, dst)
    return round(float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', dst])) * 1000)


def norm(w):
    return ''.join(c for c in unicodedata.normalize('NFD', w.lower()) if c.isalnum())


def fits(text, heard):
    a, b = [norm(w) for w in re.findall(r'[^\s\-]+', text)], [norm(w) for w in re.findall(r'[^\s\-]+', ' '.join(x[2] for x in heard))]
    return difflib.SequenceMatcher(None, ''.join(a), ''.join(b), False).ratio()


def pieces(text, heard, dur):
    """the same for a language without spaces: pieces of a sentence, found letter by letter"""
    words = [(m.start(), m.end()) for m in re.finditer('[^\\s、。！？]+[、。！？]*', text)]
    a, b = [c for c in text], [(norm(c), t + (e - t) * i / max(1, len(w))) for t, e, w in heard for i, c in enumerate(w)]
    b = [x for x in b if x[0]]
    at = {}
    for i, k, n in difflib.SequenceMatcher(None, [norm(c) or '\0' for c in a], [x[0] for x in b], False).get_matching_blocks():
        for x in range(n):
            at[i + x] = b[k + x][1]
    out, last = [], 0
    for i, j in words:
        near = [(at[x], x - i) for x in range(i, j) if x in at][:1]
        last = max(last, round(near[0][0] - near[0][1] * 130 if near else dur * i / len(text)))      # about 130 ms a letter back to its first one
        out.append([min(last, dur), i, j])
    return out


def timings(text, heard, dur):
    """[[start ms, first char, end char], ...] for every word of the text"""
    words = [(m.start(), m.end()) for m in re.finditer(r"[^\W_]+(?:[’'\-][^\W_]+)*", text)]
    a, b = [norm(text[i:j]) for i, j in words], [norm(x[2]) for x in heard]
    at = [None] * len(words)
    for i, k, n in difflib.SequenceMatcher(None, a, b, False).get_matching_blocks():
        for x in range(n):
            at[i + x] = heard[k + x][0]
    known = [(-1, 0)] + [(i, t) for i, t in enumerate(at) if t is not None] + [(len(at), dur)]
    for (i, t), (k, u) in zip(known, known[1:]):
        for x in range(i + 1, k):
            at[x] = round(t + (u - t) * (x - i) / (k - i))
    return [[t, i, j] for t, (i, j) in zip(at, words)]


def main():
    src, ears = sys.argv[1], sys.argv[2]
    tour = json.load(open(os.path.join(ROOT, 'voices', 'tour.json'), encoding='utf-8'))['cards']
    school = json.load(open(os.path.join(ROOT, 'voices', 'school.json'), encoding='utf-8'))['lessons']
    tp, sp = os.path.join(ROOT, 'voices', 'tour-notes.json'), os.path.join(ROOT, 'voices', 'school-notes.json')
    tnotes = json.load(open(tp, encoding='utf-8')) if os.path.exists(tp) else {}
    snotes = json.load(open(sp, encoding='utf-8'))
    studio = json.load(open(os.path.join(ROOT, 'voices', 'studio-tour.json'), encoding='utf-8'))['cards']
    up = os.path.join(ROOT, 'voices', 'studio-tour-notes.json')
    unotes = json.load(open(up, encoding='utf-8'))
    took, left = 0, []
    for lang in LANGS:
        heard = json.load(open(os.path.join(ears, 'tr-%s.json' % lang), encoding='utf-8'))
        for name in sorted(heard):
            f = os.path.join(src, lang, name + '.mp3')
            kind, key = name.split('-', 1)
            if not os.path.exists(f) or not ((kind == 'tour' and key in tour) or (kind == 'lesson' and key in school and lang != 'en') or (kind == 'studio' and lang in studio.get(key, {}))):
                left.append(lang + '/' + name)
                continue
            text = tour[key][lang] if kind == 'tour' else (school if kind == 'lesson' else studio)[key][lang]['say']
            if fits(text, heard[name]['w']) < SAME.get(lang, ELSE):
                left.append('%s/%s (other words)' % (lang, name))
                continue
            if kind == 'tour':
                os.makedirs(os.path.join(ROOT, 'tutorial-voice', lang), exist_ok=True)
                d = put(f, os.path.join(ROOT, 'tutorial-voice', lang, key + '.mp3'))
                tnotes[lang + '/' + key] = {'s': text, 'd': d, 'w': (pieces if lang == 'ja' else timings)(text, heard[name]['w'], d)}
            elif kind == 'studio':
                os.makedirs(os.path.join(ROOT, 'studio', 'tour-voice', lang), exist_ok=True)
                put(f, os.path.join(ROOT, 'studio', 'tour-voice', lang, key + '.mp3'))
                unotes['own'] = sorted(set(unotes['own']) | {lang + '/' + key})
                unotes[lang + '/' + key] = hashlib.sha256(text.encode()).hexdigest()[:12]
            else:
                os.makedirs(os.path.join(ROOT, 'studio', 'school-audio', lang), exist_ok=True)
                put(f, os.path.join(ROOT, 'studio', 'school-audio', lang, 'lesson-%s.mp3' % key))
                snotes['own'] = sorted(set(snotes['own']) | {lang + '/' + key})
            took += 1
    with open(tp, 'w', encoding='utf-8') as o:
        o.write('{\n' + ',\n'.join(' %s: %s' % (json.dumps(k), json.dumps(tnotes[k], ensure_ascii=False)) for k in sorted(tnotes)) + '\n}\n')
    with open(sp, 'w', encoding='utf-8') as o:
        json.dump(snotes, o, indent=1, sort_keys=True)
        o.write('\n')
    with open(up, 'w', encoding='utf-8') as o:
        json.dump(unotes, o, indent=1, sort_keys=True)
        o.write('\n')
    print('taken', took, 'left out', left)


if __name__ == '__main__':
    main()
