"""The workshop's models (docs/founder/PLAN.md, part 3): the builder robot, the shed it is made in and what it builds. Same units, light and
materials as models.py. What is half built is the same picture, cut: the page shows as much of it as robots have built (a tower up to a height, a glasshouse
bay by bay, a maze hedge by hedge), so no state needs a picture of its own. A builder is as tall as a person, in steel and orange, with a dark face that is not lit: nothing like the small white agents."""
import math, random
from models import DARK, mat
from pose import TURN, figure

ST, ST2, OR, JOINT = '#7f8b98', '#5b6672', '#c25a22', '#2a2e34'   # steel, its darker plates, orange, joints and hands

def builder(k, kind='stand', f=0, way='S', parts='lbah'):
    """`parts`: legs, body, arms, head, as the line adds them."""
    j = figure(kind, f); a = math.radians(TURN[way]); cos, sin = math.cos(a), math.sin(a); T = lambda p: (p[0] * cos - p[1] * sin, p[0] * sin + p[1] * cos, p[2])
    def box(p, w, d, h, m, bev=.03): o = k.box(*T(p), w, d, h, m, bev); o.rotation_euler = (0, 0, a); return o
    hip, chest, head = j['hip'], j['chest'], j['head']; steel, dark, orange = mat(ST, .5, metal=.35), mat(JOINT, .6), mat(OR, .6)
    if 'l' in parts:
        for p, q, r in j['legs']:
            k.rod(T(p), T(q), .062, steel); k.ball(*T(q), .085, dark); k.rod(T(q), T(r), .072, steel, r2=.085); box((r[0], r[1] + .05, max(0, r[2] - .07)), .17, .27, .1, dark)
        box((0, hip[1], hip[2] - .07), .32, .21, .13, dark)
    if 'b' in parts:  # a narrow waist under a broad square chest
        k.rod(T((0, hip[1], hip[2])), T((0, chest[1] * .5, hip[2] + .16)), .085, dark)
        box((0, chest[1], hip[2] + .13), .46, .34, .33, steel, .06); box((0, chest[1] + .16, hip[2] + .15), .24, .05, .09, orange, .02); box((0, chest[1] - .19, hip[2] + .17), .3, .09, .24, mat(ST2, .6), .03)
    if 'a' in parts:
        for p, q, r in j['arms']:
            s = 1 if p[0] > 0 else -1; g = lambda v, o=.09: (v[0] + s * o, v[1], v[2]); k.ball(*T(g(p, .08)), .105, orange, (1, 1.1, .95)); k.rod(T(g(p)), T(g(q)), .052, steel); k.ball(*T(g(q)), .066, dark); k.rod(T(g(q)), T(g(r)), .066, steel, r2=.075); k.ball(*T(g(r)), .072, dark)
    if 'h' in parts:  # a flat steel head, wider than it is deep; the face is one dark pane
        k.cyl(*T((0, head[1] - .02, head[2] - .24)), .06, .12, dark); box((0, head[1], head[2] - .15), .36, .29, .3, steel, .07); box((0, head[1] + .1, head[2] - .13), .375, .15, .235, mat('#050506', 1, kind='plain'), .04); box((0, head[1] - .04, head[2] + .14), .1, .16, .03, orange, .012)
    if kind == 'carry': c = j['arms'][0][2]; box((0, c[1] + .1, c[2] - .1), .62, .4, .36, mat('#b5a78f', .9), .03)  # a block of stone, resting on both forearms

STONE, STONE2, SLATE = '#a3967f', '#857965', '#3f5a57'
def glass(c, a):
    m = mat(c, .15, kind='plain').copy(); m.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = a; return m

