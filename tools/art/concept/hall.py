"""The great hall, where ninety robots wake as one the player woke before. Rows of robots from the factory sit at long desks, facing the door;
behind them the Machine's light stands in a round window of eleven panes, one for each training room, and the two lessons going in are lit.
They run down the aisle and along each row: eyes come on row by row, from the window towards the door. One person watches from the back.

  blend/bin/python tools/art/concept/hall.py out.jpg [px a tile] [samples]"""
import math, random, sys
import kit
from kit import put, box, rect, light, person, B
import models as m, parts as p

out = sys.argv[1]; ppt = float(sys.argv[2]) if len(sys.argv) > 2 else 70; kit.start(samples=int(sys.argv[3]) if len(sys.argv) > 3 else 96, sky=.07, moon=.4)
W, D = 12, 16; STONE, STONE2, CAP = '#6b655f', '#5a554f', '#8a837a'; lit = lambda g=3: dict(rough=.5, glow=g)

# the ground outside: meadow, a stone apron, the path up from the factory
rect('#16281b', -30, -30, 42, 48, -.06, .05); rect('#39332e', -.9, -.9, W + .9, D + .9, -.02, .03); rect('#39332e', W / 2 - 1.3, D, W / 2 + 1.3, 30, -.02, .03); rect('#39332e', W, 12.2, 30, 14.2, -.02, .03)
for x, y, t, s in ((-2.6, 3, 'tree', 1.5), (-3.2, 9.5, 'tree', 1.3), (15, 1.5, 'tree', 1.45), (14.6, 7, 'tree', 1.2), (-2.4, 15.5, 'bush', 1.3), (2.2, 18.6, 'bush', 1.2), (9.9, 18.9, 'bush', 1.3)):
    put(m.tree if t == 'tree' else m.bush, x, y, s=s)
# floor: dark stone squares, the Machine hall's own; the dais
for i in range(W):
    for j in range(D): rect('#2b2835' if (i + j) % 2 else '#211f29', i, j, i + 1, j + 1, 0, .02)
rect('#35323c', 0, 0, W, 2.5, .02, .16); rect('#423e4b', 3.6, .2, 8.4, 2.2, .18, .1)
# walls: the north one tall and gabled, with the window; the sides thick, with buttresses; the south one low, its doors open
V = [(-.5, -.5, 0), (W + .5, -.5, 0), (W + .5, -.5, 3.6), (W / 2, -.5, 5.6), (-.5, -.5, 3.6)]; B(STONE).mesh(V + [(x, y + .5, z) for x, y, z in V], [(0, 1, 2, 3, 4), (9, 8, 7, 6, 5), (0, 5, 6, 1), (1, 6, 7, 2), (2, 7, 8, 3), (3, 8, 9, 4), (4, 9, 5, 0)])
for sx in (-.25, W + .25):
    for j in range(8): h = 3.4 - j * .42; box(STONE, sx, 1 + j * 2, 0, .5, 2, h); box(CAP, sx, 1 + j * 2, h, .6, 2.04, .08)
    for j in range(5): y = j * 4 - .1; h = 3.7 - j * .84; box(STONE2, sx + (-.45 if sx < 0 else .45), y, 0, .5, .7, h); box(CAP, sx + (-.45 if sx < 0 else .45), y, h, .6, .8, .1)
for x0, x1 in ((-.5, W / 2 - 1.2), (W / 2 + 1.2, W + .5)): rect(STONE, x0, D, x1, D + .5, 0, .45); rect(CAP, x0 - .03, D - .03, x1 + .03, D + .53, .45, .06)
for sx in (-1, 1): box(m.W2, W / 2 + sx * 1.55, D + .95, 0, .12, 1.1, 1.5, sx * .5); box(STONE2, W / 2 + sx * 1.25, D + .25, 0, .4, .6, 1.3); box(CAP, W / 2 + sx * 1.25, D + .25, 1.3, .5, .7, .1)
put(p.rose, W / 2, 0, z=3.0)
for x in (1.6, 3.1, 8.9, 10.4):  # tall windows: the evening outside, a little warm from the lamps
    box('#8fa8c8', x, .02, 1.0, .5, .06, 1.9, **lit(.22)); box(STONE2, x, .03, 1.0, .08, .1, 1.9); box(CAP, x, .05, .9, .7, .14, .1)
