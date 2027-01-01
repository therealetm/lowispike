# World test v3: the mascot travels through the gold-dune world with a third-person game camera that reframes per beat.
# Writes params.f32 (render3.c, 40 floats per frame, mascot in a travelling local frame), timeline.json and anim.npz.
import numpy as np, wave, json, sys

import os as _os
D = _os.environ.get('AXIOM_WORK', '.')
ENG = _os.path.dirname(_os.path.abspath(__file__))
FONTS = _os.environ.get('AXIOM_FONTS', _os.path.join(ENG, '..', 'fonts'))

FPS = 30
ST = json.load(open(f'{D}/story.json'))
VO = 0.0                       # the voice track already starts at 0 s (first shout at 0.45 s)
END = ST['END']
N = int(round(END * FPS))
t = np.arange(N) / FPS
TH = np.tan(np.radians(15.0)); ASP = 1080 / 1920
COL = {'gold': (0.80, 0.47, 0.11), 'blue': (0.12, 0.42, 1.0), 'green': (0.14, 0.66, 0.28), 'red': (0.95, 0.16, 0.08)}
RGB = {'gold': (255, 178, 70), 'blue': (70, 150, 255), 'green': (80, 220, 120), 'red': (255, 84, 60)}
PALE_RGB = {'gold': (255, 226, 170), 'blue': (185, 220, 255), 'green': (190, 245, 205), 'red': (255, 196, 182)}
BEATS = ST['beats']; SHP = ST['shapes']; FRM = ST['frames']; HOME = ST['home']
try:
    FIG = json.load(open(f'{D}/figstate.json'))
except Exception:
    FIG = {}
FIG_SECOND = FIG.get('second_lin', COL['gold'])
EYE_K = {'calm': 1.0, 'bright': 0.72, 'sleepy': 1.5}.get(FIG.get('eyes', 'calm'), 1.0)
FIG_MASK = 63 - (0 if FIG.get('ring', True) else 24) - (0 if FIG.get('crest', 'fin') != 'none' else 4)
hands_out = ((BEATS[1] if len(BEATS) > 1 else BEATS[0])['t'] - 0.75, (BEATS[1] if len(BEATS) > 1 else BEATS[0])['t'] - 0.30)
hands_home = (HOME + 0.75, HOME + 1.30)
M = dict(hands_out=hands_out, hands_home=hands_home, emit=(SHP[0]['t0'] - 0.12, SHP[0]['t0'] + 0.22, 0.5),
         home=(HOME, HOME + 0.45, 0.6))
W = {f'b{i}': b['t'] for i, b in enumerate(BEATS)}
C = []
for i, b in enumerate(BEATS):
    for k, fr in enumerate(b['frames']):
        c = dict(FRM[fr]); c['n'] = fr
        c['t'] = (0.0 if i == 0 else round(b['t'] - 0.22, 3)) if k == 0 else b['split']
        C.append(c)
    if b['end'] - b['t'] > 3.0:                     # long line: one more jump so nothing sits
        c = dict(FRM['right']); c['n'] = 'right'; c['t'] = round(b['t'] + 0.27 * (b['end'] - b['t']), 3); C.insert(-1, c)
C.append(dict(n='reveal', t=round(HOME + 0.35, 3), x=540, y=1180, h=330, orb=0.85, pit=0.20, alt=0.85, v=3.4, psi=0.85, beam=1.0))
C.sort(key=lambda c: c['t'])
YDELAY = {}
XDELAY = {}


def ss(a, b, x):
    x = np.clip((x - a) / (b - a), 0, 1)
    return x * x * (3 - 2 * x)


def bump(t0, dur):
    x = (t - t0) / dur
    return np.where((x >= 0) & (x <= 1), np.sin(np.pi * np.clip(x, 0, 1)) ** 2, 0.0)


def spring(tgt, f=2.0, z=0.5, sub=6):
    w = 2 * np.pi * f
    tgt = np.asarray(tgt, float)
    x = tgt[0].copy() if tgt.ndim > 1 else float(tgt[0]); v = 0.0 * x; dt = 1.0 / FPS / sub
    out = np.zeros_like(tgt)
    for i, g in enumerate(tgt):
        for _ in range(sub):
            a = w * w * (g - x) - 2 * z * w * v
            v = v + a * dt; x = x + v * dt
        out[i] = x
    return out


def deriv(x):
    return np.gradient(x, axis=0) * FPS


def step(tgt, t0, val, antic=0.0, adur=0.16):
    prev = tgt[min(N - 1, max(0, int(t0 * FPS) - 1))]
    tgt[t >= t0] = val
    if antic:
        tgt += -(val - prev) * antic * bump(t0 - adur, adur * 1.15)


