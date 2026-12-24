"""The whole place as a university, two ways, and how it grows. Same plan as docs/design/CAMPUS.md: one straight walk from the road past
the office, the Machine and the training rooms to a station; the town and the city beyond the railway.

  blend/bin/python tools/art/concept/campus.py out.jpg old|new [stage 1-4] [px a tile] [samples]

old: a college of stone ranges round courts, slate roofs, a dome over the Machine, a chapel for the hall where robots wake.
new: long low halls of concrete and timber under roof gardens, wide steps, a glass atrium for the Machine.
Every room is open from above and lit inside in both: rooms are what the player taps."""
import json, math, os, random, sys
import kit
from kit import put, box, rect, light, person, B
import models as m, parts as p, works

out, STYLE = sys.argv[1], sys.argv[2]; STAGE = int(sys.argv[3]) if len(sys.argv) > 3 else 4; ppt = float(sys.argv[4]) if len(sys.argv) > 4 else 13.9
kit.start(samples=int(sys.argv[5]) if len(sys.argv) > 5 else 64, cheap=True, sky=.15, moon=1.25); OLD = STYLE == 'old'; q = random.Random(11)
Z = json.load(open(os.path.join(kit.HERE, '../../../src/study/near.json'))); R = {r['id']: r for r in Z['rooms']}
lit = lambda g=3: dict(rough=.5, glow=g)
if OLD: WALL, WALL2, CAP, ROOF, ROOF2, TRIM = '#a39378', '#85775f', '#c4b594', '#4b5564', '#3b4452', '#c9bfa6'
else: WALL, WALL2, CAP, ROOF, ROOF2, TRIM = '#85878b', '#6c6e73', '#a9abae', '#5a5d63', '#4b4e54', '#a67a52'
MEADOW, LAWN, STONE, KERB, EARTH = '#173322', '#2a5235', '#5a5148', '#3a342e', '#4a3c2e'
FLOOR = {'wood': ('#5a3e2b', '#4a3323'), 'lab': ('#3a3637', '#302d2e'), 'slate': ('#353d46', '#2c333b'), 'checker': ('#553e2f', '#33241b'), 'raised': ('#2b394a', '#1b2530'), 'carpet': ('#443441', '#32252f'), 'concrete': ('#3d3b38', '#2d2b29'), 'teal': ('#2c4f50', '#213c3d'), 'dark': ('#2b2835', '#1a1821')}
FN = {'desk_n': (m.desk_n,), 'desk_s': (m.desk_s,), 'chair_n': (m.chair, -1), 'chair_s': (m.chair, 1), 'stool': (m.stool,), 'shelf_books': (m.shelf,), 'shelf_mazes': (m.shelf, 2.2, 'mazes'), 'maze_table': (m.maze_own,), 'board': (m.board,), 'plant': (m.plant,), 'plant2': (m.plant, .75, 4),
      'lamp': (m.lamp,), 'crate': (m.crate,), 'easel': (m.easel,), 'blocks': (m.blocks,), 'sofa': (m.sofa,), 'counter': (m.counter,), 'round_table': (m.round_table,), 'rack': (m.rack,), 'tray': (m.tray,), 'pigeon': (m.pigeon,), 'papers': (m.papers,), 'fridge': (m.fridge,), 'bin': (m.bin_,), 'rug': (m.rug,),
      'cabinet': (m.cabinet,), 'generator': (m.generator,), 'chiller': (m.chiller,), 'machine': (m.machine,)}
OWN = {'sort': (m.parcels,), 'arith': (m.frame_own,), 'tower': (m.tower_own,), 'circuit': (m.chip_own,), 'fold': (m.fold_own,), 'draw': (m.draw_own,), 'kernel': (m.kernel_own,), 'code': (m.bugboard,), 'arc': (m.arc_table,), 'games': (m.game_table,)}   # what tells each room from the next
TRAIN = ('maze', 'sort', 'arith', 'tower', 'circuit', 'fold', 'draw', 'kernel', 'code', 'arc', 'games')
WX = -1.2  # the walk's middle
DARKC = '#3a3e46'

# ---- the plan: where each room stands (tiles), and from which stage ----
PLAN = {'office': (0, 1.6, 1), 'maze': (5.1, 0, 2), 'sort': (13.8, 1, 2), 'grading': (0, 11.6, 2), 'break': (7.5, 11.6, 2), 'servers': (13.6, 11.6, 3),
        'arith': (0, 29.6, 3), 'tower': (5.7, 28.8, 3), 'circuit': (11.8, 29.6, 3), 'fold': (0, 40.2, 3), 'draw': (7.7, 40.2, 3), 'kernel': (13, 40.2, 3),
        'code': (-9.4, 18, 3), 'arc': (-16.2, 17.6, 4), 'games': (24.6, 1, 4), 'data': (24.4, 16.6, 3), 'lounge': (25, 24.2, 4), 'evals': (-5.1, -11.4, 1), 'power': (-12.6, 45, 3), 'cooling': (-19.4, 45, 3)}
HALL = (5, 22.7, 4.5)                      # the Machine: middle and radius
WAKE = (2.2, 49.8, 8, 10.4)                # the hall where robots wake
FACT = (13, 52.6, 17.5, 8.6)               # the factory
RAIL = 66.8; TOWN = 69.6; have = lambda i: PLAN[i][2] <= STAGE
busy = []                                   # ground that is taken: no tree stands there
def take(x0, y0, x1, y1, pad=1.2): busy.append((x0 - pad, y0 - pad - 1.2, x1 + pad, y1 + pad))

# ---- small builders ----
def wall(x0, y0, x1, y1, h, t=.3, col=None, cap=True, z=0):
    L = math.hypot(x1 - x0, y1 - y0); r = math.atan2(-(y1 - y0), x1 - x0); cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; B(col or WALL).box(cx, cy, z, L + t, t, h, r)
    if cap: B(CAP).box(cx, cy, z + h, L + t + .06, t + .08, .07, r)
def roof(x0, y0, x1, y1, ze, zr, col=None, ns=False):
    """A pitched roof over a rectangle; its ridge runs east to west, or north to south for `ns`."""
    if ns: xm = (x0 + x1) / 2; V = [(x0, y0, ze), (x1, y0, ze), (x1, y1, ze), (x0, y1, ze), (xm, y0, zr), (xm, y1, zr)]; F = [(0, 4, 5, 3), (1, 2, 5, 4), (0, 1, 4), (2, 3, 5), (0, 3, 2, 1)]
    else: ym = (y0 + y1) / 2; V = [(x0, y0, ze), (x1, y0, ze), (x1, y1, ze), (x0, y1, ze), (x0, ym, zr), (x1, ym, zr)]; F = [(3, 2, 5, 4), (1, 0, 4, 5), (0, 3, 4), (2, 1, 5), (0, 1, 2, 3)]
    B(col or ROOF).mesh(V, F)
