#!/usr/bin/env python3
"""The finished pictures of docs/SHOP-PICTURES.md and docs/COOK-PICTURES.md go into the app.

    python3 -I tools/cook-pictures-in.py <folder that holds shop-new, usual-new, steps-new> [--write]

Without --write it only reports: what is missing, what is on no list, what is broken, too big, the wrong shape or there twice.
With --write every good picture that stands on a list becomes fy-img/shop|usual|steps/<name>.webp, and eat-shop.js HAVE and
eat-pics.js USUAL / STEPS name exactly the files that are there. The big JPGs stay on their own branch, never on main."""
import glob, hashlib, json, os, re, sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
read = lambda p: open(os.path.join(ROOT, p), encoding='utf8').read()


def lists():
    cook = read('docs/COOK-PICTURES.md')
    usual = re.findall(r'^- `(usual-[^`]+?)(?:\.jpg)?`', cook, re.M)
    steps = re.findall(r'^- `([^`]+-\d+)` ', cook[cook.index('## The list'):], re.M)
    return {'shop': re.findall(r'^\d+\. `([^`]+)`', read('docs/SHOP-PICTURES.md'), re.M), 'usual': usual, 'steps': steps}


# kind: the shape it was ordered in, the most it may weigh, and the size it gets in the app
KIND = {'shop': ((1024, 1024), 600, (480, 480)), 'usual': ((1024, 1280), 700, (720, 900)), 'steps': ((1024, 1280), 700, (864, 1080))}


def one(job):
    kind, name, path, write = job
    shape, cap, size = KIND[kind]
    raw = open(path, 'rb').read()
    try:
        im = Image.open(path); im.load()
    except Exception as e:
        return kind, name, '', 'broken: ' + str(e)[:60]
    say = []
    if im.format != 'JPEG': say.append('is ' + str(im.format))
    if abs(im.width / im.height - shape[0] / shape[1]) > .01: say.append('shape %dx%d' % im.size)
    if min(im.size) < 800: say.append('small %dx%d' % im.size)
    if len(raw) > cap * 1024: say.append('%d KB' % (len(raw) // 1024))
    if write and not any(x.startswith(('shape', 'small')) for x in say):
        out = os.path.join(ROOT, 'fy-img', kind, re.sub('^usual-', '', name) + '.webp')
        os.makedirs(os.path.dirname(out), exist_ok=True)
        im.convert('RGB').resize(size, Image.LANCZOS).save(out, 'WEBP', quality=78, method=5)   # no metadata goes along
    return kind, name, hashlib.sha256(raw).hexdigest(), ', '.join(say)


def names():
    """the lists in the code say what lies in the folders, in the order of the documents"""
    L = lists()
    here = lambda kind: [n for n in L[kind] if os.path.exists(os.path.join(ROOT, 'fy-img', kind, re.sub('^usual-', '', n) + '.webp'))]
    js = lambda l: '[' + ', '.join("'%s'" % x for x in l) + ']'
    st = {}
    for n in here('steps'):
        k, i = n.rsplit('-', 1); st.setdefault(k, []).append(int(i))
    steps = '{' + ', '.join('%s: %s' % (k if re.fullmatch(r'[A-Za-z_]\w*', k) else "'%s'" % k, json.dumps(v)) for k, v in st.items()) + '}'
    for path, pat, new in [('eat-shop.js', r'const HAVE = \[[^\]]*\]', 'const HAVE = ' + js(here('shop'))),
                           ('eat-pics.js', r'const USUAL = \[[^\]]*\]', 'const USUAL = ' + js([n[6:] for n in here('usual')])),
                           ('eat-pics.js', r'const STEPS = \{[^}]*\}', 'const STEPS = ' + steps)]:
        s = read(path); assert len(re.findall(pat, s)) == 1, pat
        open(os.path.join(ROOT, path), 'w', encoding='utf8').write(re.sub(pat, lambda m: new, s))


def main():
    src, write, L = sys.argv[1], '--write' in sys.argv, lists()
    jobs, bad = [], 0
    for kind in KIND:
        files = {os.path.splitext(os.path.basename(p))[0]: p for p in glob.glob(os.path.join(src, kind + '-new', '*.jp*g'))}
        miss, extra = [n for n in L[kind] if n not in files], sorted(set(files) - set(L[kind]))
        print('%s: %d files, %d on the list, missing %d, on no list %d' % (kind, len(files), len(L[kind]), len(miss), len(extra)))
        if miss: print('  missing:', ' '.join(miss))
        if extra: print('  on no list:', ' '.join(extra))
        jobs += [(kind, n, files[n], write) for n in L[kind] if n in files]
    seen = {}
    with ThreadPoolExecutor(4) as ex:
        for kind, name, h, say in ex.map(one, jobs):
            if h and h in seen: say = (say + ', ' if say else '') + 'same picture as ' + seen[h]
            seen.setdefault(h, name)
            if say: bad += 1; print('  look at', kind, name + ':', say)
    if write: names()
    print('looked at %d, to look at again %d%s' % (len(jobs), bad, ', written' if write else ''))


main()
