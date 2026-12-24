"""Concept pictures: whole scenes rendered with the game's models (tools/art/models.py), its camera and its light at dusk.
Illustrations only: nothing here is cut into sprites or read by the game.

  uv venv blend && uv pip install --python blend/bin/python bpy==5.3.1 pillow numpy
  blend/bin/python tools/art/concept/hall.py out.jpg [px a tile]

The camera is render.py's: from the south, 45 degrees down, everything stretched north to south so a floor shows square.
Places are given as the game gives them: x east, y south, in tiles. A model is built once and stood in many places."""
import math, os, random, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..')); sys.path.insert(0, HERE)
import bpy
from mathutils import Euler, Vector
import models as m

S2 = math.sqrt(2); G = {}
import bmesh


# Blender's "add a cube" operators take a tenth of a second each once a scene is large; a whole campus is tens of thousands of solids.
# The same solids, made as meshes directly. Same arguments and results as models.Kit's own.
def _obj(bm, smooth=None):
    me = bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True if smooth is None else smooth(p)
    return bpy.data.objects.new('m', me)
def _box(s, x, y, z, w, d, h, mm, bev=.02, rot=0, part=None, tip=0):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co.x *= w; v.co.y *= d; v.co.z *= h
    o = _obj(bm, lambda p: bev > 0); o.location = (x, y, z + h / 2); o.rotation_euler = (tip, 0, rot)
    if bev: b = o.modifiers.new('b', 'BEVEL'); b.width = min(bev, w / 2.2, d / 2.2, h / 2.2); b.segments = 3; o.modifiers.new('n', 'WEIGHTED_NORMAL')
    return s.put(o, mm, part)
def _cyl(s, x, y, z, r, h, mm, r2=None, part=None, n=32, rot=(0, 0, 0)):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=n, radius1=r, radius2=max(1e-4, r if r2 is None else r2), depth=h)
    o = _obj(bm, lambda p: len(p.vertices) == 4); o.location = (x, y, z + h / 2); o.rotation_euler = rot; b = o.modifiers.new('b', 'BEVEL'); b.width = min(.02, r / 4, h / 4); b.segments = 2; b.limit_method = 'ANGLE'
    return s.put(o, mm, part)
def _ball(s, x, y, z, r, mm, sc=(1, 1, 1), part=None):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=12, radius=r); o = _obj(bm); o.location = (x, y, z); o.scale = sc; return s.put(o, mm, part)
def _rod(s, a, c, r, mm, part=None, r2=None):
    a, c = Vector(a), Vector(c); d = c - a; bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=False, segments=16, radius1=r, radius2=r2 or r, depth=max(d.length, 1e-4)); o = _obj(bm)
    o.location = (a + c) / 2; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = d.to_track_quat('Z', 'Y'); s.put(o, mm, part); s.ball(*a, r, mm, part=part); s.ball(*c, r2 or r, mm, part=part); return o
m.Kit.box, m.Kit.cyl, m.Kit.ball, m.Kit.rod = _box, _cyl, _ball, _rod


