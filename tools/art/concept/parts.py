"""Models the concept pictures need and the game does not have yet: the robot with a body like a person's, before and after it wakes,
and the furniture of the hall, the factory and the two universities. Built as models.py builds: from boxes, cylinders and balls."""
import math, random
import bpy
import models as m
import pose
import works
from models import mat, W1, W2, W3, STEEL, DARK, SHELL

WAYS = dict(pose.TURN, W=90, SW=135, NW=45)
OR = '#ff5c0a'   # the lab's orange, lit
BLANK, AWAKE, JOINT = '#9da2ab', '#dfe2e8', '#3a3e46'
GOWN = '#23252d'


def android(k, kind='stand', f=0, way='S', state='blank', gown=False, only=None, tone=None):
    """The game's own robot (tools/art/works.py): steel and orange, as tall as a person, its face one dark pane.
    blank: as the factory makes it, the pane dark. waking: two eyes just coming on. awake: an AI robot: two warm eyes in the pane, and the fin on
    its head lit, so that it is known from behind. gown: an AI researcher: the same, in a short dark gown.
    only: the parts the line has fitted so far, of legs, torso, arms, head."""
    works.TURN = WAYS; works.builder(k, kind, f, way, 'lbah' if only is None else ''.join({'legs': 'l', 'torso': 'b', 'arms': 'a', 'head': 'h'}[x] for x in only))
    j = pose.figure(kind, f); a = math.radians(WAYS[way]); cos, sin = math.cos(a), math.sin(a); T = lambda p: (p[0] * cos - p[1] * sin, p[0] * sin + p[1] * cos, p[2]); hip, chest, head = j['hip'], j['chest'], j['head']
    def b(p, w, d, h, mm, bev=.02): o = k.box(*T(p), w, d, h, mm, bev); o.rotation_euler = (0, 0, a); return o
    if state != 'blank' and (only is None or 'head' in only):
        g = mat('#ffb04a', .5, 4.5 if state == 'awake' else 1.0)
        for x in (-.085, .085): b((x, head[1] + .178, head[2] - .05), .075, .02, .07, g, .008)
        if state == 'awake': b((0, head[1] - .04, head[2] + .165), .11, .17, .025, mat(OR, .5, 2.2), .01)
    if gown:  # the gown: a short dark cape from the shoulders to below the hips
        o = k.cyl(*T((0, chest[1] - .02, hip[2] - .2)), .36, chest[2] - hip[2] + .22, mat(GOWN, .95, kind='cloth'), .27); o.scale = (1, .82, 1); o.rotation_euler = (0, 0, a)


def wallscreen(k, w=2.4, kind=0):
    """A training room's wall screen: dark glass, the room's work in orange, the bar under it."""
    k.box(0, 0, .55, w, .06, .95, '#15171b', .02); k.box(0, -.035, .6, w - .1, .01, .85, mat('#0c0d10', .2), 0); r = random.Random(kind); g = mat(OR, .5, 2.2)
    if kind % 3 == 0:
        for i in range(9): k.box(-w / 2 + .3 + i * (w - .6) / 8, -.045, .78, (w - .6) / 12, .01, .1 + .5 * (i / 8) ** 1.3 * r.uniform(.7, 1), g, 0)
    elif kind % 3 == 1:
        for i in range(4): k.box(-.25 + r.uniform(-.1, .1), -.045, .85 + i * .14, r.uniform(.7, 1.3), .01, .05, g, 0)
    else:
        for i in range(5):
            for jx in range(7):
                if r.random() < .6: k.box(-.55 + jx * .18, -.045, .8 + i * .12, .12, .01, .08, g, 0)
    k.box(-w * .15, -.045, .66, w * .6, .01, .035, g, 0)


