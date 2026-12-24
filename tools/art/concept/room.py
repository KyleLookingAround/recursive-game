"""AI researchers at work in a training room. The small white AI agents stand in a row at the room's own thing, as in the game now. AI researchers
are robots that came back up: they write on the board, lean over the table, and stand at a table of their own. No robot takes a person's chair:
one person still works at a desk, and at the desk beside hers the screen is on and the chair is empty.

  blend/bin/python tools/art/concept/room.py out.jpg [px a tile] [samples]"""
import math, random, sys
import kit
from kit import put, box, rect, light, person, B
import models as m, parts as p

out = sys.argv[1]; ppt = float(sys.argv[2]) if len(sys.argv) > 2 else 88; kit.start(samples=int(sys.argv[3]) if len(sys.argv) > 3 else 96, sky=.06, moon=.4)
W, D = 10, 9; CAP, FACE, FOOT = '#5a5560', '#38343d', '#211f25'; lit = lambda g=3: dict(rough=.5, glow=g); A = p.android
rect('#16301e', -30, -30, 40, 40, -.06, .05); rect('#5a5148', -.8, -.7, W + .8, D + 3.6, -.02, .03)
# the floor: the lab's warm charcoal in large tiles; the hallway below it
rect('#2c292a', 0, 0, W, D, 0, .03)
for i in range(5):
    for j in range(5):
        if (i + j) % 2: rect('#343031', i * 2, j * 1.8, i * 2 + 2, j * 1.8 + 1.8, .03, .004)
rect('#221f25', -.4, D + .5, W + .4, D + 2.9, 0, .03); put(m.runner, 5, D + 1.7); put(m.plant, 1.2, D + .9); put(m.cooler, 8.6, D + .85); put(m.notices, 2.9, D + .75)
# walls as the game builds them: a tile and a half at the back, falling to the front; the door in the south wall
box(FACE, W / 2, -.15, 0, W + .5, .3, 1.7); box(CAP, W / 2, -.15, 1.7, W + .56, .36, .08)
for sx in (-.15, W + .15):
    for j in range(4): h = 1.5 - j * .38; box(FACE, sx, 1.125 + j * 2.25, 0, .3, 2.25, h); box(CAP, sx, 1.125 + j * 2.25, h, .36, 2.28, .07)
for x0, x1 in ((-.3, 4.2), (5.8, W + .3)): rect(FACE, x0, D, x1, D + .3, 0, .3); rect(CAP, x0 - .03, D - .03, x1 + .03, D + .33, .3, .06)
# the back wall: the screen, the board with the model's own hand on it, mazes the room made
put(p.wallscreen, 6.6, .08, 3.0, 2); put(m.board_blank, 3.0, .22)
for i, (x, z, w) in enumerate(((-.7, 1.2, .9), (-.5, 1.06, 1.2), (-.65, .92, .7), (.35, 1.18, .6), (.3, 1.02, .8))): box(p.OR, 3.0 + x + w / 2, .275, z, w, .02, .05, **lit(1.5))
put(m.maze_made, .95, .1); put(m.maze_made, 9.15, .1, 5); put(m.maze_stack, 9.2, 7.6, s=.9); put(m.maze_floor, .9, 4.7, s=.9)
# the room's own thing, as its robots rebuilt it: the table, lit, a maze being run on it
TX, TY = 5.0, 4.5; put(m.maze_own, TX, TY); n = 8; tw, td = 3.7, 3.65; cs, ds = tw / n, td / n; ox, oy = TX - tw / 2, TY - td / 2; rect('#3d3660', ox, oy, ox + tw, oy + td, .575, .008, **lit(.1))
g = random.Random(5); seen = {(0, 0)}; opened = set(); st = [(0, 0)]; par = {}
while st:
    a, b = st[-1]; nb = [(a + i, b + j) for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1)) if 0 <= a + i < n and 0 <= b + j < n and (a + i, b + j) not in seen]
    if not nb: st.pop(); continue
    z = g.choice(nb); seen.add(z); par[z] = (a, b); opened |= {((a, b), z), (z, (a, b))}; st.append(z)
for a in range(n):
    for b in range(n):
        if b and ((a, b), (a, b - 1)) not in opened: box('#b9b0e0', ox + (a + .5) * cs, oy + b * ds, .583, cs + .05, .05, .03)
        if a and ((a, b), (a - 1, b)) not in opened: box('#b9b0e0', ox + a * cs, oy + (b + .5) * ds, .583, .05, ds + .05, .03)