def start(samples=64, cheap=False, sky=.1, moon=.55, threads=4):
    """An empty scene at dusk: a dim blue sky and a weak cool lamp in the north-west, so roofs keep a top and a front. The rooms bring their own light."""
    bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.seed = 1; S.cycles.samples = samples; S.cycles.use_denoising = True
    S.cycles.max_bounces = 4; S.cycles.diffuse_bounces = 2; S.cycles.glossy_bounces = 2; S.cycles.sample_clamp_indirect = 6; S.cycles.use_light_tree = True
    S.view_settings.view_transform = 'Standard'; S.render.image_settings.file_format = 'PNG'; S.render.threads_mode = 'FIXED'; S.render.threads = threads
    w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; b = w.node_tree.nodes['Background']; b.inputs[0].default_value = (.3, .42, 1, 1); b.inputs[1].default_value = sky
    root = bpy.data.objects.new('root', None); S.collection.objects.link(root); root.scale = (1, S2, 1)
    l = bpy.data.lights.new('s', 'SUN'); l.energy = moon; l.color = (.62, .74, 1); l.angle = .42; o = bpy.data.objects.new('s', l); o.rotation_euler = [math.radians(v) for v in (-26, -20, 0)]; S.collection.objects.link(o)
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.clip_end = 400; co = bpy.data.objects.new('c', cam); S.collection.objects.link(co); S.camera = co; co.rotation_euler = (math.radians(45), 0, 0)
    G.update(S=S, root=root, cam=co, stamps={}, batches={}, cheap=cheap); m.MATS.clear()
    if cheap:  # a tile is a dozen pixels in the wide pictures: the mottle stays, the worn edges and gathered shade are not worth their time there
        def mat(h, rough=.75, glow=0, metal=0, kind=None):
            k = (h, rough, glow, metal, 'cheap')
            if k in m.MATS: return m.MATS[k]
            q = bpy.data.materials.new(str(k)); q.use_nodes = True; T = q.node_tree; N = T.nodes; b = N['Principled BSDF']; col = (*m.rgb(h), 1)
            b.inputs['Base Color'].default_value = col; b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
            if glow: b.inputs['Emission Color'].default_value = col; b.inputs['Emission Strength'].default_value = glow
            elif rough >= .35:
                tc = N.new('ShaderNodeTexCoord'); n1 = N.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = 3; n1.inputs['Detail'].default_value = 4; T.links.new(tc.outputs['Object'], n1.inputs['Vector'])
                info = N.new('ShaderNodeObjectInfo'); a = N.new('ShaderNodeMath'); a.operation = 'MULTIPLY_ADD'; a.inputs[1].default_value = .4; a.inputs[2].default_value = .8; T.links.new(n1.outputs['Fac'], a.inputs[0])
                c = N.new('ShaderNodeMath'); c.operation = 'MULTIPLY_ADD'; c.inputs[1].default_value = .2; c.inputs[2].default_value = .9; T.links.new(info.outputs['Random'], c.inputs[0])
                d = N.new('ShaderNodeMath'); d.operation = 'MULTIPLY'; T.links.new(a.outputs[0], d.inputs[0]); T.links.new(c.outputs[0], d.inputs[1])
                o = N.new('ShaderNodeVectorMath'); o.operation = 'SCALE'; o.inputs[0].default_value = col[:3]; T.links.new(d.outputs[0], o.inputs['Scale']); T.links.new(o.outputs[0], b.inputs['Base Color'])
            m.MATS[k] = q; return q
        m.mat = mat
    return S


def stamp(key, build):
    """A model built once, kept out of the scene, to be stood in many places."""
    if key in G['stamps']: return G['stamps'][key]
    c = bpy.data.collections.new(str(key)); k = m.Kit(None); build(k)
    for o in k.made:
        for u in list(o.users_collection): u.objects.unlink(o)
        c.objects.link(o)
    G['stamps'][key] = c; return c


def put(fn, x, y, *a, z=0, rot=0, s=1, key=None, **kw):
    """Stands model fn(k, *a, **kw) at tile (x, y)."""
    c = fn if isinstance(fn, bpy.types.Collection) else stamp(key or (fn.__name__, a, tuple(sorted(kw.items()))), lambda k: fn(k, *a, **kw))
    e = bpy.data.objects.new('i', None); e.instance_type = 'COLLECTION'; e.instance_collection = c; e.parent = G['root']; e.location = (x, -y, z); e.rotation_euler = (0, 0, rot); e.scale = (s, s, s); G['S'].collection.objects.link(e); return e


SKIN, HAIR = ['#f1c7a5', '#d9a178', '#b97b52', '#8d5a3b'], ['#2a1d14', '#5a3a22', '#c9a060', '#1d1d1f']
JACKETS = {'founder': '#e8743b', 'research': '#c9692f', 'grader': '#6d86a3', 'engineer': '#4c5f75', 'curator': '#4f9a94', 'ines': '#e0a92e', 'builder': '#d9d24a', 'town': '#8a6f9a'}
def person(x, y, kind='stand', f=0, way='S', who='research', n=0, z=0):
    """One of the game's people, in the colours the page would give them."""
    jacket = JACKETS.get(who, who)
    def build(k):
        m.person(k, kind, f, way)
        for o in k.made: o.data.materials[0] = m.mat({'jacket': jacket, 'skin': SKIN[n % 4], 'hair': HAIR[(n * 3) % 4], 'load': '#b98a55'}.get(o['part'], '#33363d' if o.data.materials[0].name.find('d2d2d2') >= 0 else '#1d1d1f'))
    return put(stamp(('person', kind, f, way, jacket, n % 4), build), x, y, z=z)


class Batch:
    """Many plain boxes of one material as one mesh: floors, walls, paving, roofs, windows."""
    def __init__(s): s.V = []; s.F = []
    def box(s, x, y, z, w, d, h, rot=0):
        """A box w by d by h, its foot centred at tile (x, y), z up."""
        n = len(s.V); c, q = math.cos(rot), math.sin(rot)
        for dz in (0, h):
            for dx, dy in ((-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2)): s.V.append((x + dx * c - dy * q, -y + dx * q + dy * c, z + dz))
        s.F += [(n, n + 3, n + 2, n + 1), (n + 4, n + 5, n + 6, n + 7), (n, n + 1, n + 5, n + 4), (n + 1, n + 2, n + 6, n + 5), (n + 2, n + 3, n + 7, n + 6), (n + 3, n, n + 4, n + 7)]
    def poly(s, pts, z, h):
        """An upright prism over a floor outline given in tiles."""
        n = len(s.V); k = len(pts); s.V += [(x, -y, z) for x, y in pts] + [(x, -y, z + h) for x, y in pts]
        s.F += [tuple(range(n + k, n + 2 * k)), tuple(reversed(range(n, n + k)))] + [(n + i, n + (i + 1) % k, n + k + (i + 1) % k, n + k + i) for i in range(k)]
    def mesh(s, V, F): n = len(s.V); s.V += [(x, -y, z) for x, y, z in V]; s.F += [tuple(n + i for i in f) for f in F]


