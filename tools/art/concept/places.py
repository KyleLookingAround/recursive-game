"""Three places the lab could be, as plans: every room, path, water and green, and the minute it comes. Places only; no drawing (plans.py draws
them flat, place3d.py models them). x east, y south, in tiles; a room is an outline, never only a box."""
import math

T = dict(office=0, maze=0, grading=4, sort=8, servers=10, data=14, arith=20, power=24, **{'break': 26}, tower=32, cooling=36, circuit=42, fold=52, draw=62, kernel=74, workshop=78, code=80, games=92, machine=100, arc=108, lounge=115, exam=120, station=130, hall=150, factory=170)
NAME = dict(office='your office', maze='mazes', grading='grading', sort='sorting', servers='servers', data='archive', arith='arithmetic', power='power', **{'break': 'break room'}, tower='block towers', cooling='cooling', circuit='circuits', fold='folding', draw='drawing', kernel='kernels', workshop='workshop', code='code repair', games='games', machine='the machine', arc='abstraction', lounge='library', exam='exam room', station='station', hall='great hall', factory='robot factory')
TRAIN = ('maze', 'sort', 'arith', 'tower', 'circuit', 'fold', 'draw', 'kernel', 'code', 'arc', 'games')


# ---- outlines, clockwise from the north-west ----
def rrect(x, y, w, h, r=0, n=6):
    """r: one radius, or four (north-west, north-east, south-east, south-west); a negative radius is a straight cut corner."""
    R = r if isinstance(r, tuple) else (r,) * 4; P = []
    for (cx, cy, a0), q in zip(((x, y, 180), (x + w, y, 270), (x + w, y + h, 0), (x, y + h, 90)), R):
        k = abs(q)
        if k < .01: P.append((cx, cy)); continue
        ox, oy = cx + (k if a0 in (180, 90) else -k), cy + (k if a0 in (180, 270) else -k); m = 1 if q < 0 else n
        P += [(ox + k * math.cos(math.radians(a0 + 90 * i / m)), oy + k * math.sin(math.radians(a0 + 90 * i / m))) for i in range(m + 1)]
    return P
def ell(cx, cy, a, b=None, n=40, rot=0): b = b or a; return [(cx + a * math.cos(rot + i / n * math.tau - math.pi * .75), cy + b * math.sin(rot + i / n * math.tau - math.pi * .75)) for i in range(n)]
def ngon(cx, cy, a, b, n): return ell(cx, cy, a / math.cos(math.pi / n), b / math.cos(math.pi / n), n, math.pi * .75 - math.pi / 2 - math.pi / n)
def apse(x, y, w, h, side='E', n=14):
    """A room with one round end."""
    k = h / 2 if side in 'EW' else w / 2
    if side == 'E': return [(x, y)] + [(x + w - k + k * math.sin(math.pi * i / n), y + k - k * math.cos(math.pi * i / n)) for i in range(n + 1)] + [(x, y + h)]
    if side == 'W': return [(x + w, y)] + [(x + w, y + h)] + [(x + k - k * math.sin(math.pi * i / n), y + k + k * math.cos(math.pi * i / n)) for i in range(n + 1)]
    if side == 'S': return [(x, y), (x + w, y)] + [(x + k + k * math.cos(math.pi * i / n), y + h - k + k * math.sin(math.pi * i / n)) for i in range(n + 1)]
    return [(x + w, y + h), (x, y + h)] + [(x + k - k * math.cos(math.pi * i / n), y + k - k * math.sin(math.pi * i / n)) for i in range(n + 1)]
def ring(cx, cy, r0, r1, a0, a1, n=14): P = [(cx + r1 * math.cos(math.radians(a1 + (a0 - a1) * i / n)), cy - r1 * math.sin(math.radians(a1 + (a0 - a1) * i / n))) for i in range(n + 1)]; return P + [(cx + r0 * math.cos(math.radians(a0 + (a1 - a0) * i / n)), cy - r0 * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]
def inside(P, x, y):
    c = False; n = len(P)
    for i in range(n):
        (x0, y0), (x1, y1) = P[i], P[i - 1]
        if (y0 > y) != (y1 > y) and x < (x1 - x0) * (y - y0) / (y1 - y0) + x0: c = not c
    return c
def smooth(P, step=.5):
    """A smooth line through the points (each x, y and anything more)."""
    Q = []
    for i in range(len(P) - 1):
        a, b, c, d = P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)]; n = max(2, int(math.dist(b[:2], c[:2]) / step))
        for j in range(n): t = j / n; Q.append(tuple(.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3) for k in range(len(b))))
    return Q + [tuple(P[-1])]
