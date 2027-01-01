#!/usr/bin/env python3
# run.py - the Axiom Animator engine pack. The only entry point the app calls.
#
#   python3 run.py check
#   python3 run.py stills --job job.json --out DIR
#   python3 run.py plan   --job job.json --out DIR
#   python3 run.py render --job job.json --out DIR
#   python3 run.py finish --job job.json --out DIR
#
# Everything runs from the job's out dir (the work dir): story, animation,
# planning and frames are built there, so a render can stop and resume.
import argparse, json, os, subprocess, sys, time

PACK = os.path.dirname(os.path.abspath(__file__))
ENG = os.path.join(PACK, 'engine')
FONTS = os.path.join(PACK, 'fonts')
VERSION = open(os.path.join(PACK, 'VERSION')).read().strip()
W, H, FPS = 1080, 1920, 30

SHAPE_ID = {'round': 0, 'tall': 1, 'drop': 2, 'bean': 3}
CREST_ID = {'none': 0, 'leaf': 1, 'flame': 2, 'horns': 3, 'fin': 4}
EYES = {'calm', 'bright', 'sleepy'}

OWN_SETS = [
    (('ocean', 'sea', 'underwater', 'reef', 'water'), dict(ground='#17657f', sky='#020610', light='#bfe8ff', dust='#9fd4e8', sculpture='seabed')),
    (('snow', 'winter', 'ice', 'arctic'), dict(ground='#dfe8f2', sky='#060a18', light='#ffffff', dust='#e8f1ff', sculpture='snow')),
    (('candy', 'sweet', 'sugar', 'cake'), dict(ground='#e88bb0', sky='#170a20', light='#ffe3f1', dust='#ffc7dd', sculpture='sugar')),
    (('neon', 'city', 'roof', 'street', 'cyber'), dict(ground='#434a57', sky='#05060f', light='#d7f9ff', dust='#b8c4d6', sculpture='light')),
    (('desert', 'sand', 'beach', 'dune'), dict(ground='#c8843a', sky='#050811', light='#ffe2aa', dust='#ffd9a0', sculpture='sand')),
    (('garden', 'rain', 'forest', 'jungle', 'green'), dict(ground='#5d6d5a', sky='#101a16', light='#e6f0e4', dust='#cfe0cc', sculpture='stone')),
    (('lava', 'fire', 'volcano'), dict(ground='#8a3b1e', sky='#0d0303', light='#ffc98a', dust='#ff9a5c', sculpture='rock')),
    (('space', 'moon', 'star', 'galaxy'), dict(ground='#8f97a3', sky='#01020a', light='#eef2ff', dust='#cdd6e4', sculpture='stone')),
]
DEFAULT_SET = dict(ground='#c8843a', sky='#050811', light='#ffe2aa', dust='#ffd9a0', sculpture='sand')


def hx(c):
    c = c.lstrip('#')
    return [int(c[i:i + 2], 16) for i in (0, 2, 4)]


def lin(c):
    return [(v / 255.0) ** 2.2 for v in hx(c)]


def load_worlds():
    out = {}
    wdir = os.path.join(PACK, 'worlds')
    for fn in os.listdir(wdir):
        if fn.endswith('.json'):
            out[fn[:-5]] = json.load(open(os.path.join(wdir, fn)))
    return out


def resolve_world(job, worlds):
    w = job.get('world', {'id': 'gold-sand'})
    if w.get('id') == 'own':
        if 'set' in w:
            return w['set'], True
        say = (w.get('say') or '').lower()
        for keys, s in OWN_SETS:
            if any(k in say for k in keys):
                return dict(s), True
        return dict(DEFAULT_SET), True
    base = worlds.get(w.get('id'), worlds['gold-sand'])
    return {k: base[k] for k in ('ground', 'sky', 'light', 'dust', 'sculpture')}, False


