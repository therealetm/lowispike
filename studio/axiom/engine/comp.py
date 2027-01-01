# GTA v3 compositor (gta_lane4): REAL 3D sand bending - the dunes themselves (sand4.c) rise into each line's object.
# World test v3 compositor: travelling mascot + game camera + screen-space morphing gold nanite swarm + synced state colour
import sys, os
import os as _os
D = _os.environ.get('AXIOM_WORK', '.')
ENG = _os.path.dirname(_os.path.abspath(__file__))
sys.path.insert(0, ENG)
exec(open(f'{ENG}/comp_head.py').read())
import nanites as NN
import sandplan as SS

MT = TL['M']
VIB = AN['vib']; DRIVE = AN['drive']; RGB = AN['rgb'].astype(np.float32); PALEC = AN['pale'].astype(np.float32)
STY = json.load(open(f'{D}/story.json'))
import subprocess, tempfile
OBJ4 = json.load(open(f'{D}/objs.json')); NOBJ = OBJ4['NOBJ']
HANDS = np.load(f'{D}/hands.npy'); HANDG = np.load(f'{D}/handg.npy')
SW, SH_, SPP = int(os.environ.get('SW', 1080)), int(os.environ.get('SH', 1920)), int(os.environ.get('SPP', 1))


def sand_render(f):
    tmp = tempfile.mkdtemp(prefix='s4_', dir=os.environ.get('TMPDIR', '/tmp'))
    fs = [f'{tmp}/{n}.f32' for n in 'cdmw']
    subprocess.run([f'{ENG}/sand', str(f), f'{D}/sandp.f32', f'{D}/objs.f32', str(NOBJ), *fs, str(SW), str(SH_), str(SPP)], check=True)
    c = np.fromfile(fs[0], np.float32).reshape(SH_, SW, 3); m = np.fromfile(fs[2], np.float32).reshape(SH_, SW)
    w = np.fromfile(fs[3], np.float32).reshape(SH_, SW)
    for x in fs: os.remove(x)
    os.rmdir(tmp)
    oid = np.floor(w / 10 + 1e-4); wv = w - 10 * oid
    if SW != W:
        c = cv2.resize(c, (W, H), interpolation=cv2.INTER_LINEAR); m = cv2.resize(m, (W, H), interpolation=cv2.INTER_LINEAR)
        wv = cv2.resize(wv, (W, H), interpolation=cv2.INTER_LINEAR); oid = cv2.resize(oid, (W, H), interpolation=cv2.INTER_NEAREST)
    return c, m, wv, oid



def hand_row(k):
    s = STY['shapes'][k]; x0, y0, x1, y1 = NN.BBOX[NN.KEYS[k]]; fr = s['frame']
    if fr in ('left', 'right'):
        x = x0 - 70 if fr == 'left' else x1 + 70
        return np.stack([np.full(4, float(x)), np.linspace(y0 + 40, y1 - 40, 4)], -1)
    sp = np.linspace(-0.36, 0.36, 4) * (x1 - x0) + (x0 + x1) / 2
    y = y0 - 85 if fr == 'high' else y1 + 85
    return np.stack([sp, np.full(4, float(y))], -1)


HROWS = [hand_row(k) for k in range(len(NN.KEYS))]
STARTS = [float(NN.T_EMIT.min())] + [float(m[3].min()) for m in NN.MORPHS]
LOCKS = list(NN.LOCK_T.values())


def hand_targets(t):
    h = HROWS[0].copy()
    for k in range(1, len(HROWS)):
        u = ss(STARTS[k] - 0.05, STARTS[k] + 0.40, t)
        h = h * (1 - u) + HROWS[k] * u
    e0, e1, eF = MT['emit']; o0, o1, oF = MT['home']
    h[:, 1] -= 22 * ss(e0 - 0.1, e0 + 0.2, t) * (1 - ss(e1, e1 + eF, t))
    for st, lk in zip(STARTS[1:], LOCKS[1:]):              # push forward as each new shape is thrown
        h[:, 1] -= 18 * float(np.exp(-max(t - st, 0) / 0.18)) * float(t > st)
    hh = ss(o0 - 0.2, o0 + 0.25, t)
    h[:, 0] = 540 + (h[:, 0] - 540) * (1 - 0.15 * hh); h[:, 1] -= 50 * hh
    k = np.arange(4)
    h[:, 0] += 4 * np.sin(t * 2.1 + k * 1.7)
    h[:, 1] += 5 * np.sin(t * 2.6 + k * 1.1)
    return h


