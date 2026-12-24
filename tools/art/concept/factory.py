"""The robot factory, close. A line like a car plant's: parts in from the wagons, legs on a jig, the body lowered on, arms, then up on to a rail
for the head and the paint, down for the test, and out at the door on their own feet. One person, at a rail above it all.

  blend/bin/python tools/art/concept/factory.py out.jpg [px a tile] [samples]"""
import math, random, sys
import kit
from kit import put, box, rect, light, person, B
import models as m, parts as p

out = sys.argv[1]; ppt = float(sys.argv[2]) if len(sys.argv) > 2 else 56; kit.start(samples=int(sys.argv[3]) if len(sys.argv) > 3 else 96, sky=.07, moon=.45)
W, D = 13, 13.6; BR, BR2, CAP, PRIME = '#7d4b3c', '#63392f', '#9a8f84', '#767c88'; lit = lambda g=3: dict(rough=.5, glow=g); A = p.android
rect('#16301e', -30, -30, 46, 50, -.06, .05); rect('#35312e', -1.2, -1.2, W + 1.2, D + 1.4, -.02, .03); rect('#33312f', 0, 0, W, D, 0, .03)
for i in range(8):
    for j in range(8):
        if (i + j) % 2: rect('#3a3835', i * 2, j * 2.06, i * 2 + 2, j * 2.06 + 2.06, .03, .004)
# walls: the north one tall, with the works' big windows over the gallery; the south one low, the door in it
box(BR, W / 2, -.25, 0, W + 1, .5, 4.9); box(CAP, W / 2, -.25, 4.9, W + 1.1, .6, .1)
for i in range(4): x = 2.0 + i * 3.0; box('#93b4d6', x, .02, 3.05, 1.9, .05, 1.5, **lit(.28)); [box(BR2, x + a, .03, 3.05, .07, .08, 1.5) for a in (-.48, 0, .48)]; box(BR2, x, .03, 3.75, 1.9, .08, .07); box(CAP, x, .04, 2.95, 2.1, .12, .1)
for sx in (-.25, W + .25):
    for j in range(6): h = 3.6 - j * .58; box(BR, sx, 1.13 + j * 2.27, 0, .5, 2.27, h); box(CAP, sx, 1.13 + j * 2.27, h, .6, 2.3, .08)
