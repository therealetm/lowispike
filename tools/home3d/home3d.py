"""LOWiSPIKE · Misty's home, built from code (7 Dec 2026).

Emmanuel: "Can't you use code or something else to just recreate the environment so that the quality is just perfect? ... Maybe
recreate the whole thing in 3D." His painting (home-stream/stream-wide-hd.webp) rebuilt as a real place: dark trunks with glowing
veins arching into a nave, wet stones with gold in them, his luminous stream running away from you into the arch, and past the
arch nothing but the galaxy, left open (the app shows the live galaxy there, the one the ride flies into). Path traced with Cycles
into a panorama from where you sit beside Misty, so Home can look all round, even behind you, with real light and real shadow.

Run (Blender as a Python module, `pip install bpy`):
  python tools/home3d/home3d.py -- --mode preview --out DIR          quick looks from Home's own view (portrait and landscape)
  python tools/home3d/home3d.py -- --mode final --out DIR            the panoramas and their passes (an hour or so on 4 cores)
Then tools/home3d/pack.py turns DIR into home-stream/home-*.webp.

Blender's axes: x right, y forward (into the arch), z up; 1 unit = 1 m. You sit at (0, 0, EYE) over the water, looking along +y.
"""
import bpy
import bmesh
import math
import random
import sys
import os
import time
from mathutils import Vector, Matrix, noise

ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(name, default=None):
    return ARGS[ARGS.index(name) + 1] if name in ARGS else default

MODE = arg('--mode', 'preview')
OUT = arg('--out', '/tmp/home3d')
SAMPLES = int(arg('--samples', '0') or 0)
SCALE = float(arg('--res', '1') or 1)
ONLY = arg('--only', '')
os.makedirs(OUT, exist_ok=True)

EYE = 1.6                      # your eye over the water
OV = 16                        # rows each render strip reaches into its neighbours
SPRING_Y, LEDGE_Y = -13.0, 37.6
rng = random.Random(7)


def sm(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def nz(x, y, z=0.0):
    return noise.noise(Vector((x, y, z)))


# ---------- the stream: from its spring behind you, under you, forward into the arch and over its ledge ----------
def sx(y):
    return (0.9 * math.sin(0.17 * y + 0.3) + 0.4 * math.sin(0.43 * y - 0.9)) * (1 - sm(22, 34, y))


def sw(y):
    return (1.3 + 0.3 * math.sin(0.23 * y + 2.0)) * (0.5 + 0.5 * sm(SPRING_Y - 0.5, SPRING_Y + 5, y)) * (1 - 0.25 * sm(30, 37, y))


def chan(x, y):
    """signed distance to the stream's edge (negative in the water)"""
    return abs(x - sx(y)) - sw(y)


def ground_z(x, y):
    d = chan(x, y)
    bed = -0.42 + 0.07 * nz(x * 0.7, y * 0.7, 1.3)
    bank = 0.1 + 0.5 * sm(0.0, 3.2, d) + 0.22 * nz(x * 0.33, y * 0.33, 4.1) + 0.1 * nz(x * 1.3, y * 1.3, 7.7) + 1.4 * sm(5.5, 11.0, abs(x))
    z = bed + (bank - bed) * sm(-0.3, 0.35, d)
    z -= 9.0 * sm(11.6, 13.2, abs(x))                       # the island's edge: past it, space
    z -= 30.0 * sm(LEDGE_Y, LEDGE_Y + 0.5, y)                # the ledge in the arch
    z += 2.6 * sm(SPRING_Y - 1.5, SPRING_Y - 6.0, y)         # behind the spring the floor climbs into the back wall
    return z


# ---------- meshes ----------
def new_obj(name, me, mat=None, coll=None):
    o = bpy.data.objects.new(name, me)
    (coll or bpy.context.scene.collection).objects.link(o)
    if mat is not None:
        if isinstance(mat, (list, tuple)):
            for m in mat:
                me.materials.append(m)
        else:
            me.materials.append(mat)
    return o


def smooth_all(me):
    for p in me.polygons:
        p.use_smooth = True


def frames(pts):
    n = len(pts)
    T = [(pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]).normalized() for i in range(n)]
    a = Vector((0, 0, 1)) if abs(T[0].z) < 0.9 else Vector((1, 0, 0))
    N = T[0].cross(a).normalized()
    out = []
    for i in range(n):
        if i:
            ax = T[i - 1].cross(T[i])
            if ax.length > 1e-7:
                N = Matrix.Rotation(T[i - 1].angle(T[i]), 3, ax.normalized()) @ N
        B = T[i].cross(N).normalized()
        out.append((T[i], N, B))
    return out


def tube(bm, pts, radii, sides=12, uvl=None, u0=0.0, ulen=1.0, cap=True):
    F = frames(pts)
    rings = []
    for i, p in enumerate(pts):
        T, N, B = F[i]
        rings.append([bm.verts.new(p + (N * math.cos(2 * math.pi * k / sides) + B * math.sin(2 * math.pi * k / sides)) * radii[i]) for k in range(sides)])
    n = len(pts)
    for i in range(n - 1):
        for k in range(sides):
            f = bm.faces.new((rings[i][k], rings[i][(k + 1) % sides], rings[i + 1][(k + 1) % sides], rings[i + 1][k]))
            if uvl is not None:
                for lp, (a, b) in zip(f.loops, ((i, k), (i, k + 1), (i + 1, k + 1), (i + 1, k))):
                    lp[uvl].uv = (u0 + ulen * a / (n - 1), b / sides)
    if cap:
        f0 = bm.faces.new(rings[0][::-1])
        f1 = bm.faces.new(rings[-1])
        if uvl is not None:
            for f, a in ((f0, 0), (f1, n - 1)):
                for lp in f.loops:
                    lp[uvl].uv = (u0 + ulen * a / (n - 1), 0.5)
    return F


def wander(p0, p1, n, wob, seed, bend=None, lift=0.0):
    pts = []
    for i in range(n + 1):
        t = i / n
        p = p0.lerp(p1, t)
        if bend is not None:
            p = p + bend * math.sin(math.pi * t)
        p = p + Vector((0, 0, lift * math.sin(math.pi * t)))
        w = Vector((nz(seed, t * 2.3, 0.3), nz(seed + 5.2, t * 2.3, 1.7), nz(seed + 9.1, t * 2.3, 2.9)))
        pts.append(p + w * wob * math.sin(math.pi * t) ** 0.7)
    return pts


def bezier(ctrl, n):
    """a smooth curve through the given control points (Catmull-Rom)"""
    P = [ctrl[0]] + list(ctrl) + [ctrl[-1]]
    out = []
    segs = len(ctrl) - 1
    for s in range(segs):
        p0, p1, p2, p3 = P[s], P[s + 1], P[s + 2], P[s + 3]
        m = max(2, n // segs)
        for j in range(m):
            t = j / m
            t2, t3 = t * t, t * t * t
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3))
    out.append(ctrl[-1].copy())
    return out


