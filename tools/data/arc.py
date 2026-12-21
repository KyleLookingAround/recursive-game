#!/usr/bin/env python3
"""Fetch a small, varied set of ARC-AGI-1 training tasks for the Abstraction room.

Writes content/arc.json. Keeps only tasks whose every grid is 10x10 or
smaller, trims each task to at most three example pairs and one test pair, and
records the Apache 2.0 notice.

The card rule (the Abstraction bench card on a 390x844 phone, src/data/arcfit.ts;
the content check holds the file to it): every grid on the card is drawn with
one cell size, at least MIN_CELL px, in the card's CARD_W x CARD_H grid area,
with at least one example beside the test. A task is skipped if no example fits
at that size, if its test answer is hardly different from its test input
(copying the input would pass for honest), or if every example's answer looks
like the test's answer (copying an example would). "Hardly different": the same
size and fewer than max(4, 6% of the cells) cells changed.

Run from the repo root with an isolated interpreter, because it reads
downloaded data:

    python3 -I tools/data/arc.py            # default: 40 tasks, seed 1
    python3 -I tools/data/arc.py --count 40 --seed 1
    python3 -I tools/data/arc.py --recheck  # no network: drop tasks in the file that break the card rule

The selection is seeded, so the same seed and the same upstream files give
the same output. Rerun it to refresh; task ids are ARC's own and permanent.
"""
import argparse
import json
import os
import random
import subprocess
import sys
import tempfile
import urllib.request

REPO = 'fchollet/ARC-AGI'
BRANCH = 'master'
RAW = 'https://raw.githubusercontent.com/%s/%s/data/training/%%s.json' % (REPO, BRANCH)
LICENCE_URL = 'https://raw.githubusercontent.com/%s/%s/LICENSE' % (REPO, BRANCH)
MAX_SIDE = 10
MAX_TRAIN = 3
CARD_W, CARD_H = 311, 128   # the card's grid area (px) at 390x844: bench 347 px wide less the card's margins
MIN_CELL = 6                # the smallest cell (px) a grid may be drawn at on the card
CARD_GAP, CARD_DIV, CARD_ARROW = 8, 14, 8  # as in src/data/arcfit.ts

NOTICE = (
    'Tasks from ARC-AGI-1 (the Abstraction and Reasoning Corpus), '
    'Copyright 2019 Francois Chollet, https://github.com/fchollet/ARC-AGI. '
    'Licensed under the Apache License, Version 2.0; you may not use these files '
    'except in compliance with the License. You may obtain a copy of the License at '
    'http://www.apache.org/licenses/LICENSE-2.0. Unless required by applicable law '
    'or agreed to in writing, software distributed under the License is distributed '
    'on an "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either '
    'express or implied. Changes: a subset of tasks was selected, each trimmed to at '
    'most three example pairs and one test pair, and reformatted.'
)


def task_ids():
    """List training task ids: the GitHub API first, a bare git listing as fallback."""
    try:
        out = subprocess.run(
            ['gh', 'api', 'repos/%s/contents/data/training' % REPO, '--jq', '.[].name'],
            capture_output=True, text=True, timeout=60, check=True).stdout
        names = out.split()
        if names:
            return sorted(n[:-5] for n in names if n.endswith('.json'))
    except (OSError, subprocess.SubprocessError):
        pass
    with tempfile.TemporaryDirectory() as d:
        subprocess.run(['git', 'clone', '--quiet', '--depth', '1', '--filter=blob:none',
                        '--no-checkout', 'https://github.com/%s' % REPO, d],
                       check=True, timeout=300)
        out = subprocess.run(['git', '-C', d, 'ls-tree', '--name-only', 'HEAD', 'data/training/'],
                             capture_output=True, text=True, check=True).stdout
    return sorted(os.path.basename(p)[:-5] for p in out.split() if p.endswith('.json'))


def fetch(url):
    with urllib.request.urlopen(url, timeout=60) as r:
        return r.read()


def grid_ok(g):
    """A grid is a non-empty rectangle of ints 0-9, at most MAX_SIDE a side."""
    if not isinstance(g, list) or not (1 <= len(g) <= MAX_SIDE):
        return False
    w = len(g[0]) if isinstance(g[0], list) else 0
    if not (1 <= w <= MAX_SIDE):
        return False
    return all(isinstance(row, list) and len(row) == w and
               all(type(v) is int and 0 <= v <= 9 for v in row) for row in g)


def differ(a, b):
    if len(a) != len(b) or len(a[0]) != len(b[0]):
        return float('inf')
    return sum(x != y for ra, rb in zip(a, b) for x, y in zip(ra, rb))


