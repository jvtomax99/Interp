"""The right word: the whole set, modelled, lit and animated in code. 1 unit = 10 cm. See README.md.
   python3 scene.py <out dir> <first> <last> [step] [--w 1280] [--spp 48]"""
import bpy, bmesh, math, json, os, sys, random, time
import numpy as np
from mathutils import Vector, Matrix, Quaternion, Euler
H = os.path.dirname(os.path.abspath(__file__)); A = H + '/assets/'
FPS, END = 24, 288
TILES = json.load(open(H + '/../hub-blend/assets/icon-tiles.json'))['tiles']
rnd = random.Random(7)
def lin(h, k=1.0):
    c = [int(h[i:i+2], 16)/255 for i in (1, 3, 5)]; return [((x/12.92) if x <= .04045 else ((x+.055)/1.055)**2.4)*k for x in c] + [1]
clamp = lambda x, a=0., b=1.: max(a, min(b, x))
def ss(a, b, x): t = clamp((x-a)/(b-a)); return t*t*t*(t*(t*6-15)+10)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; col = sc.collection

# ---------- small helpers ----------
def mat(name, base='#808080', rough=.5, metal=0, **kw):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = lin(base) if isinstance(base, str) else base
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    for k, v in kw.items(): b.inputs[k.replace('_', ' ')].default_value = v
    return m
class G:   # a thin way to write shader nodes
    def __init__(s, m): s.t = m.node_tree; s.n = s.t.nodes; s.b = s.n.get('Principled BSDF')
    def add(s, ty, **kw):
        n = s.n.new('ShaderNode'+ty)
        for k, v in kw.items(): setattr(n, k, v)
        return n
    def l(s, a, b): s.t.links.new(a, b)
    def math(s, op, a, b=0., c=0.):
        n = s.add('Math', operation=op)
        for i, v in enumerate((a, b, c)):
            if hasattr(v, 'is_output'): s.l(v, n.inputs[i])
            else: n.inputs[i].default_value = v
        return n.outputs[0]
    def ramp(s, f, stops):
        n = s.add('ValToRGB'); s.l(f, n.inputs[0]); e = n.color_ramp.elements
        while len(e) < len(stops): e.new(.5)
        for x, (p, c) in zip(e, stops): x.position = p; x.color = c if len(c) == 4 else (*c, 1)
        return n.outputs[0]
    def noise(s, vec, scale, detail=4, rough=.5, dist=0.):
        n = s.add('TexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; n.inputs['Roughness'].default_value = rough; n.inputs['Distortion'].default_value = dist
        s.l(vec, n.inputs['Vector']); return n.outputs[0]
    def mapv(s, src, scale=(1, 1, 1), loc=(0, 0, 0)):
        n = s.add('Mapping'); n.inputs['Scale'].default_value = scale; n.inputs['Location'].default_value = loc; s.l(src, n.inputs['Vector']); return n.outputs[0]
    def bump(s, h, strength, dist=.02):
        n = s.add('Bump'); n.inputs['Strength'].default_value = strength; n.inputs['Distance'].default_value = dist; s.l(h, n.inputs['Height']); s.l(n.outputs[0], s.b.inputs['Normal']); return n
    def img(s, f, vec=None, ext='CLIP'):
        n = s.add('TexImage', extension=ext); n.image = bpy.data.images.load(A+f, check_existing=True)
        if vec: s.l(vec, n.inputs['Vector'])
        return n
    def key(s, sock, f, v): sock.default_value = v; sock.keyframe_insert('default_value', frame=f)
def obj(name, me, m=None, loc=(0, 0, 0), rot=(0, 0, 0), smooth=True, bevel=0, seg=3):
    if isinstance(me, bmesh.types.BMesh): d = bpy.data.meshes.new(name); me.to_mesh(d); me.free(); me = d
    o = bpy.data.objects.new(name, me); col.objects.link(o); o.location = loc; o.rotation_euler = rot
    if m: me.materials.append(m)
    if smooth and hasattr(me, 'shade_smooth'): me.shade_smooth()
    if bevel:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = seg; b.limit_method = 'ANGLE'; b.harden_normals = True
    return o
def box(sx, sy, sz):
    b = bmesh.new(); bmesh.ops.create_cube(b, size=1); bmesh.ops.scale(b, vec=(sx, sy, sz), verts=b.verts); return b
def rrect(w, h, r, n=12):
    return [(cx*(w/2-r)+r*math.cos(a), cy*(h/2-r)+r*math.sin(a)) for k, (cx, cy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))) for a in [math.radians(90*k+90*i/n) for i in range(n+1)]]
def slab(pts, z0, z1, uv=None):
    b = bmesh.new(); lo = [b.verts.new((*p, z0)) for p in pts]; up = [b.verts.new((*p, z1)) for p in pts]; n = len(pts)
    top = b.faces.new(up); b.faces.new(lo[::-1])
    for i in range(n): b.faces.new((lo[i], lo[(i+1) % n], up[(i+1) % n], up[i]))
    if uv:
        L = b.loops.layers.uv.new('UVMap')
        for f in b.faces:
            for l in f.loops: l[L].uv = (l.vert.co.x/uv[0]+.5, l.vert.co.y/uv[1]+.5)
    return b