# ---------- materials ----------
def mat(name):
    m = bpy.data.materials.new(name)
    try:
        m.use_nodes = True
    except Exception:
        pass
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    return m, nt, out


def aov(nt, name, value=None, socket=None):
    a = nt.nodes.new('ShaderNodeOutputAOV')
    a.aov_name = name
    if socket is not None:
        nt.links.new(socket, a.inputs['Value'])
    else:
        a.inputs['Value'].default_value = value
    return a


def tex_noise(nt, scale, detail=4.0, rough=0.55, coord=None, w=None):
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = scale
    n.inputs['Detail'].default_value = detail
    n.inputs['Roughness'].default_value = rough
    if coord is not None:
        nt.links.new(coord, n.inputs['Vector'])
    return n


def mix_rgb(nt, fac, a, b):
    m = nt.nodes.new('ShaderNodeMix')
    m.data_type = 'RGBA'
    if isinstance(fac, (int, float)):
        m.inputs['Factor'].default_value = fac
    else:
        nt.links.new(fac, m.inputs['Factor'])
    for sock, v in ((m.inputs[6], a), (m.inputs[7], b)):
        if isinstance(v, tuple):
            sock.default_value = v
        else:
            nt.links.new(v, sock)
    return m.outputs[2]


def maprange(nt, src, a, b, c=0.0, d=1.0, smooth=False):
    r = nt.nodes.new('ShaderNodeMapRange')
    if smooth:
        r.interpolation_type = 'SMOOTHSTEP'
    nt.links.new(src, r.inputs['Value'])
    r.inputs['From Min'].default_value = a
    r.inputs['From Max'].default_value = b
    r.inputs['To Min'].default_value = c
    r.inputs['To Max'].default_value = d
    return r.outputs['Result']


def math_node(nt, op, a, b=None):
    m = nt.nodes.new('ShaderNodeMath')
    m.operation = op
    for i, v in enumerate((a, b)):
        if v is None:
            continue
        if isinstance(v, (int, float)):
            m.inputs[i].default_value = v
        else:
            nt.links.new(v, m.inputs[i])
    return m.outputs[0]


def bump(nt, height, strength, dist=0.1, normal=None):
    b = nt.nodes.new('ShaderNodeBump')
    b.inputs['Strength'].default_value = strength
    b.inputs['Distance'].default_value = dist
    nt.links.new(height, b.inputs['Height'])
    if normal is not None:
        nt.links.new(normal, b.inputs['Normal'])
    return b.outputs['Normal']