def leanto(x0, y0, x1, y1, z0, z1, col=None): B(col or ROOF).mesh([(x0, y0, z0), (x1, y0, z0), (x1, y1, z1), (x0, y1, z1), (x0, y0, z0 - .12), (x1, y0, z0 - .12), (x1, y1, z1 - .12), (x0, y1, z1 - .12)], [(0, 1, 2, 3), (7, 6, 5, 4), (3, 2, 6, 7), (0, 3, 7, 4), (1, 5, 6, 2), (0, 4, 5, 1)])
def pyramid(x, y, w, z, h, col=None): a = w / 2; B(col or ROOF).mesh([(x - a, y - a, z), (x + a, y - a, z), (x + a, y + a, z), (x - a, y + a, z), (x, y, z + h)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)])
def turret(x, y, h=2.9, w=1.1): box(WALL2, x, y, 0, w, w, h); box(CAP, x, y, h, w + .14, w + .14, .08); pyramid(x, y, w + .1, h + .08, .9); box('#ffd890', x, y + w / 2 + .01, h - .8, .22, .03, .4, **lit(1.2))
def battlements(x0, y0, x1, y1, z, step=.5):
    n = max(1, int(math.hypot(x1 - x0, y1 - y0) / step))
    for i in range(0, n + 1, 2): t = i / n; box(CAP, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z, .22, .22, .2)
PZ = [0]
def path(pts, w, col=STONE, kerb=True, z=0):
    PZ[0] += .004; z += PZ[0]   # no two paths lie in one plane where they cross
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        L = math.hypot(x1 - x0, y1 - y0); r = math.atan2(-(y1 - y0), x1 - x0); cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; PZ[0] += .003; z += .003
        if kerb: B(KERB).box(cx, cy, z + .03, L + w, w + .2, .012, r)
        B(col).box(cx, cy, z + .03, L + w, w, .02, r)
def lampost(x, y, w=110): put(m.post, x, y); light(x, y + .32, 1.7, w, (1, .8, .52), .1)
def tree(x, y, s=None): put(m.tree, x, y, *q.choice(((1, 1.0), (6, .85), (11, 1.15), (23, .7))), s=s or q.uniform(1.25, 1.65))
def windows(x0, x1, y, z, n, w=.3, h=.6, p=.7, g=1.1):
    for i in range(n):
        if q.random() < p: box('#ffd890', x0 + (x1 - x0) * (i + .5) / n, y, z, w, .04, h, **lit(g))

# ---- a room: its floor, its low walls, its own furniture from the game's plan, its light, somebody in it ----
def room(i):
    r = R[i]; X, Y, _ = PLAN[i]; w, h = r['w'], r['h']; f1, f2 = FLOOR[r['floor']]; take(X, Y, X + w, Y + h); bh = 1.75 if OLD else 1.5
    rect(STONE, X - .7, Y - .6, X + w + .7, Y + h + .8, 0, .03); rect(f2, X, Y, X + w, Y + h, .03, .03)
    if r['floor'] in ('checker', 'teal', 'dark', 'slate'):
        for a in range(int(w)):
            for b in range(int(h)):
                if (a + b) % 2: rect(f1, X + a, Y + b, X + a + 1, Y + b + 1, .06, .005)
    else:
        for a in range(int(w / .8)): rect(f1, X + a * .8 + .05, Y + .05, X + a * .8 + (.4 if r['floor'] == 'wood' else .72), Y + h - .05, .06, .005)
    wall(X, Y - .15, X + w, Y - .15, bh)
    if not OLD:
        for a in range(int(w / .35)): box(TRIM, X + .2 + a * .35, Y + .02, .15, .1, .06, bh - .25)
    for sx in (X - .15, X + w + .15): wall(sx, Y, sx, Y + h * .45, 1.0); wall(sx, Y + h * .45, sx, Y + h, .5)
    dx = X + r.get('dx', w / 2) if r.get('door', 's') == 's' else None; front = (WALL, .26) if OLD else ('#34474d', .34)
    for a, b in (((X, dx - .7), (dx + .7, X + w)) if dx else ((X, X + w),)): wall(a, Y + h + .15, b, Y + h + .15, front[1], col=front[0], cap=OLD)
    for n, px, py, *s in r['props']:
        if n == 'machine' or (i in OWN and n in ('round_table', 'blocks', 'easel', 'crate')): continue
        put(FN[n][0], X + px, Y + py, *FN[n][1:], s=s[0] if s else 1)
        if n == 'chair_n' and q.random() < .75:
            if STAGE < 4 or q.random() < .5:   # at the end half the chairs are empty: no robot takes one
                person(X + px, Y + py - .05, 'type', 0, 'N', {'grading': 'grader', 'evals': 'grader', 'data': 'curator', 'servers': 'engineer'}.get(i, 'research'), q.randrange(4))
    if i == 'maze': rect('#4d4572', X + 4.2 - 1.7, Y + 3.2 - 1.68, X + 4.2 + 1.7, Y + 3.2 + 1.68, .575, .01, ); [rect(p.OR, X + 3 + a * .45, Y + 2.2 + a * .5, X + 3.6 + a * .45, Y + 2.32 + a * .5, .59, .01, **lit(1.8)) for a in range(4)]
    if i in OWN: put(OWN[i][0], X + w * .5, Y + h * .6, s=1.15 if i in ('code', 'arc', 'games', 'sort') else .95)
    if i in TRAIN and STAGE == 4: put(p.android, X + w * .5 + 1.6, Y + h * .6, 'lean', 0, 'W', 'awake', True); put(p.android, X + w * .5 - 1.7, Y + h * .5, 'stand', 0, 'SE', 'awake', True)
    if i in TRAIN:
        sx = min(w - 1.4, max(1.4, r['scr'][1] if 'scr' in r else w * .55)); put(p.wallscreen, X + sx, Y + .08, 2.2, TRAIN.index(i))
        for a in range(min(5, int(w) - 2) if STAGE > 2 else 0): put(m.robot, X + 1.2 + a * .9, Y + h - .75, 'N')
    if i == 'servers': [rect('#7fd7ff', X + .5, Y + yy, X + w - .5, Y + yy + .5, .07, .01, **lit(1.6)) for yy in (2.2, 4.25 if h > 5 else 2.2)]
    light(X + w / 2, Y + h / 2 + .3, 2.1, 14 * w * h, (.55, .8, 1) if i == 'servers' else (1, .76, .5), .5)
    return X, Y, w, h