def lathe(prof, n=96):
    b = bmesh.new(); rows = [[b.verts.new((r*math.cos(2*math.pi*i/n), r*math.sin(2*math.pi*i/n), z)) for i in range(n)] for r, z in prof]
    for a, c in zip(rows, rows[1:]):
        for i in range(n): b.faces.new((a[i], a[(i+1) % n], c[(i+1) % n], c[i]))
    bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-5); bmesh.ops.recalc_face_normals(b, faces=b.faces); return b
def tube(name, pts, r, m, extrude=0, tilt=None, cyc=False):
    c = bpy.data.curves.new(name, 'CURVE'); c.dimensions = '3D'; s = c.splines.new('NURBS'); s.points.add(len(pts)-1); s.use_endpoint_u = not cyc; s.use_cyclic_u = cyc; s.order_u = 4; s.resolution_u = 6
    for i, p in enumerate(pts): s.points[i].co = (*p, 1); s.points[i].tilt = tilt[i] if tilt else 0
    c.bevel_depth = r; c.bevel_resolution = 5; c.extrude = extrude; o = bpy.data.objects.new(name, c); col.objects.link(o); c.materials.append(m); return o

# ---------- desk ----------
wood = mat('walnut', rough=.32, Coat_Weight=.35, Coat_Roughness=.12); g = G(wood); tc = g.add('TexCoord').outputs['Object']
v = g.mapv(tc, (.35, 3.2, 3.2)); grain = g.noise(v, 2.2, 8, .62, 1.1); fine = g.noise(g.mapv(tc, (1.2, 42, 42)), 2.0, 5, .7)
mix = g.math('ADD', g.math('MULTIPLY', grain, .78), g.math('MULTIPLY', fine, .22))
g.l(g.ramp(mix, [(.3, lin('#1d0f08')), (.47, lin('#4a2a17')), (.6, lin('#6f4427')), (.75, lin('#3a2012'))]), g.b.inputs['Base Color'])
g.l(g.ramp(g.noise(tc, 1.7, 6, .6), [(.3, (.2,)*3), (.75, (.42,)*3)]), g.b.inputs['Roughness']); g.bump(fine, .18, .01)
obj('desk', box(16, 7.2, .5), wood, (0, .9, -.25), bevel=.05)

# ---------- phone ----------
PH = Matrix.Translation((-.12, -.35, 0)) @ Matrix.Rotation(math.radians(7), 4, 'Z')
body = mat('phone body', '#1b2350', .28, .9); pw, ph = .74, 1.56
o = obj('phone', slab(rrect(pw, ph, .125), .012, .088), body, bevel=.022, seg=4); o.matrix_world = PH
glass = mat('phone glass', '#020204', .06, Coat_Weight=1); g = G(glass); im = g.img('screen.png', g.add('UVMap').outputs[0], 'EXTEND')
g.l(im.outputs[0], g.b.inputs['Emission Color']); SCREEN = g.b.inputs['Emission Strength']; SCREEN.default_value = 0
sw, sh = pw-.035, ph-.035; o = obj('screen', slab(rrect(sw, sh, .108), .0885, .0905, (sw, sh)), glass, smooth=False); o.matrix_world = PH
phone_parts = [bpy.data.objects['phone'], bpy.data.objects['screen']]
scr = lambda u, v, z=.1: PH @ Vector(((u-.5)*sw, (.5-v)*sh, z))   # a point on the screen, from its top left

