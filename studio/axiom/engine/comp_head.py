# World test compositor: navy sky + gold dunes + volumetric beam + bokeh dust + mascot (teal rim) + beads-as-hands
# v2: no sphere, rings, slab, threads or star. Everything that appears is one gold nanite swarm (nanites.py).
import numpy as np, cv2, json, math, os, sys
from PIL import Image, ImageDraw, ImageFont

import os as _os
D = _os.environ.get('AXIOM_WORK', '.')
ENG = _os.path.dirname(_os.path.abspath(__file__))
FONTS = _os.environ.get('AXIOM_FONTS', _os.path.join(ENG, '..', 'fonts'))

W, H = 1080, 1920
TL = json.load(open(f'{D}/timeline.json'))
AN = np.load(f'{D}/anim.npz')
MM = np.load(f'{D}/meta.npy')
RW = AN['R']                       # the local render frame travels with the mascot: shift every position into world space
for _a in (1, 14, 17, 20, 23, 38, 41):
    MM[:, _a:_a + 3] += RW
FPS = TL['FPS']; N = TL['N']
AMP = AN['amp']
BEAMG = AN['beamG']
GOLD = np.array((255, 178, 70), np.float32)
PALE = np.array((255, 226, 170), np.float32)
PURP = np.array((170, 120, 255), np.float32)
TEAL = np.array((60, 215, 220), np.float32)
NAVY = np.array((5, 8, 17), np.float32)
# pack world palette (written by run.py as worldstate.json in the work dir)
WSAND = np.array((200, 132, 58), np.float32); WHAZE = np.array((30, 21, 17), np.float32)
WLIGHT = np.array((255, 226, 170), np.float32)
try:
    _WS = json.load(open(f'{D}/worldstate.json'))
    NAVY = np.array(_WS['sky'], np.float32); WSAND = np.array(_WS['ground'], np.float32)
    WHAZE = np.array(_WS['haze'], np.float32); WLIGHT = np.array(_WS['light'], np.float32)
    GOLD = np.array(_WS['dust'], np.float32); PALE = WLIGHT.copy(); TEAL = WLIGHT.copy()
except Exception:
    pass
rng = np.random.default_rng(7)



def font(sz, wt=700, anton=False):
    if anton:
        return ImageFont.truetype(_os.path.join(FONTS, 'Anton-Regular.ttf'), sz)
    f = ImageFont.truetype(_os.path.join(FONTS, 'Montserrat.ttf'), sz); f.set_variation_by_axes([wt]); return f


def ss(a, b, x):
    x = np.clip((x - a) / (b - a), 0.0, 1.0)
    return x * x * (3 - 2 * x)


def cam(f):
    m = MM[f]; return m[1:4], m[4:7], m[7:10], m[10:13], m[13]


def proj(f, p):
    ro, fw, rt, up, th = cam(f)
    d = np.asarray(p, np.float64) - ro
    z = d @ fw; u = (d @ rt) / z; v = (d @ up) / z
    x = (u / (th * W / H) + 1) * W / 2; y = (1 - v / th) * H / 2
    return np.stack([x, y], -1), z, H / 2 / th / z


def spring(x, f=1.6, z=0.45, sub=6):
    w = 2 * np.pi * f; out = np.zeros_like(x); s = x[0].copy(); v = np.zeros_like(s); dt = 1 / FPS / sub
    for i in range(len(x)):
        for _ in range(sub):
            a = w * w * (x[i] - s) - 2 * z * w * v; v = v + a * dt; s = s + v * dt
        out[i] = s
    return out


def splat(buf, pts, cols, w):
    if len(pts) == 0:
        return
    x = pts[:, 0]; y = pts[:, 1]
    ok = (x >= 1) & (x < buf.shape[1] - 2) & (y >= 1) & (y < buf.shape[0] - 2) & (w > 0.002)
    x, y, cols, w = x[ok], y[ok], cols[ok], w[ok]
    xi = x.astype(int); yi = y.astype(int); fx = x - xi; fy = y - yi
    for dx, dy, ww in ((0, 0, (1 - fx) * (1 - fy)), (1, 0, fx * (1 - fy)), (0, 1, (1 - fx) * fy), (1, 1, fx * fy)):
        np.add.at(buf, (yi + dy, xi + dx), cols * (w * ww)[:, None])