def range_roof(ids, north):
    """What makes a row of rooms a building. old: a slate roof with chimneys and dormers behind a north range, a cloister's lean-to along the court
    side of a south one, a turret at each end. new: one long slab with a garden on it."""
    ids = [i for i in ids if have(i)]
    if not ids: return
    x0 = min(PLAN[i][0] for i in ids) - .45; x1 = max(PLAN[i][0] + R[i]['w'] for i in ids) + .45
    if OLD:
        for i in ids:
            X, Y, _ = PLAN[i]; w = R[i]['w']
            if north:
                roof(X - .3, Y - 2.5, X + w + .3, Y - .3, 1.85, 3.0); box(WALL2, X + w * .25, Y - 1.4, 2.6, .4, .4, 1.1); box(CAP, X + w * .25, Y - 1.4, 3.7, .5, .5, .07)
                for a in range(max(1, int(w / 2.4))): xx = X + (a + .5) * w / max(1, int(w / 2.4)); box(WALL, xx, Y - .62, 1.95, .5, .3, .42); box('#ffd890', xx, Y - .46, 2.0, .26, .03, .3, **lit(1.3)); roof(xx - .32, Y - .9, xx + .32, Y - .44, 2.37, 2.62, ROOF2, ns=True)
            else:
                leanto(X - .3, Y - 1.55, X + w + .3, Y - .3, 1.25, 1.8)
                for a in range(int(w / 1.1) + 1): box(TRIM, X + a * 1.1, Y - 1.5, 0, .14, .14, 1.2)
        y = min(PLAN[i][1] for i in ids)
        for x in (x0 - .2, x1 + .2): turret(x, y - (.9 if north else .7))
    else:
        y = min(PLAN[i][1] for i in ids); ya, yb = y - 2.5, y - .28; z = 1.95; rect(ROOF, x0 - .6, ya, x1 + .6, yb, z, .16); rect(CAP, x0 - .6, yb - .08, x1 + .6, yb + .02, z - .02, .2); rect('#294a30', x0, ya + .25, x1, yb - .35, z + .16, .06)
        for a in range(int((x1 - x0) / 1.6)):
            xx = x0 + .8 + a * 1.6; u = q.random()
            if u < .3: rect('#ffe2a4', xx - .45, ya + .7, xx + .45, yb - .8, z + .2, .04, **lit(1.6))
            elif u < .75: put(m.bush, xx, (ya + yb) / 2 + q.uniform(-.4, .4), q.choice((3, 8)), z=z + .2, s=q.uniform(.7, 1.0))
            elif u < .9: put(m.tree, xx, (ya + yb) / 2, 23, .7, z=z + .2, s=.75)
        for a in range(int((x1 - x0) / 2.6) + 1): box(TRIM, x0 + a * 2.6, ya + .15, 0, .16, .16, z)

def court(x0, y0, x1, y1, big=1.9):
    """The court between two ranges: a lawn inside a stone walk, one big tree. old: a cloister roof down each end. new: wide steps along its north side."""
    take(x0, y0, x1, y1, .2); rect(STONE, x0, y0, x1, y1, 0, .03); rect(LAWN, x0 + 1.0, y0 + (.9 if OLD else 2.1), x1 - 1.0, y1 - .9, .03, .03); cx = x0 + (x1 - x0) * .62; cy = (y0 + y1) / 2 + .2
    (put(m.tree, cx, cy, 11, 1.15, s=big) if OLD else None); put(m.bench, cx - 2.6, cy + .6); lampost(x0 + 1.2, y1 - 1.0, 120); lampost(x1 - 1.2, y0 + 1.1, 120)
    if OLD:
        rect(STONE, (x0 + x1) / 2 - 3.3, y0 + .9, (x0 + x1) / 2 - 2.7, y1 - .9, .035, .03); rect(TRIM, x0 + .8, y0 + .38, x1 - .8, y0 + .58, 1.1, .22); [box(TRIM, x0 + .9 + a * 1.1, y0 + .48, 0, .16, .16, 1.1) for a in range(int((x1 - x0 - 1.8) / 1.1) + 1)]
        for sx in (x0 + .1, x1 - .1): roof(sx - .6, y0 + .2, sx + .6, y1 - .2, 1.3, 1.75, ns=True); [box(TRIM, sx + (.5 if sx < (x0 + x1) / 2 else -.5), y0 + .4 + a * 1.05, 0, .14, .14, 1.3) for a in range(int((y1 - y0 - .6) / 1.05) + 1)]
    else:
        for a in range(3): rect(('#c4c5c7', '#a5a7aa', '#8b8d91')[a], x0 + .4, y0 + .3 + a * .55, x1 - .4, y0 + .85 + a * .55, .03 + (2 - a) * .07, .07)
        for a in range(3): box(m.W3, x0 + 3 + a * 4.4, y1 - 1.3, .03, 2.4, .4, .3)
        rect('#8a8c90', x0 + 1.0, y0 + 2.1, x1 - 1.0, y1 - .9, .06, .01); [put(m.tree, x0 + 2.2 + a * 2.6, y0 + 3.3, 23, .7, s=1.0) for a in range(int((x1 - x0 - 6) / 2.6))]
        bx = x1 - 2.4; rect('#9fdcea', bx - .6, y0 - .3, bx + .6, y1 + .3, 1.55, .9, rough=.2, glow=.3); rect(ROOF, bx - .7, y0 - .3, bx + .7, y1 + .3, 2.45, .1); rect(ROOF, bx - .7, y0 - .3, bx + .7, y1 + .3, 1.45, .1); light(bx, (y0 + y1) / 2, 1.2, 60, (.8, .95, 1), .4)

def mat_glow(): return m.mat('#ffb060', .5, 4)
def dark_house(k, n):
    g = m.GLASS; m.GLASS = ('#14161b', .3, 0); m.house(k, n); m.GLASS = g

