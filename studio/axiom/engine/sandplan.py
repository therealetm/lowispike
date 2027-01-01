# Axiom bends the world: the gold sand of the dunes rises into the object each line talks about, holds it alive
# (runners run, clocks tick, towers stack), then collapses back into the dunes. Plus the full-screen moments:
# sand waves that sweep the whole frame, sand storms, and nanite flashes.
# Works at half resolution for the sculptures, returns full-resolution layers.
import numpy as np, cv2, json, math
from PIL import Image, ImageDraw

import os as _os
D = _os.environ.get('AXIOM_WORK', '.')
ENG = _os.path.dirname(_os.path.abspath(__file__))
FONTS = _os.environ.get('AXIOM_FONTS', _os.path.join(ENG, '..', 'fonts'))

W, H = 1080, 1920
SW, SH = 540, 960
ST = json.load(open(f'{D}/story.json'))
BEATS = ST['beats']
COLS = {'gold': (255, 178, 70), 'blue': (70, 150, 255), 'green': (80, 220, 120), 'red': (255, 84, 60)}
SAND = np.array((214, 146, 66), np.float32)
_r = np.random.default_rng(5)
GRAIN = _r.uniform(0.0, 1.0, (SH * 2, SW)).astype(np.float32)
GRAIN = (0.6 * GRAIN + 0.4 * cv2.GaussianBlur(GRAIN, (0, 0), 1.5) * 1.0)
NOISE = cv2.GaussianBlur(_r.uniform(0, 1, (SH, SW)).astype(np.float32), (0, 0), 9)
NOISE = (NOISE - NOISE.min()) / (NOISE.max() - NOISE.min())
STORM = cv2.GaussianBlur(_r.uniform(0, 1, (SH * 2, SW * 2)).astype(np.float32), (0, 0), 3)
STORM = cv2.blur(STORM, (41, 3))
STORM = (STORM - STORM.min()) / (STORM.max() - STORM.min())
YY, XX = np.mgrid[0:SH, 0:SW].astype(np.float32)


def ss(a, b, x):
    x = np.clip((x - a) / (b - a), 0.0, 1.0)
    return x * x * (3 - 2 * x)


# ------------------------------------------------------------------ figures and objects (half-res canvas)
def limb(dr, a, b, w):
    dr.line([a, b], fill=255, width=int(max(2, w)))
    r = w / 2
    dr.ellipse([b[0] - r, b[1] - r, b[0] + r, b[1] + r], fill=255)
    dr.ellipse([a[0] - r, a[1] - r, a[0] + r, a[1] + r], fill=255)