# drill-sergeant punch: every line start kicks the frame in (quick zoom + short shake), every shout onset and every
# shape lock a smaller kick. Applied to the finished frame, so the world, Axiom and the swarm all hit together.
_tf = np.arange(N) / FPS
_hits = [(b['t'], 1.0) for b in STY['beats']] + [(o, 0.55) for o in STY['onsets']] + [(l, 0.35) for l in LOCKS]
_z = np.zeros(N); _s = np.zeros(N)
for th, g in _hits:
    x = _tf - th
    _z = np.maximum(_z, g * np.where(x >= 0, np.exp(-np.clip(x, 0, None) / 0.13), np.exp(-np.clip(-x, 0, None) / 0.025) * 0.35))
    _s = np.maximum(_s, g * np.where(x >= 0, np.exp(-np.clip(x, 0, None) / 0.09), 0))
PZ = 1 + 0.055 * _z; PDX = 8 * _s * np.sin(_tf * 2 * np.pi * 23); PDY = 8 * _s * np.cos(_tf * 2 * np.pi * 19)


def punch(out, f):
    z = PZ[f]
    if z < 1.0008 and abs(PDX[f]) < 0.3 and abs(PDY[f]) < 0.3:
        return out
    cw, ch = W / z, H / z; x0 = (W - cw) / 2 + PDX[f]; y0 = (H - ch) / 2 + PDY[f]
    M_ = np.array([[z, 0, -x0 * z], [0, z, -y0 * z]], np.float32)
    return cv2.warpAffine(out, M_, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)


def bezier2(a, c, b, u):
    return (1 - u) ** 2 * a + 2 * (1 - u) * u * c + u * u * b


def bead_screen(f, t):
    out = []
    hs = hand_targets(t)
    dcore = float((CORE[f] - cam(f)[0]) @ cam(f)[1])
    for k in range(NB):
        hw = bead_world(f, k)
        s, z, ppu = proj(f, hw)
        r_home = BRAD * ppu
        if k in (2, 3):
            hp, hz, hppu = proj(f, HANDS[f, k - 2])
            amt = float(np.clip(HANDG[f], 0, 1))
            p = s * (1 - amt) + hp * amt
            r = r_home * (1 - amt) + max(13.0, min(30.0, BRAD * 1.5 * hppu)) * amt
            out.append((p, r, amt, hz if amt < 0.5 else 0.0))
        elif k < 2:
            h0a, h0b = MT['hands_out']; h1a, h1b = MT['hands_home']
            uin = float(ss(h0a + k * 0.035, h0b + k * 0.035, t)); uout = float(ss(h1a + k * 0.05, h1b + k * 0.05, t))
            tgt = hs[k]
            if uout > 0:
                c = (tgt + s) / 2 + np.array((90.0 * (1 if k >= 2 else -1), -60.0))
                p = bezier2(tgt, c, s, uout); amt = 1 - uout
            else:
                c = (tgt + s) / 2 + np.array((110.0 * (1 if k >= 2 else -1), -40.0))
                p = bezier2(s, c, tgt, uin); amt = uin
            r = r_home * (1 - amt) + 15.0 * amt
            out.append((p, r, amt, z if amt < 0.5 else 0.0))
        else:
            out.append((s, r_home, 0.0, z))
    return out, dcore


TRAIL = (0.0, 1 / 90, 2 / 90, 3 / 90)


def nanite_layer(f, t, beads):
    bl = np.array([beads[0][0], beads[1][0], beads[0][0], beads[1][0]])   # only the two nanite hands feed the captions
    buf = np.zeros((H, W, 3), np.float32)
    hot = np.zeros((H, W, 3), np.float32)
    v = float(VIB[f])
    pos, bri, fly, flash = NN.state(t, bl, v)
    col = np.where(NN.PALE_[:, None], PALEC[f][None], RGB[f][None])
    for j, dt in enumerate(TRAIL[1:], 1):
        p2, b2, f2, _ = NN.state(t - dt, bl, v)
        m = fly & f2
        if m.any():
            splat(buf, p2[m], col[m] * 0.55, b2[m] * (0.55 - 0.13 * j))
    splat(buf, pos, col, bri * 0.95)
    if flash.any():
        m = flash > 0.01
        splat(hot, pos[m], np.tile(PALEC[f], (m.sum(), 1)), flash[m] * 1.4)
    return buf, hot, pos, bri, fly