# ---- the ground ----
rect(MEADOW, -60, -40, 64, 130, -.08, .05)
if STAGE >= 2: rect(LAWN, -3.4, -2.6, 22.2 if STAGE > 2 else 21.5, 17.5 if STAGE == 2 else 46.5, -.03, .03)
if STAGE >= 3: rect(LAWN, 10.2, 17.4, 23.6, 28.2, -.025, .03)
# the north road, and what stands over it
rect('#2a2a2e', -60, -5.0, 64, -3.4, -.02, .03); [rect('#55555a', x, -4.24, x + .9, -4.16, .0, .02) for x in range(-40, 40, 3)]; take(-60, -5, 64, -3.4, .6)
# the walk: a worn track on the first day, paved from the top as the lab reaches each stretch, then lit and planted
paved = {1: -3.4, 2: 17.5, 3: 60.5, 4: 60.5}[STAGE]; take(WX - 1, -3.4, WX + 1, RAIL, .5)
path([(WX, paved), (WX, RAIL - 1)], .9, EARTH, False)
if STAGE > 1:
    path([(WX, -3.4), (WX, paved)], 1.9, '#6e655a')
    for y in range(-1, int(paved), 4): lampost(WX - 1.2, y, 230); (lampost(WX + 1.2, y + 2, 230) if not (0 < y + 2 < 17 or 28 < y + 2 < 46) else None); (tree(WX - 2.3, y + 2, 1.35) if STAGE > 2 and not (16 < y < 24 or 42 < y) else None)
# rooms and what makes them buildings
for i in PLAN:
    if have(i): room(i)
range_roof(('office', 'maze', 'sort'), True); range_roof(('grading', 'break', 'servers'), False); range_roof(('arith', 'tower', 'circuit'), True); range_roof(('fold', 'draw', 'kernel'), False)
range_roof(('arc', 'code'), True); range_roof(('games',), True); range_roof(('data',), True); range_roof(('lounge',), True); range_roof(('evals',), True); range_roof(('cooling', 'power'), True)
if STAGE >= 2: court(-.4, 6.2, 21 if STAGE > 2 else 12.8, 10.9)
if STAGE >= 3: court(-.4, 34.4, 19, 39.6, 2.2)
if STAGE == 1: [tree(x, y, s) for x, y, s in ((6.4, 2.6, 1.7), (-3.6, 4.6, 1.5), (5.6, 7.2, 1.3))]; lampost(2.4, 6.5, 160); path([(WX, 6.3), (2.4, 6.3)], .7, EARTH, False)
if not have('evals') or STAGE < 3: pass
path([(WX, -3.4), (WX, -6.4)], 1.4)

# ---- the Machine: the brightest thing. old: a stone drum under half a dome, the other half cut away. new: a glass atrium under a timber grid ----
if STAGE >= 3:
    cx, cy, r = HALL; take(cx - r, cy - r, cx + r, cy + r, 1); n = 8; P = [(cx + r * 1.06 * math.cos((a + .5) / n * 6.2832), cy - r * 1.06 * math.sin((a + .5) / n * 6.2832)) for a in range(n)]
    B(STONE).poly([(cx + (r + 1.1) * math.cos(a / 16 * 6.2832), cy - (r + 1.1) * math.sin(a / 16 * 6.2832)) for a in range(16)], 0, .03); B('#211f29').poly(P, .03, .04); B('#2b2835').poly([(cx + (x - cx) * .7, cy + (y - cy) * .7) for x, y in P], .07, .01)
    put(m.machine, cx, cy + .2, s=.92); light(cx, cy + .2, 3.4, 2200, (1, .42, .12), .8); light(cx, cy + 1.8, 1.2, 240, (1, .5, .2), .4)
    for a in range(13):
        t = (a + .5) / 13 * 6.2832; px, py = cx + r * .74 * math.cos(t), cy + .2 - r * .74 * math.sin(t); put(m.pylon, px, py, s=.8); on = STAGE == 4 or a % 3 != 1
        if on: box(p.OR, px, py, .78, .2, .2, .04, **lit(2.4)); B(p.OR, **lit(1.8)).box((px + cx) / 2, (py + cy + .2) / 2, .08, math.hypot(px - cx, py - cy - .2), .07, .02, math.atan2(-(cy + .2 - py), cx - px))
    if OLD:
        for a in range(n):  # the drum: tall round the back, low at the front
            (x0, y0), (x1, y1) = P[a], P[(a + 1) % n]; back = (y0 + y1) / 2 < cy - .5; side = abs((y0 + y1) / 2 - cy) <= .5; wall(x0, y0, x1, y1, 2.3 if back else 1.2 if side else .3, .34)
            if back: mx, my = (x0 + x1) / 2, (y0 + y1) / 2; B('#ffd890', **lit(.9)).box(mx + (cx - mx) * .05, my + (cy - my) * .05, .7, .5, .05, 1.1, math.atan2(-(y1 - y0), x1 - x0))
        V = []; F = []; M, N = 16, 7; R0 = r * 1.1
        for a in range(M + 1):
            for b in range(N + 1): t = a / M * 3.1416; f = b / N * 1.5708; V.append((cx + R0 * math.cos(f) * math.cos(t), cy - R0 * math.cos(f) * math.sin(t), 2.3 + R0 * 1.0 * math.sin(f)))
        for a in range(M):
            F = [(a * (N + 1) + b, (a + 1) * (N + 1) + b, (a + 1) * (N + 1) + b + 1, a * (N + 1) + b + 1) for b in range(N)]; B('#a89c86' if a % 2 else '#978b76').mesh(V, F)
        for a in range(0, M + 1, 2):
            t = a / M * 3.1416
            for b in range(N): f = (b + .5) / N * 1.5708; B(CAP).box(cx + R0 * .99 * math.cos(f) * math.cos(t), cy - R0 * .99 * math.cos(f) * math.sin(t), 2.3 + R0 * 1.0 * math.sin(f) - .1, .16, .16, .7, -t if 0 else 0)
        put(lambda k: (k.cyl(0, 0, 0, .55, .7, WALL2, n=12), k.cyl(0, 0, .15, .58, .4, mat_glow(), n=12), k.cyl(0, 0, .7, .62, .5, ROOF, .05, n=12)), cx, cy, z=2.3 + r * 1.1 - .05, key='lantern')
    else:
        a = r + .3; G1 = '#3d5a66'
        for x in (cx - a, cx + a): wall(x, cy - a, x, cy - .5, 4.2, .12, G1, False); wall(x, cy - .5, x, cy + a, .4, .12, G1, False)
        wall(cx - a, cy - a, cx + a, cy - a, 4.2, .12, G1, False); wall(cx - a, cy + a, cx + a, cy + a, .4, .12, G1, False); rect('#8fd0e0', cx - a + .2, cy - a + .07, cx + a - .2, cy - a + .09, .3, 3.7, **lit(.22))
        for i in range(7): x = cx - a + i * a / 3; box(TRIM, x, cy - a, 0, .22, .3, 4.4); rect(TRIM, x - .11, cy - a, x + .11, cy - .3, 4.3, .3)
        for i in range(4): y = cy - a + i * (a - .3) / 3; rect(TRIM, cx - a, y - .1, cx + a, y + .1, 4.25, .26); [box(TRIM, x, y, 0, .22, .22, 4.3) for x in (cx - a, cx + a)]
        for i in range(3): rect(('#9a9c9f', '#85878b', '#74767a')[i], cx - a - .3, cy + a + .2 + i * .45, cx + a + .3, cy + a + .65 + i * .45, .0 + (2 - i) * .05, .05)
        rect('#294a30', cx - a + .3, cy - a - 2.2, cx + a - .3, cy - a - .4, 0, .05) if 0 else None
    # the green beside it: the terrace, the pond, people who look at the Machine
    rect(STONE, cx + r + .8, cy - 2.2, cx + r + 3.2, cy + 2.6, 0, .03); put(m.pond, 17.8, 23.4); put(m.picnic, 14.2, 20.2); put(m.cart, 20.6, 19.6); tree(21.4, 25.6, 1.6); tree(13, 26.6, 1.4); put(m.bench, cx + r + 2, cy + .3); take(10, 17.6, 23.6, 28)
    for x, y, k, w, who in ((cx + r + 1.6, cy + .6, 'sit', 'S', 'ines'), (15.6, 22.2, 'talk', 'E', 'curator'), (16.5, 22.3, 'stand', 'SE', 'research'), (14.2, 20.9, 'sit', 'S', 'grader')): person(x, y, k, 0, w, who, q.randrange(4))
    lampost(11.4, 18.2); lampost(22.6, 27.2); lampost(11.2, 27.6)
    path([(WX, 17.2), (10.6, 17.2), (23, 17.6)], 1.0); path([(WX, 27.9), (10, 27.9), (23.4, 28.2), (23.6, 17.6)], 1.0)

