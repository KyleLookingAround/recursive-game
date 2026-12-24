"""The three places (places.py) modelled and lit, each in its own materials and at its own hour: a phone's screen of the home view with the game's own
header and buttons over it, or the whole map. Illustrations only: nothing here is cut into sprites or read by the game. Set-up: kit.py.

  blend/bin/python tools/art/concept/place3d.py courts|river|rings home|map out.jpg [minute] [scale] [samples]"""
import math, os, random, sys
import dress, kit, places, bpy
from kit import B, box, rect, light, person, put
from mathutils import Euler, Vector
import models as m, parts as p
from places import inside, smooth, ribbon, fit

CHEAT = sys.argv[7] if len(sys.argv) > 7 else None
ROOT = os.path.join(kit.HERE, '../../..'); m.TURN = p.WAYS; OR = p.OR; q = random.Random(4); lit = lambda g=3: dict(rough=.5, glow=g)
key, view, out = sys.argv[1:4]; T = float(sys.argv[4]) if len(sys.argv) > 4 else (200 if view == 'home' else 240); scale = float(sys.argv[5]) if len(sys.argv) > 5 else 1; spp = int(sys.argv[6]) if len(sys.argv) > 6 else 24
P = places.ALL[key](); HOME = view == 'home'; hx, hy = P.home; X0, Y0, X1, Y1 = (hx - .0, hy, hx + 23.2, hy + 41.2) if HOME else P.all
def mix(a, b, k): A, C = m.rgb(a), m.rgb(b); return '#%02x%02x%02x' % tuple(round(255 * (v if v <= .0031308 * 12.92 else v)) for v in [((lambda c: 12.92 * c if c <= .0031308 else 1.055 * c ** (1 / 2.4) - .055)(x * (1 - k) + y * k)) for x, y in zip(A, C)])
HUE = dict(office='#a86a3c', maze='#6a60b0', sort='#b85a30', grading='#5f7f9c', servers='#2a5a86', data='#8a6038', arith='#b08430', power='#8a7630', tower='#3f7f94', cooling='#2f8488', circuit='#3a8458', fold='#9c5480', draw='#c2ab80', kernel='#8a4028', workshop='#6a6e74', code='#3f5f98', games='#9c3848', machine='#3a3440', arc='#7c8496', lounge='#704e78', exam='#66707e', station='#7a6e5c', hall='#4a3f48', factory='#6a6660'); HUE['break'] = '#7f9444'
if key == 'river': HUE.update(office='#6f6456', maze='#5d5594', sort='#3c7f7c', grading='#66717f', arith='#8f8246', tower='#46659a', circuit='#41794e', games='#75506e', arc='#8d9096', fold='#94688a', draw='#a89c80', kernel='#5b524c', code='#3a5272', servers='#24486a')
WARM, COOL = (1, .74, .46), (.62, .82, 1)
LAMP = dict(servers=COOL, cooling=(.6, .95, 1), grading=(.88, .94, 1), tower=(.86, .95, 1), circuit=(.84, 1, .84), maze=(.92, .86, 1), draw=(1, .92, .78), exam=(.9, .94, 1), code=(.76, .86, 1), kernel=(1, .6, .36), hall=(1, .55, .3), arc=(1, .95, .9))
if key == 'river': LAMP.update(sort=(.8, 1, .95), arith=(1, .95, .7), games=(.95, .85, 1), office=(1, .84, .64))
ST = dict(
 courts=dict(sky=.17, skycol=(.3, .42, 1), sun=1.3, suncol=(.62, .74, 1), rot=(-26, -20, 0), ground='#1b3a26', lawn='#33663c', path='#7a6e60', kerb='#3a342e', road='#3b3a40', wood=.42, wall='#b09c7c', wall2='#8d7c62', cap='#4a586b', t=.42, hi=1.15, lo=.34, floor=('#2a211b', .5), lamp=1.0, trees=1.0, water='#1f5a78'),
 river=dict(sky=.15, skycol=(.3, .44, 1), sun=1.0, suncol=(.6, .74, 1), rot=(-34, 26, 0), ground='#1a3428', lawn='#33623c', path='#8c7a64', kerb='#3a342c', road='#4a453f', wood=.42, wall='#c9a576', wall2='#8a5a34', cap='#7a4a2c', t=.24, hi=1.0, lo=.24, floor=('#2a2824', .5), lamp=.72, trees=1.0, water='#12384e'),
 rings=dict(sky=.13, skycol=(.3, .45, 1), sun=1.0, suncol=(.55, .72, 1), rot=(-30, 24, 0), ground='#142c22', lawn='#2c5a3a', path='#8a8078', kerb='#34302f', road='#5a5450', wood=.42, wall='#8d8a92', wall2='#5a5864', cap='#aeacb8', t=.2, hi=.5, lo=.2, floor=('#24222a', .4), lamp=1.15, trees=.8, water='#1d5470'))[key]
DAY = False; TIM = key == 'river'
S = kit.start(samples=spp, cheap=True, sky=ST['sky'], moon=ST['sun'], threads=2); w = S.world.node_tree.nodes['Background']; w.inputs[0].default_value = (*ST['skycol'], 1)
for o in S.collection.objects:
    if o.type == 'LIGHT': o.data.color = ST['suncol']; o.data.angle = .2 if DAY else .4; o.rotation_euler = [math.radians(v) for v in ST['rot']]
LABELS = []; near = lambda x, y, pad=3: X0 - pad < x < X1 + pad and Y0 - pad < y < Y1 + pad + 3
def cen(Q): return sum(a[0] for a in Q) / len(Q), sum(a[1] for a in Q) / len(Q)
def dense(Q, step=.3):
    R = []
    for i in range(len(Q)): a, b = Q[i], Q[(i + 1) % len(Q)]; n = max(1, round(math.dist(a, b) / step)); R += [(a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n) for j in range(n)]
    return R
PATHS = [(smooth([a[:2] for a in L], .5) if len(L) > 2 else dense(L)[:len(dense(L)) // 2 + 1], w, k) for L, w, t, k in P.paths if t <= T]; PTS = [(x, y, w, k) for L, w, k in PATHS for x, y in L]
ROOMS = {i: Q for i, (Q, t) in P.rooms.items() if t <= T and not (i == 'workshop' and T >= places.T['factory'])}
if P.marks: BR = [(a, b, w) for a, b, w, t in P.bridges if t <= T]


# ---- small things ----
robot = lambda *a, **k: put(p.android, *a, s=1.24 if TIM else 1, **k)   # on the river, taller than people
def lamppost(x, y, w=90):
    if not near(x, y): return
    put(m.post, x, y); light(x, y + .3, 1.7, w * (.3 if DAY else 1), (1, .78, .48), .1)
def tree(x, y, s=1): put(m.tree, x, y, *q.choice(((1, 1.0), (6, .85), (11, 1.15), (23, .7))), s=s)
def text_screen(i):
    """What a room's wall screen shows: a picture drawn flat, as the page would draw it."""
    from PIL import Image, ImageDraw, ImageFont
    W, H = 420, 190; im = Image.new('RGB', (W, H), '#0d0f13'); D = ImageDraw.Draw(im); f = ImageFont.truetype('/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Bold.ttf', 40); o, o2, g = '#ed731f', '#ffb35e', '#e8e4da'; r = random.Random(i)
    if i == 'sort': [D.rectangle((24 + a * 38, 160 - 16 - a * 13, 50 + a * 38, 160), fill=o2 if a > 6 else o) for a in range(10)]
    elif i == 'arith': [D.text((60, 14 + a * 54), t, font=f, fill=g) or D.text((290, 14 + a * 54), v, font=f, fill=o2) for a, (t, v) in enumerate((('12 + 8 =', '20'), (' 2 × 6 =', '12'), ('21 - 9 =', '12')))]
    elif i == 'tower': [D.rectangle((210 - 44 + (a % 2) * 8, 158 - a * 17, 210 + 44 + (a % 2) * 8, 172 - a * 17), fill=o if a < 7 else o2) for a in range(9)]; D.line((60, 30, 360, 30), fill=g, width=3)
    elif i == 'circuit':   # two gates, wired into a third, and the lamp it lights
        gate = lambda x, y: (D.pieslice((x - 6, y - 26, x + 62, y + 26), -90, 90, fill=o), D.rectangle((x - 12, y - 26, x + 28, y + 26), fill=o)); wire = lambda *p_: D.line(p_, fill=g, width=6)
        wire(24, 36, 90, 36); wire(24, 60, 90, 60); wire(24, 118, 90, 118); wire(24, 142, 90, 142); wire(150, 48, 190, 48, 190, 78, 230, 78); wire(150, 130, 190, 130, 190, 102, 230, 102); wire(290, 90, 340, 90); gate(98, 48); gate(98, 130); gate(236, 90); D.ellipse((332, 58, 396, 122), fill='#fff2c0', outline=o2, width=7)
    elif i == 'grading': D.line((60, 92, 104, 138, 184, 40), fill='#5fd08a', width=24, joint='curve'); D.line((254, 48, 346, 136), fill='#e8564a', width=22); D.line((346, 48, 254, 136), fill='#e8564a', width=22)
    elif i == 'fold': C = [(60 + a * 34, 95 + 50 * math.sin(a * 1.1)) for a in range(10)]; D.line(C, fill=g, width=6); [D.ellipse((x - 16, y - 16, x + 16, y + 16), fill=o if n % 3 else o2) for n, (x, y) in enumerate(C)]
    elif i == 'draw': D.line((50, 95, 150, 95), fill=o, width=14); D.polygon(((150, 55), (210, 95), (150, 135)), outline=o, width=10); D.line(((330, 24), (285, 100), (330, 100), (290, 168)), fill=o2, width=12)
    elif i == 'kernel': [D.rectangle((40 + a * 34, 18 + b * 32, 66 + a * 34, 42 + b * 32), fill=r.choice((o, o, o2, '#5a2a12', '#2a1a12'))) for a in range(10) for b in range(5)]
    elif i == 'code': [D.rectangle((30 + (b % 3) * 26, 18 + b * 27, 30 + (b % 3) * 26 + r.randrange(90, 260), 32 + b * 27), fill='#ff4a3d' if b == 3 else r.choice(('#7fc7ff', g, o2))) for b in range(6)]
    elif i == 'arc': [D.rectangle((60 + n * 170 + a * 34, 22 + b * 36, 90 + n * 170 + a * 34, 54 + b * 36), fill=('#3f8ae0', o, '#f0c34a', '#2a2d34')[(a * b + n + a) % 4]) for n in range(2) for a in range(4) for b in range(4)]
    elif i == 'games' and key == 'river': C = [(150 + 100 * math.cos(t / 40 * math.tau) + 14 * math.cos(3 * t / 40 * math.tau), 92 + 60 * math.sin(t / 40 * math.tau)) for t in range(41)]; D.line(C, fill='#5a5662', width=32, joint='curve'); D.line(C, fill='#8f8a98', width=2); [D.ellipse((x - 11, y - 11, x + 11, y + 11), fill=c) for (x, y), c in ((C[3], '#58b8ff'), (C[14], g), (C[25], o))]; [D.text((300, 24 + a * 60), v, font=f, fill=o2 if a else g) for a, v in enumerate(('2/3', '1st'))]
    elif i == 'games': [D.rectangle((120 + a * 30, 6 + b * 30, 150 + a * 30, 36 + b * 30), fill=g if (a + b) % 2 else '#54485a') for a in range(6) for b in range(6)]; [D.ellipse((125 + a * 30, 11 + b * 30, 145 + a * 30, 31 + b * 30), fill=c) for a, b, c in ((0, 0, o), (2, 1, o), (4, 5, '#1d2030'), (3, 4, '#1d2030'), (1, 2, o))]
    else: D.line([(24 + a * 40, 150 - a * 11 - r.randrange(26)) for a in range(10)], fill=o, width=10)
    D.rectangle((0, H - 9, int(W * r.uniform(.4, .95)), H), fill=o); f_ = f'{out}.{i}.png'; im.save(f_); return f_
def screen(i, x, y, w, z=.62, h=1.05, back=.42):
    f = text_screen(i); I = bpy.data.images.load(os.path.abspath(f)); I.pack(); os.remove(f); M = bpy.data.materials.new('s' + i); M.use_nodes = True; N = M.node_tree.nodes; N.clear(); e = N.new('ShaderNodeEmission'); t = N.new('ShaderNodeTexImage'); t.image = I; o = N.new('ShaderNodeOutputMaterial'); M.node_tree.links.new(t.outputs[0], e.inputs[0]); M.node_tree.links.new(e.outputs[0], o.inputs[0]); e.inputs[1].default_value = 1.15 if not TIM else .9
    me = bpy.data.meshes.new('s'); me.from_pydata([(x - w / 2, -y, z), (x + w / 2, -y, z), (x + w / 2, -y + back, z + h), (x - w / 2, -y + back, z + h)], [], [(0, 1, 2, 3)]); u = me.uv_layers.new(); [setattr(u.data[a], 'uv', c) for a, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1)))]; me.materials.append(M); ob = bpy.data.objects.new('s', me); ob.parent = kit.G['root']; S.collection.objects.link(ob)
    F = '#2a2c32' if not TIM else '#5a4632'; B(F).mesh([(x - w / 2 - .08, y + .02, z - .08), (x + w / 2 + .08, y + .02, z - .08), (x + w / 2 + .08, y - back - .05, z + h + .06), (x - w / 2 - .08, y - back - .05, z + h + .06)] + [(x - w / 2 - .08, y - .1, z - .12), (x + w / 2 + .08, y - .1, z - .12), (x + w / 2 + .08, y - back - .16, z + h), (x - w / 2 - .08, y - back - .16, z + h)], [(4, 5, 6, 7), (0, 1, 5, 4), (3, 2, 6, 7), (1, 2, 6, 5), (0, 3, 7, 4)])
    for a in (-1, 1): box(F, x + a * w * .32, y - .1, 0, .1, .1, z)