def shed(k, w=8.4, d=3.0):
    """The workshop: open to the south, four places in a row under a lean-to roof, a rail with a hoist over them. The robots on the line are drawn by the page."""
    b = w / 4; wall, rib = '#46505b', '#3a434d'
    k.box(0, 0, 0, w + .3, d + .3, .07, '#5a564f', .03); k.box(0, -d / 2 + .1, .07, w, .1, .012, OR, 0); k.box(0, -.2, .07, w - .1, d - .7, .01, '#77716a', 0)
    k.box(0, d / 2 - .08, .07, w, .14, 1.95, wall, .02); [k.box(-w / 2 + .2 + i * .4, d / 2 - .16, .07, .06, .04, 1.9, rib, .008) for i in range(int(w / .4))]
    for x in (-w / 2, w / 2): k.box(x, .35, .07, .14, d - .8, 1.5, wall, .02); k.box(x, .35, 1.57, .18, d - .75, .05, ST2, .01)
    for i in range(5): k.box(-w / 2 + i * b, .75, .07, .1, .1, 1.95, ST2, .015)
    k.box(0, d / 2 - .2, 2.02, w + .3, .62, .09, '#4a535d', .02); [k.box(-w / 2 + .1 + i * .4, d / 2 - .2, 2.11, .05, .6, .03, '#5b6570', .005) for i in range(int(w / .4) + 1)]; k.box(0, d / 2 - .53, 1.98, w + .3, .06, .15, OR, .015)
    for i in range(4):
        x = -w / 2 + b * (i + .5); k.cyl(x, -.5, .07, .55, .05, ST2); k.cyl(x, -.5, .12, .47, .02, '#2c3138')
        k.box(x, .62, .07, b - .4, .5, .42, '#7a5a3c', .02); k.box(x, d / 2 - .22, 1.62, 1.1, .08, .09, mat('#ffcf8f', .5, 1.6), .01)
        for q in (-.45, 0, .45):  # what this place puts on: legs, bodies, arms, heads
            y, z = .6, .49
            if i == 0: [k.rod((x + q + e, y, z + .06), (x + q + e, y, z + .42), .06, ST) for e in (-.08, .08)]
            if i == 1: k.box(x + q, y, z, .32, .22, .32, ST, .05); k.box(x + q, y - .12, z + .1, .18, .03, .08, OR, .01)
            if i == 2: k.rod((x + q, y, z + .06), (x + q, y, z + .34), .055, ST); k.ball(x + q, y, z + .4, .1, OR)
            if i == 3: k.box(x + q, y, z, .3, .24, .26, ST, .06); k.box(x + q, y - .1, z + .03, .31, .08, .19, mat('#050506', 1, kind='plain'), .02)

def jetty(k, n=3, w=1.0, s=.62):
    """Runs north from the bank into the pond, a section for each robot."""
    for i in range(n):
        y = i * s
        for x in (-w / 2 + .06, w / 2 - .06): k.cyl(x, y + s - .1, -.05, .055, .42, '#5a4030')
        for j in range(4): k.box(0, y + s / 8 + j * s / 4, .16, w, s / 4 - .02, .05, ('#a67a52', '#8a5f3e')[(i + j) % 2], .008)

def canopy(k, roof=True, w=3.0, d=1.6):
    for x in (-w / 2 + .1, w / 2 - .1):
        for y in (-d / 2 + .1, d / 2 - .1): k.cyl(x, y, 0, .11, .05, DARK); k.rod((x, y, 0), (x, y, 1.62 if y > 0 else 1.45), .045, '#8a5f3e')
    for y, z in ((-d / 2 + .1, 1.45), (d / 2 - .1, 1.62)): k.rod((-w / 2 + .1, y, z), (w / 2 - .1, y, z), .045, '#8a5f3e')
    if roof:
        n = 11; [k.box(-w / 2 + (i + .5) * w / n, 0, 1.54, w / n - .035, d + .15, .04, '#c9bfa9' if i % 2 else '#b9562a', .008, tip=.11) for i in range(n)]; k.box(0, -d / 2 - .06, 1.36, w, .03, .12, '#b9562a', .008)

