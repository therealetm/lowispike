#!/usr/bin/env python3
"""LOWiSPIKE vlog maker: lays every word, number, arrow and total on the film "What I eat in a day" and cuts it. Needs python3 with Pillow, and ffmpeg.

  python3 vlog.py preview  film.json    still-1.png, still-2.png ... in this folder  -> preview.mp4
  python3 vlog.py official film.json    clip-1.mp4, clip-2.mp4 ... in this folder    -> official.mp4
      with the real sound of every clip (or clip-1.wav beside it), and music.mp3 when film.json says "sound": "music"

film.json is the part "film" of the job, exactly as the app gave it. Nothing in it is changed by hand: the app added the numbers up.
A clip really cannot get a sound? quiet=4 lets clip 4 be silent; music=none leaves the music out.
A label would lie on a face? Put the other side behind the command: right=3,5 (the labels of pictures 3 and 5 go to the right).
At the end it prints what to send: the file and the word for checked=. The app takes no film without that word."""
import json, math, os, re, subprocess, sys, tempfile, urllib.request
VERSION, FPS, W, H = 2, 30, 1080, 1920
HOME = 'https://lowispike.com/studio/vlog/'
RED, GREEN, YELLOW, BLUE, WHITE = (239, 68, 68), (34, 197, 94), (255, 221, 64), (147, 214, 255), (255, 255, 255)

def stop(msg): print(json.dumps({'ok': False, 'stop': msg}, ensure_ascii=False)); sys.exit(2)
try: from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont, ImageStat
except ImportError: stop('Pillow is missing: python3 -m pip install pillow, then once more.')

def run(a):
    r = subprocess.run(a, stdin=subprocess.DEVNULL, capture_output=True)
    if r.returncode: stop('ffmpeg could not do a step: ' + r.stderr.decode('utf8', 'replace')[-400:])
    return r.stdout
def font_file(n):
    for d in (os.path.dirname(os.path.abspath(__file__)), os.getcwd()):
        if os.path.exists(os.path.join(d, n)): return os.path.join(d, n)
    p = os.path.join(tempfile.gettempdir(), 'lowi-' + n)
    if not os.path.exists(p):
        try: open(p, 'wb').write(urllib.request.urlopen(HOME + n, timeout=60).read())
        except Exception as e: stop('The font did not load (' + str(e)[:80] + '). Load ' + HOME + n + ' into this folder, then once more.')
    return p
FONTS = {}
def font(n, size):
    if (n, size) not in FONTS: FONTS[(n, size)] = ImageFont.truetype(font_file(n), size)
    return FONTS[(n, size)]
def wide(d, t, f): return d.textlength(t, font=f)
def wrap(d, t, f, w):
    out, line = [], ''
    for x in t.split():
        if line and wide(d, line + ' ' + x, f) > w: out.append(line); line = x
        else: line = (line + ' ' + x).strip()
    return out + [line]
def fit(d, t, n, size, w, lines=1, least=30):
    while size > least:
        l = wrap(d, t, font(n, size), w)
        if len(l) <= lines and all(wide(d, x, font(n, size)) <= w for x in l): return l, size
        size -= 2
    return wrap(d, t, font(n, size), w), size