def disc(img, x, y, r, col, a=1.0, glow=2.6):
    if r <= 0.5 or a <= 0.003:
        return
    R = int(r * glow + 3)
    x0, x1 = int(max(0, x - R)), int(min(img.shape[1], x + R + 1)); y0, y1 = int(max(0, y - R)), int(min(img.shape[0], y + R + 1))
    if x1 <= x0 or y1 <= y0:
        return
    yy, xx = np.mgrid[y0:y1, x0:x1]
    d = np.sqrt((xx - x) ** 2 + (yy - y) ** 2)
    core = np.clip(1 - (d - r * 0.7) / (r * 0.4), 0, 1)
    hal = np.exp(-(d / (r * glow * 0.55)) ** 2) * 0.55
    hot = np.clip(1 - d / (r * 0.45), 0, 1) * 0.7
    v = np.asarray(col, np.float32)
    img[y0:y1, x0:x1] += (core[..., None] * v + hal[..., None] * v + hot[..., None] * 255) * a

# ------------------------------------------------------------------ world: sky + dunes (half res)
HW, HH = W // 2, H // 2
FLOOR = -2.45


def dune_h(x, z):
    s1 = 0.42 * x + 0.30 * z + 0.9 * np.sin(0.17 * z + 0.12 * x)
    big = 0.34 * (np.sin(s1) + 0.28 * np.sin(2 * s1 + 0.6))
    s2 = 0.85 * x - 0.32 * z + 1.3 + 0.5 * np.sin(0.4 * z)
    mid = 0.15 * (np.sin(s2) + 0.25 * np.sin(2 * s2))
    rip = 0.018 * np.sin(8.5 * (0.75 * x + 0.66 * z) + 1.6 * np.sin(0.8 * x + 0.3 * z))
    return big + mid + rip


# galaxy sky (20 Nov fix): gold sand planet with no atmosphere -> dense stars + a Milky Way band anchored in the world
GAL_N = np.array((0.55, 0.62, 0.56)); GAL_N /= np.linalg.norm(GAL_N)
_sd = rng.normal(size=(5200, 3)); _sd /= np.linalg.norm(_sd, axis=1, keepdims=True)
_band = np.exp(-((_sd @ GAL_N) / 0.22) ** 2)
_keep = rng.uniform(size=len(_sd)) < (0.28 + 0.72 * _band)
STAR_DIR = _sd[_keep & (_sd[:, 1] > 0.02)]
STAR_B = rng.uniform(0.15, 1.0, len(STAR_DIR)) ** 2.2
STAR_PH = rng.uniform(0, 6.28, len(STAR_DIR))


