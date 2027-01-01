# plan4.py - places Axiom's sand sculptures in the real 3D dune world, one per line, behind him on the free side of
# the frame, and works out where his two sand hands go. Writes objs.f32 (N, NOBJ, 20), sandp.f32 (N, 48), hands.npy
import json, math, numpy as np
import os as _os
D = _os.environ.get('AXIOM_WORK', '.')
ENG = _os.path.dirname(_os.path.abspath(__file__))
FONTS = _os.environ.get('AXIOM_FONTS', _os.path.join(ENG, '..', 'fonts'))

TL = json.load(open(f'{D}/timeline.json')); STY = json.load(open(f'{D}/story.json'))
AN = np.load(f'{D}/anim.npz'); MM = np.load(f'{D}/meta.npy').copy()
RW = AN['R']
for _a in (1, 14, 17, 20, 23, 38, 41):
    MM[:, _a:_a + 3] += RW
N = TL['N']; FPS = TL['FPS']; W, H = 1080, 1920
t = np.arange(N) / FPS
FLOOR = -2.45


def dune_h(x, z):
    s1 = 0.42 * x + 0.30 * z + 0.9 * np.sin(0.17 * z + 0.12 * x)
    big = 0.34 * (np.sin(s1) + 0.28 * np.sin(2 * s1 + 0.6))
    s2 = 0.85 * x - 0.32 * z + 1.3 + 0.5 * np.sin(0.4 * z)
    mid = 0.15 * (np.sin(s2) + 0.25 * np.sin(2 * s2))
    return big + mid