def hedge(k, way='E', long=1.0, h=.62, t=.3):
    """One stretch of the maze, a tile from post to post: clipped, so it is a box, and leafy, so its faces are not flat."""
    q = random.Random(3 if way == 'E' else 4); w, d = (long + t, t) if way == 'E' else (t, long + t)
    k.box(0, 0, 0, w - .04, d - .04, h - .04, mat('#2f5a33', .95, kind='leaf'), .07)
    for i in range(110):
        a, b = q.uniform(-w / 2, w / 2) * .95, q.uniform(-d / 2, d / 2) * .95; f = q.random()
        x, y, z = (a, b, h - .05) if f < .5 else (a, -d / 2 + .02, q.uniform(.06, h - .06)) if f < .85 else (q.choice((-1, 1)) * (w / 2 - .02), b, q.uniform(.06, h - .06))
        k.ball(x, y, z, q.uniform(.05, .085), mat(q.choice(('#356638', '#2b5430', '#417546')), .95, kind='leaf'), (1, 1, .8))

def glasshouse(k, panes=True, w=4.6, d=2.6, h=1.0, top=1.95, n=5):
    """The ridge runs east to west, in five bays: the frame goes up first, then the glass."""
    fr = '#c5ccd0'; b = w / n; k.box(0, 0, 0, w + .25, d + .25, .06, '#6b655b', .02); k.box(0, -d / 2, .06, w, .1, .2, STONE2, .015); k.box(0, d / 2, .06, w, .1, .2, STONE2, .015)
    for i in range(n + 1):
        x = -w / 2 + i * b
        for y in (-d / 2, d / 2): k.rod((x, y, .1), (x, y, h), .032, fr); k.rod((x, y, h), (x, 0, top), .032, fr)
    for y, z in ((-d / 2, h), (d / 2, h), (0, top), (-d / 4, (h + top) / 2)): k.rod((-w / 2, y, z), (w / 2, y, z), .03, fr)
    if panes:
        q = random.Random(6)
        for y in (-.62, .62): k.box(0, y, .06, w - .4, .62, .22, '#6a4a32', .02)
        for i in range(24): x, y = -w / 2 + .35 + q.random() * (w - .7), q.choice((-.62, .62)) + q.uniform(-.18, .18); k.ball(x, y, .36 + q.random() * .22, q.uniform(.12, .2), mat(q.choice(('#4d8a4a', '#5fa056', '#3d7440')), .9, kind='leaf')); q.random() < .4 and k.ball(x, y - .1, .6, .05, q.choice(('#d2652a', '#e0b04a')))
        g = glass('#a9d6d3', .17); L = math.hypot(d / 2, top - h); a = math.atan2(top - h, d / 2)
        k.box(0, -d / 2, .26, w, .012, h - .26, g, 0); k.box(0, -d / 4, (h + top) / 2 - .006, w, L, .012, g, 0, tip=a); k.box(0, d / 4, (h + top) / 2 - .006, w, L, .012, g, 0, tip=-a)

def belltower(k, h=3.7):
    """Stone, two tiles square at the foot, open at the top for the bell. No clock (the founder). It is drawn from the foot up as it is built."""
    k.box(0, 0, 0, 2.1, 2.0, .16, STONE2, .03); k.box(0, 0, .16, 1.75, 1.65, .5, STONE2, .04); q = random.Random(2); n = 11; c = (h - .66) / n
    for i in range(n):
        z = .66 + i * c; k.box(0, 0, z, 1.5, 1.4, c, STONE, .02); off = .19 * (i % 2)
        for j in range(4): k.box(-.56 + j * .375 + off - .09, -.7, z + .02, .34, .04, c - .04, q.choice((STONE, '#ab9e87', '#97896f')), .015)
    k.box(0, -.8, .16, .8, .16, 1.0, STONE2, .03); k.box(0, -.87, .16, .5, .06, .84, '#4a3524', .02); k.box(0, -.73, 2.3, .16, .06, .5, '#1a1613', .02)
    k.box(0, 0, h, 1.7, 1.6, .12, STONE2, .03)
    k.box(0, .3, h + .12, 1.3, .6, 1.3, '#17130f', 0)
    for x in (-.64, .64): k.box(x, -.58, h + .12, .24, .26, 1.3, STONE, .03); k.box(x, .3, h + .12, .24, 1.0, 1.3, STONE, .03)
    k.box(0, -.05, h + 1.42, 1.66, 1.46, .12, STONE2, .03); k.cyl(0, -.02, h + 1.54, 1.08, .8, SLATE, .05, n=4, rot=(0, 0, .7854)); k.ball(0, 0, h + 2.38, .08, OR)

