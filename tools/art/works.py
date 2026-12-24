"""The workshop's models (docs/founder/PLAN.md, part 3): the builder robot, and later the shed it is made in and what it builds. Same units, light and
materials as models.py. A builder is as tall as a person, in steel and orange, with a dark face that is not lit: nothing like the small white agents."""
import math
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
        k.cyl(*T((0, head[1] - .02, head[2] - .24)), .06, .12, dark); box((0, head[1], head[2] - .15), .36, .29, .3, steel, .07); box((0, head[1] + .135, head[2] - .135), .31, .06, .245, mat('#050506', 1, kind='plain'), .04); box((0, head[1] - .04, head[2] + .14), .1, .16, .03, orange, .012)

def plan(add):
    """Adds the workshop's pictures to render.py's plan. Three headings, as the carts have (the west side is the east mirrored): so square a body looks bent on a slant."""
    for w in ('S', 'E', 'N'):
        add('w_stand_' + w, builder, 'stand', 0, w, box=(2.2, 3.4))
        for kind in ('walk', 'carry'):
            for f in range(8): add(f'w_{kind}_{w}_{f}', builder, kind, f, w, box=(2.2, 3.4))
