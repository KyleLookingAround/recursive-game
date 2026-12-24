"""Checks the river's plan (places.py): no room on another, in the water or over 12 tiles; every door on a way; how far each room is from home. Fails if
one is wrong.   python3 tools/art/concept/check_river.py"""
import math, sys
import places as P
p = P.river(); hx, hy = p.home; R = p.rooms; bad = 0; line = lambda L: [(a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n) for a, b in zip(L, L[1:]) for n in [max(1, int(math.dist(a, b) / .35))] for j in range(n + 1)]
WAYS = [(x, y, w, t) for L, w, t, _ in p.paths for x, y in line(L)]; same = ({'workshop', 'factory'}, {'power', 'cooling'})
for i, (Q, t) in sorted(R.items(), key=lambda a: a[1][1]):
    edge = line(Q + Q[:1]); xs = [a[0] for a in Q]; ys = [a[1] for a in Q]; dx = max(hx - min(xs), max(xs) - hx - 23.2, 0); dy = max(hy - min(ys), max(ys) - hy - 37.4, 0); cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2; f = []
    gap = min(math.dist(p.doors[i], a[:2]) - a[2] / 2 for a in WAYS if a[3] <= t)
    if gap > .95: f.append(f'door {gap:.1f} from a way')
    if i != 'machine' and any(P.inside(w, *q) for q in edge for w, *_ in p.water): f.append('in the water')
    if max(xs) - min(xs) > 12 or max(ys) - min(ys) > 12: f.append('too big')
    if dx > 23.2 or dy > 37.4: f.append('more than one drag from home')
    f += ['on ' + j for j, (Q2, _) in R.items() if j != i and {i, j} not in same and any(P.inside(Q2, *q) for q in edge)]
    bad += len(f); print(f'{t:4} {i:9}', 'at home' if hx < cx < hx + 23.2 and hy < cy < hy + 37.4 else f'{dx:.1f} across, {dy:.1f} down', *f)
home = [i for i, (Q, _) in R.items() if hx < sum(a[0] for a in Q) / len(Q) < hx + 23.2 and hy < sum(a[1] for a in Q) / len(Q) < hy + 37.4]; bad += len(home) > 10
print(len(home), 'names at home;', len(p.houses(240)), 'houses at 240;', 'all good' if not bad else f'{bad} wrong'); sys.exit(bool(bad))