def track(key, delay=None):
    a = np.full(N, float(C[0][key]))
    for c in C[1:]:
        d = (delay or {}).get(c['n'], 0.0)
        a[t >= c['t'] + d] = c[key]
    k = np.hanning(13); k /= k.sum()                  # ease every target change in, so acceleration never jumps
    return np.convolve(np.pad(a, 6, mode='edge'), k, 'valid')


def wrap(a):
    return (a + np.pi) % (2 * np.pi) - np.pi


def nz(v):
    return v / np.linalg.norm(v, axis=-1, keepdims=True)


def blink_curve(tb):
    x = t - tb
    e = np.zeros(N)
    m1 = (x >= 0) & (x < 0.065); e[m1] = x[m1] / 0.065
    m2 = (x >= 0.065) & (x < 0.095); e[m2] = 1
    m3 = (x >= 0.095) & (x < 0.26); e[m3] = 1 - ss(0.095, 0.26, x[m3])
    return e


json.dump(dict(N=N, FPS=FPS, VO=VO, END=END, W=W, M=M, C=C), open(f'{D}/timeline.json', 'w'), indent=1)
sys.path.insert(0, ENG)
import nanites as NN

# ------------------------------------------------------------------ voice -> mouth
wv = wave.open(f'{D}/line48.wav'); SR = wv.getframerate()
AUD = np.frombuffer(wv.readframes(wv.getnframes()), dtype=np.int16).astype(np.float32) / 32768
hop = SR // 100
nh = len(AUD) // hop
rms = np.sqrt((AUD[:nh * hop].reshape(nh, hop) ** 2).mean(1) + 1e-10)
open10 = np.clip((20 * np.log10(rms) + 44) / 26, 0, 1)
sm = np.zeros_like(open10); s_ = 0
for i, v in enumerate(open10):
    s_ = s_ + (v - s_) * (0.75 if v > s_ else 0.35); sm[i] = s_
mouth = np.zeros(N); amp = np.zeros(N)
for k in range(N):
    i0 = int((t[k] - VO) * 100)
    if 0 <= i0 < len(sm) - 4:
        mouth[k] = sm[i0:i0 + 4].max(); amp[k] = sm[i0:i0 + 4].mean()
mouth = np.clip(mouth * 1.05, 0, 1)
onsets = []
d = np.diff(sm, prepend=sm[0]); last = -99
for i in range(2, len(sm) - 2):
    if sm[i] > 0.6 and d[i] > 0.08 and i - last > 30:
        onsets.append(VO + i / 100); last = i

# ------------------------------------------------------------------ shared vibration + colour state
fly = NN.flying_fraction(t)
locks = sorted(NN.LOCK_T.values())
pulse = np.zeros(N)
for tl in locks:
    pulse += np.where(t >= tl, np.exp(-(t - tl) / 0.22), 0)
drive = np.clip(0.14 + 1.5 * spring(fly, 4.0, 0.9) + 0.7 * pulse, 0, 1)
VIB_HZ = 7.0
vib = drive * np.sin(2 * np.pi * VIB_HZ * t)

CT = [(0.0, 'gold')]
for s in SHP:
    if s['color'] != CT[-1][1]:
        CT.append((round(s['t0'] - 0.04, 3), s['color']))
if CT[-1][1] != 'gold':
    CT.append((round(HOME + 0.45, 3), 'gold'))
CDUR = 0.18
col = np.tile(np.array(COL['gold']), (N, 1)); rgb = np.tile(np.array(RGB['gold'], float), (N, 1))
pale = np.tile(np.array(PALE_RGB['gold'], float), (N, 1))
cstate = np.zeros(N, int)
for i, (tc, name) in enumerate(CT[1:], 1):
    u = ss(tc, tc + CDUR, t)[:, None]
    col = col * (1 - u) + np.array(COL[name]) * u
    rgb = rgb * (1 - u) + np.array(RGB[name], float) * u
    pale = pale * (1 - u) + np.array(PALE_RGB[name], float) * u
    cstate[t >= tc] = i

# ------------------------------------------------------------------ travel path (world)
psi = spring(track('psi'), 0.45, 0.9)
speed = 0.45 * spring(track('v'), 0.7, 0.9)        # v3: slower travel so the sand shapes stay in frame
alt = spring(track('alt'), 0.85, 0.55)
for b in BEATS:
    if b['color'] == 'green':
        alt += 0.22 * bump(b['t'] + 0.05, 0.5)      # hop on the green lines