# ---------- mug, coffee, steam ----------
MUG = Vector((2.15, 1.15, 0)); cer = mat('mug', '#1d2766', .16, Coat_Weight=.6, Coat_Roughness=.05); g = G(cer)
geo = g.add('TexCoord').outputs['Object']; sep = g.add('SeparateXYZ'); g.l(geo, sep.inputs[0]); ang = g.math('ARCTAN2', sep.outputs[0], g.math('MULTIPLY', sep.outputs[1], -1.))
cmb = g.add('CombineXYZ'); g.l(g.math('ADD', g.math('MULTIPLY', ang, .43/.6), .5), cmb.inputs[0]); g.l(g.math('ADD', g.math('MULTIPLY', g.math('SUBTRACT', sep.outputs[2], .5), 1/.6), .5), cmb.inputs[1])
mk = g.img('mark-white.png', cmb.outputs[0]); mx = g.add('Mix', data_type='RGBA'); g.l(mk.outputs['Alpha'], mx.inputs[0]); mx.inputs[6].default_value = lin('#1d2766'); mx.inputs[7].default_value = lin('#f2f5fb'); g.l(mx.outputs[2], g.b.inputs['Base Color'])
obj('mug', lathe([(0, .0), (.36, 0), (.40, .02), (.43, .08), (.43, .92), (.424, .955), (.405, .96), (.388, .94), (.385, .1), (.33, .05), (0, .05)]), cer, MUG, (0, 0, math.radians(-14)))
tube('handle', [(.40, 0, .78), (.52, 0, .82), (.70, 0, .74), (.74, 0, .5), (.68, 0, .28), (.52, 0, .2), (.40, 0, .24)], .052, cer).matrix_world = Matrix.Translation(MUG) @ Matrix.Rotation(math.radians(28), 4, 'Z')
cof = mat('coffee', '#1a0b05', .04, IOR=1.33); g = G(cof); s2 = g.add('SeparateXYZ'); g.l(g.add('TexCoord').outputs['Object'], s2.inputs[0])
rad = g.math('SQRT', g.math('ADD', g.math('MULTIPLY', s2.outputs[0], s2.outputs[0]), g.math('MULTIPLY', s2.outputs[1], s2.outputs[1])))
ph_ = g.add('Value'); amp = g.add('Value'); wav = g.math('SINE', g.math('SUBTRACT', g.math('MULTIPLY', rad, 62.), ph_.outputs[0])); g.bump(g.math('MULTIPLY', wav, amp.outputs[0]), 1., .02)
b = bmesh.new(); bmesh.ops.create_circle(b, cap_ends=True, segments=96, radius=.39); obj('coffee', b, cof, MUG+Vector((0, 0, .84)))
for f in range(1, END+1):
    ph_.outputs[0].default_value = f*.9; ph_.outputs[0].keyframe_insert('default_value', frame=f)
    amp.outputs[0].default_value = max([math.exp(-(f-k)/11.) if f >= k else 0 for k in (18, 32)]); amp.outputs[0].keyframe_insert('default_value', frame=f)
stm = bpy.data.materials.new('steam'); stm.use_nodes = True; g = G(stm); g.n.clear(); out = g.add('OutputMaterial'); uv = g.add('TexCoord'); sx = g.add('SeparateXYZ'); g.l(uv.outputs['Generated'], sx.inputs[0])
mp = g.add('Mapping'); mp.inputs['Scale'].default_value = (1.9, 1, 1.5); g.l(uv.outputs['Generated'], mp.inputs[0]); nz = g.noise(mp.outputs[0], 1.5, 3, .5, 1.6)
for f in (1, END): mp.inputs['Location'].default_value = (0, f*.004, -f*.021); mp.inputs['Location'].keyframe_insert('default_value', frame=f)
edge = g.math('POWER', g.math('SINE', g.math('MULTIPLY', sx.outputs[0], math.pi)), 2.2); vert = g.math('MULTIPLY', g.math('SMOOTH_MIN', g.math('MULTIPLY', sx.outputs[2], 5.), 1., .2), g.math('POWER', g.math('SUBTRACT', 1., sx.outputs[2]), 1.3))
al = g.math('MULTIPLY', g.math('MULTIPLY', edge, vert), g.math('MULTIPLY', g.math('POWER', g.math('MAXIMUM', g.math('SUBTRACT', nz, .4), 0), 1.2), 1.9))
mxs = g.add('MixShader'); g.l(g.math('MINIMUM', al, .6), mxs.inputs[0]); g.l(g.add('BsdfTransparent').outputs[0], mxs.inputs[1]); df = g.add('BsdfTranslucent'); df.inputs[0].default_value = (.95, .97, 1, 1); g.l(df.outputs[0], mxs.inputs[2]); g.l(mxs.outputs[0], out.inputs[0])
for i in range(2):
    s = obj(f'steam{i}', box(.8, .001, 1.7), stm, MUG+Vector((.03*i, .12*(i*2-1), 1.72)), (0, 0, .25*(i*2-1)), smooth=False); s.visible_shadow = False

# ---------- notepad, pen, badge ----------
NP = Matrix.Translation((-1.85, -.15, 0)) @ Matrix.Rotation(math.radians(16), 4, 'Z'); pap = mat('paper', '#f4efe2', .85); g = G(pap); g.l(g.img('notes.png', g.add('UVMap').outputs[0], 'EXTEND').outputs[0], g.b.inputs['Base Color'])
card = mat('card', '#252E6D', .5); wire = mat('wire', '#c9ccd4', .22, 1)
for i in range(7):
    o = obj(f'page{i}', slab(rrect(1.05, 1.5, .03, 4), .03+i*.011, .038+i*.011, (1.05, 1.5)), pap, smooth=False); o.matrix_world = NP @ Matrix.Rotation(rnd.uniform(-.006, .006), 4, 'Z')
obj('back', slab(rrect(1.08, 1.53, .04, 4), 0, .026), card, smooth=False).matrix_world = NP
for i in range(19):
    b = bmesh.new(); o = tube(f'ring{i}', [(-.468+i*.052, .75+.055*math.cos(a), .06+.062*math.sin(a)) for a in np.linspace(0, 2*math.pi, 10)[:-1]], .0075, wire, cyc=True); o.matrix_world = NP
