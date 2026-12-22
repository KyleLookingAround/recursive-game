"""The lab's furniture, people, robots and trees as small solid models, built from boxes, cylinders and balls (Blender's
Python package). Units are tiles; z is up; every model stands on the ground at the origin. Seeded: the same every time."""
import math, random
import bpy
from mathutils import Vector
from pose import TURN, figure

MATS = {}
def rgb(h):
    v = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]; return [c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4 for c in v]
WOODS = ('#8a5f3e', '#6d4930', '#a67a52', '#5a4030', '#6b4a34', '#7a5a44')
def mat(h, rough=.75, glow=0, metal=0, kind=None):
    """One material for each colour, never one flat tone: it is mottled a little darker and lighter, each solid takes a shade of its own, edges are
    rounded in the shading, and corners where two faces meet are darker, as dust and shadow make them. `kind`: wood (a grain along the longest side),
    leaf and skin (light passes through), cloth (soft and matt), plain (none of it: glass, lit things)."""
    kind = kind or ('plain' if glow or rough < .35 else 'wood' if h in WOODS else None); k = (h, rough, glow, metal, kind)
    if k in MATS: return MATS[k]
    m = bpy.data.materials.new(str(k)); m.use_nodes = True; T = m.node_tree; N = T.nodes; b = N['Principled BSDF']; L = T.links.new; col = (*rgb(h), 1)
    b.inputs['Base Color'].default_value = col; b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if glow: b.inputs['Emission Color'].default_value = col; b.inputs['Emission Strength'].default_value = glow
    if kind != 'plain':
        tc = N.new('ShaderNodeTexCoord'); info = N.new('ShaderNodeObjectInfo'); geo = N.new('ShaderNodeNewGeometry')
        def math_(op, a, b_=None, c=None):
            n = N.new('ShaderNodeMath'); n.operation = op
            for i, v in enumerate((a, b_, c)):
                if v is None: continue
                if isinstance(v, (int, float)): n.inputs[i].default_value = v
                else: L(v, n.inputs[i])
            return n.outputs[0]
        n1 = N.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = 30 if kind == 'cloth' else 4; n1.inputs['Detail'].default_value = 5; n1.inputs['Roughness'].default_value = .65; L(tc.outputs['Object'], n1.inputs['Vector'])
        if kind == 'wood':  # grain: noise stretched along the solid's length
            mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.7, 30, 30); L(tc.outputs['Object'], mp.inputs['Vector']); L(mp.outputs[0], n1.inputs['Vector']); n1.inputs['Scale'].default_value = 2.5
        amp = .7 if kind == 'wood' else .36
        tone = math_('MULTIPLY_ADD', n1.outputs['Fac'], amp, 1 - amp * .55)                 # the mottle or the grain
        own = math_('MULTIPLY_ADD', info.outputs['Random'], .22, .89)                        # each solid a shade of its own
        ao = N.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = .3; ao.samples = 8
        dirt = math_('MULTIPLY_ADD', math_('POWER', ao.outputs['AO'], 1.6), .62, .38)        # corners gather shade
        bv = N.new('ShaderNodeBevel'); bv.inputs['Radius'].default_value = .02; bv.samples = 6; L(bv.outputs[0], b.inputs['Normal'])
        dot = N.new('ShaderNodeVectorMath'); dot.operation = 'DOT_PRODUCT'; L(bv.outputs[0], dot.inputs[0]); L(geo.outputs['True Normal'], dot.inputs[1])
        worn = math_('MULTIPLY_ADD', math_('SUBTRACT', 1, dot.outputs['Value']), 2.2, 1)     # edges are rubbed paler
        v = math_('MULTIPLY', math_('MULTIPLY', tone, own), math_('MULTIPLY', dirt, worn))
        out = N.new('ShaderNodeVectorMath'); out.operation = 'SCALE'; out.inputs[0].default_value = col[:3]; L(v, out.inputs['Scale']); L(out.outputs[0], b.inputs['Base Color'])
        L(math_('MULTIPLY_ADD', n1.outputs['Fac'], .3, rough - .2), b.inputs['Roughness'])
        if kind in ('leaf', 'skin'): b.inputs['Subsurface Weight'].default_value = .5 if kind == 'leaf' else .3; b.inputs['Subsurface Radius'].default_value = (.12, .1, .05); b.inputs['Subsurface Scale'].default_value = .2
        if kind == 'cloth': b.inputs['Sheen Weight'].default_value = .5; b.inputs['Roughness'].default_value = .95
    MATS[k] = m; return m

class Kit:
    """Adds solids under one root, whose y stretch makes the tilted camera show the floor square (render.py)."""
    def __init__(s, root): s.root = root; s.made = []
    def put(s, o, m, part=None):
        o.parent = s.root; o.data.materials.clear(); o.data.materials.append(m if not isinstance(m, str) else mat(m)); o['part'] = part or 'rest'; s.made.append(o); return o
    def box(s, x, y, z, w, d, h, m, bev=.02, rot=0, part=None, tip=0):
        """A box w by d by h whose foot is centred at (x, y, z)."""
        bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object; o.scale = (w, d, h); bpy.ops.object.transform_apply(scale=True); o.location = (x, y, z + h / 2); o.rotation_euler = (tip, 0, rot)
        if bev: b = o.modifiers.new('b', 'BEVEL'); b.width = min(bev, w / 2.2, d / 2.2, h / 2.2); b.segments = 3
        for p in o.data.polygons: p.use_smooth = bev > 0
        if bev: o.modifiers.new('n', 'WEIGHTED_NORMAL')
        return s.put(o, m, part)
    def cyl(s, x, y, z, r, h, m, r2=None, part=None, n=32, rot=(0, 0, 0)):
        bpy.ops.mesh.primitive_cone_add(radius1=r, radius2=r if r2 is None else r2, depth=h, vertices=n); o = bpy.context.object; o.location = (x, y, z + h / 2); o.rotation_euler = rot
        b = o.modifiers.new('b', 'BEVEL'); b.width = min(.02, r / 4, h / 4); b.segments = 2; b.limit_method = 'ANGLE'
        for p in o.data.polygons: p.use_smooth = len(p.vertices) == 4
        return s.put(o, m, part)
    def ball(s, x, y, z, r, m, sc=(1, 1, 1), part=None):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=28, ring_count=16); o = bpy.context.object; o.location = (x, y, z); o.scale = sc
        for p in o.data.polygons: p.use_smooth = True
        return s.put(o, m, part)
    def rod(s, a, c, r, m, part=None, r2=None):
        """A limb or a tube from a to c with round ends."""
        a, c = Vector(a), Vector(c); d = c - a; bpy.ops.mesh.primitive_cone_add(radius1=r, radius2=r2 or r, depth=max(d.length, 1e-4), vertices=20, end_fill_type='NOTHING'); o = bpy.context.object
        o.location = (a + c) / 2; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = d.to_track_quat('Z', 'Y')
        for p in o.data.polygons: p.use_smooth = True
        s.put(o, m, part); s.ball(*a, r, m, part=part); s.ball(*c, r2 or r, m, part=part); return o

