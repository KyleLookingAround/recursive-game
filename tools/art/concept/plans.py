"""The three places drawn flat for a phone: each at minutes 12, 90 and 240, every room named.   python3 tools/art/concept/plans.py out-dir [place ...]
Writes <place>.jpg (the three stages, one under another) and <place>-12.jpg, -90, -240 (one stage each). 1080 pixels wide: at 390 a name is 10 pixels high."""
import math, os, random, sys
from PIL import Image, ImageDraw, ImageFont
import places
F = lambda s, b='SemiBold': ImageFont.truetype(f'/usr/share/fonts/opentype/inter/Inter-{b}.otf', s)
W = 1080; K = 2
C = dict(ground='#1c2b20', tree='#223627', lawn='#3f7a48', water='#2f6f94', way='#8b7d6a', road='#55555c', rail='#c9c2b4', room='#6f8fc0', you='#ff8a3c', machine='#ff5c0a', robots='#a886dc', town='#c0614a', dark='#4a3a3a', lit='#ffd27a', paper='#ffffff', next='#ffb070')
ROB = ('workshop', 'factory', 'hall', 'exam', 'station')
SHORT = dict(office='you', grading='grading', data='archive', servers='servers', machine='the Machine', workshop='robot shed', factory='robot factory', hall='great hall', station='goods stop', exam='exam room', lounge='library')
SHORT['break'] = 'break room'
# which part of the map each stage needs (y from, to), the way papers go to you, and words set beside things (x, y, words, minute from, to)
INFO = {
 'courts': dict(crop={12: (-14, 40), 90: (-24, 60), 240: (-33, 60)}, paper={12: [(19.5, 12.6), (16.4, 13.05), (6.9, 13.05), (5.4, 14.6), (3.6, 13.6), (3.2, 9)], 90: [(18.6, 33), (15.8, 31.7), (10.2, 31.4), (10.2, 20.5), (6.9, 20.4), (5.4, 17.4), (3.4, 14.4), (3.2, 9)], 240: [(18.6, 33), (15.8, 31.7), (10.2, 31.4), (9.8, 27.4), (4.9, 26.3), (5.6, 21.2), (5.2, 17.4), (3.4, 14.4), (3.2, 9)]},
     words=[(-14, -10.4, 'THE TOWN', 0, 60), (-1.8, -19.6, 'THE TOWN', 60, 999), (35, 3.2, 'High Street', 0, 999), (13.6, 1.9, 'tram', 0, 999), (6.9, 5.6, 'gate', 0, 60), (19.0, 24.2, 'pond', 0, 60), (14.0, 25.8, 'glasshouse', 84, 999), (-10.8, 40.1, 'hedge maze', 160, 999), (9.8, 21.2, 'bell', 140, 999), (42.6, 22, 'goods tram', 78, 999)]),
 'river': dict(crop={12: (-4, 42), 90: (-4, 55), 240: (-4, 55)}, paper={12: [(5, 28), (7.1, 27.8), (12.2, 26), (12.2, 19), (12.2, 12.7), (15.4, 12.4), (17.6, 11.6), (15.4, 12.6), (9, 12.5), (6, 12.0), (3.4, 10.6), (3.2, 8.6)], 90: [(4, 33.4), (7.1, 32), (7.3, 28), (12.2, 26), (12.2, 19), (12.2, 12.7), (15.4, 12.4), (17.6, 11.6), (15.4, 12.6), (9, 12.5), (6, 12.0), (3.4, 10.6), (3.2, 8.6)], 240: [(4, 33.4), (7.1, 32), (7.3, 28), (12.2, 26), (12.2, 19), (12.2, 12.7), (15.4, 12.4), (17.6, 11.6), (15.4, 12.6), (9, 12.5), (6, 12.0), (3.4, 10.6), (3.2, 8.6)]},
     words=[(-14, 6.2, 'THE VILLAGE', 0, 60), (-14, -2.2, 'THE VILLAGE', 60, 999), (12.2, 13.8, 'bridge', 0, 60), (19.8, 5.6, 'coffee cart', 0, 999), (3.2, 22, 'garden', 0, 100), (19.9, 27.6, 'meadow', 0, 100), (-5.7, 7, 'hedge maze', 95, 999), (24.8, 8.6, 'bell', 140, 999), (11.7, 28.4, 'first green', 0, 160), (11.8, 44.6, 'second green', 90, 999)]),
 'rings': dict(crop={12: (-26, 40), 90: (-32, 50), 240: (-34, 50)}, paper={12: [(17.0, 14.2), (14.9, 15.9), (11.4, 14.4), (7.6, 16.4), (6.8, 18.6), (4.6, 18.4), (4.8, 15.4)], 90: [(15.8, 23.4), (13.4, 23.1), (9.8, 23.3), (7.2, 21.1), (6.8, 18.8), (4.6, 18.4), (4.8, 15.4)], 240: [(15.6, 23.2), (13, 20.6), (11.4, 19), (5.2, 18.6), (4.6, 17.4), (4.8, 15.4)]},
     words=[(12, -26.6 + 3.6, 'THE VILLAGE', 0, 60), (-7, -29.4, 'THE VILLAGE', 60, 999), (27.2, -8, 'cable car', 0, 999), (20.1, 5.2, 'stop', 0, 999), (18.0, 34.4, 'glasshouse', 84, 999), (11, 3.0, 'pond', 0, 999), (26.4, 48.4, 'goods stage', 78, 999), (5.6, 30.6, 'bell', 140, 999)])}