navy = mat('pen', '#141c55', .18, Coat_Weight=.8); PEN = NP @ Matrix.Translation((.2, -.18, .155)) @ Matrix.Rotation(math.radians(38), 4, 'Z') @ Matrix.Rotation(math.radians(90), 4, 'X')
obj('pen', lathe([(0, -.70), (.012, -.69), (.02, -.64), (.043, -.52), (.05, -.45), (.05, .62), (.046, .66), (0, .66)], 40), navy).matrix_world = PEN
obj('pen metal', lathe([(.0515, .02), (.054, .025), (.054, .075), (.0515, .08)], 40), wire).matrix_world = PEN
obj('clip', box(.022, .012, .46), wire, bevel=.004).matrix_world = PEN @ Matrix.Translation((0, .062, .4))
obj('tip', lathe([(0, -.75), (.006, -.745), (.013, -.69), (.02, -.64)], 24), wire).matrix_world = PEN
BD = Matrix.Translation((1.2, -.62, 0)) @ Matrix.Rotation(math.radians(-19), 4, 'Z'); bdm = mat('badge', '#ffffff', .3, Coat_Weight=.9, Coat_Roughness=.06); g = G(bdm); g.l(g.img('badge.png', g.add('UVMap').outputs[0], 'EXTEND').outputs[0], g.b.inputs['Base Color'])
obj('badge', slab(rrect(.56, .864, .04), .012, .026, (.56, .864)), bdm, smooth=False, bevel=.003, seg=2).matrix_world = BD
rib = mat('lanyard', '#0F5FA6', .75, Sheen_Weight=.4); g = G(rib); g.bump(g.noise(g.mapv(g.add('TexCoord').outputs['Object'], (60, 60, 60)), 3., 2), .3, .004)
top = BD @ Vector((0, .385, .03)); obj('clasp', box(.1, .16, .03), wire, bevel=.01).matrix_world = BD @ Matrix.Translation((0, .46, .035))
P = [top+Vector(p) for p in ((.03, .13, .02), (.10, .32, .02), (.35, .62, .02), (.85, .72, .02), (1.35, .45, .03), (1.75, .05, .02), (2.3, .1, .02), (3.0, .5, .02))]
tube('lanyard a', P, .004, rib, .045, [math.pi/2]*len(P))
P = [top+Vector(p) for p in ((.02, .13, .035), (.0, .36, .035), (.15, .78, .035), (.62, .98, .035), (1.2, .78, .045), (1.62, .34, .05), (2.2, -.12, .035), (3.0, -.2, .035))]
tube('lanyard b', P, .004, rib, .045, [math.pi/2]*len(P))

# ---------- window, rain on the glass ----------
WY = 4.45; frame = mat('frame', '#2a3040', .45)
for x, z, sx, sz in ((-2.75, 5, .2, 10), (3.35, 5, .2, 10), (0, .28, 18, .3), (9, 5, .2, 10), (-9, 5, .2, 10)): obj('frame', box(sx, .3, sz), frame, (x, WY-.02, z), bevel=.03)
drop = mat('water', '#ffffff', 0, Transmission_Weight=1, IOR=1.16)
ico = bmesh.new(); bmesh.ops.create_icosphere(ico, subdivisions=2, radius=1); V = np.array([v.co for v in ico.verts]); Fc = np.array([[v.index for v in f.verts] for f in ico.faces]); ico.free()
def drops(name, items):
    vs, fs = [], []
    for k, (x, z, r, e) in enumerate(items):
        q = V*np.array([r, r*.42, r*e]); q[:, 2] -= np.where(V[:, 2] > 0, 0, 0); q[:, 0] *= 1-.28*np.clip(V[:, 2], 0, 1); vs.append(q+np.array([x, 0, z])); fs.append(Fc+k*len(V))
    m = bpy.data.meshes.new(name); m.from_pydata(np.concatenate(vs).tolist(), [], np.concatenate(fs).tolist()); o = obj(name, m, drop, (0, WY-.2, 0)); o.visible_shadow = False; o.visible_diffuse = False; return o
drops('rain', [(rnd.uniform(-5.6, 5.6), rnd.uniform(.4, 6.2), .018+.062*rnd.random()**3.2, rnd.uniform(1, 1.35)) for _ in range(1100)])
runs = []
for i in range(16):
    x = rnd.uniform(-4.6, 4.9); o = drops(f'run{i}', [(0, 0, rnd.uniform(.055, .085), 1.5)] + [(rnd.uniform(-.02, .02), .13+.12*j+rnd.uniform(-.03, .03), rnd.uniform(.014, .03), 1.2) for j in range(rnd.randint(4, 12))]); runs.append((o, x, rnd.uniform(.8, 6.5), rnd.uniform(.006, .022), rnd.random()*9))
for o, x, z0, sp, ph0 in runs:
    z = z0
    for f in range(1, END+1):
        z -= sp*max(0, math.sin(f*.09+ph0)+.45); z = z if z > .3 else 6.6; o.location = (x+.03*math.sin(z*5+ph0), WY-.2, z); o.keyframe_insert('location', frame=f)