def resolve_figure(job):
    schema = json.load(open(os.path.join(PACK, 'figure.json')))
    fig = dict(schema['defaults'])
    fig.update(job.get('figure', {}))
    if fig['shape'] not in SHAPE_ID:
        fig['shape'] = 'round'
    if fig['crest'] not in CREST_ID:
        fig['crest'] = 'fin'
    if fig['eyes'] not in EYES:
        fig['eyes'] = 'calm'
    fig['size'] = min(1.2, max(0.8, float(fig['size'])))
    return fig


def build_binaries():
    for src, out in (('raymarch.c', 'raymarch'), ('sand.c', 'sand')):
        dst = os.path.join(ENG, out)
        s = os.path.join(ENG, src)
        if not os.path.exists(dst) or os.path.getmtime(dst) < os.path.getmtime(s):
            subprocess.run(['gcc', '-O3', '-fopenmp', '-o', dst, s, '-lm'], check=True)


def setup(job_path, outdir):
    job = json.load(open(job_path))
    jobdir = os.path.dirname(os.path.abspath(job_path))
    os.makedirs(outdir, exist_ok=True)
    worlds = load_worlds()
    fig = resolve_figure(job)
    wset, is_own = resolve_world(job, worlds)
    if is_own and 'set' not in job.get('world', {}):
        # brief: an "own" world the engine had to invent is written back into
        # job.json (and returned with the plan) so the app can show/store it
        job.setdefault('world', {})['set'] = wset
        with open(job_path, 'w') as f:
            json.dump(job, f, indent=1)

    ground, sky, light = hx(wset['ground']), hx(wset['sky']), hx(wset['light'])
    haze = [min(255, int(g * 0.13 + s * 1.5)) for g, s in zip(ground, sky)]
    json.dump({'second_lin': lin(fig['second']), 'eyes': fig['eyes'],
               'ring': bool(fig['ring']), 'crest': fig['crest']},
              open(os.path.join(outdir, 'figstate.json'), 'w'))
    json.dump({'sky': sky, 'ground': ground, 'haze': haze, 'light': light, 'dust': hx(wset['dust'])},
              open(os.path.join(outdir, 'worldstate.json'), 'w'))
    with open(os.path.join(outdir, 'fig.cfg'), 'w') as f:
        f.write('%d %d %s %s %.3f\n' % (SHAPE_ID[fig['shape']], CREST_ID[fig['crest']],
                                        ' '.join('%.5f' % v for v in lin(fig['main'])),
                                        ' '.join('%.5f' % v for v in lin(fig['core'])), fig['size']))
    with open(os.path.join(outdir, 'sand.cfg'), 'w') as f:
        f.write('%s %s %s\n' % (' '.join(str(v) for v in ground),
                                ' '.join(str(v) for v in haze),
                                ' '.join(str(v) for v in light)))
    env = dict(os.environ)
    env.update(AXIOM_WORK=os.path.abspath(outdir), AXIOM_FIGCFG=os.path.join(os.path.abspath(outdir), 'fig.cfg'),
               AXIOM_SANDCFG=os.path.join(os.path.abspath(outdir), 'sand.cfg'),
               AXIOM_FONTS=FONTS, OMP_NUM_THREADS=env.get('OMP_NUM_THREADS', '2'))
    return job, jobdir, env, wset, is_own


def prepare(job_path, outdir, env):
    sys.path.insert(0, ENG)
    import storybuild
    job = json.load(open(job_path))
    jobdir = os.path.dirname(os.path.abspath(job_path))
    storybuild.build(job, jobdir, outdir)
    for mod in ('anim.py', 'meta.py', 'plan.py'):
        r = subprocess.run([sys.executable, os.path.join(ENG, mod)], env=env,
                           capture_output=True, text=True)
        if r.returncode != 0:
            sys.stderr.write(r.stdout[-3000:] + r.stderr[-3000:])
            raise SystemExit(f'prepare failed in {mod}')
    tl = json.load(open(os.path.join(outdir, 'timeline.json')))
    return tl