c = (n - 1, n - 1); way = [c]
while c in par: c = par[c]; way.append(c)
for (a, b), (c_, d) in list(zip(way, way[1:]))[: int(len(way) * .7)]: rect(p.OR, ox + (min(a, c_) + .5) * cs - .06, oy + (min(b, d) + .5) * ds - .06, ox + (max(a, c_) + .5) * cs + .06, oy + (max(b, d) + .5) * ds + .06, .583, .012, **lit(1.1))
# the game's robots: in a row at the table, facing it, doing the runs
for i in range(5): put(m.robot, 3.3 + i * .85, TY + 2.95, 'N')
# AI researchers. At the board, writing; two at the table, one leaning in and one talking it over; three at desks
def desk_ai(k, south=False):
    (m.desk_s if south else m.desk_n)(k)
    if not south: k.box(.1, .125, .69, .56, .012, .34, m.mat('#ff7a2a', .4, 1.1), 0); [k.box(-.02 + i * .03, .115, .74 + i * .07, .32 - i * .06, .01, .03, m.mat('#3a1c08', .4), 0) for i in range(3)]
put(A, 2.7, 1.2, 'talk', 2, 'N', 'awake', True); put(A, TX - 2.75, TY - .5, 'lean', 0, 'E', 'awake', True)
# their own table, along the east wall: tall, pale, to stand at, its screens orange. No robot takes a person's chair
def ai_table(k):
    k.box(0, 0, 0, .7, 3.4, .08, p.JOINT, .02); [k.box(0, y, .08, .5, .12, .95, '#7d8290', .03) for y in (-1.5, 1.5)]; k.box(0, 0, 1.0, .8, 3.5, .07, '#5d6270', .03); k.box(.36, 0, 1.0, .05, 3.3, .04, m.mat(m.MADE, .4, 1.4), .01)
    for y in (-1.1, 0, 1.1): k.box(-.02, y, 1.07, .5, .78, .02, p.JOINT, .008); k.box(-.02, y, 1.09, .42, .68, .008, m.mat('#ff7a2a', .4, 1.0), 0); [k.box(-.1 + i * .1, y, 1.1, .04, .5 - i * .1, .006, m.mat('#3a1c08', .4), 0) for i in range(3)]
put(ai_table, 9.0, 4.6); [put(A, 8.25, 4.6 + dy, k_, f_, 'E', 'awake', True) for dy, k_, f_ in ((-1.1, 'type', 0), (0, 'type', 1), (1.15, 'talk', 2))]
# the people's desks, along the west wall. At one, somebody still works. At the next the screen is on, a jacket hangs over the chair, and nobody
put(m.desk_n, 1.25, 2.3)
put(lambda k: (m.chair(k, -1), k.box(0, -.23, .46, .46, .1, .4, m.mat('#c9692f', .95, kind='cloth'), .04), k.box(0, -.2, .82, .5, .16, .07, m.mat('#c9692f', .95, kind='cloth'), .03)), 1.7, 3.35, rot=-.55, key='left_chair')
put(m.desk_n, 1.25, 6.9); put(m.chair, 1.25, 7.62, -1); person(1.25, 7.55, 'type', 0, 'N', 'research', 1)
put(m.plant, .55, .75); put(m.lamp, 9.45, .9); light(9.45, 1.05, 1.3, 30, (1, .75, .45), .12)
# what else is about: a cart of data at the door, pushed by a robot; the hallway's lamp
put(m.datacart, 6.9, D + 1.6, 'E'); put(m.robot, 6.25, D + 1.62, 'E'); put(m.tree, -2.2, 1.5, s=1.5); put(m.tree, 12.2, 6.5, 6, .85, s=1.5); put(m.bush, -1.6, 9.4, s=1.2)
[light(x, y, 2.5, 330, (1, .7, .42), .4) for x in (1.7, 8.3) for y in (2.4, 6.6)]; light(W / 2, 1.6, 2.4, 200, (1, .7, .42), .4); light(W / 2, 7.9, 2.4, 160, (1, .7, .42), .4); light(6.6, 1.0, 1.2, 60, (1, .5, .2), .3); light(TX, TY, 1.6, 40, (.72, .62, 1), .4); light(W / 2, D + 1.7, 2.0, 110, (1, .78, .52), .4)
kit.render(out, -.35, -2.75, W + .35, 13.3, ppt, bloom=.35)