W1, W2, W3 = '#8a5f3e', '#6d4930', '#a67a52'        # wood: middle, dark, light
STEEL, DARK, SHELL = '#7d8794', '#33383f', '#c9ccd2'

# ---- furniture ----
def desk(k, w=1.5, d=.72):
    for x in (-w / 2 + .06, w / 2 - .06):
        for y in (-d / 2 + .06, d / 2 - .06): k.box(x, y, 0, .06, .06, .5, DARK, .01)
    k.box(0, 0, .5, w, d, .06, W1, .025); k.box(-w / 2 + .2, 0, .16, .3, d - .1, .33, W2, .02)
def screen(k, x, y, z, w=.62, back=False):
    k.box(x, y, z, .24, .16, .02, DARK, .01); k.box(x, y, z, .05, .04, .16, DARK, .01); k.box(x, y, z + .1, w, .05, .4, DARK, .02)
    if not back: k.box(x, y - .03, z + .13, w - .06, .012, .34, mat('#9fc3e6', .3, 1.5), 0); [k.box(x - .1 + i * .04, y - .04, z + .2 + i * .07, .3 - i * .05, .01, .03, mat('#16202b', .3), 0) for i in range(3)]
def desk_n(k): desk(k); screen(k, .1, .16, .56); k.box(.1, -.14, .56, .44, .15, .02, '#4a5058', .008); k.cyl(.55, -.1, .56, .045, .09, '#c9743a'); k.box(-.45, -.05, .56, .22, .3, .012, '#d9dade', 0, .2)
def desk_s(k): desk(k); screen(k, .1, -.12, .56, back=True); k.box(-.45, .02, .56, .22, .3, .012, '#d9dade', 0, -.15)
def chair(k, back=1):
    for a in range(5): t = a * 1.2566; k.rod((0, 0, .09), (.2 * math.cos(t), .2 * math.sin(t), .05), .018, DARK)
    k.cyl(0, 0, .08, .03, .24, STEEL); k.box(0, 0, .32, .42, .4, .08, '#46536a', .035); k.box(0, back * .2, .44, .4, .06, .38, '#46536a', .03)
def stool(k):
    for a in range(3): t = a * 2.094 + .5; k.rod((.05 * math.cos(t), .05 * math.sin(t), .4), (.16 * math.cos(t), .16 * math.sin(t), .02), .02, W2)
    k.cyl(0, 0, .4, .17, .06, W3)
def shelf(k, w=2.2, kind='books'):
    r = random.Random(7 if kind == 'books' else 9); d = .36; h = 1.35
    k.box(0, .16, 0, w, .04, h, W2, .01)
    for x in (-w / 2, w / 2): k.box(x, 0, 0, .06, d, h, W1, .01)
    for i in range(4): k.box(0, 0, i * (h - .06) / 3, w, d, .05, W1, .01)
    for i in range(3):
        x = -w / 2 + .1; z = i * (h - .06) / 3 + .05
        while x < w / 2 - .16:
            if kind == 'books' and r.random() < .86:
                b = r.uniform(.05, .1); k.box(x + b / 2, -.02, z, b * .92, .24, r.uniform(.22, .34), r.choice(['#7c4a3a', '#3f5a72', '#5d7a5a', '#b08b4a', '#6a5b7a', '#a8a294']), .008); x += b
            elif kind == 'mazes':
                model(k, x + .33, -.02, z, .54, r); x += .68
            else: x += .16
    if kind == 'books': k.ball(w / 2 - .3, 0, h + .12, .13, '#4d7a52', (1.2, 1, .9)); k.cyl(w / 2 - .3, 0, h, .08, .1, '#a7674a', .1)
def model(k, x, y, z, w, r):
    """A little wooden maze propped on a shelf, face to the room."""
    k.box(x, y, z, w, .05, .32, W3, .01, tip=-.12); q = w / 5
    for i in range(1, 5):
        if r.random() < .8: k.box(x - w / 2 + q * i, y - .04, z + r.choice((.04, .12)), .022, .03, .16, W2, 0, tip=-.12)
        if r.random() < .8: k.box(x + r.choice((-.06, .06)), y - .04, z + .06 * i, w * .5, .03, .02, W2, 0, tip=-.12)
def maze_table(k, w=4.0, d=3.95):
    """The big table: the live maze is drawn on its top, which is clear."""
    for x in (-w / 2 + .3, w / 2 - .3):
        for y in (-d / 2 + .25, d / 2 - .25): k.box(x, y, 0, .2, .2, .5, W2, .03)
    k.box(0, 0, .3, w - .5, d - .5, .1, W2, .02); k.box(0, 0, .46, w, d, .1, W1, .04)
    k.box(0, 0, .56, w - .3, d - .3, .012, '#15171b', .01)
    for y in (-1, 1): k.box(0, y * (d / 2 - .1), .54, w - .04, .16, .07, W3, .025)
    for x in (-1, 1): k.box(x * (w / 2 - .1), 0, .54, .16, d - .04, .068, W3, .025)