def comp_module(env):
    sys.path.insert(0, ENG)
    for k, v in env.items():
        os.environ.setdefault(k, v)
    import comp
    return comp


def render_frame(comp, figframes, f, outdir, env):
    figframes.fig_frame(f, outdir)
    out = comp.frame(f)
    from PIL import Image
    dst = os.path.join(outdir, 'frames', f'{f:05d}.png')
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    Image.fromarray(out).save(dst + '.tmp', format='PNG')      # whole or not at all: a stop in the middle leaves no broken frame
    os.replace(dst + '.tmp', dst)
    return dst


def cmd_check(_args):
    build_binaries()
    import tempfile
    tmp = tempfile.mkdtemp(prefix='axiom-check-')
    jobdir = os.path.join(tmp, 'job'); work = os.path.join(tmp, 'work')
    os.makedirs(jobdir); os.makedirs(work)
    # synthetic voice: two tone bursts with a gap, so line timing can split on silence
    subprocess.run(['ffmpeg', '-v', 'error', '-y',
                    '-f', 'lavfi', '-i', 'sine=frequency=220:duration=1.1',
                    '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=mono',
                    '-f', 'lavfi', '-i', 'sine=frequency=330:duration=0.9',
                    '-filter_complex', '[1:a]atrim=0:0.5[s];[0:a][s][2:a]concat=n=3:v=0:a=1,apad=whole_dur=4.2[a]',
                    '-map', '[a]', os.path.join(jobdir, 'voice.wav')], check=True)
    job = {'version': VERSION, 'lang': 'en',
           'figure': {'shape': 'round', 'crest': 'leaf', 'main': '#1b2430', 'second': '#5eead4',
                      'core': '#ffd27a', 'ring': True, 'eyes': 'calm', 'size': 1.0},
           'world': {'id': 'gold-sand'}, 'voice': 'voice.wav',
           'lines': [{'text': 'Your bread is not the problem.', 'sculpture': 'bread', 'tone': 'normal'},
                     {'text': 'What is on it is.', 'sculpture': 'jar', 'tone': 'warning'}]}
    jp = os.path.join(jobdir, 'job.json')
    json.dump(job, open(jp, 'w'))
    _job, _jd, env, _wset, _own = setup(jp, work)
    t0 = time.time()
    prepare(jp, work, env)
    # one small frame through both renderers + the real post/composite path at small size
    sys.path.insert(0, ENG)
    import figframes
    dst = figframes.fig_frame(45, work, spp=2, w=360, h=640)
    dt = time.time() - t0
    spf = max(1.0, dt * (1080 * 1920) / (360 * 640) * 0.25)
    print(json.dumps({'ok': True, 'version': VERSION, 'seconds_per_frame': round(spf, 1)}))
    return 0


def cmd_plan(args):
    build_binaries()
    job, _jd, env, wset, is_own = setup(args.job, args.out)
    tl = prepare(args.job, args.out, env)
    comp = comp_module(env)
    sys.path.insert(0, ENG)
    import figframes
    f = tl['N'] // 2
    t0 = time.time()
    render_frame(comp, figframes, f, args.out, env)
    spf = time.time() - t0
    plan = {'seconds': round(tl['END'], 1), 'frames': tl['N'],
            'minutes': int(round(tl['N'] * spf / 60.0)), 'seconds_per_frame': round(spf, 1)}
    if is_own:
        plan['world'] = {'id': 'own', 'set': wset}
    json.dump(plan, open(os.path.join(args.out, 'plan.json'), 'w'), indent=1)
    print(json.dumps(plan))
    return 0


