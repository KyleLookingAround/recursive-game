#!/usr/bin/env python3
"""Rules check: house rules a machine can enforce. test.py runs it first; it exits 1 on any breach.

1. src/sim/ and src/data/ name no DOM or browser globals (document, window, localStorage and the like). The rules stay pure.
2. src/sim/ and src/data/ import only files in their own folder and node: modules: they never depend on the screen.
   Three pure exceptions: src/data/ may load content/*.json, src/sim/ may import src/data/ (content types and data),
   and src/sim/num.ts, alone, imports break_infinity.js (big numbers, architecture decision 4).
3. No Math.random outside a line ending `// cosmetic`, in any game source (in src/sim/ and src/data/, not even there). Game-changing
   draws use rand(s) (logic, sim) or R/RI/pick (UI). The one exception is freshSeed() in src/sim/logic.ts.
4. No hex colour outside the colour token block in src/ui/colours.ts, in any screen source (src/**/*.ts, *.css,
   *.html). Add a token to the block and use var(--name) in CSS or COL.name in code.
5. No CommonJS (`require(`, `module.exports`) in any .js or .ts file: package.json says "type": "module", so Node
   would fail on it. Use import/export (or name a file .cjs if it truly must be CommonJS).
6. No merge left half done: no conflict markers in any text file of the game, its tests, tools, content or docs.
   (22 Dec 2026: one was committed in docs/ideas/, where no other check reads.)
7. No statement cut off by a comment: in a game source, a `//` comment must not end in a call or an assignment that
   closes with `;`. That is code a comment was put in front of on a line of several statements, and it no longer runs
   (24 Dec 2026: the green lost its clearing that way). Write the comment `/* ... */`, or after the last statement.
8. A CI job for every share test.py splits its work into (SMOKES, UI_PARTS, SHARES): one missing from check.yml would never run,
   and nothing would be red.
9. No text of the game, its tests, content or docs names the helper tools the work is done with, their branches included (CLAUDE.md;
   24 Dec 2026: three docs named a branch). NAMING holds the few files that state the rule or need the branch's name.

Usage:  python3 tools/rules.py

Covers: src/**, every .js and .ts file in the repo (rule 5), and every text file named in TEXT (rule 6)
"""
import glob, os, re, sys

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def files(*pats):
    return sorted({os.path.relpath(p, HERE) for pat in pats for p in glob.glob(os.path.join(HERE, pat), recursive=True)})


SIM = files('src/sim/*.ts')
PURE = SIM + files('src/data/*.ts')  # no DOM, no Math.random, imports only from their own folder
SRC = files('src/**/*.ts', 'src/**/*.css', 'src/**/*.html')
GAME = [p for p in SRC if p.endswith('.ts')]
SCREEN = [p for p in SRC if not p.startswith(os.path.join('src', 'sim'))]
SKIP = ('node_modules', 'dist', '.git', '.claude', os.path.join('tests', 'out'))
SCRIPTS = [p for p in files('**/*.js', '**/*.ts') if not p.startswith(SKIP)]
TOKENS = os.path.join('src', 'ui', 'colours.ts')
DOM = ('document window globalThis localStorage sessionStorage indexedDB navigator location history alert '
       'confirm prompt requestAnimationFrame cancelAnimationFrame setTimeout setInterval performance fetch '
       'XMLHttpRequest getElementById querySelector querySelectorAll addEventListener innerHTML HTMLElement '
       'getContext devicePixelRatio Image Audio').split()
HEX = re.compile(r'(?<![&\w])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{4}|[0-9a-fA-F]{3})\b')
TOK_START, TOK_END = '/* ===== colour tokens:', '/* ===== end of colour tokens ===== */'
problems = []


def read(path):
    return open(os.path.join(HERE, path), encoding='utf-8').read()


def code_only(src):
    """The source with comments removed and string contents blanked, keeping line breaks."""
    out, i, n = [], 0, len(src)
    while i < n:
        c, d = src[i], src[i + 1] if i + 1 < n else ''
        if c == '/' and d == '/':
            j = src.find('\n', i)
            i = n if j < 0 else j
        elif c == '/' and d == '*':
            j = src.find('*/', i + 2)
            j = n if j < 0 else j + 2
            out.append('\n' * src.count('\n', i, j))
            i = j
        elif c in '\'"`':
            j = i + 1
            while j < n and src[j] != c:
                j += 2 if src[j] == '\\' else 1
            out.append(c + ''.join(ch if ch == '\n' else ' ' for ch in src[i + 1:j]) + c)
            i = j + 1
        else:
            out.append(c)
            i += 1
    return ''.join(out)


def check_dom():
    for path in PURE:
        code = code_only(read(path))
        for ln, line in enumerate(code.split('\n'), 1):
            for name in DOM:
                if re.search(r'(?<![\w.$])' + name + r'\b', line):
                    problems.append(f'{path}:{ln}: names `{name}`; the rules must not touch the DOM or the browser')


def check_random():
    for path in GAME:
        src = read(path)
        code = code_only(src).split('\n')
        for ln, line in enumerate(src.split('\n'), 1):
            if 'Math.random' not in code[ln - 1]:
                continue
            if line.rstrip().endswith('// cosmetic') and path not in PURE:  # the rules and the data have no looks
                continue
            if path == os.path.join('src', 'sim', 'logic.ts') and line.startswith('export function freshSeed()'):
                continue
            problems.append(f'{path}:{ln}: Math.random outside a `// cosmetic` line; use rand(s) or R() for anything that changes the game')