# ---- immersion layer (this video only): warp dives, deep starfield, shooting stars, hidden sky word ----
_B = [b['t'] for b in STY['beats']]
# warp dives on the big scale shifts: the hook, "picture a race" (to tiny), "open lane", "they'll come back", "miles ahead"
WARPS = [(_B[i] - (0.05 if i == 0 else 0.0), g) for i, g in ((0, 1.0), (1, 0.5), (6, 1.0), (7, 0.8)) if i < len(_B)] + ([(_B[6] + 0.7, 0.9)] if len(_B) > 6 else [])
_wr = np.random.default_rng(7)
NST = 900
ST_A = _wr.uniform(0, 2 * np.pi, NST); ST_R = _wr.uniform(0.02, 1.0, NST) ** 0.7; ST_S = _wr.uniform(0.4, 1.6, NST)
SKY_N = 1400
SKY_X = _wr.uniform(0, W, SKY_N); SKY_Y = _wr.uniform(0, H * 0.62, SKY_N); SKY_B = _wr.uniform(0.15, 1.0, SKY_N) ** 2
SKY_P = _wr.uniform(0, 2 * np.pi, SKY_N); SKY_D = _wr.uniform(0.2, 1.0, SKY_N)
SHOOT = [(t0, _wr.uniform(80, 1000), _wr.uniform(60, 500), _wr.uniform(-0.6, -0.25)) for t0 in np.arange(1.2, 36, 2.7) + _wr.uniform(-0.6, 0.6, len(np.arange(1.2, 36, 2.7)))]
_hm = NN.mask_word('LOWISPIKE', 540, 170, 760)
_hy, _hx = np.nonzero(_hm[::11, ::11] > 128)
HID_X = _hx * 11.0; HID_Y = _hy * 11.0


def warp_amt(t):
    a = 0.0
    for tw, g in WARPS:
        x = t - tw
        a = max(a, g * (np.exp(-(x / 0.12) ** 2) if x < 0 else np.exp(-x / 0.32)))
    return a


def sky_life(img, f, t):
    # stars only where the frame is dark sky (low, blue-ish), with slow parallax tied to camera pan
    lum = img.mean(-1)
    sky = np.clip((70 - lum) / 50, 0, 1) * np.clip((img[..., 2] - img[..., 0] + 8) / 16, 0, 1)
    lay = np.zeros((H, W), np.float32)
    px = (SKY_X + 14 * t * SKY_D) % W; py = SKY_Y + 4 * np.sin(t * 0.3 + SKY_P)
    tw = SKY_B * (0.55 + 0.45 * np.sin(t * (1.5 + 3 * SKY_D) + SKY_P))
    xi = px.astype(int).clip(0, W - 1); yi = py.astype(int).clip(0, H - 1)
    np.add.at(lay, (yi, xi), tw * 150)
    # hidden word in the stars, very faint: only someone who pauses spots it
    hx = (HID_X + 6 * np.sin(t * 0.2)).astype(int).clip(0, W - 1); hy = (HID_Y + 3 * np.cos(t * 0.25)).astype(int).clip(0, H - 1)
    np.add.at(lay, (hy, hx), 0 * (0.75 + 0.25 * np.sin(t * 2 + HID_X * 0.01)))
    for t0, x0, y0, sl in SHOOT:
        u = (t - t0) / 0.55
        if 0 <= u <= 1:
            xa = x0 + 900 * u; ya = y0 - 900 * u * sl
            for k in range(14):
                xb = xa - k * 18; yb = ya + k * 18 * sl
                if 0 <= xb < W and 0 <= yb < H:
                    cv2.circle(lay, (int(xb), int(yb)), 2, float(220 * (1 - k / 14) * np.sin(np.pi * u)), -1)
    lay = cv2.GaussianBlur(lay, (0, 0), 0.8) * 1.6
    img += (lay * sky)[..., None] * np.array((0.85, 0.92, 1.0), np.float32)
    return img


def warp(out, t):
    a = warp_amt(t)
    if a < 0.02:
        return out
    o = out.astype(np.float32)
    acc = o.copy(); n = 1
    for k in range(1, 7):           # radial zoom blur: the world rushes past the lens
        z = 1 + a * 0.045 * k
        M_ = cv2.getRotationMatrix2D((W / 2, H * 0.45), 0, z)
        acc += cv2.warpAffine(o, M_, (W, H), borderMode=cv2.BORDER_REFLECT); n += 1
    o = acc / n
    # star streaks flying out of the centre
    lay = np.zeros((H, W), np.float32)
    ph = (ST_R + t * ST_S * 1.6) % 1.0
    r0 = ph ** 2 * 1300; r1 = r0 + (40 + 260 * a) * ph * ST_S
    cx, cy = W / 2, H * 0.45
    for i in range(0, NST, 2):
        x0 = cx + r0[i] * np.cos(ST_A[i]); y0 = cy + r0[i] * np.sin(ST_A[i])
        x1 = cx + r1[i] * np.cos(ST_A[i]); y1 = cy + r1[i] * np.sin(ST_A[i])
        if -50 < x1 < W + 50 and -50 < y1 < H + 50:
            cv2.line(lay, (int(x0), int(y0)), (int(x1), int(y1)), float(255 * min(1, ph[i] * 2)), 2, cv2.LINE_AA)
    o += (lay * a * 0.9)[..., None] * np.array((1.0, 0.86, 0.6), np.float32)
    # slight colour split at the peak
    sh = int(6 * a)
    if sh:
        o[..., 0] = np.roll(o[..., 0], sh, 1); o[..., 2] = np.roll(o[..., 2], -sh, 1)
    o += 30 * a ** 2
    return np.clip(o, 0, 255).astype(np.uint8)