def pew(k, w=4.0):
    """A bench with a tall back, for a hall of rows."""
    for x in (-w / 2 + .05, 0, w / 2 - .05): k.box(x, .02, 0, .07, .5, .32, W2, .01)
    k.box(0, 0, .3, w, .46, .06, W1, .02); k.box(0, .25, .3, w, .07, .62, W2, .02); k.box(0, .25, .9, w + .04, .1, .05, W3, .015)
    for x in (-w / 2, w / 2): k.box(x, .05, 0, .08, .56, .8, W2, .03)


def lectern(k):
    k.box(0, 0, 0, .6, .5, .08, W2, .02); k.box(0, 0, .08, .16, .16, .95, W2, .02); k.box(0, -.05, 1.0, .7, .5, .05, W1, .015, tip=.35); k.box(0, -.07, 1.05, .5, .34, .03, '#e9dcc0', .005, tip=.35)
    k.cyl(.3, .15, 1.0, .015, .3, DARK); k.ball(.3, .12, 1.32, .06, mat('#ffd27a', .5, 2.5))


def sconce(k): k.box(0, 0, 1.3, .1, .12, .1, DARK, .01); k.ball(0, -.1, 1.42, .09, mat('#ffd27a', .5, 2.2))


def ring(k, x, y, z, r, t, mm, n=48, axis='y'):
    """A flat ring standing up, facing south."""
    V = []; F = []; q = 8
    for i in range(n):
        for j in range(q): u, v = i / n * 6.2832, j / q * 6.2832; V.append(((r + t * math.cos(v)) * math.cos(u), t * math.sin(v), (r + t * math.cos(v)) * math.sin(u)))
        F += [(i * q + j, i * q + (j + 1) % q, ((i + 1) % n) * q + (j + 1) % q, ((i + 1) % n) * q + j) for j in range(q)]
    me = bpy.data.meshes.new('ring'); me.from_pydata(V, [], F); o = bpy.data.objects.new('ring', me); o.location = (x, y, z)
    for p in me.polygons: p.use_smooth = True
    return k.put(o, mm)


def rose(k, r=1.7, panes=11, on=(2, 7), glow=3.4):
    """The hall's great round window: a pane for each of the eleven training rooms round the Machine's light, behind stone tracery. The two lessons
    that are going in are lit; the rest wait. White only at the very middle. Stands against a wall, facing south."""
    def disc(x, z, rr, mm, y=0): o = k.cyl(0, 0, 0, rr, .05, mm, n=40, rot=(math.pi / 2, 0, 0)); o.location = (x, y, z)
    disc(0, 0, r, mat('#7a2c08', .6, .35), .03); disc(0, 0, r * .3, mat('#ff6a14', .5, glow)); disc(0, 0, r * .13, mat('#fff0d8', .5, glow * 2.2), -.02)
    ST = '#5a5560'; ring(k, 0, -.03, 0, r, .1, ST); ring(k, 0, -.03, 0, r * .32, .06, ST)
    for i in range(panes):
        t = 1.5708 - i / panes * 6.2832; k.rod((r * .32 * math.cos(t), -.03, r * .32 * math.sin(t)), (r * math.cos(t), -.03, r * math.sin(t)), .04, ST)
        t2 = t - 3.1416 / panes; x, z = r * .67 * math.cos(t2), r * .67 * math.sin(t2); disc(x, z, r * .21, mat(OR, .5, glow * .95) if i in on else mat('#5a2208', .6, .25), -.005); ring(k, x, -.03, z, r * .21, .035, ST, 20)