for o in [x for x in ST['onsets'] if x > BEATS[-1]['t'] + 0.3]:
    alt += 0.16 * bump(o, 0.45)                     # and on every MOVE
bob = 0.045 * np.sin(2 * np.pi * t / 2.6) + 0.012 * np.sin(2 * np.pi * t / 1.37 + 1.0)
Px = np.cumsum(speed * np.sin(psi)) / FPS; Pz = np.cumsum(speed * np.cos(psi)) / FPS
Py = alt + bob
PW = np.stack([Px, Py, Pz], -1)
VW = deriv(PW); AW = deriv(spring(VW, 2.5, 0.8))

# camera reference: lags the mascot through changes, but not in steady flight
Cf, Cz = 1.25, 0.62
lagP = spring(PW, Cf, Cz)
lead = 2 * Cz / (2 * np.pi * Cf) * spring(VW, 0.6, 0.9)
Ms = lagP + lead

# framing springs (slight overshoot = game cam)
# hyper Axiom: snappy framing springs with overshoot, plus a restless wander so he is never parked in one spot
wx = 0.13 * np.sin(2 * np.pi * t / 1.9 + 0.4) + 0.06 * np.sin(2 * np.pi * t / 0.83 + 1.3)
wy = 0.07 * np.sin(2 * np.pi * t / 1.45 + 2.0) + 0.035 * np.sin(2 * np.pi * t / 0.61)
for o in ST['onsets']:
    wy = wy + 0.05 * bump(o - 0.03, 0.30)          # little hop on every stressed word
fx = spring((track('x', XDELAY) / 540 - 1) + wx, 2.1, 0.52)
fy = spring((1 - track('y', YDELAY) / 960) + wy, 2.1, 0.52)
logz = spring(np.log(10571.0 / track('h')) + 0.10 * np.sin(2 * np.pi * t / 2.3), 2.2, 0.55)
ZD = np.exp(logz)
orbR = spring(track('orb'), 1.7, 0.6)
pit = spring(track('pit'), 1.5, 0.6)
psiC = spring(psi, 0.55, 0.75)                             # camera swings after the heading (lag into turns)
hand = 0.004 * np.sin(1.3 * t) + 0.003 * np.sin(2.1 * t + 1.0)
orbW = psiC + orbR + hand
pit = pit + 0.003 * np.sin(1.7 * t + 0.4)
beamG = spring(track('beam'), 1.2, 0.8)

fwv = -nz(np.stack([np.sin(orbW), np.tan(pit), np.cos(orbW)], -1))
rtv = nz(np.stack([-fwv[:, 2], np.zeros(N), fwv[:, 0]], -1))
upv = np.cross(rtv, fwv)
u_ = fx * TH * ASP; v_ = fy * TH
ro = Ms - ZD[:, None] * (fwv + u_[:, None] * rtv + v_[:, None] * upv)
CH_ = 9.3 * np.tan(pit)
ta = ro - np.stack([9.3 * np.sin(orbW), CH_, 9.3 * np.cos(orbW)], -1)
R = np.stack([Px, np.zeros(N), Pz], -1)                    # local frame origin travels with the mascot
ta_l = ta - R; ro_l = ro - R

# ------------------------------------------------------------------ where the mascot looks
cdir = nz(ro - PW)
hdg = np.stack([np.sin(psi), np.zeros(N), np.cos(psi)], -1)
face = np.zeros(N); step(face, 0.0, 1.0); step(face, HOME + 0.9, 0.15)
face = spring(face, 1.6, 0.8)
base = nz(hdg * (1 - face[:, None]) + cdir * face[:, None])
# glances at the shapes: (start, end, screen point)
GL = []
for s in SHP:
    b = [x for x in BEATS if x['t'] - 0.01 <= s['t0'] + 0.2][-1]
    GL.append((s['t0'] - 0.05, s['t0'] + 0.55 * (b['end'] - b['t']), (s['cx'], s['cy'])))   # glance at the shape, then shout at the viewer
glw = np.zeros(N); gx = np.full(N, 540.0); gy = np.full(N, 960.0)
for a, b, (X, Y) in GL:
    m = (t >= a) & (t < b)
    glw[m] = 1.0; gx[m] = X; gy[m] = Y
    j = np.searchsorted(t, b); gx[j:j + 12] = X; gy[j:j + 12] = Y   # keep the point while it eases back