# ---- the maze table: read from above ----
def maze_flat(k, w=4.2, n=9):
    r = random.Random(5); seen = {(0, 0)}; st = [(0, 0)]; op = set(); par = {}
    while st:
        c = st[-1]; N = [(c[0] + a, c[1] + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)) if 0 <= c[0] + a < n and 0 <= c[1] + b < n and (c[0] + a, c[1] + b) not in seen]
        if not N: st.pop(); continue
        e = r.choice(N); seen.add(e); op.add(frozenset((c, e))); par[e] = c; st.append(e)
    path = [(n - 1, n - 1)]
    while path[-1] in par: path.append(par[path[-1]])
    c = w / n; X = lambda i: -w / 2 + (i + .5) * c; k.box(0, 0, 0, w * .8, w * .8, .4, '#4a4658', .05); k.box(0, 0, .38, w + .34, w + .34, .14, '#e6e2f0' if key != 'river' else '#8d88ad', .06); k.box(0, 0, .5, w, w, .03, m.mat('#4b3fa0', .5, .3 if key != 'river' else .04), 0); wm = m.mat('#cfc8ff', .5, .55) if key != 'river' else m.mat('#a29bd6', .6, .05)
    for i in range(n):
        for j in range(n):
            if i < n - 1 and frozenset(((i, j), (i + 1, j))) not in op: k.box(X(i) + c / 2, -X(j), .52, .08, c + .08, .1, wm, 0)
            if j < n - 1 and frozenset(((i, j), (i, j + 1))) not in op: k.box(X(i), -X(j) - c / 2, .52, c + .08, .08, .1, wm, 0)
    for e_, ((a, b), (a2, b2)) in enumerate(zip(path, path[1:])): k.box((X(a) + X(a2)) / 2, -(X(b) + X(b2)) / 2, .53 + (e_ % 2) * .003, abs(X(a) - X(a2)) + .17, abs(X(b) - X(b2)) + .17, .04, m.mat(OR, .5, 2.2 if key != 'river' else 1.5), 0)
def maze_round(k, w=4.2):
    """The round maze's own table: the place itself, with the way to its middle lit."""
    R = w / 2; n = 5; r = random.Random(3); wm = m.mat('#7fd89a', .5, .5); k.cyl(0, 0, 0, R * .75, .4, '#4a4658', n=48); k.cyl(0, 0, .38, R + .18, .14, '#e6e2f0', n=64); k.cyl(0, 0, .5, R, .03, m.mat('#3a3480', .5, .35), n=64); G = [1.2, 3.6, 5.6, 2.2, 4.4, .6]; rad = lambda j: R * (1 - j / (n + .6)); hot = m.mat(OR, .5, 2.4)
    def arc(rr, a0, a1, wd, z, h, mm):
        N = max(2, int(abs(a1 - a0) * rr / .09))
        for s in range(N): a = a0 + (a1 - a0) * (s + .5) / N; k.box(rr * math.cos(a), rr * math.sin(a), z, wd, abs(a1 - a0) * rr / N + .03, h, mm, 0, a)
    for j in range(n + 1): gap = .3 / max(.3, rad(j)); arc(rad(j) - .03, G[j] + gap, G[j] + math.tau - gap, .075, .52, .11, wm)
    for j in range(n):
        d = (G[j + 1] - G[j] + math.pi) % math.tau - math.pi; mid = (rad(j) + rad(j + 1)) / 2; arc(mid, G[j], G[j] + d, .15, .53, .04, hot); back = G[j] + d / 2 + math.pi
        for e in (-.7, .5): a = back + e; k.box(mid * math.cos(a), mid * math.sin(a), .52, rad(j) - rad(j + 1), .075, .11, wm, 0, a)
        a = G[j + 1]; k.box(rad(j + 1) * math.cos(a), rad(j + 1) * math.sin(a), .53, (rad(j) - rad(j + 1)) + .12, .15, .04, hot, 0, a)
    k.cyl(0, 0, .53, .2, .1, m.mat('#ffd9a0', .5, 4))
def m_track(k):
    """Games: a race track on a table, three small cars on it."""
    k.box(0, 0, 0, 3.0, 2.1, .42, '#3a3440', .06); k.box(0, 0, .4, 3.4, 2.5, .12, '#d8d2dc', .06); k.box(0, 0, .5, 3.2, 2.3, .03, m.mat('#2e5a3c', .8, .1), 0); n = 60; C = lambda t: (1.13 * (abs(math.cos(t)) ** .7) * (1 if math.cos(t) > 0 else -1), (.72 * (abs(math.sin(t)) ** .7) if math.sin(t) > 0 else -.72 * (abs(math.sin(t)) ** .7) + .42 * math.exp(-(math.cos(t) / .4) ** 2)))
    for rad_, z, c in ((.27, .53, '#e8e4ec'), (.21, .56, '#55515c')):
        for a in range(90): k.cyl(*C(a / 90 * math.tau), z + a * .0002, rad_, .02, c, n=20)
    for t, c in ((.6, '#58b8ff'), (2.0, '#f4f0e4'), (4.2, '#f0d44a')): (x, y), (x2, y2) = C(t), C(t + .05); g = math.atan2(y2 - y, x2 - x); k.box(x, y, .59, .46, .26, .14, m.mat(c, .4, .6), .03, g); k.box(x, y, .72, .22, .22, .1, '#22242a', .02, g)
    for a in range(8): k.box(1.1 + a * .055, 0, .6, .045, .12, .012, '#111318' if a % 2 else '#ffffff', 0)
def m_beads(k):
    """Arithmetic: a counting frame as wide as the table, leaning back so its rows read from above."""
    k.box(0, 0, 0, 3.0, 1.7, .3, '#4a4238', .05); t = .62; Y = lambda v: (-.75 + v * math.cos(t), .34 + v * math.sin(t))
    for x in (-1.45, 1.45): k.rod((x, *Y(0)), (x, *Y(1.75)), .075, '#c8b98e')
    for v in (0, 1.75): k.rod((-1.45, *Y(v)), (1.45, *Y(v)), .075, '#c8b98e')
    for j, (c, n) in enumerate((('#cfc8b2', 3), ('#5fa0d8', 6), ('#e8cf5a', 2), ('#cfc8b2', 7), ('#5fa0d8', 4))):
        y, z = Y(.26 + j * .31); k.rod((-1.4, y, z), (1.4, y, z), .016, '#d8d8dc'); [k.ball(-1.24 + i * .25 if i < n else 1.24 - (8 - i) * .25, y, z, .135, m.mat(c, .4, .03), (.85, 1, 1)) for i in range(9)]
def m_tiles(k):
    """Abstraction: two squares of coloured tiles on one table, the second with a corner still to find."""
    k.box(0, 0, 0, 2.9, 1.7, .4, '#4a4d54', .06); k.box(0, 0, .38, 3.2, 2.0, .12, '#dfe2e6', .05); C = ('#3f8ae0', '#f0c34a', '#4aa86a', '#22252b')
    for s_ in (-.78, .78):
        k.box(s_, 0, .49, 1.44, 1.44, .03, '#17191e', .02)
        for i in range(4):
            for j in range(4): (s_ > 0 and i > 1 and j < 2) or k.box(s_ - .51 + i * .34, .51 - j * .34, .52, .3, .3, .05, m.mat(C[(i * j + i + (j if s_ < 0 else i)) % 4], .4, .22), .01)
def m_row(k):
    """Sorting: a belt with blocks in order, small to tall."""
    k.box(0, 0, 0, 3.2, .9, .36, '#39434a', .05); k.box(0, 0, .34, 3.5, 1.0, .1, '#23282c', .04); [k.box(a, -.46, .44, .12, .06, .06, '#9fb0b6', 0) for a in (-1.5, -.9, -.3, .3, .9, 1.5)]
    for i in range(8): k.box(-1.44 + i * .41, 0, .44, .32, .5, .14 + i * .13, m.mat('#e9e4d4' if i % 2 else '#7fc6bf', .5, .12), .03)
