"""Models the concept pictures need and the game does not have yet: the robot with a body like a person's, before and after it wakes,
and the furniture of the hall, the factory and the two universities. Built as models.py builds: from boxes, cylinders and balls."""
import math, random
import bpy
import models as m
import pose
from models import mat, W1, W2, W3, STEEL, DARK, SHELL

WAYS = dict(pose.TURN, W=90, SW=135, NW=45)
OR = '#ff7a1c'   # the lab's orange, lit
BLANK, AWAKE, JOINT = '#9da2ab', '#dfe2e8', '#3a3e46'
GOWN = '#23252d'


def android(k, kind='stand', f=0, way='S', state='blank', gown=False):
    """A robot built like a person, standing as the game's people stand (pose.py), so it can walk, sit and type.
    blank: as the factory makes it: grey, its face dark, its head down. waking: the eyes just coming on. awake: an AI robot: pale shell, eyes,
    collar, ears and chest lit orange, head up. gown: an AI researcher: the same, in a short dark gown."""
    j = pose.figure(kind, f); a = math.radians(WAYS[way]); cos, sin = math.cos(a), math.sin(a); T = lambda p: (p[0] * cos - p[1] * sin, p[0] * sin + p[1] * cos, p[2])
    on = state != 'blank'; shell = AWAKE if state == 'awake' else BLANK; lit = mat(OR, .5, 5 if state == 'awake' else 1.6) if on else None
    def b(p, w, d, h, mm, bev=.02, tip=0): o = k.box(*T(p), w, d, h, mm, bev); o.rotation_euler = (tip, 0, a); return o
    for A, K, C in j['legs']:
        k.rod(T(A), T(K), .075, shell, r2=.062); k.ball(*T(K), .068, JOINT); k.rod(T(K), T(C), .058, shell, r2=.05); b((C[0], C[1] + .05, max(0, C[2] - .07)), .13, .22, .075, JOINT, .025)
    hip, chest, head = j['hip'], j['chest'], j['head']; body = GOWN if gown else shell
    b((0, (hip[1] + chest[1]) / 2, hip[2] - .06), .37, .24, chest[2] - hip[2] + .12, body, .08)
    b((0, hip[1], hip[2] - .02), .385, .255, .05, lit if state == 'awake' else '#6d737d', .01)
    b((0, chest[1] + .125, chest[2] - .17), .1, .02, .1, lit or mat('#15181d', .3), .008)
    if gown:  # the gown: a short dark cape from the shoulders to below the hips, its hem lit
        o = k.cyl(*T((0, (hip[1] + chest[1]) / 2 - .02, hip[2] - .16)), .31, chest[2] - hip[2] + .2, mat(GOWN, .95, kind='cloth'), .21); o.scale = (1, .8, 1); o.rotation_euler = (0, 0, a)
    for A, E, C in j['arms']:
        k.ball(*T(A), .08, GOWN if gown else JOINT); k.rod(T(A), T(E), .052, GOWN if gown else shell); k.ball(*T(E), .055, JOINT); k.rod(T(E), T(C), .046, shell); k.ball(*T(C), .06, JOINT)
    k.rod(T((0, chest[1], chest[2] + .02)), T((0, head[1], head[2] - .12)), .05, JOINT)
    nod = 0 if state == 'awake' else .09 if state == 'blank' else .04; tip = -nod * 4.5; hy, hz = head[1] + nod * .6, head[2] - nod * .5
    b((0, hy, hz - .155), .37, .31, .31, shell, .1, tip); b((0, hy + .145, hz - .1 - nod * .7), .3, .05, .16, mat('#101317', .25), .03, tip)
    if on:
        for x in (-.075, .075): b((x, hy + .172, hz - .06 - nod * .7), .07, .02, .075, lit, .008, tip)
    if state == 'awake':
        o = k.cyl(*T((0, chest[1], chest[2] + .1)), .12, .035, lit); k.cyl(*T((0, hy, hz + .155)), .06, .025, lit)
        for x in (-.19, .19): k.ball(*T((x, hy, hz - .02)), .04, lit)
    if kind == 'carry': C = j['arms'][0][2]; b((0, C[1] + .12, C[2] - .1), .42, .28, .24, '#b98a55', .015)


def wallscreen(k, w=2.4, kind=0):
    """A training room's wall screen: dark glass, the room's work in orange, the bar under it."""
    k.box(0, 0, .55, w, .06, .95, '#15171b', .02); k.box(0, -.035, .6, w - .1, .01, .85, mat('#0c0d10', .2), 0); r = random.Random(kind); g = mat(OR, .5, 3.2)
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


def rose(k, r=1.7, spokes=12, lit=7, glow=6):
    """The hall's great round window: the Machine's light behind stone tracery, a petal for every training room. Stands against a wall, facing south."""
    k.cyl(0, .02, -r, r, .05, mat('#ff5a10', .5, glow * .4), n=64, rot=(math.pi / 2, 0, 0)).location = (0, .02, 0)
    k.cyl(0, 0, 0, r * .3, .06, mat('#ff8a30', .5, glow * .8), n=32, rot=(math.pi / 2, 0, 0)).location = (0, -.01, 0)
    ST = '#5a5560'; ring(k, 0, -.03, 0, r, .1, ST); ring(k, 0, -.03, 0, r * .32, .06, ST)
    for i in range(spokes):
        t = i / spokes * 6.2832; k.rod((r * .32 * math.cos(t), -.03, r * .32 * math.sin(t)), (r * math.cos(t), -.03, r * math.sin(t)), .045, ST)
        t2 = t + 3.1416 / spokes; ring(k, r * .78 * math.cos(t2), -.03, r * .78 * math.sin(t2), r * .19, .035, ST, 20)