def plain(a, b):
    """Told apart at a glance: different sizes, or at least max(4, 6% of the cells) cells different."""
    return differ(a, b) >= max(4, -(-6 * len(a) * len(a[0]) // 100))


def card_cell(cols):
    """The cell size (px) for these (input, output) columns on the card; the last is the test."""
    n = len(cols)
    col_w = (CARD_W - (n - 2) * CARD_GAP - CARD_DIV) / n
    return min(min((CARD_H - CARD_ARROW) / (len(a) + len(b)), col_w / max(len(a[0]), len(b[0]))) for a, b in cols)


def card_ok(train, test):
    """The card rule: see the module's docstring."""
    t = (test['input'], test['output'])
    if not plain(*t):
        return False
    fair = [(p['input'], p['output']) for p in train if plain(p['output'], test['output'])]
    return any(card_cell([e, t]) >= MIN_CELL for e in fair)


def shape(g):
    return [len(g), len(g[0])]


def kind_of(pairs):
    """same: output keeps the input's size; grow; shrink; mixed."""
    ks = set()
    for p in pairs:
        a, b = p['input'], p['output']
        ca, cb = len(a) * len(a[0]), len(b) * len(b[0])
        ks.add('same' if shape(a) == shape(b) else 'grow' if cb > ca else 'shrink')
    return ks.pop() if len(ks) == 1 else 'mixed'


def score(t):
    """Rough difficulty: cells shown plus colours used."""
    pairs = t['train'] + [t['test']]
    cells = sum(len(g) * len(g[0]) for p in pairs for g in (p['input'], p['output']))
    cols = {v for p in pairs for g in (p['input'], p['output']) for row in g for v in row}
    return cells + 20 * len(cols)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--count', type=int, default=40)
    ap.add_argument('--seed', type=int, default=1)
    ap.add_argument('--out', default='content/arc.json')
    ap.add_argument('--recheck', action='store_true', help='apply the card rule to the file as it is, offline')
    a = ap.parse_args()
    if a.recheck:
        recheck(a.out)
        return

    ids = task_ids()
    print('upstream training tasks:', len(ids), file=sys.stderr)
    order = ids[:]
    random.Random(a.seed).shuffle(order)
    cap = {'same': a.count // 2, 'shrink': a.count // 4, 'grow': a.count // 4, 'mixed': 2}
    have = {k: 0 for k in cap}
    picked = []
    for tid in order:
        if len(picked) >= a.count:
            break
        try:
            raw = json.loads(fetch(RAW % tid))
        except (OSError, ValueError) as e:
            print('skip', tid, e, file=sys.stderr)
            continue
        train, test = raw.get('train'), raw.get('test')
        if not isinstance(train, list) or not isinstance(test, list) or len(train) < 2 or not test:
            continue
        pairs = train[:MAX_TRAIN] + test[:1]
        if not all(isinstance(p, dict) and grid_ok(p.get('input')) and grid_ok(p.get('output'))
                   for p in pairs):
            continue
        if not card_ok(train[:MAX_TRAIN], test[0]):
            continue
        k = kind_of(pairs)
        if have[k] >= cap[k]:
            continue
        have[k] += 1
        t = {'id': tid,
             'kind': k,
             'train': [{'input': p['input'], 'output': p['output']} for p in train[:MAX_TRAIN]],
             'test': {'input': test[0]['input'], 'output': test[0]['output']}}
        picked.append(t)

    if len(picked) < a.count:
        print('warning: only %d tasks met the rules' % len(picked), file=sys.stderr)
    # Easier half is tier 1 (bench levels 1 to 2), harder half tier 2.
    by = sorted(picked, key=lambda t: (score(t), t['id']))
    for i, t in enumerate(by):
        t['tier'] = 1 if i < len(by) / 2 else 2
    picked.sort(key=lambda t: (t['tier'], t['id']))

    licence_head = fetch(LICENCE_URL).decode('utf-8', 'replace').strip().splitlines()[0:3]
    doc = {
        'source': 'https://github.com/%s/tree/%s/data/training' % (REPO, BRANCH),
        'licence': 'Apache-2.0',
        'licenceCheck': ' '.join(x.strip() for x in licence_head if x.strip()),
        'notice': NOTICE,
        'rules': rules(a.seed),
        'counts': {k: v for k, v in have.items() if v},
        'tasks': [{'id': t['id'], 'tier': t['tier'], 'kind': t['kind'],
                   'train': t['train'], 'test': t['test']} for t in picked],
    }
    write(doc, a.out)
    print('wrote %s: %d tasks %s' % (a.out, len(picked), doc['counts']), file=sys.stderr)


def rules(seed):
    return {'maxSide': MAX_SIDE, 'maxTrain': MAX_TRAIN, 'seed': seed,
            'colours': 'ARC palette indices 0-9; 0 is the background',
            'card': {'w': CARD_W, 'h': CARD_H}, 'minCell': MIN_CELL}


def recheck(path):
    """Drop the tasks in the file that break the card rule, keeping the rest (and their tiers) as they are."""
    with open(path) as f:
        doc = json.load(f)
    keep = [t for t in doc['tasks'] if card_ok(t['train'], t['test'])]
    for t in doc['tasks']:
        if t not in keep:
            print('drop', t['id'], file=sys.stderr)
    doc['tasks'] = keep
    doc['rules'] = rules(doc['rules']['seed'])
    doc['counts'] = {k: n for k in ('same', 'shrink', 'grow') for n in [sum(t['kind'] == k for t in keep)] if n}
    write(doc, path)
    print('rechecked %s: %d tasks %s' % (path, len(keep), doc['counts']), file=sys.stderr)


def write(doc, path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w') as f:
        # One task per line keeps diffs readable when the set is refreshed.
        head = {k: v for k, v in doc.items() if k != 'tasks'}
        body = json.dumps(head, indent=2, ensure_ascii=False)[:-2]
        f.write(body + ',\n  "tasks": [\n')
        f.write(',\n'.join('    ' + json.dumps(t, separators=(',', ':')) for t in doc['tasks']))
        f.write('\n  ]\n}\n')


if __name__ == '__main__':
    main()