def check_imports():
    for path in PURE:
        src = read(path)
        for m in re.finditer(r"^\s*(?:(?:import|export)\b[^;'\"]*?\bfrom\s+|import\s+)'([^']+)'", src, re.M):
            spec = m.group(1)
            own = spec.startswith('./') and '/' not in spec[2:]
            pure = (path.startswith('src/data/') and re.fullmatch(r'\.\./\.\./content/\w+\.json', spec)) or \
                   (path.startswith('src/sim/') and re.fullmatch(r'\.\./data/\w+\.ts', spec)) or \
                   (path == 'src/sim/num.ts' and spec == 'break_infinity.js')
            if not (spec.startswith('node:') or own or pure):
                ln = src.count('\n', 0, m.start(1)) + 1
                problems.append(f"{path}:{ln}: imports '{spec}'; {os.path.dirname(path)} may import only its own files and node: modules")


def check_colours():
    for path in SCREEN:
        src = read(path)
        lo = hi = -1
        if path == TOKENS:
            if src.count(TOK_START) != 1 or src.count(TOK_END) != 1:
                problems.append(f'{path}: needs exactly one colour token block, marked by its start and end comments')
            else:
                lo, hi = src.index(TOK_START), src.index(TOK_END)
        for m in HEX.finditer(src):
            if lo <= m.start() < hi:
                continue
            ln = src.count('\n', 0, m.start()) + 1
            problems.append(f'{path}:{ln}: hex colour {m.group(0)} outside the token block in {TOKENS}')


def check_modules():
    for path in SCRIPTS:
        code = code_only(read(path))
        for ln, line in enumerate(code.split('\n'), 1):
            if re.search(r'(?<![\w.$])require\s*\(|\bmodule\.exports\b', line):
                problems.append(f'{path}:{ln}: CommonJS; the repo is ES modules, so use import/export')


TEXT = files('*.md', '*.py', '*.json', 'src/**/*.*', 'content/**/*.*', 'docs/**/*.md', 'docs/**/*.html', 'docs/**/*.json', 'tests/*.*', 'tests/saves/*', 'tools/**/*.*', '.github/**/*.yml')
MARK = re.compile(r'^(<{7} |>{7} |\|{7} )', re.M)  # a lone ======= can be a heading's underline, so it isn't counted


def check_merges():
    for path in TEXT:
        full = os.path.join(HERE, path)
        if not os.path.isfile(full):
            continue
        try:
            text = open(full, encoding='utf-8').read()
        except UnicodeDecodeError:
            continue  # an image or another binary
        for m in MARK.finditer(text):
            problems.append(f"{path}:{text.count(chr(10), 0, m.start()) + 1}: a merge conflict marker; finish the merge")


SWALLOWED = (re.compile(r'[;{]\s+[\w.$\[\]]+(\(|\s*[-+*]?=[^=])[^;]*;\s*\}?$'), re.compile(r'\w\([^()]*\);\s*\}*$'))
def check_swallowed():
    """Rule 7: no `//` comment that ends in a statement."""
    for path in GAME:
        for ln, line in enumerate(read(path).split('\n'), 1):
            m = re.search(r'(?<![:\'"`/\\])//(?!/) ?(.*)$', line)
            if m and any(q.search(m.group(1).rstrip()) for q in SWALLOWED):
                problems.append(f'{path}:{ln}: a `//` comment ends in a statement, which no longer runs; write the comment /* ... */')


def check_shares():
    """Rule 8: CI runs a job for every share test.py splits its work into; one left out would never run, and nothing would be red."""
    src, ci = read('test.py'), read('.github/workflows/check.yml')
    ui, sims = re.search(r'^UI_PARTS = \((.*?)\)', src, re.M), re.search(r'^SHARES = \{(.*?)\}  #', src, re.M)
    first = re.search(r'^SMOKES = \((.*?)\)', src, re.M)
    for key, want in (('part', re.findall(r"'([\w-]+)'", first.group(1) if first else '') + re.findall(r"'([\w-]+)'", ui.group(1) if ui else '')), ('share', ['pacing'] + re.findall(r"'(\w+)': \(", sims.group(1) if sims else ''))):
        got = re.search(r'^ +' + key + r': \[(.*?)\]', ci, re.M); has = re.split(r',\s*', got.group(1)) if got else []
        if len(want) < 3 or sorted(has) != sorted(want):
            problems.append(f'.github/workflows/check.yml: the jobs for `{key}` are {has}, and test.py splits its work into {want}')


NAMING = ('CLAUDE.md', os.path.join('docs', 'PLAYBOOK.md'), os.path.join('tools', 'releases.py'), os.path.join('tools', 'rules.py'))


def check_naming():
    """Rule 9: the helper tools are not named."""
    for path in TEXT:
        if path in NAMING or not os.path.isfile(os.path.join(HERE, path)):
            continue
        try:
            text = read(path)
        except UnicodeDecodeError:  # a picture or a font
            continue
        for i, line in enumerate(text.split('\n'), 1):
            m = re.search(r'\b(claude|anthropic)\b(?!\.md)', line, re.I)
            if m:
                problems.append(f'{path}:{i}: names "{m.group(1)}"; say what was done, or "the shared branch"')


def main():
    check_naming()
    check_shares()
    check_dom()
    check_imports()
    check_random()
    check_colours()
    check_modules()
    check_merges()
    check_swallowed()
    if problems:
        print('rules: FAIL')
        for p in problems:
            print('  ' + p)
        sys.exit(1)
    print('rules: ok')


if __name__ == '__main__':
    main()