def ribbon(L, w=None):
    """The outline of a line with width; w, or each point's own third number."""
    A, B = [], []
    for i, p in enumerate(L): a, b = L[max(0, i - 1)], L[min(len(L) - 1, i + 1)]; dx, dy = b[0] - a[0], b[1] - a[1]; d = math.hypot(dx, dy) or 1; k = (w if w is not None else p[2]) / 2; A.append((p[0] - dy / d * k, p[1] + dx / d * k)); B.append((p[0] + dy / d * k, p[1] - dx / d * k))
    return A + B[::-1]
def fit(P):
    """The largest upright rectangle inside an outline, near its middle: where the furniture goes. x, y, w, h."""
    xs, ys = [p[0] for p in P], [p[1] for p in P]; x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys); cx = sum(xs) / len(xs); cy = sum(ys) / len(ys); best = (0,)
    for ox in range(-3, 4):
        for oy in range(-3, 4):
            mx, my = (x0 + x1) / 2 + ox * .35, (y0 + y1) / 2 + oy * .35
            for a in range(3, 15):
                w = (x1 - x0) * a / 14
                for b in range(3, 15):
                    h = (y1 - y0) * b / 14
                    if w * h <= best[0]: continue
                    if all(inside(P, mx + u * w / 2 * .985, my + v * h / 2 * .985) for u in (-1, -.5, 0, .5, 1) for v in (-1, -.5, 0, .5, 1)): best = (w * h, mx - w / 2, my - h / 2, w, h)
    return best[1:]