def mat_bark():
    m, nt, out = mat('bark')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (1.0, 1.0, 0.35)          # the grain runs up the trunk
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
    vo = nt.nodes.new('ShaderNodeTexVoronoi')
    vo.feature = 'DISTANCE_TO_EDGE'
    vo.inputs['Scale'].default_value = 3.2
    nt.links.new(mp.outputs['Vector'], vo.inputs['Vector'])
    n1 = tex_noise(nt, 1.6, 6, 0.6, mp.outputs['Vector'])
    n2 = tex_noise(nt, 9.0, 3, 0.5, tc.outputs['Object'])
    ridge = maprange(nt, vo.outputs['Distance'], 0.0, 0.12, 0.0, 1.0, True)
    h = math_node(nt, 'ADD', math_node(nt, 'MULTIPLY', ridge, 0.6), math_node(nt, 'MULTIPLY', n2.outputs['Fac'], 0.4))
    p = nt.nodes.new('ShaderNodeBsdfPrincipled')
    col = mix_rgb(nt, n1.outputs['Fac'], (0.004, 0.006, 0.013, 1), (0.018, 0.026, 0.05, 1))
    nt.links.new(col, p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = 0.42
    p.inputs['Coat Weight'].default_value = 0.55
    p.inputs['Coat Roughness'].default_value = 0.12
    p.inputs['Specular IOR Level'].default_value = 0.5
    nt.links.new(bump(nt, h, 0.55, 0.06), p.inputs['Normal'])
    nt.links.new(bump(nt, h, 0.25, 0.06), p.inputs['Coat Normal'])
    nt.links.new(p.outputs['BSDF'], out.inputs['Surface'])
    return m


def mat_vein():
    """the trunks' veins: light that runs along them. AOV vein = 1 here, phase = where along the vein (the app pulses light along it)"""
    m, nt, out = mat('vein')
    oi = nt.nodes.new('ShaderNodeObjectInfo')
    uv = nt.nodes.new('ShaderNodeUVMap')
    sp = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(uv.outputs['UV'], sp.inputs['Vector'])
    col = mix_rgb(nt, maprange(nt, oi.outputs['Random'], 0.2, 0.8), (0.2, 0.85, 1.0, 1), (0.3, 0.38, 1.0, 1))
    em = nt.nodes.new('ShaderNodeEmission')
    nt.links.new(col, em.inputs['Color'])
    em.inputs['Strength'].default_value = 5.0
    # a little brighter where it is thin and young (the tips)
    nt.links.new(em.outputs['Emission'], out.inputs['Surface'])
    aov(nt, 'vein', 1.0)
    aov(nt, 'phase', socket=sp.outputs['X'])
    return m


def mat_rock():
    m, nt, out = mat('rock')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    n1 = tex_noise(nt, 0.9, 6, 0.62, tc.outputs['Object'])
    n2 = tex_noise(nt, 7.0, 4, 0.55, tc.outputs['Object'])
    gv = tex_noise(nt, 1.1, 3, 0.5, tc.outputs['Object'])
    # the gold: thin seams where the slow noise crosses its middle
    seam = math_node(nt, 'ABSOLUTE', math_node(nt, 'SUBTRACT', gv.outputs['Fac'], 0.5))
    gold = maprange(nt, seam, 0.0, 0.006, 1.0, 0.0, True)
    oi = nt.nodes.new('ShaderNodeObjectInfo')
    gmask = math_node(nt, 'MULTIPLY', math_node(nt, 'MULTIPLY', gold, maprange(nt, n1.outputs['Fac'], 0.48, 0.6, 0.0, 1.0, True)), maprange(nt, oi.outputs['Random'], 0.72, 0.78, 0.0, 1.0))
    p = nt.nodes.new('ShaderNodeBsdfPrincipled')
    n3 = tex_noise(nt, 26.0, 2, 0.5, tc.outputs['Object'])
    base = mix_rgb(nt, n1.outputs['Fac'], (0.006, 0.007, 0.011, 1), (0.03, 0.032, 0.042, 1))
    base = mix_rgb(nt, maprange(nt, n3.outputs['Fac'], 0.6, 0.75, 0.0, 0.5, True), base, (0.08, 0.085, 0.1, 1))
    nt.links.new(mix_rgb(nt, gmask, base, (0.95, 0.62, 0.22, 1)), p.inputs['Base Color'])
    nt.links.new(gmask, p.inputs['Metallic'])
    nt.links.new(maprange(nt, n2.outputs['Fac'], 0.3, 0.7, 0.3, 0.55), p.inputs['Roughness'])
    p.inputs['Coat Weight'].default_value = 0.35
    p.inputs['Coat Roughness'].default_value = 0.06
    p.inputs['Specular IOR Level'].default_value = 0.35
    nt.links.new(mix_rgb(nt, 0.0, (1.0, 0.68, 0.3, 1), (1, 1, 1, 1)), p.inputs['Emission Color'])
    nt.links.new(math_node(nt, 'MULTIPLY', gmask, 0.9), p.inputs['Emission Strength'])
    h = math_node(nt, 'ADD', math_node(nt, 'MULTIPLY', n1.outputs['Fac'], 0.7), math_node(nt, 'MULTIPLY', n2.outputs['Fac'], 0.3))
    nt.links.new(bump(nt, h, 0.6, 0.08), p.inputs['Normal'])
    nt.links.new(p.outputs['BSDF'], out.inputs['Surface'])
    return m


def mat_floor():
    """the bank, dark and damp, and under his water (attribute wet) the glow of a living stream, turquoise, with gold in it"""
    m, nt, out = mat('floor')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (1.6, 0.45, 1.0)             # streaks that run with the water
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
    n1 = tex_noise(nt, 1.2, 5, 0.62, mp.outputs['Vector'])
    n2 = tex_noise(nt, 4.0, 3, 0.5, mp.outputs['Vector'])
    vo = nt.nodes.new('ShaderNodeTexVoronoi')
    vo.inputs['Scale'].default_value = 30.0
    nt.links.new(tc.outputs['Object'], vo.inputs['Vector'])
    fleck = maprange(nt, vo.outputs['Distance'], 0.0, 0.028, 1.0, 0.0, True)
    streak = maprange(nt, n1.outputs['Fac'], 0.45, 0.72, 0.12, 1.0, True)
    glow = math_node(nt, 'MULTIPLY', streak, maprange(nt, n2.outputs['Fac'], 0.3, 0.7, 0.6, 1.0))
    col = mix_rgb(nt, n2.outputs['Fac'], (0.04, 0.62, 0.62, 1), (0.1, 0.9, 0.85, 1))
    col = mix_rgb(nt, math_node(nt, 'MULTIPLY', fleck, 0.85), col, (1.0, 0.72, 0.28, 1))
    em = nt.nodes.new('ShaderNodeEmission')
    nt.links.new(col, em.inputs['Color'])
    nt.links.new(math_node(nt, 'ADD', math_node(nt, 'MULTIPLY', glow, 0.6), math_node(nt, 'MULTIPLY', fleck, 2.2)), em.inputs['Strength'])
    d = nt.nodes.new('ShaderNodeBsdfDiffuse')
    d.inputs['Color'].default_value = (0.01, 0.025, 0.03, 1)
    ad = nt.nodes.new('ShaderNodeAddShader')
    nt.links.new(d.outputs[0], ad.inputs[0])
    nt.links.new(em.outputs[0], ad.inputs[1])
    # the bank
    n3 = tex_noise(nt, 0.6, 6, 0.6, tc.outputs['Object'])
    n4 = tex_noise(nt, 12.0, 3, 0.5, tc.outputs['Object'])
    gp = nt.nodes.new('ShaderNodeBsdfPrincipled')
    nt.links.new(mix_rgb(nt, n3.outputs['Fac'], (0.004, 0.005, 0.009, 1), (0.013, 0.016, 0.024, 1)), gp.inputs['Base Color'])
    gp.inputs['Roughness'].default_value = 0.6
    gp.inputs['Coat Weight'].default_value = 0.25
    gp.inputs['Coat Roughness'].default_value = 0.15
    gh = math_node(nt, 'ADD', n3.outputs['Fac'], math_node(nt, 'MULTIPLY', n4.outputs['Fac'], 0.3))
    nt.links.new(bump(nt, gh, 0.4, 0.1), gp.inputs['Normal'])
    at = nt.nodes.new('ShaderNodeAttribute')
    at.attribute_type = 'GEOMETRY'
    at.attribute_name = 'wet'
    mx = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(at.outputs['Fac'], mx.inputs['Fac'])
    nt.links.new(gp.outputs[0], mx.inputs[1])
    nt.links.new(ad.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], out.inputs['Surface'])
    return m


def mat_water():
    """his water: clear, a mirror at a glance, rippling with the flow (along y). AOV water = 1"""
    m, nt, out = mat('water')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (2.2, 0.8, 1.0)
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
    n1 = tex_noise(nt, 2.5, 4, 0.55, mp.outputs['Vector'])
    n2 = tex_noise(nt, 9.0, 2, 0.5, mp.outputs['Vector'])
    h = math_node(nt, 'ADD', n1.outputs['Fac'], math_node(nt, 'MULTIPLY', n2.outputs['Fac'], 0.35))
    nrm = bump(nt, h, 0.22, 0.04)
    fr = nt.nodes.new('ShaderNodeFresnel')
    fr.inputs['IOR'].default_value = 1.33
    nt.links.new(nrm, fr.inputs['Normal'])
    gl = nt.nodes.new('ShaderNodeBsdfGlossy')
    gl.inputs['Roughness'].default_value = 0.025
    gl.inputs['Color'].default_value = (0.7, 0.8, 0.85, 1)
    nt.links.new(nrm, gl.inputs['Normal'])
    tr = nt.nodes.new('ShaderNodeBsdfTransparent')
    tr.inputs['Color'].default_value = (0.7, 0.88, 0.9, 1)
    mx = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(maprange(nt, fr.outputs['Fac'], 0.0, 1.0, 0.06, 1.0), mx.inputs['Fac'])
    nt.links.new(tr.outputs[0], mx.inputs[1])
    nt.links.new(gl.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], out.inputs['Surface'])
    aov(nt, 'water', 1.0)
    return m


def mat_spark(name, cols, strength):
    m, nt, out = mat(name)
    oi = nt.nodes.new('ShaderNodeObjectInfo')
    cr = nt.nodes.new('ShaderNodeValToRGB')
    nt.links.new(oi.outputs['Random'], cr.inputs['Fac'])
    els = cr.color_ramp.elements
    for i, c in enumerate(cols):
        e = els[i] if i < len(els) else els.new(i / (len(cols) - 1))
        e.position = i / (len(cols) - 1)
        e.color = (*c, 1)
    cr.color_ramp.interpolation = 'CONSTANT'
    em = nt.nodes.new('ShaderNodeEmission')
    nt.links.new(cr.outputs['Color'], em.inputs['Color'])
    nt.links.new(maprange(nt, oi.outputs['Random'], 0, 1, strength * 0.35, strength), em.inputs['Strength'])
    nt.links.new(em.outputs[0], out.inputs['Surface'])
    aov(nt, 'spark', 1.0)
    return m