def m_board(k):
    """Circuits: one large board flat on its table: gold lines from a dark chip to the edges."""
    k.box(0, 0, 0, 2.6, 1.6, .4, '#3a4440', .06); k.box(0, 0, .38, 3.0, 2.2, .1, '#aeb8b0', .05); k.box(0, 0, .48, 2.8, 2.0, .04, m.mat('#1f7a4c', .5, .12), .02); go = m.mat('#f0b850', .4, .5)
    k.box(0, 0, .52, .84, .84, .12, '#16181c', .02); k.box(0, 0, .64, .4, .4, .02, m.mat('#c9ced6', .3, .1), .01)
    for sx in (-1, 1):
        for a in (-.3, -.1, .1, .3): k.box(sx * .62, a, .52, .4, .045, .015, go, 0); k.box(sx * (.82 + abs(a) * .6), a, .52, .5, .045, .015, go, 0); k.cyl(sx * (1.07 + abs(a) * .6), a, .52, .06, .03, go)
        for a in (-.3, -.1, .1, .3): k.box(a, sx * .55, .52, .045, .28, .015, go, 0); k.cyl(a, sx * .7, .52, .06, .03, go)
        for b in (-.76, .76): k.box(sx * 1.05, b, .52, .4, .22, .14, '#1a1c20', .02); k.cyl(sx * .62, b, .52, .11, .16, m.mat('#8fb0d8', .4))
def m_blocks(k):
    """Block towers: painted blocks as large as a chair, one on the other and a little askew, the next one lying ready."""
    k.box(0, 0, 0, 2.4, 1.7, .3, '#3a4250', .05); k.box(0, 0, .28, 2.7, 2.0, .08, '#5a6272', .05)
    for i, (dx, w_, c) in enumerate(((0, 1.0, '#a87c26'), (.08, .92, '#2f669e'), (-.06, .86, '#a59f8e'), (.1, .8, '#35744f'), (-.02, .74, '#a87c26'), (.06, .68, '#2f669e'))): k.box(dx, .35, .36 + i * .44, w_, .72, .42, m.mat(c, .6, .02), .04, (-1) ** i * .1)
    for x, y, c, g in ((-1.0, -.45, '#35744f', .3), (.95, -.5, '#a59f8e', -.4), (1.0, .4, '#2f669e', .1)): k.box(x, y, .36, .52, .44, .4, m.mat(c, .6, .02), .04, g)
def m_cab(k):
    """One of the Machine's cabinets: a dark rack, a pane of small lights, its fans on top."""
    k.box(0, 0, 0, .78, .62, 1.55, '#1d1f26', .03); k.box(0, -.32, .08, .66, .02, 1.36, '#0f1014', .01)
    for i in range(7): k.box(-.08, -.335, .16 + i * .18, .38, .012, .07, m.mat('#ff8a2a', .5, 3.2 if i % 3 else 1.2), 0); k.box(.22, -.335, .16 + i * .18, .07, .012, .07, m.mat('#fff0c8' if i % 2 else '#7fe0a0', .5, 3), 0)
    for x in (-.18, .18): k.cyl(x, .02, 1.55, .15, .03, '#3a3d47')
THING = {'sort': m.sort_own, 'arith': m.abacus, 'tower': m.tower_own, 'circuit': m.chip_own, 'fold': m.fold_own, 'draw': m.draw_own, 'kernel': m.kernel_own, 'code': m.bugboard, 'arc': m.arc_table, 'games': m.game_own}
if key == 'river': THING.update(games=m_track, arith=m_beads, circuit=m_board, tower=m_blocks, arc=m_tiles, sort=m_row); m.TILE[:] = ['#54484a', '#454a55', '#5c4e48', '#4a4550'] if isinstance(m.TILE, list) else m.TILE; m.TILE = ('#54484a', '#454a55', '#5c4e48', '#4a4550')


