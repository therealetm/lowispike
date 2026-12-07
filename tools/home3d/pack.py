"""LOWiSPIKE · pack Misty's rendered home for the app (7 Dec 2026).

Reads what home3d.py rendered (front.png/.exr: the sharp band in front of you; round.png/.exr: the whole way round) and writes
home-stream/:
  home-front.webp      the band in front, lon -80..80, lat -62..56 degrees, RGBA: alpha 0 where the galaxy shows (straight alpha,
                       the colour under it filled from its neighbours so it never bleeds a dark rim when the screen filters it)
  home-round.webp      the whole sphere, softer (behind you, above and below)
  home-front-aux.webp  half size, lossless: R his water, G the glowing veins, B how far (log, 255 = the galaxy)
  home-round-aux.webp  the same for the whole sphere
  home-still.webp      Home's own view as one still picture, a calm starry sky in the openings (no 3D world: reduced motion,
                       no WebGL, Save-Data)
and prints SKY: where the sphere is open to the galaxy, 5 degree cells, for home-stream.js (which part of the galaxy to draw).

Run: python tools/home3d/pack.py RENDER_DIR OUT_DIR   (needs numpy, Pillow, scipy, OpenEXR)
"""
import base64
import math
import os
import sys

import numpy as np
import OpenEXR
from PIL import Image
from scipy import ndimage

SRC = sys.argv[1] if len(sys.argv) > 1 else '.'
OUT = sys.argv[2] if len(sys.argv) > 2 else 'home-stream'
os.makedirs(OUT, exist_ok=True)
EYE = np.array([0.0, 0.0, 1.6], np.float32)
D0, D1 = 0.5, 150.0                    # the near and far ends of the depth code
HAZE = np.array([0.10, 0.13, 0.25], np.float32)


def exr(path):
    f = OpenEXR.File(path)
    ch = {}
    for p in f.parts:
        for k, v in p.channels.items():
            ch[k.replace('ViewLayer.', '')] = v.pixels.astype(np.float32)
    return ch


def png(path):
    im = Image.open(path)
    a = np.asarray(im).astype(np.float32)
    a /= 65535.0 if a.max() > 255.5 else 255.0
    return a


def lum(c):
    return c[..., 0] * 0.2126 + c[..., 1] * 0.7152 + c[..., 2] * 0.0722


def blur(img, s):
    if img.ndim == 3:
        return np.stack([ndimage.gaussian_filter(img[..., k], s, mode=('nearest', 'wrap')) for k in range(img.shape[2])], -1)
    return ndimage.gaussian_filter(img, s, mode=('nearest', 'wrap'))