# ---------- the place ----------
M = {}


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    for k, f in (('bark', mat_bark), ('vein', mat_vein), ('rock', mat_rock), ('floor', mat_floor), ('water', mat_water)):
        M[k] = f()
    M['spark_t'] = mat_spark('spark_t', [(0.55, 0.9, 1.0), (0.35, 0.6, 1.0), (0.9, 0.97, 1.0), (0.4, 1.0, 0.9)], 30.0)
    M['spark_w'] = mat_spark('spark_w', [(1.0, 0.78, 0.35), (0.8, 1.0, 0.95), (1.0, 0.9, 0.6), (0.5, 0.95, 1.0)], 26.0)
    ground()
    water()
    nave = structure()
    rocks()
    pebbles()
    sparks(nave)
    lights()
    world()
    return sc


def ground():
    bm = bmesh.new()
    xs = [-13.6 + 0.15 * i for i in range(int(27.2 / 0.15) + 1)]
    ys = [-19.0 + 0.15 * j for j in range(int((LEDGE_Y + 1.2 + 19.0) / 0.15) + 1)]
    V = [[bm.verts.new((x, y, ground_z(x, y))) for x in xs] for y in ys]
    for j in range(len(ys) - 1):
        for i in range(len(xs) - 1):
            y = ys[j] + 0.075
            x = xs[i] + 0.075
            if y > LEDGE_Y + 0.7:
                continue
            bm.faces.new((V[j][i], V[j][i + 1], V[j + 1][i + 1], V[j + 1][i]))
    me = bpy.data.meshes.new('ground')
    bm.to_mesh(me)
    bm.free()
    smooth_all(me)
    wet = me.attributes.new('wet', 'FLOAT', 'POINT')
    wet.data.foreach_set('value', [sm(0.12, -0.3, chan(v.co.x, v.co.y)) for v in me.vertices])
    new_obj('ground', me, M['floor'])


def water():
    bm = bmesh.new()
    rows = []
    y = SPRING_Y - 0.6
    while y <= LEDGE_Y + 0.35:
        c, w = sx(y), sw(y) + 0.55
        rows.append([bm.verts.new((c - w + 2 * w * i / 20, y, 0.0)) for i in range(21)])
        y += 0.2
    for j in range(len(rows) - 1):
        for i in range(20):
            bm.faces.new((rows[j][i], rows[j][i + 1], rows[j + 1][i + 1], rows[j + 1][i]))
    me = bpy.data.meshes.new('water')
    bm.to_mesh(me)
    bm.free()
    new_obj('water', me, M['water'])


TRUNKS = [
    # (x, y, top x, top y, top z, base radius, seed): the left side, the right side, the arch, the back wall
    (-6.4, -5.5, -4.6, -5.0, 11.0, 1.35, 1), (-7.0, 3.0, -5.2, 3.4, 12.0, 1.5, 2), (-6.8, 10.5, -5.0, 10.8, 12.5, 1.3, 3),
    (-6.6, 26.0, -4.4, 26.2, 12.0, 1.35, 4), (-4.9, 34.4, -2.2, 34.8, 10.2, 1.45, 5),
    (6.7, -4.8, 4.8, -4.4, 11.2, 1.35, 6), (7.0, 4.2, 5.0, 4.4, 12.2, 1.45, 7), (7.3, 12.0, 5.2, 12.2, 12.8, 1.3, 8),
    (6.9, 27.0, 4.7, 27.2, 12.4, 1.4, 9), (4.9, 34.4, 2.2, 34.8, 10.2, 1.45, 10),
    (-3.8, -14.5, -2.4, -13.2, 9.0, 1.5, 11), (3.6, -15.0, 2.2, -13.6, 9.2, 1.5, 12), (0.2, -17.2, 0.1, -15.0, 8.4, 1.6, 13),
]
RIBS = [(0, 5, 14.6), (1, 6, 15.6), (2, 7, 16.2), (3, 8, 15.8), (4, 9, 13.0), (10, 11, 11.8), (10, 0, 12.6), (11, 5, 12.6)]


def twist(axis, R, K, turns, phi0, t0=0.0, t1=1.0, rho=0.52, rs=0.5):
    """K strands twisting round an axis (R: the trunk's radius along it), each from t0 to t1"""
    F = frames(axis)
    out = []
    n = len(axis) - 1
    for i in range(K):
        a = t0[i] if isinstance(t0, (list, tuple)) else t0
        b = t1[i] if isinstance(t1, (list, tuple)) else t1
        pts, rad = [], []
        for j, p in enumerate(axis):
            t = j / n
            if t < a - 1e-6 or t > b + 1e-6:
                continue
            T, N, B = F[j]
            ph = phi0 + 2 * math.pi * i / K + turns * 2 * math.pi * t
            pts.append(p + (N * math.cos(ph) + B * math.sin(ph)) * R[j] * rho)
            rad.append(R[j] * rs)
        out.append((pts, rad, i))
    return out