def furnish(i, x, y, w, h, Q):
    cx, cy = x + w / 2, y + h / 2; bot = lambda a, b, d='N': put(m.robot, a, b, d); see = lambda *a, **k: person(*a, **k); who = {'grading': 'grader', 'servers': 'engineer', 'power': 'engineer', 'cooling': 'engineer', 'data': 'curator', 'exam': 'grader'}.get(i, 'research')
    def desk(a, b, on=True, n=0, s=1): put(m.desk_n, a, b); put(m.chair, a, b + .62, -1); on and see(a, b + .55, 'type', n % 2, 'N', who, n)
    if i == 'maze':
        s = 4.3; ty = cy + .25 if key != 'rings' else P.C[1] - 8.6; put(maze_round if key == 'rings' else maze_flat, cx, ty, s=s / 4.2); g = s / 2 + .55
        for a in range(4): bot(cx - 1.35 + a * .9, ty + g - .02)
        if key != 'rings': desk(x + .95, cy - .6, n=0); desk(x + w - .95, cy - .6, n=2); put(m.shelf, x + 1.3, y + .35, 2.2, 'mazes'); put(m.lamp, x + .5, y + h - .6); put(m.maze_stack, x + w - .6, y + h - .9); see(cx - g - .1, ty + .9, 'lean', 0, 'E', who, 1); see(cx + g + .1, ty + 1.3, 'stand', 0, 'W', who, 3)
        else: see(cx - g, ty + .2, 'lean', 0, 'E', who, 1); see(cx + g, ty - .3, 'lean', 1, 'W', who, 3); put(m.shelf, cx + 2.9, ty - 2.3, 2.0, 'mazes') if 0 else None; put(m.plant, cx - 3.2, ty - 1.2); put(m.maze_stack, cx + 3.3, ty - 1.0)
    elif i in THING:
        narrow = w < 4.6; ty = cy + (.55 if h > 4.4 else .35); s = {'sort': 1.05, 'arith': 1.45, 'tower': 1.12, 'circuit': 1.3, 'fold': 1.12, 'draw': 1.05, 'kernel': 1.1, 'code': 1.35, 'arc': 1.6, 'games': 1.25}[i]; s *= min(1, (w - .3) / 3.9 + .12); s = {'arith': 1.0, 'circuit': 1.02, 'tower': 1.0, 'arc': .98, 'sort': 1.0, 'games': 1.12}.get(i, s * 1.16) * (min(1, w / 3.9) if i in ('arith', 'arc', 'sort', 'circuit', 'tower') else min(1, w / 4.2) if i == 'games' else 1) if TIM else s; put(THING[i], cx, ty, s=s); sw = min(3.5, w * .72) * (1.14 if TIM else 1); screen(i, cx, max(y + .25, ty - 2.35) + 0, sw)
        for a in range(2 if narrow else 4): bot(cx + (a - (.5 if narrow else 1.5)) * .72, min(y + h - .35, ty + 1.35))
        if w > 5.6: desk(x + .85, cy - .1, n=len(i)); see(x + w - .7, ty + .3, 'lean', 0, 'W', who, 1); T > 150 and w > 6.4 and robot( x + w - .75, cy - 1.0, 'stand', 0, 'SW', 'awake', i in ('games', 'circuit'))
        else: see(x + .55, ty + .1, 'lean', 0, 'E', who, len(i) % 4); see(x + w - .5, ty + .5, 'stand', 0, 'W', who, (len(i) + 1) % 4)
    elif i == 'office':
        dy = cy + .35; put(m.rug, cx, dy, s=.85); put(m.desk_s, cx, dy + .1); put(m.chair, cx, dy - .45, 1); see(cx, dy - .42, 'type', 0, 'S', '#eef2f6', 2); put(m.shelf, cx - .5, y + .25, s=.85); put(m.lamp, x + w - .5, y + h * .35, s=1.15); light(x + w - .5, y + h * .35 + .2, 1.7, 60, (1, .7, .38), .12); put(m.plant, x + .4, y + h - .6, s=.9)
        n = 44
        for a in range(n): t = a / n * math.tau; B(OR, **lit(4)).box(cx + 1.55 * math.cos(t), dy + .02 + 1.3 * math.sin(t), .05, .24, .07, .02, -t + math.pi / 2)
    elif i == 'grading':
        put(m.pigeon, cx - (1.55 if TIM else 0), y + .25, s=min(1.1, w / 3.2) * (.8 if TIM else 1)); TIM and screen('grading', cx + 1.35, y + .5, 2.5); nx = max(2, int(w / 1.75)) if T > 60 else 3; rows = 2 if T > 60 else 1
        for r in range(rows):
            for a in range(nx): dx = x + w / 2 + (a - (nx - 1) / 2) * 1.68; dy = y + 1.75 + r * 1.55; put(m.desk_s, dx, dy); put(m.chair, dx, dy - .5, 1); see(dx, dy - .46, 'type', (a + r) % 2, 'S', who, a + r)
        for a in range(3): put(m.papers, cx - .9 + a * .9, y + h - .35)
    elif i == 'servers':
        n = int((w - .2) / .8) if T > 60 else 4
        for r, dy in enumerate((y + 1.0, y + 3.0) if h > 3.7 and T > 60 else (y + 1.4,)):
            for a in range(n):
                rx = cx + (a - (n - 1) / 2) * .8; put(m.rack, rx, dy)
                for j in range(8): q.random() < .8 and box('#7fd7ff' if q.random() < .85 else OR, rx + q.uniform(-.2, .2), dy + .43, .22 + j * .18, .13, .03, .05, **lit(4))
            rect('#58c8ff', cx - n * .4, dy + .62, cx + n * .4, dy + .82, .06, .02, **lit(2.2))
        see(cx - .8, y + h - .3, 'walk', 2, 'E', who, 2); see(cx + 1.2, y + 1.95 if h > 3.7 else y + 2.2, 'lean', 0, 'N', who, 0)
    elif i == 'break': put(m.round_table, cx - .7, cy + .5, s=1.1); put(m.counter, cx, y + .3, s=.9); put(m.sofa, cx + 1.0, cy + .1, s=.8); see(cx - 1.45, cy + .55, 'mug', 0, 'E', 'curator', 1); see(cx + .05, cy + .75, 'talk', 1, 'W', 'grader', 2); see(cx + 1.0, cy + .2, 'sit', 0, 'S', 'ines', 0)
    elif i == 'data':
        for a in range(max(1, int(w / 2.0))): put(m.shelf, cx + (a - (max(1, int(w / 2.0)) - 1) / 2) * 2.0, y + .3, 2.0); h > 3 and put(m.shelf, cx + (a - (max(1, int(w / 2.0)) - 1) / 2) * 2.0, y + 1.9, 2.0)
        put(m.datacart, cx + .5, y + h - .35, 'E'); see(cx - .3, y + h - .35, 'walk', 3, 'E', who, 1)
    elif i == 'power': [put(m.generator, cx + a, cy + b, s=.95) for a in (-1.15, 1.15) for b in (-.9, .9)]
    elif i == 'cooling': [put(m.chiller, cx + a, cy + b, s=.95) for a in (-1.15, 1.15) for b in (-.9, .9)]
    elif i == 'exam':
        put(p.rose, cx, y + .15, z=1.35, s=.0) if 0 else None; put(m.round_table, cx, cy, s=1.3); robot( cx, cy - .8, 'stand', 0, 'S', 'waking'); see(cx - 1.5, cy + .4, 'stand', 0, 'E', 'ines', 0); see(cx + 1.4, cy + .5, 'stand', 0, 'W', 'grader', 2)
        for a in range(11): put(m.envelope, cx - w / 2 + .5 + a * (w - 1) / 10, y + .2, T > 150 and a < 9, s=.7)
        light(cx, cy - .3, 2.2, 120, (1, .75, .45), .2, 50)
    elif i == 'lounge': [put(m.shelf, cx + a, y + .3) for a in (-1.4, 1.0)]; put(m.sofa, cx - .8, cy + .4); put(m.round_table, cx + 1.3, cy + .5); see(cx - .8, cy + .45, 'sit', 0, 'S', 'curator', 1)
    elif i == 'hall':
        put(p.rose, cx, y + .5, z=2.0, s=.95); light(cx, y + 1.4, 2.2, 700, (1, .32, .08), .6); rect(OR, cx - .12, y + 1, cx + .12, y + h, .05, .02, **lit(1.8)); n = int((w / 2 - .4) / .62)
        for r in range(int((h - 2.2) / .95)):
            for a in range(n):
                for sd in (-1, 1): robot( cx + sd * (.55 + a * .62), y + 2.3 + r * .95, 'stand', 0, 'S', 'awake' if r < 5 else 'blank')
        see(cx + .5, y + h - .3, 'stand', 0, 'N', 'ines', 2)
    elif i in ('factory', 'workshop'):
        a0 = P.polar.get(i); parts_ = (('legs',), ('legs', 'torso'), ('legs', 'torso', 'arms'), None)
        def st(a, b, k): put(p.pallet, a, b); robot( a, b, 'stand', 0, 'S', only=parts_[min(3, k)], z=.09, key=('line', min(3, k))); k % 2 == 0 and put(p.farm, a + .75, b - .6, -.5, .2, 1.0, key=('farm',))
        if a0:
            for rr in (21.8, 24.4):
                n = int(math.radians(2 * a0[3]) * rr / 1.7)
                for a in range(1, n): t = math.radians(a0[2] - a0[3] + 2 * a0[3] * a / n); st(P.C[0] + rr * math.cos(t), P.C[1] - rr * math.sin(t), a * 5 // n)
        else:
            for dy in (.32, .72):
                n = int(w / 1.7); rect('#e6c34a', x + .3, y + h * dy + .45, x + w - .3, y + h * dy + .55, .06, .02, **lit(.5))
                for a in range(n): st(x + .85 + a * 1.7, y + h * dy, a * 5 // n)


# ---- a room: floor, walls that stand high at the back and low at the front, a door where its path comes, a lamp ----
def door_of(Q):
    for i, (q_, _) in P.rooms.items():
        if q_ is Q and i in P.doors: return P.doors[i]
    D = dense(Q, .25); best = (9e9,)
    ys = [a[1] for a in Q]; cy = (min(ys) + max(ys)) / 2
    for a in D:
        for b in PTS:
            if b[3] != 'stone' and T > 5: continue
            d = math.dist(a, b[:2]) - b[2] / 2 - (.35 if a[1] > cy else 0)
            if d < best[0]: best = (d, a)
    return best[1] if best[0] < 3 else None
def hedge(k):
    r = random.Random(2); k.box(0, 0, 0, .9, .42, .62, m.mat('#23482f', kind='leaf'), .08)
    for _ in range(26): k.ball(r.uniform(-.42, .42), r.uniform(-.2, .2), r.uniform(.2, .66), r.uniform(.08, .15), m.mat(r.choice(m.LEAF), kind='leaf'), (1, .9, .8))
def hedges(L, zs=1.0, closed=False):
    """A clipped hedge along a line."""
    D = [L[0]]; run = 0
    for a, b in zip(L, L[1:]):
        n = max(1, int(math.dist(a, b) / .1))
        for j in range(1, n + 1):
            c = (a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n)
            if math.dist(c, D[-1]) >= .78:
                if near(*c) and not any(math.dist(c, b_[:2]) < b_[2] / 2 + .28 for b_ in PTS): e = put(hedge, (c[0] + D[-1][0]) / 2, (c[1] + D[-1][1]) / 2, key='hedge', rot=-math.atan2(c[1] - D[-1][1], c[0] - D[-1][0])); e.scale = (1, 1, zs(c) if callable(zs) else zs)
                D.append(c)
def room(i, Q):
    x0, x1, y0, y1 = min(a[0] for a in Q), max(a[0] for a in Q), min(a[1] for a in Q), max(a[1] for a in Q); hue = HUE[i] if i != CHEAT else '#a5343c'; fc, fk = ST['floor'] if i != CHEAT else (ST['floor'][0], .22); f1 = mix(hue, fc, fk); f2 = mix(f1, '#000000', .16); c = cen(Q); t = ST['t']
    grow = lambda e: [(a[0] + (n[0]) * e, a[1] + n[1] * e) for a, n in zip(D, NR)]
    D = dense(Q, .3); n = len(D); NR = []
    for j in range(n): a, b = D[j - 1], D[(j + 1) % n]; dx, dy = b[0] - a[0], b[1] - a[1]; d = math.hypot(dx, dy) or 1; NR.append((dy / d, -dx / d))
    if places.inside(Q, D[0][0] + NR[0][0] * .05, D[0][1] + NR[0][1] * .05): NR = [(-a, -b) for a, b in NR]
    # each kerb at its own height: two at one height show black
    B(ST['path'] if not DAY else '#d9cbb0').poly(grow(t + .35) if i != 'circuit' else [(x0 - t - .35, y0 - t - .35), (x1 + t + .35, y0 - t - .35), (x1 + t + .35, y1 + t + .35), (x0 - t - .35, y1 + t + .35)], .0, .035 + list(P.rooms).index(i) * .0008); B(f2).poly(Q, .03, .03); step = .8 if i not in ('office', 'draw', 'lounge') else .4
    a = x0
    while a < x1:
        b = y0
        while b < y1:
            sx, sy = (step, step) if step > .5 else (step, 1.6)
            if all(inside(Q, a + u * sx, b + v * sy) for u in (.1, .9) for v in (.1, .9)) and ((round((a - x0) / step) + round((b - y0) / sy)) % 2 or step < .5): rect(mix(f1, '#ffffff', q.uniform(0, .04)), a + .03, b + .03, a + sx - .03, b + sy - .03, .06, .006)
            b += sy
        a += step
    dr = door_of(Q); H = lambda y: ST['lo'] + (ST['hi'] - ST['lo']) * max(0, min(1, (y1 - y) / (y1 - y0))) ** 1.5; O = grow(t); back = i in ('hall',)
    wc = ST['wall'] if not (TIM and i in ('office', 'break', 'lounge', 'data')) else '#a5643a'; Hh = (lambda y: H(y) * (1.9 if back else 1))
    for j in range(n):
        k = (j + 1) % n; mid = ((D[j][0] + D[k][0]) / 2, (D[j][1] + D[k][1]) / 2)
        if dr and math.dist(mid, dr) < .72: continue
        A, C, E, F = D[j], D[k], O[k], O[j]; ha, hc = Hh(A[1]), Hh(C[1]); V = [(*A, .03), (*C, .03), (*E, .0), (*F, .0), (*A, ha), (*C, hc), (*E, hc), (*F, ha)]; inn = mix(hue, wc, .35)
        B(inn).mesh([V[0], V[1], V[5], V[4]], [(0, 1, 2, 3), (3, 2, 1, 0)]); B(wc).mesh([V[2], V[3], V[7], V[6]], [(0, 1, 2, 3), (3, 2, 1, 0)])
        r = .0 if key != 'courts' else .16; M1, M2 = ((A[0] + F[0]) / 2, (A[1] + F[1]) / 2, ha + r), ((C[0] + E[0]) / 2, (C[1] + E[1]) / 2, hc + r); ex = .05; oa = lambda p_, q_, h: (p_[0] + (q_[0] - p_[0]) * -ex * 2, p_[1] + (q_[1] - p_[1]) * -ex * 2, h)
        B(ST['cap']).mesh([oa(A, F, ha), oa(C, E, hc), M2, M1, oa(F, A, ha), oa(E, C, hc)], [(0, 1, 2, 3), (3, 2, 5, 4), (3, 2, 1, 0), (4, 5, 2, 3)])
        if key == 'courts' and NR[j][1] < -.7 and j % 4 == 1 and i != 'hall': g_ = mix(hue, '#ffc56a', .45); B(g_, **lit(1.6)).box(mid[0], mid[1] + .03, .42, .3, .05, .52); B(ST['wall']).box(mid[0], mid[1] + .04, .36, .44, .07, .06)
        if key == 'courts' and j % 9 == 4 and NR[j][1] > -.3: box(ST['wall2'], mid[0] + NR[j][0] * (t + .12), mid[1] + NR[j][1] * (t + .12), 0, .34, .34, Hh(mid[1]) * .8); box(ST['cap'], mid[0] + NR[j][0] * (t + .12), mid[1] + NR[j][1] * (t + .12), Hh(mid[1]) * .8, .4, .4, .07)
        if TIM and j % 5 == 0: box('#8a5a34', mid[0] + NR[j][0] * t, mid[1] + NR[j][1] * t, 0, .13, .13, Hh(mid[1]) + .1)
    if key == 'rings': hedges([(a[0] + n_[0] * (t + .28), a[1] + n_[1] * (t + .28)) for a, n_ in zip(D, NR)] + [(D[0][0] + NR[0][0] * (t + .28), D[0][1] + NR[0][1] * (t + .28))], lambda c_: 1.25 if c_[1] < c[1] - (y1 - y0) * .2 else .62)
    if dr: B('#c98a4a' if not (DAY or TIM) else '#8a5a34' if DAY else '#7d7466').box(dr[0], dr[1], .05, 1.0, .5, .03); light(dr[0], dr[1] + (.3 if dr[1] > c[1] else -.3), 1.0, 14 if not DAY else 4, WARM, .15)
    fx, fy, fw, fh = fit(Q); area = abs(sum(Q[a - 1][0] * Q[a][1] - Q[a][0] * Q[a - 1][1] for a in range(len(Q)))) / 2; furnish(i, fx, fy, fw, fh, Q)
    e = 13 * area * ST['lamp'] * {'servers': .55, 'kernel': .7, 'factory': .6, 'hall': .25, 'exam': .6}.get(i, 1); lc = LAMP.get(i, WARM) if i != CHEAT else (1, .4, .36); e *= 1.5 if i == CHEAT else 1
    if i == CHEAT: light(c[0], c[1] - .4, 1.7, 45, (1, .16, .12), .5)
    if i != 'office' or 1: L_ = kit.glowpanel(c[0], c[1] + .2, 3.0, max(1.5, fw * .8), max(1.2, fh * .55), e * .62, lc); L_.visible_camera = False
    y1 > Y0 + .6 and y0 < Y0 + 37 and X0 < c[0] < X1 and LABELS.append((places.NAME[i], (x0 + x1) / 2, y1 + t + (.12 if not TIM else -.15 if y1 < Y0 + 15 else -.78), i in places.TRAIN and i not in ('kernel', 'draw') and T >= 100))


# ---- the ground ----
B(ST['ground'], .95).poly([(X0 - 30, Y0 - 30), (X1 + 30, Y0 - 30), (X1 + 30, Y1 + 30), (X0 - 30, Y1 + 30)], -.3, .28 if key != 'river' else .27)
for a, (Q, t, k) in enumerate(P.lawns):
    if t <= T and k != 'island': B(ST['lawn'], .95).poly(Q, -.02, .035 + a * .0007)
WAT = m.mat(ST['water'], .08); z = 0
for Q, t, k in P.water:
    if t > T: continue
    B(ST['water'], .1).poly(Q, -.02, .024 if k == 'river' else .026 if k == 'lake' else .06); E = dense(Q, .55)
    if k == 'river': E = [a for a in E if Y0 - 4 < a[1] < Y1 + 6 and X0 - 4 < a[0] < X1 + 4]
    oth = [W for W, t_, k_ in P.water if W is not Q and t_ <= T]
    for a in E:
        if near(*a) and not any(inside(W, *a) for W in oth) and q.random() < (.62 if TIM else 1): c = q.uniform(.55, 1); box(q.choice(('#7d8794', '#69727e', '#8f98a4')) if not TIM else q.choice(('#4a5560', '#3c464f', '#59636a')), a[0] + q.uniform(-.2, .2), a[1] + q.uniform(-.15, .15), -.02, q.uniform(.3, .6) * c, q.uniform(.25, .45) * c, q.uniform(.08, .18), q.uniform(0, 3))
WQ = [Q for Q, t, k in P.water if t <= T and k in ('river', 'lake')]; wet = lambda x, y: any(inside(Q, x, y) for Q in WQ)
GLOW = []   # what shines on the water: x, y where the light meets it, colour, strength, half width, how far down it reaches
glint = lambda x, y, col, n=9, w=.8, g=2.2, seed=1: GLOW.append((x, y, col, g, w * .5, n * .3))
def paint_water():
    """The river as one painted picture laid on the bed: deep, darker in the middle, thin bright ripples, and each light drawn down it, broken by them."""
    import numpy as np
    from PIL import Image, ImageDraw, ImageFilter
    k = 34 if HOME else 16; W_, H_ = round((X1 - X0) * k), round((Y1 - Y0) * k); M = Image.new('L', (W_, H_), 0); D = ImageDraw.Draw(M); [D.polygon([((a - X0) * k, (b - Y0) * k) for a, b in Q], fill=255) for Q in WQ]
    wet_ = np.asarray(M, float) / 255; deep = np.asarray(M.filter(ImageFilter.GaussianBlur(k * 1.5)), float) / 255; rr = np.random.default_rng(3); yy, xx = np.mgrid[0:H_, 0:W_]; X, Y = xx / k + X0, yy / k + Y0
    def noise(sx, sy): n = rr.random((max(2, int(H_ / k / sy)) + 2, max(2, int(W_ / k / sx)) + 2)) * 255; return np.asarray(Image.fromarray(n.astype('uint8')).resize((W_, H_), Image.BICUBIC), float) / 255
    n1, n2, n3 = noise(1.5, .15), noise(.7, .1), noise(5, 2.5); rip = np.clip((n1 * .6 + n2 * .4 - .5) * 3.4 + .5, 0, 1); spark = np.clip(noise(.34, .07) * noise(1.6, .5) * 2.2 - 1.02, 0, 1) * 3
    lin = lambda c: np.array(m.rgb(c)); C = np.zeros((H_, W_, 3)); a, b, c = lin('#1b5a74'), lin('#0a2438'), lin('#5fa6c0'); d = np.clip((deep - .5) * 2, 0, 1) ** .7
    C += a * (1 - d)[..., None] + b * d[..., None]; C *= (.72 + .5 * n3 + .1 * (rip - .5))[..., None]; C += c * (spark * .38)[..., None]
    for x, y, col, g, w, reach in GLOW:
        t = (Y - y) / reach; ww = w * (1 + 1.1 * np.clip(t, 0, 1)); f = np.exp(-((X - x + (n2 - .5) * .5 * np.clip(t, 0, 1)) / ww) ** 2) * np.exp(-2.1 * np.clip(t, 0, 9)) * np.clip((Y - y) * 6 + 1, 0, 1); v = g * .55 * f * (.18 + 1.1 * rip); C = C * (1 - .85 * np.clip(v * 1.5, 0, 1))[..., None] + lin(col) * v[..., None]
    if T >= P.rooms['machine'][1] and TIM:
        cx, cy = P.C; r_ = np.hypot(X - cx, (Y - cy - .2) * .95) - 4.05; f = .55 * np.exp(-np.clip(r_, 0, 99) / .55) + 1.25 * np.exp(-((X - cx) / 1.9) ** 4) * np.clip((Y - cy - 3) * 2, 0, 1) * np.exp(-np.clip(Y - cy - 4.2, 0, 99) / 3); g = np.clip(f * (.3 + .95 * rip), 0, 1.4); C = C * (1 - .92 * np.clip(g * 1.6, 0, 1))[..., None] + (lin('#f7861c') * (1 - np.clip(g - .3, 0, 1)[..., None]) + lin('#ffb347') * np.clip(g - .3, 0, 1)[..., None]) * g[..., None]
    s8 = lambda v: np.where(v <= .0031308, 12.92 * v, 1.055 * np.clip(v, 1e-6, 9) ** (1 / 2.4) - .055); A = (np.dstack([np.clip(s8(C), 0, 1), wet_]) * 255).astype('uint8'); fn = out + '.w.png'; Image.fromarray(A).save(fn)
    I = bpy.data.images.load(os.path.abspath(fn)); I.pack(); os.remove(fn); Mt = bpy.data.materials.new('w'); Mt.use_nodes = True; N, Lk = Mt.node_tree.nodes, Mt.node_tree.links; N.clear(); t = N.new('ShaderNodeTexImage'); t.image = I; e = N.new('ShaderNodeEmission'); e.inputs[1].default_value = .8; df = N.new('ShaderNodeBsdfDiffuse'); ad = N.new('ShaderNodeAddShader'); tr = N.new('ShaderNodeBsdfTransparent'); mx = N.new('ShaderNodeMixShader'); o = N.new('ShaderNodeOutputMaterial'); [Lk.new(*v) for v in ((t.outputs[0], e.inputs[0]), (t.outputs[0], df.inputs[0]), (e.outputs[0], ad.inputs[0]), (df.outputs[0], ad.inputs[1]), (t.outputs[1], mx.inputs[0]), (tr.outputs[0], mx.inputs[1]), (ad.outputs[0], mx.inputs[2]), (mx.outputs[0], o.inputs[0]))]
    me = bpy.data.meshes.new('w'); me.from_pydata([(X0, -Y1, .032), (X1, -Y1, .032), (X1, -Y0, .032), (X0, -Y0, .032)], [], [(0, 1, 2, 3)]); u = me.uv_layers.new(); [setattr(u.data[a], 'uv', c) for a, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1)))]; me.materials.append(Mt); ob = bpy.data.objects.new('w', me); ob.parent = kit.G['root']; S.collection.objects.link(ob)