def board(k, w=2.2):
    k.box(0, 0, .55, w, .06, .85, '#8b9099', .02); k.box(0, -.03, .6, w - .1, .03, .75, mat('#b4b8be', .4), .005); k.box(0, -.08, .54, w - .3, .1, .03, '#8b9099', .01)
    for x, c in ((-.3, '#c9483f'), (-.1, '#3a6fb0')): k.box(x, -.09, .57, .12, .03, .025, c, .005)
    r = random.Random(3); x0 = -w / 2 + .25; P = [(x0, .8)]
    for i in range(7): x, z = P[-1]; P.append((x + r.choice((.16, .16, 0)), min(1.25, max(.68, z + r.choice((.14, -.14))))))
    for a, b in zip(P, P[1:]): k.rod((a[0], -.05, a[1]), (b[0], -.05, b[1]), .012, '#c9743a')
    for z in (.78, .92, 1.06, 1.2): k.box(w / 2 - .5, -.05, z, r.uniform(.4, .7), .01, .025, '#6b7886', 0)
def plant(k, s=1.0, seed=1):
    r = random.Random(seed); k.cyl(0, 0, 0, .15 * s, .26 * s, '#a7674a', .2 * s); k.cyl(0, 0, .24 * s, .175 * s, .02, '#3a2a20')
    for i in range(16):
        a, e, l = r.random() * 6.283, r.uniform(.5, 1.35), r.uniform(.35, .6) * s; tip = (math.cos(a) * math.cos(e) * l, math.sin(a) * math.cos(e) * l, .26 * s + math.sin(e) * l)
        o = k.ball(tip[0] * .72, tip[1] * .72, .26 * s + (tip[2] - .26 * s) * .75, .13 * s, mat(r.choice(['#3f7347', '#4f8a55', '#2f5c3a', '#5f9a5c']), kind='leaf'), (.55, 1.25, .28)); o.rotation_euler = (e * .8, 0, a - 1.57)
def lamp(k): k.cyl(0, 0, 0, .16, .04, DARK); k.cyl(0, 0, .04, .02, 1.2, DARK); k.cyl(0, 0, 1.14, .2, .24, mat('#f2b45e', .7, .75), .13)
def crate(k): k.box(0, 0, 0, .7, .55, .42, W3, .015); [k.box(0, -.275, .06 + i * .13, .72, .02, .09, W1, .005) for i in range(3)]; [k.box(x, -.29, 0, .07, .03, .42, W2, .005) for x in (-.31, .31)]; k.box(0, 0, .42, .72, .57, .03, W1, .01)
def easel(k):
    for x in (-.22, .22): k.rod((x, -.1, .03), (x * .4, .1, 1.3), .025, W2)
    k.rod((0, .4, .03), (0, .1, 1.25), .022, W2); k.box(0, -.06, .48, .74, .05, .04, W2, .01); k.box(0, -.03, .52, .66, .03, .62, '#e4e1d8', .008, tip=-.12)
def blocks(k, n=5):
    r = random.Random(2)
    for i in range(n): k.box(r.uniform(-.06, .06), 0, i * .24, .62, .34, .235, ['#d98a4e', '#c9743a', '#e2a36e'][i % 3], .02, r.uniform(-.08, .08))
def sofa(k): c = lambda h: mat(h, .95, kind='cloth'); k.box(0, 0, .06, 1.9, .75, .26, c('#6d4f66'), .06); k.box(0, .3, .2, 1.9, .2, .5, c('#5c4257'), .07); [k.box(x, -.02, .2, .2, .72, .34, c('#5c4257'), .06) for x in (-.88, .88)]; [k.box(x, -.06, .3, .72, .56, .12, c('#7d5c75'), .05) for x in (-.38, .38)]; k.box(.5, -.05, .42, .34, .3, .1, c('#c9743a'), .05, .3)
def counter(k): k.box(0, 0, 0, 2.6, .6, .6, '#5b626c', .02); k.box(0, 0, .6, 2.7, .68, .05, W3, .015); k.box(-.8, .05, .65, .42, .36, .42, DARK, .03); k.box(-.8, -.14, .8, .3, .04, .12, mat('#ed731f', .5, .6), .01); [k.cyl(-.2 + i * .16, -.08, .65, .05, .1, c) for i, c in enumerate(('#dfe2e6', '#c9743a', '#7fa7c9'))]; k.box(.8, .05, .65, .5, .3, .28, '#aeb4bc', .03)
def round_table(k): k.cyl(0, 0, 0, .3, .04, DARK, .22); k.cyl(0, 0, .04, .05, .44, DARK); k.cyl(0, 0, .48, .52, .05, W3); k.cyl(.15, .1, .53, .05, .1, '#dfe2e6'); k.cyl(-.2, -.05, .53, .05, .1, '#c9743a')

# ---- the server room ----
def rack(k, w=.74, d=.8, h=1.75):
    k.box(0, 0, 0, w, d, h, '#2b3038', .02); k.box(0, -d / 2, .06, w - .1, .02, h - .14, mat('#14181d', .4), 0)
    for i in range(9): k.box(0, -d / 2 - .012, .12 + i * .175, w - .16, .02, .13, '#3d454f', .006); k.box(-.05, -d / 2 - .024, .165 + i * .175, w - .42, .01, .04, '#20252c', 0)
    k.box(0, .05, h, w - .16, d - .3, .03, '#3d434d', .01); [k.box(x, .05, h + .02, .05, d - .36, .02, '#20252c', 0) for x in (-.2, -.1, 0, .1, .2)]