# whip pans with a little roll on every framing jump that no sand wave already hides (ref 6 / ref 4 style)
_cover = []
WHIPS = []
for _i, _c in enumerate(TL['C'][1:]):
    if all(abs(_c['t'] - x) > 0.35 for x in _cover):
        WHIPS.append((_c['t'] + 0.04, 1 if _i % 2 else -1))


def whip(out, t):
    a = 0.0; d = 1
    for tw, dd in WHIPS:
        x = (t - tw) / 0.11
        v = float(np.exp(-x * x))
        if v > a:
            a, d = v, dd
    if a < 0.04:
        return out
    o = out.astype(np.float32); acc = np.zeros_like(o)
    n = 7
    for k in range(n):
        sh = d * a * 70 * (k / (n - 1) - 0.5)
        M_ = cv2.getRotationMatrix2D((W / 2, H / 2), d * a * 4.0 * (k / (n - 1) - 0.5), 1.0 + 0.03 * a)
        M_[0, 2] += sh
        acc += cv2.warpAffine(o, M_, (W, H), borderMode=cv2.BORDER_REFLECT)
    return np.clip(acc / n, 0, 255).astype(np.uint8)


def glow_link(lay, a, b, t, col, amt, seed=0):
    """a stream of light flowing from a hand (a) to what it controls (b): faint line + bright dots running along it"""
    a = np.asarray(a, float); b = np.asarray(b, float)
    d = b - a; L = float(np.hypot(*d))
    if L < 30 or amt < 0.03:
        return
    nrm = np.array((-d[1], d[0])) / L
    u = np.linspace(0, 1, max(12, int(L / 6)))
    bow = np.sin(np.pi * u) * (0.10 * L) * (1 if seed % 2 else -1)
    wig = np.sin(u * 9 + t * 7 + seed) * 6 * np.sin(np.pi * u)
    pts = a[None] + d[None] * u[:, None] + nrm[None] * (bow + wig)[:, None]
    splat(lay, pts.astype(np.float32), np.tile(col, (len(pts), 1)), np.full(len(pts), 0.22 * amt, np.float32))
    ph = (u * 3.0 - t * 2.6 + seed * 0.37) % 1.0
    br = np.exp(-((ph - 0.5) / 0.06) ** 2)
    splat(lay, pts.astype(np.float32), np.tile(col, (len(pts), 1)), (br * 1.1 * amt).astype(np.float32))