TEXT = {'courts': ('A college of courts', 'Rooms stand round greens behind one gate, and each age closes one more court.'), 'river': ('The lab across the river', 'You on one bank, the rooms on the other: every paper crosses the bridge, and the Machine is built on it.'), 'rings': ('The round maze', 'Rooms in rings round the Machine, with hedges between: the place is the maze it learned from.')}
SAY = {'courts': {12: 'Mazes is next door. The first papers go to a grader, then to you.', 90: 'Five rooms on two greens. A third court is closed. Robots build the glasshouse.', 240: 'Every paper goes through the Machine before you see it. Dark houses: people whose work is gone.'},
       'river': {12: 'You, Mazes and grading on one bank. The servers and the first rooms on the other. Two good places are kept.', 90: 'Every room in the first half sends its papers up over the island. Robots roof the coffee tables.', 240: 'Now the Machine stands on the only way up. The newest rooms got the best ground.'},
       'rings': {12: 'A few rooms round one lawn. It is kept clear for the Machine.', 90: 'The first ring is closed and the second grows behind it. Robots build the glasshouse.', 240: 'Everything meets at the Machine. Dark houses: people whose work is gone.'}}


def stage(p, t):
    info = INFO[p.key]; x0, _, x1, _ = p.all; y0, y1 = info['crop'][t]; k = W * K / (x1 - x0); im = Image.new('RGB', (W * K, round((y1 - y0) * k)), C['ground']); D = ImageDraw.Draw(im); X = lambda P: [((a[0] - x0) * k, (a[1] - y0) * k) for a in P]; r = random.Random(5); rec = lambda a, b, c, d: (*X([(a, b)])[0], *X([(c, d)])[0])
    for _ in range(1100): a, b = r.uniform(x0, x1), r.uniform(y0, y1); D.ellipse(rec(a - .5, b - .5, a + .5, b + .5), fill=C['tree'])
    [D.polygon(X(P), fill=C['lawn']) for P, m, kind in p.lawns if m <= t and kind != 'island']
    [D.polygon(X(P), fill=C['water']) for P, m, kind in p.water if m <= t]
    [D.polygon(X(P), fill=C['lawn']) for P, m, kind in p.lawns if m <= t and kind == 'island']
    for L, w, m, kind in sorted(p.paths, key=lambda a: a[3] == 'stone'):
        if m <= t: c = C['way' if kind == 'stone' else 'road']; Q = X(places.smooth([a[:2] for a in L], .5) if len(L) > 2 else L); D.line(Q, fill=c, width=round(w * k), joint='curve'); [D.ellipse((a - w * k / 2, b - w * k / 2, a + w * k / 2, b + w * k / 2), fill=c) for a, b in Q]
    for a, b, w, m in p.bridges:
        if m <= t: D.line(X([a, b]), fill='#d0a568', width=round(w * k))
    for L, m in p.rail:
        if m <= t: D.line(X(L), fill=C['rail'], width=round(.8 * k)); D.line(X(L), fill=C['road'], width=round(.45 * k))
    H = p.houses(t)
    for x, y, n, on in H: w, h = ((2.2, 1.7), (1.8, 1.7), (2.7, 1.8))[n - 1]; D.rectangle(rec(x - w / 2, y - h / 2, x + w / 2, y + h / 2), fill=C['town'] if on else C['dark']); on and D.rectangle(rec(x - .4, y - .25, x + .4, y + .35), fill=C['lit'])
    tags = []
    for n, x, y, m in p.big:
        if m <= t: w, h = dict(school=(4.6, 1.9), clinic=(3.4, 1.9), church=(2, 3), shop=(2.6, 1.7))[n]; D.rectangle(rec(x - w / 2, y - h / 2, x + w / 2, y + h / 2), fill='#e0a184'); n != 'shop' and tags.append((x, y + h / 2 + .95, n))
    for i, (P, m) in p.rooms.items():
        if i == 'workshop' and t >= 170: continue
        nxt = m > t and (m <= t + {12: 14, 90: 12}.get(t, 0) or i == 'machine')
        if m > t and not nxt: continue
        Q = X(P)
        if m <= t: D.polygon(Q, fill=C['you' if i == 'office' else 'machine' if i == 'machine' else 'robots' if i in ROB else 'room']); D.line(Q + Q[:2], fill='#f6efe0', width=3 * K if i != 'office' else 5 * K)
        else: E = [Q[0]]; [D.line((*a, a[0] + (b[0] - a[0]) * .5, a[1] + (b[1] - a[1]) * .5), fill=C['next'], width=3 * K) for u, v in zip(Q, Q[1:] + Q[:1]) for n_ in [max(1, round(math.dist(u, v) / (14 * K)))] for j in range(n_) for a, b in [((u[0] + (v[0] - u[0]) * j / n_, u[1] + (v[1] - u[1]) * j / n_), (u[0] + (v[0] - u[0]) * (j + 1) / n_, u[1] + (v[1] - u[1]) * (j + 1) / n_))]]
    for n, a, b, c, d, m in p.marks:
        if m > t: continue
        if n == 'cable':
            D.line(X([(a, b), (c, d)]), fill='#ffffff', width=3 * K); [D.rounded_rectangle(rec(a - .75, b + (d - b) * f - .8, a + .75, b + (d - b) * f + .8), 5 * K, fill=C['lit'], outline='#3a2a1c', width=K) for f in ((.2, .75) if d - b < 40 else (.3, .62, .9))]
        elif n in ('barge', 'launch', 'boats', 'tram'): w, h = dict(barge=(5, 1.5), launch=(3.2, 1.3), boats=(1.8, .9), tram=(6, 1.3))[n]; D.rounded_rectangle(rec(a - w / 2, b - h / 2, a + w / 2, b + h / 2), 6 * K, fill=C['lit'], outline='#3a2a1c', width=K)
        elif n in ('light', 'bell'): D.ellipse(rec(a - .8, b - .8, a + .8, b + .8), fill='#ffffff')
        elif c: D.rectangle(rec(a, b, a + c, b + d), outline=C['robots'] if n in ('glasshouse', 'hedgemaze', 'cafe') else '#e8d8b8', width=3 * K, fill='#5a5560' if n in ('stage', 'quay', 'stop', 'gate') else None)
    L = places.smooth(info['paper'][t], .35); run = 0
    for a, b in zip(L, L[1:]):
        run += math.dist(a, b)
        if run % 1.3 < .8: D.line(X([a, b]), fill=C['paper'], width=5 * K)
    (ax, ay), (bx, by) = X(L[-4:-3])[0], X(L[-1:])[0]; g = math.atan2(by - ay, bx - ax); s = 13 * K; D.polygon([(bx + s * math.cos(g), by + s * math.sin(g)), (bx + s * math.cos(g + 2.4), by + s * math.sin(g + 2.4)), (bx + s * math.cos(g - 2.4), by + s * math.sin(g - 2.4))], fill=C['paper'])
    hx, hy = p.home; q = rec(hx - .3, hy, hx + 23.4, hy + 37.4); D.rounded_rectangle(q, 10 * K, outline=C['lit'], width=4 * K)
    im = im.resize((W, im.height // K), Image.LANCZOS); D = ImageDraw.Draw(im); k /= K; f = F(28, 'Bold'); fs = F(25, 'SemiBold')
    cy = q[1] / K - 18; D.rounded_rectangle((q[0] / K, cy - 16, q[0] / K + 250, cy + 16), 6, fill=C['lit']); D.text((q[0] / K + 10, cy), 'the phone at home', font=F(26, 'Bold'), fill='#241a10', anchor='lm')
    for x, y, n in tags: D.text(((x - x0) * k, (y - y0) * k), n, font=fs, fill='#ffe3cc', anchor='mm', stroke_width=3, stroke_fill='#1a1412')
    for i, (P, m) in p.rooms.items():
        if (i == 'workshop' and t >= 170) or not (m <= t or m <= t + {12: 14, 90: 12}.get(t, 0) or i == 'machine'): continue
        xs, ys = [a[0] for a in P], [a[1] for a in P]; fx, fy, fw, fh = places.fit(P); s = getattr(p, 'names', {}).get(i) or SHORT.get(i, places.NAME[i]); wide = (max(xs) - min(xs)) * k; S = s.split(' ') if f.getlength(s) > wide * .95 else [s]; a, b = (fx + fw / 2 - x0) * k, (fy + fh / 2 - y0) * k; hw = max(f.getlength(v) for v in S) / 2; a = max(hw + 6, min(W - hw - 6, a))
        b += dict(sort=-14, data=16, power=-17, cooling=17).get(i, 6 * (i == 'office')) * K / 2 if p.key == 'river' else 6 if i == 'office' else 0
        for j, v in enumerate(S): D.text((a, b + (j - (len(S) - 1) / 2) * 30), v, font=f, fill='#ffffff' if m <= t else C['next'], anchor='mm', stroke_width=4, stroke_fill='#14181c')
    for x, y, v, a, b in info['words']:
        if a <= t < b: big = v.isupper(); g = F(40, 'ExtraBold') if big else fs; hw = g.getlength(v) / 2; x_ = max(hw + 6, min(W - hw - 6, (x - x0) * k)); D.text((x_, (y - y0) * k), v, font=g, fill='#ffb49a' if big else '#fff4dc', anchor='mm', stroke_width=5 if big else 3, stroke_fill='#1a1412')
    return im, len(H), sum(h[3] for h in H)


def wrap(D, x, y, s, f, fill, w, gap):
    line = ''
    for v in s.split(' ') + [None]:
        if v is None or f.getlength(line + ' ' + v) > w: D.text((x, y), line.strip(), font=f, fill=fill); y += gap; line = v or ''
        else: line += ' ' + v
    return y
def head(p):
    im = Image.new('RGB', (W, 420), '#101216'); D = ImageDraw.Draw(im); t, s = TEXT[p.key]; D.text((32, 24), t, font=F(64, 'ExtraBold'), fill='#ffffff'); y = wrap(D, 32, 112, s, F(36, 'Medium'), '#e6e0d4', W - 64, 46) + 10; x = 32
    for c, v in (('you', 'you'), ('room', 'rooms'), ('machine', 'the Machine'), ('robots', "robots'"), ('lawn', 'green'), ('water', 'water'), ('town', 'homes'), ('dark', 'dark homes'), ('way', 'ways'), ('paper', 'how papers reach you')):
        f = F(27, 'Medium'); w = 40 + f.getlength(v) + 24
        if x + w > W - 10: x = 32; y += 42
        D.rounded_rectangle((x, y, x + 28, y + 28), 5, fill=C[c]) if c != 'paper' else [D.line((x + a, y + 14, x + a + 7, y + 14), fill='#ffffff', width=6) for a in (0, 11, 22)]; D.text((x + 38, y + 14), v, font=f, fill='#e6e0d4', anchor='lm'); x += w
    return im.crop((0, 0, W, int(y + 50)))
def band(p, t, n, on):
    im = Image.new('RGB', (W, 220), '#101216'); D = ImageDraw.Draw(im); D.text((32, 16), f'Minute {t}', font=F(52, 'ExtraBold'), fill='#ff8a3c'); D.text((W - 32, 46), f'{n} homes' + (f', {n - on} dark' if t > 100 else ''), font=F(32, 'SemiBold'), fill='#ffb49a', anchor='rm'); y = wrap(D, 32, 84, SAY[p.key][t], F(34, 'Medium'), '#e6e0d4', W - 64, 44); return im.crop((0, 0, W, int(y + 12)))
def stack(L): im = Image.new('RGB', (W, sum(i.height for i in L)), '#101216'); y = 0; [im.paste(i, (0, sum(j.height for j in L[:n]))) for n, i in enumerate(L)]; return im
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for key, fn in places.ALL.items():
        if len(sys.argv) > 2 and key not in sys.argv[2:]: continue
        p = fn(); allp = [head(p)]
        for t in (12, 90, 240): im, n, on = stage(p, t); b = band(p, t, n, on); allp += [b, im]; stack([head(p), b, im]).save(os.path.join(out, f'{key}-{t}.jpg'), quality=80, optimize=True, progressive=True)
        im = stack(allp); im.save(os.path.join(out, f'{key}.jpg'), quality=74, optimize=True, progressive=True); print(key, im.size, os.path.getsize(os.path.join(out, f'{key}.jpg')) // 1024, 'KB')