def ss(a, b, x):
    x = np.clip((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)


def spring(x, f=1.6, z=0.45, sub=6):
    x = np.asarray(x, float); y = x.copy(); v = np.zeros_like(x[0]); yy = x[0].copy()
    w = 2 * math.pi * f; dt = 1 / FPS / sub
    for i in range(len(x)):
        for _ in range(sub):
            a = w * w * (x[i] - yy) - 2 * z * w * v; v = v + a * dt; yy = yy + v * dt
        y[i] = yy
    return y


TYPES = dict(city=1, controller=2, lifter=3, pair=4, calendar=5, runners=6, clock=7, lane=8, two=9, sitter=10, sinker=11,
             runner_big=12, sun=13, tower=14, grid30=15, runners_back=16, road=17,
             speech=18, target=19, book=20, heart=21)
BH = {18: 5.2, 19: 5.8, 20: 4.6, 21: 5.2, 1: 8.0, 2: 3.6, 3: 2.9, 4: 2.2, 5: 5.6, 6: 2.1, 7: 5.8, 9: 2.2, 10: 1.7, 11: 2.5, 12: 2.1, 13: 7.8, 14: 6.6, 15: 2.1, 16: 2.1}
BW = {18: 2.9, 19: 2.9, 20: 3.0, 21: 2.4, 1: 4.0, 2: 2.9, 3: 1.5, 4: 1.7, 5: 2.6, 6: 7.5, 7: 2.9, 9: 1.7, 10: 1.2, 11: 0.9, 12: 1.1, 13: 3.8, 14: 1.6, 15: 4.6, 16: 7.5}
# screen height share each sculpture aims for, and whether it stands to the side or right behind him
FRAC = {18: 0.50, 19: 0.50, 20: 0.42, 21: 0.50, 1: 0.62, 2: 0.42, 3: 0.50, 4: 0.40, 5: 0.50, 6: 0.21, 7: 0.50, 9: 0.36, 10: 0.32, 11: 0.55, 12: 0.55, 13: 0.55, 14: 0.62, 15: 0.30, 16: 0.21}
WIDE = {6, 16, 1}                     # wide sculptures sit behind him across the frame

B = STY['beats']
objs = []
for i, b in enumerate(B):
    spec = b['sand']
    if spec == 'runners_half':
        continue                          # the race of line 5 carries on into line 6 and loses half its runners
    if spec == 'field':                   # Flash run: the four sculptures stand in a row along his path, camera warps through
        for k, sp in enumerate(('runner_big', 'target', 'book', 'heart')):
            objs.append(dict(spec=sp, type=TYPES[sp], t0=b['t'] - 0.55 + 0.06 * k, t1=b['end'] + 0.25, i=i, color=b['color'],
                             halfT=0.0, mode=0.0, dir=1.0, rdur=0.30, cdur=0.30, field=k))
        continue
    ty = TYPES[spec]
    t0 = b['t'] - 0.42
    t1 = b['end'] - 0.02
    o = dict(spec=spec, type=ty, t0=t0, t1=t1, i=i, color=b['color'], halfT=0.0, mode=0.0, dir=1.0, rdur=0.36, cdur=0.30)
    if spec == 'runners':
        o['t1'] = B[i + 1]['end'] - 0.02
        o['halfT'] = B[i + 1]['t'] + 0.55
    if spec == 'runners_back':
        o['dir'] = -1.0; o['rdur'] = 0.30
    if spec == 'tower':
        o['rdur'] = 0.30
    if spec in ('lane', 'road'):
        o['rdur'] = 0.40
    if spec == 'sinker':
        o['cdur'] = 0.35
    if spec == 'runner_big':
        o['dir'] = 1.0
    objs.append(o)
# a sculpture never holds on past the moment the next one is thrown + a beat
for a, b2 in zip(objs, objs[1:]):
    if 'field' in a: continue
    a['t1'] = min(a['t1'], b2['t0'] + 0.30)
NOBJ = len(objs)


def camf(f):
    m = MM[f]; return m[1:4], m[4:7], m[7:10], m[10:13], m[13]


def proj(f, p):
    ro, fw, rt, up, th = camf(f)
    d = np.asarray(p, float) - ro
    z = d @ fw; u = (d @ rt) / z; v = (d @ up) / z
    return np.array([(u / (th * W / H) + 1) * W / 2, (1 - v / th) * H / 2]), z


CORE = MM[:, 17:20]
_ro = MM[:, 1:4]; _fw = MM[:, 4:7]
_dr = np.r_[0, np.linalg.norm(np.diff(_ro, axis=0), axis=1)]
_da = np.r_[0, np.degrees(np.arccos(np.clip((_fw[1:] * _fw[:-1]).sum(1), -1, 1)))]
MOVE = (_dr > 2.0) | (_da > 3.0)
MOVE = MOVE | np.r_[MOVE[1:], False] | np.r_[False, MOVE[:-1]]


def hold(Ar, live):
    Ar = np.asarray(Ar, float); out = Ar.copy()
    idx = np.nonzero(live)[0]
    if len(idx) == 0: return out
    segs = []; cur = None
    for f in range(idx[0], idx[-1] + 1):
        if not MOVE[f]:
            if cur is None: cur = [f, f]
            else: cur[1] = f
        elif cur is not None:
            segs.append(cur); cur = None
    if cur is not None: segs.append(cur)
    if not segs: return out
    vals = [Ar[(a + b) // 2] for a, b in segs]
    for (a, b), v in zip(segs, vals): out[a:b + 1] = v
    out[:segs[0][0]] = vals[0]; out[segs[-1][1] + 1:] = vals[-1]
    for k in range(len(segs) - 1):
        a = segs[k][1]; b = segs[k + 1][0]
        for f in range(a + 1, b):          # during the camera move it rides with the camera to its next place
            u = (f - a) / (b - a); u = u * u * (3 - 2 * u)
            w = min(1.0, 2 * min(u, 1 - u) * 2)
            out[f] = (vals[k] * (1 - u) + vals[k + 1] * u) * (1 - w) + Ar[f] * w
    return out

axs = np.array([proj(f, CORE[f])[0] for f in range(N)])

OB = np.zeros((N, NOBJ, 20), np.float32)
HA = np.zeros((N, 3)); HB = np.zeros((N, 3)); HG = np.zeros(N)
info = []
for j, o in enumerate(objs):
    ty = o['type']
    fr = np.arange(N)
    live = (t > o['t0'] - 0.1) & (t < o['t1'] + o['cdur'] + 0.2)
    A = np.zeros((N, 3)); X = np.zeros((N, 2)); S_ = np.ones(N)
    # the side is fixed for the life of the sculpture: opposite Axiom at the moment it is thrown
    fm = int(min(N - 1, max(0, round((o['t0'] + 0.4) * FPS))))
    side = -1.0 if axs[fm, 0] > 540 else 1.0
    if ty in WIDE:
        side *= 0.25
    for f in range(N):
        ro, fw, rt, up, th = camf(f)
        fh = np.array((fw[0], 0, fw[2])); fh /= np.linalg.norm(fh)
        rh = np.array((rt[0], 0, rt[2])); rh /= np.linalg.norm(rh)
        zA = float((CORE[f] - ro) @ fh)
        if ty in (8, 17):
            zO = max(zA - 1.5, 2.0)
            lat = float((CORE[f] - ro) @ rh) * (1.0 if ty == 8 else 0.4)
            A[f] = ro + fh * zO + rh * lat
            S_[f] = 1.0
        else:
            if False:
                pass
            else:
                zO = zA + max(3.0, 0.9 * zA) + (2.0 if ty in WIDE else 0.0)
                ndc = side * 0.48
            lat = ndc * th * W / H * zO
            A[f] = ro + fh * zO + rh * lat
            S_[f] = np.clip(FRAC[ty] * 2 * th * zO / BH[ty], 0.25, 12.0)
        X[f] = rh[[0, 2]]
    # glide (spring) so camera jumps do not jerk the sculpture; it surfs over the dunes to its new place
    # hold the sculpture still in the world between camera moves; during a whip/jump it surfs across the dunes to its
    # new place (hidden in the camera move), so it never slides while the camera is calm
    # 20 Nov fix: WORLD-ANCHORED. One placement, taken where the camera is in the middle of the sculpture's life, then it
    # never moves in the world; camera tilts, orbits and jumps no longer drag it along
    fa = int(min(N - 1, max(0, round(((o['t0'] + 0.35 + o['t1']) / 2) * FPS))))
    if 'field' in o:
        k = o['field']; fp = int(min(N - 1, round((STY['beats'][o['i']]['t'] + 0.35 + 0.28 * k) * FPS)))
        ro, fw, rt, up, th = camf(fp)
        rh = np.array((rt[0], 0, rt[2])); rh /= np.linalg.norm(rh)
        fh = np.array((fw[0], 0, fw[2])); fh /= np.linalg.norm(fh)
        A[:] = CORE[fp] + fh * 7.0 + rh * (3.2 if k % 2 == 0 else -3.2); S_[:] = 1.15; X[:] = rh[[0, 2]]
    else:
        A[:] = A[fa]; S_[:] = S_[fa]; X[:] = X[fa]
    A[:, 1] = FLOOR + dune_h(A[:, 0], A[:, 2])
    for f in range(N):
        OB[f, j] = (ty, A[f, 0], A[f, 1], A[f, 2], X[f, 0], X[f, 1], S_[f], o['t0'], o['t1'], j, o['dir'], o['halfT'], o['mode'],
                    o['rdur'], o['cdur'], 0, 0, 0, 0, 0)
    o['A'] = A; o['S'] = S_
    info.append(dict(spec=o['spec'], t0=o['t0'], t1=o['t1'], i=o['i'], color=o['color'], halfT=o['halfT']))

# ---- Axiom's two sand hands (world space): they fly out to the sculpture, lift it up out of the dunes, conduct it
# while it lives, and slam down when it falls back
home = [np.zeros((N, 3)), np.zeros((N, 3))]
for f in range(N):
    ro, fw, rt, up, th = camf(f)
    for k in range(2):
        home[k][f] = CORE[f] + rt * (0.55 if k else -0.55) - up * 0.15
TGT = [h.copy() for h in home]; GL = np.zeros(N)
for o in objs:
    ty = o['type']
    if 'field' in o:      # in the Flash run the hands throw each sculpture up in turn
        out = ss(o['t0'] - 0.10, o['t0'] + 0.02, t) * (1 - ss(o['t0'] + 0.30, o['t0'] + 0.40, t))
    else:
        out = ss(o['t0'] - 0.18, o['t0'] + 0.05, t) * (1 - ss(o['t1'] + 0.10, o['t1'] + 0.45, t))
    for f in np.nonzero(out > 0)[0]:
        ro, fw, rt, up, th = camf(f)
        if ty in (8, 17):
            ctr = o['A'][f] + np.array((0, 0.6, 0)) - np.array((fw[0], 0, fw[2])) * -6.0
            top = ctr
        else:
            hgt = BH[ty] * o['S'][f]
            ctr = o['A'][f] + np.array((0, 0.55 * hgt, 0))
            top = o['A'][f] + np.array((0, hgt, 0))
        tau = t[f] - o['t0']; tc = t[f] - o['t1']
        lift = float(ss(-0.15, 0.25, tau))                      # hands sweep up as the sand rises
        slam = float(ss(-0.05, 0.18, tc))                      # and slam down as it falls
        for k in range(2):
            sgn = 1 if k else -1
            half = 0.5 * BW.get(ty, 2.0) * o['S'][f] + 0.6       # 20 Nov fix: the pair sits on opposite sides of the shape
            base = ctr
            p = base + rt * sgn * (half + 0.15 * math.sin(tau * 3.1 + k)) + up * (-0.5 + 1.1 * lift - 1.4 * slam + 0.18 * math.sin(tau * 4.3 + 2 * k))
            TGT[k][f] = TGT[k][f] * (1 - out[f]) + p * out[f]
        GL[f] = max(GL[f], out[f] * (0.6 + 0.6 * float(np.exp(-max(tau, 0) / 0.5)) + 0.8 * float(tc > 0)))
HA = spring(TGT[0], 2.6, 0.55); HB = spring(TGT[1], 2.6, 0.55); HG = GL

SP = np.zeros((N, 48), np.float32)
for f in range(N):
    m = MM[f]
    SP[f, 0:13] = m[1:14]; SP[f, 13] = t[f]
    SP[f, 14:17] = m[17:20]; SP[f, 17] = AN['beamG'][f]
    SP[f, 18:21] = AN['rgb'][f]; SP[f, 21:24] = m[41:44]
    SP[f, 24:27] = HA[f]; SP[f, 27:30] = HB[f]; SP[f, 30] = HG[f]
SP.tofile(f'{D}/sandp.f32'); OB.tofile(f'{D}/objs.f32')
np.save(f'{D}/hands.npy', np.stack([HA, HB], 1)); np.save(f'{D}/handg.npy', HG)
json.dump(dict(NOBJ=NOBJ, objs=info), open(f'{D}/objs.json', 'w'), indent=1)
print('objects', NOBJ, [(o['spec'], round(o['t0'], 2), round(o['t1'], 2)) for o in objs])
