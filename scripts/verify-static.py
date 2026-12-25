#!/usr/bin/env python3
"""
SUNDAY EDIT 베타 웹앱 — Node 없이 돌릴 수 있는 정적 점검 스크립트
  python3 scripts/verify-static.py
확인 항목:
  1) JSON 문법 (package.json / tsconfig.json / public/manifest.json)
  2) appConfig.ts 값과 manifest.json 동기화(sync-manifest.mjs 와 같은 규칙)
  3) import 경로·가져온 이름이 실제로 export 되어 있는지
  4) 괄호·따옴표 짝, 'use client' 누락, 참조 이미지/아이콘 존재
  5) 무료 크레딧이 7회로 통일됐는지 (옛 3회 문구 잔존 검사)
"""
import json
import os
import re
import sys

APP = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
SRC = os.path.join(APP, 'src')
errors: list[str] = []
warnings: list[str] = []

files = []
for root, dirs, fnames in os.walk(APP):
    dirs[:] = [d for d in dirs if d not in ('node_modules', '.next')]
    for f in fnames:
        files.append(os.path.join(root, f))

# 1) JSON
for jf in ['package.json', 'tsconfig.json', 'public/manifest.json']:
    try:
        json.load(open(os.path.join(APP, jf), encoding='utf-8'))
    except Exception as e:  # noqa: BLE001
        errors.append(f'JSON invalid {jf}: {e}')

# 2) manifest sync simulation (mirrors scripts/sync-manifest.mjs pick())
cfg = open(os.path.join(SRC, 'lib/appConfig.ts'), encoding='utf-8').read()


def pick(name, fallback=''):
    for line in cfg.splitlines():
        t = line.strip()
        if not (t.startswith(f'export const {name} ') or t.startswith(f'export const {name}:')):
            continue
        eq = t.find('=')
        if eq == -1:
            continue
        rhs = t[eq + 1:].strip()
        m = re.match(r'^([\'"`])(.*?)\1\s*;?\s*(//.*)?$', rhs)
        if m:
            return m.group(2)
    return fallback


app_name = pick('APP_NAME')
short = pick('APP_SHORT_NAME', app_name)
tag = pick('APP_TAGLINE')
desc = pick('APP_DESCRIPTION')
theme = pick('APP_THEME_COLOR')
bg = pick('APP_BG_COLOR')
loc = pick('APP_LOCALE')
manifest = json.load(open(os.path.join(APP, 'public/manifest.json'), encoding='utf-8'))
expected_name = f'{app_name} — {tag}' if tag else app_name
if manifest.get('name') != expected_name:
    errors.append(f'manifest name mismatch: {manifest.get("name")} != {expected_name}')
for k, v in [('short_name', short), ('description', desc), ('theme_color', theme), ('background_color', bg), ('lang', loc)]:
    if manifest.get(k) != v:
        errors.append(f'manifest {k} mismatch: {manifest.get(k)!r} != {v!r}')
for ic in manifest.get('icons', []):
    if not os.path.exists(os.path.join(APP, 'public', ic['src'].lstrip('/'))):
        errors.append(f'manifest icon missing: {ic["src"]}')


# 3) exports + import resolution
def exports_of(path):
    txt = open(path, encoding='utf-8').read()
    names = set()
    for m in re.finditer(r'export\s+(?:async\s+)?(?:function|const|let|var|class|interface|type|enum)\s+([A-Za-z0-9_$]+)', txt):
        names.add(m.group(1))
    for m in re.finditer(r'export\s*\{([^}]+)\}', txt):
        for part in m.group(1).split(','):
            part = part.strip()
            if not part:
                continue
            part = re.sub(r'^type\s+', '', part)
            if ' as ' in part:
                part = part.split(' as ')[-1].strip()
            names.add(part)
    if re.search(r'export\s+default\b', txt):
        names.add('default')
    return names


ts_files = [f for f in files if f.endswith(('.ts', '.tsx'))]
export_cache = {f: exports_of(f) for f in ts_files}
PKGS = {'react', 'react-dom', 'next', 'next/link', 'next/image', 'next/navigation', 'next/server',
        'next/font/google', 'tailwindcss', 'node:fs', 'node:path', 'node:url', '@capacitor/cli'}


def resolve_module(base_file, spec):
    if spec.startswith('@/'):
        target = os.path.join(SRC, spec[2:])
    elif spec.startswith('.'):
        target = os.path.normpath(os.path.join(os.path.dirname(base_file), spec))
    else:
        return None
    for cand in [target + '.ts', target + '.tsx', os.path.join(target, 'index.ts'), os.path.join(target, 'index.tsx'), target]:
        if os.path.isfile(cand):
            return cand
    return 'MISSING:' + target