# ---------- outside: sky, buildings, lights ----------
def emis(name): m = bpy.data.materials.new(name); m.use_nodes = True; g = G(m); g.n.clear(); return m, g, g.add('OutputMaterial')
sky, g, out = emis('sky'); tcg = g.add('TexCoord').outputs['Generated']; sz = g.add('SeparateXYZ'); g.l(tcg, sz.inputs[0]); cl = g.noise(g.mapv(tcg, (5, 1, 16)), 1.6, 7, .58, .4); hgt = g.math('ADD', sz.outputs[2], g.math('MULTIPLY', g.math('SUBTRACT', cl, .5), .16))
night = g.ramp(hgt, [(.0, lin('#31507f')), (.25, lin('#1f3a6b')), (.5, lin('#122450')), (1, lin('#070f28'))]); dawn = g.ramp(hgt, [(.0, lin('#ffb072')), (.17, lin('#ff9f7c')), (.34, lin('#d98aa0')), (.6, lin('#6f83c0')), (1, lin('#2f4f94'))])
mx = g.add('Mix', data_type='RGBA'); DAWN = mx.inputs[0]; g.l(night, mx.inputs[6]); g.l(dawn, mx.inputs[7]); em = g.add('Emission'); g.l(mx.outputs[2], em.inputs[0]); SKYK = em.inputs[1]; g.l(em.outputs[0], out.inputs[0])
o = obj('sky', box(120, .1, 44), sky, (0, 62, 14), smooth=False); o.visible_shadow = False
bl = bpy.data.materials.new('building'); bl.use_nodes = True; g = G(bl); g.b.inputs['Base Color'].default_value = lin('#141c34'); g.b.inputs['Roughness'].default_value = .6; uvn = g.add('UVMap').outputs[0]
bl.cycles.emission_sampling = 'NONE'; im = g.img('windows.png', uvn, 'REPEAT'); im.interpolation = 'Closest'; g.l(im.outputs[0], g.b.inputs['Emission Color']); WINK = g.b.inputs['Emission Strength']
for i in range(26):
    far = i >= 12; w = rnd.uniform(2.6, 5.2); h = rnd.uniform(4, 8.2) if far else rnd.uniform(1.5, 4.4); x = -26+(i % 13)*4.3+rnd.uniform(-1, 1); y = 46 if far else 30+rnd.uniform(0, 6); b = box(w, 3, h); L = b.loops.layers.uv.new('UVMap'); u0 = rnd.random()
    for f in b.faces:
        for l in f.loops: l[L].uv = (u0+l.vert.co.x/10, l.vert.co.z/20+u0)
    o = obj('bld', b, bl, (x, y, h/2-3), smooth=False); o.visible_diffuse = False
for i in range(52):
    c, k = rnd.choice([('#ffb45e', 22), ('#ffd9a0', 20), ('#ff3b30', 14), ('#ffffff', 22), ('#5fd0ff', 12), ('#ffa23d', 24), ('#37e0a0', 8)]); m, g, out = emis('light'); e = g.add('Emission'); e.inputs[0].default_value = lin(c); e.inputs[1].default_value = k*rnd.uniform(.35, 1); g.l(e.outputs[0], out.inputs[0]); m.cycles.emission_sampling = 'NONE'
    b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=1, radius=rnd.uniform(.05, .11)); y = rnd.uniform(16, 29); x0 = rnd.uniform(-15, 15); z = rnd.choice([rnd.uniform(-1.4, .1), rnd.uniform(-1.2, 1.1)]); o = obj('light', b, m, (x0, y, z)); o.visible_diffuse = False; o.visible_shadow = False
    if z < .2 and i % 2:
        sp = rnd.uniform(-.045, .045)
        for f in (1, END): o.location.x = x0+sp*f; o.keyframe_insert('location', frame=f)

# ---------- the ring ----------
AX = Vector((math.cos(math.radians(41)), -math.sin(math.radians(41)), 0)); UP = Vector((0, 0, 1)); RT = Vector((-AX.y, AX.x, 0)); C = Vector((.12, .35, 1.74)); S = 3.2
face = Matrix((RT, UP, AX)).transposed()   # columns: picture right, up, toward the reader
B0, STAG, FLY, TH = 94, 2.5, 30, .1
def tile_mat(c):
    m = mat('tile '+c, c, .14, Coat_Weight=1, Coat_Roughness=.03, Subsurface_Weight=.0); g = G(m); g.b.inputs['Emission Color'].default_value = lin(c); g.b.inputs['Emission Strength'].default_value = {'#252e6d': .45, '#134a91': .3}.get(c, .16); return m
tm = {c: tile_mat(c) for c in {t['color'] for t in TILES}}
order = sorted(range(16), key=lambda i: math.atan2(TILES[i]['y'], TILES[i]['x'])); tiles = []; LAND = []
for k, i in enumerate(order):
    t = TILES[i]; o = obj(f'tile{i}', box(t['w']*S*.965, t['h']*S*.965, TH), tm[t['color']], bevel=.018, seg=4); o.rotation_mode = 'QUATERNION'; tiles.append((o, t, B0+k*STAG)); LAND.append(B0+k*STAG+FLY)
