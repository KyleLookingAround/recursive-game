#!/usr/bin/env python3
"""Times every release from GitHub's own records: how many minutes from the commit to the tests starting, the tests,
the wait before main moved, main's own run, publishing, and the whole way from commit to live. Read-only; needs `gh`.

Usage:  python3 tools/releases.py [since, e.g. 2026-12-22]      (default: the last two days)
"""
import datetime as D, json, subprocess, sys
from concurrent.futures import ThreadPoolExecutor

BRANCH = 'claude/clever-mendel-14pvz8'
SINCE = sys.argv[1] if len(sys.argv) > 1 else (D.datetime.now(D.timezone.utc) - D.timedelta(days=2)).strftime('%Y-%m-%d')


def sh(*cmd):
    return subprocess.run(cmd, capture_output=True, text=True).stdout.strip()


def page(q):
    return json.loads(sh('gh', 'api', q) or '{}').get('workflow_runs', [])


def when(s):
    return D.datetime.fromisoformat(s.replace('Z', '+00:00'))


def main():
    slug = sh('git', 'remote', 'get-url', 'origin').removesuffix('.git').split('/')[-2:]
    base = 'repos/' + '/'.join(slug) + '/actions/runs'
    asks = [f"{base}?branch={b.replace('/', '%2F')}&per_page=100&page={n}&created=%3E%3D{SINCE}" for b in (BRANCH, 'main') for n in (1, 2)]
    with ThreadPoolExecutor(4) as pool:
        runs = sum(pool.map(page, asks), [])
    last = {}
    for r in sorted(runs, key=lambda r: r['created_at']):
        last[(r['head_sha'], r['head_branch'], r['name'])] = r
    rows = []
    for (sha, _, name), live in last.items():
        ours, mains = last.get((sha, BRANCH, 'check')), last.get((sha, 'main', 'check'))
        if name != 'pages' or live['conclusion'] != 'success' or not (ours and mains):
            continue
        made = when(sh('git', 'show', '-s', '--format=%cI', sha))
        at = [made, when(ours['created_at']), when(ours['updated_at']), when(mains['created_at']), when(mains['updated_at']), when(live['updated_at'])]
        rows.append((at[-1], sha[:7], [round((b - a).total_seconds() / 60) for a, b in zip(at, at[1:])] + [round((at[-1] - made).total_seconds() / 60)],
                     sh('git', 'show', '-s', '--format=%s', sha)[:48]))
    rows.sort()
    print('live (UTC)   commit   start tests  wait  main  publish  all   what')
    for at, sha, m, what in rows:
        print(at.strftime('%d %H:%M'), '  ', sha, '%5d %5d %5d %5d %7d %5d ' % tuple(m), what)
    if rows:
        print('median                ' + '%5d %5d %5d %5d %7d %5d' % tuple(sorted(r[2][i] for r in rows)[len(rows) // 2] for i in range(6)))
    checks = [r for r in runs if r['name'] == 'check' and r['status'] == 'completed']
    print(f"test runs: {len(checks)}, of which {sum(r['conclusion'] != 'success' for r in checks)} did not pass")


main()
