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
    if kind == 'three':  # the founder's shelf on day 1: three books, and room for what the years bring
        for i, (b, hh, c) in enumerate(((.17, .34, '#b5533c'), (.14, .3, '#4f7fae'), (.19, .36, '#d9b45a'))): k.box(-w / 2 + .22 + i * .19, -.04, 2 * (h - .06) / 3 + .05, b * .92, .26, hh, c, .01)
        return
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
    if full == 'runs':  # runs on their way to be judged: papers in stacks, which is what the graders' desks hold
        r = random.Random(7)
        for y, n_ in ((-.2, 9), (.2, 6)):
            for i in range(n_): o = b(r.uniform(-.02, .02), y + r.uniform(-.02, .02), .18 + i * .04, .46, .34, .034, r.choice(['#e4e1d8', '#d9d4c6', '#e9dcc0']), .004); o.rotation_euler = (0, 0, a + r.uniform(-.12, .12))
        return
    for y, z, w in ((-.02, .18, .6), (.02, .56, .5)) if full else ():  # two crates, each wrapped in a wide teal band: the band is what reads at the home zoom
        d = .74 if z < .3 else .6; b(0, y, z, w, d, .38, W3, .015); b(0, y, z + .12, w + .03, d + .03, .16, TEAL, .006); b(0, y, z + .38, w + .02, d + .02, .03, W1, .008)
def fridge(k): k.box(0, 0, 0, .8, .7, 1.7, '#c3c9d0', .04); k.box(0, -.355, .62, .76, .01, .02, '#7d8794', 0); [k.box(-.3, -.37, z, .03, .03, h, '#5b6570', .01) for z, h in ((.75, .5), (.2, .3))]; k.box(.1, -.36, 1.25, .2, .01, .26, '#e9dcc0', .003, 0); k.box(-.05, -.36, 1.0, .14, .01, .14, '#c9652c', .003)
def bin_(k): k.cyl(0, 0, 0, .14, .34, '#3d434d', .18); k.ball(.03, 0, .34, .09, '#e4e1d8', (1, 1, .6)); k.ball(-.05, .04, .36, .07, '#d9d4c6', (1, 1, .7))
def rug(k, w=3.2, d=2.2, c='#7a3f2a', c2='#b9763f'):
    k.box(0, 0, 0, w, d, .025, mat(c, .95, kind='cloth'), .01); k.box(0, 0, .02, w - .3, d - .3, .01, mat(c2, .95, kind='cloth'), 0); k.box(0, 0, .025, w - .45, d - .45, .01, mat(c, .95, kind='cloth'), 0)
def cabinet(k): k.box(0, 0, 0, .9, .5, 1.1, '#5b626c', .02); [k.box(0, -.255, .08 + i * .34, .8, .02, .28, '#6d7580', .01) or k.box(0, -.275, .2 + i * .34, .2, .02, .03, '#c9ccd2', .004) for i in range(3)]; k.box(.1, 0, 1.1, .3, .24, .06, '#e4e1d8', .005, .2); k.cyl(-.25, .02, 1.1, .08, .16, '#a7674a', .1); k.ball(-.25, .02, 1.36, .13, mat('#4f8a55', kind='leaf'), (1, 1, .9))

# ---- the town over the railway: older, warmer, with pitched roofs; nothing the lab has ----
PLASTER = ['#d9c3a0', '#c9a184', '#cdb99c', '#b98f78']; TILE = ['#a5523a', '#8c4433', '#b5674a', '#7a4a3c']; GLASS = ('#ffd890', .5, 1.1)
# ---- what tells the training rooms apart: one thing each that is the room's own work ----
def abacus(k):
    """Arithmetic: a standing counting frame."""
    for x in (-.8, .8): k.box(x, 0, 0, .09, .14, 1.22, W2, .02); k.box(x, 0, 0, .14, .5, .06, W2, .02)
    k.box(0, 0, 1.16, 1.7, .12, .08, W2, .02); k.box(0, 0, .08, 1.7, .1, .07, W2, .02)
    for j, c in enumerate(('#c9743a', '#dfe2e6', '#7fa7c9', '#c9743a', '#dfe2e6')):
        z = .27 + j * .185; k.rod((-.76, 0, z), (.76, 0, z), .012, STEEL); n = 2 + (j * 3) % 5
        for i in range(8): k.ball(-.66 + i * .125 if i < n else .66 - (7 - i) * .125, 0, z, .068, c, (.8, 1, 1))
def bench_chip(k):
    """Circuits: a work bench with a board being built on it."""
    for x in (-.9, .9):
        for y in (-.3, .3): k.box(x, y, 0, .07, .07, .5, DARK, .01)
    k.box(0, 0, .5, 2.0, .8, .06, W3, .02); k.box(-.15, 0, .56, 1.25, .62, .03, '#2f6b4f', .008)
    for x, y, w, d in ((-.45, .08, .26, .26), (.05, -.1, .2, .16), (.2, .14, .14, .1), (-.2, -.16, .12, .1)): k.box(x, y, .59, w, d, .035, DARK, .008)
    g = mat('#f2b45e', .5, .9)
    for x, y, w, d in ((-.15, .22, 1.05, .02), (-.3, -.02, .02, .34), (.3, .02, .02, .4), (0, -.22, .9, .02), (-.02, .02, .3, .02)): k.box(x - .15 * 0, y, .59, w, d, .012, g, 0)
    k.cyl(.78, .22, .56, .09, .03, DARK); k.rod((.78, .22, .58), (.62, .1, 1.0), .016, STEEL); k.cyl(.56, .05, .98, .11, .05, mat('#ffd28a', .6, .8)); k.box(.72, -.2, .56, .28, .2, .16, '#5b626c', .02)
def table_top(k): k.cyl(0, 0, 0, .3, .04, DARK, .22); k.cyl(0, 0, .04, .05, .44, DARK); k.cyl(0, 0, .48, .52, .05, W3)
def fold_table(k):
    """Protein folding: a chain of beads, folded, on a table."""
    table_top(k); k.cyl(0, 0, .53, .16, .03, DARK); k.cyl(0, 0, .56, .015, .7, STEEL); P = []
    for i in range(11): a = i * 1.05; r = .3 - .012 * i; P.append((math.cos(a) * r, math.sin(a) * r * .8, .66 + i * .062))
    for a, b in zip(P, P[1:]): k.rod(a, b, .02, '#dfe2e6')
    for i, q in enumerate(P): k.ball(*q, .078 if i % 3 else .095, ('#7fa7c9', '#c9743a', '#dfe2e6')[i % 3])