import_re = re.compile(r'import\s+(?:type\s+)?([\s\S]*?)\s+from\s+[\'"]([^\'"]+)[\'"]', re.M)
for f in ts_files:
    txt = open(f, encoding='utf-8').read()
    for m in import_re.finditer(txt):
        clause, spec = m.group(1), m.group(2)
        if spec in PKGS or not (spec.startswith('@/') or spec.startswith('.')):
            continue
        resolved = resolve_module(f, spec)
        if resolved is None:
            continue
        if resolved.startswith('MISSING'):
            errors.append(f'[{os.path.relpath(f, APP)}] unresolved import {spec!r} -> {resolved}')
            continue
        clause = clause.strip()
        default_name, named = None, []
        mm = re.match(r'^([A-Za-z0-9_$]+)\s*(?:,\s*\{([\s\S]*)\})?$', clause)
        if mm:
            default_name = mm.group(1)
            if mm.group(2):
                named = [n.strip() for n in mm.group(2).split(',') if n.strip()]
        else:
            mb = re.search(r'\{([\s\S]*)\}', clause)
            if mb:
                named = [n.strip() for n in mb.group(1).split(',') if n.strip()]
        ex = export_cache.get(resolved, set())
        if default_name and default_name not in ('type', 'React') and 'default' not in ex:
            errors.append(f'[{os.path.relpath(f, APP)}] default import {default_name!r} not found in {os.path.relpath(resolved, APP)}')
        for n in named:
            n = re.sub(r'^type\s+', '', n)
            if ' as ' in n:
                n = n.split(' as ')[0].strip()
            if n and n not in ex:
                errors.append(f'[{os.path.relpath(f, APP)}] imported name {n!r} not exported by {os.path.relpath(resolved, APP)}')


# 4) bracket balance + 'use client' + referenced images
def strip_strings(code):
    out, i, n, state = [], 0, len(code), None
    while i < n:
        c = code[i]
        nxt = code[i + 1] if i + 1 < n else ''
        if state is None:
            if c == '/' and nxt == '/':
                state = '//'; i += 2; continue
            if c == '/' and nxt == '*':
                state = '/*'; i += 2; continue
            if c in '\'"`':
                state = c; out.append(' '); i += 1; continue
            out.append(c); i += 1; continue
        if state == '//':
            if c == '\n':
                state = None; out.append('\n')
            i += 1; continue
        if state == '/*':
            if c == '*' and nxt == '/':
                state = None; i += 2; continue
            i += 1; continue
        if state in '\'"':
            if c == '\\':
                i += 2; continue
            if c == state:
                state = None
            if c == '\n':
                out.append('\n')
            i += 1; continue
        if state == '`':
            if c == '\\':
                i += 2; continue
            if c == '`':
                state = None; i += 1; continue
            if c == '\n':
                out.append('\n')
            i += 1; continue
    return ''.join(out), state


for f in ts_files:
    txt = open(f, encoding='utf-8').read()
    stripped, final_state = strip_strings(txt)
    if final_state is not None:
        errors.append(f'[{os.path.relpath(f, APP)}] unterminated string/comment state {final_state}')
    stack, line, ok = [], 1, True
    pairs = {')': '(', ']': '[', '}': '{'}
    for ch in stripped:
        if ch == '\n':
            line += 1
        elif ch in '([{':
            stack.append((ch, line))
        elif ch in ')]}':
            if not stack or stack[-1][0] != pairs[ch]:
                errors.append(f'[{os.path.relpath(f, APP)}] mismatched {ch!r} near line {line}')
                ok = False
                break
            stack.pop()
    if ok and stack:
        errors.append(f'[{os.path.relpath(f, APP)}] unclosed {stack[-1][0]!r} from line {stack[-1][1]}')
    needs_client = bool(re.search(r'\b(useState|useEffect|useRef|useCallback|useMemo|useContext|createContext|onClick=|onChange=)\b', txt))
    is_client = txt.lstrip().startswith("'use client'") or txt.lstrip().startswith('"use client"')
    if needs_client and not is_client and '/app/layout.tsx' not in f and '/app/page.tsx' not in f:
        warnings.append(f"possibly missing 'use client': {os.path.relpath(f, APP)}")

all_txt = ''
for f in ts_files + [os.path.join(APP, 'public/sw.js')]:
    all_txt += open(f, encoding='utf-8').read() + '\n'
for m in re.finditer(r'/images/[A-Za-z0-9_./-]+\.(?:jpg|png|webp)', all_txt):
    if not os.path.exists(os.path.join(APP, 'public', m.group(0).lstrip('/'))):
        errors.append(f'referenced image missing: {m.group(0)}')
for m in re.finditer(r'/icons/[A-Za-z0-9_.-]+\.(?:png|svg)', all_txt):
    if not os.path.exists(os.path.join(APP, 'public', m.group(0).lstrip('/'))):
        errors.append(f'referenced icon missing: {m.group(0)}')

# 5) credits = 7, no leftover "3회"
if 'export const FREE_CREDITS = 7;' not in cfg:
    errors.append('FREE_CREDITS is not 7 in src/lib/appConfig.ts')
for f in files:
    if os.path.basename(f) == 'verify-static.py':
        continue  # 이 검사 스크립트 자신은 제외
    if f.endswith(('.ts', '.tsx', '.md', '.mjs', '.json', '.example', '.py')) and '/public/images' not in f:
        txt = open(f, encoding='utf-8').read()
        for m in re.finditer(r'.{0,24}3회.{0,24}', txt):
            errors.append(f'leftover 3회 mention in {os.path.relpath(f, APP)}: ...{m.group(0).strip()}... ')

# env names used in code vs .env.example
env_example = open(os.path.join(APP, '.env.example'), encoding='utf-8').read()
env_used = set(re.findall(r'process\.env\.([A-Z0-9_]+)', all_txt))
for name in sorted(env_used):
    if name in ('NODE_ENV',):
        continue
    if name not in env_example:
        warnings.append(f'env var {name} used in code but not listed in .env.example')

print(f'files={len(files)} ts/tsx={len(ts_files)} env_used={sorted(env_used)}')
print(f'ERRORS: {len(errors)}')
for e in errors:
    print('  ✗', e)
print(f'WARNINGS: {len(warnings)}')
for w in warnings:
    print('  !', w)
sys.exit(1 if errors else 0)