glw = spring(glw, 2.6, 0.75)
zm = np.einsum('ij,ij->i', PW - ro, fwv)
ug = (gx / 540 - 1) * TH * ASP; vg = (1 - gy / 960) * TH
Gw = ro + zm[:, None] * (fwv + ug[:, None] * rtv + vg[:, None] * upv)
gdir = nz(Gw - (PW + np.array((0, 0.35, 0))))
look = nz(base * (1 - glw[:, None]) + gdir * glw[:, None])
yawT = np.unwrap(np.arctan2(look[:, 0], look[:, 2]))
pitT = -np.arcsin(np.clip(look[:, 1], -1, 1))

# body: follows the heading, turns part of the way toward where it looks
relB = np.clip(wrap(yawT - psi), -1.4, 1.4)
byaw = spring(psi + 0.55 * relB, 1.15, 0.55)
hyT = np.clip(wrap(yawT - byaw), -0.62, 0.62)
hpT = np.clip(pitT, -0.30, 0.30) - 0.02
hrT = np.zeros(N); sqT = np.zeros(N)
angT = np.zeros(N); surT = np.zeros(N)
for i, b in enumerate(BEATS):
    step(hrT, b['t'] - 0.05, 0.07 if i % 2 == 0 else -0.07, antic=0.25)
    e = b['emo']
    step(sqT, b['t'] - 0.08, 0.62 if e == 'joy' else 0.0)       # joy: happy arched eyes + wide smile
    step(angT, b['t'] - 0.08, 0.95 if e == 'anger' else 0.0)    # anger: brows cut down, frown
    step(surT, b['t'] - 0.08, 1.0 if e == 'surprise' else 0.0)  # surprise: big eyes, raised brows
    step(sqT, b['end'] + 0.25, 0.10); step(angT, b['end'] + 0.25, 0.0); step(surT, b['end'] + 0.25, 0.0)
step(hrT, HOME + 0.6, 0.07, antic=0.2); step(sqT, HOME + 0.65, 0.40)
nod = np.zeros(N)
for o in onsets:
    nod += 0.09 * bump(o - 0.04, 0.22)
hpT = hpT + nod
BLINKS = [b for b in (3.88, 10.70, 17.80, HOME + 1.2) if b < END - 0.3]
eye = np.ones(N)
for tb in BLINKS:
    eye = np.minimum(eye, 1 - blink_curve(tb))
    hpT = hpT + 0.03 * bump(tb - 0.02, 0.28)

eye = np.clip(1.0 - (1.0 - eye) * EYE_K, 0, 1)
hyaw = spring(hyT, 1.9, 0.50)
hpitch = spring(hpT, 2.2, 0.55)
yaw_v = deriv(hyaw); yaw_a = deriv(yaw_v)
hroll = spring(hrT, 1.7, 0.50) - 0.010 * yaw_a / 6.0 + 0.012 * np.sin(2 * np.pi * t / 5.3)
# eyes lead the head toward the look target
lookX = spring(0.045 * np.clip(wrap(yawT - byaw - hyaw) / 0.4, -1, 1), 5.5, 0.72)
lookY = spring(0.045 * np.clip(-(np.clip(pitT, -0.5, 0.5) - hpitch) / 0.3, -1, 1), 5.5, 0.72)
squint = np.maximum(spring(sqT, 3.5, 0.8), 0)
anger = np.clip(spring(angT, 3.5, 0.8), 0, 1); surpr = np.clip(spring(surT, 3.8, 0.7), 0, 1)

# lean into acceleration (banks into turns, leans back when braking) and a little into the direction of travel
bx = np.stack([np.cos(byaw), np.zeros(N), -np.sin(byaw)], -1)
bz = np.stack([np.sin(byaw), np.zeros(N), np.cos(byaw)], -1)
Ah = AW * np.array((1, 0, 1)); Vh = VW * np.array((1, 0, 1))
broll = np.clip(-0.16 * np.einsum('ij,ij->i', Ah, bx) - 0.03 * np.einsum('ij,ij->i', Vh, bx), -0.32, 0.32)
bpitch = np.clip(-0.05 + 0.10 * np.einsum('ij,ij->i', Ah, bz) + 0.03 * np.einsum('ij,ij->i', Vh, bz), -0.30, 0.30)
broll = spring(broll, 1.6, 0.7) + 0.25 * spring(hroll, 1.2, 0.5) * 0.3
bpitch = spring(bpitch, 1.6, 0.7)
vy = deriv(Py); ay = deriv(vy)
bpitch = bpitch - 0.02 * np.clip(vy, -2, 2)