def crac(k): k.box(0, 0, 0, 1.3, .8, 1.5, '#b4bcc6', .04); [k.box(0, -.405, .25 + i * .09, 1.05, .02, .045, '#5b6570', .005) for i in range(8)]; k.box(.35, -.41, 1.1, .34, .02, .2, mat('#5aa9d6', .4, .9), .01); k.cyl(-.3, 0, 1.5, .28, .04, '#5b6570')
def trolley(k):
    for x in (-.3, .3):
        for y in (-.18, .18): k.rod((x, y, .06), (x, y, .62), .02, STEEL); k.ball(x, y, .05, .05, DARK)
    for z in (.2, .6): k.box(0, 0, z, .72, .46, .04, STEEL, .01)
    k.box(-.12, .02, .64, .36, .26, .02, DARK, .005); k.box(-.12, .16, .66, .36, .02, .24, DARK, .005); k.box(.22, -.02, .64, .18, .24, .14, '#c9743a', .01); k.box(0, 0, .24, .5, .34, .16, '#3d454f', .01)
def tray(k, w=3.0):
    """A cable tray, hung over a row."""
    for y in (-.13, .13): k.box(0, y, 2.0, w, .03, .06, STEEL, .005)
    for i, (c, y) in enumerate((('#5aa9d6', -.07), ('#c9743a', 0), ('#5aa9d6', .06))): k.rod((-w / 2, y, 2.03), (w / 2, y, 2.03), .03, c)

# ---- the grounds ----
LEAF = ['#2f5a38', '#274c30', '#3a6a40', '#447847', '#55873f']
def tree(k, seed=1, r=1.0):
    """A trunk and a crown of leaf clumps; the crown is flattened north to south, or the tilted view would draw it as an egg."""
    q = random.Random(seed); k.cyl(0, 0, 0, .13 * r, .9 * r, '#5a4030', .09 * r); k.ball(0, 0, 1.3 * r, .62 * r, '#28492f', (1, .72, .8))
    lobes = [(q.random() * 6.283, q.uniform(-.1, 1.2), q.uniform(.3, .5)) for _ in range(6)]
    for a, e, d in lobes:
        c = (math.cos(a) * math.cos(e) * d * r, math.sin(a) * math.cos(e) * d * .72 * r, 1.32 * r + math.sin(e) * d * .8 * r)
        for i in range(20): b, h = q.random() * 6.283, q.uniform(-.6, 1.5); R = .34 * r; k.ball(c[0] + math.cos(b) * math.cos(h) * R, c[1] + math.sin(b) * math.cos(h) * R * .72, c[2] + math.sin(h) * R * .85, q.uniform(.1, .17) * r, mat(q.choice(LEAF), kind='leaf'), (1, .8, .7))
def bush(k, seed=3):
    q = random.Random(seed); k.ball(0, 0, .15, .36, '#28492f', (1.1, .7, .8))
    for _ in range(46): a, u = q.random() * 6.283, q.uniform(.2, 1.05); k.ball(math.cos(a) * .4 * u, math.sin(a) * .26 * u, .16 + .3 * (1 - u * u), q.uniform(.1, .16), mat(q.choice(LEAF), kind='leaf'), (1, .8, .75))
def picnic(k):
    for y in (-.62, .62): k.box(0, y, .28, 1.9, .3, .05, W3, .015)
    for y in (-.24, 0, .24): k.box(0, y, .52, 1.9, .22, .05, W1, .012)
    for x in (-.65, .65): k.box(x, 0, .2, .08, 1.5, .06, W2, .01); k.rod((x, -.45, .02), (x, -.1, .5), .035, W2); k.rod((x, .45, .02), (x, .1, .5), .035, W2)
def bench(k):
    for y in (-.15, .02): k.box(0, y, .3, 1.6, .14, .04, W3, .01)
    for z in (.44, .58): k.box(0, .16, z, 1.6, .04, .1, W3, .01)
    for x in (-.65, .65): k.box(x, 0, 0, .06, .36, .3, DARK, .01); k.box(x, .18, .3, .05, .04, .4, DARK, .01)
def cart(k):
    k.box(0, 0, .22, 1.5, .8, .62, '#b9602c', .03); k.box(0, -.41, .3, 1.3, .02, .4, '#e9e4da', .01); k.box(0, 0, .84, 1.6, .9, .05, W3, .01)
    for x in (-.5, .5): k.cyl(x, -.4, .06, .19, .08, DARK, rot=(1.5708, 0, 0))
    for x in (-.72, .72): k.rod((x, .36, .8), (x, .36, 1.75), .025, STEEL); k.rod((x, -.36, .8), (x, -.36, 1.62), .025, STEEL)
    for i in range(7): o = k.box(-.75 + i * .25, 0, 1.68, .25, 1.15, .05, '#e9e4da' if i % 2 else '#c9652c', .01, tip=.11)
    k.box(-.35, .1, .89, .4, .34, .36, STEEL, .03); [k.cyl(.1 + i * .14, -.1, .89, .045, .1, '#dfe2e6') for i in range(3)]
def post(k): k.cyl(0, 0, 0, .09, .05, DARK); k.cyl(0, 0, .05, .035, 1.75, DARK); k.ball(0, 0, 1.86, .12, mat('#ffd28a', .6, .9)); k.cyl(0, 0, 1.95, .14, .04, DARK)
def pond(k):
    q = random.Random(5); n = 26
    k.cyl(0, 0, -.04, 1, .06, mat('#1f4a63', .12), n=64).scale = (2.35, 1.3, 1)
    for i in range(n): a = i / n * 6.283 + q.uniform(-.05, .05); k.ball(2.4 * math.cos(a), 1.35 * math.sin(a), .03, q.uniform(.13, .23), q.choice(['#7d8794', '#69727e', '#8f98a4']), (1.2, 1, .55))
    for x, y in ((1.1, .4), (1.45, .15), (-1.2, -.5), (-.95, -.2), (.2, .75)): k.cyl(x, y, .02, .17, .02, '#4f8a55')
    for i in range(9): x, y = -1.9 + q.uniform(-.25, .25), .7 + q.uniform(-.2, .2); k.rod((x, y, 0), (x + q.uniform(-.08, .08), y, q.uniform(.4, .75)), .018, '#5d8a4e')

