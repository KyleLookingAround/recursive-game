"""Renders the models (models.py) into one atlas, offline. Needs Blender's Python package, which the game does not:

  uv venv blend && uv pip install --python blend/bin/python bpy==5.3.1 pillow
  blend/bin/python tools/art/render.py out [name ...]        pictures into out/, only the named ones if any are named
  blend/bin/python tools/art/render.py out --pack src/ui/study/atlas      pack what is in out/

One camera and one light for everything. The camera looks from the south, 45 degrees down; models are stretched north to
south to make up for it, so the floor shows square (a circle on the floor is a circle) and a tile of height shows as 0.71.
The light comes from the north-west: tops are bright, fronts darker, shadows fall to the south-east.
"""
import json, math, os, sys, time
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
PX = 64  # pixels a tile
SHEETS = {'props': 1024, 'folk': 1024}

def plan():
    import models as m, pose
    P = {}
    def add(name, fn, *a, box=(3, 3), **kw): P[name] = (fn, a, kw, box)
    add('desk_n', m.desk_n); add('desk_s', m.desk_s); add('chair_n', m.chair, -1); add('chair_s', m.chair, 1); add('stool', m.stool); add('shelf_books', m.shelf, box=(4, 4)); add('shelf_mazes', m.shelf, 2.2, 'mazes', box=(4, 4))
    add('maze_table', m.maze_table, box=(6, 6)); add('board', m.board, box=(4, 4)); add('plant', m.plant); add('plant2', m.plant, .75, 4); add('lamp', m.lamp, box=(4, 5)); add('crate', m.crate, box=(3, 4)); add('easel', m.easel, box=(3, 4)); add('blocks', m.blocks, box=(3, 4)); add('sofa', m.sofa, box=(4, 3)); add('counter', m.counter, box=(4, 4)); add('round_table', m.round_table)
    add('desk_off', m.desk_off); add('desk_new', m.desk_new); add('maze_shelf', m.maze_shelf); add('maze_floor', m.maze_floor, box=(3, 4)); add('maze_own', m.maze_own, box=(7, 7))
    add('slate', m.slate, box=(3, 4)); add('slate_floor', m.slate_floor, box=(3, 4)); add('slate_lean', m.slate_lean); add('maze_stack', m.maze_stack, box=(3, 4)); add('slate_stack', m.slate_stack, box=(3, 4)); add('frame_own', m.frame_own, box=(4, 5)); add('bench_long', m.bench_long, box=(5, 3)); add('chairs', m.chairs); add('gate', m.gate, box=(3, 4))
    for i in (1, 2, 3): add(f'bench_packed{i}', m.bench_packed, i, box=(5, 3))
    add('boxes', m.boxes); add('boxes2', m.boxes, 2)
    add('tower_made', m.tower_made); add('tower_made2', m.tower_made, 5, 3, box=(3, 4)); add('tower_row', m.tower_row, box=(4, 4)); add('tower_own', m.tower_own, box=(5, 7))
    add('chip_tray', m.chip_tray); add('chip_stack', m.chip_stack, box=(3, 4)); add('chip_own', m.chip_own, box=(4, 6))
    add('fold_made', m.fold_made); add('fold_made2', m.fold_made, 6); add('fold_case', m.fold_case, box=(4, 4)); add('fold_own', m.fold_own, box=(5, 7))
    add('canvas_lean', m.canvas_lean); add('canvas_lean2', m.canvas_lean, 5); add('canvas_stack', m.canvas_stack, box=(3, 4)); add('draw_own', m.draw_own, box=(6, 5))
    add('card_crate', m.card_crate); add('card_stack', m.card_stack, box=(3, 4)); add('kernel_own', m.kernel_own, box=(5, 6))
    for kind, fn in (('easel', m.desk_easel), ('stand', m.desk_stand), ('table', m.desk_table), ('rail', m.desk_rail), ('duel', m.desk_duel), ('seat', m.desk_seat)):
        for st in ('n', 'new', 'off'): add(f'desk_{st}_{kind}', fn, st, box=(3, 4) if kind == 'easel' else (3, 3))
    add('sort_row', m.sort_row); add('sort_stack', m.sort_stack); add('sort_table', m.sort_table, box=(5, 3)); add('sort_own', m.sort_own, box=(5, 4))
    add('game_rack', m.game_rack); add('game_boxes', m.game_boxes); add('game_own', m.game_own, box=(4, 5))
    add('maze_lean', m.maze_lean, box=(4, 4)); add('env_shut', m.envelope, box=(3, 3)); add('env_open', m.envelope, True, box=(3, 3))
    add('shelf_3', m.shelf, 2.2, 'three', box=(4, 4)); add('board_blank', m.board_blank, box=(4, 4)); add('cheat', m.cheat, box=(4, 4)); add('maze_hand', m.maze_hand, box=(4, 3)); add('brass', m.brass, box=(4, 4))
    add('rack', m.rack, box=(3, 5)); add('crac', m.crac, box=(4, 5)); add('trolley', m.trolley); add('tray', m.tray, box=(4, 5))
    add('tree1', m.tree, 1, 1.0, box=(5, 7)); add('tree2', m.tree, 6, .85, box=(5, 7)); add('bush', m.bush); add('picnic', m.picnic, box=(4, 4)); add('bench', m.bench, box=(4, 3)); add('cart', m.cart, box=(4, 5)); add('post', m.post, box=(4, 6)); add('pond', m.pond, box=(7, 5))
    for w in ('S', 'SE', 'E', 'NE', 'N'): add('robot_' + w, m.robot, w)
    for w in ('S', 'E', 'N'): add('datacart_' + w, m.datacart, w); add('handcart_' + w, m.datacart, w, False); add('runcart_' + w, m.datacart, w, 'runs')
    add('generator', m.generator, box=(4, 4)); add('chiller', m.chiller, box=(4, 4)); add('machine', m.machine, box=(8, 8)); add('pylon', m.pylon, box=(2, 3))
    add('pigeon', m.pigeon, box=(5, 4)); add('papers', m.papers); add('fridge', m.fridge, box=(3, 4)); add('bin', m.bin_, box=(2, 2)); add('rug', m.rug, box=(5, 4)); add('cabinet', m.cabinet, box=(3, 4)); add('tree3', m.tree, 11, 1.15, box=(5, 7)); add('tree4', m.tree, 23, .7, box=(5, 7)); add('bush2', m.bush, 8)
    for i in (1, 2, 3): add(f'house{i}', m.house, i, box=(5, 6))
    add('shop', m.shop, box=(5, 5)); add('school', m.school, box=(7, 6)); add('clinic', m.clinic, box=(6, 5)); add('tower', m.tower, box=(4, 7)); add('fountain', m.fountain, box=(3, 3))
    for w in ('S', 'E', 'N'): add('car_' + w, m.car, w); add('van_' + w, m.car, w, '#4f7d6a', 2.3, box=(4, 4))
    add('train', m.train, box=(5, 4)); add('engine', m.train, True, box=(5, 4))
    add('abacus', m.abacus, box=(4, 4)); add('bench_chip', m.bench_chip); add('fold_table', m.fold_table); add('arc_table', m.arc_table); add('game_table', m.game_table); add('gpu_rig', m.gpu_rig, box=(4, 4)); add('bugboard', m.bugboard, box=(4, 4))
    add('site', m.site, box=(9, 7)); add('crane', m.crane, box=(9, 9))
    add('watertower', m.watertower, box=(6, 7)); add('cooltower', m.cooltower, box=(5, 6)); add('transformer', m.transformer, box=(4, 4)); add('mast', m.mast, box=(4, 6)); add('fence_E', m.fence, 'E', box=(4, 3)); add('fence_N', m.fence, 'N', box=(3, 4)); add('dock', m.dock, box=(7, 4)); add('freight', m.freight, box=(5, 4)); add('loco', m.loco, box=(5, 4))
    add('lid_p', m.lid, 'p', box=(2, 2)); add('lid_w', m.lid, 'w', box=(2, 2)); add('hatch', m.hatch, box=(2, 2))
    add('lights3', m.lights3, box=(2, 2)); add('gallery', m.gallery, box=(4, 4))
    for i in range(5): add(f'art_{i}', m.art, i, box=(4, 4))
    add('cooler', m.cooler); add('notices', m.notices, box=(4, 4)); add('runner', m.runner, box=(5, 3))
    for i in range(8): add(f'arm_{i}', m.arm, i, box=(5, 6))
    add('r_chain', m.r_chain, box=(4.4, 4.4)); add('r_easel', m.r_easel, box=(5, 5.2)); add('r_kern', m.r_kern, box=(6, 5.4)); add('r_bugs', m.r_bugs, box=(6, 5.4)); add('r_track', m.r_track, box=(5, 4.4)); add('r_tiles', m.r_tiles, box=(5, 4)); add('r_row', m.r_row, box=(5, 3)); add('r_beads', m.r_beads, box=(4.5, 4)); add('r_board', m.r_board, box=(4.5, 4)); add('r_blocks', m.r_blocks, box=(4.5, 5)); add('r_core', m.r_core, box=(5, 6)); add('r_core_off', m.r_core, False, box=(5, 6)); add('r_cab', m.r_cab, box=(2.4, 3)); add('r_cab_on', m.r_cab, True, box=(2.4, 3)); add('r_hatch', m.r_hatch, box=(2.4, 2.4)); add('r_bus', m.r_bus, box=(5, 4)); add('r_van', m.r_van, box=(4, 4)); [add(f'r_boat{n}', m.r_boat, n, box=(5.4 + n, 4.4 + n * .3)) for n in range(3)]  # the river's centrepieces, on a sheet of their own
    for kind, n, ways in pose.SHEET:
        for w in ways:
            for f in range(n): add(f'p_{kind}_{w}_{f}', m.person, kind, f, w, box=(2.2, 3.4))
    import works; works.plan(add)
    return P