# ---- old only: the bell tower by the walk; new: a slim mast of concrete with a slot of light ----
if STAGE == 4:
    put(works.jetty, 17.8, 24.9, 4); put(works.canopy, 20.6, 20.6); put(works.glasshouse, -9.5, 3.4, s=1.3); take(-13.5, 1, -5.5, 6); light(-9.5, 3.8, 1.2, 70, (.9, 1, .8), .4)
    for a, (x, y, w_) in enumerate(((-6.2, 5.6, 'W'), (19.2, 26.2, 'E'), (22.4, 21.6, 'S'))): put(p.android, x, y, 'carry', a * 2, w_, 'blank')
    if not OLD:
        xa, xb, ya, yb = 18.4, 25.6, 26.3, 28.5; B('#2f5a38').mesh([(xa, ya, 2.1), (xb, ya, .05), (xb, yb, .05), (xa, yb, 2.1), (xa, ya, 0), (xa, yb, 0)], [(0, 1, 2, 3), (3, 2, 5), (0, 4, 1), (0, 3, 5, 4)]); rect('#c4c5c7', xa, yb - .5, xb, yb, .0, .0) if 0 else None
        for a in range(6): t = (a + .5) / 6; box('#c4c5c7', xa + (xb - xa) * t, yb - .35, 2.1 * (1 - t) - .05, 1.0, .6, .1)
if STAGE == 4:
    x, y = -4.4, 29.4; take(x - 1, y - 1, x + 1, y + 1)
    if OLD:
        put(works.belltower, x, y, 5.2, s=1.25); put(works.bell, x, y, z=5.2 * 1.25 + .3, s=1.25); wall(x + 1.2, y, WX - .9, y, 1.3); light(x, y + 2.8, .5, 520, (1, .74, .45), .3); light(x, y + 1.9, 5.0, 90, (1, .8, .55), .2)
        for sx in (-1.75, 1.75): turret(WX + sx, -2.0, 3.4, 1.3)
        rect(WALL, WX - 1.2, -2.35, WX + 1.2, -1.65, 2.2, .9); battlements(WX - 1.2, -1.7, WX + 1.2, -1.7, 3.1); box('#ffd890', WX, -1.63, 2.45, .5, .03, .4, **lit(1.3))
    else: box(WALL, x, y, 0, .9, .9, 7.5); box(p.OR, x, y + .46, 1.0, .16, .03, 6.2, **lit(2.5)); box(CAP, x, y, 7.5, 1.0, 1.0, .08)
    # the hedge maze, over the walk from the training rooms
    hx, hy = -15.6, 31.6; take(hx, hy, hx + 9, hy + 9); rect(STONE, hx - .3, hy - .3, hx + 9.3, hy + 9.3, 0, .03); g = random.Random(3); n = 7; cs = 9 / n; c = {(0, 0)}; opened = set(); st = [(0, 0)]
    while st:
        a, b = st[-1]; nb = [(a + i, b + j) for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1)) if 0 <= a + i < n and 0 <= b + j < n and (a + i, b + j) not in c]
        if not nb: st.pop(); continue
        z = g.choice(nb); c.add(z); opened |= {((a, b), z), (z, (a, b))}; st.append(z)
    for a in range(n):
        for b in range(n):
            if b == 0 or ((a, b), (a, b - 1)) not in opened: box('#2f5a38', hx + (a + .5) * cs, hy + b * cs, 0, cs + .3, .3, .5)
            if a == 0 or ((a, b), (a - 1, b)) not in opened: box('#274c30', hx + a * cs, hy + (b + .5) * cs, 0, .3, cs + .3, .5)
    box('#2f5a38', hx + 4.5, hy + 9, 0, 9.3, .3, .5); box('#274c30', hx + 9, hy + 3.9, 0, .3, 7.5, .5); path([(WX, hy + 8.3), (hx + 9, hy + 8.3)], .9); lampost(hx + 9.6, hy + 7.4, 110)
    path([(WX, 20.3), (-3.6, 20.3)], 1.0); path([(WX, 14), (24, 14.4), (27.6, 16.4)], .8) if 0 else None