RINGROT = lambda f: -math.pi/2*(1-ss(140, 212, f)) - .055*math.exp(-max(0, f-212)/7)*math.sin(max(0, f-212)*.75)*(f > 212)
def tile_at(t, t0, f, k):
    a = RINGROT(f); x, y = t['x']*S, -t['y']*S; X, Y = x*math.cos(a)-y*math.sin(a), x*math.sin(a)+y*math.cos(a); q1 = (face @ Matrix.Rotation(a-math.radians(t['rot']), 3, 'Z')).to_quaternion()
    u = clamp((f-t0)/FLY); end = C+RT*X+UP*Y; st = scr(.19+(t['x'])*.12, .184+t['y']*.055, .10)
    e = 1-(1-u)**3; sw_ = 1-e; mid = Vector((-.35, .1, .9)); p = st.lerp(mid, e).lerp(mid.lerp(end, e), e); th = 5.2*sw_+k*.4; r = .62*math.sin(math.pi*min(1, e))*(1-e*.55); p += Vector((math.cos(th)*r, math.sin(th)*r*.8, .1*math.sin(th*2)*r))
    g_ = f-(t0+FLY); p += AX*(-.10*math.exp(-g_/4.5)*math.cos(g_*.85)*(1 if g_ >= 0 else 0)) if g_ >= 0 else AX*(-.10*ss(.7, 1, u))
    q0 = PH.to_quaternion(); spin = Quaternion(Vector((math.sin(k*2.1), math.cos(k*1.3), .5)).normalized(), 7.5*(1-e)*ss(0, .15, u)); q = spin @ q0.slerp(q1, ss(.1, .95, u)); return p, q, .085+.915*ss(0, .62, u)
for k, (o, t, t0) in enumerate(tiles):
    for f in range(1, END+1):
        if f < t0-1: o.hide_render = True
        else: o.hide_render = False
        if f in (1, int(t0)-1, int(t0)): o.keyframe_insert('hide_render', frame=f)
        if f >= t0-2: p, q, s_ = tile_at(t, t0, f, k); o.location, o.rotation_quaternion, o.scale = p, q, (s_,)*3; [o.keyframe_insert(c_, frame=f) for c_ in ('location', 'rotation_quaternion', 'scale')]

# ---------- the words ----------
font = bpy.data.fonts.load('/usr/share/fonts/opentype/inter/Inter-SemiBold.otf'); SZ = .64
def word_mat(name, base, glow, gs, keep):
    """keep=-1 shows only what is still behind the ring's plane, +1 only what has come through; the cut itself glows."""
    m = mat(name, base, .16, Coat_Weight=1, Coat_Roughness=.03); g = G(m); g.b.inputs['Emission Color'].default_value = lin(glow); pos = g.add('NewGeometry').outputs['Position']; d = g.add('VectorMath', operation='DOT_PRODUCT'); g.l(pos, d.inputs[0]); d.inputs[1].default_value = AX
    s = g.math('SUBTRACT', d.outputs['Value'], C.dot(AX)); hot = g.math('EXPONENT', g.math('MULTIPLY', g.math('ABSOLUTE', s), -26.)); g.l(g.math('ADD', g.math('MULTIPLY', hot, 7.), gs), g.b.inputs['Emission Strength'])
    out = g.n['Material Output']; mx = g.add('MixShader'); g.l(g.math('GREATER_THAN', g.math('MULTIPLY', s, keep), 0.), mx.inputs[0]); g.l(g.add('BsdfTransparent').outputs[0], mx.inputs[1]); g.l(g.b.outputs[0], mx.inputs[2]); g.l(mx.outputs[0], out.inputs[0]); return m
TRK = .045
def word(txt, m):
    out = []
    def width(s): c = bpy.data.curves.new('w', 'FONT'); c.body = s; c.font = font; c.size = SZ; o = bpy.data.objects.new('w', c); col.objects.link(o); bpy.context.view_layer.update(); w = o.dimensions.x; bpy.data.objects.remove(o); return w
    full = width(txt)+TRK*(len(txt)-1)
    for i, ch in enumerate(txt):
        c = bpy.data.curves.new(ch, 'FONT'); c.body = ch; c.font = font; c.size = SZ; c.extrude = .032; c.bevel_depth = .009; c.bevel_resolution = 3; c.resolution_u = 10; c.offset = -.004; o = bpy.data.objects.new('L_'+ch, c); col.objects.link(o); c.materials.append(m); o.rotation_mode = 'QUATERNION'
        out.append((o, width('|'+txt[:i]+'|')-width('||')+TRK*i-full/2))
    return out, full