def structure():
    """the trunks (strands twisting round each other, as old roots do), their buttress roots, the strands that peel off as
    branches, the ribs that arch over the nave, and loose tendrils across the openings: one living frame, fused"""
    bm = bmesh.new()
    vb = bmesh.new()
    uvl = vb.loops.layers.uv.new('UVMap')
    tops = []
    vein_n = [0]

    def veins(pts, radii, count, seed, vr=(0.008, 0.02), out_of=None):
        if len(pts) < 4:
            return
        F = frames(pts)
        L = sum((pts[i + 1] - pts[i]).length for i in range(len(pts) - 1))
        for v in range(count):
            r = random.Random(seed * 97 + v)
            th0 = r.random() * 2 * math.pi
            spin = (r.random() - 0.5) * 1.6
            w = r.uniform(*vr)
            t0, t1 = r.uniform(0.0, 0.2), r.uniform(0.75, 1.0)
            sub, rad = [], []
            for i, p in enumerate(pts):
                t = i / (len(pts) - 1)
                if t < t0 or t > t1:
                    continue
                T, N, B = F[i]
                if out_of is not None:
                    # on the outside of a strand: away from the trunk's axis, wandering a little
                    o = (p - out_of[i]); o = o - T * o.dot(T)
                    o = o.normalized() if o.length > 1e-6 else N
                    side = T.cross(o)
                    th = 0.9 * (th0 / math.pi - 1) + 0.7 * nz(seed + v * 3.1, t * 3.0, 5.5)
                    d = o * math.cos(th) + side * math.sin(th)
                else:
                    th = th0 + spin * t + 0.8 * nz(seed + v * 3.1, t * 3.0, 5.5)
                    d = N * math.cos(th) + B * math.sin(th)
                sub.append(p + d * (radii[i] * 0.97 + w * 0.5))
                k = (t - t0) / max(1e-3, t1 - t0)
                rad.append(w * (0.3 + 0.7 * math.sin(math.pi * min(1.0, k * 1.1)) ** 0.5))
            if len(sub) >= 4:
                vein_n[0] += 1
                tube(vb, sub, rad, 5, uvl, r.random(), L * (t1 - t0) / 7.0, cap=True)

    for (x, y, tx, ty, tz, r0, seed) in TRUNKS:
        base = Vector((x, y, ground_z(x, y) - 0.6))
        top = Vector((tx, ty, tz))
        inward = Vector((-math.copysign(1, x) if abs(x) > 1 else 0, 0, 0))
        bend = inward * 0.9 + Vector((nz(seed, 1.1, 0), nz(seed, 2.2, 0), 0)) * 0.7
        axis = wander(base, top, 40, 0.3, seed, bend)
        R = []
        for i in range(len(axis)):
            t = i / (len(axis) - 1)
            R.append(r0 * (1 - 0.42 * t) * (1 + 0.9 * (1 - sm(0.0, 0.18, t)) ** 2) * (1 + 0.06 * nz(seed, t * 6, 3.3)))
        tube(bm, axis, [r * 0.6 for r in R], 14)                 # the heart wood
        K = 4
        peel = (0.6 + 0.08 * nz(seed, 3, 1), 0.7 + 0.06 * nz(seed, 4, 1))
        t1s = [1.0, peel[0] + 0.03, 1.0, peel[1] + 0.03]
        strands = twist(axis, R, K, 0.8 + 0.4 * abs(nz(seed, 5, 5)), 6.28 * nz(seed, 6, 6), 0.04, t1s)
        for (pts, rad, i) in strands:
            tube(bm, pts, rad, 10)
            veins(pts, rad, 3, seed * 11 + i, (0.006, 0.018))
        tops.append((axis, R))
        # the strands that peel off become branches: out, up, curling into the vault or hanging free
        for k, (pts, rad, i) in enumerate([s_ for s_ in strands if s_[2] in (1, 3)]):
            s0 = pts[-1]
            r_ = rad[-1]
            out_d = (s0 - axis[min(len(axis) - 1, int(len(axis) * (peel[k] + 0.03)))])
            out_d.z = 0
            out_d = out_d.normalized() if out_d.length > 1e-6 else inward
            if out_d.dot(inward) < -0.2 and abs(x) > 1:
                out_d = (out_d + inward * 1.2).normalized()
            up = 3.4 + 2.2 * abs(nz(seed, k, 6.6))
            e = s0 + out_d * (3.2 + 1.8 * abs(nz(seed, k, 7.7))) + Vector((0, 0, up))
            m1 = s0 + out_d * 1.2 + Vector((0, 0, 1.6))
            side = out_d.cross(Vector((0, 0, 1))) * (0.8 if k else -0.8)
            curl = e + out_d * 0.9 + side * 0.5 + Vector((0, 0, -0.5))
            tip = curl - out_d * 0.4 + side * 0.4 + Vector((0, 0, -0.6))
            bp = bezier([s0, m1, e, curl, tip], 40)
            br = [r_ * 0.75 * (1 - (j / (len(bp) - 1))) ** 1.6 + 0.012 for j in range(len(bp))]
            tube(bm, bp, br, 8)
            veins(bp, br, 2, seed * 31 + k, (0.008, 0.016))
        # buttress roots: out and down into the ground, round the trunk
        nroot = 5
        for k in range(nroot):
            a = 2 * math.pi * (k + 0.35 * nz(seed, k, 8.8)) / nroot
            dirv = Vector((math.cos(a), math.sin(a), 0))
            h0 = 1.2 + 0.9 * abs(nz(seed + k, 0.5, 1.0))
            s0 = base + Vector((0, 0, h0 + 0.6)) + dirv * r0 * 0.4
            mid = s0 + dirv * (1.4 + 0.5 * r0) + Vector((0, 0, -h0 * 0.55))
            endp = s0 + dirv * (3.0 + 1.0 * r0 + 0.8 * nz(seed, k, 2.0)) + Vector((0, 0, -h0 - 1.2))
            endp.z = min(endp.z, ground_z(endp.x, endp.y) - 0.3)
            rp = bezier([s0, mid, endp], 18)
            rr = [r0 * 0.48 * (1 - 0.8 * (j / (len(rp) - 1))) + 0.05 for j in range(len(rp))]
            tube(bm, rp, rr, 10)
            veins(rp, rr, 3, seed * 13 + k, (0.006, 0.016))

    # the ribs: two strands twisting over the nave from one trunk's top to the other's, round a heart of their own
    for (a, b, apex) in RIBS:
        pa, ra = tops[a]
        pb, rb = tops[b]
        A, B = pa[-1], pb[-1]
        mid = (A + B) * 0.5
        mid.z = apex
        side = (B - A).normalized()
        ctrl = [pa[-5], A, A + side * 1.4 + Vector((0, 0, 1.8)), mid + Vector((nz(a, b, 1) * 0.6, nz(b, a, 2) * 0.6, 0)), B - side * 1.4 + Vector((0, 0, 1.8)), B, pb[-5]]
        rp = bezier(ctrl, 60)
        rr = []
        for i in range(len(rp)):
            t = i / (len(rp) - 1)
            rr.append((ra[-5] * (1 - t) + rb[-5] * t) * (0.92 - 0.3 * math.sin(math.pi * t)))
        tube(bm, rp, [r * 0.55 for r in rr], 12)
        for (pts, rad, i) in twist(rp, rr, 2, 1.5, a * 0.7, 0.0, 1.0, 0.45, 0.52):
            tube(bm, pts, rad, 10)
            veins(pts, rad, 2, 500 + a * 7 + b + i * 3)
        # a few tendrils hang from each rib: thin, drooping, catching the light at their tips
        for k in range(3):
            r = random.Random(a * 31 + b * 7 + k)
            t = r.uniform(0.2, 0.8)
            j = int(t * (len(rp) - 1))
            s0 = rp[j] + Vector((0, 0, -rr[j] * 0.6))
            ln = r.uniform(2.0, 5.5)
            e = s0 + Vector((r.uniform(-1.2, 1.2), r.uniform(-1.2, 1.2), -ln))
            m1 = s0 + (e - s0) * 0.5 + Vector((r.uniform(-0.8, 0.8), r.uniform(-0.8, 0.8), 0.4))
            tp = bezier([s0, m1, e], 22)
            tr = [0.07 * (1 - 0.8 * (q / (len(tp) - 1))) + 0.012 for q in range(len(tp))]
            tube(bm, tp, tr, 6)
            veins(tp, tr, 1, 800 + a * 7 + b * 3 + k, (0.005, 0.009))
    # the vault's crown
    crowns = [(-0.2, -14.0, 11.6), (0.3, -5.0, 14.5), (-0.4, 3.8, 15.5), (0.5, 11.5, 16.1), (-0.3, 26.4, 15.7), (0.0, 34.7, 12.9)]
    cp = bezier([Vector(c) for c in crowns], 80)
    cr = [0.34 + 0.06 * nz(i * 0.3, 1, 1) for i in range(len(cp))]
    tube(bm, cp, cr, 10)
    veins(cp, cr, 4, 900)
    # across the side openings: thin branches, as in his left window
    for k in range(8):
        r = random.Random(40 + k)
        left = k < 3
        x0 = -6.6 if left else 7.0
        p0 = Vector((x0, r.uniform(11.0, 12.5) if k % 2 else r.uniform(24.5, 26.0), r.uniform(3.0, 10.0)))
        p1 = Vector((x0 + (-1.4 if left else 1.4) * r.random(), r.uniform(14.0, 23.0), r.uniform(2.0, 11.0)))
        p2 = Vector((x0 + (-0.3 if left else 0.3), r.uniform(12.5, 24.5), r.uniform(5.0, 13.0)))
        bp = bezier([p0, p1, p2], 30)
        br = [0.1 * (1 - 0.75 * (i / (len(bp) - 1))) + 0.02 for i in range(len(bp))]
        tube(bm, bp, br, 6)
        veins(bp, br, 1, 700 + k, (0.006, 0.011))

    me = bpy.data.meshes.new('nave_raw')
    bm.to_mesh(me)
    bm.free()
    raw = new_obj('nave_raw', me)
    rm = raw.modifiers.new('fuse', 'REMESH')
    rm.mode = 'VOXEL'
    rm.voxel_size = 0.05 if MODE == 'final' else 0.075
    rm.adaptivity = 0.0
    smm = raw.modifiers.new('soft', 'SMOOTH')
    smm.factor = 0.6
    smm.iterations = 8
    dg = bpy.context.evaluated_depsgraph_get()
    fused = bpy.data.meshes.new_from_object(raw.evaluated_get(dg))
    bpy.data.objects.remove(raw)
    smooth_all(fused)
    nave = new_obj('nave', fused, M['bark'])
    vme = bpy.data.meshes.new('veins')
    vb.to_mesh(vme)
    vb.free()
    smooth_all(vme)
    new_obj('veins', vme, M['vein'])
    print('nave', len(fused.polygons), 'faces;', vein_n[0], 'veins', len(vme.polygons), 'faces')
    return nave