DX = 10.3
for x0, x1 in ((-.5, DX - 1.5), (DX + 1.5, W + .5)): rect(BR, x0, D, x1, D + .5, 0, .6); rect(CAP, x0 - .03, D - .03, x1 + .03, D + .53, .6, .06)
for sx in (-1.5, 1.5): box(BR2, DX + sx * 1.12, D + .25, 0, .5, .6, 2.3); box(CAP, DX + sx * 1.12, D + .25, 2.3, .6, .7, .1)
# the gallery: a walk along the north wall, a rail, one person at it
rect('#4a4f58', 0, 0, W, 1.3, 2.5, .12); rect('#e6c34a', 0, 1.22, W, 1.3, 2.5, .13)
for i in range(14): box(m.STEEL, i, 1.26, 2.62, .05, .05, .72)
for z in (2.98, 3.32): box(m.STEEL, W / 2, 1.26, z, W, .04, .04)
for i in range(5): box(m.DARK, .5 + i * 3.0, 1.15, 0, .14, .14, 2.5)
person(7.6, 1.0, 'lean', 0, 'S', 'ines', 2, z=2.62)
for i in range(6): rect('#4a4f58', 11.8, 1.3 + i * .32, 12.9, 1.62 + i * .32, 2.5 - (i + 1) * .4, .08)   # steps down at the east end
# run A, west to east: parts, legs, body, arms
YA, YB, YC = 4.0, 7.7, 11.0
def belt(x0, x1, y): rect('#1c1d20', x0, y - .5, x1, y + .5, .03, .16); rect('#e6c34a', x0, y + .5, x1, y + .58, .03, .17); rect('#e6c34a', x0, y - .58, x1, y - .5, .03, .17); [rect('#2a2c30', x0 + .3 + a * .6, y - .46, x0 + .36 + a * .6, y + .46, .19, .006) for a in range(int((x1 - x0) / .6))]
belt(3.0, 12.4, YA)
for i, (x, y, what) in enumerate(((.85, 2.5, 'limb'), (.85, 3.5, 'limb'), (.85, 4.5, 'limb'), (.85, 5.5, 'head'))): put(p.bin_parts, x, y, what)
put(m.datacart, 2.3, 5.4, 'N', False); put(m.robot, 2.3, 6.0, 'N')
put(p.pallet, 3.9, YA, z=.19); put(A, 3.9, YA, 'stand', 0, 'S', 'blank', False, ('legs',), PRIME, z=.28)
put(p.farm, 3.9, YA - 1.25, .45, -1.15, .75, 'torch'); put(p.farm, 5.0, YA + 1.2, -.9, 1.1, .7, 'torch', rot=0); light(4.3, YA + .2, .95, 40, (.75, .88, 1), .05); light(4.4, YA + .3, 1.0, 14, (.75, .88, 1), .05)
put(p.pallet, 6.5, YA, z=.19); put(A, 6.5, YA, 'stand', 0, 'S', 'blank', False, ('legs',), PRIME, z=.28); put(A, 6.5, YA, 'stand', 0, 'S', 'blank', False, ('torso',), PRIME, z=.28 + .55)
for x in (5.45, 7.55): box(m.STEEL, x, YA - 1.5, 0, .16, .16, 3.0); box(m.STEEL, x, YA + 1.5, 0, .16, .16, 3.0); rect(m.STEEL, x - .08, YA - 1.5, x + .08, YA + 1.5, 3.0, .16)   # the gantry
rect('#e6c34a', 5.35, YA - .14, 7.65, YA + .14, 3.16, .16); box(m.DARK, 6.5, YA, 3.02, .5, .4, .3); box(m.DARK, 6.5, YA, 1.95, .03, .03, 1.1); box(m.DARK, 6.5, YA, 1.85, .46, .06, .06)
put(p.pallet, 9.2, YA, z=.19); put(A, 9.2, YA, 'stand', 0, 'S', 'blank', False, ('legs', 'torso'), PRIME, z=.28)
put(p.farm, 8.3, YA - 1.2, .55, -1.2, 1.2); put(p.farm, 10.3, YA + 1.25, -.75, 1.25, 1.2); [put(lambda k: (k.rod((0, 0, 0), (0, 0, -.38), .05, PRIME), k.ball(0, 0, 0, .075, p.JOINT)), x, YA, z=1.23, key='looselimb') for x in (8.85, 9.55)]
put(p.pallet, 11.6, YA, z=.19); put(A, 11.6, YA, 'stand', 0, 'S', 'blank', False, ('legs', 'torso', 'arms'), PRIME, z=.28)
# run B, east to west, hanging from a rail: the head, the paint, then set down
RZ = 2.55; rect(m.DARK, 1.2, YB - .09, 12.5, YB + .09, RZ, .14)
for x in (1.2, 4.9, 8.75, 12.5): [box(m.STEEL, x, YB + s, 0, .14, .14, RZ + .1) for s in (-1.3, 1.3)]; rect(m.STEEL, x - .07, YB - 1.3, x + .07, YB + 1.3, RZ + .1, .12)
rect(m.DARK, 12.4, YA + .3, 12.6, YB, RZ, .14)
def hang(x, only, tone, extra=0): put(p.hook, x, YB, .9, z=RZ - 1.9 + .02); put(A, x, YB, 'stand', 0, 'S', 'blank', False, only, tone, z=.62)
hang(11.9, ('legs', 'torso', 'arms'), PRIME); hang(10.3, ('legs', 'torso', 'arms'), PRIME); put(p.farm, 10.3, YB + 1.35, 0, 1.3, 1.95); put(A, 10.3, YB + .06, 'stand', 0, 'S', 'blank', False, ('head',), PRIME, z=.62 + .22, key='loosehead')
put(p.bin_parts, 11.9, YB + 1.6, 'head')
hang(8.6, None, PRIME); put(p.booth, 6.6, YB, 2.4); hang(6.6, None, '#e4e7ec'); light(6.6, YB + .5, 1.5, 30, (.9, .95, 1), .3)
hang(4.5, None, p.BLANK); hang(2.9, None, p.BLANK)
# each station has its own ground and its own light, so the line reads at a glance: parts, legs, body, arms, head, booth, test
def zone(x, y, w, d, col, lamp, watts=110):
    for a, b, c, e in ((x - w / 2, y - d / 2, x + w / 2, y - d / 2 + .12), (x - w / 2, y + d / 2 - .12, x + w / 2, y + d / 2), (x - w / 2, y - d / 2, x - w / 2 + .12, y + d / 2), (x + w / 2 - .12, y - d / 2, x + w / 2, y + d / 2)): rect(col, a, b, c, e, .034, .006, rough=.5, glow=.5)
    light(x, y + .3, 1.9, watts, lamp, .3, 95)