def world_layer(f, t):
    ro, fw, rt, up, th = cam(f)
    px = ((np.arange(HW) + 0.5) / HW * 2 - 1) * th * W / H
    py = (1 - (np.arange(HH) + 0.5) / HH * 2) * th
    U, V = np.meshgrid(px, py)
    d = fw[None, None] + U[..., None] * rt + V[..., None] * up
    dn = d / np.linalg.norm(d, axis=-1, keepdims=True)
    dy = d[..., 1]
    e = dn[..., 1]
    az = np.arctan2(dn[..., 0], -dn[..., 2])
    # sky
    col = np.zeros((HH, HW, 3), np.float32)
    col += NAVY * (0.72 + 0.38 * np.exp(-np.clip(e, 0, 1) / 0.25))[..., None]
    col += (WSAND * 0.23) * np.exp(-np.abs(e) / 0.035)[..., None] * 0.8
    col += np.array((10, 30, 34), np.float32) * np.exp(-((e - 0.18) / 0.12) ** 2)[..., None] * 0.10
    # Milky Way band + nebula glow (world anchored: it depends only on the view direction)
    gd = dn @ GAL_N
    ax1 = np.cross(GAL_N, (0, 1, 0)); ax1 /= np.linalg.norm(ax1); ax2 = np.cross(GAL_N, ax1)
    ga = np.arctan2(dn @ ax2, dn @ ax1)
    clump = 0.55 + 0.25 * np.sin(3 * ga + 1.3) + 0.15 * np.sin(7 * ga + 4 * gd * 10) + 0.10 * np.sin(17 * ga + 2.0)
    lane = 1 - 0.75 * np.exp(-((gd - 0.02 - 0.03 * np.sin(5 * ga)) / 0.035) ** 2) * (0.6 + 0.4 * np.sin(4 * ga))
    band = np.exp(-(gd / 0.16) ** 2) * clump * lane
    core = np.exp(-(gd / 0.09) ** 2) * np.exp(-((np.angle(np.exp(1j * (ga - 0.9)))) / 0.7) ** 2)
    skyw = np.clip(e / 0.03, 0, 1)[..., None]
    col += 1.7 * skyw * (band[..., None] * np.array((34, 30, 46), np.float32) + core[..., None] * np.array((60, 42, 30), np.float32)
                   + (np.exp(-((gd - 0.12) / 0.10) ** 2) * (0.5 + 0.5 * np.sin(2 * ga)))[..., None] * np.array((22, 8, 30), np.float32)
                   + (np.exp(-((gd + 0.14) / 0.09) ** 2) * (0.5 + 0.5 * np.cos(3 * ga)))[..., None] * np.array((4, 16, 30), np.float32))
    # distant dune silhouettes (two ridges)
    for k, (base, amp_, sh, dark, rimc) in enumerate(((0.030, 1.0, 0.0, 16, 0.55), (0.012, 0.7, 1.7, 24, 0.85))):
        ridge = base + amp_ * (0.012 * np.sin(2.2 * az + 0.7 + sh) + 0.007 * np.sin(5.3 * az + 2.0 + sh) + 0.003 * np.sin(12.0 * az + sh))
        inside = (e < ridge) & (e > -0.02)
        fill = dark * (0.35 + 0.65 * WSAND / max(1.0, float(WSAND.max()))) * (1 + 1.5 * k)      # 1.0.1: in the colour of the world's own ground
        col = np.where(inside[..., None], fill * (0.6 + 0.6 * np.exp(-(ridge - e) / 0.01))[..., None], col)
        rim = np.exp(-((e - ridge + 0.0012) / 0.0012) ** 2) * (e > -0.02)
        col += (WSAND * 0.75) * (rim * rimc * 0.45)[..., None]
    # ground (two refinement steps for dune parallax)
    g = dy < -0.002
    dyc = np.where(g, dy, -0.002)
    tt = (FLOOR - ro[1]) / dyc
    for _ in range(2):
        X = ro[0] + tt * d[..., 0]; Z = ro[2] + tt * d[..., 2]
        tt = (FLOOR + dune_h(X, Z) - ro[1]) / dyc
    X = ro[0] + tt * d[..., 0]; Z = ro[2] + tt * d[..., 2]
    eps = 0.02
    h0 = dune_h(X, Z)
    hx = (dune_h(X + eps, Z) - h0) / eps; hz = (dune_h(X, Z + eps) - h0) / eps
    n = np.stack([-hx, np.ones_like(hx), -hz], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
    L = np.array((-0.78, 0.48, -0.40)); L /= np.linalg.norm(L)        # low warm back light
    diff = np.clip((n * L).sum(-1), 0, 1)
    top = np.clip(n[..., 1], 0, 1)
    dist = tt * np.linalg.norm(d, axis=-1)
    rr2 = (X - MM[f][17]) ** 2 + (Z - MM[f][19] + 0.3) ** 2
    pool = np.exp(-rr2 / 7.0) * BEAMG[f]                                         # beam pool on the sand
    rm = MM[f][41:44]
    ring2 = (X - rm[0]) ** 2 + (Z - rm[2]) ** 2
    hover = np.exp(-ring2 / 0.55) * 0.85 + np.exp(-ring2 / 2.5) * 0.25
    sand = WSAND
    gc = sand * (0.05 + 1.05 * diff ** 1.5 + 0.10 * top * pool + 0.06 * top)[..., None]
    gc += WLIGHT * (0.16 * pool * top ** 2)[..., None]
    gc += np.asarray(AN['rgb'][f], np.float32) * (0.42 * hover * top)[..., None]
    gc += TEAL * (0.035 * np.clip(-n[..., 0], 0, 1))[..., None]
    # glints
    cx = np.floor(X * 26); cz = np.floor(Z * 26)
    hsh = np.modf(np.sin(cx * 12.9898 + cz * 78.233) * 43758.5453)[0]
    gl = (np.abs(hsh) > 0.9980) * (0.5 + 0.5 * np.sin(t * 3.0 + hsh * 40)) * (0.3 + diff + pool)
    gc += PALE * (gl * 0.55 * np.exp(-dist / 18))[..., None]
    fog = 1 - np.exp(-np.clip(dist, 0, 400) / 70.0)
    haze = WHAZE
    gc = gc * (1 - fog[..., None]) + haze * fog[..., None]
    col = np.where(g[..., None], gc, col)
    col = cv2.resize(col, (W, H), interpolation=cv2.INTER_LINEAR)
    # stars
    z = STAR_DIR @ fw
    okk = z > 0.2
    u = (STAR_DIR @ rt) / z; v = (STAR_DIR @ up) / z
    sx = (u / (th * W / H) + 1) * W / 2; sy = (1 - v / th) * H / 2
    tw = 0.65 + 0.35 * np.sin(t * 2.3 + STAR_PH)
    pts = np.stack([sx, sy], -1)[okk]
    cols = np.tile(np.array((210, 200, 180), np.float32), (okk.sum(), 1))
    splat(col, pts, cols, (STAR_B * tw * 0.75)[okk])
    return col

# ------------------------------------------------------------------ volumetric beam (screen space, half res)


def beam_layer(f, t):
    c = MM[f][17:20]
    a, _, _ = proj(f, np.array((c[0] + 0.9, 13.0, c[2] - 3.0)))
    b, _, _ = proj(f, np.array((c[0], FLOOR, c[2] - 0.2)))
    a = a / 2; b = b / 2
    yy, xx = np.mgrid[0:HH, 0:HW].astype(np.float32)
    s = np.clip((yy - a[1]) / (b[1] - a[1]), 0, 1.3)
    cx = a[0] + (b[0] - a[0]) * s
    hw = 35 + 230 * s
    dx = (xx - cx) / hw
    streak = 0.78 + 0.22 * np.sin(dx * 7.0 + 0.35 * np.sin(t * 0.6)) * np.sin(dx * 3.1 - t * 0.25)
    inten = np.exp(-dx * dx * 2.4) * (0.45 + 0.55 * np.exp(-s * 1.2)) * streak
    inten *= (1 - 0.6 * ss(1.0, 1.25, s))
    inten = cv2.GaussianBlur(inten.astype(np.float32), (0, 0), 9)
    return cv2.resize(inten, (W, H), interpolation=cv2.INTER_LINEAR) * BEAMG[f]

# ------------------------------------------------------------------ bokeh dust
ND = 230
DP = np.stack([rng.uniform(-9, 9, ND), rng.uniform(-2.3, 7.5, ND), rng.uniform(-11, 11, ND)], -1)
DPH = rng.uniform(0, 6.28, (ND, 3))
DB = rng.uniform(0.35, 1.0, ND)
DC = np.where(rng.uniform(size=ND)[:, None] < 0.25, PALE[None], GOLD[None]) * rng.uniform(0.8, 1.1, (ND, 1))
SPR = {}


def bokeh_sprite(r):
    r = int(max(1, min(r, 70)))
    if r not in SPR:
        R = r + 3
        yy, xx = np.mgrid[-R:R + 1, -R:R + 1].astype(np.float32)
        d = np.sqrt(xx * xx + yy * yy)
        body = np.clip(r - d + 0.5, 0, 1) if r > 2 else np.exp(-(d / max(r, 1.0)) ** 2)
        rimm = np.exp(-((d - r * 0.88) / max(1.0, r * 0.09)) ** 2) * 0.35 if r > 4 else 0
        SPR[r] = (body * (0.75 + 0.25 * d / max(r, 1)) + rimm).astype(np.float32)
    return SPR[r]


def dust_layers(f, t, beam):
    ro, fw, rt, up, th = cam(f)
    zf = float((MM[f][17:20] - ro) @ fw)
    # world-space dust in a box that wraps around the camera's view, so travel shows as parallax
    p = DP.copy()
    p[:, 0] += 0.12 * np.sin(0.23 * t + DPH[:, 0])
    p[:, 1] = (p[:, 1] + 0.10 * t + 0.08 * np.sin(0.31 * t + DPH[:, 1]) + 2.3) % 9.8 - 2.3
    p[:, 2] += 0.12 * np.cos(0.19 * t + DPH[:, 2])
    ctr = ro + fw * 9.0
    p[:, 0] = (p[:, 0] - ctr[0] + 9) % 18 - 9 + ctr[0]
    p[:, 2] = (p[:, 2] - ctr[2] + 11) % 22 - 11 + ctr[2]
    p[:, 1] = p[:, 1] + max(0.0, ro[1] - 4.0) * 0.6
    edge = np.minimum(ss(9, 7.5, np.abs(p[:, 0] - ctr[0])), ss(11, 9.0, np.abs(p[:, 2] - ctr[2])))
    s, z, ppu = proj(f, p)
    back = np.zeros((H, W, 3), np.float32); front = np.zeros_like(back)
    for i in np.argsort(-z):
        if z[i] < 1.2:
            continue
        x, y = s[i]
        r = 1.0 + 260 * abs(1 / z[i] - 1 / zf)
        if not (-80 < x < W + 80 and -80 < y < H + 80):
            continue
        bx, by = int(np.clip(x, 0, W - 1)), int(np.clip(y, 0, H - 1))
        lit = 1 + 2.2 * beam[by, bx]
        a = DB[i] * min(1.0, 2.6 / r) ** 0.85 * lit * (0.55 + 0.45 * math.sin(t * 1.3 + DPH[i, 0]) ** 2)
        a = min(a, 1.4) * (0.55 if r > 20 else 1.0) * edge[i]
        spr = bokeh_sprite(r); R = spr.shape[0] // 2
        tgt = front if z[i] < zf - 0.9 else back
        x0, y0 = int(x) - R, int(y) - R
        xa, ya = max(0, x0), max(0, y0); xb, yb = min(W, x0 + spr.shape[1]), min(H, y0 + spr.shape[0])
        if xb <= xa or yb <= ya:
            continue
        tgt[ya:yb, xa:xb] += spr[ya - y0:yb - y0, xa - x0:xb - x0, None] * DC[i] * a * 0.42
    return back, front

# ------------------------------------------------------------------ beads
NB = 5; BR = 0.70; BRAD = 0.042
CORE = MM[:, 17:20]
LAG = spring(CORE, 1.5, 0.42)
PH = np.cumsum(AN['spin']) / FPS
TILT = spring(AN['broll'] + 0.6 * AN['hroll'], 1.2, 0.45)


def rx(a):
    c, s = math.cos(a), math.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])


def ry(a):
    c, s = math.cos(a), math.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])


def rz(a):
    c, s = math.cos(a), math.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])


def bead_world(f, k):
    a = PH[f] + k * 2 * math.pi / NB
    wob = float(np.clip(-AN['vy'][f] * 0.03, -0.03, 0.03))
    p = np.array([math.cos(a) * BR, wob * math.sin(a * 2 + k), math.sin(a) * BR])
    return LAG[f] + rz(TILT[f]) @ (rx(0.21) @ p)

def rim_light(a):
    ab = cv2.GaussianBlur(a, (0, 0), 3)
    gx = cv2.Sobel(ab, cv2.CV_32F, 1, 0, ksize=3); gy = cv2.Sobel(ab, cv2.CV_32F, 0, 1, ksize=3)
    edge = np.clip(a - cv2.erode(a, np.ones((7, 7), np.uint8)), 0, 1)
    mag = np.sqrt(gx * gx + gy * gy) + 1e-6
    nx, ny = -gx / mag, -gy / mag
    side = np.clip(nx * 0.92 + ny * -0.38, 0, 1) + 0.35 * np.clip(-nx * 0.9 - ny * 0.3, 0, 1)
    return cv2.GaussianBlur(edge * side, (0, 0), 1.2)
