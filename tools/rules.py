#!/usr/bin/env python3
"""Rules check: house rules a machine can enforce. test.py runs it first; it exits 1 on any breach.

1. src/sim/ and src/data/ name no DOM or browser globals (document, window, localStorage and the like). The rules stay pure.
2. src/sim/ and src/data/ import only files in their own folder and node: modules: they never depend on the screen.
3. No Math.random outside a line ending `// cosmetic`, in any game source (in src/sim/ and src/data/, not even there). Game-changing
   draws use rand(s) (logic, sim) or R/RI/pick (UI). The one exception is freshSeed() in src/sim/logic.ts.
4. No hex colour outside the colour token block in src/ui/colours.ts, in any screen source (src/**/*.ts, *.css,
   *.html). Add a token to the block and use var(--name) in CSS or COL.name in code.
5. (Until build.py goes) the old sources keep their rules too, and every string patch build.py makes matches at
   most once.

Usage:  python3 tools/rules.py

Covers: src/**, ui.html, parts/*.js, tasks_new.js, build.py
"""
import glob, io, os, re, sys

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def files(*pats):
    return sorted({os.path.relpath(p, HERE) for pat in pats for p in glob.glob(os.path.join(HERE, pat), recursive=True)})


SIM = files('src/sim/*.ts')
PURE = SIM + files('src/data/*.ts')  # no DOM, no Math.random, imports only from their own folder
SRC = files('src/**/*.ts', 'src/**/*.css', 'src/**/*.html')
LEGACY = [p for p in ['ui.html', 'tasks_new.js', 'build.py'] if os.path.exists(os.path.join(HERE, p))] + files('parts/*.js')
GAME = [p for p in SRC if p.endswith('.ts')] + [p for p in LEGACY if p != 'build.py']
SCREEN = [p for p in SRC if not p.startswith(os.path.join('src', 'sim'))] + LEGACY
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
            if not (spec.startswith('node:') or (spec.startswith('./') and '/' not in spec[2:])):
                ln = src.count('\n', 0, m.start(1)) + 1
                problems.append(f"{path}:{ln}: imports '{spec}'; {os.path.dirname(path)} may import only its own files and node: modules")


def check_colours():
    for path in SCREEN:
        src = read(path)
        lo = hi = -1
        if path in (TOKENS, 'ui.html'):
            if src.count(TOK_START) != 1 or src.count(TOK_END) != 1:
                problems.append(f'{path}: needs exactly one colour token block, marked by its start and end comments')
            else:
                lo, hi = src.index(TOK_START), src.index(TOK_END)
        for m in HEX.finditer(src):
            if lo <= m.start() < hi:
                continue
            ln = src.count('\n', 0, m.start()) + 1
            problems.append(f'{path}:{ln}: hex colour {m.group(0)} outside the token block in {TOKENS}')


class PStr(str):
    """A string that records any replace() whose search text occurs more than once."""
    hits = []

    def replace(self, old, new, count=-1):
        n = str.count(self, old)
        if n > 1:
            f, lines = sys._getframe(1), []
            while f:
                if f.f_code.co_filename == 'build.py':
                    lines.append(f.f_lineno)
                f = f.f_back
            PStr.hits.append((lines[-1] if lines else 0, n, old))
        return PStr(str.replace(self, old, new, count))

    def __add__(self, o):
        return PStr(str.__add__(self, o))

    def __radd__(self, o):
        return PStr(str.__add__(o, self))

    def __getitem__(self, k):
        return PStr(str.__getitem__(self, k))


def check_patches():
    """Run build.py's patches on the real sources, without writing anything."""
    def fake_open(path, mode='r', *a, **k):
        if 'w' in mode or 'a' in mode:
            return io.StringIO()
        f = open(os.path.join(HERE, path), mode, *a, **k)
        text = f.read()
        f.close()
        return io.StringIO(text) if 'b' in mode else _Reader(text)

    class _Reader:
        def __init__(self, text):
            self.text = text

        def read(self):
            return PStr(self.text)

    cwd = os.getcwd()
    os.chdir(HERE)
    try:
        exec(compile(read('build.py'), 'build.py', 'exec'), {'open': fake_open, '__name__': '__main__'})
    except AssertionError as e:
        problems.append(f'build.py: a patch no longer matches: {str(e)[:80]}')
    finally:
        os.chdir(cwd)
    for ln, n, old in PStr.hits:
        problems.append(f'build.py:{ln}: patch matches {n} times: {old[:60]!r}')


def main():
    check_dom()
    check_imports()
    check_random()
    check_colours()
    if 'build.py' in LEGACY:
        check_patches()
    if problems:
        print('rules: FAIL')
        for p in problems:
            print('  ' + p)
        sys.exit(1)
    print('rules: ok')


if __name__ == '__main__':
    main()