# ---- people and robots ----
def person(k, kind, f, way):
    """Four parts take the game's own colours when the page loads (jacket, skin, hair, and the rest): models are grey."""
    j = figure(kind, f); g = '#d2d2d2'; turn = math.radians(TURN[way]); cos, sin = math.cos(turn), math.sin(turn); T = lambda p: (p[0] * cos - p[1] * sin, p[0] * sin + p[1] * cos, p[2])
    hip, chest, head = j['hip'], j['chest'], j['head']
    def ball(p, sc, part, m=g): o = k.ball(*T(p), 1, m, part=part); o.scale = sc; o.rotation_euler = (0, 0, turn); return o
    for a, b, c in j['legs']: k.rod(T(a), T(b), .092, g, r2=.082); k.rod(T(b), T(c), .08, g, r2=.068); ball((c[0], c[1] + .045, .05 + max(0, c[2] - .07)), (.08, .125, .058), 'rest', '#8a8a8a')
    for a, b, c in j['arms']: k.rod(T(a), T(b), .078, g, 'jacket', .07); k.rod(T(b), T(c), .07, g, 'jacket', .06); ball(c, (.062, .062, .06), 'skin')
    # the body: one solid lofted through rings, wide at the shoulders
    rings = [(-.05, .150, .115), (0, .172, .13), (.25, .178, .135), (.6, .195, .138), (.85, .2, .13), (1, .165, .11), (1.08, .08, .07)]; lo = Vector((hip[0], hip[1], hip[2] - .01)); d = Vector(chest) - lo; n = 24; V = []
    q = lambda v: math.copysign(abs(v) ** .75, v)
    for u, w, e in rings:
        c = lo + d * u
        for i in range(n): a = i / n * 6.2832; V.append(T((c[0] + w * q(math.cos(a)), c[1] + e * q(math.sin(a)), c[2])))
    F = [(r * n + i, r * n + (i + 1) % n, (r + 1) * n + (i + 1) % n, (r + 1) * n + i) for r in range(len(rings) - 1) for i in range(n)] + [tuple(reversed(range(n))), tuple(range((len(rings) - 1) * n, len(rings) * n))]
    me = bpy.data.meshes.new('body'); me.from_pydata(V, [], F); o = bpy.data.objects.new('body', me); bpy.context.scene.collection.objects.link(o)
    for p in me.polygons: p.use_smooth = True
    k.put(o, g, 'jacket')
    for i in range(6): u = .22 + i / 5 * .74; p = lo + d * u; ball((p[0], p[1] + .062 + .02 * min(1, u * 1.5), p[2]), (.05 + .02 * u, .068, .06), 'rest')  # the shirt, where the jacket is open
    k.rod(T((0, chest[1], chest[2] + .02)), T((0, head[1] - .01, head[2] - .12)), .07, g, 'skin')
    ball(head, (.205, .175, .178), 'skin'); ball((0, head[1] - .038, head[2] + .034), (.218, .172, .172), 'hair')
    for x in (-.2, .2): ball((x, head[1] + .005, head[2] - .025), (.03, .035, .035), 'skin')
    for x in (-.078, .078): ball((x, head[1] + .162, head[2] - .028), (.024, .02, .026), 'rest', '#3a3a3a')
    if kind == 'carry': c = j['arms'][0][2]; o = k.box(*T((0, c[1] + .12, c[2] - .1)), .42, .28, .24, g, .015, part='load'); o.rotation_euler = (0, 0, turn)
    if kind == 'mug': c = j['arms'][1][2]; k.cyl(*T((c[0], c[1] + .07, c[2] - .05)), .05, .1, g, part='load')
def robot(k, way):
    a = math.radians(TURN[way]); cos, sin = math.cos(a), math.sin(a); T = lambda x, y, z: (x * cos - y * sin, x * sin + y * cos, z)
    for x in (-.19, .19): o = k.cyl(*T(x, 0, .02), .13, .07, DARK, rot=(0, 1.5708, a)); o.location.z = .13
    k.cyl(0, 0, .12, .2, .42, SHELL, .165); k.cyl(0, 0, .3, .197, .05, '#c9652c'); k.cyl(0, 0, .54, .05, .07, DARK)
    o = k.box(*T(0, 0, .6), .4, .3, .27, SHELL, .09); o.rotation_euler = (0, 0, a); o = k.box(*T(0, .135, .645), .31, .05, .17, mat('#101317', .25), .03); o.rotation_euler = (0, 0, a)
    for x in (-.07, .07): o = k.box(*T(x, .162, .70), .055, .02, .06, mat('#ff8a3c', .5, 3), .008); o.rotation_euler = (0, 0, a)
    for x in (-.23, .23): k.rod(T(x, 0, .46), T(x * 1.1, .2, .4), .035, STEEL)
def arm(k, i, n=8):
    """A robot arm clamped to the table's back edge, its hand at place i of n round the maze."""
    t = i / n * 6.283; hx, hy = 1.05 * math.cos(t), -1.75 + .95 * math.sin(t); base = (0, .1, .12); d = Vector((hx, hy, .12)) - Vector(base); mid = Vector(base) + d * .5 + Vector((0, 0, .85 - d.length * .12))
    k.cyl(0, .1, 0, .22, .12, DARK); k.cyl(0, .1, .1, .15, .14, SHELL); k.rod(base, mid, .085, SHELL); k.ball(*mid, .115, '#c9652c'); k.rod(mid, (hx, hy, .3), .06, SHELL, r2=.05); k.rod((hx, hy, .3), (hx, hy, .06), .035, DARK)