def text(d, x, y, t, n, size, fill=WHITE, anchor='la', edge=5): d.text((x, y), t, font=font(n, size), fill=fill, anchor=anchor, stroke_width=edge, stroke_fill=(0, 0, 0, 235))
def sheet(shade=0): i = Image.new('RGBA', (W, H), (0, 0, 0, shade)); return i, ImageDraw.Draw(i)
def block(d, y, t, n, size, fill=WHITE, w=960, lines=2, gap=1.14, edge=5):
    l, size = fit(d, t, n, size, w, lines)
    for x in l: text(d, W // 2, y, x, n, size, fill, 'ma', edge); y += int(size * gap)
    return y

def banner(d, film):
    """only on a preview, from the first to the last second: nobody takes it for the finished video"""
    d.rectangle((0, 0, W, 158), fill=YELLOW + (255,)); l, size = fit(d, film['words']['mark'], 'big.ttf', 64, 1000)
    d.text((W // 2, 92), l[0], font=font('big.ttf', size), fill=(0, 0, 0), anchor='mm')
def pill(d, film, half):
    col, a, b = (RED, film['words']['before'], film['words']['un']) if half == 'u' else (GREEN, film['words']['after'], film['words']['fr'])
    d.rounded_rectangle((60, 186, 1020, 292), 30, fill=col + (255,)); x = 92 + wide(d, a, font('big.ttf', 62)); d.text((92, 238), a, font=font('big.ttf', 62), fill=WHITE, anchor='lm')
    l, size = fit(d, b, 'hand.ttf', 54, 980 - x - 30); d.text((1000 - 12, 240), l[0], font=font('hand.ttf', size), fill=WHITE, anchor='rm')
def arrow(d, a, c, b):
    """hand drawn: a bent line from a over c to b with an open head"""
    p = [((1 - t) ** 2 * a[0] + 2 * t * (1 - t) * c[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * c[1] + t * t * b[1]) for t in [i / 28 for i in range(29)]]
    g = math.atan2(p[-1][1] - p[-4][1], p[-1][0] - p[-4][0]); head = [(b[0] - 52 * math.cos(g + s), b[1] - 52 * math.sin(g + s)) for s in (.55, -.55)]
    for width, col in ((22, (0, 0, 0, 225)), (11, WHITE + (255,))):
        for l in (p, [head[0], b, head[1]]):
            d.line(l, fill=col, width=width, joint='curve')
            for q in l: d.ellipse((q[0] - width / 2, q[1] - width / 2, q[0] + width / 2, q[1] + width / 2), fill=col)
def wish(d, film, half, y=1512):
    """the second half shows the person at their goal: the film says itself that this is a wish and made with AI"""
    if half == 'f' and film['words'].get('goal'): text(d, 64, y, film['words']['goal'], 'hand.ttf', 42, edge=4)
def moment(film, t, half, preview):
    """a short moment between the meals: only what it is"""
    i, d = sheet(); pill(d, film, half); text(d, 56, 326, t, 'hand.ttf', 84); wish(d, film, half)
    if preview: banner(d, film)
    return i
def label(film, x, half, right, preview):
    i, d = sheet(); o = x[half]; pill(d, film, half); w = 560; left = W - 56 - w if right else 56; y = 326
    text(d, left, y, x['when'], 'hand.ttf', 50); y += 58; l, size = fit(d, o['n'], 'hand.ttf', 84, w, 3, 46)
    for s in l: text(d, left, y, s, 'hand.ttf', size); y += int(size * 1.04)
    for s, col in ((o['a'], YELLOW), (o['b'], YELLOW), (o['c'], BLUE)): l, size = fit(d, s, 'hand.ttf', 62, w); text(d, left, y + 6, l[0], 'hand.ttf', size, col); y += 66
    y += 34; sx = left + (w - 90 if right else 90); arrow(d, (sx, y), (sx, y + 150), (sx + (-150 if right else 150), max(y + 190, 940))); wish(d, film, half)
    if preview: banner(d, film)
    return i
BAR = (60, 1286, 640, 1500)
def bar(film, half, was, now, k):
    """the running total: it counts up while the meal is on the screen; in the second half the red length of the first one stays behind it"""
    i = Image.new('RGBA', (BAR[2] - BAR[0], BAR[3] - BAR[1]), (0, 0, 0, 0)); d = ImageDraw.Draw(i); w, h = i.size; d.rounded_rectangle((0, 0, w - 1, h - 1), 28, fill=(8, 10, 12, 215)); v = {n: was[n] + (now[n] - was[n]) * k for n in now}
    col = RED if half == 'u' else GREEN; d.ellipse((26, 29, 52, 55), fill=col); d.text((66, 42), film['words']['so_far'], font=font('hand.ttf', 38), fill=WHITE, anchor='lm'); d.text((w - 26, 42), film['money'].replace('{x}', num(film, v['eur'], 2)), font=font('hand.ttf', 44), fill=YELLOW, anchor='rm')
    s = num(film, v['kcal']) + ' kcal'; d.text((26, 110), s, font=font('big.ttf', 66), fill=WHITE, anchor='lm'); g, size = fit(d, film['carbs'].replace('{x}', num(film, v['carbs'])), 'hand.ttf', 38, w - 26 - 26 - 24 - wide(d, num(film, now['kcal']) + ' kcal', font('big.ttf', 66)), 1, 24); d.text((w - 26, 112), g[0] if len(g) < 2 else ' '.join(g), font=font('hand.ttf', size), fill=WHITE, anchor='rm')
    full = film['sum']['u']['kcal'] or 1; full = max(full, film['sum']['f']['kcal']); a, b = 26, w - 26; d.rounded_rectangle((a, 168, b, 186), 9, fill=(70, 76, 82))
    if half == 'f': d.rounded_rectangle((a, 168, a + max(18, (b - a) * film['sum']['u']['kcal'] / full), 186), 9, fill=(128, 44, 44))
    d.rounded_rectangle((a, 168, a + max(18, (b - a) * v['kcal'] / full), 186), 9, fill=col); return i
def num(film, v, dec=0):
    s = ('%.' + str(dec) + 'f') % v; a, _, b = s.partition('.'); a = re.sub(r'\B(?=(\d{3})+(?!\d))', film['sep'][0], a); return a + (film['sep'][1] + b if b else '')
def title(film, preview):
    i, d = sheet(150); w = film['words']; y = block(d, 420, w['title'].upper(), 'big.ttf', 150, lines=3); y = block(d, y + 50, w['un'], 'big.ttf', 84, (255, 110, 110), lines=1); y = block(d, y + 6, 'VS.', 'big.ttf', 64); y = block(d, y + 6, w['fr'], 'big.ttf', 84, (94, 234, 150), lines=1); block(d, y + 40, w['turn'], 'hand.ttf', 58)
    if preview: banner(d, film)
    return i
def turn(film, preview):
    i, d = sheet(150); w = film['words']; y = block(d, 620, w['after'], 'big.ttf', 190, (94, 234, 150), lines=1); block(d, y + 40, w['turn'], 'hand.ttf', 72, lines=3)
    if preview: banner(d, film)
    return i
def totals(film, preview):
    i, d = sheet(205); w = film['words']; block(d, 216, w['turn'], 'hand.ttf', 62, lines=2)
    for half, y, col, a, b in (('u', 400, RED, w['before'], w['un']), ('f', 890, GREEN, w['after'], w['fr'])):
        s = film['sum'][half]; d.rounded_rectangle((60, y, 1020, y + 450), 40, fill=(10, 12, 14, 240), outline=col + (255,), width=8); d.text((100, y + 66), a, font=font('big.ttf', 66), fill=col, anchor='lm'); l, size = fit(d, b, 'hand.ttf', 50, 860 - wide(d, a, font('big.ttf', 66))); d.text((980, y + 68), l[0], font=font('hand.ttf', size), fill=WHITE, anchor='rm')
        d.text((100, y + 190), num(film, s['kcal']) + ' kcal', font=font('big.ttf', 128), fill=WHITE, anchor='lm'); d.text((100, y + 318), film['money'].replace('{x}', num(film, s['eur'], 2)), font=font('big.ttf', 74), fill=YELLOW, anchor='lm')
        d.text((980, y + 318), film['carbs'].replace('{x}', num(film, s['carbs'])), font=font('hand.ttf', 60), fill=WHITE, anchor='rm'); full = max(film['sum']['u']['kcal'], film['sum']['f']['kcal']) or 1; d.rounded_rectangle((100, y + 386, 980, y + 410), 12, fill=(70, 76, 82)); d.rounded_rectangle((100, y + 386, 100 + max(24, 880 * s['kcal'] / full), y + 410), 12, fill=col)
    block(d, 1372, w['est'], 'hand.ttf', 46, lines=1)
    if w.get('goal'): block(d, 1440, w['goal'], 'hand.ttf', 46, lines=1)
    if preview: banner(d, film)
    return i
def go_back(film):
    i, d = sheet(255); w = film['words']; d.rectangle((0, 0, W, H), fill=YELLOW + (255,)); y = 420
    for s, n, size, lines in ((w['only'], 'big.ttf', 130, 3), (w['back'], 'big.ttf', 112, 4)):
        l, size = fit(d, s, n, size, 940, lines)
        for x in l: d.text((W // 2, y), x, font=font(n, size), fill=(0, 0, 0), anchor='ma'); y += int(size * 1.16)
        y += 110
    return i

def length(f):
    try: return float(run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).decode().strip() or 0)
    except ValueError: return 0
def frame(f, at): return Image.frombytes('L', (90, 160), run(['ffmpeg', '-nostdin', '-v', 'error', '-ss', '%.2f' % at, '-i', f, '-frames:v', '1', '-vf', 'scale=90:160:force_original_aspect_ratio=increase,crop=90:160', '-pix_fmt', 'gray', '-f', 'rawvideo', '-'])).filter(ImageFilter.GaussianBlur(1.5))
def moves(f, sec):
    """how much is left of the change when a slow zoom is taken out. Measured: a still picture with a zoom 1, a person who eats 6 to 60"""
    a, most = frame(f, .1), 0
    for at in (.5, .95):
        b, best = frame(f, max(.3, min(sec, 3) * at - .1)), 99
        for z in range(0, 41):
            for p, q in ((a, b), (b, a)):
                k = 1 + z / 200; x, y = 90 / k, 160 / k; c = p.transform((90, 160), Image.EXTENT, ((90 - x) / 2, (160 - y) / 2, (90 + x) / 2, (160 + y) / 2), Image.BICUBIC); best = min(best, ImageStat.Stat(ImageChops.difference(c, q).crop((8, 14, 82, 146))).mean[0])
        most = max(most, best)
    return most
STILL = 2.0
def loud(f):
    """how loud a file is on average, in dB; None: it has no sound, or only silence"""
    r = subprocess.run(['ffmpeg', '-nostdin', '-hide_banner', '-i', f, '-map', '0:a:0', '-af', 'volumedetect', '-f', 'null', '-'], stdin=subprocess.DEVNULL, capture_output=True); m = re.search(r'mean_volume: (-?[\d.]+) dB', r.stderr.decode('utf8', 'replace'))
    return float(m.group(1)) if m and float(m.group(1)) > -65 else None
def track(tmp, cuts, whole, music):
    """the sound: every picture keeps its own real sound, all about as loud; music lies quietly under it"""
    l = []
    for k, (f, db, at, sec, low) in enumerate(cuts):
        o = os.path.join(tmp, 'a-%d.wav' % k); l.append(o); fix = 'aresample=44100,aformat=sample_fmts=s16:channel_layouts=stereo,apad,atrim=0:%.4f' % sec
        if f is None: run(['ffmpeg', '-nostdin', '-y', '-v', 'error', '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo', '-t', '%.4f' % sec, o]); continue
        g = max(-14, min(16, -25 - db)) - (7 if low else 0); run(['ffmpeg', '-nostdin', '-y', '-v', 'error', '-ss', '%.3f' % at, '-i', f, '-map', '0:a:0', '-af', 'volume=%.1fdB,alimiter=limit=0.7,%s,afade=t=in:d=0.08,afade=t=out:st=%.3f:d=0.14' % (g, fix, max(0, sec - .14)), o])
    t, o = os.path.join(tmp, 'a.txt'), os.path.join(tmp, 'sound.wav'); open(t, 'w').write(''.join("file '%s'\n" % x for x in l)); run(['ffmpeg', '-nostdin', '-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', t, '-c', 'copy', o])
    if not music: return o
    m = os.path.join(tmp, 'mix.wav'); g = max(-30, min(6, -35 - (loud(music) or -35)))
    run(['ffmpeg', '-nostdin', '-y', '-v', 'error', '-i', o, '-stream_loop', '-1', '-i', music, '-filter_complex', '[1:a]aresample=44100,aformat=channel_layouts=stereo,volume=%.1fdB,atrim=0:%.3f,afade=t=in:d=1,afade=t=out:st=%.3f:d=2[m];[0:a][m]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.8[a]' % (g, whole, max(0, whole - 2)), '-map', '[a]', m]); return m

def main():
    if len(sys.argv) < 3 or sys.argv[1] not in ('preview', 'official'): print(__doc__); sys.exit(1)
    mode, prev = sys.argv[1], sys.argv[1] == 'preview'
    try: film = json.load(open(sys.argv[2], encoding='utf8'))
    except Exception as e: stop('film.json cannot be read: ' + str(e)[:120])
    film = film.get('film', film)
    if not all(k in film for k in ('meals', 'words', 'sum', 'id', 'sec')): stop('This is not the part "film" of the job. Open that address again and save the answer as film.json.')
    if film.get('v', 1) > VERSION: stop('This program is older than the job: load ' + HOME + 'vlog.py again.')
    right = set(int(x) for a in sys.argv[3:] if a.startswith('right=') for x in re.findall(r'\d+', a)); meals, n, sec, life = film['meals'], len(film['meals']), film['sec'], film.get('life') or []; quiet = set(int(x) for a in sys.argv[3:] if a.startswith('quiet=') for x in re.findall(r'\d+', a))
    total = max([n * 2] + [x['n'] for x in life] + [x.get('after', 0) for x in life])
    src = [('still-%d.png' if prev else 'clip-%d.mp4') % (k + 1) for k in range(total)]
    if prev: src = [next((x for x in (s, s[:-3] + 'jpg', s[:-3] + 'webp') if os.path.exists(x)), s) for s in src]
    gone = [s for s in src if not os.path.exists(s)]
    if gone: stop('Missing in this folder: ' + ', '.join(gone) + '. ' + ('The preview needs every picture of payload.shots: two for every meal, and the moments between them.' if prev else 'The finished video needs a MOVING clip for every picture: each meal before and after, and the moments between them. A still picture is not a video.'))
    if not prev:
        bad = [s for s in src if length(s) < 1.5]
        if bad: stop('Too short or broken: ' + ', '.join(bad) + '. Every clip needs about ' + str(sec['shot']) + ' seconds.')
        bad = [s for s in src if moves(s, length(s)) < STILL]
        if bad: stop('These are still pictures with a zoom, not video: ' + ', '.join(bad) + '. Generate them as video from the approved picture: the person eats, drinks, moves.')
    sounds, music = {}, None
    if not prev:
        for k, s in enumerate(src):
            f = next((x for x in ('clip-%d%s' % (k + 1, e) for e in ('.wav', '.mp3', '.m4a')) if os.path.exists(x)), s); db = loud(f)
            if db is not None: sounds[s] = (f, db)
        bad = [s for k, s in enumerate(src) if s not in sounds and k + 1 not in quiet]
        if bad: stop('No sound in: ' + ', '.join(bad) + '. This is a silent vlog with real sounds. Make the sound of what one sees there (wrapper, bite, cup, train, steps; no voice) and lay it beside the clip as clip-<number>.wav. The clip itself stays. You really cannot make sounds? Then run it with quiet=' + ','.join(re.findall(r'\d+', ' '.join(bad))) + '.')
        if film.get('sound') == 'music' and 'music=none' not in sys.argv:
            music = next((x for x in ('music.mp3', 'music.wav', 'music.m4a') if os.path.exists(x) and loud(x) is not None), None)
            if not music: stop('The person wants quiet music under the sounds: make one calm instrumental piece (no singing) and save it here as music.mp3. You really cannot make music? Then run it with music=none.')
    tmp, parts, cuts = tempfile.mkdtemp(prefix='vlog-'), [], []
    def piece(s, over, seconds, run_bar=None, at=0, low=False):
        cuts.append(sounds.get(s, (None, 0)) + (at, int(round(seconds * FPS)) / FPS, low)); k = len(parts) + 1; out, F = os.path.join(tmp, 'seg-%d.mp4' % k), int(round(seconds * FPS)); png = os.path.join(tmp, 'o-%d.png' % k); over.save(png, compress_level=1)
        if s is None: a, f = ['-f', 'lavfi', '-t', str(seconds), '-i', 'color=c=black:s=%dx%d:r=%d' % (W, H, FPS)], '[0:v]null[b]'
        elif prev: a, f = ['-i', s], "[0:v]scale=%d:%d:force_original_aspect_ratio=increase,crop=%d:%d,zoompan=z='1+0.05*on/%d':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=%d:s=%dx%d:fps=%d[b]" % (W, H, W, H, F, F, W, H, FPS)
        else: a, f = ['-ss', '%.3f' % at, '-i', s], '[0:v]scale=%d:%d:force_original_aspect_ratio=increase,crop=%d:%d,setsar=1,fps=%d,tpad=stop_mode=clone:stop_duration=%s[b]' % (W, H, W, H, FPS, seconds)
        a += ['-i', png]; f += ';[b][1:v]overlay=eof_action=repeat[c]'
        if run_bar:
            half, was, now = run_bar; d2 = os.path.join(tmp, 'b-%d' % k); os.mkdir(d2)
            for q in range(25): bar(film, half, was, now, 1 - (1 - q / 24) ** 2).save(os.path.join(d2, '%02d.png' % q), compress_level=1)
            a += ['-framerate', str(FPS), '-i', os.path.join(d2, '%02d.png')]; f += ';[c][2:v]overlay=%d:%d:eof_action=repeat[d]' % BAR[:2]
        run(['ffmpeg', '-nostdin', '-y', '-v', 'error'] + a + ['-filter_complex', f + ';[%s]format=yuv420p[v]' % ('d' if run_bar else 'c'), '-map', '[v]', '-an', '-frames:v', str(F), '-r', str(FPS), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23', '-maxrate', '3500k', '-bufsize', '7M', out]); parts.append((out, F))
    def moments(half, k, was):
        for x in life:
            if x['before'] != k: continue
            s = src[(x.get('after') if half == 'f' and x.get('after') else x['n']) - 1]; again = half == 'f' and not x.get('after'); t = sec['again'] if half == 'f' else sec['life']
            piece(s, moment(film, x['t'], half, prev), t, (half, was, was), 0 if prev or not again else max(0, min(sec['life'], length(s) - t - .05)))
    piece(src[0], title(film, prev), sec['open'], low=True)
    for half, at in (('u', 0), ('f', n)):
        if half == 'f': piece(src[n], turn(film, prev), sec['turn'], low=True)
        was = {k: 0 for k in film['sum']['u']}
        for k, x in enumerate(meals): moments(half, k, was); now = {q: was[q] + x[half]['add'][q] for q in was}; piece(src[at + k], label(film, x, half, at + k + 1 in right, prev), sec['shot'], (half, was, now)); was = now
        moments(half, n, was)
    piece(src[n * 2 - 1], totals(film, prev), sec['end'], low=True)
    if prev: piece(None, go_back(film), sec['back'])
    lst = os.path.join(tmp, 'list.txt'); open(lst, 'w').write(''.join("file '%s'\n" % p for p, _ in parts)); whole, out = sum(F for _, F in parts) / FPS, mode + '.mp4'
    run(['ffmpeg', '-nostdin', '-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', lst] + (['-f', 'lavfi', '-t', '%.3f' % whole, '-i', 'anullsrc=r=44100:cl=stereo'] if prev else ['-i', track(tmp, cuts, whole, music)]) + ['-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '128k', '-t', '%.3f' % whole, '-movflags', '+faststart', out])
    run(['ffmpeg', '-nostdin', '-y', '-v', 'error', '-i', out, '-vf', 'fps=1/2,scale=216:-1,tile=6x%d' % math.ceil(whole / 12), '-frames:v', '1', 'look.png'])
    h = 2166136261
    for c in (film['id'] + ':' + mode).encode(): h = (h ^ c) * 16777619 & 0xffffffff
    print(json.dumps({'ok': True, 'file': out, 'seconds': round(whole, 1), 'mb': round(os.path.getsize(out) / 1048576, 1), 'look_at': 'look.png shows the whole film: is a label on a face or on the food? Run again with right=<numbers of those pictures>.', 'checked_word': 'cut-%08x' % h}, ensure_ascii=False))
main()