def render(out, names):
    import bpy, models as m
    from mathutils import Euler
    bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.seed = 1; S.cycles.use_denoising = True
    S.render.film_transparent = True; S.view_settings.view_transform = os.environ.get('VIEW', 'Standard'); S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'; S.render.threads_mode = 'FIXED'; S.render.threads = 2
    S.view_settings.look = 'AgX - Medium High Contrast' if S.view_settings.view_transform == 'AgX' else 'None'
    w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.62, .72, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .3
    def sun(e, rot, col, ang): l = bpy.data.lights.new('s', 'SUN'); l.energy = e; l.color = col; l.angle = ang; o = bpy.data.objects.new('s', l); o.rotation_euler = [math.radians(v) for v in rot]; S.collection.objects.link(o)
    # one lamp, high in the north-west, wide enough that shadows are soft; a warm glow from the south, as off a lit floor; the sky is only a dim blue fill
    sun(float(os.environ.get("KEY", 5)), (-26, -20, 0), (1, .9, .76), .42); sun(float(os.environ.get("FILL", .3)), (58, 0, 8), (1, .78, .6), 1.2)
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; co = bpy.data.objects.new('c', cam); S.collection.objects.link(co); S.camera = co; th = math.radians(45); co.rotation_euler = (th, 0, 0)
    root = bpy.data.objects.new('root', None); S.collection.objects.link(root); root.scale = (1, 1 / math.cos(th), 1)
    bpy.ops.mesh.primitive_plane_add(size=40); floor = bpy.context.object; floor.is_shadow_catcher = True; floor.location.z = -.001
    def flat(c):
        q = bpy.data.materials.new('flat'); q.use_nodes = True; n = q.node_tree.nodes; n.clear(); e = n.new('ShaderNodeEmission'); e.inputs[0].default_value = (*c, 1); o = n.new('ShaderNodeOutputMaterial'); q.node_tree.links.new(e.outputs[0], o.inputs[0]); return q
    FLAT = {'jacket': flat((1, 0, 0)), 'skin': flat((0, 1, 0)), 'hair': flat((0, 0, 1)), 'rest': flat((0, 0, 0)), 'load': flat((1, 1, 0))}
    os.makedirs(out, exist_ok=True); P = plan(); meta_f = os.path.join(out, 'meta.json'); meta = json.load(open(meta_f)) if os.path.exists(meta_f) else {}
    for name, (fn, a, kw, (bw, bh)) in P.items():
        if os.path.exists(os.path.join(out, name + '.png')) and '--again' not in sys.argv: continue
        if names and not any(name.startswith(n) for n in names): continue
        t = time.time(); k = m.Kit(root); fn(k, *a, **kw)
        if name in ('tray', 'board', 'board_blank', 'cheat', 'slate', 'brass', 'maze_hand', 'desk_n_rail', 'desk_new_rail', 'desk_n_duel', 'desk_new_duel', 'desk_n_seat', 'desk_new_seat', 'lights3', 'w_bell') or name.startswith('art_'): floor.hide_render = True
        W, H = round(bw * PX), round(bh * PX); S.render.resolution_x, S.render.resolution_y = W, H; cam.ortho_scale = max(bw, bh); up = bh / 2 - (.8 if bh > 2.5 else .6) if name[:2] not in ('p_', 'w_') else bh / 2 - .7
        if name in ('pond', 'maze_table', 'maze_own', 'picnic', 'fountain', 'rug', 'runner'): up = .3
        if name == 'machine': up = .9
        if name.startswith('r_'): up = {'r_chain': .5, 'r_easel': .8, 'r_kern': .85, 'r_bugs': .7, 'r_track': .3, 'r_tiles': .2, 'r_row': .3, 'r_beads': .5, 'r_board': .2, 'r_blocks': .85, 'r_core': .75, 'r_core_off': .75, 'r_cab': .35, 'r_cab_on': .35, 'r_hatch': .25}.get(name, .2)
        if name.startswith(('tree', 'post', 'lamp', 'house', 'cart', 'crac', 'rack', 'crate', 'clinic', 'shop')): up -= .5
        if name.startswith('arm'): up = -.6
        if name == 'site': up -= 1.7  # a wide, low thing: the picture is centred on it
        floor.hide_render = name.startswith('r_cab')  # one stands close before another, and a shadow would lie on the next one's lights
        if name in ('watertower', 'cooltower'): up -= 1.1  # wide at the foot: the pad and the shadow need the room below
        if name.endswith('_own') and name not in ('maze_own', 'frame_own'): up -= .7  # wide at the foot: the plinth and its shadow need the room below, or the picture ends in a straight line
        if name == 'tree3': up -= .7  # the tallest tree: its shadow needs the room below it, or it is cut off square
        import works; up = next((v for n, v in works.UP.items() if name.startswith(n)), up)
        co.location = Euler((th, 0, 0)).to_matrix() @ __import__('mathutils').Vector((0, up, 30))
        S.cycles.samples = 48 if name[:2] == 'p_' else 96; S.render.filepath = os.path.join(out, name + '.png'); bpy.ops.render.render(write_still=True)
        meta[name] = [W / 2, H / 2 + up * PX]
        if name[:2] == 'p_':  # which part each pixel belongs to
            keep = [(o, o.data.materials[0]) for o in k.made]
            for o in k.made: o.data.materials[0] = FLAT[o['part']]
            floor.hide_render = True; S.cycles.use_denoising = False; S.cycles.samples = 24; S.render.filepath = os.path.join(out, 'm' + name + '.png'); S.view_settings.view_transform = 'Raw'; bpy.ops.render.render(write_still=True)
            S.view_settings.view_transform = os.environ.get('VIEW', 'Standard'); S.cycles.use_denoising = True
        floor.hide_render = False
        for o in k.made: d = o.data; bpy.data.objects.remove(o); bpy.data.meshes.remove(d)
        print(f'art {name} {time.time() - t:.1f} s', flush=True); json.dump(meta, open(meta_f, 'w'))

if __name__ == '__main__':
    if '--pack' in sys.argv:
        from pack import pack; pack(sys.argv[1], sys.argv[sys.argv.index('--pack') + 1])
    else: render(sys.argv[1], [a for a in sys.argv[2:] if a != '--again'])