# ---- the lab's other rooms ----
def generator(k): k.box(0, 0, 0, 1.9, 1, .16, '#4a4f58', .02); k.box(0, 0, .16, 1.7, .8, .8, '#8b93a0', .06); k.cyl(-.45, 0, .96, .28, .1, '#4a4f58'); k.box(.4, 0, .96, .5, .4, .14, '#c9652c', .03); [k.box(x, -.41, .3, .05, .02, .5, '#5b6570', 0) for x in (-.6, -.5, -.4, -.3, -.2, -.1)]; k.box(.45, -.41, .5, .4, .02, .25, mat('#ed731f', .5, .8), .01)
def chiller(k): k.box(0, 0, 0, 1.8, 1, .95, '#a9b9c6', .05); [(k.cyl(x, 0, .95, .34, .07, '#5b6570'), k.cyl(x, 0, 1.0, .1, .05, '#c9ccd2')) for x in (-.43, .43)]; k.box(0, -.51, .2, 1.5, .02, .4, '#66788a', .01); k.rod((.9, .2, .3), (1.05, .2, .3), .09, '#5aa9d6')
def machine(k):
    """The Machine: a stepped dais and a core of stacked rings with fire between them under a caged lamp. Its pylons are `pylon`, one for each
    training room, however many there come to be: the page stands them round the dais and draws each one's conduit to the core."""
    D1, D2, D3, IRON, BRASS = '#2a2830', '#35323c', '#423e4b', '#222127', '#b98a4a'; fire = lambda g=2.2: mat('#ff6a14', .5, g)
    k.cyl(0, 0, 0, 3.3, .1, D1, n=8, rot=(0, 0, .3927)); k.cyl(0, 0, .1, 2.95, .1, D2, n=8, rot=(0, 0, .3927)); k.cyl(0, 0, .2, 1.45, .12, D3, n=48)
    k.cyl(0, 0, .2, 2.5, .012, mat('#6b6676', .4, 0, .6), n=64); k.cyl(0, 0, .205, 2.38, .012, D2, n=64)  # an inlaid ring
    z = .32
    for i, (r, h) in enumerate(((.95, .22), (.8, .2), (.66, .2), (.54, .18))):
        k.cyl(0, 0, z, r, h, IRON if i % 2 == 0 else '#3d3b46', n=48); z += h; k.cyl(0, 0, z, r - .09, .07, fire(1.1 + i * .25), n=48); z += .07
        for j in range(8): a = j / 8 * 6.283 + .3927; k.box((r + .01) * math.cos(a), (r + .01) * math.sin(a), z - h - .07, .09, .09, h, BRASS, .01, a)
    k.cyl(0, 0, z, .46, .08, BRASS, n=48); k.ball(0, 0, z + .42, .4, fire(1.7), (1, .72, .85))
    for j in range(4): a = j / 4 * 6.283 + .785; x, y = .45 * math.cos(a), .45 * math.sin(a); k.rod((x, y, z + .06), (x * .93, y * .93, z + .6), .028, IRON); k.rod((x * .93, y * .93, z + .6), (0, 0, z + 1.0), .028, IRON)
    k.ball(0, 0, z + 1.02, .07, BRASS)
def pylon(k):
    """One of the Machine's pylons: there is one for every training room, set round the dais by the page, which lights its cap and its slot."""
    IRON = '#222127'; k.cyl(0, 0, 0, .36, .1, '#423e4b', n=8, rot=(0, 0, .3927)); k.cyl(0, 0, .1, .26, .78, '#3d3a46', .23, n=8, rot=(0, 0, .3927)); k.cyl(0, 0, .88, .3, .07, IRON, n=8, rot=(0, 0, .3927)); k.cyl(0, 0, .95, .17, .05, mat('#3a2a22', .4), n=16)
    k.box(0, -.25, .32, .16, .03, .34, mat('#2a1c14', .4), .005)
def pigeon(k, w=3.0):
    """The graders' pigeonholes: what the room is for. Papers in most of them; a few stick out."""
    r = random.Random(11); h = 1.4; d = .34; k.box(0, .15, 0, w, .04, h, W2, .01); n = 8
    for i in range(n + 1): k.box(-w / 2 + i * w / n, 0, 0, .04, d, h, W1, .008)
    for j in range(5): k.box(0, 0, j * (h - .04) / 4, w + .04, d + .02, .04, W1, .008)
    for i in range(n):
        for j in range(4):
            u = r.random()
            if u < .8: k.box(-w / 2 + (i + .5) * w / n, -.03 - (.05 if u < .2 else 0), j * (h - .04) / 4 + .04, w / n - .09, .28, r.uniform(.03, .2), r.choice(['#e4e1d8', '#d9d4c6', '#cfd6dc', '#e9dcc0']), .006)
            if u < .12: k.box(-w / 2 + (i + .5) * w / n, -.17, j * (h - .04) / 4 + .2, .1, .02, .06, '#c9652c', .004)
def papers(k):
    """A trolley of runs waiting to be judged."""
    r = random.Random(4)
    for x in (-.3, .3):
        for y in (-.2, .2): k.rod((x, y, .07), (x, y, .5), .02, STEEL); k.ball(x, y, .05, .05, DARK)
    k.box(0, 0, .14, .76, .52, .04, STEEL, .01); k.box(0, 0, .48, .8, .56, .04, STEEL, .01)
    for x, n_ in ((-.2, 7), (.18, 4)):
        for i in range(n_): k.box(x + r.uniform(-.02, .02), r.uniform(-.02, .02), .52 + i * .035, .3, .4, .03, r.choice(['#e4e1d8', '#d9d4c6', '#e9dcc0']), .004, r.uniform(-.12, .12))
    k.box(0, 0, .18, .5, .36, .14, '#a67a52', .01)