for Q, t, k in P.lawns:
    if k == 'island' and t <= T:
        c = cen(Q); out_ = lambda e: [(c[0] + (a - c[0]) * e, c[1] + (b - c[1]) * e) for a, b in dense(Q, .4)]; B('#3f464c').poly(out_(1.05), -.02, .1); B('#7c776c').poly(out_(1.05), .08, .05); B(ST['lawn'] if T < 85 else ST['path'], .95).poly(out_(.97), .05, .085)
Z = .05
for L, w_, k in PATHS:
    col = ST['road'] if k == 'road' else ST['path']; L = [a for a in L]; Z += .0012
    if k != 'road' or key != 'courts': Q = ribbon(L, w_ + .22); n = len(L); [B(ST['kerb']).mesh([(*Q[j], Z - .012), (*Q[j + 1], Z - .012), (*Q[2 * n - 2 - j], Z - .012), (*Q[2 * n - 1 - j], Z - .012)], [(0, 1, 2, 3), (3, 2, 1, 0)]) for j in range(n - 1)]
    Q = ribbon(L, w_); n = len(L); [B(mix(col, '#000000', (j % 3) * .03) if k != 'road' else col).mesh([(*Q[j], Z), (*Q[j + 1], Z), (*Q[2 * n - 2 - j], Z), (*Q[2 * n - 1 - j], Z)], [(0, 1, 2, 3), (3, 2, 1, 0)]) for j in range(n - 1)]
    for e in (L[0], L[-1]): B(col).poly(places.ell(e[0], e[1], w_ / 2, n=16), Z - .01, .0105)
    run = 0
    for a, b in zip(L, L[1:]):
        run += math.dist(a, b)
        if run > (4.6 if HOME else 6) and k != 'road' and near(*b, 0): run = 0; d = math.dist(a, b); s_ = q.choice((-1, 1)); c = (b[0] - (b[1] - a[1]) / d * s_ * (w_ / 2 + .28), b[1] + (b[0] - a[0]) / d * s_ * (w_ / 2 + .28)); not any(inside(Q_, c[0] + u, c[1] + v) for Q_ in ROOMS.values() for u in (-.5, .5) for v in (-.5, .5)) and not any(math.dist(c, o[:2]) < o[2] / 2 for o in PTS) and lamppost(*c, 70)
        if run > 5 and k == 'road' and near(*b, 0): run = 0; d = math.dist(a, b); lamppost(b[0] - (b[1] - a[1]) / d * (w_ / 2 + .2), b[1] + (b[0] - a[0]) / d * (w_ / 2 + .2), 60)
