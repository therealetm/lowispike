# fast layout check before rendering: camera above the sand, mascot box vs the shapes it must not cover
import numpy as np, subprocess, json, sys, cv2
from concurrent.futures import ThreadPoolExecutor
import os as _os
D = _os.environ.get('AXIOM_WORK', '.')
ENG = _os.path.dirname(_os.path.abspath(__file__))
FONTS = _os.environ.get('AXIOM_FONTS', _os.path.join(ENG, '..', 'fonts'))

sys.path.insert(0, ENG)
TL = json.load(open(f'{D}/timeline.json')); MT = TL['M']
N = TL['N']; FPS = TL['FPS']


def m(f):
    return np.array(subprocess.run([f'{ENG}/raymarch', str(f), f'{D}/params.f32', 'meta'], capture_output=True, text=True).stdout.split(), float)


with ThreadPoolExecutor(8) as ex:
    MM = np.array(list(ex.map(m, range(N))))
np.save(f'{D}/meta.npy', MM)
AN = np.load(f'{D}/anim.npz')
import nanites as NN
W_, H_ = 1080, 1920


def ss(a, b, x):
    x = np.clip((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)


def dune_h(x, z):
    s1 = 0.42 * x + 0.30 * z + 0.9 * np.sin(0.17 * z + 0.12 * x)
    big = 0.34 * (np.sin(s1) + 0.28 * np.sin(2 * s1 + 0.6))
    s2 = 0.85 * x - 0.32 * z + 1.3 + 0.5 * np.sin(0.4 * z)
    mid = 0.15 * (np.sin(s2) + 0.25 * np.sin(2 * s2))
    return big + mid


def proj(f, p):
    mm = MM[f]; ro, fw, rt, up, th = mm[1:4], mm[4:7], mm[7:10], mm[10:13], mm[13]
    d = p - ro; z = d @ fw
    return np.array(((d @ rt) / z / (th * W_ / H_) + 1) * W_ / 2), np.array((1 - (d @ up) / z / th) * H_ / 2), H_ / 2 / th / z


R = AN['R']
clear = MM[:, 2] - (-2.45 + dune_h(MM[:, 1] + R[:, 0], MM[:, 3] + R[:, 2]))
print('min camera clearance over sand %.2f at t=%.2f' % (clear.min(), clear.argmin() / FPS))
win = {k: (NN.LOCK_T[k], (float(NN.MORPHS[i][3].min()) if i < len(NN.MORPHS) else float(NN.T_HOME.min()))) for i, k in enumerate(NN.KEYS)}
print('locked windows', {k: (round(a, 2), round(b, 2)) for k, (a, b) in win.items()})
masks = {k: cv2.dilate((v > 127).astype(np.uint8), np.ones((15, 15), np.uint8)) for k, v in NN.MASKS.items()}
rows = []
bad = 0
for f in range(N):
    t = f / FPS
    xs, ys = [], []
    cr = MM[f, 14:17]; ring = MM[f, 41:44]; core = MM[f, 17:20]; hc = MM[f, 20:23]
    for p in (cr, ring, core, hc):
        x, y, ppu = proj(f, p); xs.append(x); ys.append(y)
    x, y, ppu = proj(f, core)
    hw = 0.62 * ppu
    x0, x1 = int(min(xs) - hw), int(max(xs) + hw); y0, y1 = int(min(ys) - 0.15 * ppu), int(max(ys) + 0.12 * ppu)
    over = 0
    for k, (a, b) in win.items():
        if a <= t <= b:
            mk = masks[k][max(0, y0):max(0, y1), max(0, x0):max(0, x1)]
            over += int(mk.sum())
    if over:
        bad += 1
    rows.append((t, (x0 + x1) / 2, (y0 + y1) / 2, x0, x1, y0, y1, over))
rows = np.array(rows)
for f in range(0, N, 6):
    r = rows[f]
    print('t=%5.2f  centre (%4d,%4d)  box x %4d..%4d y %4d..%4d  overlap %5d  clear %.2f' % (r[0], r[1], r[2], r[3], r[4], r[5], r[6], r[7], clear[f]))
print('frames with overlap', bad, [round(r[0], 2) for r in rows if r[7] > 0][:40])
