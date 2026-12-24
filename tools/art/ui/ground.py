"""The ground under the interface pictures: the river's home view at 90 minutes, from today's plan (no barge, the servers by the first green), and one
room close up. It runs tools/art/concept/place3d.py with another window on the plan and a few changes, so that file stays as the river's builder has it.

  PYTHONPATH=<a folder with bpy 5.3> python3 tools/art/ui/ground.py home|grading out.jpg [samples]

`home` is wider than a phone's home view at the top and the bottom, so that a direction with a smaller header has ground to show."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); C = os.path.join(HERE, '../concept'); sys.path[:0] = [C, os.path.join(HERE, '..')]
what, out = sys.argv[1:3]; spp = sys.argv[3] if len(sys.argv) > 3 else '24'
WIN = {'home': (-.2, -5.4, 23.0, 44.8, 33.62), 'grading': (15.0, 3.6, 24.8, 24.81, 780 / 9.8)}[what]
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
# what nobody has judged yet stands outside grading's door: 58% of the runs are judged at this minute
swap("# ---- the picture ----", """hq = random.Random(7)
for hx_, hy_, n_ in ((17.0, 13.55, 9), (17.55, 13.75, 14), (18.15, 13.6, 11), (18.75, 13.8, 16), (19.3, 13.6, 12), (19.9, 13.75, 8), (17.3, 14.2, 6), (18.45, 14.3, 10), (19.1, 14.25, 5)):
    for a_ in range(n_): box(hq.choice(('#e4e1d8', '#d9d4c6', '#e9dcc0')), hx_ + hq.uniform(-.03, .03), hy_ + hq.uniform(-.03, .03), .03 + a_ * .055, .4, .5, .045, hq.uniform(-.2, .2))
light(18.4, 14.6, 1.5, 40, WARM, .3)
# ---- the picture ----""")
sys.argv = ['place3d.py', 'river', 'home', out, '90', '1', spp]
exec(compile(src, os.path.join(C, 'place3d.py'), 'exec'), {'__name__': 'ground', '__file__': os.path.join(C, 'place3d.py')})