# ---- the hall where robots wake ----
if STAGE == 4:
    X, Y, w, h = WAKE; take(X, Y, X + w, Y + h, 1.2); rect(STONE, X - .9, Y - .8, X + w + .9, Y + h + 1.0, 0, .03)
    for a in range(w):
        for b in range(int(h) + 1): rect('#2b2835' if (a + b) % 2 else '#211f29', X + a, Y + b, X + a + 1, min(Y + h, Y + b + 1), .03, .02)
    if OLD:
        V = [(X - .4, Y - .4, 0), (X + w + .4, Y - .4, 0), (X + w + .4, Y - .4, 3.2), (X + w / 2, Y - .4, 4.9), (X - .4, Y - .4, 3.2)]; B(WALL).mesh(V + [(a, b + .4, c) for a, b, c in V], [(0, 1, 2, 3, 4), (9, 8, 7, 6, 5), (0, 5, 6, 1), (1, 6, 7, 2), (2, 7, 8, 3), (3, 8, 9, 4), (4, 9, 5, 0)])
        for sx in (X - .2, X + w + .2):
            for a in range(5): hh = 2.6 - a * .5; wall(sx, Y + a * h / 5, sx, Y + (a + 1) * h / 5, hh, .4)
            for a in range(4): box(WALL2, sx + (-.42 if sx < X else .42), Y + a * 3.2, 0, .45, .6, 2.9 - a * .75);
        put(p.rose, X + w / 2, Y, 1.25, z=2.5); [box(CAP, X + w / 2 + a, Y - .2, 3.2 if a else 4.9, .25, .25, .7) for a in (-w / 2 - .3, 0, w / 2 + .3)]
    else:
        wall(X, Y - .2, X + w, Y - .2, 3.6, .3)
        for sx in (X - .15, X + w + .15): wall(sx, Y, sx, Y + h * .4, 2.0, .25); wall(sx, Y + h * .4, sx, Y + h, .6, .25)
        box('#ff6a14', X + w / 2, Y - .03, .4, 1.5, .05, 2.9, **lit(3.3)); [box(TRIM, X + .5 + a * .5, Y - .02, .2, .14, .08, 3.2) for a in list(range(5)) + list(range(10, 15))]; rect(ROOF, X - .6, Y - 2.4, X + w + .6, Y - .35, 3.6, .16); rect('#294a30', X - .2, Y - 2.1, X + w + .2, Y - .7, 3.76, .06)
    for a, b in ((X, X + w / 2 - .9), (X + w / 2 + .9, X + w)): wall(a, Y + h + .2, b, Y + h + .2, .35, .4)
    rect(p.OR, X + w / 2 - .12, Y + .2, X + w / 2 + .12, Y + 6.3, .05, .02, **lit(1.8)); light(X + w / 2, Y + .8, 2.5, 800, (1, .45, .14), .6)
    for a in range(7):
        y = Y + 2.4 + a * 1.1
        for cx in (X + 2.05, X + w - 2.05):
            put(p.pew, cx, y, 2.9)
            for b in range(4):
                if a < 6 or b < 2: put(p.android, cx - 1.1 + b * .73, y + .08, 'sit', 0, 'S', 'awake' if a < 4 else 'blank')
        if a < 4: rect(p.OR, X + .6, y + .5, X + w - .6, y + .6, .05, .02, **lit(1.8)); light(X + w / 2, y + .5, .5, 12, (1, .5, .2), .2)
    path([(X + w / 2, Y + h), (X + w / 2, Y + h + 2.2), (FACT[0], FACT[1] + 5.6)], 1.0); path([(X, Y + 1.6), (WX, Y + 1.6)], 1.0); lampost(X + w / 2 + 1.4, Y + h + 1.2)
    for a in range(9): t = a / 9; put(p.android, X + w / 2 + 1 + (FACT[0] - X - w / 2 - 1) * t, Y + h + 2.2 + (FACT[1] + 5.6 - Y - h - 2.2) * t - .1, 'walk', a % 8, 'W', 'blank')
    for a in range(3): put(p.android, X + w / 2 + q.uniform(-.2, .2), Y + h - .6 + a * 1.0, 'walk', a * 3, 'N', 'blank')
    # out at the west door, awake. Those in gowns turn up the walk to the training rooms; the rest go down to the train
    for a in range(3): put(p.android, X - .6 - a * .9, Y + 1.6 + (a % 2) * .15, 'walk', a * 3, 'W', 'awake', a != 1)
    for a, y in enumerate((50.3, 48.7, 46.9, 45.2, 43.4, 41.6, 39.2, 36.0, 31.5)): put(p.android, WX + (.62 if a % 2 else -.62), y, 'walk', (a * 3) % 8, 'N', 'awake', True)
    for a, y in enumerate((52.9, 55.0, 57.4, 59.6)): put(p.android, WX + (-.5 if a % 2 else .5), y, 'walk', (a * 3 + 2) % 8, 'S', 'awake')
    person(WX, 47.9, 'carry', 2, 'S', '#5fc2b8', 1)   # somebody walking down to the station, a box in her arms

# ---- the factory by the railway: bodies come off a line; its chimney is seen from everywhere ----
if STAGE == 3:
    X, Y = FACT[0] + 5, FACT[1] + 6; take(X - 6, Y - 4, X + 6, Y + 3); rect('#35312e', X - 5.5, Y - 2.4, X + 5.5, RAIL - 1.2, 0, .03); put(works.shed, X, Y); light(X, Y + .8, 1.6, 260, (1, .8, .55), .5); lampost(X - 5, Y + 1.4, 160)
    for a, parts in enumerate((('legs',), ('legs', 'torso'), ('legs', 'torso', 'arms'), None)): put(p.android, X - 3.15 + a * 2.1, Y + .5, 'stand', 0, 'S', 'blank', False, parts, z=.12)
    path([(X - 4.4, Y + 1.6), (WX + 9, 60.2), (WX, 60.2)], .9); [put(p.android, X - 6 - a * 2.2, Y + 1.2 - a * .5, 'walk', a * 3, 'W', 'blank') for a in range(2)]
    rect('#2a2622', X - 8, RAIL - 1.9, X + 9, RAIL - 1.3, .0, .04); put(m.loco, X + 5.4, RAIL - 1.5); put(m.freight, X + 1.9, RAIL - 1.5)