def datacart(k, way, full=True):
    """A hand cart of data on its way to a room: two crates with teal labels, pushed from behind. What moves on the map is a person, a robot
    or a vehicle with a reason, never a dot."""
    a = math.radians(TURN[way]); cos, sin = math.cos(a), math.sin(a); T = lambda x, y, z: (x * cos - y * sin, x * sin + y * cos, z); TEAL = mat('#6fb7b0', .5, .6)
    def b(x, y, z, w, d, h, m, bev=.012): o = k.box(*T(x, y, z), w, d, h, m, bev); o.rotation_euler = (0, 0, a); return o
    for x in (-.26, .26):
        for y in (-.3, .3): o = k.cyl(*T(x, y, 0), .075, .05, DARK, rot=(0, 1.5708, a)); o.location.z = .075
    b(0, 0, .13, .62, .86, .05, STEEL)
    for x in (-.27, .27): k.rod(T(x, -.4, .16), T(x, -.47, .78), .018, STEEL)
    k.rod(T(-.27, -.47, .78), T(.27, -.47, .78), .02, DARK)
    for y, z, w in ((-.02, .18, .54), (.02, .52, .46)) if full else ():
        b(0, y, z, w, .6 if z < .3 else .5, .32, W3, .015); b(0, y, z + .32, w + .02, (.6 if z < .3 else .5) + .02, .025, W1, .008)
        for sx in (-1, 1): b(sx * (w / 2 + .004), y, z + .09, .012, .3, .15, TEAL, .003)
        b(0, y + (.3 if z < .3 else .25) + .004, z + .09, .26, .012, .15, TEAL, .003); b(0, y - (.3 if z < .3 else .25) - .004, z + .09, .26, .012, .15, TEAL, .003)
def fridge(k): k.box(0, 0, 0, .8, .7, 1.7, '#c3c9d0', .04); k.box(0, -.355, .62, .76, .01, .02, '#7d8794', 0); [k.box(-.3, -.37, z, .03, .03, h, '#5b6570', .01) for z, h in ((.75, .5), (.2, .3))]; k.box(.1, -.36, 1.25, .2, .01, .26, '#e9dcc0', .003, 0); k.box(-.05, -.36, 1.0, .14, .01, .14, '#c9652c', .003)
def bin_(k): k.cyl(0, 0, 0, .14, .34, '#3d434d', .18); k.ball(.03, 0, .34, .09, '#e4e1d8', (1, 1, .6)); k.ball(-.05, .04, .36, .07, '#d9d4c6', (1, 1, .7))
def rug(k, w=3.2, d=2.2, c='#7a3f2a', c2='#b9763f'):
    k.box(0, 0, 0, w, d, .025, mat(c, .95, kind='cloth'), .01); k.box(0, 0, .02, w - .3, d - .3, .01, mat(c2, .95, kind='cloth'), 0); k.box(0, 0, .025, w - .45, d - .45, .01, mat(c, .95, kind='cloth'), 0)
def cabinet(k): k.box(0, 0, 0, .9, .5, 1.1, '#5b626c', .02); [k.box(0, -.255, .08 + i * .34, .8, .02, .28, '#6d7580', .01) or k.box(0, -.275, .2 + i * .34, .2, .02, .03, '#c9ccd2', .004) for i in range(3)]; k.box(.1, 0, 1.1, .3, .24, .06, '#e4e1d8', .005, .2); k.cyl(-.25, .02, 1.1, .08, .16, '#a7674a', .1); k.ball(-.25, .02, 1.36, .13, mat('#4f8a55', kind='leaf'), (1, 1, .9))

# ---- the town over the railway: older, warmer, with pitched roofs; nothing the lab has ----
PLASTER = ['#d9c3a0', '#c9a184', '#cdb99c', '#b98f78']; TILE = ['#a5523a', '#8c4433', '#b5674a', '#7a4a3c']; GLASS = ('#ffd890', .5, 1.1)
def gable(k, x, y, z, w, d, h, m, over=.12, side=False):
    """A pitched roof; its ridge runs east to west, or north to south for `side`."""
    W, D = w / 2 + over, d / 2 + over; V = [(-W, -D, 0), (W, -D, 0), (W, D, 0), (-W, D, 0)] + ([(0, -D, h), (0, D, h)] if side else [(-W, 0, h), (W, 0, h)])
    F = [(0, 1, 4), (1, 2, 5, 4), (2, 3, 5), (3, 0, 4, 5), (3, 2, 1, 0)] if side else [(0, 1, 5, 4), (1, 2, 5), (2, 3, 4, 5), (3, 0, 4), (3, 2, 1, 0)]
    me = bpy.data.meshes.new('roof'); me.from_pydata([(x + a, y + b, z + c) for a, b, c in V], [], F); o = bpy.data.objects.new('roof', me); bpy.context.scene.collection.objects.link(o); b = o.modifiers.new('s', 'BEVEL'); b.width = .025; b.segments = 2; k.put(o, m)
def windows(k, xs, y, z, w=.24, h=.3): [(k.box(x, y, z - .03, w + .07, .03, h + .06, '#efe6d4', .005), k.box(x, y - .015, z, w, .03, h, mat(*GLASS), 0), k.box(x, y - .03, z, .025, .02, h, '#efe6d4', 0)) for x in xs]
def house(k, n=1):
    r = random.Random(n); w, d, h = (2.2, 1.7, 1.0) if n == 1 else (1.8, 1.7, 1.45) if n == 2 else (2.7, 1.8, .95); side = n == 2; c, t = PLASTER[n % 4], TILE[n % 4]
    k.box(0, 0, 0, w, d, h, c, .02); gable(k, 0, 0, h, w, d, .75, t, side=side); k.box(w * .1, -d / 2 - .01, 0, .34, .05, .55, '#6b4a34', .01); k.box(w * .1, -d / 2 - .12, 0, .5, .25, .06, '#9a9184', .01)
    windows(k, (-w * .27, w * .36), -d / 2 - .01, .32); 
    if n == 2: windows(k, (-.42, .42), -d / 2 - .01, .95); windows(k, (0,), -d / 2 - .13, 1.5, .2, .24)
    k.box(-w * .28, .25, h + .3, .22, .22, .65, '#8f5b45', .01)