def figure(dr, x, y, s, ph, pose='run', lean=0.0):
    # x, y = feet on the ground; s = body height in px; ph = run phase (radians)
    w = s * 0.10
    hip = (x + lean * s * 0.1, y - s * 0.50)
    if pose == 'run':
        a = math.sin(ph)
        neck = (hip[0] + s * 0.08, hip[1] - s * 0.33)
        for sg in (1, -1):
            k = (hip[0] + sg * a * s * 0.17 + s * 0.04, hip[1] + s * 0.24 - abs(a) * s * 0.02)
            f = (k[0] - s * 0.05 - sg * a * s * 0.08 * (1 if sg * a < 0 else -0.4), y - (s * 0.10 if sg * a < 0 else 0))
            limb(dr, hip, k, w); limb(dr, k, f, w * 0.9)
            e = (neck[0] - sg * a * s * 0.15, neck[1] + s * 0.14)
            hd = (e[0] + s * 0.08, e[1] - s * 0.06 * sg * a)
            limb(dr, neck, e, w * 0.8); limb(dr, e, hd, w * 0.7)
    else:
        neck = (hip[0], hip[1] - s * 0.33)
        if pose == 'stand':
            for sg in (1, -1):
                limb(dr, hip, (hip[0] + sg * s * 0.07, y - s * 0.25), w); limb(dr, (hip[0] + sg * s * 0.07, y - s * 0.25), (hip[0] + sg * s * 0.09, y), w * 0.9)
                limb(dr, neck, (neck[0] + sg * s * 0.12, neck[1] + s * 0.17), w * 0.8)
                limb(dr, (neck[0] + sg * s * 0.12, neck[1] + s * 0.17), (neck[0] + sg * s * 0.13, neck[1] + s * 0.33), w * 0.7)
        elif pose == 'lift':
            up = 0.5 + 0.5 * math.sin(ph)
            for sg in (1, -1):
                limb(dr, hip, (hip[0] + sg * s * 0.13, y - s * 0.24), w); limb(dr, (hip[0] + sg * s * 0.13, y - s * 0.24), (hip[0] + sg * s * 0.15, y), w * 0.9)
                hy = neck[1] + s * 0.05 - up * s * 0.33
                el = (neck[0] + sg * s * 0.24, neck[1] + s * 0.05 - up * s * 0.12)
                limb(dr, neck, el, w * 0.85); limb(dr, el, (neck[0] + sg * s * 0.26, hy), w * 0.75)
            hy = neck[1] + s * 0.05 - up * s * 0.33
            dr.rounded_rectangle([neck[0] - s * 0.48, hy - w * 0.4, neck[0] + s * 0.48, hy + w * 0.4], radius=int(w * 0.3), fill=255)
            for sg in (1, -1):
                dr.rounded_rectangle([neck[0] + sg * s * 0.40 - s * 0.05, hy - s * 0.13, neck[0] + sg * s * 0.40 + s * 0.05, hy + s * 0.13], radius=int(w * 0.4), fill=255)
        elif pose == 'sit':
            k = (hip[0] + s * 0.22, hip[1]); f = (k[0] + s * 0.02, y)
            limb(dr, hip, k, w); limb(dr, k, f, w * 0.9)
            el = (neck[0] + s * 0.12, neck[1] + s * 0.20)
            limb(dr, neck, el, w * 0.8); limb(dr, el, (el[0] + s * 0.14, el[1] - s * 0.02), w * 0.7)
            dr.rounded_rectangle([el[0] + s * 0.10, el[1] - s * 0.07, el[0] + s * 0.30, el[1] + s * 0.05], radius=int(s * 0.04), fill=255)
    limb(dr, hip, neck, w * 1.25)
    hr = s * 0.085
    hx, hy = neck[0] + (s * 0.03 if pose == 'run' else 0), neck[1] - hr * 1.15
    dr.ellipse([hx - hr, hy - hr, hx + hr, hy + hr], fill=255)


def canvas():
    im = Image.new('L', (SW, SH), 0)
    return im, ImageDraw.Draw(im)


def crowd(dr, t, n_rows=3, gone=None, drop=0.0, scale=1.0, cx=270, back=False):
    # rows of runners in perspective; gone: set of ids that walk off and sink (drop 0..1)
    i = 0
    rows = [(430, 85, 8), (560, 125, 7), (720, 180, 5), (945, 270, 4)]
    if back:
        rows = [(470, 60, 9), (560, 85, 8), (680, 120, 7), (860, 170, 5)]
    for ry, s, n in rows:
        s *= scale
        for k in range(n):
            x = cx + (k - (n - 1) / 2) * (SW * 1.05 / n) + (12 if ry % 2 else -12) + 9 * math.sin(t * 1.3 + k)
            ph = t * 11.0 + k * 1.9 + ry
            if gone is not None and i in gone:
                d = drop
                x += d * s * 0.9 * (1 if k % 2 else -1)
                y = ry + d * s * 1.1
                if d < 0.98:
                    figure(dr, x, y, s * (1 - 0.15 * d), ph * (1 - d) + d * 0.4, 'run' if d < 0.15 else 'stand', lean=-d)
            else:
                figure(dr, x, ry, s, ph, 'run')
            i += 1


