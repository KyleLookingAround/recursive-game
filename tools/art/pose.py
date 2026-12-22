"""How a person stands, walks and sits: joint positions, shared by every rendered frame (tools/art/render.py).

Units are tiles; z is up; a figure faces +y in its own space and is turned afterwards. Feet are placed first and the knees
follow (two-bone IK), so a planted foot stays where it is while the body passes over it: nobody slides. One walk cycle
carries the body 2 * STEP tiles, and the game picks the frame from the distance walked, never from a clock.
"""
import math

HIP, SHOULDER, HEAD = .50, .90, 1.17   # heights: big heads and short legs, as a model figure has, so a face reads at 24 px
THIGH = SHIN = .245
UPPER, LOWER = .2, .2
STEP = .5                                # tiles the body travels while one foot is down
FRAMES = 8


def bend(a, c, l1, l2, way):
    """The joint between a and c for bones l1, l2, bent towards the vector `way`."""
    d = [q - p for p, q in zip(a, c)]; n = math.sqrt(sum(v * v for v in d)) or 1e-6; m = min(n, (l1 + l2) * .999)
    t = (l1 * l1 - l2 * l2 + m * m) / (2 * m); h = math.sqrt(max(0, l1 * l1 - t * t)); u = [v / n for v in d]
    k = sum(p * q for p, q in zip(way, u)); w = [p - k * q for p, q in zip(way, u)]; e = math.sqrt(sum(v * v for v in w)) or 1
    return [p + q * t + r / e * h for p, q, r in zip(a, u, w)]


def foot(ph):
    """A foot at phase ph (0..1): down and passing back for the first half, up and swinging forward for the second."""
    if ph < .5: return STEP * (.5 - 2 * ph), 0.
    q = (ph - .5) * 2; e = q * q * (3 - 2 * q); return STEP * (e - .5), .11 * math.sin(math.pi * q)


def figure(kind='stand', f=0):
    """The joints of one frame: kind is walk, carry, stand, talk, lean, type, sit or mug; f the frame."""
    ph = f / FRAMES; lift = 0; tilt = 0; hip = HIP; fy = [(0, 0), (0, 0)]; hands = None; nod = 0; feet_y = 0
    if kind in ('walk', 'carry'):
        fy = [foot(ph), foot((ph + .5) % 1)]; hip = HIP - .012 + .022 * math.cos(4 * math.pi * (ph - .25)); tilt = .05
    if kind in ('type', 'sit'): hip = .40
    hipy = 0; sy = tilt; sz = hip + (SHOULDER - HIP)
    if kind == 'lean': tilt = .27; sy = tilt; sz -= .07; hipy = -.06; nod = .06
    if kind in ('type', 'sit'): sy = .04 if kind == 'type' else -.03
    legs = []
    for i, x in enumerate((-.095, .095)):
        a = [x, hipy, hip]
        if kind in ('type', 'sit'): c = [x * 1.15, .27 + .03 * i, .07]
        else: c = [x, fy[i][0], .07 + fy[i][1]]
        legs.append((a, bend(a, c, THIGH, SHIN, (0, 1, .15)), c))
    arms = []
    for i, x in enumerate((-.225, .225)):
        a = [x, sy, sz]; s = -1 if i == 0 else 1
        if kind == 'walk': c = [x * 1.12, sy - .95 * fy[i][0] * .55 + .02, sz - .375 + .05 * abs(fy[i][0])]; way = (0, -1, 0)
        elif kind == 'carry': c = [x * .62, sy + .29, sz - .22]; way = (s * .5, -.3, -1)
        elif kind == 'talk':
            up = (.5 - .5 * math.cos(2 * math.pi * f / 4)) if i == 1 else .1; c = [x * (1.1 + .25 * up), sy + .16 + .16 * up, sz - .33 + .25 * up]; way = (s, -.4, -.6)
        elif kind == 'lean':
            c = [x * 1.0, sy + .2, sz - .3] if i == 0 else [x * (.7 + .25 * (f % 2)), sy + .27 + .06 * (f % 2), sz - .25]; way = (s, -.6, 0)
        elif kind == 'type': c = [x * .62, sy + .29, sz - .2 + .025 * ((f + i) % 2)]; way = (s * .6, -.3, -1)
        elif kind == 'mug' and i == 1: up = f % 2; c = [x * (.75 - .4 * up), sy + .22 - .04 * up, sz - .16 + .2 * up]; way = (s, -.2, -1)
        elif kind == 'sit': c = [x * .62, sy + .26, sz - .27]; way = (s * .6, -.3, -.6)
        else: c = [x * 1.1, sy + .03, sz - .385]; way = (0, -1, 0)
        arms.append((a, bend(a, c, UPPER, LOWER, way), c))
    return {'hip': [0, hipy, hip], 'chest': [0, sy, sz], 'head': [0, sy + .03 + nod, sz + (HEAD - SHOULDER) - (.03 if nod else 0)], 'legs': legs, 'arms': arms, 'kind': kind}


# every frame rendered: (kind, frames, headings). Headings: S faces the camera; the game mirrors SE, E and NE for the west side
SHEET = [('walk', FRAMES, ('S', 'SE', 'E', 'NE', 'N')), ('carry', FRAMES, ('S', 'E', 'N')), ('stand', 1, ('S', 'SE', 'E', 'NE', 'N')), ('talk', 4, ('SE', 'E')),
         ('lean', 2, ('S', 'E', 'N')), ('type', 2, ('S', 'E', 'N')), ('sit', 1, ('S', 'E')), ('mug', 2, ('S', 'SE'))]
TURN = {'N': 0, 'NE': -45, 'E': -90, 'SE': -135, 'S': 180}
