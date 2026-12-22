"""Look study: the same scene from the other camera angle, true isometric, rendered whole. blend/bin/python tools/art/iso.py scene out.png
scene: maze, servers or lawn. Only to compare the pictures: the game would need each piece rendered from this side."""
import json, math, os, random, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import bpy, models as m
from mathutils import Euler, Vector
which, out = sys.argv[1:3]; Z = json.load(open(os.path.join(HERE, '../../src/study/scene.json'))); R = {r['id']: r for r in Z['rooms']}
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = 48; S.cycles.use_denoising = True; S.view_settings.view_transform = 'Standard'; S.render.threads_mode = 'FIXED'; S.render.threads = 3
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; b = w.node_tree.nodes['Background']; b.inputs[0].default_value = (.72, .80, 1, 1); b.inputs[1].default_value = .55
def sun(e, rot, col, ang): l = bpy.data.lights.new('s', 'SUN'); l.energy = e; l.color = col; l.angle = ang; o = bpy.data.objects.new('s', l); o.rotation_euler = [math.radians(v) for v in rot]; S.collection.objects.link(o)
sun(3.0, (-24, -30, 0), (1, .93, .82), .22); sun(.8, (50, 0, -45), (1, .9, .8), .8)
def obj(fn, x, y, *a, colours=None, **kw):
    root = bpy.data.objects.new('r', None); S.collection.objects.link(root); root.location = (x, -y, 0); k = m.Kit(root); fn(k, *a, **kw)
    if colours:
        for o in k.made: o.data.materials[0] = m.mat({'jacket': colours[0], 'skin': colours[1], 'hair': colours[2], 'load': '#c79a63'}.get(o['part'], colours[3]))
FN = {'desk_n': m.desk_n, 'desk_s': m.desk_s, 'chair_n': lambda k: m.chair(k, -1), 'chair_s': m.chair, 'stool': m.stool, 'shelf_books': m.shelf, 'shelf_mazes': lambda k: m.shelf(k, 2.2, 'mazes'), 'maze_table': m.maze_table, 'board': m.board, 'plant': m.plant, 'plant2': lambda k: m.plant(k, .75, 4), 'lamp': m.lamp, 'crate': m.crate, 'rack': m.rack, 'crac': m.crac, 'trolley': m.trolley, 'tray': m.tray,
      'tree1': m.tree, 'tree2': lambda k: m.tree(k, 6, .85), 'bush': m.bush, 'picnic': m.picnic, 'bench': m.bench, 'cart': m.cart, 'post': m.post, 'pond': m.pond}
SK, HR = ['#f1c7a5', '#d9a178', '#b97b52', '#8d5a3b'], ['#2a1d14', '#5a3a22', '#c9a060', '#1d1d1f']; who = lambda c, n: (c, SK[n % 4], HR[(n * 3) % 4], '#33363d'); INES = ('#e0a92e', SK[2], '#1d1d1f', '#27405a')
F = lambda kind, f, x, y, way, col: obj(m.person, x, y, kind, f, way, colours=col)
if which in ('maze', 'servers'):
    r = R[which]; W, H = r['w'], r['h']; k = m.Kit(None); k.box(W / 2, -H / 2, -.3, W + .6, H + .6, .3, '#474a51' if which == 'maze' else '#34465a', .02)
    k.box(W / 2, .1, 0, W + .4, .2, 1.2, '#6d737d', .01); k.box(-.1, -H / 2, 0, .2, H, 1.2, '#6d737d', .01); k.box(W / 2, -H - .1, 0, W + .4, .2, .3, '#6d737d', .01); k.box(W + .1, -H / 2, 0, .2, H, .3, '#6d737d', .01)
    k.box(W / 2, -H / 2, -.32, 60, 60, .02, '#2c4a33', 0)
    for n, x, y in r['props']: obj(FN[n], x, y)
    if which == 'maze':
        q = random.Random(3); n = 7; cs = 3.4 / n; ox, oy = 5.7 - 1.7, 4.35 - 1.7; obj(lambda k: k.box(0, 0, .57, 3.44, 3.44, .02, '#c9a274', 0), 5.7, 4.35); c = {(0, 0)}; open_ = set(); st = [(0, 0)]
        while st:
            x, y = st[-1]; nb = [(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)) if 0 <= x + a < n and 0 <= y + b < n and (x + a, y + b) not in c]
            if not nb: st.pop(); continue
            z = q.choice(nb); c.add(z); open_ |= {((x, y), z), (z, (x, y))}; st.append(z)
        def seg(x, y, w, d): obj(lambda k: k.box(0, 0, .58, w, d, .14, '#8a5f3e', .008), x, y)
        for i in range(n):
            for j in range(n):
                if j == 0 or ((i, j), (i, j - 1)) not in open_: seg(ox + (i + .5) * cs, oy + j * cs, cs + .07, .07)
                if i == 0 or ((i, j), (i - 1, j)) not in open_: seg(ox + i * cs, oy + (j + .5) * cs, .07, cs + .07)
        seg(ox + 1.7, oy + 3.4, 3.47, .07); seg(ox + 3.4, oy + 1.7, .07, 3.47)
        F('lean', 0, 4.7, 2.0, 'S', who('#c9692f', 1)); F('lean', 1, 6.9, 6.75, 'N', INES); F('lean', 0, 4.1, 6.8, 'N', who('#6d86a3', 2)); F('type', 0, 1.35, 4.85, 'N', who('#c9692f', 3)); F('carry', 1, 8.6, 3.2, 'S', who('#c9692f', 0))
    else: F('lean', 0, 3.2, 3.5, 'N', who('#4c5f75', 2)); F('carry', 1, 5.7, 4.6, 'S', who('#4c5f75', 1))
    mid, size = (W / 2, -H / 2, .3), (W + H) * .74
else:
    k = m.Kit(None); k.box(26, -27, -.3, 60, 60, .3, '#2c4a33', 0)
    for n, x, y in Z['props']:
        if 15 < x < 37 and 17 < y < 37: obj(FN[n], x, y)
    F('sit', 0, 20.9, 23.05, 'S', who('#6d86a3', 3)); F('talk', 2, 25.6, 25.2, 'E', who('#4f9a94', 0)); F('talk', 0, 26.7, 25.5, 'S', who('#c9692f', 1)); F('mug', 1, 22.3, 30.95, 'S', who('#d9ae4a', 2)); F('walk', 1, 30.6, 26.6, 'SE', who('#d9ae4a', 1)); F('mug', 0, 23.4, 31, 'S', INES)
    mid, size = (25.6, -27.2, .4), 17
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = size; co = bpy.data.objects.new('c', cam); S.collection.objects.link(co); S.camera = co; co.rotation_euler = (math.radians(54.74), 0, math.radians(45)); co.location = Vector(mid) + Euler(co.rotation_euler).to_matrix() @ Vector((0, 0, 50))
S.render.resolution_x, S.render.resolution_y = 1170, 1000; S.render.filepath = out; bpy.ops.render.render(write_still=True); print('done', out)