# what the Machine has learned: a cable in from under the window, down the aisle and along each row, lit as far as it has gone
rows = [3.9 + i * 1.28 for i in range(9)]; wave = 4
box(p.OR, W / 2, 0.1, .3, .28, .2, 1.1, **lit(1.8)); rect(p.OR, W / 2 - .16, .2, W / 2 + .16, rows[wave] + .98, .28 if 0 else .02, .03, **lit(1.8))
rect(p.OR, W / 2 - .16, .2, W / 2 + .16, 2.5, .28, .03, **lit(1.8)); rect('#3a2a22', W / 2 - .16, rows[wave] + .98, W / 2 + .16, D - .4, .02, .03)
for i, y in enumerate(rows):
    on = i <= wave
    for x0, x1 in ((.8, W / 2 - .16), (W / 2 + .16, W - .8)):
        if on: rect(p.OR, x0, y + .86, x1, y + .98, .02, .03, **lit(1.8 if i < wave else .7))
        else: rect('#3a2a22', x0, y + .86, x1, y + .98, .02, .03)
# the front: a plain table, and at it the one robot the player woke and sent: the whole hall wakes as that one
[box('#3d2a1d', W / 2 + sx, 1.75, .28, .12, .7, .62) for sx in (-1.15, 1.15)]; box('#4a3323', W / 2, 1.75, .9, 2.7, .9, .07)
put(p.android, W / 2, 1.05, 'stand', 0, 'S', 'awake', z=.28)
# the rows. Awake at the window's end, waking where the light has just come, dark towards the door; the last rows still filling
q = random.Random(4)
for i, y in enumerate(rows):
    for cx in (3.0, 9.0):
        put(p.pew, cx, y, 4.0); box(m.W1, cx, y + .62, .58, 4.1, .34, .05); box(m.W2, cx, y + .76, 0, 4.1, .05, .6)   # a desk along the front of each bench
        for n in range(5):
            x = cx - 1.6 + n * .8
            if i == 7 and cx > 6 and n > 2: continue
            if i == 8 and (cx > 6 or n < 2): continue
            st = 'awake' if i < wave else 'blank'
            if i == wave: st = 'awake' if (cx < 6 and n > 2) or (cx > 6 and n < 1) else 'waking'  # the light runs out from the aisle
            put(p.android, x, y + .08, 'sit', 0, 'S', st)
    if i <= wave: light(W / 2, y + .95, .5, 14 if i < wave else 6, (1, .36, .1), .2)
# coming in: bodies from the factory up the path and in at the south door, heads down; and two who are awake, on their way out by the west door
for n, (x, y, w, f) in enumerate(((6.5, 15.5, 'N', 1), (6.3, 14.2, 'NW', 5), (5.4, 13.6, 'W', 2), (6.2, 17.0, 'N', 6), (5.8, 18.3, 'N', 3), (6.3, 19.6, 'N', 0), (5.9, 20.9, 'N', 4), (6.2, 22.2, 'N', 7))): put(p.android, x, y, 'walk', f, w, 'blank')
rect('#35323c', -.5, 2.9, .1, 4.3, .0, 3.0) if 0 else None
put(p.android, 1.3, 2.9, 'walk', 2, 'W', 'awake'); put(p.android, 3.2, 2.95, 'walk', 6, 'W', 'awake'); put(p.android, -1.6, 3.4, 'walk', 4, 'SW', 'awake'); rect('#39332e', -6, 2.6, -.5, 4.2, -.02, .03)
person(9.6, 15.0, 'stand', 0, 'N', '#f2b632', 2); light(9.6, 15.5, 2.4, 190, (1, .82, .56), .2, 60)   # one person, by the door
# light: the window is the brightest thing; a lamp on each side wall; the evening at the door
light(W / 2, .9, 3.0, 2600, (1, .3, .06), .9)
for y in (5, 9, 13):
    for x, s in ((.15, 1), (W - .15, -1)): put(p.sconce, x, y - .5); light(x + s * .3, y - .5, 1.45, 28, (1, .8, .5), .1)
light(W / 2, D + 1.5, 2.2, 60, (.6, .75, 1), .6); [light(x, y, 3.6, w_, c_, .6) for x in (3, 9) for y, w_, c_ in ((5.2, 230, (1, .62, .36)), (8.6, 200, (1, .7, .46)), (12.2, 230, (.9, .86, .8)))]; light(-1.4, 3.4, 1.9, 40, (1, .8, .5), .2); put(m.post, -1.2, 4.6); put(m.post, W / 2 + 2.2, D + 1.6); light(W / 2 + 2.2, D + 1.9, 1.7, 40, (1, .8, .5), .1)
kit.render(out, -3, -5.25, W + 3, 21.75, ppt)