def rock(c, s, seed, sink=0.3, sub=4):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1.0)
    o = Vector((seed * 3.7, seed * 1.3, seed * 2.1))
    for v in bm.verts:
        d = v.co.normalized()
        r = 1 + 0.2 * noise.fractal(d * 0.8 + o, 0.55, 2.0, 3) + 0.025 * noise.noise(d * 3.4 + o)
        p = d * r
        p.z = p.z if p.z > -0.2 else -0.2 + (p.z + 0.2) * 0.3
        v.co = Vector((p.x * s[0], p.y * s[1], p.z * s[2]))
    me = bpy.data.meshes.new('rock')
    bm.to_mesh(me)
    bm.free()
    smooth_all(me)
    ob = new_obj('rock', me, M['rock'])
    ob.location = (c[0], c[1], ground_z(c[0], c[1]) + s[2] * (0.5 - sink))
    ob.rotation_euler = (0.08 * nz(seed, 1, 1), 0.08 * nz(seed, 2, 2), 6.28 * abs(nz(seed, 3, 3)))
    return ob


def rocks():
    n = 0
    # the big ones near you, as in his painting (the long flat stone on the left, a round one on the right)
    rock((-3.4, 3.6), (1.8, 1.35, 0.5), 1, 0.3, 5)
    rock((3.2, 5.4), (1.3, 1.1, 0.7), 2, 0.3, 5)
    rock((-2.4, -2.4), (1.3, 1.1, 0.6), 3, 0.35, 4)
    rock((2.6, -1.6), (1.1, 1.0, 0.7), 4, 0.35, 4)
    rock((-1.9, 8.6), (1.0, 0.9, 0.55), 5, 0.3, 4)
    rock((2.4, 11.0), (1.3, 1.0, 0.7), 6, 0.3, 4)
    y = -12.0
    k = 10
    while y < 36.5:
        for side in (-1, 1):
            r = random.Random(k)
            k += 1
            if r.random() < 0.28:
                continue
            gap = r.uniform(0.2, 2.6)
            x = sx(y) + side * (sw(y) + gap)
            sz = r.uniform(0.3, 1.0) * (0.75 if y > 25 else 1.0)
            if abs(x) > 6.2 or abs(y) < 1.0 and abs(x) < 2.0:
                continue
            rock((x, y + r.uniform(-0.5, 0.5)), (sz * r.uniform(0.9, 1.5), sz * r.uniform(0.8, 1.3), sz * r.uniform(0.45, 0.8)), k, r.uniform(0.25, 0.45), 4 if sz > 0.7 else 3)
            n += 1
        # now and then a stone in the water itself
        r = random.Random(k * 7)
        if r.random() < 0.35 and y > 4:
            sz = r.uniform(0.22, 0.45)
            rock((sx(y) + r.uniform(-0.6, 0.6) * sw(y), y), (sz * 1.3, sz, sz * 0.7), k * 7, 0.45, 3)
            n += 1
        y += 1.25
    # the back wall: stone piled up behind the spring
    for i in range(16):
        r = random.Random(200 + i)
        x = r.uniform(-7.5, 7.5)
        yy = r.uniform(-19.0, -15.6)
        sz = r.uniform(1.6, 3.4)
        ob = rock((x, yy), (sz * 1.2, sz, sz * r.uniform(0.8, 1.4)), 200 + i, 0.1, 4)
        ob.location.z += r.uniform(0.0, 4.5)
        n += 1
    # along the island's edges, low stone under the side openings
    for i in range(14):
        r = random.Random(300 + i)
        side = -1 if i % 2 else 1
        yy = r.uniform(9.0, 29.0)
        sz = r.uniform(0.8, 1.8)
        rock((side * r.uniform(7.6, 10.5), yy), (sz * 1.3, sz, sz * 0.7), 300 + i, 0.3, 4)
        n += 1
    print('rocks', n + 6)


def pebbles():
    """small stones on the banks and at the water's edge, three sizes, every one turned its own way"""
    import numpy as np
    rs = np.random.default_rng(17)
    for i, (n, r) in enumerate(((1400, 0.05), (700, 0.09), (260, 0.16))):
        pts, nrm = [], []
        while len(pts) < n:
            y = rs.uniform(SPRING_Y + 0.5, LEDGE_Y - 0.5)
            side = 1 if rs.random() < 0.5 else -1
            d = rs.exponential(0.9) - 0.15
            x = sx(y) + side * (sw(y) + d)
            if abs(x) > 6.5 or (abs(y) < 0.8 and abs(x) < 1.2):
                continue
            pts.append((x, y, ground_z(x, y) + r * 0.25))
            v = rs.normal(size=3)
            nrm.append(v / np.linalg.norm(v))
        me = bpy.data.meshes.new('pebbles%d' % i)
        me.from_pydata(pts, [], [])
        me.vertices.foreach_set('normal', [c for v in nrm for c in v]) if hasattr(me.vertices[0], 'normal') and False else None
        host = new_obj('pebbles%d' % i, me)
        host.instance_type = 'VERTS'
        src = rock((0, -60 - i * 3), (r * 1.3, r, r * 0.6), 900 + i, 0.0, 2)
        src.location = (0, 0, 0)
        src.rotation_euler = (0, 0, 0)
        src.parent = host