def arc_table(k):
    """Abstract reasoning: a grid of coloured tiles, a pattern to finish."""
    table_top(k); k.box(0, 0, .53, .72, .72, .025, DARK, .01); C = '#3a6fb0 #3a6fb0 #c9743a #33383f #3a6fb0 #e2b84e #c9743a #33383f #c9743a #c9743a #4f8a5e #33383f #33383f #4f8a5e #4f8a5e #dfe2e6'.split()
    for i, c in enumerate(C): k.box(-.255 + (i % 4) * .17, .255 - (i // 4) * .17, .555, .15, .15, .03, c, .008)
def game_table(k):
    """Games: a board with a game going."""
    table_top(k); k.box(0, 0, .53, .74, .74, .025, W2, .01)
    for i in range(36): k.box(-.3 + (i % 6) * .12, -.3 + (i // 6) * .12, .555, .115, .115, .012, '#e4e1d8' if (i + i // 6) % 2 else '#4a4f58', 0)
    for (i, j), c in zip(((0, 0), (2, 1), (4, 0), (1, 4), (3, 5), (5, 4), (2, 3)), ('#ed731f', '#ed731f', '#ed731f', '#f3f1ea', '#f3f1ea', '#f3f1ea', '#ed731f')): k.cyl(-.3 + i * .12, -.3 + j * .12, .567, .042, .09, c, .03)
def gpu_rig(k):
    """Kernels: a card on an open test bench, its fans to the front."""
    k.box(0, 0, 0, 1.7, .72, .12, DARK, .02)
    for x in (-.78, .78): k.box(x, 0, .12, .06, .6, .95, STEEL, .01)
    k.box(0, 0, .5, 1.5, .5, .04, STEEL, .01); k.box(0, .05, .54, 1.36, .26, .46, '#2b2f36', .03); k.box(0, .05, 1.0, 1.36, .26, .03, mat('#ed731f', .5, .9), .005)
    for x in (-.44, 0, .44): k.cyl(x, -.09, .77 - .02, .185, .04, '#4a5058', rot=(math.pi / 2, 0, 0)); k.cyl(x, -.115, .77 - .01, .06, .02, '#c9ccd2', rot=(math.pi / 2, 0, 0))
    k.box(0, 0, .12, 1.3, .5, .2, '#5b626c', .02); [k.box(-.5 + i * .14, -.255, .18, .08, .01, .06, mat('#ffd28a', .5, .7), 0) for i in range(3)]
def bugboard(k):
    """Bug fixing: a board of notes, one of them the bug."""
    for x in (-.8, .8): k.box(x, 0, 0, .06, .5, .05, DARK, .01); k.box(x, 0, 0, .05, .05, 1.5, DARK, .01)
    k.box(0, 0, .5, 1.6, .05, 1.0, '#e4e1d8', .015); k.box(0, 0, .47, 1.66, .07, .04, '#8b9099', .01); k.box(0, 0, 1.49, 1.66, .07, .04, '#8b9099', .01)
    r = random.Random(5); C = ('#f2c94c', '#e9a25e', '#cfd6dd')
    for col in range(3):
        for row in range(4 - col): k.box(-.52 + col * .52 + r.uniform(-.03, .03), -.03, 1.25 - row * .2, .34, .012, .15, C[(col + row) % 3], 0, 0)
    k.box(.52, -.035, .7, .34, .012, .16, '#d9534f', 0); [k.box(x, -.03, 1.43, .4, .01, .03, '#6b7886', 0) for x in (-.52, 0, .52)]
# ---- a building going up ----
def site(k):
    """The Machine hall's site: a slab poured, steel standing in it, timber and a stack of beams beside it."""
    k.box(0, 0, 0, 4.6, 4.0, .16, '#5e6066', .03); k.box(0, 0, .16, 4.3, 3.7, .03, '#6c6e75', .01)
    for x in (-1.9, -.65, .65, 1.9):
        for y in (-1.5, 1.5): k.box(x, y, .16, .12, .12, 1.5 if y > 0 else .9, '#b5653a', .01)
    for x in (-1.9, 1.9): k.box(x, 0, .16, .12, .12, 1.2, '#b5653a', .01)
    k.box(0, 1.5, 1.6, 3.95, .1, .12, '#b5653a', .01); k.box(-1.9, .75, 1.3, .1, 1.6, .1, '#b5653a', .01)
    for i in range(7): k.box(-1.5 + i * .5, -.2, .19, .03, 3.0, .03, '#5b6068', 0)
    for i in range(6): k.box(0, -1.5 + i * .5, .21, 3.4, .03, .03, '#5b6068', 0)
    for i in range(3): k.box(-3.0, -1.2, i * .13, 1.2, .5, .12, '#c79a63' if i % 2 else '#b98a5c', .01)
    for i in range(2): k.box(3.0, .9, i * .14, .34, 1.7, .13, '#b5653a', .01)
    k.box(2.9, -1.3, 0, .7, .5, .45, '#f2c94c', .03); k.cyl(2.9, -1.3, .45, .2, .12, '#3c3f45')
def crane(k):
    """A tower crane: mast, cab, a long jib with its hook, and the counterweight behind."""
    Y = '#e6b13a'; k.box(0, 0, 0, 1.0, 1.0, .14, '#8d8f94', .02)
    for x in (-.17, .17):
        for y in (-.17, .17): k.box(x, y, .14, .05, .05, 4.1, Y, .005)
    for i in range(9): k.box(0, -.17, .4 + i * .45, .39, .04, .04, Y, 0); k.box(0, .17, .4 + i * .45, .39, .04, .04, Y, 0); k.box(-.17, 0, .62 + i * .45, .04, .39, .04, Y, 0); k.box(.17, 0, .62 + i * .45, .04, .39, .04, Y, 0)
    k.box(0, 0, 4.24, .5, .5, .1, '#3c3f45', .01); k.box(.12, -.2, 4.34, .4, .4, .42, '#f3f1ea', .03); k.box(.12, -.41, 4.42, .3, .02, .22, mat('#7fb7dc', .1), 0)
    k.box(1.7, 0, 4.4, 3.9, .16, .16, Y, .01); k.box(-1.0, 0, 4.4, 1.5, .16, .16, Y, .01); k.box(-1.5, 0, 4.12, .5, .34, .28, '#5b6068', .02)
    k.box(0, 0, 4.56, .1, .1, .7, Y, .005); k.box(2.6, 0, 3.3, .015, .015, 1.1, '#3c3f45', 0); k.box(2.6, 0, 3.16, .12, .08, .14, '#3c3f45', .01); k.box(2.6, 0, 4.3, .22, .2, .1, '#3c3f45', .01)
# ---- the hallways ----
def cooler(k): k.box(0, 0, 0, .44, .42, .92, '#dfe2e6', .04); k.cyl(0, 0, .92, .15, .06, '#c9ccd2'); k.cyl(0, 0, .98, .17, .4, mat('#7fb7dc', .12), .15); k.box(0, -.215, .56, .26, .02, .2, '#aeb4bc', .01); [k.box(x, -.24, .64, .05, .04, .05, c, .01) for x, c in ((-.07, '#3a6fb0'), (.07, '#c9483f'))]; k.box(0, -.26, .5, .26, .1, .02, '#8b9099', .005)
def notices(k, w=1.7):
    """A cork board on a stand, pinned full: it stands in a hallway."""
    for x in (-w / 2 + .08, w / 2 - .08): k.box(x, 0, 0, .05, .05, .7, DARK, .01); k.box(x, 0, 0, .06, .46, .04, DARK, .01)
    k.box(0, 0, .62, w, .06, .86, W2, .02); k.box(0, -.03, .67, w - .12, .03, .76, '#b98a5c', .005); r = random.Random(9)
    for i in range(7): k.box(-w / 2 + .28 + (i % 4) * .38 + r.uniform(-.04, .04), -.05, .76 + (i // 4) * .36 + r.uniform(-.03, .03), r.uniform(.22, .3), .01, r.uniform(.22, .3), ('#f3f1ea', '#f2c94c', '#f3f1ea', '#cfd6dd', '#e9a25e')[i % 5], 0, 0, None, r.uniform(-.06, .06) * 0)
def runner(k): rug(k, 3.6, .95)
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
# ---- the south grounds: what feeds the lab ----
def watertower(k):
    """The water tower: a round tank on a braced steel frame, a ladder up its side and a pipe down. The dark slot on the tank's south face is its
    sight glass: the page paints the water's level in it."""
    F = '#6f7781'; k.box(0, 0, 0, 2.0, 2.0, .1, '#5e6066', .02)
    for x in (-.66, .66):
        for y in (-.66, .66): k.box(x, y, .1, .1, .1, 1.75, F, .01)
    for z in (.7, 1.35):
        for v in (-.66, .66): k.box(v, 0, z, .05, 1.32, .05, F, 0); k.box(0, v, z, 1.32, .05, .05, F, 0)
    for y in (-.66, .66): k.rod((-.66, y, .15), (.66, y, 1.35), .022, F); k.rod((.66, y, .15), (-.66, y, 1.35), .022, F)
    k.cyl(0, 0, 1.85, 1.02, .1, F, n=48); k.cyl(0, 0, 1.95, .96, 1.15, '#93a7b6', n=48); [k.cyl(0, 0, z, .975, .05, '#5b6570', n=48) for z in (2.05, 2.5, 2.95)]
    k.cyl(0, 0, 3.1, 1.0, .06, '#5b6570', n=48); k.cyl(0, 0, 3.16, .97, .42, '#4f7391', r2=.1, n=48); k.ball(0, 0, 3.6, .07, '#c9ccd2')
    k.box(0, -.95, 2.02, .3, .06, 1.0, '#11151a', .005); [k.box(x, -.97, 2.0, .03, .05, 1.04, '#c9ccd2', .004) for x in (-.165, .165)]
    k.cyl(.5, .2, .1, .08, 1.8, '#4b6a85'); k.box(.5, -.2, .1, .3, .3, .3, '#4b6a85', .03)
    for x in (-.78, -.6): k.box(x, -.72, .1, .03, .03, 3.0, '#c9ccd2', .004)
    for i in range(12): k.box(-.69, -.72, .3 + i * .24, .18, .025, .025, '#c9ccd2', 0)
def cooltower(k):
    """A cooling tower: a concrete shell waisted like an hourglass, open at the foot to draw air and at the top to let the steam go."""
    C = '#aaa69d'; k.cyl(0, 0, 0, 1.2, .06, '#5e6066', n=48)
    for i in range(14): a = i / 14 * 6.2832; k.box(1.0 * math.cos(a), 1.0 * math.sin(a), .06, .1, .1, .3, '#8d8982', .01)
    prof = [(.34, 1.05), (.8, .9), (1.25, .78), (1.7, .7), (2.1, .67), (2.45, .7), (2.75, .76)]
    for (z0, r0), (z1, r1) in zip(prof, prof[1:]): k.cyl(0, 0, z0, r0, z1 - z0, C, r2=r1, n=48)
    k.cyl(0, 0, .3, 1.08, .06, '#8d8982', n=48); k.cyl(0, 0, 2.75, .78, .05, '#8d8982', n=48); k.cyl(0, 0, 2.77, .69, .04, '#0b0c0f', n=48)
    for z in (1.0, 1.9): k.cyl(0, 0, z, .86 if z < 1.5 else .69, .03, '#959188', n=48)
def transformer(k):
    """A substation transformer: a tank with cooling fins on both sides, its oil tank on top and three insulators with the lines' ends on them."""
    G = '#6c7880'; k.box(0, 0, 0, 1.5, 1.0, .08, '#5e6066', .01); k.box(0, 0, .08, .9, .56, .85, G, .04)
    for y in (-.36, .36):
        for i in range(7): k.box(-.36 + i * .12, y, .2, .05, .16, .58, '#566168', .01)
    k.cyl(0, .16, 1.0, .11, .8, '#7d878e', rot=(0, 1.5708, 0))
    for x in (-.28, 0, .28):
        for j in range(4): k.cyl(x, -.12, .93 + j * .07, .075 - j * .008, .04, '#b8623a')
        k.cyl(x, -.12, 1.2, .02, .14, '#c9ccd2')
    k.box(.6, -.2, .08, .2, .16, .5, '#3a4047', .01)
def mast(k):
    """A power mast: four legs that lean in to a point, two cross arms, and insulators hanging from the arms' ends."""
    F = '#8d959e'
    for sx in (-1, 1):
        for sy in (-1, 1): k.rod((sx * .42, sy * .42, 0), (sx * .07, sy * .07, 2.9), .026, F)
    for z, w in ((.75, .68), (1.5, .5), (2.2, .32)):
        for v in (-1, 1): k.box(0, v * w / 2, z, w, .03, .03, F, 0); k.box(v * w / 2, 0, z, .03, w, .03, F, 0)
    for (z0, w0), (z1, w1) in (((0, .84), (.75, .68)), ((.75, .68), (1.5, .5)), ((1.5, .5), (2.2, .32))):
        k.rod((-w0 / 2, -w0 / 2, z0), (w1 / 2, -w1 / 2, z1), .016, F); k.rod((w0 / 2, -w0 / 2, z0), (-w1 / 2, -w1 / 2, z1), .016, F)
    for z, w in ((2.2, 1.7), (2.75, 1.2)):
        k.box(0, 0, z, w, .05, .05, F, 0)
        for v in (-1, 1): [k.cyl(v * (w / 2 - .04), 0, z - .08 - j * .06, .045, .035, '#b8623a') for j in range(3)]
    k.ball(0, 0, 2.95, .05, mat('#ff6a4a', .5, 1.2))
def lid(k, kind='p'):
    """Where a main comes up out of the ground by a wall: a steel cover in a concrete frame, and a short marker post beside it whose cap says what the main carries (orange for power, blue for water)."""
    k.box(0, 0, 0, .52, .42, .05, '#8b8d8c', .01); k.box(0, 0, .05, .4, .3, .03, STEEL, .008); k.box(0, 0, .08, .16, .03, .015, DARK, .004)
    k.cyl(.33, .12, 0, .035, .26, DARK); k.cyl(.33, .12, .26, .055, .07, mat('#e08a3c' if kind == 'p' else '#5aa7d6', .6, .25))
def hatch(k):
    """Where the belt goes under the ground: two steel leaves in a dark frame, set in the floor, with a pale strip where they meet."""
    k.box(0, 0, 0, .62, .5, .05, DARK, .01)
    for x in (-.145, .145): k.box(x, 0, .05, .27, .4, .025, STEEL, .006); k.box(x * 1.72, 0, .075, .03, .1, .02, DARK, .004)
    k.box(0, 0, .05, .02, .4, .03, '#c9ccd2', .003)
# ---- what a pass leaves (docs/design/CAMPUS.md) ----
def lights3(k):
    """The checks panel in the grading office: a steel plate on the wall with three round lamps in a row, dark until a room that makes checking better has passed. The page lights them."""
    k.box(0, 0, .3, 1.22, .07, .74, '#4c535d', .03); k.box(0, -.035, .36, 1.12, .03, .62, '#262b32', .02)
    for x in (-.36, 0, .36): k.cyl(x, -.06, .67 - .025, .165, .05, STEEL, rot=(1.5708, 0, 0)); k.cyl(x, -.085, .67 - .02, .125, .04, mat('#15191e', .3), rot=(1.5708, 0, 0)); k.box(x, -.06, .43, .2, .012, .03, '#8b93a0', .003)
def gallery(k):
    """The stand Drawing's finished pictures hang on, in the hallway opposite its door: a dark felt board on two feet, with nothing on it yet."""
    for x in (-.58, .58): k.box(x, 0, 0, .06, .06, .5, DARK, .01); k.box(x, 0, 0, .07, .44, .05, DARK, .01)
    k.box(0, 0, .36, 1.34, .07, 1.3, W2, .02); k.box(0, -.035, .42, 1.24, .02, 1.18, mat('#3c4250', .95, kind='cloth'), .005)
ARTS = [('star', -.31, 1.27, .54), ('arrow', .31, 1.27, .54), ('gear', -.41, .7, .36), ('house', 0, .7, .36), ('bolt', .41, .7, .36)]
def art(k, i=0):
    """Finished picture `i` in its place on the stand: what Drawing draws on its own screen (src/ui/tasks/draw.ts), in orange on paper, framed."""
    n, x, z, q = ARTS[i]; ring = lambda m, r: [(.5 + math.cos(v) * r(j), .5 - math.sin(v) * r(j)) for j in range(m + 1) for v in (-math.pi / 2 + j / m * 6.28318,)]
    P = {'star': ring(10, lambda j: .2 if j % 2 else .46), 'gear': ring(24, lambda j: .33 if (j // 2) % 2 else .46), 'arrow': [(.05, .6), (.6, .6), (.6, .85), (.95, .5), (.6, .15), (.6, .4), (.05, .4), (.05, .6)],
         'house': [(.1, .05), (.1, .55), (.5, .92), (.9, .55), (.9, .05), (.1, .05)], 'bolt': [(.55, .95), (.2, .45), (.48, .45), (.38, .05), (.82, .6), (.52, .6), (.55, .95)]}[n]
    k.box(x, -.06, z - q / 2, q, .04, q, W3, .012); k.box(x, -.082, z - q / 2 + .035, q - .07, .012, q - .07, mat('#f3efe2', .8, .3), .002); g = q - .16; pt = lambda p: (x + (p[0] - .5) * g, -.095, z + (p[1] - .5) * g)
    for a_, b_ in zip(P, P[1:]): k.rod(pt(a_), pt(b_), .017 if q > .4 else .014, mat('#d9621c', .7, .3))
def fence(k, way='E', w=2.0):
    """A stretch of the substation's fence, two tiles long: steel posts, three rails and a warning plate."""
    P = '#7d8794'; T = (lambda u, y=0: (u, y)) if way == 'E' else (lambda u, y=0: (y, u))
    for u in (-w / 2, 0, w / 2): x, y = T(u); k.box(x, y, 0, .06, .06, .85, P, .008)
    for z in (.2, .5, .8):
        if way == 'E': k.box(0, 0, z, w, .025, .025, P, 0)
        else: k.box(0, 0, z, .025, w, .025, P, 0)
    for i in range(int(w / .2)):
        u = -w / 2 + .1 + i * .2; x, y = T(u); k.box(x, y, .2, .014, .014, .6, '#959da8', 0)
    if way == 'E': k.box(.5, -.03, .42, .24, .015, .18, '#e6c34a', .004)
def dock(k, w=5.0):
    """Half of the halls' loading dock on the railway: a low deck with a yellow edge on the track's side, bollards, a lamp, and racks on a pallet waiting to be wheeled in."""
    k.box(0, 0, 0, w, .6, .22, '#8a8c91', .02); k.box(0, -.25, .22, w, .08, .012, '#e6c34a', 0); k.box(0, .33, 0, w, .08, .34, '#6f7177', .01)
    for x in (-2.2, -1.1, 0): k.cyl(x, -.12, .22, .05, .3, '#e6c34a'); k.cyl(x, -.12, .5, .055, .04, '#2b2f35')
    k.cyl(2.25, .12, .22, .035, 1.5, DARK); k.ball(2.25, .12, 1.8, .11, mat('#ffd28a', .6, .9))
    k.box(1.2, .02, .22, 1.0, .5, .08, W2, .01); [k.box(1.2 + x, .02, .3, .42, .44, .9, '#3d434c', .03) for x in (-.24, .24)]; k.box(1.2, .02, .75, 1.0, .5, .03, '#c9743a', 0)
    k.box(.2, .05, .22, .5, .3, .1, '#c9652c', .02); k.rod((.45, .05, .3), (.62, .05, .8), .02, '#3a3d42')
def freight(k):
    """A flat wagon of the freight train with racks strapped on it, end on to east and west."""
    k.box(0, 0, .12, 3.3, .92, .16, DARK, .03); [k.cyl(x, -.42, .02, .15, .07, '#24262a', rot=(1.5708, 0, 0)) for x in (-1.2, -.8, .8, 1.2)]; k.box(0, 0, .28, 3.2, .9, .08, '#5b4a3c', .02)
    for x in (-1.05, -.35, .35, 1.05): k.box(x, 0, .36, .58, .7, .95, '#3d434c', .03); k.box(x, -.355, .44, .46, .01, .78, '#22262c', .004); [k.box(x - .12, -.365, .52 + j * .16, .05, .01, .03, mat('#7fd7ff', .4, 1.5), 0) for j in range(4)]
    for x in (-.7, 0, .7): k.box(x, 0, 1.31, .05, .76, .02, '#c9743a', 0)
def loco(k):
    """The freight train's engine: a long hood, a cab at the back and a lamp at the front, end on to east and west."""
    k.box(0, 0, .12, 3.3, .92, .2, DARK, .03); [k.cyl(x, -.42, .02, .15, .07, '#24262a', rot=(1.5708, 0, 0)) for x in (-1.2, -.8, .8, 1.2)]
    k.box(.35, 0, .3, 2.4, .8, .7, '#c9652c', .06); k.box(-1.15, 0, .3, .9, .9, 1.0, '#b3561f', .06); k.box(-1.15, -.455, .85, .6, .02, .3, mat('#ffe2a4', .3, .6), .01)
    [k.box(.35 + x, -.405, .5, .5, .02, .34, '#8f4a1e', .005) for x in (-.7, 0, .7)]; k.cyl(.9, 0, 1.0, .12, .16, '#3a3d42'); k.ball(1.58, 0, .62, .08, mat('#ffe9b8', .5, 3)); k.box(1.5, 0, .2, .2, .8, .16, '#e6c34a', .02)


# ---- rooms that fill: what a room's own work leaves behind, the robots' own things, and an empty desk
def desk_off(k):
    """A desk nobody sits at: its screen dark, nothing on it."""
    desk(k); k.box(.1, .16, .56, .24, .16, .02, DARK, .01); k.box(.1, .16, .56, .05, .04, .16, DARK, .01); k.box(.1, .16, .66, .62, .05, .4, DARK, .02); k.box(.1, .13, .69, .56, .012, .34, mat('#16202b', .3), 0)
def _maze(k, x, y, z, w, h, tip=0, seed=1, line=True):
    r = random.Random(seed); k.box(x, y, z, w, .06, h, W3, .012, tip=tip); n = 5; q = w / n
    for i in range(1, n):
        for j in range(4):
            if r.random() < .6: k.box(x - w / 2 + q * i, y - .045, z + .06 + j * (h - .1) / 4, .03, .03, (h - .1) / 4, W2, 0, tip=tip)
            if r.random() < .5: k.box(x - w / 2 + q * (i - .5), y - .045, z + .06 + j * (h - .1) / 4, q, .03, .03, W2, 0, tip=tip)
    if line: k.box(x, y - .05, z + h * .3, w * .7, .02, .035, mat('#e8743b', .5, .8), 0, tip=tip); k.box(x + w * .33, y - .05, z + h * .3, .035, .02, h * .45, mat('#e8743b', .5, .8), 0, tip=tip)
def maze_shelf(k, seed=4): _maze(k, 0, 0, 0, .8, .6, tip=-.14, seed=seed)                # stood on a shelf or a crate
def maze_floor(k, seed=7):
    """Solved mazes with nowhere left to hang: two flat in a pile, a big one leant on them."""
    k.box(0, .1, 0, 1.0, .8, .07, W3, .015, .1); k.box(.04, .1, .07, .95, .76, .07, W1, .015, -.08); _maze(k, 0, -.28, 0, 1.05, .85, tip=-.3, seed=seed)
MADE = '#b79cff'   # the one light that means "made by the robots": used for nothing else (docs/ART.md)
PALE = '#a4a9b6'   # their metal: pale, but under the Machine's light (the brightest thing on the map)
def maze_own(k, w=4.0, d=3.95):
    """The maze table once the robots have rebuilt it: the wooden table is gone and theirs stands in its place, pale metal lit from inside,
    wider than the old one with its corners cut. The top is where it was (the live maze is drawn there)."""
    for s, z, h, m in ((.95, 0, .16, PALE), (.6, .16, .2, '#aeb4c2'), (.3, .36, .1, PALE)):
        k.box(0, 0, z, w + s, d + s - .5, h, m, .05); k.box(0, 0, z, w + s - .5, d + s, h, m, .05)
    for y in (-1, 1): k.box(0, y * (d / 2 + .34), .16, w - .3, .1, .1, mat(MADE, .4, 2.1), .01)
    for x in (-1, 1): k.box(x * (w / 2 + .34), 0, .16, .1, d - .3, .1, mat(MADE, .4, 2.1), .01)
    k.box(0, 0, .46, w, d, .1, PALE, .04); k.box(0, 0, .56, w - .3, d - .3, .012, '#15171b', .01)
    for y in (-1, 1): k.box(0, y * (d / 2 - .1), .54, w - .04, .16, .07, '#eef0f6', .025)
    for x in (-1, 1): k.box(x * (w / 2 - .1), 0, .54, .16, d - .04, .068, '#eef0f6', .025)
    for x in (-1, 1):
        for y in (-1, 1): k.cyl(x * (w / 2 + .3), y * (d / 2 + .3), .16, .09, .7, PALE); k.ball(x * (w / 2 + .3), y * (d / 2 + .3), .92, .12, mat(MADE, .4, 2.3))
def slate(k, seed=1):
    """Arithmetic: a slate full of sums, hung up."""
    r = random.Random(seed); k.box(0, 0, .62, .95, .05, .7, W2, .012); k.box(0, -.02, .66, .85, .02, .62, mat('#1e252b', .6), .004)
    for i in range(5): k.box(-.38 + r.uniform(.2, .35), -.035, .72 + i * .11, r.uniform(.35, .7), .008, .03, '#d9dade', 0)
    k.box(.25, -.035, .7, .2, .008, .05, mat('#e8743b', .5, .8), 0)
def slate_floor(k, seed=3):
    """Slates with nowhere left to hang: a stack, and one on a stand."""
    for i in range(4): k.box(.3, .12, i * .06, .9, .7, .05, W2 if i % 2 else '#1e252b', .01, .06 * (i - 1.5))
    k.rod((-.5, .12, 0), (-.3, -.02, .95), .022, W1); k.rod((-.1, .12, 0), (-.3, -.02, .95), .022, W1); k.box(-.3, -.1, .28, .8, .05, .62, W2, .012, tip=-.18); k.box(-.3, -.13, .32, .7, .02, .54, mat('#1e252b', .6), .004, tip=-.18)
    r = random.Random(seed)
    for i in range(4): k.box(-.3 + r.uniform(-.1, .1), -.15 + i * .018, .4 + i * .1, r.uniform(.3, .55), .008, .028, '#d9dade', 0, tip=-.18)
def frame_own(k):
    """Arithmetic once the robots count their own way: a tall frame of rods and lit beads, far more than a hand could move."""
    k.box(0, 0, 0, 2.0, .56, .12, PALE, .03); k.box(0, -.2, .12, 1.7, .06, .05, mat(MADE, .4, 2), .01)
    for x in (-.9, .9): k.box(x, 0, .12, .1, .16, 1.55, PALE, .02)
    k.box(0, 0, 1.62, 1.9, .16, .1, PALE, .02); r = random.Random(5)
    for i in range(9):
        z = .28 + i * .15; k.rod((-.84, 0, z), (.84, 0, z), .012, '#aeb6c2'); x = -.78
        while x < .78:
            g = r.random() < .45
            if r.random() < .72: k.ball(x, 0, z, .05, mat(MADE if g else '#8f96a6', .4, 2 if g else 0), (1, 1.5, 1))
            x += .105
def bench_long(k, w=3.3):
    """Grading: a long table for the graders who came after the first six."""
    for x in (-w / 2 + .12, 0, w / 2 - .12): k.box(x, 0, 0, .08, .5, .5, DARK, .01)
    k.box(0, 0, .5, w, .62, .06, W1, .025); r = random.Random(11); x = -w / 2 + .25
    while x < w / 2 - .2: k.box(x, r.uniform(-.14, .14), .56, .2, .27, r.uniform(.012, .05), '#e4e1d8', .003, r.uniform(-.3, .3)); x += r.uniform(.3, .55)
def chairs(k):
    """Chairs stacked for a bench that has not come yet."""
    for i in range(3): k.box(0, 0, .3 + i * .13, .42, .4, .05, '#46536a', .02); k.box(0, .2, .34 + i * .13, .4, .05, .34, '#46536a', .02)
    for x in (-.18, .18):
        for y in (-.17, .17): k.cyl(x, y, 0, .018, .3, STEEL)
def gate(k):
    """An automated grader: a short belt, and an arch the runs pass under, with a screen's cold light."""
    k.box(0, 0, 0, .5, 1.1, .34, '#3a414b', .02); k.box(0, 0, .34, .4, 1.06, .03, '#15171b', .005)
    for x in (-.27, .27): k.box(x, 0, 0, .07, .2, .85, STEEL, .02)
    k.box(0, 0, .8, .62, .22, .1, STEEL, .02); k.box(0, -.115, .82, .4, .01, .05, mat('#9fc3e6', .4, 3), 0); k.box(0, .3, .37, .22, .3, .02, '#e4e1d8', .003, .2); k.box(0, -.35, .37, .22, .3, .02, '#e4e1d8', .003, -.1)

# ---- the founder's office: what the years leave there (docs/founder/reviews/2026-12-23-look3d-live.md)
def board_blank(k, w=2.2):
    k.box(0, 0, .55, w, .06, .85, '#8b9099', .02); k.box(0, -.03, .6, w - .1, .03, .75, mat('#b4b8be', .4), .005); k.box(0, -.08, .54, w - .3, .1, .03, '#8b9099', .01)
    for x, c in ((-.3, '#c9483f'), (-.1, '#3a6fb0')): k.box(x, -.09, .57, .12, .03, .025, c, .005)
def cheat(k):
    """The first cheat caught: that maze on paper, its red line through a wall, pinned on the whiteboard."""
    r = random.Random(2); k.box(0, -.055, .68, 1.15, .012, .6, '#ecebe4', .003, .04); k.cyl(0, -.07, 1.24, .035, .03, '#c9483f', rot=(1.5708, 0, 0))
    for i in range(1, 6):
        for j in range(3):
            if r.random() < .6: k.box(-.57 + i * .19, -.064, .72 + j * .17, .022, .006, .17, '#3a4048', 0)
            if r.random() < .55: k.box(-.57 + (i - .5) * .19, -.064, .72 + j * .17, .19, .006, .022, '#3a4048', 0)
    k.box(0, -.068, .95, .95, .006, .045, mat('#d8362c', .5, .6), 0)
def maze_hand(k):
    """The first maze a room drew for itself, in pale wood, propped on the corner of the desk."""
    _maze(k, .42, -.14, .56, .62, .5, tip=-.55, seed=9); k.box(.42, .02, .56, .6, .22, .04, W2, .008)
def brass(k):
    """A brass model of the Machine on the shelf's middle row, a post for every room (the lights are drawn live)."""
    B = mat('#c9a04a', .3, 0, 1); z = (1.35 - .06) / 3 + .05; k.box(0, -.02, z, 1.2, .26, .03, B, .008); k.cyl(0, -.02, z + .03, .13, .08, B); k.cyl(0, -.02, z + .11, .1, .2, B, .02)
    for i in range(11): x = -.55 + i * .11; x += .0 if abs(x) > .16 else (.18 if x >= 0 else -.18) * 0; k.cyl(x, -.08, z + .03, .018, .1, B) if abs(x) > .15 else None
def slate_lean(k, seed=8):
    """A slate of sums stood against the wall, under the screen."""
    r = random.Random(seed); k.box(0, 0, 0, .9, .05, .62, W2, .012, tip=-.2); k.box(0, -.03, .04, .8, .02, .54, mat('#1e252b', .6), .004, tip=-.2)
    for i in range(4): k.box(r.uniform(-.12, .05), -.05 + i * .022, .12 + i * .11, r.uniform(.35, .6), .008, .03, '#d9dade', 0, tip=-.2)
def maze_stack(k, n=9, seed=3):
    """Years of solved mazes: a pile as high as a desk, the last one on top."""
    r = random.Random(seed)
    for i in range(n): k.box(r.uniform(-.04, .04), r.uniform(-.04, .04), i * .085, 1.0, .82, .075, W3 if i % 2 else W1, .012, r.uniform(-.14, .14))
    z = n * .085; k.box(0, 0, z, .98, .8, .03, W3, .01, .08)
    for i in range(1, 5):
        if r.random() < .8: k.box(-.49 + i * .2, r.uniform(-.1, .1), z + .03, .03, .5, .04, W2, 0, .08)
        if r.random() < .8: k.box(r.uniform(-.15, .15), -.4 + i * .16, z + .03, .55, .03, .04, W2, 0, .08)
    k.box(.1, .05, z + .035, .6, .035, .02, mat('#e8743b', .5, .8), 0, .08)
def slate_stack(k, n=8, seed=4):
    """Years of sums: slates in their pale frames piled as high as a desk, one propped on top."""
    r = random.Random(seed)
    for i in range(n): a = r.uniform(-.12, .12); k.box(0, 0, i * .09, 1.0, .8, .08, W3, .012, a); k.box(0, 0, i * .09 + .012, .86, .66, .072, '#1e252b', .004, a)
    z = n * .09; k.box(0, .1, z, .9, .05, .6, W3, .012, tip=-.25); k.box(0, .07, z + .04, .8, .02, .52, mat('#1e252b', .6), .004, tip=-.25)
    for i in range(4): k.box(r.uniform(-.1, .1), .055 + i * .025, z + .12 + i * .1, r.uniform(.35, .6), .008, .03, '#f1efe6', 0, tip=-.25)
def bench_packed(k, n=3, w=3.3):
    """Grading on moving-in day: the benches still to come, flat against a wall under a dust sheet. One fewer each time a bench is set up."""
    r = random.Random(5)
    for i in range(n): k.box(r.uniform(-.04, .04), 0, i * .13, w, .62, .06, W1, .02); k.box(0, .18, .06 + i * .13, w - .3, .05, .07, DARK, .01); k.box(0, -.18, .06 + i * .13, w - .3, .05, .07, DARK, .01)
    c = mat('#bdb7a6', .95, kind='cloth'); h = n * .13 + .02
    k.box(.25, .02, h, w * .78, .7, .035, c, .03, .03); k.box(.25, -.36, h * .45, w * .78, .03, h * .62, c, .012, .03); k.box(.25 + w * .39, .02, h * .5, .03, .68, h * .6, c, .012, .03)  # the sheet: over the top, hanging down the front and one end, the bench ends showing at the other
def boxes(k, n=3):
    """Moving boxes: card, taped, one open."""
    P = [(-.3, 0, 0, .5, .42, .36, .1), (.28, .04, 0, .46, .4, .32, -.12), (-.05, .02, .36, .44, .38, .3, .3)][:n]
    for x, y, z, w, d, h, a in P: k.box(x, y, z, w, d, h, '#b98a55', .015, a); k.box(x, y, z + h, .08, d + .01, .012, '#d9c9a8', 0, a)
def desk_new(k):
    """A desk bought and not yet sat at: still wrapped, its screen dark, a box on it. (A desk somebody has left for good is desk_off: bare.)"""
    desk(k); k.box(.1, .16, .56, .24, .16, .02, DARK, .01); k.box(.1, .16, .56, .05, .04, .16, DARK, .01); k.box(.1, .16, .66, .62, .05, .4, '#c9ccd2', .02); k.box(.1, .13, .69, .56, .012, .34, '#dfe1e6', 0)
    k.box(-.35, -.05, .56, .5, .4, .3, '#b98a55', .015, .15); k.box(-.35, -.05, .86, .1, .41, .012, '#d9c9a8', 0, .15)

# ---- the training block's rooms that fill (docs/ART.md): what each room's work leaves, and the robots' own version of its centre ----
def tower_made(k, n=3, seed=1):
    """Block towers: a tower somebody finished and nobody took down, widest at the foot."""
    r = random.Random(seed)
    for i in range(n): w = .7 - i * (.42 / max(1, n - 1)); k.box(r.uniform(-.02, .02), 0, i * .2, w, .34, .195, ['#d98a4e', '#c9743a', '#e2a36e', '#b9643a'][(i + seed) % 4], .02, r.uniform(-.05, .05))
def tower_row(k, seed=2):
    """Years of towers along a wall: three of different heights, shoulder to shoulder."""
    r = random.Random(seed)
    for j, (x, n) in enumerate(((-.62, 4), (0, 6), (.62, 3))):
        for i in range(n): w = .5 - i * .05; k.box(x + r.uniform(-.015, .015), r.uniform(-.02, .02), i * .2, w, .32, .195, ['#d98a4e', '#c9743a', '#e2a36e', '#b9643a'][(i + j) % 4], .02, r.uniform(-.06, .06))
def tower_own(k):
    """Block towers once the robots stack their own: four thin masts on a cut-cornered plinth, and between them a tower of pale blocks no hand could balance, each on a point of the one below."""
    k.box(0, 0, 0, 1.9, 1.3, .12, PALE, .04); k.box(0, 0, 0, 1.5, 1.6, .11, PALE, .04); k.box(0, -.72, .11, 1.2, .06, .05, mat(MADE, .4, 2), .01); k.box(0, 0, .12, 1.1, .9, .02, '#8f96a6', .005)
    for x in (-.8, .8):
        for y in (-.5, .5): k.cyl(x, y, .12, .035, 2.05, PALE)
    for z in (.9, 1.6, 2.12): [k.rod((-.8, y, z), (.8, y, z), .016, '#8f96a6') for y in (-.5, .5)]; [k.rod((x, -.5, z), (x, .5, z), .016, '#8f96a6') for x in (-.8, .8)]
    for i in range(6): k.box(0, 0, .14 + i * .31, .56, .56, .29, '#c9743a' if i == 5 else '#d98a4e' if i == 2 else '#8f96a6' if i % 2 else PALE, .025, i * .785);  # two of the room's own brick-orange blocks among theirs, one on top
    k.box(0, 0, .14 + i * .31 + .29, .36, .36, .02, mat(MADE, .4, 2), 0, i * .785)
def chip_tray(k, seed=1):
    """Circuits: finished boards stood on edge in a tray."""
    r = random.Random(seed); k.box(0, 0, 0, .9, .5, .1, '#5b626c', .02)
    for i in range(7): k.box(-.36 + i * .12, 0, .1, .025, .42, r.uniform(.3, .42), '#2f6b4f', .004); k.box(-.36 + i * .12, -.215, .2, .03, .01, .08, mat('#f2b45e', .5, .8), 0)
def chip_stack(k, n=5, seed=3):
    """Years of boards: trays piled as high as a desk, the top one full."""
    r = random.Random(seed)
    for i in range(n): k.box(r.uniform(-.03, .03), r.uniform(-.02, .02), i * .14, .92, .6, .12, '#5b626c' if i % 2 else '#6d7580', .015, r.uniform(-.08, .08)); k.box(0, -.3, i * .14 + .03, .5, .012, .05, '#2f6b4f', 0, 0)
    z = n * .14
    for i in range(7): k.box(-.36 + i * .12, 0, z, .025, .5, r.uniform(.22, .36), '#2f6b4f', .004)
def chip_own(k):
    """Circuits once the robots lay their own: no bench. A pale column holds one wafer under a ring, lit from below, far finer than a board."""
    k.cyl(0, 0, 0, .78, .14, PALE); k.cyl(0, 0, .14, .62, .06, mat(MADE, .4, 2)); k.cyl(0, 0, .2, .5, .5, PALE); k.cyl(0, 0, .7, .58, .05, '#c3c7d3')
    k.cyl(0, 0, .75, .44, .02, mat('#23262c', .25)); k.cyl(0, 0, .77, .4, .006, mat('#2f8a5f', .3, .35)); [k.box(x, y, .777, w, d, .003, mat('#f2b45e', .5, .9), 0) for x, y, w, d in ((0, .12, .5, .02), (-.12, -.05, .02, .3), (.14, -.02, .02, .36), (0, -.2, .4, .02))]  # a green wafer with gold lines, as on the room's boards
    for a in range(3): x, y = math.cos(a * 2.094 + .5) * .66, math.sin(a * 2.094 + .5) * .66; k.cyl(x, y, .14, .04, 1.3, PALE); k.rod((x, y, 1.44), (x * .55, y * .55, 1.44), .03, PALE)
    k.cyl(0, 0, 1.4, .3, .07, PALE); k.cyl(0, 0, 1.36, .22, .04, mat(MADE, .4, 2))
def fold_made(k, seed=1):
    """Protein folding: a chain that was folded right, kept on a stand."""
    r = random.Random(seed); k.cyl(0, 0, 0, .2, .04, DARK); k.cyl(0, 0, .04, .014, .34, STEEL); P = [(0, 0, .4)]
    for i in range(9): x, y, z = P[-1]; P.append((max(-.26, min(.26, x + r.uniform(-.16, .16))), max(-.18, min(.18, y + r.uniform(-.12, .12))), z + r.uniform(.02, .1)))
    for a, b in zip(P, P[1:]): k.rod(a, b, .018, '#dfe2e6')
    for i, q in enumerate(P): k.ball(*q, .07, ('#7fa7c9', '#c9743a', '#dfe2e6')[(i + seed) % 3])
def fold_case(k, seed=4):
    """Years of folds: a low open shelf of them, two rows, each on its own stand."""
    r = random.Random(seed); k.box(0, .12, 0, 1.4, .3, .5, W2, .02); k.box(0, -.14, 0, 1.4, .3, .22, W2, .02)
    for j, (y, z, n) in enumerate(((.12, .5, 4), (-.14, .22, 5))):
        for i in range(n):
            x = -.55 + i * 1.1 / (n - 1); k.cyl(x, y, z, .012, .14, STEEL)
            for m in range(4): k.ball(x + r.uniform(-.07, .07), y + r.uniform(-.04, .04), z + .14 + m * .065, .052, ('#7fa7c9', '#c9743a', '#dfe2e6')[(i + m + j) % 3])
def fold_own(k):
    """Protein folding once the robots fold their own: the tables go. A pale ring on the floor, and over it a chain as tall as the room's people, lit bead by bead."""
    k.cyl(0, 0, 0, .95, .1, PALE); k.cyl(0, 0, .1, .8, .04, mat(MADE, .4, 1.8)); k.cyl(0, 0, .14, .66, .05, '#c3c7d3'); P = []
    for i in range(26): a = i * .82; rr = .42 * math.sin(.35 + i * .12) + .12; P.append((math.cos(a) * rr, math.sin(a) * rr * .8, .34 + i * .066))
    for a, b in zip(P, P[1:]): k.rod(a, b, .018, '#aeb6c2')
    for i, q in enumerate(P): k.ball(*q, .08 if i % 4 else .105, mat(MADE, .4, 2) if i % 5 == 0 else ('#7fa7c9', '#c9743a', '#dfe2e6')[i % 3])  # the beads keep the colours they have on the stands
    for a in (0.6, 2.7, 4.8): k.rod((math.cos(a) * .8, math.sin(a) * .8, .14), (0, 0, 2.12), .014, '#8f96a6')
    k.ball(0, 0, 2.12, .06, PALE)
def canvas_lean(k, seed=1):
    """Drawing: finished sheets on boards, leant against the wall, the last in front."""
    r = random.Random(seed)
    for i in range(3):
        x = -.22 + i * .2; y = .1 - i * .07; k.box(x, y, 0, .62, .03, .74 - i * .06, '#e4e1d8', .006, r.uniform(-.06, .06), tip=-.2)
    c = ('#c9743a', '#3a6fb0', '#4f8a5e')[seed % 3]
    for i in range(3): k.box(.18 + r.uniform(-.16, .1), -.075 - i * .001, .2 + i * .14, r.uniform(.2, .4), .008, .03, c if i != 1 else '#33383f', 0, r.uniform(-.5, .5), tip=-.2)
def canvas_stack(k, n=8, seed=5):
    """Years of drawings: boards laid flat in a pile as high as a desk, a roll or two on top."""
    r = random.Random(seed)
    for i in range(n): k.box(r.uniform(-.05, .05), r.uniform(-.04, .04), i * .075, .95, .72, .065, '#e4e1d8' if i % 3 else W3, .008, r.uniform(-.16, .16))
    z = n * .075; k.cyl(-.1, .1, z + .05, .05, .8, '#f1efe6', rot=(0, math.pi / 2, .3)); k.cyl(.05, -.12, z + .05, .05, .7, '#d9c9a8', rot=(0, math.pi / 2, -.2))
def draw_own(k):
    """Drawing once the robots draw their own: the easels go. One pale slab as wide as three of them, a lit sheet on it, and a bridge that runs over it carrying the pen."""
    k.box(0, 0, 0, 3.3, 1.25, .1, PALE, .04); k.box(0, 0, 0, 3.0, 1.5, .09, PALE, .04); k.box(0, -.68, .1, 2.6, .06, .05, mat(MADE, .4, 2), .01)
    for x in (-1.3, 1.3): k.box(x, 0, .1, .16, .9, .42, '#c3c7d3', .03)
    k.box(0, 0, .52, 3.1, 1.2, .07, PALE, .03); k.box(0, 0, .59, 2.8, .98, .012, '#b9b6cc', .004); [k.box(x, y, .603, w, .03, .004, mat('#ed731f', .5, 1.1) if i % 2 else '#3a3d4a', 0, a) for i, (x, y, w, a) in enumerate(((-.9, .1, .9, .5), (-.5, -.15, .7, -.4), (-.95, -.2, .5, 1.2), (-.2, .2, .6, .1)))]
    for y in (-.56, .56): k.box(0, y, .59, 3.0, .05, .06, '#8f96a6', .01)
    k.box(.55, 0, .7, .12, 1.3, .1, '#c3c7d3', .02); k.box(.55, -.2, .62, .1, .12, .1, mat(MADE, .4, 2.2), .01)
def card_crate(k, seed=1):
    """Kernels: cards that were tuned and passed, upright in an open crate."""
    r = random.Random(seed); k.box(0, 0, 0, .82, .56, .3, '#3d434d', .02)
    for i in range(5): k.box(-.28 + i * .14, 0, .3, .05, .48, .3 + r.uniform(0, .05), '#2b2f36', .008); k.box(-.28 + i * .14, 0, .6 + r.uniform(0, .04), .052, .44, .02, mat('#ed731f', .5, .8), 0)
def card_stack(k, n=4, seed=2):
    """Years of cards: crates piled as high as a desk."""
    r = random.Random(seed)
    for i in range(n): k.box(r.uniform(-.03, .03), r.uniform(-.02, .02), i * .2, .86, .6, .18, '#3d434d' if i % 2 else '#4a5058', .02, r.uniform(-.1, .1)); k.box(0, -.305, i * .2 + .06, .3, .01, .06, mat('#ed731f', .5, .7), 0)
    z = n * .2
    for i in range(5): k.box(-.28 + i * .14, 0, z, .05, .5, .26, '#2b2f36', .008)
def kernel_own(k):
    """Kernels once the robots tune their own: no bench and no fans. A pale tank, its cards stood in a row under a still liquid, lit from below."""
    k.box(0, 0, 0, 2.3, .95, .14, PALE, .04); k.box(0, 0, 0, 2.0, 1.2, .13, PALE, .04); k.box(0, -.5, .14, 1.8, .06, .05, mat(MADE, .4, 2), .01)
    k.box(0, 0, .14, 1.9, .8, .78, '#c3c7d3', .05); k.box(0, 0, .86, 1.74, .64, .07, mat('#262a36', .12), .01); k.box(0, 0, .925, 1.7, .6, .008, mat(MADE, .2, .45), 0)
    for i in range(9): k.box(-.72 + i * .18, 0, .9, .05, .52, .1, '#2b2f36', .008); k.box(-.72 + i * .18, 0, 1.0, .052, .5, .014, mat('#ed731f', .5, .9), 0)  # the room's dark cards with their orange edges
    for x in (-1.0, 1.0): k.cyl(x, .2, .14, .07, 1.2, PALE); k.rod((x, .2, 1.34), (x * .6, .2, 1.0), .035, PALE)

# ---- what a desk is in the rooms where nobody types (docs/ART.md, "Rooms that fill"): at work, still wrapped, left for good ----
def _easel(k): [k.rod((x, -.1, .03), (x * .4, .1, 1.3), .025, W2) for x in (-.22, .22)]; k.rod((0, .4, .03), (0, .1, 1.25), .022, W2); k.box(0, -.06, .48, .74, .05, .04, W2, .01)
def desk_easel(k, state='n'):
    """Drawing: an easel each. At work a sheet half drawn; wrapped, the board in brown paper and string with a box at its foot; left, the bare easel."""
    _easel(k)
    if state == 'n': k.box(0, -.03, .52, .66, .03, .62, '#e4e1d8', .008, tip=-.12); [k.box(x, -.065 - z * .12 + .09, z, w, .008, .03, c, 0, a, tip=-.12) for x, z, w, c, a in ((-.1, .72, .3, '#c9743a', .5), (.08, .86, .26, '#3a6fb0', -.4), (0, 1.0, .34, '#33383f', .1))]
    if state == 'new': k.box(0, -.03, .52, .68, .05, .64, '#b98a55', .01, tip=-.12); k.box(0, -.06, .52, .03, .012, .64, '#d9c9a8', 0, tip=-.12); k.box(.3, -.32, 0, .34, .28, .24, '#b98a55', .015, .3)
def desk_stand(k, state='n'):
    """Protein folding: a small bench with a stand. At work a chain hangs half folded; wrapped, a box on it; left, bare."""
    for x in (-.42, .42): k.box(x, 0, 0, .06, .5, .52, DARK, .01)
    k.box(0, 0, .52, 1.0, .58, .05, W3, .02)
    if state != 'off': k.cyl(.3, .12, .57, .1, .025, DARK); k.cyl(.3, .12, .59, .014, .62, STEEL); k.rod((.3, .12, 1.2), (.05, .05, 1.2), .012, STEEL)
    if state == 'n':
        P = [(.05, .05, 1.16), (-.03, .02, 1.06), (.08, .0, .97), (-.02, .04, .88), (-.12, .0, .8), (-.02, -.04, .72)]
        for a, b in zip(P, P[1:]): k.rod(a, b, .014, '#dfe2e6')
        for i, q in enumerate(P): k.ball(*q, .055, ('#7fa7c9', '#c9743a', '#dfe2e6')[i % 3])
        k.box(-.28, -.08, .57, .26, .2, .012, '#e4e1d8', .003, .2)
    if state == 'new': k.box(-.18, 0, .57, .46, .38, .3, '#b98a55', .015, .12); k.box(-.18, 0, .87, .09, .39, .012, '#d9c9a8', 0, .12)
def desk_table(k, state='n'):
    """Block towers: a low table to build on. At work a tower half built and blocks to hand; wrapped, a box on it; left, bare."""
    k.box(0, 0, 0, 1.0, .6, .06, DARK, .02); [k.box(x, y, .06, .07, .07, .22, DARK, .01) for x in (-.42, .42) for y in (-.22, .22)]; k.box(0, 0, .28, 1.1, .68, .05, W3, .02)
    if state == 'n': [k.box(-.15, .02, .33 + i * .16, .4 - i * .08, .3, .155, ('#d98a4e', '#c9743a', '#e2a36e')[i], .015, i * .12) for i in range(3)]; k.box(.34, -.12, .33, .22, .2, .14, '#e2a36e', .015, .5); k.box(.3, .16, .33, .2, .18, .14, '#c9743a', .015, -.3)
    if state == 'new': k.box(-.1, 0, .33, .5, .4, .3, '#b98a55', .015, .15); k.box(-.1, 0, .63, .1, .41, .012, '#d9c9a8', 0, .15)

# ---- the scene in Mazes (docs/ideas/FIRST-JOB.md): the wooden maze the robots lifted off, and the envelope from over the road ----
def maze_lean(k):
    """The wooden maze off the old table, for good: its top folded in four like a game board and stood against the back wall, maze side out.
    A quarter as big as the table it came off; the walls are a piece of the last maze the people built."""
    T = -.2; w = 1.72; n = 5; q = w / n; r = random.Random(5); lean = lambda z: -.045 - (w / 2 - z) * .2
    for i in range(1, 4): k.box(0, i * .07, 0, w - (i % 2) * .02, .06, w, W1 if i % 2 else W3, .012, tip=T)   # the three leaves folded under
    k.box(0, 0, 0, w, .06, w, '#c9a274', .012, tip=T)
    for i in range(n + 1):
        for j in range(n):
            if i in (0, n) or r.random() < .5: k.box(-w / 2 + q * i, lean((j + .5) * q), j * q, .04, .03, q, '#5f4128', 0, tip=T)
            if i < n and (j == 0 or r.random() < .45): k.box(-w / 2 + q * (i + .5), lean(j * q + .02), j * q, q, .03, .04, '#5f4128', 0, tip=T)
    for i in range(n): k.box(-w / 2 + q * (i + .5), lean(w - .02), w - .04, q, .03, .04, '#5f4128', 0, tip=T)
def envelope(k, opened=False):
    """A sealed envelope propped on the table's edge, big enough to be found from the home view; opened, its flap is up and the cards stand out of it."""
    P = mat('#f3ead6', .6, .25); k.box(0, 0, 0, .78, .05, .5, P, .012, tip=-.5)
    if not opened: k.box(0, -.045, .3, .5, .012, .02, '#cdbf9f', 0, tip=-.5); k.cyl(0, -.07, .2, .085, .03, mat('#ed731f', .5, .9), rot=(1.07, 0, 0))
    else:
        k.box(0, .2, .42, .78, .04, .3, '#e2d6bb', .01, tip=.35)
        for i, c in enumerate(('#ed731f', '#3fb8a8', '#ed731f')): k.box(-.2 + i * .2, .08, .34, .2, .02, .34, '#fbf7ec', .006, -.1 + i * .1, tip=-.5); k.box(-.2 + i * .2, .05, .6, .12, .012, .04, mat(c, .5, .8), 0, tip=-.5)

# ---- Sorting: every level leaves a sorted run, the staff sort at waist-high rails, and the robots' own is one long oval track ----
SORT = ('#e2a36e', '#d98a4e', '#c9743a', '#b5622c')
def _run(k, x, y, z, n, w=.19, d=.28, h0=.09, dh=.06, seed=0, label=True):
    """A sorted run: n parcels side by side, each a step taller than the last, a label on each."""
    for i in range(n):
        px = x + (i - (n - 1) / 2) * (w + .035); h = h0 + i * dh; k.box(px, y, z, w, d, h, SORT[(i + seed) % 4], .015)
        if label: k.box(px, y - d / 2 - .003, z + h * .4, w * .5, .008, .045, '#e4e1d8', 0)
def _pallet(k, w=1.15, d=.8): [k.box(x, 0, 0, .09, d, .07, W2, .005) for x in (-w / 2 + .08, 0, w / 2 - .08)]; [k.box(0, y, .07, w, .13, .03, W1, .005) for y in (-d / 2 + .08, -d / 6, d / 6, d / 2 - .08)]
def sort_row(k, seed=0):
    """One finished run left as it came out, on a low shelf against the back wall: seven parcels, small to large."""
    [k.box(x, 0, 0, .05, .34, .24, W2, .008) for x in (-.8, .8)]; k.box(0, 0, .24, 1.75, .4, .04, W3, .012); _run(k, 0, 0, .28, 7, seed=seed)
def sort_stack(k, seed=2):
    """Later runs go on a pallet on the floor, and the years stack them as high as a desk: every layer still in order, the tallest at one end."""
    _pallet(k, 1.08, .74); _run(k, 0, -.2, .1, 5, .17, .27, .14, .05, seed, False); _run(k, 0, .19, .1, 5, .17, .3, .3, .09, seed + 1, False)
    k.box(-.3, -.2, .1 + .14, .46, .25, .03, '#d9c9a8', .004, .04); _run(k, -.3, -.2, .27, 2, .17, .25, .08, .05, seed + 2, False)
def desk_rail(k, state='n'):
    """Sorting's desk: a waist-high rail with five slots. The rail is one picture, bare, as somebody leaves it for good (state 'off'); what stands on it is another, laid
    over it (src/ui/comps.ts, DESK_OVER): at work three parcels in order and two waiting, wrapped a box."""
    if state == 'off':
        for x in (-.5, .5): k.box(x, 0, 0, .06, .34, .56, DARK, .01); k.box(x, 0, 0, .1, .46, .03, DARK, .008)
        k.box(0, 0, .56, 1.12, .4, .04, W3, .012); k.box(0, .19, .6, 1.12, .03, .1, W2, .006); [k.box(-.54 + i * .216, 0, .6, .022, .36, .07, W2, .004) for i in range(6)]
    if state == 'n':
        [k.box(-.432 + i * .216, .02, .6, .15, .24, .1 + i * .065, SORT[i % 4], .012) for i in range(3)]
        k.box(.24, -.02, .6, .15, .24, .13, SORT[3], .012, .5); k.box(.43, .02, .6, .14, .22, .3, SORT[1], .012, -.25)
    if state == 'new': k.box(-.12, 0, .6, .5, .34, .3, '#b98a55', .015, .12); k.box(-.12, 0, .9, .09, .35, .012, '#d9c9a8', 0, .12)
def sort_table(k):
    """Sorting's own thing while people do it: one long table, parcels tipped out at one end and stood in order towards the other."""
    [k.box(x, y, 0, .08, .08, .5, DARK, .01) for x in (-1.3, 1.3) for y in (-.3, .3)]; k.box(0, 0, .5, 2.9, .8, .06, W3, .02)
    r = random.Random(7)
    for i in range(6): k.box(-1.2 + r.uniform(0, .7), r.uniform(-.26, .26), .56 + (.0 if i < 5 else .2), .2, .26, r.choice((.1, .16, .22, .3)) if i < 5 else .12, SORT[i % 4], .012, r.uniform(-1, 1))
    for i in range(7): k.box(-.12 + i * .215, -.14, .56, .18, .3, .09 + i * .055, SORT[(i + 1) % 4], .015)
def sort_own(k):
    """Sorting once the robots sort their own: the table goes. One long pale track, an oval, the room's orange parcels going round it in order, and over the near side a comb with a lit tooth down to each."""
    def oval(z, L, r, h, m, n=20):  # one mesh: a box with a round end each side
        P = [(L / 2 + r * math.sin(a), -r * math.cos(a)) for a in (math.pi * i / n for i in range(n + 1))]; P += [(-x, -y) for x, y in P]; N = len(P)
        me = bpy.data.meshes.new('oval'); me.from_pydata([(x, y, z) for x, y in P] + [(x, y, z + h) for x, y in P], [], [(i, (i + 1) % N, N + (i + 1) % N, N + i) for i in range(N)] + [tuple(range(N, 2 * N)), tuple(reversed(range(N)))]); me.update()
        for q in me.polygons: q.use_smooth = len(q.vertices) == 4
        o = bpy.data.objects.new('oval', me); bpy.context.collection.objects.link(o); return k.put(o, m)
    oval(0, 2.3, .68, .08, PALE); oval(.08, 2.3, .6, .3, '#8f96a6'); oval(.38, 2.3, .64, .04, '#5b6170'); oval(.42, 2.3, .3, .08, PALE); oval(.5, 2.3, .2, .012, '#8f96a6')
    X = [-1.2 + i * .343 for i in range(8)]; H = [.1 + i * .065 for i in range(8)]
    for i in range(8): k.box(X[i], -.47, .42, .2, .24, H[i], SORT[i % 4], .014)
    for i in range(4): k.box(.9 - i * .6, .47, .42, .2, .24, .5 - i * .1, SORT[(i + 2) % 4], .014)
    k.box(1.62, .1, .42, .2, .24, .55, SORT[1], .014, 1.2); k.box(-1.62, -.05, .42, .2, .24, .1, SORT[0], .014, 1.3)
    for x in (-1.36, 1.36): k.cyl(x, 0, .5, .035, .78, PALE); k.rod((x, 0, 1.28), (x, -.47, 1.28), .022, PALE)
    k.box(0, -.47, 1.255, 2.78, .06, .05, PALE, .01); k.box(0, -.47, 1.24, 2.6, .03, .015, mat(MADE, .4, 2), 0)
    for x, h in zip(X, H): k.rod((x, -.47, 1.25), (x, -.47, .42 + h + .05), .013, PALE); k.ball(x, -.47, .42 + h + .04, .03, mat(MADE, .4, 2.2))

# ---- Games: tables for two (the only room where people sit facing each other), finished boards kept on a rack, and the robots' six-sided table under a two-faced clock ----
PLAY = ('#ed731f', '#f3f1ea')   # the two sides' pieces
def _squares(k, x, y, z, w, n=6, tip=0, light='#e4e1d8', dark='#4a4f58'):
    """A board's squares, n by n over a width w, lying flat or tipped back by `tip` about its near edge."""
    s = w / n; c, sn = math.cos(tip), math.sin(tip)
    for i in range(n * n): u = -w / 2 + (i % n + .5) * s; v = (i // n + .5) * s; k.box(x + u, y - w / 2 * (0 if tip else 1) + v * c, z + v * sn - .005, s * .97, s * .97, .01, light if (i + i // n) % 2 else dark, 0, 0, None, tip)
def _stool(k, x): k.cyl(x, 0, 0, .15, .03, DARK); k.cyl(x, 0, .03, .03, .3, DARK); k.cyl(x, 0, .33, .17, .06, '#6d4f66')
def desk_duel(k, state='off'):
    """Games' desk: a small table for two with its west stool. The table and its board are one picture (state 'off'); the game on it, or the box it came in, is laid over."""
    if state == 'off': k.cyl(0, 0, 0, .24, .04, DARK, .18); k.cyl(0, 0, .04, .045, .44, DARK); k.box(0, 0, .48, .74, .74, .05, W3, .02); k.box(0, 0, .53, .62, .62, .02, W2, .008); _squares(k, 0, 0, .555, .56); _stool(k, -.66)
    if state == 'n':
        s = .56 / 6
        for (i, j), c in zip(((0, 1), (1, 4), (2, 2), (4, 3), (5, 0), (3, 5), (4, 1)), (0, 0, 0, 1, 1, 1, 0)): k.cyl(-.28 + (i + .5) * s, -.28 + (j + .5) * s, .565, .036, .09, PLAY[c], .024)
        k.box(0, .36, .53, .2, .08, .09, DARK, .01); [k.cyl(x, .32, .56, .03, .012, '#e4e1d8', rot=(1.57, 0, 0)) for x in (-.05, .05)]  # the clock, two faces
    if state == 'new': k.box(0, 0, .555, .56, .56, .1, '#b98a55', .012, .1); k.box(0, 0, .655, .1, .57, .012, '#d9c9a8', 0, .1)
def desk_seat(k, state='off'):
    """The stool across a table for two, bare (state 'off'); laid over it, a small box until somebody is hired, and a cushion in the players' orange once somebody sits there."""
    if state == 'off': _stool(k, 0)
    if state == 'n': k.cyl(0, 0, .39, .15, .03, '#c9743a')
    if state == 'new': k.box(0, 0, .39, .24, .2, .16, '#b98a55', .01, .3)
def game_rack(k, seed=0):
    """A game somebody finished, kept as it ended: three boards stood on a low rack against the back wall, the winner's ribbon on each."""
    [k.box(x, 0, 0, .05, .3, .2, W2, .008) for x in (-.8, .8)]; k.box(0, 0, .2, 1.75, .34, .04, W3, .012); k.box(0, -.15, .24, 1.75, .03, .04, W2, .005); r = random.Random(seed + 3); a = 1.15
    for j in range(3):
        x = -.57 + j * .57; w = .46; k.box(x, -.1 + w / 2 * math.cos(a), .24 + w / 2 * math.sin(a) - .012, w + .05, w + .05, .02, W2, .006, 0, None, a)
        s = w / 4
        for i in range(16): u = -w / 2 + (i % 4 + .5) * s; v = (i // 4 + .5) * s; k.box(x + u, -.115 + v * math.cos(a), .25 + v * math.sin(a), s * .96, s * .96, .012, '#e4e1d8' if (i + i // 4) % 2 else '#4a4f58', 0, 0, None, a)
        k.box(x + .17, -.17, .26, .09, .012, .16, PLAY[(j + seed) % 2], 0)
def game_boxes(k, seed=1):
    """Years of games: their boxes piled flat, a board printed on the top lid."""
    r = random.Random(seed)
    for i in range(4): k.box(r.uniform(-.03, .03), r.uniform(-.02, .02), i * .14, .7 - (i % 2) * .08, .52, .13, ('#6d4f66', '#8a5f3e', '#5b626c', '#7a3f2a')[(i + seed) % 4], .012, r.uniform(-.1, .1)); k.box(0, -.265, i * .14 + .04, .22, .01, .05, PLAY[i % 2], 0)
    _squares(k, 0, 0, .565, .44, 4)
def game_own(k):
    """Games once the robots play their own: the big table goes. One pale six-sided table with a board on every side, each game in the two sides' colours, and in the middle a tall clock with two faces."""
    k.cyl(0, 0, 0, .62, .1, PALE, n=6); k.cyl(0, 0, .1, .2, .36, '#8f96a6', n=6); k.cyl(0, 0, .46, 1.12, .07, PALE, n=6); k.cyl(0, 0, .53, .5, .02, '#8f96a6', n=6)
    for j in range(6):
        a = math.pi / 6 + j * math.pi / 3; cx, cy = math.cos(a) * .72, math.sin(a) * .72; k.box(cx, cy, .53, .42, .42, .02, '#8f96a6', .005, a + math.pi / 2); s = .36 / 4
        for i in range(16):
            u = -.18 + (i % 4 + .5) * s; v = -.18 + (i // 4 + .5) * s; ca, sa = math.cos(a + math.pi / 2), math.sin(a + math.pi / 2); k.box(cx + u * ca - v * sa, cy + u * sa + v * ca, .55, s * .95, s * .95, .01, '#dfe2e6' if (i + i // 4) % 2 else '#5b6170', 0, a + math.pi / 2)
        for (u, v), c in zip(((-.135, .045), (.045, -.045), (.135, .135)), (0, 1, (j % 2))): ca, sa = math.cos(a + math.pi / 2), math.sin(a + math.pi / 2); k.cyl(cx + u * ca - v * sa, cy + u * sa + v * ca, .56, .034, .08, PLAY[c], .022)
    a = .95; n = (0, -math.sin(a), math.cos(a)); k.cyl(0, 0, .55, .05, 1.0, PALE); k.box(0, 0, 1.53, .82, .44, .08, PALE, .03, 0, None, a)  # the clock: tipped back so both faces are seen from above
    for x, c in ((-.2, 0), (.2, 1)):
        k.cyl(x, n[1] * .05, 1.57 + n[2] * .05 - .008, .16, .016, '#f3f1ea', rot=(a, 0, 0)); k.cyl(x, n[1] * .062, 1.57 + n[2] * .062 - .006, .05, .012, PLAY[c], rot=(a, 0, 0))
    k.box(0, -.22 * math.cos(a) + n[1] * .05, 1.57 - .22 * math.sin(a) + n[2] * .05 - .01, .7, .03, .02, mat(MADE, .4, 2), .004, 0, None, a)

# ---- the river's centrepieces (docs/design/RIVER.md, part 3): one large thing in the middle of each room, known from home without its name. They came from concept/place3d.py; what the game lights itself has no glow here.
def r_chain(k):
    """Protein folding: one long chain of beads laid back and forth on itself on a round table, a run of each colour, its last turn lifting off to find its place."""
    k.cyl(0, 0, 0, .8, .34, '#4c4250'); k.cyl(0, 0, .34, 1.42, .1, '#d9d2dc', n=64); k.cyl(0, 0, .44, 1.26, .02, '#5d5062', n=64); P = []
    rows = ((.78, 5), (.47, 7), (.16, 8), (-.15, 8), (-.46, 7), (-.77, 5))
    for r, (y, n) in enumerate(rows):
        X = [(i - (n - 1) / 2) * .262 for i in range(n)]; X = X[::-1] if r % 2 else X
        for i, x in enumerate(X): P.append((x, y + .03 * math.sin(i * 2.1), .6 + .05 * math.sin(i * 1.3 + r) + (0 if r < 5 else .2 * i)))
        if r < 5: P.append((X[-1] + (.2 if X[-1] > 0 else -.2), y - .155, .62))
    for a, b in zip(P, P[1:]): k.rod(a, b, .055, '#cfc8d4')
    for i, q in enumerate(P): k.ball(*q, .135, mat(('#5fa0d8', '#efe6cf', '#6fb98a', '#e8cf5a')[i // 6 % 4], .4))
def r_easel(k):
    """Drawing: the room's big easel, its picture half done: the hill, the sky and a house, and beside them bare canvas with only the lines on it."""
    for x in (-.85, .85): k.rod((x, -.3, .03), (x * .5, .3, 2.25), .06, W2)
    k.rod((0, .85, .03), (0, .3, 2.2), .055, W2); k.box(0, -.3, .42, 2.4, .2, .08, W2, .02); t = -.3
    def F(x, z, w, h, c, n): k.box(x, -.02 + (z + h / 2 - 1.24) * math.tan(-t) - .045 - n * .012, z, w, .012, h, c, 0, tip=t)
    k.box(0, -.02, .5, 2.3, .07, 1.5, '#efeadd', .02, tip=t); F(-.5, .62, 1.16, 1.3, '#8fbcd8', 0); F(-.5, .62, 1.16, .5, '#6f9f6c', 1); F(-.55, .9, .52, .36, '#f2e3bb', 2); F(-.55, 1.26, .66, .16, '#5d4d70', 3); F(-.65, .9, .13, .22, '#5a4636', 3); F(-.42, 1.02, .13, .13, '#5d86a6', 3); F(-.2, 1.6, .2, .18, '#f3efe2', 1)
    for x, z, w, h in ((.38, .82, .66, .025), (.38, 1.08, .025, .5), (.7, .84, .025, .55), (.38, 1.5, .7, .025), (.95, .7, .025, .85)): F(x, z, w, h, '#77716a', 0)
    k.box(1.55, -.35, 0, .5, .42, .46, '#6b5a48', .03); [k.cyl(1.4 + i * .15, -.35 + (i % 2) * .1, .46, .07, .13, c) for i, c in enumerate(('#8fbcd8', '#e8cf5a', '#6f9f6c'))]
def r_kern(k):
    """GPU kernels: one tall rack out on the floor, its front open on a grid of cells, and beside it a big round clock on a stand: here one thing is made faster, again and again, and timed. The cells are dark and the clock has no hand: the game lights the one, row by row, and turns the other (src/river/)."""
    k.box(-.55, .1, 0, 2.0, .8, 2.1, '#2a2831', .04); k.box(-.55, -.31, .16, 1.8, .02, 1.82, '#121116', 0)
    for r in range(6):
        for c in range(6): k.box(-1.3 + c * .3, -.325, .22 + r * .3, .25, .03, .24, '#4a2a3e', .015)
    k.box(-.55, .1, 2.1, 1.84, .6, .04, '#3b3944', .01); [k.box(-1.2 + i * .33, .1, 2.14, .16, .46, .02, '#1c1b21', 0) for i in range(5)]
    k.cyl(1.15, -.1, 0, .36, .07, '#4a4650'); k.cyl(1.15, -.1, .07, .05, 1.0, STEEL); k.cyl(1.15, -.12, 1.4, .56, .14, '#8d8894', rot=(math.pi / 2, 0, 0), n=48); k.cyl(1.15, -.2, 1.43, .49, .04, '#f3efe6', rot=(math.pi / 2, 0, 0), n=48)
    for i in range(12): a = i * math.pi / 6; k.box(1.15 + math.sin(a) * .41, -.232, 1.45 + math.cos(a) * .41 - .03, .035 if i % 3 else .06, .012, .06, '#4a4650', 0)
    k.cyl(1.15, -.12, 2.0, .07, .12, '#8d8894')
def r_bugs(k):
    """Code repair: a page of code as large as the wall, stepped in and out as code is, one line knocked out of its place; and beside it the cards of what is still broken."""
    for x in (-1.4, 1.4): k.box(x, .05, 0, .1, .72, .08, '#3a4250', .02); k.box(x, .05, 0, .08, .08, 2.0, '#3a4250', .02)
    k.box(0, 0, .36, 2.94, .09, 1.66, '#6d7a90', .03); k.box(-.36, -.05, .42, 2.08, .02, 1.54, '#1d2430', 0); k.box(1.07, -.05, .42, .66, .02, 1.54, '#e6e3d8', 0)
    P, B, G, D = '#efe6cf', '#7fb4de', '#86c79a', '#7d8798'
    for j, (ind, bits) in enumerate(((0, ((.42, B), (.62, P))), (1, ((.3, B), (.5, P), (.3, G))), (2, ((.56, P), (.4, G))), (2, ((.3, B), (.72, P))), (1, ((.44, B), (.4, G))), (1, ((.62, P),)), (0, ((.5, B), (.3, P))))):
        z, x, off = 1.74 - j * .205, -1.1 + ind * .22, j == 3; k.box(-1.31, -.066, z, .05, .008, .085, D, 0)
        for w, c in bits: k.box(x + w / 2 + (.34 if off else 0), -.07 - (.05 if off else 0), z - (.045 if off else 0), w, .012, .11, c, 0, 0, None); x += w + .08
    for j in range(4): k.box(1.07, -.075, 1.5 - j * .36, .5, .014, .28, '#f0d36a' if j % 2 else '#8fbfe0', 0); k.box(1.02, -.086, 1.66 - j * .36, .32, .006, .035, '#5b5a52', 0); k.box(.97, -.086, 1.58 - j * .36, .22, .006, .03, '#5b5a52', 0)
def r_track(k):
    """Games: a race track on a table, with three small cars on it."""
    k.box(0, 0, 0, 3.0, 2.1, .42, '#3a3440', .06); k.box(0, 0, .4, 3.4, 2.5, .12, '#d8d2dc', .06); k.box(0, 0, .5, 3.2, 2.3, .03, mat('#2e5a3c', .8, .1), 0)
    C = lambda t: (1.13 * (abs(math.cos(t)) ** .7) * (1 if math.cos(t) > 0 else -1), (.72 * (abs(math.sin(t)) ** .7) if math.sin(t) > 0 else -.72 * (abs(math.sin(t)) ** .7) + .42 * math.exp(-(math.cos(t) / .4) ** 2)))
    for rad, z, c in ((.27, .53, '#e8e4ec'), (.21, .56, '#55515c')):
        for a in range(90): k.cyl(*C(a / 90 * math.tau), z + a * .0002, rad, .02, c, n=20)
    for t, c in ((.6, '#58b8ff'), (2.0, '#f4f0e4'), (4.2, '#f0d44a')): (x, y), (x2, y2) = C(t), C(t + .05); g = math.atan2(y2 - y, x2 - x); k.box(x, y, .59, .46, .26, .14, mat(c, .4, .3), .03, g); k.box(x, y, .72, .22, .22, .1, '#22242a', .02, g)
    for a in range(8): k.box(1.1 + a * .055, 0, .6, .045, .12, .012, '#111318' if a % 2 else '#ffffff', 0)
def r_tiles(k):
    """Abstraction: two squares of coloured tiles on one table, a gap between, the second with a corner still to find."""
    k.box(0, 0, 0, 3.1, 1.6, .4, '#4a4d54', .06); k.box(0, 0, .38, 3.5, 2.0, .12, '#dfe2e6', .05); C = ('#3f8ae0', '#f0c34a', '#4aa86a', '#22252b')
    for s in (-.88, .88):
        k.box(s, 0, .49, 1.5, 1.6, .03, '#17191e', .02)
        for i in range(4):
            for j in range(4): (s > 0 and i > 1 and j < 2) or k.box(s - .54 + i * .36, .56 - j * .37, .52, .32, .33, .05, mat(C[(i * j + i + (j if s < 0 else i)) % 4], .4, .15), .01)
def r_row(k):
    """Sorting: a belt with blocks in order, small to tall."""
    k.box(0, 0, 0, 3.2, .9, .36, '#39434a', .05); k.box(0, 0, .34, 3.5, 1.0, .1, '#23282c', .04); [k.box(a, -.46, .44, .12, .06, .06, '#9fb0b6', 0) for a in (-1.5, -.9, -.3, .3, .9, 1.5)]
    for i in range(8): k.box(-1.44 + i * .41, 0, .44, .32, .5, .14 + i * .13, mat('#e9e4d4' if i % 2 else '#7fc6bf', .5), .03)
def r_beads(k):
    """Arithmetic: a counting frame as wide as the table, leaning back so its rows read from above."""
    k.box(0, 0, 0, 3.0, 1.7, .3, '#4a4238', .05); t = .62; Y = lambda v: (-.75 + v * math.cos(t), .34 + v * math.sin(t))
    for x in (-1.45, 1.45): k.rod((x, *Y(0)), (x, *Y(1.75)), .075, '#c8b98e')
    for v in (0, 1.75): k.rod((-1.45, *Y(v)), (1.45, *Y(v)), .075, '#c8b98e')
    for j, (c, n) in enumerate((('#cfc8b2', 3), ('#5fa0d8', 6), ('#e8cf5a', 2), ('#cfc8b2', 7), ('#5fa0d8', 4))):
        y, z = Y(.26 + j * .31); k.rod((-1.4, y, z), (1.4, y, z), .016, '#d8d8dc'); [k.ball(-1.24 + i * .25 if i < n else 1.24 - (8 - i) * .25, y, z, .135, mat(c, .4), (.85, 1, 1)) for i in range(9)]
def r_board(k):
    """Circuits: one large board flat on its table: gold lines from a dark chip to the edges."""
    k.box(0, 0, 0, 2.6, 1.6, .4, '#3a4440', .06); k.box(0, 0, .38, 3.0, 2.2, .1, '#aeb8b0', .05); k.box(0, 0, .48, 2.8, 2.0, .04, mat('#1f7a4c', .5), .02); go = mat('#f0b850', .4, .25)
    k.box(0, 0, .52, .84, .84, .12, '#16181c', .02); k.box(0, 0, .64, .4, .4, .02, mat('#c9ced6', .3), .01)
    for sx in (-1, 1):
        for a in (-.3, -.1, .1, .3):
            k.box(sx * .62, a, .52, .4, .045, .015, go, 0); k.box(sx * (.82 + abs(a) * .6), a, .523, .5, .045, .015, go, 0); k.cyl(sx * (1.07 + abs(a) * .6), a, .52, .06, .03, go)
            k.box(a, sx * .55, .52, .045, .28, .015, go, 0); k.cyl(a, sx * .7, .52, .06, .03, go)
        for b in (-.76, .76): k.box(sx * 1.05, b, .52, .4, .22, .14, '#1a1c20', .02); k.cyl(sx * .62, b, .52, .11, .16, mat('#8fb0d8', .4))
def r_blocks(k):
    """Block towers: painted blocks as large as a chair, one on the other and a little askew, the next ones lying ready."""
    k.box(0, 0, 0, 2.4, 1.7, .3, '#3a4250', .05); k.box(0, 0, .28, 2.7, 2.0, .08, '#5a6272', .05)
    for i, (dx, w_, c) in enumerate(((0, 1.0, '#a87c26'), (.08, .92, '#2f669e'), (-.06, .86, '#a59f8e'), (.1, .8, '#35744f'), (-.02, .74, '#a87c26'), (.06, .68, '#2f669e'))): k.box(dx, .35, .36 + i * .44, w_, .72, .42, mat(c, .6), .04, (-1) ** i * .1)
    for x, y, c, g in ((-1.0, -.45, '#35744f', .3), (.95, -.5, '#a59f8e', -.4), (1.0, .4, '#2f669e', .1)): k.box(x, y, .36, .52, .44, .4, mat(c, .6), .04, g)
def r_bus(k):
    """The staff's bus, side on, its front to the east."""
    [k.cyl(x, y, .02, .19, .12, '#24262a', rot=(1.5708, 0, 0)) for x in (-.92, .92) for y in (-.4, .4)]; k.box(0, 0, .16, 2.9, .86, .42, '#41658c', .1); k.box(-.02, 0, .52, 2.84, .84, .44, '#d9d3c4', .09); k.box(-.12, -.425, .56, 2.2, .02, .25, mat('#ffe2a4', .3, .8), .01); [k.box(x, -.435, .54, .06, .02, .29, '#d9d3c4', 0) for x in (-.72, -.17, .38)]; k.box(1.12, -.43, .2, .34, .02, .62, '#2f4d6e', .01)
    k.box(1.4, 0, .56, .06, .72, .28, mat('#2a3a46', .2), .02); k.box(0, 0, .95, 2.5, .62, .05, '#efe6d4', .03); [k.box(1.45, y, .28, .04, .14, .08, mat('#ffe9b8', .5, 2), .01) for y in (-.28, .28)]
def r_van(k):
    """The van that brings licensed data, side on, its front to the east: a closed box with a dark roof behind a low cab, and a window for the driver only."""
    [k.cyl(x, y, .02, .17, .12, '#24262a', rot=(1.5708, 0, 0)) for x in (-.68, .74) for y in (-.36, .36)]; BODY = '#8aa595'
    k.box(-.3, 0, .16, 1.62, .8, .92, BODY, .05); k.box(-.3, 0, 1.07, 1.5, .7, .04, '#4d6158', .02); k.box(-.3, -.405, .3, 1.5, .02, .05, '#4d6158', 0); [k.box(x, -.405, .34, .02, .02, .68, '#4d6158', 0) for x in (-.84, .24)]
    k.box(.78, 0, .16, .62, .78, .34, BODY, .07); k.box(.7, 0, .46, .46, .74, .36, BODY, .08); k.box(.72, -.375, .52, .28, .02, .22, mat('#2a3a46', .2), .01); k.box(.94, 0, .52, .04, .6, .22, mat('#2a3a46', .2), .02); [k.box(1.09, y, .28, .04, .14, .08, mat('#ffe9b8', .5, 2), .01) for y in (-.26, .26)]
def r_boat(k, size=0):
    """The boat that brings racks, generators and chillers: a low hull with an open deck and a small wheelhouse aft. It lies along the river, which runs down to the east here, its bow to the west. The cargo is the game's own pictures, set on the deck."""
    L = (3.2, 4.1, 5.0)[size]; W = 1.15 + size * .1; a = math.radians(-20) + math.pi; HULL, TRIM, DECK = '#2c4254', '#d9d2c2', '#9a7550'
    T = lambda x, y: (x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a))
    def b(x, y, z, w, d, h, m, bev=.02): k.box(*T(x, y), z, w, d, h, m, bev, a)
    b(-L * .08, 0, 0, L * .84, W, .34, HULL, .12); B = T(L * .5 - W * .5, 0); k.cyl(*B, 0, W * .49, .34, HULL, n=48); k.cyl(*B, .33, W * .46, .05, TRIM, n=48); k.cyl(*B, .36, W * .39, .035, DECK, n=48)
    b(-L * .08, 0, .33, L * .8, W * .92, .05, TRIM, .02); b(-L * .06, 0, .36, L * .74, W * .78, .03, DECK, .01); b(L * .5 - W * .62, 0, .361, W * .3, W * .76, .032, DECK, 0)
    for i in range(int(L * 3)): b(-L * .42 + i * .3, 0, .391, .02, W * .76, .004, '#7f5e3e', 0) if -L * .42 + i * .3 < L * .3 else None
    x = -L * .5 + .52; b(x, 0, .38, .66, W * .6, .5, TRIM, .04); b(x, 0, .62, .68, W * .62, .17, '#24303a', .01); b(x, 0, .87, .8, W * .74, .06, '#4a5a66', .03); k.rod((*T(x - .1, .1), .9), (*T(x - .1, .1), 1.3), .02, '#c9c2b2'); k.ball(*T(x - .1, .1), 1.32, .05, mat('#ffe2a4', .3, 1))
    for q in (-.36, -.02, .3): [k.ball(*T(L * q * .7, sy * W * .53), .2, .09, '#1d2226') for sy in (-1, 1)]
def r_core(k, lit=True):
    """The Machine on the river: its core alone, large, in the middle of the way, with a dark mouth to the south where the papers' belt goes in and one to the north where it comes out. Its rooms' cabinets are `r_cab`, round the walls; the page draws the belt, the cables and the light. `lit`: it is switched on."""
    IRON, STONE, BRASS = '#222127', '#3d3b46', '#b98a4a'; fire = lambda g=2.2: mat('#ff6a14', .5, g) if lit else mat('#4a2e20', .6)
    k.cyl(0, 0, 0, 1.72, .12, '#35323c', n=64); k.cyl(0, 0, .12, 1.6, .06, '#423e4b', n=64); z = .18
    for i, (r, h) in enumerate(((1.46, .5), (1.2, .34), (.94, .3), (.7, .24))):
        k.cyl(0, 0, z, r, h, IRON if i % 2 == 0 else STONE, n=64); z += h; k.cyl(0, 0, z, r - .1, .08, fire(1.0 + i * .3), n=64); z += .08
        for j in range(12): a = j / 12 * math.tau + .2618; k.box((r + .01) * math.cos(a), (r + .01) * math.sin(a), z - h - .08, .1, .1, h, BRASS, .01, a)
    k.cyl(0, 0, z, .56, .1, BRASS, n=48); k.ball(0, 0, z + .46, .46, fire(1.7), (1, .72, .85))
    for j in range(4): a = j / 4 * math.tau + .785; x, y = .54 * math.cos(a), .54 * math.sin(a); k.rod((x, y, z + .08), (x * .93, y * .93, z + .68), .032, IRON); k.rod((x * .93, y * .93, z + .68), (0, 0, z + 1.12), .032, IRON)
    k.ball(0, 0, z + 1.14, .08, BRASS)
    for sy in (-1, 1): k.box(0, sy * 1.42, .1, 1.24, .5, .74, STONE, .05); k.box(0, sy * 1.66, .14, .98, .06, .58, '#08080a', .02); k.box(0, sy * 1.5, .84, 1.34, .6, .07, BRASS, .02)
def r_hatch(k):
    """An end of the Machine's belt: a low dark hood on the ground, its mouth to the south. At the south bridge a cart rolls in and its papers ride out behind; at the north one the papers ride in and a cart rolls out behind."""
    k.box(0, 0, 0, .98, .6, .78, '#23252d', .05); k.box(0, -.29, .05, .72, .04, .56, '#08080a', .02); k.box(0, -.02, .78, 1.06, .7, .06, '#b98a4a', .02)
    for sx in (-1, 1): k.box(sx * .43, -.31, 0, .08, .03, .74, '#b98a4a', .01)
def r_cab(k, lit=False):
    """One of the Machine's cabinets, one for every training room: a dark rack with rows of small lights on its front, shallow, so that one before another leaves its lights to be seen; `lit`: that room improves itself."""
    k.box(0, 0, 0, .76, .3, 1.3, '#23252d', .03); k.box(0, -.155, .06, .66, .02, 1.16, '#0b0c10', .01); k.box(0, -.16, 1.24, .76, .02, .05, '#b98a4a', .005)
    r = random.Random(5); on = (mat('#ff7408', .5, 1.9), mat('#ffc56a', .5, 1.8)); off = '#34353f'
    for j in range(9):
        for i in range(5):
            if r.random() > .16: k.box(-.24 + i * .12, -.168, .13 + j * .12, .06, .012, .055, on[r.random() > .85] if lit else off, 0)
