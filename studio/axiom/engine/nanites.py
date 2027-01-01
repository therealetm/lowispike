# World Test v3 nanite swarm, generalised to a chain of shapes read from story.json:
# beads (the hands) -> shape 1 -> shape 2 -> ... -> last shape -> back into the beads.
# Same engine as nanites3: one fixed swarm, every particle keeps its identity, each shape morphs straight into the next.
import numpy as np, cv2, json
from PIL import Image, ImageDraw, ImageFont

import os as _os
D = _os.environ.get('AXIOM_WORK', '.')
ENG = _os.path.dirname(_os.path.abspath(__file__))
FONTS = _os.environ.get('AXIOM_FONTS', _os.path.join(ENG, '..', 'fonts'))

ST = json.load(open(f'{D}/story.json'))
NP_ = 9600
CW, CH = 1080, 1920
rng = np.random.default_rng(11)
ANTON = _os.path.join(FONTS, 'Anton-Regular.ttf')
MORPH_F = 0.42          # flight time of one particle (v3: 0.70-0.75, faster here for the drill-sergeant energy)
WIN = 0.24              # stagger window (v3: 0.45)


def canvas():
    im = Image.new('L', (CW, CH), 0); return im, ImageDraw.Draw(im)


def mask_word(spec, cx, cy, maxw):
    lines = spec.split('|')
    im, dr = canvas()
    size = 330 if len(lines) == 1 else 270
    while True:
        f = ImageFont.truetype(ANTON, size)
        gap = min(16, max(6, round(size * 0.07)))
        ws = [dr.textlength(l, font=f) + gap * (len(l) - 1) for l in lines]
        if (max(ws) <= maxw and len(lines) * size <= 560) or size <= 40:
            break
        size -= 10
    lh = size * 1.02
    y = cy - lh * (len(lines) - 1) / 2
    for l, w in zip(lines, ws):
        x = cx - w / 2
        for c in l:
            dr.text((x, y), c, font=f, fill=255, anchor='lm'); x += dr.textlength(c, font=f) + gap
        y += lh
    return np.array(im)