def surface_points(obj, count, seed, offset=0.012, filt=None):
    me = obj.data
    me.calc_loop_triangles()
    import numpy as np
    tris = me.loop_triangles
    nt = len(tris)
    co = np.empty(len(me.vertices) * 3, dtype=np.float32)
    me.vertices.foreach_get('co', co)
    co = co.reshape(-1, 3)
    vi = np.empty(nt * 3, dtype=np.int32)
    tris.foreach_get('vertices', vi)
    vi = vi.reshape(-1, 3)
    a, b, c = co[vi[:, 0]], co[vi[:, 1]], co[vi[:, 2]]
    cr = np.cross(b - a, c - a)
    area = np.linalg.norm(cr, axis=1) * 0.5
    nrm = cr / np.maximum(1e-9, 2 * area)[:, None]
    rs = np.random.default_rng(seed)
    pick = rs.choice(nt, size=count * 2, p=area / area.sum())
    u, v = rs.random(count * 2), rs.random(count * 2)
    flip = u + v > 1
    u[flip], v[flip] = 1 - u[flip], 1 - v[flip]
    p = a[pick] + (b[pick] - a[pick]) * u[:, None] + (c[pick] - a[pick]) * v[:, None] + nrm[pick] * offset
    if filt is not None:
        p = p[filt(p)]
    return p[:count]


def cloud(name, pts, radius, m):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(map(float, p)) for p in pts], [], [])
    host = new_obj(name, me)
    host.instance_type = 'VERTS'
    sbm = bmesh.new()
    bmesh.ops.create_icosphere(sbm, subdivisions=1, radius=radius)
    sme = bpy.data.meshes.new(name + '_dot')
    sbm.to_mesh(sme)
    sbm.free()
    dot = new_obj(name + '_dot', sme, m)
    dot.parent = host
    return host


def sparks(nave):
    import numpy as np
    # luminous specks on the trunks and the vault (his painting is full of them), more low down and in the arch
    for i, (n, r) in enumerate(((2200, 0.005), (900, 0.008), (220, 0.013))):
        p = surface_points(nave, n, 11 + i, 0.012, lambda q: (q[:, 2] < 9) | (np.random.default_rng(3).random(len(q)) < 0.4))
        cloud('specks%d' % i, p, r, M['spark_t'])
    # glints and drifting gold on the water
    rs = np.random.default_rng(5)
    NW = 2000
    ys = SPRING_Y + 1 + (LEDGE_Y - 0.3 - SPRING_Y - 1) * rs.random(NW) ** 1.3
    cs = np.array([sx(y) for y in ys])
    ws = np.array([sw(y) for y in ys])
    xs = cs + np.tanh((rs.random(NW) * 2 - 1) * 1.6) / np.tanh(1.6) * ws * 0.9
    pts = np.stack([xs, ys, np.full(NW, 0.004)], 1)
    for i, (sl, r) in enumerate(((slice(0, 1300), 0.003), (slice(1300, 1850), 0.005), (slice(1850, NW), 0.008))):
        cloud('glints%d' % i, pts[sl], r, M['spark_w'])


def lights():
    sc = bpy.context.scene

    def area(name, loc, rot, size, color, power, shape='RECTANGLE', sy=None, cam=False):
        ld = bpy.data.lights.new(name, 'AREA')
        ld.shape = shape
        ld.size = size
        if sy:
            ld.size_y = sy
        ld.color = color
        ld.energy = power
        o = bpy.data.objects.new(name, ld)
        sc.collection.objects.link(o)
        o.location = loc
        o.rotation_euler = rot
        o.visible_camera = cam
        return o

    # the galaxy beyond the arch: the light of the whole house (rim light on the trunks, a bright road on the water)
    area('galaxy', (0, 52, 11.0), (math.radians(-82), 0, 0), 10.0, (0.72, 0.82, 1.0), 7000, 'RECTANGLE', 9.0)
    # the side openings: cooler on the left, the big one on the right a little warmer (its spiral galaxy)
    area('left', (-17, 18, 7), (0, math.radians(-90), 0), 10.0, (0.55, 0.6, 1.0), 2500, 'RECTANGLE', 9.0)
    area('right', (18, 19, 8), (0, math.radians(90), 0), 11.0, (0.95, 0.85, 1.0), 3500, 'RECTANGLE', 10.0)
    # the spring behind you glows up the back wall
    pl = bpy.data.lights.new('spring', 'POINT')
    pl.color = (0.3, 1.0, 0.92)
    pl.energy = 600
    pl.shadow_soft_size = 1.2
    o = bpy.data.objects.new('spring', pl)
    sc.collection.objects.link(o)
    o.location = (sx(SPRING_Y + 0.5), SPRING_Y + 0.5, 0.6)
    # a soft sky over the vault
    area('vault', (0, 12, 24), (0, 0, 0), 30.0, (0.4, 0.5, 1.0), 2000, 'DISK')


def world():
    sc = bpy.context.scene
    w = bpy.data.worlds.new('space')
    sc.world = w
    try:
        w.use_nodes = True
    except Exception:
        pass
    nt = w.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputWorld')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    n1 = tex_noise(nt, 2.2, 5, 0.6, tc.outputs['Generated'])
    n2 = tex_noise(nt, 5.0, 4, 0.6, tc.outputs['Generated'])
    neb = mix_rgb(nt, n1.outputs['Fac'], (0.004, 0.006, 0.02, 1), (0.05, 0.03, 0.12, 1))
    neb = mix_rgb(nt, maprange(nt, n2.outputs['Fac'], 0.55, 0.75, 0.0, 0.6, True), neb, (0.08, 0.12, 0.3, 1))
    # the galaxy's glow, looking in through the arch (direction +y, a little up)
    gd = nt.nodes.new('ShaderNodeVectorMath')
    gd.operation = 'DOT_PRODUCT'
    nt.links.new(tc.outputs['Generated'], gd.inputs[0])
    gd.inputs[1].default_value = (0.0, 0.96, 0.28)
    core = math_node(nt, 'POWER', math_node(nt, 'MAXIMUM', gd.outputs['Value'], 0.0), 60.0)
    halo = math_node(nt, 'POWER', math_node(nt, 'MAXIMUM', gd.outputs['Value'], 0.0), 8.0)
    glow = math_node(nt, 'ADD', math_node(nt, 'MULTIPLY', core, 6.0), math_node(nt, 'MULTIPLY', halo, 0.35))
    col = nt.nodes.new('ShaderNodeMix')
    col.data_type = 'RGBA'
    col.blend_type = 'ADD'
    nt.links.new(glow, col.inputs['Factor'])
    nt.links.new(neb, col.inputs[6])
    col.inputs[7].default_value = (0.75, 0.8, 1.0, 1)
    bg = nt.nodes.new('ShaderNodeBackground')
    nt.links.new(col.outputs[2], bg.inputs['Color'])
    bg.inputs['Strength'].default_value = 1.0
    nt.links.new(bg.outputs[0], out.inputs['Surface'])