def obj_mask(spec, tl, dur):
    # tl = time since the line started; returns (mask 0..1 at half-res, ground line y)
    im, dr = canvas()
    g = 940
    if spec == 'city':
        rr = np.random.default_rng(3)
        x = -10
        while x < SW + 10:
            w = rr.uniform(40, 80); h = rr.uniform(160, 520) * (1.25 if abs(x - 270) < 120 else 1.0)
            grow = ss(0.0, 0.5, tl - abs(x - 270) / 900)
            dr.rectangle([x, g - h * grow, x + w - 6, g], fill=255)
            for wy in np.arange(g - h * grow + 16, g - 20, 26):
                for wx in np.arange(x + 8, x + w - 16, 16):
                    if rr.uniform() < 0.55:
                        dr.rectangle([wx, wy, wx + 7, wy + 12], fill=0)
            x += w
    elif spec == 'controller':
        s = 1.0; cx, cy = 270, 650 + 12 * math.sin(tl * 5)
        def P(a, b): return (cx + a * s * 0.75, cy + b * s * 0.75)
        dr.rounded_rectangle([*P(-300, -150), *P(300, 110)], radius=90, fill=255)
        dr.ellipse([*P(-330, -60), *P(-110, 250)], fill=255); dr.ellipse([*P(110, -60), *P(330, 250)], fill=255)
        dr.rectangle([*P(-215, -55), *P(-145, 15)], fill=0); dr.rectangle([*P(-250, -20), *P(-110, -20 + 0)], fill=0)
        dr.rectangle([*P(-250, -55), *P(-110, 15)], fill=0)
        dr.rectangle([*P(-250, -55), *P(-215, -20)], fill=255); dr.rectangle([*P(-145, -55), *P(-110, -20)], fill=255)
        dr.rectangle([*P(-250, -20 + 15), *P(-215, 15)], fill=255); dr.rectangle([*P(-145, -5), *P(-110, 15)], fill=255)
        for (a, b) in ((180, -80), (230, -30), (130, -30), (180, 20)):
            pr = 0.6 + 0.4 * (math.sin(tl * 9 + a) > 0.3)
            dr.ellipse([*P(a - 26 * pr, b - 26 * pr), *P(a + 26 * pr, b + 26 * pr)], fill=0)
        dr.ellipse([*P(-110, 60), *P(-40, 130)], fill=0); dr.ellipse([*P(40, 60), *P(110, 130)], fill=0)
        dr.rectangle([cx - 60, cy + 120, cx + 60, g], fill=255)
    elif spec == 'lifter':
        figure(dr, 270, g - 20, 640, tl * 5.2, 'lift')
    elif spec == 'pair':
        for k, x in enumerate((165, 375)):
            figure(dr, x + 8 * math.sin(tl * 3 + k), g - 20, 560, tl * 4 + k * 3.1, 'stand')
    elif spec == 'calendar':
        cx, cy = 270, 600
        dr.rounded_rectangle([cx - 220, cy - 240, cx + 220, cy + 260], radius=36, fill=255)
        dr.rounded_rectangle([cx - 190, cy - 110, cx + 190, cy + 230], radius=16, fill=0)
        for x in (cx - 110, cx + 110):
            dr.rounded_rectangle([x - 22, cy - 300, x + 22, cy - 190], radius=18, fill=255)
        n = int(min(28, tl * 16))
        for k in range(28):
            r, c = divmod(k, 7)
            x0 = cx - 180 + c * 52; y0 = cy - 95 + r * 80
            dr.rounded_rectangle([x0, y0, x0 + 42, y0 + 66], radius=6, fill=255 if k >= n else 90)
        dr.rectangle([cx - 40, cy + 260, cx + 40, g], fill=255)
    elif spec in ('runners', 'runners_half', 'runners_back'):
        if spec == 'runners':
            crowd(dr, tl, 3)
        elif spec == 'runners_half':
            crowd(dr, tl + 1.0, 3, gone={0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22}, drop=float(ss(0.35, 1.25, tl)))
        else:
            crowd(dr, tl, 3, back=True, scale=0.8 + 0.6 * float(ss(0, dur, tl)))
        dr.polygon([(0, g), (SW, g), (SW, g + 4), (0, g + 4)], fill=255)
    elif spec == 'clock':
        cx, cy, R = 270, 560, 230 + 10 * math.sin(tl * 12)
        dr.ellipse([cx - R, cy - R, cx + R, cy + R], fill=255)
        dr.ellipse([cx - R + 32, cy - R + 32, cx + R - 32, cy + R - 32], fill=0)
        for k in range(12):
            a = k * math.pi / 6
            limb(dr, (cx + math.sin(a) * (R - 70), cy - math.cos(a) * (R - 70)), (cx + math.sin(a) * (R - 45), cy - math.cos(a) * (R - 45)), 14)
        a = math.floor(tl * 4) * math.pi / 15 + 0.6            # ticking second hand
        limb(dr, (cx, cy), (cx + math.sin(a) * (R - 60), cy - math.cos(a) * (R - 60)), 16)
        a2 = tl * 0.9 + 2.0
        limb(dr, (cx, cy), (cx + math.sin(a2) * (R - 110), cy - math.cos(a2) * (R - 110)), 26)
        dr.ellipse([cx - 24, cy - 24, cx + 24, cy + 24], fill=255)
        dr.rectangle([cx - 50, cy + R - 10, cx + 50, g], fill=255)
    elif spec == 'lane':
        vx, vy = 270, 420
        for sg in (-1, 1):
            dr.polygon([(vx + sg * 30, vy), (vx + sg * 50, vy - 30), (vx + sg * 330, -200), (vx + sg * 900, -200), (vx + sg * 900, SH), (vx + sg * 330, SH)], fill=255)
        for k in range(8):
            u = ((k + tl * 2.2) % 8) / 8.0; u2 = u + 0.05
            y0 = vy + (SH - vy) * u * u; y1 = vy + (SH - vy) * u2 * u2
            dr.polygon([(vx - 3 - 30 * u, y0), (vx + 3 + 30 * u, y0), (vx + 3 + 30 * u2, y1), (vx - 3 - 30 * u2, y1)], fill=170)
    elif spec == 'two':
        for k, x in enumerate((95, 445)):
            figure(dr, x, g - 20, 480, tl * 3, 'stand')
        dr.rectangle([150, g - 10, 390, g], fill=150)
    elif spec == 'sitter':
        dr.rounded_rectangle([120, g - 300, 420, g - 180], radius=30, fill=255)
        dr.rounded_rectangle([90, g - 520, 170, g - 180], radius=30, fill=255)
        dr.rectangle([130, g - 190, 410, g], fill=255)
        figure(dr, 210, g - 300 + 300 * 0.0, 520, tl * 2, 'sit')
    elif spec == 'sinker':
        d = float(ss(0.4, dur, tl))
        gy = g - 120
        figure(dr, 270, gy + d * 400, 760, 0.0, 'stand')
        dr.rectangle([0, gy, SW, SH], fill=0)
        # quicksand: a spinning sand vortex around where he stopped, filling the lower frame
        for k in range(6):
            rx = 90 + k * 75; ry = 26 + k * 22; a0 = (tl * (160 - k * 18) + k * 47) % 360
            for j in range(3):
                dr.arc([270 - rx, gy + 40 + k * 20 - ry, 270 + rx, gy + 40 + k * 20 + ry], a0 + j * 120, a0 + j * 120 + 70, fill=255, width=12 - k)
        dr.rectangle([0, gy - 4, SW, gy], fill=255)
    elif spec == 'runner_big':
        figure(dr, 270 + 10 * math.sin(tl * 2), g - 30 - 30 * abs(math.sin(tl * 6.5)), 760, tl * 13, 'run')
    elif spec == 'sun':
        up = float(ss(0.0, 0.9, tl))
        cy = g - 40 - 300 * up
        dr.ellipse([270 - 190, cy - 190, 270 + 190, cy + 190], fill=255)
        for k in range(14):
            a = k * math.pi / 7 + tl * 0.8
            limb(dr, (270 + math.cos(a) * 240, cy + math.sin(a) * 240), (270 + math.cos(a) * (300 + 30 * math.sin(tl * 6 + k)), cy + math.sin(a) * (300 + 30 * math.sin(tl * 6 + k))), 22)
        dr.rectangle([0, g - 40, SW, SH], fill=0)
        dr.rectangle([0, g - 40, SW, g - 20], fill=255)
    elif spec == 'tower':
        n = int(1 + tl * 9)
        for k in range(min(n, 16)):
            r, c = divmod(k, 2)
            x0 = 150 + c * 122 + (r % 2) * 10; y1 = g - r * 92
            drop = 0 if k < n - 1 else (1 - ((tl * 9) % 1)) * 120
            dr.rounded_rectangle([x0, y1 - 84 - drop, x0 + 112, y1 - drop], radius=8, fill=255)
    elif spec == 'grid30':
        n = int(min(30, tl * 22))
        for k in range(30):
            r, c = divmod(k, 6)
            x0 = 40 + c * 78; y0 = 380 + r * 100
            if k < n:
                rise = float(ss(0, 0.15, tl - k / 22)) * 18
                dr.rounded_rectangle([x0, y0 - rise, x0 + 66, y0 + 84 - rise], radius=10, fill=255)
            else:
                dr.rounded_rectangle([x0, y0, x0 + 66, y0 + 84], radius=10, outline=150, width=5)
    elif spec == 'road':
        vx, vy = 270, 380
        dr.polygon([(vx - 8, vy), (vx + 8, vy), (SW + 260, SH), (-260, SH)], fill=150)
        for k in range(8):
            u = ((k + tl * 3) % 8) / 8.0; u2 = u + 0.06
            y0 = vy + (SH - vy) * u * u; y1 = vy + (SH - vy) * u2 * u2
            dr.polygon([(vx - 2 - 22 * u, y0), (vx + 2 + 22 * u, y0), (vx + 2 + 22 * u2, y1), (vx - 2 - 22 * u2, y1)], fill=255)
        far = float(ss(0.0, dur, tl))
        figure(dr, vx, vy + 160 - far * 120, 230 - far * 150, tl * 13, 'run')
    m = np.asarray(im, np.float32) / 255.0
    return m