# secondary motion (v2 springs) + the shared magnet vibration on the crown blades
lag_yaw = spring(hyaw, 1.35, 0.33) - hyaw
lag_pitch = spring(hpitch, 1.45, 0.33) - hpitch
lag_roll = spring(hroll + broll, 1.3, 0.33) - (hroll + broll)
vib90 = drive * np.sin(2 * np.pi * VIB_HZ * t + np.pi / 2)
cr_yaw = -(0.45 * lag_yaw) + 0.010 * vib90
cr_pitch = -(0.8 * lag_pitch - 0.035 * np.clip(vy, -2, 2)) + 0.022 * vib
cr_roll = -(0.9 * lag_roll - 0.6 * lag_yaw * 0.25) + 0.034 * vib
crestOff = np.clip((spring(Py, 1.5, 0.32) - Py) * 0.55, -0.08, 0.08) + 0.004 * vib
bodyOff = np.clip((spring(Py, 1.8, 0.38) - Py) * 0.45, -0.07, 0.07) + 0.006 * np.sin(2 * np.pi * (t - 0.3) / 2.6)
ringOff = np.clip((spring(Py, 1.1, 0.40) - Py) * 0.9, -0.12, 0.12) - 0.02 * np.sin(2 * np.pi * (t - 0.2) / 2.6)
flare = np.zeros(N); core = 0.85 + 0.15 * np.sin(t * 3.1)
for tl in locks:
    core = core + 0.55 * bump(tl - 0.25, 0.5); flare += 0.05 * bump(tl - 0.2, 0.5)
for tc, _ in CT[1:]:
    core = core + 0.35 * bump(tc - 0.05, 0.4)
fin = 0.022 * np.sin(2 * np.pi * (t - 0.6) / 2.6) + spring(flare, 2.4, 0.35) - 0.010 * np.clip(ay, -6, 6) + 0.014 * vib
squash = spring(np.clip(1.0 - 0.006 * np.clip(ay, -8, 8) + 0.010 * np.clip(np.abs(vy), 0, 1.2), 0.96, 1.04), 4.0, 0.75)
ringSpin = np.cumsum(np.full(N, 1.4) + 1.6 * np.abs(yaw_v) + 0.4 * speed) / FPS

P = np.zeros((N, 44), np.float32)
P[:, 0] = t; P[:, 1:4] = np.tile(np.array(FIG_SECOND, np.float32), (N, 1)); P[:, 4] = byaw; P[:, 5] = hyaw; P[:, 6] = hpitch; P[:, 7] = hroll
P[:, 8] = lookX; P[:, 9] = lookY; P[:, 10] = np.clip(eye, 0, 1); P[:, 11] = squint; P[:, 12] = mouth * 0.95
P[:, 13] = core; P[:, 14] = 1.0
P[:, 15] = 0.0; P[:, 16] = Py; P[:, 17] = bodyOff; P[:, 18] = crestOff; P[:, 19] = ringOff; P[:, 20] = ringSpin
P[:, 21] = bpitch; P[:, 22] = broll; P[:, 23] = cr_pitch; P[:, 24] = cr_roll; P[:, 25] = fin; P[:, 26] = squash
P[:, 27] = FIG_MASK; P[:, 28] = ta_l[:, 0]; P[:, 29] = ta_l[:, 1]; P[:, 30] = 1.0; P[:, 31] = 30
P[:, 32] = 1; P[:, 33] = 1; P[:, 34] = 1; P[:, 35] = 1; P[:, 36] = cr_yaw; P[:, 37] = orbW; P[:, 38] = CH_; P[:, 39] = ta_l[:, 2]
P[:, 40] = anger; P[:, 42] = surpr
P.tofile(f'{D}/params.f32')
np.savez(f'{D}/anim.npz', t=t, broll=broll, hroll=hroll, vy=vy, mouth=mouth, amp=amp, squash=squash, core=core, hyaw=hyaw,
         spin=np.full(N, 0.85) + 0.15 * speed, R=R, PW=PW, ro=ro, drive=drive, vib=vib, rgb=rgb, pale=pale, cstate=cstate,
         speed=speed, psi=psi, anger=anger, surpr=surpr, squint=squint, beamG=beamG, fly=fly, ZD=ZD, orbW=orbW, pit=pit, cr_roll=cr_roll, cr_pitch=cr_pitch, fin=fin, fx=fx)
json.dump(dict(N=N, FPS=FPS, VO=VO, END=END, W=W, M=M, C=C, CT=CT, CDUR=CDUR, VIB_HZ=VIB_HZ, onsets=onsets, BLINKS=BLINKS,
               LOCK_T=NN.LOCK_T), open(f'{D}/timeline.json', 'w'), indent=1)
print('frames', N, 'locks', {k: round(v, 2) for k, v in NN.LOCK_T.items()}, 'cam y range', ro[:, 1].min().round(2), ro[:, 1].max().round(2))