zone(1.0, 4.0, 1.9, 4.4, '#e9e4da', (1, 1, 1), 60); zone(3.9, YA, 2.4, 2.9, '#5aa9d6', (.45, .7, 1), 150); zone(6.5, YA, 2.3, 2.9, '#e6c34a', (1, .85, .3), 150); zone(9.2, YA, 2.4, 2.9, '#ff5c0a', (1, .42, .1), 170)
zone(10.3, YB + .3, 2.2, 3.0, '#b79cff', (.72, .6, 1), 150); zone(6.6, YB, 3.0, 2.4, '#f2f6ff', (1, 1, 1), 40); zone(1.7, YC - .6, 2.0, 2.2, '#8dffc0', (.5, 1, .7), 90)
# the test, where each is set on its feet, and run C: the way to the door
put(p.scanner, 1.7, YC - .6); put(A, 1.7, YC - .6, 'stand', 0, 'S', 'blank'); light(1.7, YC - .2, 1.3, 10, (.5, 1, .7), .1)
rect('#e6c34a', 2.8, YC - .5, DX + 1.2, YC - .44, .035, .005); rect('#e6c34a', 2.8, YC + .5, DX - 1.2, YC + .56, .035, .005); rect('#e6c34a', DX - 1.2, YC + .5, DX - 1.14, D, .035, .005); rect('#e6c34a', DX + 1.14, YC - .5, DX + 1.2, D, .035, .005)
for i, x in enumerate((3.3, 4.9, 6.4, 7.9, 9.3)): put(A, x, YC + (.08 if i % 2 else -.06), 'walk', (i * 3) % 8, 'E', 'blank')
for i, (x, y, w) in enumerate(((10.2, 11.9, 'SE'), (10.4, 13.2, 'S'), (10.2, 14.6, 'S'), (10.4, 16.0, 'S'), (10.2, 17.4, 'S'), (10.4, 18.8, 'S'), (10.2, 20.2, 'S'))): put(A, x, y, 'walk', (i * 3 + 1) % 8, w, 'blank')
# the yard, the way up to the university
rect('#5a5148', DX - 1.3, D + .5, DX + 1.3, 40, -.015, .03); put(m.post, DX + 2.0, D + 1.5); light(DX + 2.0, D + 1.9, 1.7, 70, (1, .8, .5), .1); put(m.post, DX - 2.0, D + 4.6); light(DX - 2.0, D + 5.0, 1.7, 70, (1, .8, .5), .1)
for x, y, s in ((2.6, 16.2, 1.5), (6.2, 17.9, 1.3), (-1.2, 17.6, 1.4), (13.6, 16.9, 1.2)): put(m.tree, x, y, s=s)
for x, y in ((4.6, 15.4), (7.9, 15.3), (12.9, 19.2), (.8, 19.3)): put(m.bush, x, y, s=1.2)
[put(m.crate, .9 + i * .85, D - .8) for i in range(3)]; put(m.crate, 1.3, D - .8, z=.45)
# light: rows of lamps under the roof that is not drawn; the door's own
for x in (2.3, 6.5, 10.7):
    for y in (3.4, 7.4, 11.2): light(x, y, 3.2, 520, (1, .74, .46), .3, 105)
light(DX, D + 1.0, 2.0, 200, (1, .74, .46), .5); light(W / 2, .9, 3.6, 120, (1, .8, .55), .5)
kit.render(out, -1.5, -5.3, W + 1.5, 18.7, ppt, bloom=.7)