# ------------------------------------------------------------------ per-line object timing
OBJ = []
for i, b in enumerate(BEATS):
    t0 = max(0.0, b['t'] - 0.42)     # ref 8: the world becomes the noun half a beat BEFORE the word
    t1 = (BEATS[i + 1]['t'] - 0.30) if i + 1 < len(BEATS) else ST['home'] + 0.6
    big = 'rise' in b['take']
    OBJ.append(dict(spec=b['sand'], t0=t0, t1=t1, col=b['color'], big=big, take=b['take'], i=i))


def obj_at(t):
    return [o for o in OBJ if o['t0'] - 0.05 <= t <= o['t1'] + 0.55]


def side_of(f, AN_fx):
    return AN_fx


_targ_cache = {}


def targets(o):
    k = o['i']
    if k not in _targ_cache:
        m = obj_mask(o['spec'], 0.55, o['t1'] - o['t0'])
        ys, xs = np.nonzero(m > 0.5)
        rr = np.random.default_rng(100 + k)
        idx = rr.choice(len(ys), 2600, replace=len(ys) < 2600) if len(ys) else np.zeros(0, int)
        _targ_cache[k] = (xs[idx].astype(np.float32), ys[idx].astype(np.float32), rr.uniform(0, 1, len(idx)).astype(np.float32),
                          rr.uniform(0, SW, len(idx)).astype(np.float32))
    return _targ_cache[k]


