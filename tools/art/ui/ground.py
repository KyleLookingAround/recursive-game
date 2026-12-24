"""The ground under the interface pictures: the river's home view at 90 minutes, from today's plan (no barge, the servers by the first green), and one
room close up. It runs tools/art/concept/place3d.py with another window on the plan and a few changes, so that file stays as the river's builder has it.

  PYTHONPATH=<a folder with bpy 5.3> python3 tools/art/ui/ground.py first|home|late|grading|tower out.jpg [samples]

first: minute 1, close up. home, late: the home view at 90 and 240. grading, tower: one room, at 90."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); C = os.path.join(HERE, '../concept'); sys.path[:0] = [C, os.path.join(HERE, '..')]
what, out = sys.argv[1:3]; spp = sys.argv[3] if len(sys.argv) > 3 else '24'
WIN = {'home': (-.2, -3.555, 23.0, 46.645, 33.62), 'late': (-.2, -3.555, 23.0, 46.645, 33.62), 'first': (-.4, -2.6, 16.8, 34.62, 780 / 17.2), 'grading': (15.0, 3.6, 24.8, 24.81, 780 / 9.8), 'tower': (7.4, 28.1, 15.8, 46.28, 780 / 8.4)}[what]
MIN = {'first': 1, 'late': 240}.get(what, 90)
src = open(os.path.join(C, 'place3d.py'), encoding='utf-8').read()
def swap(a, b):
    global src
    assert a in src, a
    src = src.replace(a, b)
swap("X0, Y0, X1, Y1 = (hx - .0, hy, hx + 23.2, hy + 41.2) if HOME else P.all", f"X0, Y0, X1, Y1 = {WIN[:4]}")
swap("33.62 if HOME", f"{WIN[4]} if HOME")
swap("dress.home(out, out, T); return", "return")
swap("        k = 33.62; im.resize", f"        k = {WIN[4]}; im.resize")
swap("fill='#5fd08a', width=24", "fill='#2c3a33', width=24"); swap("fill='#e8564a', width=22", "fill='#40302f', width=22")   # grading's sign rests dark
# what isn't built yet is drawn on the ground as a blueprint is, in pale blue: orange is for what you can press
BLUE = "B('#8cc4f0', **lit(1.1))"
swap("[B(OR, **lit(1.4)).box(cx + 3.6", f"[{BLUE}.box(cx + 3.6"); swap("for a in dense(Q, .62): B(OR, **lit(2)).box", f"for a in dense(Q, .62): {BLUE}.box")
# what nobody has judged yet stands outside grading's door: 58% of the runs are judged at this minute
swap("# ---- the picture ----", """hq = random.Random(7)
PILE = {'': [], 'late': [(17.3, 13.55, 7), (17.85, 13.75, 10), (18.45, 13.6, 8), (19.0, 13.75, 5)]}.get('late' if T > 200 else '' if T < 60 else 'now', [(17.0, 13.55, 9), (17.55, 13.75, 14), (18.15, 13.6, 11), (18.75, 13.8, 16), (19.3, 13.6, 12), (19.9, 13.75, 8), (17.3, 14.2, 6), (18.45, 14.3, 10), (19.1, 14.25, 5)])
for hx_, hy_, n_ in PILE:
    for a_ in range(n_): box(hq.choice(('#e4e1d8', '#d9d4c6', '#e9dcc0')), hx_ + hq.uniform(-.03, .03), hy_ + hq.uniform(-.03, .03), .03 + a_ * .055, .4, .5, .045, hq.uniform(-.2, .2))
T > 60 and light(18.4, 14.6, 1.5, 40, WARM, .3)
T < 3 and rect(ST['path'], 11.62, 25.2, 12.78, 25.98, .06, .012)   # that path is short enough for its two round ends to meet and show black
# ---- the picture ----""")
# minute 1: two people, a small wooden maze (violet is what the robots build later), empty desks in grading, nobody on the bridge
swap("# ---- a room: floor, walls", '''later = furnish
def small_maze(k):
    keep = m.mat; swapc = {'#8d88ad': '#a87848', '#4b3fa0': '#c9a274', '#a29bd6': '#5f4128', '#4a4658': '#5a3c2a'}; m.mat = lambda c, *a, **w: keep(swapc.get(c, c) if isinstance(c, str) else c, *a, **w)
    try: maze_flat(k, n=5)
    finally: m.mat = keep
def furnish(i, x, y, w, h, Q):
    if T > 3 or i not in ('maze', 'grading'): return later(i, x, y, w, h, Q)
    cx, cy = x + w / 2, y + h / 2
    if i == 'grading':
        put(m.pigeon, cx - 1.55, y + .25, s=.88)
        for a in range(3): put(m.desk_s, cx + (a - 1) * 1.68, y + 1.9); put(m.chair, cx + (a - 1) * 1.68, y + 1.4, 1)
        return put(m.crate, x + .7, y + h - .5)
    put(small_maze, cx + .35, cy + .25, s=4.3 / 4.2); put(m.shelf, x + 1.3, y + .35, 2.2, 'mazes'); put(m.lamp, x + w - .5, y + h - .6); put(m.crate, x + .75, y + h - .7)
    for a, dy in enumerate((-1.1, .9)): put(m.desk_n, x + .95, cy + dy); put(m.chair, x + .95, cy + dy + .62, -1); person(x + .95, cy + dy + .55, 'type', a, 'N', 'research', a * 2)


# ---- a room: floor, walls''')
if MIN == 1:
    swap("        run = rt.uniform(0, 2); used.append(b);", "        if not town: continue\n        run = rt.uniform(0, 2); used.append(b);")
    swap("rings=((8.4, 6.05, 'sit', 'S', 'research')", "none=(), rings=((8.4, 6.05, 'sit', 'S', 'research')"); swap("(12.1, 5.8, 'stand', 'W', 'ines')))[key]", "(12.1, 5.8, 'stand', 'W', 'ines')))['none']")
    swap("if T < t <= T + (14 if T < 60 else 12)", "if T < t <= T - 1")
sys.argv = ['place3d.py', 'river', 'home', out, str(MIN), '1', spp]
exec(compile(src, os.path.join(C, 'place3d.py'), 'exec'), {'__name__': 'ground', '__file__': os.path.join(C, 'place3d.py')})