# ---- the factory ----
def farm(k, tx, ty, tz, hold=None):
    """A robot arm bolted to the floor, its hand at (tx, ty, tz) from its foot. hold: what it holds, 'arm' or 'head' or 'torch'."""
    from mathutils import Vector
    base = Vector((0, 0, .5)); d = Vector((tx, ty, tz)) - base; mid = base + d * .5 + Vector((0, 0, max(.25, 1.25 - d.length * .35)))
    k.cyl(0, 0, 0, .34, .1, DARK); k.cyl(0, 0, .1, .22, .42, SHELL, .17); k.ball(*base, .15, '#c9652c'); k.rod(base, mid, .09, SHELL); k.ball(*mid, .12, '#c9652c'); k.rod(mid, (tx, ty, tz + .12), .065, SHELL, r2=.05); k.rod((tx, ty, tz + .12), (tx, ty, tz), .035, DARK)
    if hold == 'torch': k.ball(tx, ty, tz - .03, .07, mat('#dff0ff', .4, 14))
def pallet(k): k.box(0, 0, 0, .86, .62, .09, '#3a3d42', .02); k.box(0, -.3, .02, .86, .04, .08, '#e6c34a', .005); k.box(0, .3, .02, .86, .04, .08, '#e6c34a', .005)
def bin_parts(k, what='limb'):
    """An open crate of parts from the freight wagons: limbs laid in rows, or heads, faces up."""
    k.box(0, 0, 0, 1.3, .85, .1, W2, .01)
    for x in (-.63, .63): k.box(x, 0, .1, .05, .85, .4, W3, .01)
    for y in (-.4, .4): k.box(0, y, .1, 1.3, .05, .4, W3, .01)
    if what == 'limb':
        for i in range(6): k.rod((-.5 + i * .2, -.3, .3 + (i % 2) * .07), (-.5 + i * .2, .3, .3 + (i % 2) * .07), .052, '#70747c'); k.ball(-.5 + i * .2, .02, .3 + (i % 2) * .07, .06, JOINT)
    else:
        for i in range(6): x, y = -.4 + (i % 3) * .4, -.2 + (i // 3) * .4; k.box(x, y, .14, .33, .3, .3, '#70747c', .09); k.box(x, y - .12, .3, .26, .05, .13, mat('#101317', .25), .02)
def hook(k, h=.9): k.box(0, 0, h + .9, .22, .16, .1, DARK, .02); k.rod((0, 0, h + .9), (0, 0, h + .25), .018, STEEL); k.box(0, 0, h + .18, .5, .05, .05, STEEL, .01)
def booth(k, w=2.6):
    """The paint booth, its near side left off: a lit back wall, a frame, nozzles."""
    k.box(0, .75, 0, w, .12, 2.0, '#c9ccd2', .02); k.box(0, .68, .15, w - .3, .03, 1.7, mat('#f2f6ff', .5, 1.1), 0)
    for x in (-w / 2, w / 2): k.box(x, 0, 0, .12, 1.6, 2.0, '#aeb4bc', .02); k.box(x, -.8, 0, .14, .14, 2.0, STEEL, .02)
    k.box(0, -.8, 1.95, w + .14, .14, .1, STEEL, .02)
    for x in (-.8, .8): k.rod((x, -.7, 1.9), (x * .7, -.45, 1.5), .03, DARK); k.ball(x * .7, -.45, 1.5, .05, '#c9652c')
def scanner(k):
    """The last station: a ring that goes over a finished body, and a lamp that says it passed."""
    for x in (-.75, .75): k.box(x, 0, 0, .14, .3, 2.0, STEEL, .02)
    k.box(0, 0, 2.0, 1.64, .3, .12, STEEL, .02); ring2 = [k.box(.62 * math.cos(i / 16 * 6.283), .62 * math.sin(i / 16 * 6.283), 1.02, .26, .06, .07, mat('#8dffc0', .5, 3), .01, i / 16 * 6.283 + 1.5708) for i in range(16)]
    k.box(.75, -.17, 1.5, .1, .04, .2, mat('#8dffc0', .5, 4), .01)
def lampshade(k): k.rod((0, 0, 1.0), (0, 0, .3), .012, DARK); k.cyl(0, 0, 0, .34, .3, '#2e3238', .1); k.cyl(0, 0, -.01, .26, .03, mat('#ffe9c4', .5, 5))