def place(m, o, xoff, scale):
    # place the half-res sculpture: scale about the ground point, shift sideways away from Axiom
    Mx = np.array([[scale, 0, (1 - scale) * 270 + xoff], [0, scale, (1 - scale) * 940]], np.float32)
    return cv2.warpAffine(m, Mx, (SW, SH), flags=cv2.INTER_LINEAR), Mx


def sculpt(t, ax, horizon):
    """Sand sculpture layer. ax = Axiom screen x (px, full res). horizon = horizon y (full res).
    Returns (rgb float32 HxWx3 additive-over colour, alpha HxW, grains list of (pts, rgb, w) at full res)."""
    col = np.zeros((SH, SW, 3), np.float32); al = np.zeros((SH, SW), np.float32)
    grains = []
    for o in obj_at(t):
        tl = t - o['t0']; dur = o['t1'] - o['t0']
        form = float(ss(0.0, 0.42, tl)); fall = float(ss(o['t1'] - 0.05, o['t1'] + 0.45, t))
        if form <= 0 or fall >= 1:
            continue
        m = obj_mask(o['spec'], tl, dur)
        side = 0.0 if o['big'] or o['spec'] in ('lane', 'road', 'city', 'grid30') else float(np.clip((540 - ax) / 540, -1, 1)) * 120
        scale = 1.12 + 0.06 * float(ss(0.3, dur, tl))
        if o['big']:
            scale = 1.12 + 0.40 * float(ss(0.3, dur, tl))         # the big ones keep growing toward the lens
        m, Mx = place(m, o, side, scale)
        # rise out of the ground from the bottom up, ragged edge; collapse = drops down and crumbles
        yn = 1 - YY / SH
        thr = yn * 0.75 + NOISE * 0.25
        vis = ss(thr - 0.06, thr + 0.02, form * 1.15)
        if fall > 0:
            shift = int(fall * fall * 260)
            m = np.roll(m, shift, 0); m[:shift] = 0
            vis = vis * ss(fall * 1.1 - 0.1, fall * 1.1 + 0.05, NOISE * 0.6 + (1 - yn) * 0.4)
        a = m * vis
        # relief shading from the mask: soft height field, light from the upper left, rim in the line colour
        hgt = cv2.GaussianBlur(a, (0, 0), 5)
        gy, gx = np.gradient(hgt)
        lit = np.clip(0.55 + 9.0 * (-gx * 0.6 - gy * 0.8), 0.15, 1.6)
        edge = np.clip(a - cv2.GaussianBlur(a, (0, 0), 2.2), 0, 1) * 3
        flow = GRAIN[(YY.astype(int) - int(t * 120)) % (SH * 2), XX.astype(int)]
        lc = np.array(COLS[o['col']], np.float32)
        tint = 0.30 if o['col'] != 'gold' else 0.0
        base = SAND * (1 - tint) + lc * tint
        c = base[None, None] * (lit * (0.78 + 0.35 * flow))[..., None] + lc[None, None] * (edge * 0.9)[..., None]
        col = col * (1 - a[..., None]) + c * a[..., None]
        al = np.maximum(al, a)
        # grains: stream up from the dunes into the shape while it forms, trickle off while it holds, pour down when it falls
        tx, ty, ph, gx0 = targets(o)
        if len(tx):
            tx2 = tx * Mx[0, 0] + Mx[0, 2]; ty2 = ty * Mx[1, 1] + Mx[1, 2]
            if form < 1:
                u = np.clip((tl - ph * 0.25) / 0.30, 0, 1)
                live = (u > 0) & (u < 1)
                e = u * u * (3 - 2 * u)
                px = gx0 * (1 - e) + tx2 * e + 30 * np.sin(ph * 30 + tl * 8) * (1 - e) * e * 4
                py = (SH + 20) * (1 - e) + ty2 * e - 120 * np.sin(np.pi * e)
                grains.append((np.stack([px[live], py[live]], -1) * 2, lc * 0.4 + SAND * 0.8, np.full(live.sum(), 1.0)))
            if fall > 0:
                g2 = 1400.0 * fall * fall * 0.35
                px = tx2 + (ph - 0.5) * 220 * fall; py = ty2 + g2 * (0.5 + ph)
                grains.append((np.stack([px, py], -1) * 2, SAND * 0.9, np.full(len(px), 0.9 * (1 - fall))))
            else:
                k = np.arange(len(tx)) % 9 == int(t * 30) % 9
                u = ((t * 1.3 + ph) % 1.0)
                px = tx2 + (ph - 0.5) * 16; py = ty2 + u * u * 260
                grains.append((np.stack([px, py], -1)[k] * 2, SAND * 0.8, (1 - u[k]) * 0.8))
    rgb = cv2.resize(col, (W, H), interpolation=cv2.INTER_LINEAR)
    alpha = cv2.resize(al, (W, H), interpolation=cv2.INTER_LINEAR)
    return rgb, alpha, grains