for L, t in P.rail:
    if t <= T:
        for a, b in zip(L if len(L) > 3 else dense(L, .6)[:len(dense(L, .6)) // 2], (L if len(L) > 3 else dense(L, .6)[:len(dense(L, .6)) // 2])[1:]):
            if near(*a): d = math.dist(a, b); g = -math.atan2(b[1] - a[1], b[0] - a[0]); nx, ny = -(b[1] - a[1]) / d * .32, (b[0] - a[0]) / d * .32; [B('#a9adb4', .35, 0, .6).box((a[0] + b[0]) / 2 + s_ * nx, (a[1] + b[1]) / 2 + s_ * ny, .1, d + .05, .06, .04, g) for s_ in (-1, 1)]
for a, b, w_ in BR:
    for t in (.12, .88): x, y = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t; [(put(m.post, x + s_ * (w_ / 2 + .12), y, z=.1), glint(x + s_ * (w_ / 2 + .5), y + .2, '#ffc070', 7, .3, 1.8, int(y * 7) + s_)) for s_ in (-1, 1)]; light(x, y, 1.6, 70, (1, .74, .42), .1)
    d = math.dist(a, b); g = -math.atan2(b[1] - a[1], b[0] - a[0]); n = int(d / .28)
    for j in range(n): t = (j + .5) / n; B('#c2965e' if j % 2 else '#ae8450').box(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, .22, .25, w_ + .2, .06, g)
    nx, ny = -(b[1] - a[1]) / d, (b[0] - a[0]) / d
    for s_ in (-1, 1): B('#8a5a34').box((a[0] + b[0]) / 2 + s_ * nx * (w_ / 2 + .06), (a[1] + b[1]) / 2 + s_ * ny * (w_ / 2 + .06), .62, d, .07, .07, g); [B('#8a5a34').box(a[0] + (b[0] - a[0]) * j / 4 + s_ * nx * (w_ / 2 + .06), a[1] + (b[1] - a[1]) * j / 4 + s_ * ny * (w_ / 2 + .06), .1, .1, .1, .56) for j in range(5)]


# ---- the Machine, in the middle of each place ----
def the_machine():
    cx, cy = P.C; Q = P.rooms['machine'][0]; r = max(a[0] for a in Q) - cx; put(m.machine, cx, cy + .1, s=r / (3.5 if TIM else 4.4)); light(cx, cy + .1, 3.6, 5000 if TIM else 1500 if not DAY else 700, (1, .4, .1), .8); n = 11; LABELS.append(('the machine', cx, cy + r - (.35 if not TIM else -.35), False))
    for a in range(n):
        t = (a + .5) / n * math.tau + (.0 if key != 'courts' else .14); px, py = cx + r * .8 * math.cos(t), cy + .1 - r * .8 * math.sin(t); on = (a not in (3, 7) or T > 220) and not TIM; TIM or put(m.pylon, px, py, s=.85)
        TIM and a == 0 and [light(cx, cy + .3, 1.5, 500, (1, .5, .16), .5)]
        if on: box('#ffc27a', px, py, .83, .24, .24, .05, **lit(5)); B(OR, **lit(3)).box((px + cx) / 2, (py + cy + .1) / 2, .24, math.hypot(px - cx, py - cy - .1) - 1.2, .1, .03, math.atan2(-(cy + .1 - py), cx - px))
    if key == 'courts':  # a stone drum under the back half of a dome, its front cut away
        WALL, CAP = ST['wall'], '#c9b996'; n8 = len(Q); B('#2b2835').poly(Q, .03, .04); B('#4a4350').poly([(cx + (a - cx) * 1.13, cy + (b - cy) * 1.13) for a, b in Q], .0, .05)
        for a in range(n8):
            (ax, ay), (bx, by) = Q[a - 1], Q[a]; my = (ay + by) / 2; h = 1.5 if my < cy - .5 else .75 if abs(my - cy) <= .5 else .2; g = -math.atan2(by - ay, bx - ax); B(WALL).box((ax + bx) / 2, my, 0, math.dist((ax, ay), (bx, by)) + .3, .36, h, g); B(CAP).box((ax + bx) / 2, my, h, math.dist((ax, ay), (bx, by)) + .36, .44, .07, g)
            if my < cy - .5: B('#ffcf80', **lit(2)).box((ax + bx) / 2, my + .19, .45, .6, .05, .8, g)
        M, N, R0, z0, Hh = 18, 8, r * 1.03, 1.5, r * .82
        for a in range(M):
            V = [(cx + R0 * math.cos(b / N * 1.5708) * math.cos(t), cy - R0 * math.cos(b / N * 1.5708) * math.sin(t), z0 + Hh * math.sin(b / N * 1.5708)) for t in (a / M * math.pi, (a + 1) / M * math.pi) for b in range(N + 1)]; B('#5f86a0' if a % 2 else '#54778f').mesh(V, [(b, N + 1 + b, N + 2 + b, b + 1) for b in range(N)] + [(b + 1, N + 2 + b, N + 1 + b, b) for b in range(N)])
        for a in range(0, M + 1, 3):
            t = a / M * math.pi
            for b in range(N * 2): f = (b + .5) / N / 2 * 1.5708; box(CAP, cx + R0 * .985 * math.cos(f) * math.cos(t), cy - R0 * .985 * math.cos(f) * math.sin(t), z0 + Hh * math.sin(f) - .14, .2, .16, .42)
        put(lambda k: (k.cyl(0, 0, 0, .5, .16, CAP, n=12), k.cyl(0, 0, .16, .34, .6, m.mat('#ffcf80', .5, 5), n=12), k.cyl(0, 0, .76, .5, .5, ST['cap'], .05, n=12)), cx, cy, z=z0 + Hh - .1, key='lantern')
    elif key == 'river':  # a ring of timber ribs, bent in over the Machine like a boat on its keel
        B('#6b5a48').poly(places.ell(cx, cy, r), .06, .06); B('#8a7358').poly(places.ell(cx, cy, r * .86), .12, .01); [B(OR, **lit(5)).box(cx + r * k_ * math.cos(a / 60 * math.tau), cy + r * k_ * math.sin(a / 60 * math.tau), .125, .06, r * k_ * .108, .02, -a / 60 * math.tau) for k_ in (.6, .84) for a in range(60)]
        for sd in (-1, 1):   # two banks of cabinets, each cabled to the core
            for a, (dx, dy) in enumerate(((1.15, -2.45), (2.0, -1.75), (2.55, -.75), (2.65, .35), (2.3, 1.4))):
                put(m_cab, cx + sd * dx, cy + dy, z=.12, s=1.02); px, py = cx + sd * (dx - .3), cy + dy + .4; qx, qy = cx + sd * .85, cy + dy * .35 + .1
                put(lambda k, V=((px - cx, cy - py), ((px + qx) / 2 - cx, cy - (py + qy) / 2 - .16), (qx - cx, cy - qy)): [k.rod((*u, .22), (*v, .22), .075, '#15161b') for u, v in zip(V, V[1:])] + [k.rod((*u, .3), (*v, .3), .028, m.mat(OR, .5, 6)) for u, v in zip(V, V[1:])], cx, cy, key=('cable', sd, a))
        for sd in (-1, 1):   # and two thick ones that come up over the bridge from the server room
            for a in range(14): B('#15161b').box(cx + sd * .98, cy + 1.6 + a * .42, .24, .15, .44, .15); a % 3 == 0 and B(OR, **lit(5)).box(cx + sd * .98, cy + 1.6 + a * .42, .39, .16, .12, .02)
        B('#24262d').box(cx, cy + 2.35, .14, .82, 2.1, .34); B('#4a4d57').box(cx, cy + 2.35, .48, .7, 2.1, .03)   # what the rooms wrote goes in on a belt
        for a in range(4): B('#fff8e6', **lit(1.6)).box(cx + (a % 2 - .5) * .1, cy + 1.62 + a * .5, .52, .46, .34, .05, (a % 2 - .5) * .3)
        B('#15161b').box(cx, cy + 1.32, .12, 1.1, .34, .95); B('#ffb050', **lit(6)).box(cx, cy + 1.5, .5, .74, .03, .36)
    else:  # no walls at all: rings of pale stone in the middle of the maze, and a lit line out to every room
        for k_, z_, c in ((1.0, .05, '#77727c'), (.92, .09, '#5c5864'), (.62, .12, '#3a3742')): B(c).poly(places.ell(cx, cy, r * k_, n=64), .0, z_)
    if key == 'rings':
        for i, Q_ in ROOMS.items():
            if i in P.polar or i in ('tower', 'office'):
                c = cen(Q_); d = math.dist(c, (cx, cy))
                if d < 12 and i in places.TRAIN: t = math.atan2(-(c[1] - cy), c[0] - cx); B(OR, **lit(3)).box(cx + 4.7 * math.cos(t), cy - 4.7 * math.sin(t), .08, 1.5, .1, .03, t)
if T >= P.rooms['machine'][1]: the_machine()
elif TIM and T < 85:   # the island as it was found: a way across, one tree, a seat, and the ring marked out for what will stand here
    cx, cy = P.C; rect(ST['kerb'], 11.0, cy - 4.4, 12.6, cy + 4.5, .1, .036); [rect(mix(ST['path'], '#000000', .04 * (a % 3)), 11.1, cy - 4.4 + a * .5, 12.5, cy - 3.95 + a * .5, .1, .042) for a in range(18)]; tree(8.9, cy + .4, 1.5); put(m.bench, 9.3, cy + 1.6, z=.1); person(9.3, cy + 1.75, 'sit', 0, 'S', 'research', 3, z=.1); put(m.bush, 14.4, cy - 1.9, z=.1); put(m.bush, 13.9, cy + 2.4, z=.1); lamppost(13.2, cy + .2, 60); [B(OR, **lit(1.4)).box(cx + 3.6 * math.cos(a / 26 * math.tau), cy + 3.6 * math.sin(a / 26 * math.tau), .14, .1, .4, .025, -a / 26 * math.tau) for a in range(26) if abs(3.6 * math.cos(a / 26 * math.tau) - .4) > .9]
else:
    cx, cy = P.C; TIM or B('#6a5a48').poly(places.ell(cx, cy, 4.2), 0, .07); put(m.site, cx, cy + .2, s=.82 if TIM else 1.1, z=.12 * TIM); put(m.crane, cx + 2.2, cy - .6, s=.8 if TIM else 1, z=.12 * TIM)
for i, Q in ROOMS.items():
    if i not in ('machine', 'station') and any(near(*a, 0) for a in Q): room(i, Q)
if TIM:
    cx, cy = P.C; isl = cy + 4.5
    if T >= P.rooms['machine'][1]: light(cx, isl + .9, 1.3, 90, (1, .42, .12), .8)
    for i, col in (('office', '#d8b48a'), ('maze', '#9a8cf0'), ('grading', '#b8cce4')):
        if i in ROOMS:
            Q = ROOMS[i]; xs, bt = [b[0] for b in Q], max(b[1] for b in Q)
            for a in range(4): x = min(xs) + (max(xs) - min(xs)) * (a + .7) / 4.4; y = next((bt + y / 5 for y in range(24) if wet(x, bt + y / 5)), None); y and glint(x, y, col, 7, .5, .6)
# what is bought next: its own shape, marked out on the ground
for i, (Q, t) in P.rooms.items():
    if T < t <= T + (14 if T < 60 else 12) and i != 'machine' and near(*cen(Q)) and cen(Q)[1] < Y0 + 37:
        for a in dense(Q, .62): B(OR, **lit(2)).box(*a, .05, .34, .1, .03, 0)
        LABELS.append((places.NAME[i], *cen(Q), False))


# ---- everything that is not a room ----
def boat(k, L, W, col, deck='#c2965e'): k.box(0, 0, 0, L * .8, W, .34, col, .12); k.box(L * .36, 0, .02, L * .28, W * .72, .34, col, .14); k.box(-.05, 0, .32, L * .74, W * .8, .05, deck, .02)
def m_barge(k):
    boat(k, 5.0, 1.25, '#7a3226')
    for a in range(6): k.box(-1.5 + a * .5, .0, .36, .42, .8, .62, '#3d434c', .03) if a < 3 else None
    k.box(1.35, 0, .36, .8, .8, .5, '#e9e4da', .05); k.box(1.35, -.41, .5, .6, .02, .22, m.mat('#ffe2a4', .3, 2), 0)
def m_launch(k): boat(k, 3.2, 1.05, '#f0eadc'); k.box(-.1, 0, .36, 1.8, .8, .42, '#b0642c', .05); k.box(-.1, -.41, .46, 1.6, .02, .22, m.mat('#ffe2a4', .3, 2.5), 0); k.box(-.1, 0, .8, 2.1, 1.0, .06, '#f0eadc', .03); k.cyl(-.6, 0, .86, .12, .34, '#c9652c')
def m_tram(k):
    for x in (-1.55, 1.55): k.box(x, 0, .1, 2.9, .95, .3, '#33383f', .04); k.box(x, 0, .3, 2.95, 1.0, .5, '#c0501f', .1); k.box(x, 0, .78, 2.9, .96, .42, m.mat('#ffdf9e', .4, 1.7), .04); [k.box(x - 1.3 + a * .52, -.49, .78, .07, .02, .42, '#c0501f', 0) for a in range(6)]; k.box(x, 0, 1.18, 2.9, .92, .12, '#efe6d4', .06)
def m_gondola(k): k.rod((0, 0, 1.0), (0, 0, 1.5), .03, m.DARK); k.box(0, 0, 0, 1.0, .85, .3, '#c0501f', .1); k.box(0, 0, .28, .94, .8, .42, m.mat('#ffe2a4', .4, 2.6), .06); k.box(0, 0, .7, 1.0, .85, .2, '#c0501f', .08); [k.box(a, -.42, .28, .06, .02, .42, '#c0501f', 0) for a in (-.45, 0, .45)]
def m_glass(k, w=5, d=3, done=1.0):
    F = '#e8ece8'; g = m.mat('#a9e0c8', .2, .5); n = 5; k.box(0, 0, 0, w, d, .14, '#8f877a', .02)
    for a in range(n + 1): x = -w / 2 + a * w / n; [k.box(x, y, .1, .07, .07, .95, F, .01) for y in (-d / 2, d / 2)]; a / n <= done and [k.rod((x, s * d / 2, 1.05), (x, 0, 1.6), .035, F) for s in (-1, 1)]
    k.box(0, 0, 1.58, w * done, .08, .08, F, .01); [k.box(0, s * d / 2, 1.0, w, .07, .07, F, .01) for s in (-1, 1)]
    for a in range(9): k.ball(-w / 2 + .5 + a * (w - 1) / 8, (.7, -.5)[a % 2], .45, .34, m.mat(m.LEAF[a % 5], kind='leaf'), (1, .9, 1.1))
    if done < 1: k.box(-w * .3, -d * .3, .1, .5, .4, .3, m.W3, .01)
def m_church(k): k.box(0, .4, 0, 2.0, 3.0, 1.4, '#cdb99c', .02); m.gable(k, 0, .4, 1.4, 2.0, 3.0, 1.0, '#5a5f6b', side=True); k.box(0, -1.2, 0, 1.1, 1.1, 2.5, '#c2ab8a', .02); k.cyl(0, -1.2, 2.5, .78, 1.7, '#5a5f6b', .02, n=4, rot=(0, 0, .7854)); k.box(0, -1.77, 1.6, .34, .03, .5, m.mat('#ffdf9e', .5, 2), 0)
def m_stage(k): k.box(0, 0, 0, 3.2, 2.4, .25, '#8f8a90', .04); [k.box(x, y, .25, .16, .16, 1.5, '#b07a48', .02) for x in (-1.3, 1.3) for y in (-.9, .9)]; m.gable(k, 0, 0, 1.75, 2.9, 2.0, .55, '#6b5a78', side=True); k.box(0, .9, .25, 2.4, .08, .9, '#b07a48', .02)
def m_bell(k): k.box(0, 0, 0, 1.4, 1.4, 3.2, ST['wall'], .03); k.box(0, 0, 3.2, 1.6, 1.6, .12, ST['cap'], .02); [k.box(x, y, 3.32, .2, .2, .9, ST['wall'], .02) for x in (-.55, .55) for y in (-.55, .55)]; k.ball(0, 0, 3.7, .32, '#c0914e', (1, 1, 1.1)); k.cyl(0, 0, 4.2, 1.1, 1.0, ST['cap'], .03, n=4, rot=(0, 0, .7854))
for n, *a, t in P.marks:
    if t > T or not (n == 'cable' or near(a[0], a[1], 6) or near(a[0] + a[2], a[1], 1)): continue
    x, y, w_, h_ = a
    if n == 'tram': put(m_tram, x, y); light(x, y + .9, .8, 40, WARM, .3)
    elif n == 'barge': put(m_barge, x, y); [T >= 90 and robot( x + .15 + b * .5, y, 'stand', 0, 'E', 'awake' if T > 160 else 'blank', z=.36) for b in range(2)]; light(x + 1.4, y + .9, .9, 26, WARM, .2); [glint(x + 1.1 + b * .3, y + .75, '#ffc070', 5, .3, 1.6, b) for b in range(2)]
    elif n == 'launch': put(m_launch, x, y); person(x + 1.15, y, 'stand', 0, 'E', 'town', 1, z=.36); light(x, y + .9, .9, 26, WARM, .2); [glint(x - .7 + b * .45, y + .65, '#ffd08a', 6, .32, 1.8, b + 5) for b in range(4)]
    elif n == 'boats': [put(m_launch, x + dx, y + dy, s=.6) for dx, dy in ((0, 0), (.4, 1.6), (2.2, 5), (3, -3))]
    elif n == 'light': put(m.tower, x, y, s=1.2); light(x, y + 1, 4, 300, WARM)
    elif n == 'quay': rect('#8a6844' if TIM else '#6e655a', x, y, x + w_, y + h_, 0, .2); TIM and [rect('#a07c52' if b % 2 else '#94714a', x + b * .4, y + .03, x + b * .4 + .36, y + h_ - .03, .2, .02) for b in range(int(w_ / .4))]; [box('#6d4930', x + b * w_ / 5, y + (0 if h_ < w_ else b * h_ / 5), 0, .16, .16, .55) for b in range(6)]; [put(m.crate, x + .7 + b * .8, y + .8) for b in range(3)]; person(x + w_ - .9, y + .8, 'stand', 0, 'N', 'town', 1); [light(b, y + h_ - .2, 1.5, 60, WARM, .12) for b in (x + .4, x + w_ - .3)]; T >= 78 and w_ > 10 and [robot( x + w_ - 3.4 + b * .62, y + .55, 'stand' if b else 'walk', 2, 'E', 'awake' if T > 160 else 'blank', z=.2) for b in range(5)]
    elif n == 'stage': put(m_stage, x + w_ / 2, y + h_ / 2); light(x + w_ / 2, y + h_ + .3, 1.2, 60, WARM)
    elif n == 'cable':
        L = h_ - y; box('#d9d4ca', x, (y + h_) / 2, 2.9, .05, L, .05)
        for f in ((.12, .42, .7, .94) if L < 40 else (.1, .33, .55, .8)): gx, gy = x, y + L * f; near(gx, gy) and (put(m_gondola, gx, gy, z=1.4), light(gx, gy + .5, 1.3, 30, WARM, .2))
        for b in range(1, int(L / 13)): yy = y + b * L / int(L / 13); near(x, yy) and not any(inside(Q, x, yy) for Q in ROOMS.values()) and put(lambda k: (k.box(0, 0, 0, .24, .24, 2.9, '#8f98a4', .02), k.box(0, 0, 2.85, 1.0, .14, .12, '#8f98a4', .02)), x, yy, key='mast')
    elif n == 'glasshouse':
        put(m_glass, x + w_ / 2, y + h_ / 2, w_, h_, .55 if T < 100 else 1.0); [robot( x + w_ * b, y + h_ + .5, k_, f_, wy, 'blank') for b, k_, f_, wy in ((.1, 'carry', 2, 'N'), (.5, 'lean', 0, 'N'), (.95, 'walk', 3, 'W'))]
    elif n == 'gate':
        for b in (x - .1, x + w_ + .1): box(ST['wall'], b, y + h_ / 2 - .6, 0, .9, 1.2, 2.3); kit.B(ST['cap']).mesh([(b - .6, y + h_ / 2 - 1.35, 2.3), (b + .6, y + h_ / 2 - 1.35, 2.3), (b + .6, y + h_ / 2 + .15, 2.3), (b - .6, y + h_ / 2 + .15, 2.3), (b, y + h_ / 2 - .6, 3.4)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)]); box('#ffcf80', b, y + h_ / 2 + .02, 1.3, .3, .05, .5, **lit(2.4))
        light(x + w_ / 2, y + h_ / 2, 1.4, 90, WARM, .2)
    elif n == 'cafe':   # a roof over the coffee cart's tables, by robots: half on at first, people under it once it is done
        done = 1 if T > 100 else .5; [box('#b07a48', x + a * w_ / 3, b, 0, .14, .14, 1.15) for a in range(4) for b in (y + .1, y + h_)]; [box('#d0b48a', x + a * w_ / 9, y + h_ / 2, 1.15, .1, h_ + .2, .06) for a in range(10)]; [box('#4e6e62' if a % 2 else '#d8d0bc', x + (a + .5) * w_ / 10, y + .1 + h_ * .22, 1.2, w_ / 10, h_ * .5, .04) for a in range(int(10 * done))]
        put(m.cart, x + w_ + .5, y + 1.7, s=.85); [put(m.round_table, x + .9 + a * 1.5, y + h_ - .2, s=.62) for a in range(3 if done == 1 else 1)]; light(x + w_ / 2, y + h_, 1.0, 40, WARM, .3)
        if done < 1: robot(x + w_ - .5, y + h_ + .35, 'carry', 2, 'W', 'blank'); robot(x + 2.7, y + h_ + .35, 'lean', 0, 'N', 'blank')
        else: [person(x + .5 + a * 1.5, y + h_ + .1, 'sit' if a else 'mug', 0, 'S', wh, a) for a, wh in enumerate(('curator', 'research', 'grader'))]
    elif n == 'stop': rect('#8a7a68', x, y, x + w_, y + h_, 0, .12); box('#46505b', x + w_ / 2, y + .15, .1, w_, .08, 1.0); box('#5b6672', x + w_ / 2, y + .4, 1.1, w_ + .3, .9, .07); [person(x + .6 + b * .9, y + .55, 'stand', 0, wy, wh, b) for b, wy, wh in ((0, 'S', 'town'), (1, 'E', 'grader'), (2, 'N', 'research'))]
    elif n == 'bell': put(m_bell, x, y)
    elif n == 'hedgemaze':
        for ln in range(0, 6): k_ = ln * .85; Q = places.rrect(x + k_, y + k_, w_ - 2 * k_, h_ - 2 * k_) if w_ > 2 * k_ + 1 else None; Q and [put(hedge, *c, key='hedge', rot=0 if abs(c[1] - y - k_) < .01 or abs(c[1] - y - h_ + k_) < .01 else math.pi / 2) for c in dense(Q, .85) if q.random() < .93]
    elif n == 'hedgering':
        for r_ in (27.6, 20.0, 19.2):
            hedges([(P.C[0] + r_ * math.cos(math.radians(b)), P.C[1] - r_ * math.sin(math.radians(b))) for b in range(0, 361, 2)], .8)
if key == 'rings':   # the maze: hedges beside every round walk, open where a way goes through
    for r_ in (12.95, 11.75):
        L = [(P.C[0] + r_ * math.cos(math.radians(b)), P.C[1] - r_ * math.sin(math.radians(b))) for b in range(0, 361, 2)]; run = []
        for c in L + [None]:
            if c and not any(inside(Q, c[0] + u, c[1] + v) for Q in ROOMS.values() for u in (-.5, .5) for v in (-.5, .5)): run.append(c)
            else: len(run) > 1 and hedges(run, .7); run = []
    for r_, a0, a1 in ((14.6, 55, 78), (14.6, 108, 128), (16.2, 60, 128), (17.7, 66, 126), (14.4, 284, 322), (17.9, 284, 322)): hedges([(P.C[0] + r_ * math.cos(math.radians(b)), P.C[1] - r_ * math.sin(math.radians(b))) for b in range(a0, a1 + 1, 2)], .8)
if key == 'courts':
    tree(11.7, 16.6, 1.7); put(m.bench, 9.3, 17.8); put(m.bench, 14.0, 15.2); put(m.picnic, 13.2, 23.4); put(m.cart, 16.6, 29.3); [tree(*a) for a in ((11.9, 29.9, 1.2),)]
if key == 'river':
    put(m.bench, 10.4, 28.7, s=.9); tree(13.2, 28.5, 1.35); tree(9.0, 28.2, .9); [tree(*a) for a in ((15.4, 23.2, .8), (22.6, 24.7, .9), (.2, 12.0, .8), (23.0, 5.2, .9))]
    if T < 80 or 'games' not in ROOMS:   # the kitchen garden, until Games
        for a in range(4): rect('#4a3626', 1.0 + a * 1.1, 20.7, 1.75 + a * 1.1, 23.9, .03, .08); [put(lambda k, c=c: k.ball(0, 0, .16, .2, m.mat(c, kind='leaf'), (1, 1, .9)), 1.38 + a * 1.1, 21.0 + b * .52, key=('veg', a % 3)) for c in [('#5a8a3e', '#7d9a48', '#3f7a52')[a % 3]] for b in range(6)]
        person(5.3, 22.6, 'lean', 0, 'W', 'curator', 2); put(m.crate, 5.2, 23.7, s=.8)
    if 'arc' not in ROOMS:   # the picnic meadow, until Abstraction
        [box(rt_, 17.6 + (a * 1.37) % 4.7, 26.2 + (a * .83) % 3.6, .03, .1, .1, .16) for a in range(46) for rt_ in [('#e8e0f0', '#e0c860', '#b8a0d8')[a % 3]]]; put(m.picnic, 19.9, 27.7); person(18.9, 27.9, 'sit', 0, 'E', 'research', 1); person(20.9, 28.0, 'sit', 0, 'W', 'grader', 3)
    if T == 90: put(lambda k: (k.box(0, 0, 0, .14, .14, 1.0, '#8a5a34', .02), k.box(0, -.08, .78, 1.6, .08, .42, '#d9b98a', .03)), 7.1, 37.3); light(7.1, 37.9, 1.3, 40, (1, .6, .3), .1)
if key == 'rings': put(m.bench, 8.4, 5.9); put(m.bench, 13.6, 5.6); [tree(*a) for a in ((3.4, 5.2, 1.3), (6.6, 3.6, 1.0), (15.8, 3.4, 1.15), (20.6, 31.6, 1.2), (13.2, 36.2, 1.0))]
h_old = m.GLASS
for x, y, n, on in P.houses(T):
    if TIM and HOME and Y0 - 1 < y < 5: on = not (T > 150 and (4 < x < 7 or 15 < x < 18))
    if near(x, y): m.GLASS = ('#ffd890', .5, 2.4 if not DAY else 1.6) if on else ('#14161b', .3, 0); put(m.house, x, y, n, key=('house', n, on)); on and q.random() < (1 if HOME else .5) and light(x, y + 1.3, .6, 22 if not DAY else 5, WARM, .3)
m.GLASS = h_old
for n, x, y, t in P.big:
    if t <= T and near(x, y): put({'school': m.school, 'clinic': m.clinic, 'shop': m.shop, 'church': m_church}[n], x, y); light(x, y + 1.6, .8, 50 if not DAY else 8, WARM, .3)
# the wild wood: thick at the edges of the world, never on a path, a wall or a name
taken = [b[1:3] for b in P.big] + [h[:2] for h in P.houses(T)] + [(a[0] + (a[2] - a[0] if n == 'cable' else a[2] / 2), a[1] + a[3] / 2) for n, *a, t in P.marks if n not in ('cable', 'hedgering')]; W = [Q for Q, t, *_ in P.water] + [Q for Q, t, *_ in P.lawns if t <= T] + list(ROOMS.values()) + [Q for Q, t in P.rooms.values() if t < T + 14] + ([places.ell(*P.C, 5.6)]); got = []; rt = random.Random(12); rails = [c for L, t in P.rail for c in smooth(L, 1.5)]
for _ in range(9000 if not HOME else 2600):
    x, y = rt.uniform(X0 - 2, X1 + 2), rt.uniform(Y0 - 1, Y1 + 4); dn = math.sin(x * .31 + 1) + math.sin(y * .27 + x * .13) + (0 if HOME else 1.3 * max(abs(x - (X0 + X1) / 2) / (X1 - X0) * 2, 0) ** 2)
    if dn < (.1 if not HOME else .3) or any(math.dist((x, y), c) < (1.45 if not HOME else 1.9) for c in got) or any(math.dist((x, y), c) < 2.6 for c in taken) or any(math.dist((x, y), c) < 1.3 for c in rails) or any(math.dist((x, y), c[:2]) < c[2] / 2 + 1.0 for c in PTS) or any(inside(Q, x + u, y + v) for Q in W for u in (-1.2, 0, 1.2) for v in (-1.0, 0, 1.0, 2.2)): continue
    got.append((x, y)); tree(x, y, rt.uniform(.95, 1.45)) if rt.random() < .82 else put(m.bush, x, y, s=1.2)
# people and robots on the paths: papers to grading, robots from the shed, staff from the stop
ROB = [L for (L, w_, k), (L0, w0, t0, k0) in zip(PATHS, [a for a in P.paths if a[2] <= T]) if t0 >= 78 and k == 'stone']; used = []
for L, w_, k in PATHS:
    run = rt.uniform(0, 3); town = k == 'road'
    for a, b in zip(L, L[1:]):
        run += math.dist(a, b)
        if run < ((4.2 if T > 60 else 7.5) if HOME else 7) or not near(*b, -.4) or any(math.dist(b, u) < 1.1 for u in used) or any(inside(Q, *b) for Q in ROOMS.values()) or (key == 'courts' and town and 1 < b[1] < 5): continue
        run = rt.uniform(0, 2); used.append(b); g = math.degrees(math.atan2(-(b[1] - a[1]), b[0] - a[0])) % 360; way = ('E', 'NE', 'N', 'NW', 'W', 'SW', 'S', 'SE')[round(g / 45) % 8]; f = rt.randrange(8)
        if T >= 85 and L in ROB and not town: robot( *b, 'walk', f, way, 'awake' if T > 160 and rt.random() < .6 else 'blank')
        elif town: person(*b, 'walk', f, way, 'town', rt.randrange(4))
        else: person(*b, 'carry' if rt.random() < .55 else 'walk', f, way, rt.choice(('research', 'grader', 'research', 'curator', 'engineer')), rt.randrange(4))
for x, y, k, wy, who in dict(courts=((9.6, 17.95, 'sit', 'S', 'research'), (10.3, 15.6, 'talk', 'E', 'curator'), (11.0, 15.7, 'stand', 'W', 'grader'), (13.0, 24.4, 'sit', 'S', 'grader'), (16.9, 25.6, 'stand', 'E', 'research'), (16.6, 30.3, 'mug', 'S', 'curator'), (17.4, 30.4, 'talk', 'SE', 'ines')),
        river=((10.4, 28.85, 'sit', 'S', 'curator'), (12.0, 23.6, 'carry', 'N', 'research'), (12.6, 24.6, 'walk', 'N', 'grader'), (11.9, 13.5, 'carry', 'N', 'research'), (12.6, 14.3, 'walk', 'N', 'engineer'), (12.0, 25.6, 'carry', 'N', 'engineer'), (13.4, 12.4, 'carry', 'E', 'curator'), (8.2, 12.3, 'carry', 'W', 'grader'), (4.5, 10.8, 'walk', 'W', 'grader'), (15.4, 5.4, 'walk', 'N', 'ines'), (15.4, 8.4, 'walk', 'N', 'research')), rings=((8.4, 6.05, 'sit', 'S', 'research'), (13.6, 5.75, 'sit', 'S', 'curator'), (11.4, 5.7, 'talk', 'E', 'grader'), (12.1, 5.8, 'stand', 'W', 'ines')))[key]: person(x, y, k, 0, wy, who, rt.randrange(4)); TIM and wy == 'S' and k == 'carry' and [box('#f4ecd8', x + dict(E=.24, W=-.24).get(wy, 0), y + (.26 if wy == 'S' else .04), .5 + b * .05, .3, .24, .04, 0, **lit(.5)) for b in range(3)]


# ---- the picture ----
def finish():
    TIM and paint_water()
    from PIL import Image, ImageDraw, ImageFont
    kit.flush(); cam = kit.G['cam']; W_, H_ = X1 - X0, Y1 - Y0; ppt = (33.62 if HOME else 1500 / H_) * scale; S.render.resolution_x, S.render.resolution_y = round(W_ * ppt), round(H_ * ppt); cam.data.ortho_scale = max(W_, H_)
    cam.location = Vector(((X0 + X1) / 2, -(Y0 + Y1) / 2 * kit.S2, 0)) + Euler(cam.rotation_euler).to_matrix() @ Vector((0, 0, 150)); raw = out + '.raw.png'; S.render.filepath = raw; bpy.ops.render.render(write_still=True); kit.finish(raw, out, .36 if TIM else .5, 0 if HOME else .3); os.remove(raw); im = Image.open(out).convert('RGB'); F = lambda s: ImageFont.truetype('/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Medium.ttf', s)
    if HOME:
        import json
        k = 33.62; im.resize((round(W_ * k), round(H_ * k)), Image.LANCZOS).save(out + '.base.png'); json.dump([(t, (x - X0) * k, (y - Y0) * k, bool(b)) for t, x, y, b in LABELS], open(out + '.json', 'w')); dress.home(out, out, T); return
    if HOME: k = 33.62; im = im.resize((round(W_ * k), round(H_ * k)), Image.LANCZOS); full = Image.new('RGB', (780, 1688), '#0b0c10'); full.paste(im, (0, 304)); top, size = 304, 22
    else: k = ppt; full, top, size = im, 0, 13
    D = ImageDraw.Draw(full, 'RGBA'); f = F(size)
    for t, x, y, bar in LABELS:
        tw = f.getlength(t); a = max(8, min(full.width - tw - 8, (x - X0) * k - tw / 2)); b = top + (y - Y0) * k; s = size * .72; D.rounded_rectangle((a - 7, b - s, a + tw + 6, b + s), 4, fill=(14, 15, 19, 200)); bar and D.rectangle((a - 9, b - s, a - 5, b + s), fill=(237, 115, 31, 255)); D.text((a, b), t, font=f, fill='#f0ece2', anchor='lm')
    if HOME:
        G = Image.open(os.path.join(ROOT, 'tests/golden/%s.png' % ('save12m' if T < 60 else 'save200m'))).convert('RGB'); full.paste(G.crop((0, 0, 780, 304)), (0, 0)); sh = Image.new('L', (1, 1688)); [sh.putpixel((0, y), int(225 * max(0, min(1, (y - 1572) / 80)))) for y in range(1688)]; full.paste(Image.new('RGB', full.size, '#0b0c10'), (0, 0), sh.resize(full.size))
        for x0, y0, x1, y1 in ((36, 1596, 300, 1652), (316, 1596, 464 if T < 60 else 432, 1652), (484, 1568, 740, 1656)): M = Image.new('L', (x1 - x0, y1 - y0), 0); ImageDraw.Draw(M).rounded_rectangle((0, 0, x1 - x0 - 1, y1 - y0 - 1), 14, fill=255); full.paste(G.crop((x0, y0, x1, y1)), (x0, y0), M)
    full.save(out, quality=82, optimize=True, progressive=True); print('wrote', out, full.size, os.path.getsize(out) // 1024, 'KB', flush=True)
finish()