def frame(f, layers=False):
    t = f / FPS
    img = world_layer(f, t)                                       # sky, far ridges, stars (+ the old flat ground)
    sc, sm, swv, soid = sand_render(f)                            # the real 3D dunes + everything Axiom bends out of them
    img = img * (1 - sm[..., None]) + sc * sm[..., None]
    img = img * 1.10 + np.array((10, 8, 14), np.float32)          # lift the shadows so the frame reads full
    img = sky_life(img, f, t)
    beam = beam_layer(f, t)
    img += WLIGHT * (beam * 0.11)[..., None]
    dback, dfront = dust_layers(f, t, beam)
    img += dback

    beads, dcore = bead_screen(f, t)
    bback = np.zeros((H, W, 3), np.float32); bfront = np.zeros_like(bback)
    e0 = MT['emit'][0]; o1 = MT['home'][1] + MT['home'][2]
    active = float(ss(e0 - 0.1, e0 + 0.2, t) * (1 - ss(o1 - 0.2, o1 + 0.3, t)))
    for k, (s, r, amt, z) in enumerate(beads):
        isfront = amt > 0.3 or z < dcore
        boost = 1.0 + 0.45 * amt + 0.35 * active * amt + 0.25 * amt * abs(float(VIB[f]))
        if k in (2, 3):
            boost += 0.5 * float(np.clip(HANDG[f] - 0.6, 0, 1))
        disc(bfront if isfront else bback, s[0], s[1], r, RGB[f] * (0.85 if isfront else 0.6) * boost, 1.0)

    im = cv2.imread(f'{D}/fr/{f:05d}.png', cv2.IMREAD_UNCHANGED)
    rgba = cv2.cvtColor(im, cv2.COLOR_BGRA2RGBA).astype(np.float32)
    mrgb = rgba[..., :3]; ma = rgba[..., 3] / 255
    rim = rim_light(ma)
    img = (img + bback) * (1 - ma[..., None]) + mrgb
    img += TEAL * (rim * 0.85)[..., None]
    img += WLIGHT * (beam * ma * 0.05)[..., None]

    buf, hot, pos, bri, fly = nanite_layer(f, t, beads)
    dots = cv2.GaussianBlur(buf, (0, 0), 0.9) * 2.8
    sheet = cv2.GaussianBlur(buf, (0, 0), 4.0) * 1.6 + cv2.GaussianBlur(buf + hot, (0, 0), 14) * 2.2
    hotd = cv2.GaussianBlur(hot, (0, 0), 1.2) * 2.0
    dens = cv2.GaussianBlur(buf.max(-1), (0, 0), 10)
    dimm = np.clip(dens * 0.9, 0, 0.35)
    img *= (1 - dimm[..., None])
    img += dots + sheet + hotd

    # glow links: the sand hands to the sculpture they hold up, the nanite hands to the caption they write
    lay = np.zeros((H, W, 3), np.float32)
    links = []
    om = soid > 0
    if om.mean() > 0.002 and HANDG[f] > 0.05:
        ys, xs = np.nonzero(om[::8, ::8])
        tgt = np.array((np.median(xs) * 8, np.percentile(ys, 35) * 8))
        for k in (2, 3):
            glow_link(lay, beads[k][0], tgt + np.array(((k - 2.5) * 90, 0)), t, RGB[f], float(np.clip(HANDG[f], 0, 1)), k)
            links.append(('sand', k, tgt.tolist()))
    vis = bri > 0.05
    if vis.sum() > 50:
        ctr = np.median(pos[vis], 0)
        for k in (0, 1):
            amt = float(beads[k][2])
            if amt > 0.1:
                glow_link(lay, beads[k][0], ctr + np.array(((k - 0.5) * 160, 0)), t, PALEC[f], 0.8 * amt, k + 5)
                links.append(('nan', k, ctr.tolist()))
    img += cv2.GaussianBlur(lay, (0, 0), 1.0) * 2.2 + cv2.GaussianBlur(lay, (0, 0), 7) * 1.4
    img += bfront
    img += dfront
    img += WLIGHT * (beam * 0.04)[..., None]

    yy = (np.arange(H)[:, None] / H - 0.48) * 1.0; xx = (np.arange(W)[None] / W - 0.5) * 0.9
    vig = 1 - 0.40 * np.clip((xx ** 2 + yy ** 2) * 2.2, 0, 1)
    img *= vig[..., None]
    img = np.maximum(img, 0); img = np.where(img < 205, img, 205 + 50 * (1 - np.exp(-(img - 205) / 50)))
    img += rng.normal(0, 1.6, (H, W, 1)).astype(np.float32)
    out = whip(warp(punch(np.clip(img, 0, 255).astype(np.uint8), f), t), t)
    if layers:
        return out, ma, buf, beads, soid, sm, swv
    return out


if __name__ == '__main__':
    os.makedirs(f'{D}/out', exist_ok=True)
    os.makedirs(f'{D}/chk', exist_ok=True)
    for f in map(int, sys.argv[1:]):
        out, ma, buf, beads, soid, sm, swv = frame(f, True)
        cv2.imwrite(f'{D}/out/{f:05d}.png', cv2.cvtColor(out, cv2.COLOR_RGB2BGR))
        r = lambda x: cv2.resize(x.astype(np.float32), (270, 480), interpolation=cv2.INTER_AREA)
        np.savez_compressed(f'{D}/chk/{f:05d}.npz', ma=(r(ma) * 255).astype(np.uint8),
                            sw=np.clip(r(buf.max(-1)) * 16, 0, 255).astype(np.uint8),
                            obj=cv2.resize(soid.astype(np.uint8), (270, 480), interpolation=cv2.INTER_NEAREST),
                            sm=(r(sm) * 255).astype(np.uint8), wv=(r(np.clip(swv, 0, 1)) * 255).astype(np.uint8),
                            beads=np.array([b[0] for b in beads]))