def bell(k, tip=0):
    """Hangs from its beam, a tile above the origin; `tip` is the swing."""
    s, c = math.sin(tip), math.cos(tip); g = mat('#c08a3a', .4, metal=.4); at = lambda u: (s * u, 0, 1 - c * u); a = (0, tip, 0)
    k.rod((-.5, 0, 1), (.5, 0, 1), .035, '#5a4030'); x, _, z = at(.27); k.cyl(x, 0, z - .16, .24, .32, g, .13, rot=a); x, _, z = at(.43); k.cyl(x, 0, z - .03, .29, .06, g, .25, rot=a); x, _, z = at(.5); k.ball(x, 0, z, .06, DARK)

def scaffold(k, w=1.0, h=1.0):
    """One bay of scaffold, a tile high: the page stacks it against what is being built."""
    for x in (-w / 2, w / 2): k.rod((x, 0, 0), (x, 0, h), .025, ST2); k.rod((x, .3, 0), (x, .3, h), .025, ST2)
    k.box(0, .15, h - .04, w + .1, .36, .04, '#a67a52', .008); k.rod((-w / 2, 0, .05), (w / 2, 0, h - .08), .016, ST2)

# how far the camera looks above each model's foot (tiles), so that the front of its shadow stays in the picture
UP = {'w_stand': .8, 'w_walk': .8, 'w_carry': .8, 'w_part': .8, 'w_shed': .4, 'w_jetty': .7, 'w_canopy': .3, 'w_hedge': .1, 'w_glass': .4, 'w_tower': 2.3, 'w_scaffold': .4, 'w_bell': .3}

def plan(add):
    """Adds the workshop's pictures to render.py's plan. Three headings, as the carts have (the west side is the east mirrored): so square a body looks bent on
    a slant. Four frames make a walk of eight: the other half is the same with left for right, mirrored to the south and north and the same picture to the east.
    From behind the block can't be seen, so nobody is drawn carrying north. One bell: the page turns it on its beam."""
    R = (2.6, 3.4); add('w_stand_S', builder, box=R)
    for f in range(4): [add(f'w_walk_{w}_{f}', builder, 'walk', f, w, box=R) for w in ('S', 'E', 'N')]; [add(f'w_carry_{w}_{f}', builder, 'carry', f, w, box=R) for w in ('S', 'E')]
    for i, parts in enumerate(('l', 'lb', 'lba')): add(f'w_part_{i}', builder, 'stand', 0, 'S', parts, box=R)
    add('w_shed', shed, box=(11, 6)); add('w_jetty', jetty, box=(3, 4)); add('w_canopy', canopy, box=(5, 5)); add('w_hedge_E', hedge, 'E', box=(3, 3)); add('w_hedge_N', hedge, 'N', box=(3, 3))
    add('w_glass_frame', glasshouse, False, box=(7, 6)); add('w_glass', glasshouse, box=(7, 6)); add('w_tower', belltower, box=(6.6, 9)); add('w_scaffold', scaffold, box=(2.4, 3)); add('w_bell', bell, box=(2, 3))