if STAGE >= 4:
    X, Y, w, h = FACT; take(X, Y - 2, X + w + 3, Y + h + 3, 1); BR, BR2 = ('#7a4a3c', '#633a30') if OLD else ('#9a9ca1', '#7d8085'); rect('#35312e', X - 1.2, Y - 1, X + w + 4.5, RAIL - 1.2, 0, .03); rect('#3a3836', X, Y, X + w, Y + h, .03, .03)
    wall(X, Y - .2, X + w, Y - .2, 2.6, .4, BR); [wall(sx, Y, sx, Y + h, .9, .4, BR) for sx in (X - .2, X + w + .2)]; wall(X + 1.6, Y + h + .2, X + w, Y + h + .2, .4, .4, BR)
    for a in range(5):  # a saw-tooth roof over the back of the hall, its glass to the north; the line itself is open to the eye
        x0 = X + a * w / 5; x1 = x0 + w / 5
        if OLD: B(ROOF).mesh([(x0, Y - .4, 2.6), (x1, Y - .4, 2.6), (x1, Y + 2.6, 2.6), (x0, Y + 2.6, 2.6), (x0, Y - .4, 3.7), (x0, Y + 2.6, 3.7)], [(4, 1, 2, 5), (0, 1, 4), (3, 5, 2), (0, 4, 5, 3), (0, 3, 2, 1)]); rect('#ffe2a4', x0 + .05, Y + .2, x0 + .09, Y + 2.2, 2.75, .8, **lit(1.2))
        else: rect(BR2, x0 + .1, Y - .4, x1 - .1, Y + 2.4, 2.6, .16); rect('#ffe2a4', x0 + .6, Y + .5, x1 - .6, Y + 1.5, 2.77, .03, **lit(.7))
    for a in range(int(w / 1.5)): box('#ffe2a4', X + .9 + a * 1.5, Y + .02, 1.2, .7, .04, .9, **lit(.8))
    for yy in (Y + 4.2, Y + 6.6):  # two runs of the line, bodies on it
        rect('#1c1d20', X + 1.2, yy - .45, X + w - 1.2, yy + .45, .06, .12); rect('#e6c34a', X + 1.2, yy + .45, X + w - 1.2, yy + .52, .06, .13)
        for a in range(7):
            xx = X + 2.2 + a * 2.2; put(p.android, xx, yy, 'stand', 0, 'S', 'blank', z=.18)
            if a % 2 == 0: put(m.arm, xx + 1.1, yy - 1.2, a % 8, s=.8)
    for a in range(4): put(m.crate, X + 1.4 + a * .9, Y + 2.0)
    light(X + w * .3, Y + h * .55, 2.6, 520, (1, .86, .66), .6); light(X + w * .72, Y + h * .55, 2.6, 520, (1, .86, .66), .6)
    cx, cy = X + w - 1.6, Y - 1.7; light(cx - 1.2, cy + 1, 4.5, 260, (1, .7, .45), .4, 50)
    if OLD: put(lambda k: (k.box(0, 0, 0, 1.5, 1.5, .8, BR2, .02), k.cyl(0, 0, .8, .56, 7.6, BR, .36, n=16), k.cyl(0, 0, 8.4, .42, .22, BR2, n=16), k.ball(.2, -.3, 8.5, .1, m.mat('#ff5a3a', .5, 5))), cx, cy, key='chimney')
    else: put(lambda k: (k.cyl(0, 0, 0, .34, 8.4, '#b4b8be', n=16), k.cyl(0, 0, 3, .4, .1, DARKC, n=16), k.cyl(0, 0, 6, .4, .1, DARKC, n=16), k.ball(.2, -.3, 8.4, .1, m.mat('#ff5a3a', .5, 5))), cx, cy, key='stack')
    person(X + w * .5, Y + .7, 'lean', 0, 'S', 'engineer', 1, z=0); lampost(X - .9, Y + h + .8, 160)
    # the goods siding, with a freight train in
    rect('#2a2622', X - 2, RAIL - 1.9, X + w + 6, RAIL - 1.3, .0, .04); put(m.dock, X + 6, RAIL - 2.3); put(m.loco, X + 12.4, RAIL - 1.5); [put(m.freight, X + 8.9 - a * 3.5, RAIL - 1.5) for a in range(2)]

# ---- the works in the south-west: what feeds the lab ----
if STAGE >= 3:
    for n_, hx in enumerate((-9.2, -15.8)[:STAGE - 2] if 0 else ((-8.6, 52.2), (-15.4, 52.6))[:STAGE - 2]):
        X, Y = hx; take(X, Y, X + 6, Y + 5.6); rect(STONE, X - .5, Y - .5, X + 6.5, Y + 6.2, 0, .03); rect('#1b2530', X, Y, X + 6, Y + 5.6, .03, .03); wall(X, Y - .15, X + 6, Y - .15, 1.4, .25, '#59616b'); [wall(sx, Y, sx, Y + 5.6, .5, .25, '#59616b') for sx in (X - .12, X + 6.12)]
        for yy in (1.3, 2.9, 4.5):
            rect('#7fd7ff', X + .4, Y + yy + .35, X + 5.6, Y + yy + .7, .06, .01, **lit(1.8))
            for a in range(6): put(m.rack, X + .8 + a * .88, Y + yy, s=.8)
        light(X + 3, Y + 3, 2, 150, (.5, .8, 1), .5)
    path([(WX, 51.4), (-21, 51.4)], 1.1, '#2e2c2b'); take(-28, 44, -2.4, 62)
    if STAGE == 4:
        for x, y in ((-24.6, 56.2), (-22.2, 58.6), (-26.4, 59.4)): put(m.cooltower, x, y)
        put(m.watertower, -19.6, 59.4); [put(m.transformer, -24 + a * 1.8, 53.4, s=.9) for a in range(3)]; [put(m.mast, x, 62.6) for x in (-25, -31)]

# ---- the station at the foot of the walk, the railway, the train ----
rect('#2c2927', -60, RAIL - .55, 64, RAIL + 1.75, -.02, .04); take(-60, RAIL - 1.5, 64, RAIL + 2.5, 0)
for y in (RAIL, RAIL + 1.2):
    for x in range(-120, 128): rect('#3d3630', x * .5, y - .32, x * .5 + .16, y + .32, .02, .02)
    for dy in (-.2, .2): rect('#8d959e', -60, y + dy - .035, 64, y + dy + .035, .04, .03)
if STAGE >= 3:
    x0, x1, y0 = -8.4, 6.4, 60.6; take(x0, y0, x1, RAIL); rect(STONE, x0, y0, x1, RAIL - .6, 0, .04); rect('#57504a', x0 - 3, RAIL - 1.2, x1 + 3, RAIL - .6, .0, .22); rect('#e6c34a', x0 - 3, RAIL - .68, x1 + 3, RAIL - .6, .22, .012)
    sx, sy = -5.6, 62.2; box(WALL if OLD else '#8d8f93', sx, sy, 0, 4.6, 1.8, 1.5); (roof(sx - 2.5, sy - 1.1, sx + 2.5, sy + 1.1, 1.5, 2.4) if OLD else rect(ROOF, sx - 3, sy - 1.3, sx + 3, sy + 1.5, 1.5, .14)); windows(sx - 2, sx + 2, sy + .92, .5, 5, .4, .6, 1, 1.5)
    rect(ROOF2, sx - 3.2, RAIL - 2.3, sx + 6, RAIL - 1.2, 1.55, .1); [box(TRIM, sx - 3 + a * 2.2, RAIL - 1.5, .2, .12, .12, 1.35) for a in range(5)]; light(sx, RAIL - 1.6, 1.4, 60, (1, .84, .6), .3); light(sx + 4, RAIL - 1.6, 1.4, 60, (1, .84, .6), .3)
    # the footbridge on the walk's line
    for y in (RAIL - 1.5, RAIL + 2.7): box(WALL2 if OLD else '#8d8f93', WX, y, 0, 1.2, .6, 2.0)
    rect(m.STEEL, WX - .6, RAIL - 1.6, WX + .6, RAIL + 2.8, 2.0, .14); [rect(DARKC, WX + sx - .04, RAIL - 1.6, WX + sx + .04, RAIL + 2.8, 2.14, .4) for sx in (-.6, .6)]
    for a in range(4): put(m.train, 1.8 + a * 3.4 - 6.4 if 0 else -7.4 + a * 3.4, RAIL, a == 3)
    for a, (x, y) in enumerate(((1.2, 63.4), (2.4, 64.6), (3.3, 63.2), (4.4, 64.9), (0.2, 65.0))[:5 if STAGE == 4 else 0]): put(p.android, x, y, 'stand' if a % 2 else 'walk', a, 'S' if a % 2 else 'SE', 'awake')
    lampost(x0 + .8, y0 + .8, 200); lampost(x1 - .8, y0 + .8, 200); lampost(2.6, RAIL - 1.6, 200); lampost(3.4, 62.4, 200)