def mask_icon(spec, cx, cy, maxw):
    im, dr = canvas()
    s = min(maxw, 640) / 640.0
    def P(x, y): return (cx + x * s, cy + y * s)
    def R(x0, y0, x1, y1, r, fill=255): dr.rounded_rectangle([*P(x0, y0), *P(x1, y1)], radius=int(r * s), fill=fill)
    if spec == 'lock':
        dr.ellipse([*P(-150, -330), *P(150, -30)], fill=255)
        dr.ellipse([*P(-92, -272), *P(92, -88)], fill=0)
        dr.rectangle([*P(-160, -180), *P(160, -20)], fill=0)
        R(-150, -190, -92, -20, 10); R(92, -190, 150, -20, 10)
        R(-230, -40, 230, 290, 46)
        dr.ellipse([*P(-42, 50), *P(42, 134)], fill=0)
        dr.polygon([P(-26, 110), P(26, 110), P(36, 210), P(-36, 210)], fill=0)
    elif spec == 'cross':
        for a in (45, -45):
            bar = Image.new('L', (CW, CH), 0); d2 = ImageDraw.Draw(bar)
            d2.rounded_rectangle([cx - 290 * s, cy - 62 * s, cx + 290 * s, cy + 62 * s], radius=int(40 * s), fill=255)
            bar = bar.rotate(a, center=(cx, cy), resample=Image.BICUBIC)
            im = Image.fromarray(np.maximum(np.array(im), np.array(bar))); dr = ImageDraw.Draw(im)
    elif spec == 'check':
        dr.line([P(-260, 10), P(-80, 200), P(270, -200)], fill=255, width=int(118 * s), joint='curve')
        for (x, y) in ((-260, 10), (270, -200)):
            dr.ellipse([*P(x - 59, y - 59), *P(x + 59, y + 59)], fill=255)
    elif spec == 'calendar':
        R(-250, -200, 250, 260, 40)
        R(-210, -60, 210, 220, 18, fill=0)
        for x in (-130, 130):
            R(x - 26, -270, x + 26, -150, 22, fill=0); R(x - 16, -262, x + 16, -158, 16)
        # one day picked out: the last box filled, the others as outlines
        for r in range(2):
            for c in range(4):
                x0 = -185 + c * 95; y0 = -35 + r * 120
                R(x0, y0, x0 + 75, y0 + 95, 12)
                if not (r == 1 and c == 3):
                    R(x0 + 14, y0 + 14, x0 + 61, y0 + 81, 6, fill=0)
    elif spec == 'controller':
        # game pad: body with two grips, d-pad on the left, four buttons on the right
        R(-300, -150, 300, 110, 120)
        dr.ellipse([*P(-330, -60), *P(-110, 250)], fill=255)
        dr.ellipse([*P(110, -60), *P(330, 250)], fill=255)
        R(-215, -60, -105, -20, 8, fill=0); R(-180, -95, -140, 15, 8, fill=0)
        for (x, y) in ((170, -85), (170, 5), (125, -40), (215, -40)):
            dr.ellipse([*P(x - 26, y - 26), *P(x + 26, y + 26)], fill=0)
        for x in (-80, 80):
            dr.ellipse([*P(x - 45, 40), *P(x + 45, 130)], fill=0)
            dr.ellipse([*P(x - 25, 60), *P(x + 25, 110)], fill=255)
    elif spec == 'people':
        # three busts side by side, the middle one in front
        for (x, y, k) in ((-200, 30, 0.8), (200, 30, 0.8), (0, 0, 1.0)):
            if k == 1.0:
                for xx in (-200, 200):
                    pass
            hr = 78 * k
            dr.ellipse([*P(x - hr, y - 230 * k - hr), *P(x + hr, y - 230 * k + hr)], fill=255)
            dr.pieslice([*P(x - 165 * k, y - 110 * k), *P(x + 165 * k, y + 220 * k)], 180, 360, fill=255)
            R(x - 165 * k, y + 50 * k, x + 165 * k, y + 120 * k, 10)
        for x in (-95, 95):      # gap so the front bust reads in front of the others
            R(x - 12, -140, x + 12, 130, 6, fill=0)
    elif spec == 'lanes':
        # a running track in perspective: lane lines meeting near the horizon, start line in front
        for i in range(7):
            xb = -330 + i * 110; xt = -60 + i * 20
            dr.line([P(xb, 280), P(xt, -260)], fill=255, width=int(18 * s))
        dr.line([P(-340, 200), P(340, 200)], fill=255, width=int(26 * s))
        dr.line([P(-110, -200), P(110, -200)], fill=255, width=int(12 * s))
    elif spec == 'clock':
        dr.ellipse([*P(-270, -270), *P(270, 270)], fill=255)
        dr.ellipse([*P(-215, -215), *P(215, 215)], fill=0)
        for k in range(12):
            a = k * np.pi / 6; r0, r1 = (160, 205) if k % 3 else (140, 205)
            dr.line([P(r0 * np.sin(a), -r0 * np.cos(a)), P(r1 * np.sin(a), -r1 * np.cos(a))], fill=255, width=int((24 if k % 3 == 0 else 14) * s))
        dr.line([P(0, 0), P(0, -150)], fill=255, width=int(30 * s))
        dr.line([P(0, 0), P(105, 60)], fill=255, width=int(34 * s))
        dr.ellipse([*P(-34, -34), *P(34, 34)], fill=255)
        R(-50, -340, 50, -285, 14)
    elif spec == 'camera':
        # film camera (added for the rebuild proof; the kit shipped no camera icon):
        # two reel rings on top, a body box, and a cone lens pointing right
        for cx_, cy_, r_ in ((-150, -235, 105), (95, -255, 125)):
            dr.ellipse([*P(cx_ - r_, cy_ - r_), *P(cx_ + r_, cy_ + r_)], fill=255)
            ri = int(r_ * 0.55)
            dr.ellipse([*P(cx_ - ri, cy_ - ri), *P(cx_ + ri, cy_ + ri)], fill=0)
            rh = int(r_ * 0.16)
            dr.ellipse([*P(cx_ - rh, cy_ - rh), *P(cx_ + rh, cy_ + rh)], fill=255)
        R(-290, -130, 190, 210, 44)
        dr.polygon([P(195, -60), P(345, -150), P(345, 190), P(195, 110)], fill=255)
        dr.ellipse([*P(-215, -35), *P(-85, 95)], fill=0)   # body window cut-out
    return np.array(im)


def sample(mask, n):
    m = (mask > 127).astype(np.uint8)
    ne = int(n * 0.24)
    cnts, _ = cv2.findContours(m, cv2.RETR_LIST, cv2.CHAIN_APPROX_NONE)
    pts = np.concatenate([c[:, 0, :] for c in cnts]).astype(np.float64)
    idx = np.linspace(0, len(pts), ne, endpoint=False).astype(int)
    edge = pts[idx] + rng.uniform(-0.6, 0.6, (ne, 2))
    ni = n - ne
    area = m.sum()
    s = np.sqrt(area / (ni * 1.08))
    ys, xs = np.nonzero(m)
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    gy, gx = np.mgrid[y0 + s / 2:y1 + 1:s, x0 + s / 2:x1 + 1:s]
    g = np.stack([gx.ravel(), gy.ravel()], -1)
    g += rng.uniform(-0.38, 0.38, g.shape) * s
    gi = np.clip(g.round().astype(int), 0, [CW - 1, CH - 1])
    g = g[m[gi[:, 1], gi[:, 0]] > 0]
    if len(g) >= ni:
        g = g[rng.choice(len(g), ni, replace=False)]
    else:
        k = rng.choice(len(xs), ni - len(g))
        g = np.concatenate([g, np.stack([xs[k], ys[k]], -1) + rng.uniform(0, 1, (ni - len(g), 2))])
    return np.concatenate([edge, g])