quat = lambda x: Matrix((x, UP, x.cross(UP))).transposed().to_quaternion()
tq = quat(AX); fl = quat(Vector((math.cos(.10), math.sin(.10), 0))); fr = quat(Vector((math.cos(.13), -math.sin(.13), 0)))   # through the ring; facing the reader on the left, on the right
ES, wes = word('dolor', word_mat('dolor', '#01b8e6', '#0fc0ee', .62, -1)); EN, wen = word('pain', word_mat('pain', '#fff8ee', '#ffe9d0', 1.35, 1))
D0 = -(wes/2+.22); e0 = D0+wes/2-wen/2-.10; TOT = wen/2+.34-e0; DROP = -.215
def slide(f): return TOT*ss(154, 218, f)
def put(o, c, q, x, k, f): o.location = c+q @ Vector((x*k, DROP*k, 0)); o.rotation_quaternion = q; o.scale = (k,)*3; [o.keyframe_insert(c_, frame=f) for c_ in ('location', 'rotation_quaternion', 'scale')]
L0 = C+Vector((-1.62, -.35, .04)); R0 = C+Vector((1.62, -.7, -.02)); W0 = 56
for i, (o, x) in enumerate(ES):
    for f in range(1, END+1):
        t0 = W0+i*5; u = clamp((f-t0)/44.); hid = f < t0 or slide(f)+D0+x > .08; o.hide_render = hid; o.keyframe_insert('hide_render', frame=f)
        h = ss(130, 166, f); q = fl.slerp(tq, h); k = 1.12+(1-1.12)*h; c = L0.lerp(C+AX*(D0+slide(f)), h)+Vector((0, .25*math.sin(math.pi*h), .015*math.sin(f*.09+i*.7)*(1-h)))
        if u < 1:
            e = .35*u*u*(3-2*u)+.65*ss(0, 1, u); en = c+q @ Vector((x*k, DROP*k, 0)); st = scr(.27+i*.022, .322, .1); o.location = st.lerp(en, e)+Vector((.5*math.sin(math.pi*e), 0, .06*math.sin(math.pi*u))); o.rotation_quaternion = PH.to_quaternion().slerp(q, ss(.05, .85, u)); o.scale = (.09+(k-.09)*ss(0, .85, u),)*3
            [o.keyframe_insert(c_, frame=f) for c_ in ('location', 'rotation_quaternion', 'scale')]
        else: put(o, c, q, x, k, f)
for i, (o, x) in enumerate(EN):
    for f in range(142, END+1):
        s_ = e0+slide(f); o.hide_render = s_+x+.55 < 0; o.keyframe_insert('hide_render', frame=f); h = ss(200, 234, f); k = 1+.36*h
        put(o, (C+AX*s_).lerp(R0, h)+Vector((0, 0, .014*math.sin((f-234)*.07)*ss(234, 252, f))), tq.slerp(fr, h), x, k, f)