def shop(k): k.box(0, 0, 0, 2.6, 1.7, 1.15, '#c2a58a', .02); k.box(0, .05, 1.15, 2.7, 1.7, .12, '#7a5a44', .02); k.box(-.35, -.86, .15, 1.5, .03, .6, mat('#ffdf9e', .5, 1.0), .01); k.box(.9, -.86, 0, .4, .04, .7, '#4f6b5a', .01); [k.box(-1.15 + i * .25, -1.03, .86, .25, .42, .04, ('#efe6d4', '#4f7d6a')[i % 2], .005, tip=.42) for i in range(8)]; k.box(0, -.84, 1.0, 1.6, .05, .16, '#e8d6b4', .01)
def school(k): k.box(0, 0, 0, 4.6, 1.9, 1.35, '#b5674a', .02); gable(k, 0, 0, 1.35, 4.6, 1.9, .7, '#5f5a58'); k.box(0, -.55, 0, 1.3, 1.2, 1.6, '#c27a5c', .02); gable(k, 0, -.55, 1.6, 1.3, 1.2, .6, '#5f5a58', side=True); k.box(0, -1.16, 0, .5, .04, .75, '#4a3a30', .01); windows(k, (-1.9, -1.4, -.95, .95, 1.4, 1.9), -.96, .5, .28, .5); k.cyl(0, -1.17, 1.2, .16, .04, '#efe6d4', rot=(1.5708, 0, 0)); k.box(0, .1, 2.0, .4, .4, .5, '#efe6d4', .02); gable(k, 0, .1, 2.5, .4, .4, .35, '#5f5a58', .06)
def clinic(k): k.box(0, 0, 0, 3.4, 1.9, 1.25, '#e4dccb', .03); gable(k, 0, 0, 1.25, 3.4, 1.9, .5, '#5e7f78'); k.box(0, -.98, 0, .8, .1, .75, mat('#ffe9b8', .5, .9), .01); k.box(0, -1.2, .82, 1.2, .5, .06, '#5e7f78', .01); [k.box(0, -.99, .98, a, .04, b, '#4f9a86', 0) for a, b in ((.3, .1), (.1, .3))]; windows(k, (-1.25, -.75, .75, 1.25), -.96, .42, .3, .4)
def tower(k): k.box(0, 0, 0, .9, .9, 2.5, '#c9a184', .02); k.box(0, 0, 2.5, 1.0, 1.0, .08, '#efe6d4', .01); gable(k, 0, 0, 2.58, .9, .9, .8, '#5e7f78', .08); k.cyl(0, -.47, 1.85, .27, .04, mat('#fff0cc', .5, .7), rot=(1.5708, 0, 0)); k.box(0, -.5, 1.98, .025, .02, .17, '#3a2a20', 0); k.box(.05, -.5, 1.87, .12, .02, .025, '#3a2a20', 0); k.box(0, -.46, 0, .36, .04, .6, '#6b4a34', .01)
def fountain(k): k.cyl(0, 0, 0, .9, .22, '#a59c8c'); k.cyl(0, 0, .16, .78, .08, mat('#3f86a8', .15)); k.cyl(0, 0, 0, .14, .7, '#a59c8c'); k.cyl(0, 0, .66, .36, .08, '#a59c8c')
def car(k, way, c='#b5674a', long=1.5):
    a = math.radians(TURN[way] ); cos, sin = math.cos(a), math.sin(a); T = lambda x, y, z: (x * cos - y * sin, x * sin + y * cos, z)
    def b(x, y, z, w, d, h, m, bev=.02): o = k.box(*T(x, y, z), w, d, h, m, bev); o.rotation_euler = (0, 0, a)
    for x in (-.33, .33):
        for y in (-long * .3, long * .3): o = k.cyl(*T(x, y, .02), .15, .1, '#24262a', rot=(0, 1.5708, a)); o.location.z = .15
    b(0, 0, .14, .74, long, .3, c, .09)
    if long < 2: b(0, -.08, .42, .62, .8, .26, '#efe6d4', .08); b(0, -.08, .46, .64, .6, .16, mat('#2a3a46', .2), .03); b(0, .27, .46, .5, .12, .16, mat('#2a3a46', .2), .03)
    else: b(0, 0, .42, .74, long, .5, c, .07); b(0, 0, .58, .76, long * .86, .24, mat('#ffe2a4', .3, .5), .02); b(0, 0, .9, .6, long * .8, .04, '#efe6d4', .02)
    for x in (-.24, .24): b(x, long / 2, .26, .12, .03, .08, mat('#ffe9b8', .5, 1.5), .01)
def train(k, engine=False):
    """One car of the town's little railway, end on to east and west."""
    k.box(0, 0, .12, 3.3, .92, .2, DARK, .03); [k.cyl(x, -.42, .02, .15, .07, '#24262a', rot=(1.5708, 0, 0)) for x in (-1.2, -.8, .8, 1.2)]; k.box(0, 0, .3, 3.2, .94, .72, '#4f7d6a', .1); k.box(0, -.475, .62, 2.8, .02, .26, mat('#ffe2a4', .3, .8), .01); [k.box(x, -.485, .32, .3, .02, .62, '#efe6d4', .01) for x in (-.75, .75)]; k.box(0, 0, 1.0, 3.0, .7, .06, '#d9c3a0', .03)
    if engine: k.box(1.5, 0, .5, .25, .8, .35, mat('#2a3a46', .2), .06); k.ball(1.64, -.25, .42, .06, mat('#ffe9b8', .5, 3))