class Place:
    """rooms: id -> outline, minute. lawns, water, paths: what, minute, kind. marks: things that are not rooms (name, x, y, w, h, minute). streets: the
    place where people live: a line, the minutes its first and last house go up, and which sides have houses. way: how people and freight get here."""
    def __init__(s, key, name, idea, way): s.key, s.name, s.idea, s.way = key, name, idea, way; s.rooms, s.lawns, s.paths, s.water, s.bridges, s.marks, s.rail, s.streets, s.big, s.keep = {}, [], [], [], [], [], [], [], [], []; s.home = (-.2, 0); s.polar = {}; s.doors = {}
    def room(s, i, P, t=None): s.rooms[i] = (P, T[i] if t is None else t)
    def lawn(s, P, t, kind='lawn'): s.lawns.append((P, t, kind))
    def path(s, L, w, t, kind='stone'): s.paths.append((L, w, t, kind))
    def street(s, L, t0, t1, sides='LR', w=1.1, gap=2.9):
        s.streets.append((L, t0, t1, sides, w, gap))
        # a road is built only as far as its houses
        D = smooth([a[:2] for a in L], .4); n = 1 if t0 < 0 else 6; [s.path(D[len(D) * j // n: len(D) * (j + 1) // n + 1], w, t0 + (t1 - t0) * j / n, 'road') for j in range(n)]
    def houses(s, t):
        """x, y, which house, lit. A house is never on a path, a room or another house. After the Machine, windows go dark: their people were spared."""
        import random
        if getattr(s, 'built', None): return [a[:3] + (a[3] > (0 if t < 100 else .4 * min(1, (t - 100) / 140)),) for a in s.built if a[4] <= t]
        r = random.Random(7); out = []; taken = [b[1:3] for b in s.big]; Q = [q for L, w, *_ in s.paths for q in smooth([a[:2] for a in L], .8)] + [q for L, m_ in s.rail for q in smooth(L, .8)]
        for L, t0, t1, sides, w, gap in s.streets:
            D = smooth([a[:2] for a in L], .4); run = 0; last = -9; n = len(D)
            for i in range(1, n):
                run += math.dist(D[i], D[i - 1])
                if run - last < gap: continue
                last = run; dx, dy = D[i][0] - D[i - 1][0], D[i][1] - D[i - 1][1]; d = math.hypot(dx, dy) or 1; at = t0 + (t1 - t0) * i / n
                for sd in sides:
                    k = (1 if sd == 'L' else -1) * (w / 2 + 1.25 + r.uniform(0, .3)); x, y = D[i][0] - dy / d * k, D[i][1] + dx / d * k; kind, u = r.choice((1, 2, 3)), r.random()
                    if any(m_[0] == 'hedgemaze' and s.key == 'river' and m_[1] - 1.5 < x < m_[1] + m_[3] + 1.5 and m_[2] - 1.3 < y < m_[2] + m_[4] + 1.3 for m_ in s.marks) or any(math.dist((x, y), o[:2]) < 2.45 for o in out) or any(math.dist((x, y), o) < 3.6 for o in taken) or any(math.dist((x, y), a) < 1.45 for a in Q) or any(inside(P, x + a, y + b) for P, m in s.rooms.values() for a in (-1.4, 0, 1.4) for b in (-1.6, 0, 1.2)) or any(inside(P, x + a, y + b) for P, m, *_ in s.water + s.lawns for a in (-1.2, 1.2) for b in (-1, 1)): continue
                    out.append((x, y, kind, u, at))
        s.built = out + [(x, y, 2, .35 + j * .3, -1) for j, (x, y) in enumerate(s.keep)]; return s.houses(t)


def courts():
    p = Place('courts', 'A college of courts', 'Every age closes one more court round one more green, behind one gate on the High Street.', 'An old town at the gate. A tram along the High Street brings staff and parts, and takes the robots away.'); R = p.room; P = p.path; p.all = (-20, -33, 48, 60); p.home = (-.2, .8)
    P([(-20, 3.1), (48, 3.1)], 2.5, 0, 'road'); p.rail.append(([(-20, 3.3), (48, 3.3)], 0)); p.marks += [('gate', 5.7, 5.6, 2.4, 2.6, 0), ('tram', 12.6, 3.3, 0, 0, 0), ('stop', 9.4, 4.55, 3.4, .9, 4)]
    # First Court: gatehouse, your office, Mazes, Sorting, grading, the racks
    R('office', rrect(0, 6.2, 5.4, 4.9, (2.2, 0, 0, 0))); R('maze', rrect(8.3, 5.6, 8.6, 6.8, (0, 0, 0, 0))); R('sort', apse(17.8, 6.0, 5.2, 6.0, 'N')); R('grading', rrect(0, 12.8, 6.0, 7.0, (0, 0, 0, -1.3))); R('servers', rrect(17.2, 13.6, 5.8, 6.0, (0, 0, -1.2, 0))); p.lawn(rrect(7.9, 13.8, 7.6, 5.6, .7), 0, 'court')
    P([(6.9, 4), (6.9, 11.0), (6.95, 20.6)], 1.5, 0); P([(6.9, 13.05), (17.6, 13.05)], 1.1, 8); P([(16.35, 13.05), (16.35, 20.6)], 1.2, 10); P([(5.4, 20.5), (16.6, 20.5)], 1.3, 12)
    # Great Court: the Machine under its dome on one side, the widest green on the other, three rooms along the foot
    p.C = (4.9, 26.3); R('machine', ngon(4.9, 26.3, 4.5, 4.5, 8)); p.lawn(rrect(10.9, 21.8, 12.1, 9.2, 1.2), 12, 'court'); p.water.append((ell(19.0, 24.2, 2.6, 1.5), 12, 'pond')); R('break', ell(20.6, 28.6, 2.6, 2.1)); p.marks.append(('glasshouse', 12.0, 27.0, 5.2, 3.0, 84))
    R('arith', rrect(0, 32.6, 6.4, 5.0, (0, 0, 0, 1.4))); R('tower', ngon(10.7, 35.1, 2.9, 2.6, 8)); R('circuit', rrect(15.2, 32.6, 7.8, 5.0, (0, 0, 0, 0))); P([(10.2, 20.5), (10.2, 31.6)], 1.3, 20); P([(6.4, 31.7), (23, 31.7)], 1.2, 20)
    # behind Sorting and the racks: the archive, then power and cooling
    R('data', ell(28.6, 9.2, 3.7)); R('power', rrect(25.2, 14.4, 5.6, 4.6)); R('cooling', rrect(25.2, 20.4, 5.6, 5.0, (0, 0, 1.6, 0))); P([(16.35, 13.05), (24.2, 13.1), (28.4, 13.4)], 1.1, 14); P([(24.1, 13.1), (24.1, 31.7), (23.6, 39.4)], 1.1, 24)
    # Garden Court (west) and South Court: the later rooms, each round its own green
    R('code', rrect(-17.2, 12.0, 7.2, 5.8)); R('arc', ngon(-5.2, 14.2, 2.9, 2.9, 5)); R('games', ell(-12.0, 28.4, 4.4, 3.2)); p.lawn(rrect(-14.6, 18.6, 9.4, 5.6, 2.8), 80, 'court'); P([(7, 20.5), (-2, 20.8), (-3.4, 21.4), (-4.2, 24.6), (-15.4, 25.0), (-16.2, 21.4), (-14.6, 18.2), (-5.0, 18.1), (-3.6, 21.2)], 1.1, 80)
    p.lawn(rrect(6.6, 41.0, 9.6, 6.2, .7), 52, 'court'); R('fold', ell(1.6, 44.2, 3.7, 3.3)); R('draw', rrect(6.8, 49.6, 9.2, 5.2, (0, 0, 2.4, 2.4))); R('kernel', rrect(18.0, 41.0, 6.6, 6.0, (0, -1.2, -1.2, 0))); P([(10.2, 31.6), (14.2, 33), (14.2, 39.6)], 1.1, 42); P([(5.6, 39.8), (24, 39.8)], 1.2, 42); P([(5.8, 39.8), (5.8, 48.1), (17, 48.1), (17, 39.8)], 1.1, 52)
    # the works at the end of the tram: minds from the courts, bodies from the shed, and the hall between
    R('exam', rrect(25.6, 34.6, 7.8, 5.6)); R('hall', apse(35.8, 34.2, 8.0, 12.2, 'N')); R('workshop', rrect(25.6, 48.6, 7, 7.4)); R('factory', rrect(25.6, 48.6, 17.4, 8.6)); R('lounge', apse(25.2, 27.0, 7.6, 5.0, 'E'))
    P([(24.1, 33.2), (34.5, 33.2), (34.5, 47.4)], 1.3, 78); P([(26, 47.4), (45.0, 47.4)], 1.4, 78); p.rail.append(([(45.8, 3.3), (45.8, 59.4)], 78)); R('station', rrect(43.8, 48.4, 1.3, 7.4), 78); p.marks += [('bell', 9.9, 21.6, 0, 0, 140)]; P([(-3.4, 21.2), (-4.4, 25), (-4.4, 39.8), (6, 39.8)], 1.3, 150); p.marks.append(('hedgemaze', -16.0, 35.4, 10.4, 9.4, 160))
    # the town: older than the lab
    S = p.street; S([(-19, 2.35), (47, 2.35)], -40, 14, 'R', .1); p.paths.pop(); S([(6.9, 2), (6.9, -8), (9, -16), (9, -31)], -20, 120); S([(-19, -6.4), (0, -6.8), (18, -6.4), (46, -7.2)], -20, 60)
    for y, a, b in ((-15.8, 16, 110), (-23.2, 50, 190), (-30, 90, 235)): S([(8.6, y), (-6, y + .3), (-18.4, y + .6)], a, b); S([(9, y), (24, y + .5), (45.6, y - .4)], a + 6, b + 4)
    S([(-12, 2), (-12.4, -30)], 12, 190); S([(28, 2), (28.4, -30)], 20, 190); p.street([(-22, 3.6), (-26, 4.0), (-32, 5.6)], 90, 236, 'LR', 1.1, 2.75); p.big += [('school', 19.5, -12.0, 100), ('clinic', -4.6, -12.2, 100), ('church', 13.4, -11.6, -9), ('shop', 2.8, 1.0, -9), ('shop', 11.4, 1.0, -9)]
    return p


def river():
    """You, Mazes and grading on the top bank with the village behind, the Machine on the bridge, the other rooms round two greens below. Written out for
    the game by `python3 tools/art/concept/places.py docs/design/river.json`; every reason is in docs/design/RIVER.md."""
    p = Place('river', 'The lab across the river', 'You on one bank, the rooms on the other; every paper comes up over the bridge, and one day the Machine is built on it.', 'One street of a village behind you. Staff walk over the bridge. How goods come and go is not decided.'); P = p.path; p.all = (-30, -4, 51, 55); p.home = (-.2, 0)
    # the first hour's minutes are those of a player who is always there (sim.ts active); later ones lie between that player's and the casual one's
    mins = dict(office=0, maze=0, grading=0, servers=4, sort=6, data=7, arith=10, power=14, cooling=15, **{'break': 18}, tower=22, circuit=41, workshop=78, fold=94, draw=110, lounge=115, kernel=125, code=130, exam=140, machine=150, hall=165, games=168, factory=180, arc=186)
    def R(i, Q, door): p.room(i, Q, mins[i]); D = [(a[0] + (b[0] - a[0]) * j / 40, a[1] + (b[1] - a[1]) * j / 40) for a, b in zip(Q, Q[1:] + Q[:1]) for j in range(40)]; p.doors[i] = min(D, key=lambda a: math.dist(a, door))
    L = smooth([(-36, 9.6, 4.6), (-22, 10.4, 4.8), (-12, 11.8, 5.0), (-4, 13.2, 5.4), (3, 14.9, 5.8), (12.2, 18.8, 8), (19, 21.2, 6.2), (26, 23.8, 6.2), (34, 26.0, 8), (42, 28.4, 13), (56, 31, 26)]); p.L = L; p.water += [(ribbon(L), 0, 'river'), (ell(12.2, 18.8, 6.8, 5.8, 60), 0, 'lake')]; p.C = (12.2, 18.8); p.lawn(ell(12.2, 18.8, 4.2, 4.0), 0, 'island'); R('machine', ell(12.2, 18.8, 3.6, 3.6, 32), (12.2, 22.4)); p.site = 88
    # your bank: the desk, Mazes, grading where the bridge comes in, and a small green with the coffee cart
    R('office', rrect(0, 4.8, 5.4, 4.9, (2.0, 0, 0, 0)), (3.2, 9.7)); R('maze', rrect(6.2, 4.5, 8.4, 7.0), (10.4, 11.5)); R('grading', rrect(16.2, 7.3, 6.8, 5.7, (0, 0, 1.8, 0)), (18.2, 13.0)); p.lawn(rrect(16.3, 4.2, 6.6, 2.7, .9), 0, 'coffee green'); p.marks += [('cafe', 17.6, 4.55, 4.6, 2.0, 80)]
    P(smooth([(-1.4, 10.7), (3, 10.6), (6.4, 12.1), (10, 12.4), (15.4, 12.5), (17.4, 13.7), (20, 14.4), (24.2, 14.6)]), 1.1, 0); P([(15.4, 3.6), (15.4, 12.5)], 1.0, 0); P([(24.2, 14.6), (25.6, 13.4)], 1.0, 18); R('break', ell(27.8, 11.8, 2.8, 2.4), (25.8, 13.4)); P([(24.2, 14.6), (33.0, 14.8)], 1.0, 115); R('lounge', rrect(32.4, 9.4, 5.0, 4.4, (0, 1.8, 0, 0)), (32.9, 13.8)); p.marks += [('hedgemaze', -10.4, 4.6, 9.4, 4.6, 95), ('bell', 24.8, 6.6, 0, 0, 140)]; P([(-1.4, 10.7), (-.75, 9.8), (-.75, 4.0)], .9, 0)
    p.bridges += [((12.2, 12.8), (12.2, 15.2), 1.6, 0), ((12.2, 22.4), (12.2, 25.1), 1.6, 0)]; P([(12.2, 14.9), (12.2, 22.7)], 1.4, 0)
    # the first green opens on the bridge. Beside the bridge two pieces of the best ground are kept: a kitchen garden until Games comes, a picnic meadow until Abstraction
    p.lawn(ell(11.7, 28.5, 3.7, 1.7), 0, 'first green'); p.lawn(ell(3.0, 22.3, 3.0, 2.7), 0, 'kitchen garden, kept for games'); p.lawn(ell(19.95, 27.9, 2.9, 2.5), 0, 'picnic meadow, kept for arc'); R('games', ell(3.0, 22.4, 3.0, 2.8), (3.0, 25.2)); R('arc', ngon(19.95, 28.1, 2.5, 2.65, 6), (17.4, 28.1))
    # round it: the servers first, because they are the second thing a new player builds
    R('servers', rrect(17.1, 31.4, 5.9, 5.4, (0, 0, -1.3, 0)), (17.1, 34.0)); R('sort', apse(0, 26.2, 5.9, 5.0, 'E'), (5.9, 28.7)); R('arith', rrect(0, 32.2, 6.1, 4.7), (6.1, 34.6)); R('tower', ngon(11.6, 33.8, 2.75, 2.75, 8), (11.6, 36.6))
    P([(12.2, 25), (12.2, 26.2)], 1.5, 0); P(smooth([(12.2, 26.0), (15.0, 26.3), (16.3, 28.2), (16.3, 31.4)]), 1.1, 4); P([(16.3, 31.4), (16.3, 37.6)], 1.0, 4); P(smooth([(12.2, 26.0), (9.2, 26.3), (7.2, 27.9), (7.1, 31.4)]), 1.1, 6); P([(7.1, 31.4), (7.1, 37.6)], 1.0, 10); P([(16.3, 37.6), (24, 37.6)], 1.1, 14); P([(7.1, 37.6), (16.3, 37.6)], 1.1, 22); P([(-1.2, 37.6), (7.1, 37.6)], 1.1, 78)
    # one works for power and cooling, beside the servers they feed: its west half first, its east half when cooling comes. Circuits opposite, over the path
    R('power', rrect(24.8, 31.0, 4.4, 5.8), (27.0, 36.8)); R('cooling', rrect(29.2, 31.0, 4.4, 5.8, (0, 1.6, 0, 0)), (31.4, 36.8)); P([(24.0, 37.6), (32, 37.8)], 1.0, 14)
    R('circuit', [(25.7, 38.8), (30.0, 38.8), (30.0, 39.6), (30.8, 39.6), (30.8, 43.3), (30.0, 43.3), (30.0, 44.1), (25.7, 44.1), (25.7, 43.3), (24.9, 43.3), (24.9, 39.6), (25.7, 39.6)], (27.85, 38.8))   # stepped corners, as a chip in its socket
    # the archive: as near home on this side as a room can stand without being cut by the home view's edge
    P(smooth([(7.0, 28.2), (6.4, 25.6), (3, 25.55), (-1.0, 25.6), (-2.4, 27.6)]), .9, 7); R('data', apse(-5.9, 28.4, 5.0, 5.2, 'W'), (-2.6, 28.4))
    # the second green, further down: the later rooms
    p.lawn(rrect(8.3, 39.6, 7.0, 10.4, 1.6), 90, 'second green'); P([(7.2, 37.6), (7.2, 45.6)], 1.0, 94); P([(16.3, 37.6), (16.3, 45.6)], 1.0, 110); P([(7.2, 45.6), (7.2, 51.0)], 1.0, 125); P([(16.3, 45.6), (16.3, 51.0), (7.2, 51.0)], 1.0, 130); R('fold', ell(3.0, 42.3, 3.5, 3.1), (6.5, 42.3)); R('draw', rrect(17.2, 39.2, 6.4, 5.4, (0, 2.4, 0, 0)), (17.2, 42.0)); R('kernel', rrect(-.2, 46.9, 6.6, 5.4, (0, 0, 0, -1.4)), (6.4, 49.4)); R('code', rrect(17.2, 46.8, 6.8, 5.4, (0, 0, 2.4, 0)), (17.2, 49.4))
    # the robots, a step to the left: the shed that becomes the factory (12 by 9), exam room and great hall behind it
    P([(-2.4, 27.6), (-16.0, 27.7)], 1.1, 78); R('workshop', rrect(-9.6, 19.5, 7.0, 7.4), (-6.1, 26.9)); R('factory', rrect(-14.6, 17.9, 12.0, 9.0), (-8.6, 26.9)); R('exam', rrect(-15.4, 28.8, 7.0, 5.4), (-11.9, 28.8)); R('hall', apse(-23.2, 20.4, 7.2, 11.6, 'N'), (-16.0, 27.7))
    # one street: the first houses along the top of the home view, the school and the clinic at its near end
    p.street(smooth([(12, 3.2), (3, 3.2), (-6, 3.0), (-14, 2.6), (-22, 3.6)]), -120, 235, 'LR', 1.1, 2.75); p.street(smooth([(12, 3.2), (23, 3.2), (30, 4.4), (37, 6.6), (39.4, 11), (38.6, 17)]), -90, 200, 'LR', 1.1, 2.75); p.street([(-22, 3.6), (-26, 4.0), (-32, 5.6)], 90, 236, 'LR', 1.1, 2.75); p.big += [('school', 27.0, .6, 100), ('clinic', -6.0, .2, 100), ('church', 33.4, 1.8, -9)]
    return p


def rings():
    p = Place('rings', 'The round maze', 'The lab stands in the maze it learned from. Each loop grows one more ring of hedge, and the table in Mazes shows the whole of it.', 'A village on the hill above. A cable car swings over the hedges: people down in the morning, robots up at the end.'); R = p.room; cx, cy = p.C = (11.4, 19.0); p.all = (-20, -34, 43, 55); p.home = (-.2, .8); g = lambda r0, r1, a, w: ring(cx, cy, r0, r1, a - w, a + w); at = lambda r, a: (cx + r * math.cos(math.radians(a)), cy - r * math.sin(math.radians(a)))
    def seg(i, r0, r1, a, w): R(i, g(r0, r1, a, w)); p.polar[i] = (r0, r1, a, w)
    R('machine', ell(cx, cy, 3.9)); R1, R2, R3 = (5.3, 11.5), (13.0, 18.8), (20.4, 26.8)
    for i, a, w, r1 in (('maze', 90, 30, 12.0), ('grading', 178, 21, 11.4), ('arith', 222.5, 18.5, 11.2), ('circuit', 315, 19, 11.6), ('servers', 357.5, 20, 11.4), ('sort', 40.5, 16.5, 11.6)): seg(i, 5.3, r1, a, w)
    R('office', ell(*at(8.65, 138.2), 2.6)); R('tower', ngon(*at(8.6, 268.5), 3.05, 3.05, 8))
    for i, a, w in (('data', 28, 11.5), ('power', 4, 9.5), ('cooling', 343, 9), ('code', 153, 13), ('kernel', 180, 11.5), ('draw', 206, 12), ('fold', 233, 12), ('exam', 263, 13.5)): seg(i, *R2, a, w)
    for i, a, w in (('lounge', 24, 12), ('arc', 196, 11), ('games', 166, 13), ('hall', 246, 12.5), ('factory', 292, 26)): seg(i, *R3, a, w)
    R('workshop', g(*R3, 276, 9.5)); p.lawn(ell(cx, cy, 5.0), 0, 'court'); p.lawn(g(13.0, 18.8, 89, 40), 0, 'green'); p.lawn(g(13.0, 18.8, 302, 22), 32, 'park'); p.water.append((g(14.2, 16.4, 94, 11), 0, 'pond')); p.lawn(g(*R3, 340, 18), 60, 'park'); p.lawn(g(*R3, 137, 13), 60, 'park'); p.marks += [('glasshouse', 13.9, 32.3, 5.0, 3.0, 84), ('hedgering', 0, 0, 0, 0, 160), ('bell', *at(12.2, 243), 0, 0, 140)]
    for r, w, t, a0, a1 in ((4.6, 1.2, 0, 0, 360), (12.3, 1.2, 4, 18, 200), (12.3, 1.2, 20, 200, 380), (19.6, 1.4, 78, 0, 360)): p.path([at(r, a0 + i * 4) for i in range(int((a1 - a0) / 4) + 1)], w, t)
    ray = lambda a, r0, r1, w, t: p.path([at(r0, a), at(r1, a)], w, t)
    for a, t in ((201.5, 20), (243.5, 32), (293.5, 32), (335.5, 10), (18.5, 10), (59, 8)): ray(a, 4.6, 12.3, 1.0, t)
    for a, t in ((136, 78), (167.5, 78), (192.5, 74), (219.5, 60), (247, 52), (278, 78), (331, 60), (353.5, 24), (15, 14), (48, 78)): ray(a, 12.3, 19.6, 1.0, t)
    p.path([at(4.6, 138), at(6.4, 138)], 1.1, 0); p.path([at(10.9, 138), at(12.3, 138)], 1.1, 4); p.path([at(12.3, 112), at(16, 112), at(19.6, 110)], 1.1, 0); p.path([at(12.3, 52), (20.0, 5.4)], 1.2, 0); ray(262, 19.6, 27, 1.0, 150); ray(180.5, 19.6, 26, 1.0, 108)
    # the cable car: from the goods stage by the factory, over the hedges, past the stop above Sorting, up to the village
    p.marks += [('stage', 18.4, 2.0, 3.4, 2.6, 0), ('stage', 18.4, 47.0, 3.4, 2.6, 78), ('cable', 20.1, -23.5, 20.1, 3.2, 0), ('cable', 20.1, 3.2, 20.1, 48, 78), ('stage', 18.4, -24.8, 3.4, 2.6, 0)]; p.path([(20.1, 5), (20.1, 1)], 2.2, 0); p.path([at(27, 278), (18, 47.6)], 1.2, 78) if 0 else p.path([(14.9, 45.6), (15.6, 48.6), (20, 48.8)], 1.3, 78)
    arcst = lambda r, a0, a1: [at(r, a0 + (a1 - a0) * i / 24) for i in range(25)]; S = p.street
    S(arcst(35, 124, 58), -50, 80); S(arcst(41.4, 122, 62), -10, 150); S(arcst(47.8, 98, 118), 60, 220); S(arcst(47.8, 97, 66), 70, 240); S(arcst(29.4, 104, 118), 60, 160, 'R'); S(arcst(29.4, 103, 68), 60, 200, 'R'); S([at(35, 98), at(41.4, 100)], -5, 60); S([at(41.4, 100), at(47.8, 98)], 60, 160); S([at(19.4, 110), at(28.6, 105), at(35, 103)], -60, 60, 'LR', 1.0); p.big += [('church', *at(38.2, 92), -9), ('school', *at(44.6, 108), 100), ('clinic', *at(38.2, 71), 100), ('shop', *at(32, 90), 10)]; p.keep = [(1.4, 5.0), (8.2, 1.4), (13.9, 1.4)]
    return p


ALL = {'courts': courts, 'river': river, 'rings': rings}


# ---- the river, written out for the game ----
SIM = dict(servers=(4.5, 10), sort=(5.5, 10), data=(6.5, 20), arith=(9.5, 20), power=(14, 20), cooling=(14.5, 30), **{'break': (18.5, 30)}, tower=(22, 40), circuit=(40.5, 70), fold=(63, 100), lounge=(77.5, 120), draw=(88, 130), code=(104.5, 150), kernel=(114.5, 160), games=(123, 180), machine=(137, 210), arc=(146, 210))   # node src/sim/sim.ts active|casual --reveals --seed 1, 24 Dec 2026
def export(p):
    """The plan as plain data. Tiles, x east and y south, (0, 0) at the north-west corner of your office's plot."""
    n = lambda v: int(round(v, 2)) if round(v, 2) == int(round(v, 2)) else round(v, 2); pts = lambda Q: [[n(a[0]), n(a[1])] for a in Q]; mn = lambda t: max(0, round(t)); rooms = {}
    for i, (Q, t) in sorted(p.rooms.items(), key=lambda a: a[1][1]):
        xs, ys = [a[0] for a in Q], [a[1] for a in Q]; x, y = p.doors[i]; gap = lambda s_, a, b: (abs(a - b), s_); side = min(gap('N', y, min(ys)), gap('S', y, max(ys)), gap('W', x, min(xs)), gap('E', x, max(xs)))[1]
        rooms[i] = dict(name=getattr(p, 'names', {}).get(i, NAME[i]), minute=mn(t), box=[n(min(xs)), n(min(ys)), n(max(xs) - min(xs)), n(max(ys) - min(ys))], furniture=[n(a) for a in fit(Q)], door=[n(x), n(y)], side=side, outline=pts(Q))
        if i in SIM: rooms[i]['sims'] = dict(active=SIM[i][0], casual=SIM[i][1])
    rooms['machine'].update(site=p.site, doors=[[12.2, 15.2], [12.2, 22.4]]); rooms['power']['building'] = rooms['cooling']['building'] = 'works'; rooms['workshop']['becomes'] = 'factory'
    until = {'kitchen garden, kept for games': 'games', 'picnic meadow, kept for arc': 'arc'}
    return dict(comment='Made by: python3 tools/art/concept/places.py docs/design/river.json. Do not edit by hand. Read docs/design/RIVER.md first.', units='tiles; x east, y south. minute: when it comes in the plan; the game goes by its own state.', home=dict(x=p.home[0], y=p.home[1], w=23.2, h=37.4, bench=13.5), rooms=rooms,
        paths=[dict(minute=mn(t), width=w, kind=dict(stone='path').get(k, k), line=pts(L)) for L, w, t, k in p.paths], bridges=[dict(minute=mn(t), width=w, line=pts((a, b))) for a, b, w, t in p.bridges],
        water=dict(line=[[n(v) for v in a] for a in p.L], outlines=[dict(kind=k, outline=pts(Q)) for Q, t, k in p.water]), greens=[dict(name=k, minute=mn(t), outline=pts(Q), **({'until': until[k]} if k in until else {})) for Q, t, k in p.lawns],
        houses=[dict(x=n(x), y=n(y), model=k, minute=mn(t), dark=round(100 + 350 * u) if u <= .4 else None, row='first' if -1.5 < x < 24.5 and y < 3 else None) for (x, y, k, _), (_, _, _, u, t) in zip(p.houses(999), p.built)],
        buildings=[dict(name=a, x=n(x), y=n(y), minute=mn(t)) for a, x, y, t in p.big], things=[dict(name=a, x=n(x), y=n(y), w=w, h=h, minute=mn(t)) for a, x, y, w, h, t in p.marks])
if __name__ == '__main__':
    import json, re, sys
    d = json.dumps(export(river()), indent=1); d = re.sub(r'\[[^\[\]{}]*\]', lambda a: re.sub(r'\s+', ' ', a[0]).replace('[ ', '[').replace(' ]', ']'), d); d = re.sub(r'\[(\s*\[[^\[\]{}]*\],?)+\s*\]', lambda a: re.sub(r'\s+', ' ', a[0]).replace('[ [', '[[').replace('] ]', ']]'), d); open(sys.argv[1], 'w').write(d + '\n'); print('wrote', sys.argv[1], len(d) // 1024, 'KB')