# ------------------------------------------------------------------ full-screen moments
WAVES = []; STORMS = []; FLASHES = []
_dir = 0
for i, b in enumerate(BEATS):
    if 'wave' in b['take']:
        WAVES.append((b['split'] if i not in (1,) else b['t'] - 0.05, _dir % 3, b['color'])); _dir += 1
    if 'storm' in b['take']:
        STORMS.append((b['split'], b['color']))
    if 'flash' in b['take']:
        FLASHES.append((b['t'] + 0.02, b['color']))


def wave_cover(t):
    # returns (alpha half-res, rgb half-res) of a sand wall sweeping across the whole frame
    out_a = np.zeros((SH, SW), np.float32); out_c = np.zeros((SH, SW, 3), np.float32)
    for tc, d, cn in WAVES:
        u = (t - tc) / 0.46 + 0.5
        if u <= 0 or u >= 1:
            continue
        lc = np.array(COLS[cn], np.float32)
        if d == 0:
            ax_, L = XX, SW
        elif d == 1:
            ax_, L = SW - XX, SW
        else:
            ax_, L = SH - YY, SH
        front = (u * 2.4 - 0.2) * L
        back = front - 1.25 * L
        jag = 70 * (NOISE - 0.5) * 2 + 30 * np.sin((YY if d < 2 else XX) * 0.03 + t * 20)
        a = ss(-25, 25, front + jag - ax_) * ss(-25, 25, ax_ - back - jag)
        streak = STORM[(YY.astype(int) + int(t * 900)) % (SH * 2), (XX.astype(int) * 2 + int(t * 1400)) % (SW * 2)]
        if d == 2:
            streak = STORM[(XX.astype(int) * 2 + int(t * 900)) % (SH * 2), (YY.astype(int) // 2 * 2 + int(t * 1400)) % (SW * 2)]
        lead = np.exp(-np.abs(front + jag - ax_) / 30.0)
        c = SAND[None, None] * (0.55 + 0.75 * streak)[..., None] + lc[None, None] * (lead * 1.4)[..., None] + 255 * (lead ** 3 * 0.5)[..., None]
        out_c = out_c * (1 - a[..., None]) + c * a[..., None]; out_a = np.maximum(out_a, a)
    return out_a, out_c


def storm_cover(t):
    out_a = np.zeros((SH, SW), np.float32); out_c = np.zeros((SH, SW, 3), np.float32)
    for tc, cn in STORMS:
        x = t - tc
        g = float(np.exp(-(x / 0.16) ** 2) if x < 0 else np.exp(-(x / 0.32) ** 2))
        if g < 0.01:
            continue
        lc = np.array(COLS[cn], np.float32)
        s1 = STORM[(YY.astype(int) + int(t * 1700)) % (SH * 2), (XX.astype(int) + int(t * 2600)) % (SW * 2)]
        s2 = STORM[(YY.astype(int) * 2 + int(t * 900)) % (SH * 2), (XX.astype(int) * 2 + int(t * 1300) + 333) % (SW * 2)]
        dens = np.clip((0.55 * s1 + 0.45 * s2) * 1.5 - 0.15 + g * 0.6, 0, 1)
        a = np.clip(dens * g * 1.15, 0, 0.97)
        c = SAND[None, None] * (0.45 + 0.9 * s1)[..., None] + lc[None, None] * (0.35 * s2)[..., None]
        out_c = out_c * (1 - a[..., None]) + c * a[..., None]; out_a = np.maximum(out_a, a)
    return out_a, out_c


def flash_amt(t):
    a = 0.0; cn = 'gold'
    for tc, c in FLASHES:
        x = t - tc
        v = float(np.exp(-(x / 0.05) ** 2) if x < 0 else np.exp(-x / 0.16))
        if v > a:
            a, cn = v, c
    return a, cn


def fullscreen(t):
    aw, cw = wave_cover(t); as_, cs = storm_cover(t)
    a = np.maximum(aw, as_); c = np.where((aw >= as_)[..., None], cw, cs)
    return cv2.resize(a, (W, H)), cv2.resize(c, (W, H))