def match(A, B):
    n = len(A); perm = np.zeros(n, int)
    def rec(ia, ib):
        if len(ia) <= 2:
            if len(ia) == 2:
                a = A[ia]; b = B[ib]
                d0 = np.sum((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2); d1 = np.sum((a[0] - b[1]) ** 2 + (a[1] - b[0]) ** 2)
                if d1 < d0:
                    ib = ib[::-1]
            perm[ia] = ib
            return
        spread = A[ia].max(0) - A[ia].min(0)
        ax = int(np.argmax(spread))
        ia = ia[np.argsort(A[ia, ax], kind='stable')]
        ib = ib[np.argsort(B[ib, ax], kind='stable')]
        h = len(ia) // 2
        rec(ia[:h], ib[:h]); rec(ia[h:], ib[h:])
    rec(np.arange(n), np.arange(n))
    return perm


SH = ST['shapes']
KEYS = [f"s{i}" for i in range(len(SH))]
MASKS = {}
PTS = []
for k, s in zip(KEYS, SH):
    mk = (mask_word if s['kind'] == 'word' else mask_icon)(s['spec'], s['cx'], s['cy'], s['maxw'])
    MASKS[k] = mk
    P = sample(mk, NP_)
    if not PTS:
        P = P[np.lexsort((P[:, 1], P[:, 0]))]
    else:
        P = P[match(PTS[-1], P)]
    PTS.append(P)
SHAPES = dict(zip(KEYS, PTS))
BEAD_OF = np.repeat(np.arange(4), NP_ // 4)
orderL = np.argsort(PTS[-1][:, 0], kind='stable')
HOME_OF = np.zeros(NP_, int); HOME_OF[orderL] = np.repeat(np.arange(4), NP_ // 4)


def bbox(m):
    ys, xs = np.nonzero(m > 127); return int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())


BBOX = {k: bbox(v) for k, v in MASKS.items()}


def stagger(key, s0, s1, jitter=0.10):
    k = (key - key.min()) / (np.ptp(key) + 1e-9)
    k = np.clip(k * (1 - jitter) + rng.uniform(0, jitter, len(k)), 0, 1)
    return s0 + (s1 - s0) * k


# timing: shape i starts forming at its t0, flight MORPH_F, stagger window WIN
T0S = [s['t0'] for s in SH]
eF = 0.5
T_EMIT = stagger(np.abs(PTS[0][:, 1] - SH[0]['cy']) * 0.6 + rng.uniform(0, 60, NP_), T0S[0] - 0.12, T0S[0] + 0.22, 0.25)
MORPHS = []
for i in range(1, len(SH)):
    A, B = PTS[i - 1], PTS[i]
    dx = B.mean(0) - A.mean(0)
    key = -(A @ (dx / (np.linalg.norm(dx) + 1e-6))) if np.linalg.norm(dx) > 40 else A[:, 1]
    T = stagger(key, T0S[i] - 0.10, T0S[i] - 0.10 + WIN)
    MORPHS.append((KEYS[i], A, B, T, MORPH_F, 0.24 if i % 2 else 0.18, 1.3 * i))
home_t = ST['home']
hF = 0.6
T_HOME = stagger(-PTS[-1][:, 1], home_t, home_t + 0.45)
STAGES = [(T_EMIT, eF)] + [(m[3], m[4]) for m in MORPHS] + [(T_HOME, hF)]
LOCK_T = {KEYS[0]: float(np.percentile(T_EMIT + eF, 92))}
for m in MORPHS:
    LOCK_T[m[0]] = float(np.percentile(m[3] + m[4], 92))
WINDOW = {}
for i, k in enumerate(KEYS):
    a = float((T_EMIT if i == 0 else MORPHS[i - 1][3]).min())
    b = float((MORPHS[i][3] + MORPHS[i][4]).max()) if i + 1 < len(KEYS) else float((T_HOME + hF).max())
    WINDOW[k] = (a, b)
PH = rng.uniform(0, 2 * np.pi, NP_)
BRI = np.where(rng.uniform(size=NP_) < 0.07, 1.9, 1.0) * rng.uniform(0.75, 1.0, NP_)
PALE_ = rng.uniform(size=NP_) < 0.22


def flying_fraction(tc):
    fly = np.zeros(len(tc))
    for T0, F in STAGES:
        fly += ((tc[:, None] > T0[None]) & (tc[:, None] < T0[None] + F)).sum(1)
    return fly / NP_


def ss_(a, b, x):
    x = np.clip((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)


def ease(u):
    u = np.clip(u, 0, 1)
    b = np.where(u < 0.5, 4 * u ** 3, 1 - (-2 * u + 2) ** 3 / 2)
    ov = np.where(u > 0.78, np.sin(np.pi * (u - 0.78) / 0.22), 0.0) * 0.06     # a touch more overshoot = punchier lock
    return b + ov


def flow(A, B, u, amp, phase, t, ph):
    d = B - A
    L = np.linalg.norm(d, axis=1, keepdims=True) + 1e-6
    nrm = np.stack([-d[:, 1], d[:, 0]], -1) / L
    e = ease(u)[:, None]
    bell = np.sin(np.pi * np.clip(u, 0, 1))[:, None]
    sw = amp * np.sin(0.0042 * A[:, 0] + 0.0031 * A[:, 1] + phase)[:, None]
    turb = np.stack([np.sin(0.021 * A[:, 1] + 5.0 * t + ph), np.cos(0.019 * A[:, 0] + 4.3 * t + ph * 1.3)], -1)
    return A + d * e + nrm * (L * np.clip(sw, -0.35, 0.35) * bell) + turb * (14 * bell)


def state(t, beads, vib=0.0):
    N = NP_
    pos = np.zeros((N, 2)); bri = np.zeros(N); fly = np.zeros(N, bool); flash = np.zeros(N)
    P1 = PTS[0]
    src = beads[BEAD_OF]
    u = (t - T_EMIT) / eF
    pre = u <= 0
    pos[:] = P1; bri[:] = 1.0
    m = (u > 0) & (u < 1)
    if m.any():
        uu = u[m]; A = src[m]; B = P1[m]
        e = ease(uu)[:, None]
        drop = np.stack([np.zeros(m.sum()), 90 * np.sin(np.pi * np.clip(uu * 1.1, 0, 1))], -1) * (1 - uu[:, None])
        bell = np.sin(np.pi * uu)[:, None]
        turb = np.stack([np.sin(0.03 * B[:, 1] + 6 * t + PH[m]), np.cos(0.027 * B[:, 0] + 5 * t + PH[m])], -1)
        pos[m] = A + (B - A) * e + drop + turb * 10 * bell
        bri[m] = 1.0 + 0.9 * np.sin(np.pi * uu) + 0.6 * (1 - ss_(0, 0.12, uu))
        fly[m] = True
    bri[pre] = 0.0
    pos[pre] = src[pre]
    flash += (u >= 1) * np.exp(-np.maximum(t - (T_EMIT + eF), 0) / 0.12) * 0.9
    for name, A, B, T0, F, amp, phase in MORPHS:
        u = (t - T0) / F
        if (u <= 0).all():
            break
        m = (u > 0) & (u < 1)
        if m.any():
            pos[m] = flow(A[m], B[m], u[m], amp, phase, t, PH[m])
            bri[m] = 1.0 + 0.85 * np.sin(np.pi * u[m])
            fly[m] = True; flash[m] = 0
        dn = u >= 1
        pos[dn] = B[dn]
        flash = np.where(dn, np.exp(-np.maximum(t - (T0 + F), 0) / 0.12) * 0.9, flash)
    u = (t - T_HOME) / hF
    if (u > 0).any():
        dst = beads[HOME_OF]
        m = (u > 0) & (u < 1)
        if m.any():
            pos[m] = flow(PTS[-1][m], dst[m], u[m], 0.25, 4.4, t, PH[m])
            bri[m] = (1.0 + 0.8 * np.sin(np.pi * u[m])) * (1 - ss_(0.82, 1.0, u[m]))
            fly[m] = True; flash[m] = 0
        gone = u >= 1
        pos[gone] = dst[gone]; bri[gone] = 0; flash[gone] = 0
    hold = ~fly & (bri > 0)
    pos[hold] += np.stack([np.sin(2.1 * t + PH[hold]), np.cos(1.7 * t + PH[hold] * 1.7)], -1) * (0.45 + 0.5 * abs(vib))
    if fly.any():
        pos[fly] += np.stack([np.cos(PH[fly]), np.sin(PH[fly])], -1) * (2.2 * vib)
        bri[fly] *= 1.0 + 0.22 * vib
    tw = 0.86 + 0.14 * np.sin(3.3 * t + PH * 3.0)
    return pos, bri * tw * BRI, fly, flash