else:
    rect('#57504a', WX - 2.5, RAIL - 1.2, WX + 2.5, RAIL - .6, 0, .2); lampost(WX + 1.6, RAIL - 1.4, 200)   # a halt: a short platform at the end of the track

# ---- the town over the railway, and the city it is the edge of ----
NT = {1: 3, 2: 8, 3: 17, 4: 26}[STAGE]; take(-34, TOWN - 1, 24, 130, 0)
SPOTS = [(-5.4, 0, 1), (2.8, .2, 2), (-9.6, .2, 3), (6.6, 0, 1), (-13.8, .1, 2), (10.6, .2, 3), (-18, 0, 1), (14.8, 0, 'shop'), (-2.2, 4.6, 2), (4.4, 5.2, 3), (-7.2, 4.8, 1), (9.8, 5.6, 'clinic'), (-12, 5, 3), (-16.4, 5.2, 2), (15.6, 5.2, 1), (19, .2, 2), (-22.4, .2, 3),
         (6.2, 9.8, 'tower'), (1.2, 9.9, 1), (-3.6, 9.4, 3), (12.4, 10.2, 2), (-9, 9.8, 'school'), (-15.6, 9.8, 1), (17.4, 10, 3), (-20.6, 5.4, 1), (20.8, 5.4, 2)]
if STAGE >= 2: path([(-25, TOWN + 1.6), (21, TOWN + 1.6)], 1.0, '#3a3631')
if STAGE >= 3: path([(WX, RAIL + 2.6), (WX, TOWN + 1.6), (1.4, TOWN + 6.4), (5.6, TOWN + 11.2)], 1.3, '#3a3631'); path([(-19, TOWN + 6.6), (17, TOWN + 6.9)], .9, '#3a3631'); rect(STONE, 3.6, TOWN + 10.6, 10.4, TOWN + 13.4, 0, .03); put(m.fountain, 8.6, TOWN + 12.2)
if STAGE == 4: path([(-22, TOWN + 11.4), (20, TOWN + 11.6)], .9, '#3a3631')
dark = {5, 12, 19} if STAGE == 4 else set()   # a dark window is somebody who went
for n_, (x, dy, kind) in enumerate(SPOTS[:NT]):
    j = random.Random(n_ * 7 + 1); x += j.uniform(-.7, .7); y = TOWN + dy + j.uniform(-.9, .9)
    if n_ in dark: put(dark_house, x, y, kind if isinstance(kind, int) else 1); continue
    put(m.house, x, y, kind) if isinstance(kind, int) else put(getattr(m, kind), x, y)
    if n_ % 3 == 0: lampost(x + 1.8, y + 1.7, 90)
for n_ in range(NT): x, dy, _ = SPOTS[n_]; (tree(x + q.choice((-2, 2.1)), TOWN + dy - .6, 1.1) if n_ % 2 else put(m.bush, x - 1.6, TOWN + dy + .6))
CITY = {1: 99, 2: 95, 3: 89, 4: 84}[STAGE]; g = random.Random(8); y = CITY
while y < 122:
    x = -46 + g.uniform(0, 2); d = (y - CITY) / 30; deep = g.uniform(2.0, 2.6)
    while x < 30:
        w = g.uniform(3.5, 7.5); hh = g.uniform(1.3, 1.9) + d * g.uniform(0, 3.5); c = g.choice(('#3a3536', '#33302f', '#3d3833', '#2f3033'))
        if g.random() < .12: x += w + .8; continue
        box(c, x + w / 2, y, 0, w, deep, hh); (roof(x, y - deep / 2, x + w, y + deep / 2, hh, hh + .6, g.choice(('#40302c', '#2c2f36', '#3a2f2c'))) if hh < 2.4 else rect('#26272b', x + .1, y - deep / 2 + .1, x + w - .1, y + deep / 2 - .1, hh, .08))
        for fl in range(max(1, int(hh / .75))):
            for a in range(int(w / .7)):
                if g.random() < .3: box('#ffd890' if g.random() < .8 else '#bfe0ff', x + .45 + a * .7, y + deep / 2 + .01, .35 + fl * .75, .26, .03, .36, **lit(g.uniform(.5, 1.2)))
        x += w + g.choice((.12, .12, .12, 1.3))
    rect('#232326', -46, y + deep / 2 + .5, 30, y + deep / 2 + 1.5, 0, .02); y += deep + 2.4 + g.uniform(0, .6)

# ---- woods: at every edge, and in every gap not yet built ----
if STAGE == 1: take(-12, -3, 16, 14, 0)
if STAGE <= 2: take(WX - 4, 14, WX + 5, RAIL, 0)
n_ = 0; T = []
for _ in range(9000):
    x, y = q.uniform(-40, 44), q.uniform(-22, RAIL + 40 if 0 else 82)
    if x < 25 and y > TOWN - 2: continue
    edge = x < -24 or x > 27 or y < -8
    if any(a < x < c and b < y < d for a, b, c, d in busy) or any(abs(x - a) + abs(y - b) < (1.7 if edge else 2.3) for a, b in T): continue
    if not edge and STAGE > 2 and q.random() < .55: continue
    T.append((x, y)); tree(x, y)
print('trees', len(T), flush=True)
crop = [float(v) for v in sys.argv[6].split(',')] if len(sys.argv) > 6 else (-31, -15.5, 33, 99.5)   # a closer look at part of it: x0,y0,x1,y1
kit.render(out, *crop, ppt, bloom=.7 if len(sys.argv) <= 6 else .5)