# ---------- render ----------
def setup_render(samples, w, h):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    cy = sc.cycles
    cy.device = 'CPU'
    cy.samples = samples
    cy.use_adaptive_sampling = True
    cy.adaptive_threshold = 0.02
    cy.adaptive_min_samples = min(32, samples)
    cy.use_denoising = True
    cy.denoiser = 'OPENIMAGEDENOISE'
    cy.max_bounces = 8
    cy.diffuse_bounces = 3
    cy.glossy_bounces = 4
    cy.transmission_bounces = 6
    cy.transparent_max_bounces = 16
    cy.volume_bounces = 0
    cy.caustics_reflective = False
    cy.caustics_refractive = False
    cy.blur_glossy = 1.0
    cy.sample_clamp_indirect = 8.0
    sc.render.threads_mode = 'AUTO'
    sc.render.resolution_x, sc.render.resolution_y = int(w), int(h)
    sc.render.resolution_percentage = 100
    sc.render.film_transparent = True
    sc.render.filter_size = 1.2
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = 'AgX - Medium High Contrast'
    sc.view_settings.exposure = -0.3
    vl = sc.view_layers[0]
    vl.use_pass_position = True
    for nm in ('water', 'vein', 'phase', 'spark'):
        if nm not in vl.aovs:
            a = vl.aovs.add()
            a.name = nm
            a.type = 'VALUE'


def camera(kind, pitch_deg=-8.0, fov_deg=70.0, lon=None, lat=None):
    sc = bpy.context.scene
    cd = bpy.data.cameras.new('you')
    if kind == 'pano':
        cd.type = 'PANO'
        cd.panorama_type = 'EQUIRECTANGULAR'
        if lon:
            cd.longitude_min, cd.longitude_max = math.radians(lon[0]), math.radians(lon[1])
        if lat:
            cd.latitude_min, cd.latitude_max = math.radians(lat[0]), math.radians(lat[1])
    else:
        cd.type = 'PERSP'
        cd.sensor_fit = 'VERTICAL' if kind == 'tall' else 'HORIZONTAL'
        cd.angle = math.radians(fov_deg)
    cd.clip_start = 0.05
    cd.clip_end = 400
    o = bpy.data.objects.new('you', cd)
    sc.collection.objects.link(o)
    o.location = (0, 0, EYE)
    o.rotation_euler = (math.radians(90 + (pitch_deg if kind != 'pano' else 0)), 0, 0)
    sc.camera = o
    return o


def render(path_png, path_exr=None):
    sc = bpy.context.scene
    t0 = time.time()
    bpy.ops.render.render()
    img = bpy.data.images['Render Result']
    try:
        sc.render.image_settings.media_type = 'IMAGE'
    except Exception:
        pass
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.render.image_settings.color_depth = '16'
    img.save_render(path_png, scene=sc)
    if path_exr:
        try:
            sc.render.image_settings.media_type = 'MULTI_LAYER_IMAGE'
        except Exception:
            pass
        sc.render.image_settings.file_format = 'OPEN_EXR_MULTILAYER'
        sc.render.image_settings.color_depth = '32'
        img.save_render(path_exr, scene=sc)
    print('rendered', os.path.basename(path_png), '%.1fs' % (time.time() - t0))


if __name__ == '__main__':
    t0 = time.time()
    build()
    print('built in %.1fs' % (time.time() - t0))
    if MODE == 'preview':
        s = SCALE
        if ONLY in ('', 'tall'):
            setup_render(SAMPLES or 48, 390 * s, 844 * s)
            camera('tall', -8.0, 70.0)
            render(os.path.join(OUT, 'tall.png'))
        if ONLY in ('', 'wide'):
            setup_render(SAMPLES or 48, 844 * s, 390 * s)
            for o in [o for o in bpy.data.objects if o.type == 'CAMERA']:
                bpy.data.objects.remove(o)
            camera('wide', -6.0, 82.0)
            render(os.path.join(OUT, 'wide.png'))
        if ONLY == 'pano':
            setup_render(SAMPLES or 32, 1024 * s, 512 * s)
            camera('pano')
            render(os.path.join(OUT, 'pano.png'), os.path.join(OUT, 'pano.exr'))
    else:
        # the front, sharp (24 px a degree: Home's own view at its sharpest), and the whole way round, softer. In strips, each saved as
        # it is done: a run that is stopped picks up at the first strip missing (python home3d.py -- --mode final ... again)
        bpy.context.scene.render.use_persistent_data = True
        jobs = []
        if ONLY in ('', 'front'):
            jobs.append(('front', SAMPLES or 48, int(3840 * SCALE), int(2832 * SCALE), 8, dict(lon=(-80, 80), lat=(-62, 56))))
        if ONLY in ('', 'round'):
            jobs.append(('round', SAMPLES or 32, int(3072 * SCALE), int(1536 * SCALE), 4, {}))
        for name, spp, w, h, n, kw in jobs:
            for o in [o for o in bpy.data.objects if o.type == 'CAMERA']:
                bpy.data.objects.remove(o)
            setup_render(spp, w, h)
            camera('pano', **kw)
            r = bpy.context.scene.render
            r.use_border = True
            r.use_crop_to_border = True
            r.border_min_x, r.border_max_x = 0.0, 1.0
            for i in range(n):
                png = os.path.join(OUT, '%s_s%d.png' % (name, i))
                exr = os.path.join(OUT, '%s_s%d.exr' % (name, i))
                if os.path.exists(png) and os.path.exists(exr):
                    continue
                # each strip reaches OV rows into its neighbours, so the denoiser's edge never shows where two strips meet (pack.py)
                top, bot = max(0, i * h // n - OV), min(h, (i + 1) * h // n + OV)
                r.border_max_y = 1.0 - top / h
                r.border_min_y = 1.0 - bot / h
                render(png + '.part.png', exr + '.part.exr')
                os.replace(exr + '.part.exr', exr)
                os.replace(png + '.part.png', png)
                print('strip', name, i + 1, 'of', n, flush=True)
            r.use_border = False
    print('done in %.1fs' % (time.time() - t0))