# ---------- light ----------
def area(name, loc, look, size, power, color, sy=None):
    l = bpy.data.lights.new(name, 'AREA'); l.energy = power; l.color = lin(color)[:3]; l.size = size; l.shape = 'RECTANGLE'; l.size_y = sy or size; o = bpy.data.objects.new(name, l); col.objects.link(o); o.location = loc; o.rotation_euler = (Vector(look)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False; o.visible_glossy = o.visible_transmission = name != 'window light'; return o
def lkey(o, pts):
    for f, p in pts: o.data.energy = p; o.data.keyframe_insert('energy', frame=f)
win = area('window light', (.5, 4.0, 3.4), (0, 0, .6), 6, 60, '#6f9bff', 4); lkey(win, [(1, 120), (60, 90), (132, 85), (242, 150)])
for f, c in ((1, '#6f9bff'), (142, '#7f9dff'), (237, '#ffc39c')): win.data.color = lin(c)[:3]; win.data.keyframe_insert('color', frame=f)
key = area('soft key', (-4.2, -4.8, 5.2), (.2, .2, 1.4), 3.2, 90, '#cfe0ff'); lkey(key, [(1, 60), (44, 95), (90, 85), (162, 150), (242, 210)])
strip = area('strip', (4.6, -2.2, 3.2), (.3, .3, 1.7), .5, 40, '#9fe6ff', 3.5); lkey(strip, [(1, 45), (50, 45), (102, 75), (162, 65), (242, 70)])
swp = area('sweep', (7, -3.5, 2.4), (0, -3.5, 1.7), .5, 0, '#ffe9d6', 6); lkey(swp, [(1, 0), (212, 0), (216, 170), (246, 170), (252, 0)])
for f in range(210, 254): swp.location.y = -3.6+8.6*ss(212, 250, f); swp.keyframe_insert('location', frame=f)
card_ = area('sheen', (8.5, 2.6, 5.2), (0, 0, 1.7), 5, 55, '#bfe4ff', 3)
sun = bpy.data.lights.new('sun', 'SUN'); sun.angle = .05; sun.color = lin('#ffb27a')[:3]; so = bpy.data.objects.new('sun', sun); col.objects.link(so); so.rotation_euler = (-Vector((3.6, 10, 2.9))).to_track_quat('-Z', 'Y').to_euler()
for f, p in ((1, 0), (152, 0), (244, 2.4)): sun.energy = p; sun.keyframe_insert('energy', frame=f)
for f, d_, k in ((1, 0, .5), (132, .06, .55), (246, 1, 1.0)): G(sky).key(DAWN, f, d_); G(sky).key(SKYK, f, k)
for f, k in ((1, 1.05), (142, .95), (244, .5)): G(bl).key(WINK, f, k)
for f, k in ((1, 0), (16, 0), (19, 1.1), (22, .66), (122, .7), (212, .62)): G(glass).key(SCREEN, f, k)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = lin('#22345e'); w.node_tree.nodes['Background'].inputs[1].default_value = .16
pl = bpy.data.lights.new('spark', 'POINT'); pl.color = lin('#8fe6ff')[:3]; pl.shadow_soft_size = .12; po = bpy.data.objects.new('spark', pl); col.objects.link(po); po.location = C; po.visible_camera = False
for f, p in ((1, 0), (148, 0), (170, 26), (197, 26), (218, 3)): pl.energy = p; pl.keyframe_insert('energy', frame=f)

# the buzz: the phone shivers twice
for f in range(1, 48):
    a = max([math.exp(-((f-c)/4.5)**4) for c in (18, 32)]); j = a*(1 if f % 2 else -1)
    for o in phone_parts: o.matrix_world = PH @ Matrix.Translation((j*.006, 0, 0)) @ Matrix.Rotation(j*.006, 4, 'Z'); o.keyframe_insert('location', frame=f); o.keyframe_insert('rotation_euler', frame=f)

# ---------- camera ----------
cd = bpy.data.cameras.new('cam'); cam = bpy.data.objects.new('cam', cd); col.objects.link(cam); sc.camera = cam; cd.lens = 42; cd.dof.use_dof = True; cd.dof.aperture_blades = 7; cam.rotation_mode = 'QUATERNION'; prev = None
def cam_at(f):
    h = ss(6, 44, f); a = ss(50, 116, f); b = ss(152, 238, f); d = ss(162, END+40, f)
    p = Vector((.95, -2.7, .66)).lerp(Vector((.16, -1.62, 1.36)), h).lerp(Vector((-.05, -7.35, 1.98)), a)+Vector((.55, .0, 0))*b+Vector((0, .22, -.03))*d; look = Vector((-.05, .3, .30)).lerp(Vector((-.10, -.02, .1)), h).lerp(Vector((-.05, .2, 1.34)), a)+Vector((.42, 0, 0))*b
    p += Vector((.012*math.sin(f*.071), 0, .010*math.sin(f*.093+1)))*(.4+.6*a)
    foc = scr(.5, .7).lerp(scr(.4, .322), ss(4, 34, f)).lerp(C+Vector((0, -.35, 0)), ss(58, 96, f)); foc = foc.lerp(R0, ss(192, 228, f)*.7); return p, look, foc
for f in range(1, END+1):
    p, look, foc = cam_at(f); q = (look-p).to_track_quat('-Z', 'Y'); q = -q if prev and q.dot(prev) < 0 else q; prev = q; cam.location = p; cam.rotation_quaternion = q; cd.dof.focus_distance = (foc-p).dot((look-p).normalized()); cd.dof.aperture_fstop = .42-.22*ss(52, 120, f)
    cam.keyframe_insert('location', frame=f); cam.keyframe_insert('rotation_quaternion', frame=f); cd.dof.keyframe_insert('focus_distance', frame=f); cd.dof.keyframe_insert('aperture_fstop', frame=f)

if __name__ == '__main__':
    a = sys.argv; opt = lambda n, d: type(d)(a[a.index(n)+1]) if n in a else d; out = os.path.abspath(a[1]); frames = [int(x) for x in a[2].split(',')] if ',' in a[2] else range(int(a[2]), int(a[3])+1, int(a[4]) if len(a) > 4 and a[4].isdigit() else 1); os.makedirs(out, exist_ok=True)
    r = sc.render; r.engine = 'CYCLES'; W_ = opt('--w', 1280); r.resolution_x = W_; r.resolution_y = W_*9//16; r.fps = FPS; r.use_motion_blur = True; r.motion_blur_shutter = .45; r.use_persistent_data = True
    c = sc.cycles; c.device = 'CPU'; c.samples = opt('--spp', 48); c.use_adaptive_sampling = True; c.adaptive_threshold = opt('--noise', .03); c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.max_bounces = 6; c.diffuse_bounces = 2; c.glossy_bounces = 3; c.transmission_bounces = 5; c.transparent_max_bounces = 8; c.sample_clamp_indirect = 4; c.caustics_reflective = c.caustics_refractive = False
    sc.view_settings.view_transform = 'AgX'; sc.view_settings.exposure = .38; sc.view_settings.look = 'AgX - Medium High Contrast'; r.image_settings.file_format = 'PNG'; r.image_settings.color_depth = '8'
    for f in frames:
        p = f'{out}/{f:04d}.png'
        if os.path.exists(p): continue
        t = time.time(); sc.frame_set(f); r.filepath = p; bpy.ops.render.render(write_still=True); print('FRAME', f, round(time.time()-t, 1), flush=True)