def _still_frames(tl, story):
    idx = []
    for b in story['beats']:
        idx.append(int(((b['t'] + b['end']) / 2) * FPS))
    idx.append(int(story['home'] * FPS))
    out = []
    for i in idx:
        if 0 <= i < tl['N'] and i not in out:
            out.append(i)
    return out[:4] if len(out) >= 4 else (out + [tl['N'] // 2])[:4]


def cmd_stills(args):
    build_binaries()
    _job, _jd, env, _wset, _own = setup(args.job, args.out)
    tl = prepare(args.job, args.out, env)
    story = json.load(open(os.path.join(args.out, 'story.json')))
    comp = comp_module(env)
    sys.path.insert(0, ENG)
    import figframes
    for i, f in enumerate(_still_frames(tl, story), 1):
        src = render_frame(comp, figframes, f, args.out, env)
        dst = os.path.join(args.out, f'still-{i}.png')
        os.replace(src, dst) if os.path.abspath(src) != os.path.abspath(dst) else None
        print(dst)
    return 0


def cmd_render(args):
    build_binaries()
    _job, _jd, env, _wset, _own = setup(args.job, args.out)
    lock = os.path.join(args.out, 'render.lock')
    if os.path.exists(lock):
        try:
            pid = int(open(lock).read().strip())
            os.kill(pid, 0)
            print(json.dumps({'ok': False, 'error': 'render already running', 'pid': pid}))
            return 1
        except (ValueError, ProcessLookupError, PermissionError):
            pass
    with open(lock, 'w') as f:
        f.write(str(os.getpid()))
    try:
        tl = prepare(args.job, args.out, env)
        comp = comp_module(env)
        sys.path.insert(0, ENG)
        import figframes
        total = tl['N']
        frames_dir = os.path.join(args.out, 'frames')
        os.makedirs(frames_dir, exist_ok=True)
        done = 0
        for start in range(0, total, 30):
            for f in range(start, min(start + 30, total)):
                dst = os.path.join(frames_dir, f'{f:05d}.png')
                if not os.path.exists(dst):
                    render_frame(comp, figframes, f, args.out, env)
            done = sum(1 for f in range(total) if os.path.exists(os.path.join(frames_dir, f'{f:05d}.png')))
            json.dump({'done': done, 'total': total}, open(os.path.join(args.out, 'progress.json'), 'w'))
            print(json.dumps({'done': done, 'total': total}), flush=True)
        return 0
    finally:
        if os.path.exists(lock):
            os.remove(lock)


def cmd_finish(args):
    frames_dir = os.path.join(args.out, 'frames')
    tl_path = os.path.join(args.out, 'timeline.json')
    if not os.path.exists(tl_path):
        cmd_render(args)
    tl = json.load(open(tl_path))
    total = tl['N']
    missing = [f for f in range(total) if not os.path.exists(os.path.join(frames_dir, f'{f:05d}.png'))]
    if missing:
        cmd_render(args)
    out_mp4 = os.path.join(args.out, 'official.mp4')
    dur = total / FPS
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', str(FPS),
                    '-i', os.path.join(frames_dir, '%05d.png'),
                    '-i', os.path.join(args.out, 'line48.wav'),
                    '-filter_complex', f'[1:a]apad=whole_dur={dur:.3f}[a]',
                    '-map', '0:v', '-map', '[a]',
                    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k',
                    '-movflags', '+faststart', out_mp4], check=True)
    for i, frac in enumerate((0.25, 0.5, 0.75), 1):
        src = os.path.join(frames_dir, f'{int(total * frac):05d}.png')
        dst = os.path.join(args.out, f'sample-{i}.png')
        if os.path.exists(src):
            subprocess.run(['cp', src, dst])
    print(out_mp4)
    return 0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('cmd', choices=('check', 'stills', 'plan', 'render', 'finish'))
    ap.add_argument('--job')
    ap.add_argument('--out')
    args = ap.parse_args()
    if args.cmd == 'check':
        return cmd_check(args)
    if not args.job or not args.out:
        ap.error('--job and --out are required')
    return {'stills': cmd_stills, 'plan': cmd_plan, 'render': cmd_render, 'finish': cmd_finish}[args.cmd](args)


if __name__ == '__main__':
    sys.exit(main())
