"""Look study: the second scale. Today's rooms, much as they stand, with people and furniture of the 3D look in them: src/study/near.json."""
import json, math, os, random
R = []
def room(id, name, x, y, w, h, floor, props, door='s', **k): R.append(dict(id=id, name=name, x=x, y=y, w=w, h=h, floor=floor, door=door, props=props, **k))
def desks(xs, ys): return [p for y in ys for x in xs for p in (['desk_n', x, y], ['chair_n', x, y + .72])]
room('office', 'your office', 0, 1.6, 4.8, 4, 'wood', [['rug', 2.4, 2.45, .78], ['shelf_books', 1.3, .35], ['board', 3.4, .25], ['desk_s', 2.3, 2.5], ['chair_s', 2.3, 1.85], ['plant', 4.3, .9], ['lamp', .5, 3.3], ['stool', 3.9, 3.2]], shape='rw')
room('maze', 'mazes', 5.1, 0, 7.4, 5.6, 'lab', [['maze_table', 4.2, 3.2, .9], ['shelf_mazes', 1.4, .35], ['board', 4.3, .25], ['plant', 6.9, .8], ['desk_n', 1.05, 3.2], ['chair_n', 1.05, 3.92], ['crate', .7, 5.0], ['lamp', 6.9, 4.9]])
room('sort', 'sorting', 13.8, 1, 6.8, 4.6, 'lab', [['crate', 1 + i * .95, 2.9] for i in range(4)] + [['desk_n', 5.6, 2.6], ['chair_n', 5.6, 3.3]], scr=[1, 6], shape='c1')
room('grading', 'grading office', 0, 8, 7.2, 4.4, 'slate', [['pigeon', 1.75, .3, .9]] + desks((1.1, 3.0, 4.9), (2.0, 3.6)) + [['papers', 6.4, 1.5], ['papers', 6.5, 3.2], ['cabinet', 6.5, .45, .9], ['bin', 6.1, 4.0], ['plant2', .45, 4.0]], 'n', dx=4.6, shape='c')
room('break', 'break room', 7.5, 8, 5, 4.4, 'checker', [['counter', 1.5, .6], ['fridge', 3.3, .5, .9], ['sofa', 3.6, 2.3], ['round_table', 1.5, 3.2], ['stool', .6, 3.3], ['stool', 2.3, 3.6], ['plant', 4.5, 1.2], ['lamp', 4.5, 3.6]], 'n', dx=1.6, shape='re')
room('servers', 'server room', 13.6, 8, 7.2, 4.4, 'raised', [['rack', .75 + i * .76 + (.9 if i > 3 else 0), y] for y in (1.6, 3.7) for i in range(7)] + [['tray', 1.9, 1.55], ['tray', 5.4, 1.55], ['tray', 1.9, 3.65], ['tray', 5.4, 3.65]], 'n', shape='cc')
room('hall', 'machine hall', .4, 13.6, 9.2, 7.8, 'dark', [['machine', 4.6, 4.5, 1]], 'n', oct=2.2)
room('arith', 'arithmetic', 0, 23.6, 5.4, 4.2, 'lab', desks((1.2, 3.8), (2.2,)), scr=[2, 4.7], shape='c1')
room('tower', 'block towers', 5.7, 22.8, 5.8, 5, 'lab', [['blocks', 1.8, 2.9], ['blocks', 3.9, 3.5]], scr=[3, 4.9], shape='c1')
room('circuit', 'circuits', 11.8, 23.6, 5.4, 4.2, 'lab', desks((1.3, 3.9), (2.2,)), scr=[4, 4.7], shape='c1')
room('fold', 'protein folding', 0, 30.2, 7.4, 4.4, 'lab', [['round_table', 1.8, 2.8], ['round_table', 4.4, 3.1]], 'n', dx=6.4, scr=[5, 4.9], shape='cc')
room('draw', 'drawing', 7.7, 30.2, 5, 4.2, 'wood', [['easel', 1, 2.7], ['easel', 2.6, 3], ['easel', 4.1, 2.7]], 'n', dx=4.35, scr=[6, 3.5], shape='cc')
room('kernel', 'gpu kernels', 13, 30.2, 5.6, 4.4, 'lab', desks((1.4, 4.1), (2.6,)), 'n', dx=4.7, scr=[7, 3.3], shape='cc')
# the outer buildings, where they stand today
room('power', 'power', -8.8, .9, 5.4, 4.4, 'concrete', [['generator', 1.5, 1.7, .85], ['generator', 3.8, 1.7, .85], ['generator', 1.5, 3.5, .85], ['generator', 3.8, 3.5, .85]])
room('cooling', 'plant', -16, .9, 6.2, 4.4, 'teal', [['chiller', 1.4, 1.6, .85], ['chiller', 3.3, 1.6, .85], ['chiller', 5.1, 1.6, .85], ['chiller', 1.4, 3.4, .85], ['chiller', 3.3, 3.4, .85]])
room('code', 'code repair', -9, 13.4, 5.6, 4.4, 'lab', desks((1.3, 4), (2.3,)), scr=[8, 4.9], shape='cc')
room('arc', 'abstraction', -15.6, 13, 6.2, 4.8, 'lab', [['round_table', 1.8, 2.9], ['round_table', 4.4, 3.2]], scr=[9, 5.4], shape='cc')
room('games', 'games', 24.6, .6, 6.8, 5, 'lab', [['round_table', 1.8, 3], ['round_table', 4.8, 3.1]], scr=[10, 5.8], shape='re')
room('data', 'data archive', 24.6, 13, 7, 4.8, 'carpet', [['shelf_books', 1.4, .35], ['shelf_books', 3.7, .35], ['shelf_books', 1.4, 1.9], ['shelf_books', 3.7, 1.9]] + desks((5.8,), (1.9,)), shape='c')
room('lounge', 'lounge', 24.8, 22, 6, 4, 'carpet', [['sofa', 1.5, 1.4], ['sofa', 4.2, 1.4], ['round_table', 3, 2.9]], shape='rw')
room('evals', 'evals', 0, -16.6, 7.8, 4.2, 'slate', [['shelf_books', 1.4, .35], ['shelf_books', 3.8, .35]] + desks((1.2, 3.6, 6), (2.2,)), shape='c')
kept = [['translation', 32.4, .6, 5.6, 4.4], ['lab science', 32.6, 13, 6.2, 4.4], ['red team', -15.6, 20, 5.6, 4], ['interp', -9, 20, 5, 4], ['robot hand', 25, 31, 6.6, 5], ['robot factory', 25, 40, 11, 5], ['glasshouse', -22, 1, 5, 4.4], ['hedge maze', -13, 27, 8, 8], ['station', 13, 46.2, 6, 2.6]]
B = [['first house', ['office', 'maze', 'grading', 'break']], ['east house', ['sort', 'servers']], ['machine hall', ['hall']], ['training block', ['arith', 'tower', 'circuit', 'fold', 'draw', 'kernel']], ['power', ['power']], ['plant', ['cooling']], ['west wing', ['code', 'arc']], ['games', ['games']], ['data archive', ['data']], ['lounge', ['lounge']], ['evals', ['evals']]]
halls = {'first house': [-.3, 12.8, 7], 'east house': [13.3, 21, 7], 'training block': [-.3, 19, 29.2]}
paths = [[[-1.6, -8], [-1.6, 7], [-1.8, 14], [-1.4, 22], [-1.6, 29.2], [-.3, 29.2]], [[-1.6, 7], [-.3, 7]], [[12.8, 13.6], [12.4, 15.6], [11, 17.6], [12.4, 20.1], [14.2, 21.3]], [[23, 20], [21.9, 22.8], [20.5, 25.6], [20.6, 29.2], [19, 29.2]], [[21, 7], [28, 7]], [[-1.6, 7], [-13, 7]], [[-1.6, 18.6], [-12, 18.8]], [[23, 14.6], [23, 20], [28, 20.4]], [[20.6, 29.2], [22, 38], [21, 46], [16, 48.4]], [[-1.6, -8], [-1.6, -11.8], [3.8, -12]], [[12.8, 13.6], [18, 13.4], [23, 14.6]], [[5, 13.3], [12.8, 13.6]], [[12.4, 15.6], [12.8, 12.6]]]
props = [['pond', 17.2, 18.4], ['picnic', 15.2, 15.6], ['bench', 19.3, 21.5], ['cart', 19.6, 15.9], ['post', 13.4, 17], ['post', 11.6, 21.6], ['post', 20.6, 20.2], ['bush', 20.4, 19.6], ['bush2', 14.2, 18.7], ['tree3', 21.9, 17.6, 1.5], ['tree2', 17.7, 15.0, 1.45], ['tree1', 23.3, 23.9, 1.5], ['bush', 11.3, 14.5], ['tree4', 12.4, 23.0, 1.5], ['tree2', 19.6, 36.4, 1.4], ['tree1', 22, 33.6, 1.5], ['tree3', -1.2, -.6, 1.6], ['tree2', 2.6, -.4, 1.35], ['tree4', 14.4, -.5, 1.5], ['tree1', 21.6, -.4, 1.55], ['bush', 12.9, .3], ['tree2', 9.4, -2.2, 1.5], ['bush2', 17.8, -1.6]]
q = random.Random(6); busy = [(r['x'] - 1.4, r['y'] - 2, r['x'] + r['w'] + 1.4, r['y'] + r['h'] + 2) for r in R] + [(a - .5, b - 1, a + c + .5, b + d + 1) for _, a, b, c, d in kept] + [(-2, -20, 1, 50), (-.8, 5, 21.6, 38), (-40, -13, 70, -8), (-1, 36, 24, 49), (11, 12, 23, 24)]
for _ in range(3000):
    x, y = q.uniform(-21, 38), q.uniform(-19, 48)
    if len(props) < 95 and not any(a < x < c and b < y < d for a, b, c, d in busy) and all(math.hypot(x - t[1], y - t[2]) > 2.6 for t in props): props.append([q.choice(['tree1', 'tree2', 'tree3', 'tree4', 'tree2', 'bush', 'bush2']), round(x, 1), round(y, 1), round(q.uniform(1.25, 1.65), 2)])
json.dump(dict(rooms=R, kept=kept, buildings=B, halls=halls, paths=paths, props=props, town=json.load(open(os.path.join(os.path.dirname(__file__), '../../src/study/scene.json')))['town'], south=dict(halls=[[0, 38, 6, 5.6], [6.3, 38, 6, 5.6], [12.6, 38, 6, 5.6]], yard=[0, 45.4, 12, 2])), open(os.path.join(os.path.dirname(__file__), '../../src/study/near.json'), 'w'), separators=(',', ':'))