def B(col, rough=.8, glow=0, metal=0):
    k = (col, rough, glow, metal)
    if k not in G['batches']: G['batches'][k] = Batch()
    return G['batches'][k]
def box(col, x, y, z, w, d, h, rot=0, **kw): B(col, **kw).box(x, y, z, w, d, h, rot)
def rect(col, x0, y0, x1, y1, z=0, h=.02, **kw): B(col, **kw).box((x0 + x1) / 2, (y0 + y1) / 2, z, x1 - x0, y1 - y0, h)


def flush():
    for (col, rough, glow, metal), b in G['batches'].items():
        if not b.V: continue
        me = bpy.data.meshes.new('b'); me.from_pydata(b.V, [], b.F); me.validate(); o = bpy.data.objects.new('b', me); o.parent = G['root']; G['S'].collection.objects.link(o); me.materials.append(m.mat(col, rough, glow, metal))
    G['batches'].clear()


def light(x, y, z, watts, col=(1, .78, .5), r=.25, spot=None):
    """A lamp at tile (x, y), z up. `spot`: the cone's angle in degrees, pointing down."""
    l = bpy.data.lights.new('l', 'SPOT' if spot else 'POINT'); l.energy = watts; l.color = col; l.shadow_soft_size = r
    if spot: l.spot_size = math.radians(spot); l.spot_blend = .6
    o = bpy.data.objects.new('l', l); o.parent = G['root']; o.location = (x, -y, z); G['S'].collection.objects.link(o); return o
def glowpanel(x, y, z, w, d, watts, col=(1, .78, .5)):
    """A soft panel of light facing down: a room's ceiling light, with no ceiling."""
    l = bpy.data.lights.new('a', 'AREA'); l.shape = 'RECTANGLE'; l.size = w; l.size_y = d * S2; l.energy = watts; l.color = col; o = bpy.data.objects.new('a', l); o.parent = G['root']; o.location = (x, -y, z); G['S'].collection.objects.link(o); return o


def render(out, x0, y0, x1, y1, ppt, bloom=.55, vig=.5, grade=True):
    """Renders tiles (x0, y0) to (x1, y1) of the ground at ppt pixels a tile, then adds the glow round what is lit and lets the edges go dark."""
    flush(); S = G['S']; W, H = x1 - x0, y1 - y0; S.render.resolution_x, S.render.resolution_y = round(W * ppt), round(H * ppt); cam = G['cam']; cam.data.ortho_scale = max(W, H)
    cam.location = Vector(((x0 + x1) / 2, -(y0 + y1) / 2 * S2, 0)) + Euler(cam.rotation_euler).to_matrix() @ Vector((0, 0, 150))
    png = os.path.splitext(out)[0] + '.raw.png'; S.render.filepath = png; bpy.ops.render.render(write_still=True); finish(png, out, bloom, vig)


def finish(png, out, bloom=.55, vig=.5):
    import numpy as np
    from PIL import Image, ImageFilter
    im = Image.open(png).convert('RGB'); a = np.asarray(im).astype('float32') / 255; lum = a.max(axis=2, keepdims=True); hot = np.clip((lum - .62) / .38, 0, 1) * a
    h = Image.fromarray((hot * 255).astype('uint8')); r = max(im.size) / 1600
    for rad, k in ((6 * r, .5), (22 * r, .35), (60 * r, .25)): a = a + bloom * k * np.asarray(h.filter(ImageFilter.GaussianBlur(rad))).astype('float32') / 255
    H, W = a.shape[:2]; yy, xx = np.mgrid[0:H, 0:W]; d = np.maximum(np.abs(xx / W - .5), np.abs(yy / H - .5)) * 2; a = a * (1 - vig * np.clip((d - .8) / .2, 0, 1) ** 1.6)[..., None]
    a = np.clip(a, 0, 1); a = a * (1.06 - .06 * a)  # a touch of shoulder
    Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8')).save(out, quality=88, optimize=True, progressive=True); print('wrote', out, im.size, flush=True)