def fill(rgb, a):
    """push-pull: the colour under the open sky from its nearest neighbours, so a filtered edge never darkens"""
    pre = rgb * a[..., None]
    levels = [(pre, a)]
    while min(levels[-1][1].shape) > 2:
        p, q = levels[-1]
        h, w = q.shape[0] // 2 * 2, q.shape[1] // 2 * 2
        p = p[:h, :w].reshape(h // 2, 2, w // 2, 2, 3).sum((1, 3))
        q = q[:h, :w].reshape(h // 2, 2, w // 2, 2).sum((1, 3))
        levels.append((p, q))
    p, q = levels[-1]
    col = p / np.maximum(q, 1e-6)[..., None]
    for p, q in reversed(levels[:-1]):
        up = np.repeat(np.repeat(col, 2, 0), 2, 1)
        up = np.pad(up, ((0, q.shape[0] - up.shape[0]), (0, q.shape[1] - up.shape[1]), (0, 0)), mode='edge')
        qq = np.clip(q, 0, None)
        own = p / np.maximum(qq, 1e-6)[..., None]
        w = np.clip(qq, 0, 1)[..., None]
        col = own * w + up * (1 - w)
    return col


def depth_of(ch, alpha):
    P = np.stack([ch['Position.X'], ch['Position.Y'], ch['Position.Z']], -1)
    d = np.linalg.norm(P - EYE, axis=-1)
    d[alpha < 0.5] = np.inf
    return d


def code(d):
    """log distance: 0 at D0, 254 at D1; 255 = the galaxy"""
    c = np.clip((np.log(np.maximum(d, 1e-3)) - math.log(D0)) / (math.log(D1) - math.log(D0)), 0, 1) * 254
    c[~np.isfinite(d)] = 255
    return c


def half(x, how='mean'):
    h, w = x.shape[0] // 2 * 2, x.shape[1] // 2 * 2
    x = x[:h, :w].reshape(h // 2, 2, w // 2, 2, *x.shape[2:])
    return x.min((1, 3)) if how == 'min' else x.mean((1, 3))


OV = 16                                # rows each strip of home3d.py reaches into its neighbours (for the denoiser)
STRIPS = {'front': (2832, 8), 'round': (1536, 4)}


def where(cur, prev, top, H):
    """the row a strip really starts at: Blender rounds its border, so a strip can be a row taller than asked. Its first-hit
    positions match the strip above it exactly where the two overlap"""
    h = cur['Position.Z'].shape[0]
    if prev is None:
        return 0
    ptop, pch = prev
    ph = pch['Position.Z'].shape[0]
    best = None
    for t in (top - 1, top, top + 1):
        if t < 0 or t + h > H:
            continue
        r0, r1 = max(t, ptop) + 2, min(t + h, ptop + ph) - 2
        if r1 <= r0:
            continue
        e = sum(float(np.abs(cur[k][r0 - t:r1 - t] - pch[k][r0 - ptop:r1 - ptop]).mean()) for k in ('Position.X', 'Position.Y', 'Position.Z'))
        if best is None or e < best[0]:
            best = (e, t)
    assert best is not None and best[0] < 1e-3, ('strips do not line up', best)
    return best[1]


def load(name):
    """one picture: whole (name.png/.exr) or from the strips home3d.py renders (name_s<i>), each cut back to its own rows"""
    if os.path.exists(os.path.join(SRC, name + '.png')):
        return png(os.path.join(SRC, name + '.png')), exr(os.path.join(SRC, name + '.exr'))
    H, n = STRIPS[name]
    parts, chs, prev = [], {}, None
    for i in range(n):
        im = png(os.path.join(SRC, '%s_s%d.png' % (name, i)))
        ch = exr(os.path.join(SRC, '%s_s%d.exr' % (name, i)))
        assert abs(im.shape[0] - (min(H, (i + 1) * H // n + OV) - max(0, i * H // n - OV))) <= 1, (name, i, im.shape)
        top = where(ch, prev, max(0, i * H // n - OV), H)
        a, b = i * H // n - top, (i + 1) * H // n - top
        print('strip', name, i, 'rows', top, top + im.shape[0])
        parts.append(im[a:b])
        for k, v in ch.items():
            chs.setdefault(k, []).append(v[a:b])
        prev = (top, ch)
    out = np.concatenate(parts, 0)
    assert out.shape[0] == H, (name, out.shape)
    return out, {k: np.concatenate(v, 0) for k, v in chs.items()}


def look(name):
    """the picture as the screen shows it (AgX, from the PNG), a little haze far off, and the glow of the lights round them"""
    rgba, ch = load(name)
    rgb, a = rgba[..., :3].copy(), rgba[..., 3].copy()
    d = depth_of(ch, a)
    dd = np.where(np.isfinite(d), d, 0.0)
    f = (1 - np.exp(-np.maximum(0, dd - 6) / 55)) * 0.45
    rgb = rgb * (1 - f[..., None]) + HAZE * f[..., None]
    # glow: only from what is lit bright, only inside the home (the galaxy behind is live and draws its own)
    sc = rgb.shape[1] / 3840
    br = rgb * np.clip((lum(rgb) - 0.55) / 0.45, 0, 1)[..., None] * a[..., None]
    g = blur(br, 5 * sc) * 0.22 + blur(br, 22 * sc) * 0.14
    rgb = np.clip(rgb + g * np.clip(a, 0, 1)[..., None], 0, 1)
    return rgb, a, ch, d


def aux(ch, a, d):
    w = np.clip(ch.get('water.X', np.zeros_like(a)), 0, 1)
    v = np.clip(ch.get('vein.X', np.zeros_like(a)), 0, 1)
    c = code(d)
    out = np.stack([half(w), half(v), half(c, 'min')], -1)
    return Image.fromarray(np.clip(np.round(out * [255, 255, 1]), 0, 255).astype(np.uint8), 'RGB')


def save_rgba(path, rgb, a, q):
    col = np.where((a > 0.004)[..., None], rgb, fill(rgb, a))
    im = Image.fromarray(np.clip(np.round(np.concatenate([col, a[..., None]], -1) * 255), 0, 255).astype(np.uint8), 'RGBA')
    im.save(path, 'WEBP', quality=q, alpha_quality=100, method=6, exact=True)
    print(path, os.path.getsize(path))
    return im


def sky_bits(a, lon0=-180, lat0=-90, cell=5):
    """1 where some of a 5 degree cell is open to the galaxy, rows from the top (lat 90) down"""
    H, W = a.shape
    nx, ny = 360 // cell, 180 // cell
    bits = np.zeros((ny, nx), np.uint8)
    for j in range(ny):
        for i in range(nx):
            y0, y1 = int(j * H / ny), int((j + 1) * H / ny)
            x0, x1 = int(i * W / nx), int((i + 1) * W / nx)
            bits[j, i] = 1 if (a[y0:y1, x0:x1] < 0.6).any() else 0
    flat = np.packbits(bits.reshape(-1))
    return base64.b64encode(flat.tobytes()).decode('ascii'), bits


def still(front_rgb, front_a, W=2400, H=1340, pitch=-6.0, hfov=82.0):
    """Home's own landscape view as one picture, its openings filled with a calm starry dark (the fallback with no 3D world)"""
    f = (W / 2) / math.tan(math.radians(hfov / 2))
    ys, xs = np.mgrid[0:H, 0:W].astype(np.float32)
    x = (xs + 0.5 - W / 2) / f
    y = (H / 2 - ys - 0.5) / f
    cp, sp = math.cos(math.radians(pitch)), math.sin(math.radians(pitch))
    # camera: forward +Y, right +X, up +Z, pitched down
    dx, dy, dz = x, cp - sp * y, sp + cp * y
    n = np.sqrt(dx * dx + dy * dy + dz * dz)
    lon = np.degrees(np.arctan2(dx, dy))
    lat = np.degrees(np.arcsin(dz / n))
    Hf, Wf = front_a.shape
    u = (lon + 80) / 160 * Wf - 0.5
    v = (56 - lat) / 118 * Hf - 0.5
    rgb = np.stack([ndimage.map_coordinates(front_rgb[..., k], [v, u], order=1, mode='nearest') for k in range(3)], -1)
    a = ndimage.map_coordinates(front_a, [v, u], order=1, mode='nearest')
    rng = np.random.default_rng(3)
    sky = np.zeros((H, W, 3), np.float32) + np.array([0.02, 0.06, 0.165])
    gy = np.clip(1 - ys / H, 0, 1)
    sky += np.array([0.05, 0.04, 0.12]) * np.exp(-((xs - W * 0.5) ** 2 / (W * 0.18) ** 2 + (ys - H * 0.28) ** 2 / (H * 0.22) ** 2))[..., None]
    sky *= (0.8 + 0.2 * gy)[..., None]
    st = np.zeros((H, W), np.float32)
    k = int(W * H / 900)
    sx_, sy_ = rng.integers(0, W, k), rng.integers(0, H, k)
    st[sy_, sx_] = rng.random(k) ** 3
    st = blur(st, 0.7) * 6
    sky += st[..., None] * np.array([0.8, 0.9, 1.0])
    out = rgb * a[..., None] + np.clip(sky, 0, 1) * (1 - a[..., None])
    return Image.fromarray(np.clip(np.round(out * 255), 0, 255).astype(np.uint8), 'RGB')


if __name__ == '__main__':
    have = lambda n: (os.path.exists(os.path.join(SRC, n + '.png')) and os.path.exists(os.path.join(SRC, n + '.exr'))) or \
        all(os.path.exists(os.path.join(SRC, '%s_s%d.%s' % (n, i, x))) for i in range(STRIPS[n][1]) for x in ('png', 'exr'))
    if have('front'):
        rgb, a, ch, d = look('front')
        save_rgba(os.path.join(OUT, 'home-front.webp'), rgb, a, 86)
        aux(ch, a, d).save(os.path.join(OUT, 'home-front-aux.webp'), 'WEBP', lossless=True, quality=100, method=6, exact=True)
        print('home-front-aux.webp', os.path.getsize(os.path.join(OUT, 'home-front-aux.webp')))
        still(rgb, a).save(os.path.join(OUT, 'home-still.webp'), 'WEBP', quality=84, method=6)
        print('home-still.webp', os.path.getsize(os.path.join(OUT, 'home-still.webp')))
    if have('round'):
        rgb, a, ch, d = look('round')
        save_rgba(os.path.join(OUT, 'home-round.webp'), rgb, a, 84)
        ax = aux(ch, a, d)
        ax = ax.resize((1024, 512), Image.BOX) if ax.width > 1024 else ax
        ax.save(os.path.join(OUT, 'home-round-aux.webp'), 'WEBP', lossless=True, quality=100, method=6, exact=True)
        print('home-round-aux.webp', os.path.getsize(os.path.join(OUT, 'home-round-aux.webp')))
        b64, bits = sky_bits(a)
        print('SKY', b64)
        print('\n'.join(''.join('#' if x else '.' for x in row) for row in bits))
