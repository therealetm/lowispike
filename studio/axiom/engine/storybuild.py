# storybuild.py - turns a pack job (job.json + one voice file) into the story.json the
# engine modules read: per-line beats with timings from the voice, nanite caption
# shapes (the exact words of each line), sand sculpture names and tone colours.
import json, math, os, re, subprocess, sys, wave
import numpy as np

ENG = os.path.dirname(os.path.abspath(__file__))
FPS = 30
SR = 48000
FIRST = 0.30
GAP = 0.26

TONE_COLOUR = {'normal': 'gold', 'people': 'blue', 'done': 'green', 'warning': 'red'}
SCULPTURES = {'city', 'controller', 'lifter', 'pair', 'calendar', 'runners', 'clock',
              'lane', 'two', 'sitter', 'sinker', 'runner_big', 'sun', 'tower', 'grid30',
              'runners_back', 'road', 'speech', 'target', 'book', 'heart'}

FR = dict(
    giant=dict(x=540, y=1560, h=1500, orb=0.12, pit=-0.07, alt=0.55, v=2.6, psi=0.10, beam=0.9),
    rush=dict(x=600, y=1300, h=1050, orb=-0.20, pit=-0.06, alt=0.60, v=5.0, psi=-0.20, beam=0.9),
    far=dict(x=470, y=1180, h=105, orb=0.45, pit=0.01, alt=1.30, v=4.6, psi=0.50, beam=0.5),
    tiny=dict(x=540, y=1430, h=120, orb=-0.35, pit=0.13, alt=0.25, v=4.2, psi=0.40, beam=0.5),
    low=dict(x=560, y=1540, h=380, orb=0.10, pit=-0.11, alt=0.12, v=3.6, psi=0.25, beam=0.6),
    high=dict(x=540, y=820, h=430, orb=-0.14, pit=-0.03, alt=2.1, v=3.0, psi=0.05, beam=0.45),
    left=dict(x=210, y=1050, h=420, orb=-0.50, pit=-0.03, alt=1.0, v=3.8, psi=0.55, beam=0.8),
    right=dict(x=870, y=1050, h=420, orb=0.50, pit=-0.03, alt=1.0, v=3.8, psi=-0.30, beam=0.8),
    warp=dict(x=540, y=1250, h=330, orb=0.0, pit=-0.05, alt=0.9, v=34.0, psi=0.0, beam=0.7),
    hero=dict(x=540, y=1350, h=620, orb=0.06, pit=-0.09, alt=0.45, v=2.6, psi=0.15, beam=0.6),
)
FRAME_CYCLE = ['hero', 'left', 'hero', 'right']


def _duration(path):
    out = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration',
                          '-of', 'csv=p=0', path], capture_output=True, text=True)
    return float(out.stdout.strip())


def _speech_segments(path):
    r = subprocess.run(['ffmpeg', '-v', 'info', '-i', path, '-af',
                        'silencedetect=noise=-38dB:d=0.22', '-f', 'null', '-'],
                       capture_output=True, text=True)
    starts = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', r.stderr)]
    ends = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', r.stderr)]
    dur = _duration(path)
    segs = []
    cur = 0.0
    pairs = list(zip(starts, ends))
    for st, en in pairs:
        if st > cur + 0.15:
            segs.append((cur, st))
        cur = max(cur, en)
    if dur > cur + 0.15:
        segs.append((cur, dur))
    return [s for s in segs if s[1] - s[0] > 0.25], dur


def _timings(lines, voice_path):
    n = len(lines)
    segs, dur = _speech_segments(voice_path)
    if len(segs) == n:
        return [(round(a, 3), round(b, 3)) for a, b in segs], dur
    if len(segs) > n:  # merge the shortest gaps until the counts match
        segs = list(segs)
        while len(segs) > n:
            gaps = [segs[i + 1][0] - segs[i][1] for i in range(len(segs) - 1)]
            i = int(np.argmin(gaps))
            segs[i:i + 2] = [(segs[i][0], segs[i + 1][1])]
        return [(round(a, 3), round(b, 3)) for a, b in segs], dur
    # fallback: proportional to text length, same pacing as the house story builder
    weights = np.array([max(len(l['text']), 1) for l in lines], float)
    avail = max(dur - FIRST - GAP * (n - 1) - 0.4, 0.5)
    durs = weights / weights.sum() * avail
    out = []
    t = FIRST
    for d in durs:
        out.append((round(t, 3), round(t + float(d), 3)))
        t += float(d) + GAP
    return out, dur


def _wrap(text):
    # as few rows as possible with at most 16 letters each (1.0.1: a long line ran off both edges), and rows of about the same length
    words = text.replace('|', ' ').split()
    if not words:
        return text
    def rows(limit):
        out, cur = [], ''
        for w in words:
            if cur and len(cur) + 1 + len(w) > limit:
                out.append(cur); cur = w
            else:
                cur = (cur + ' ' + w).strip()
        return out + [cur]
    n = min(len(rows(16)), 4)
    limit = max(len(w) for w in words)
    while len(rows(limit)) > n:
        limit += 1
    return '|'.join(rows(limit))


def build(job, jobdir, workdir):
    lines = job['lines']
    voice_src = os.path.join(jobdir, job['voice'])
    track = os.path.join(workdir, 'line48.wav')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', voice_src, '-ac', '1', '-ar', str(SR), track], check=True)
    spans, _dur = _timings(lines, voice_src)

    w = wave.open(track)
    a = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
    hop = SR // 100
    nh = len(a) // hop
    env = np.sqrt((a[:nh * hop].reshape(nh, hop) ** 2).mean(1) + 1e-10)
    db = 20 * np.log10(env)
    ons = []
    last = -99
    for i in range(3, nh):
        if db[i] > -26 and db[i - 3] < -34 and i - last > 18:
            ons.append(round(i / 100, 2)); last = i

    beats, shapes = [], []
    for i, (ln, (st, en)) in enumerate(zip(lines, spans)):
        tone = ln.get('tone', 'normal')
        col = TONE_COLOUR.get(tone, 'gold')
        spec = ln.get('sculpture', 'speech')
        spec = {'bread': 'book', 'jar': 'tower'}.get(spec, spec)
        if spec not in SCULPTURES:
            spec = 'speech'
        if i == len(lines) - 1 and spec in ('runners', 'runners_back'):
            spec = 'runner_big'
        fr = FRAME_CYCLE[i % len(FRAME_CYCLE)]
        beats.append(dict(say=ln['text'], t=st, end=en, cap=_wrap(ln['text']), sand=spec,
                          color=col, emo='', frames=[fr], take=[], frame=fr,
                          split=round(st + 0.52 * (en - st) + 0.05, 3)))
        shapes.append(dict(kind='word', spec=_wrap(ln['text']), color=col, cx=540, cy=300,
                           maxw=940, t0=round(st + 0.02, 3), frame='top'))
    v_end = spans[-1][1]
    S = dict(END=round(v_end + 2.3, 2), FPS=FPS, beats=beats, shapes=shapes, frames=FR,
             onsets=ons, home=round(v_end + 0.25, 3))
    json.dump(S, open(os.path.join(workdir, 'story.json'), 'w'), indent=1)
    return S
