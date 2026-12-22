"""english-study/data/*.txt -> site/data.js
Run: python3 data/build.py  (needs: pip install wordfreq)"""
import json, re, os, glob
from wordfreq import zipf_frequency
D = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(D, '..', 'site', 'data.js')

def rows(name, n):
    out = []
    for line in open(os.path.join(D, name), encoding='utf-8'):
        p = [x.strip() for x in line.rstrip('\n').split('|')]
        if len(p) >= n and p[0]:
            out.append(p[:n])
    return out

# ---- words: frequency order -> 1,000 / 1,000 / rest
words, seen = [], set()
for i in range(1, 9):
    for w in rows(f'words-{i:02d}.txt', 5):
        k = w[0].lower()
        if k not in seen:
            seen.add(k); words.append(w)
# 난이도: 초등(초급) · 중학(중급) · 고등(고급). level-elementary.txt / level-high.txt 목록으로 정하고,
# 두 목록에 없는 단어는 중급. 같은 레벨 안에서는 자주 쓰는 단어부터.
def wordlist(name):
    out = set()
    for line in open(os.path.join(D, name), encoding='utf-8'):
        if not line.startswith('#'): out.update(line.split())
    return out
ELEM, HIGH = wordlist('level-elementary.txt'), wordlist('level-high.txt')
words.sort(key=lambda w: -zipf_frequency(w[0], 'en'))
for w in words:
    k = w[0].lower()
    w.append(1 if k in ELEM else 3 if k in HIGH else 2)
lv = {w[0].lower(): w[5] for w in words}
for L in (1, 2, 3):  # alphabetical inside each level for learning
    pass

# ---- verbs
irr = {r[0]: r for r in rows('irregular.txt', 4)}
DBL = set('clap stop plan drop admit commit prefer occur refer regret control ban chat drag grab hug jog nod rob rub skip slip step ship shop tap trap wrap beg fit permit submit transfer omit equip rot pat pop plug scan slam'.split())
def reg(b):
    if b in DBL: return b + b[-1] + 'ed'
    if b.endswith('e'): return b + 'd'
    if re.search(r'[^aeiou]y$', b): return b[:-1] + 'ied'
    return b + 'ed'
verbs, vs = [], set()
for w in words:
    if w[1] != 'v.': continue
    b = w[0]
    if ' ' in b or b in vs: continue
    vs.add(b)
    if b in irr:
        verbs.append([b, irr[b][1], irr[b][2], w[2], w[3], w[4], 1, w[5]])
    else:
        p = reg(b); verbs.append([b, p, p, w[2], w[3], w[4], 0, w[5]])
for b, r in irr.items():
    if b not in vs:
        vs.add(b); verbs.append([b, r[1], r[2], r[3], '', '', 1, lv.get(b, 3)])
# 동사별 시제 예문 (verb-ex-*.txt: 원형|시제|영어|한국어) → 각 동사 행의 9번째 칸 [[시제, 영어, 한국어], ...]
vex = {}
for fn in sorted(glob.glob(os.path.join(D, 'verb-ex-*.txt'))):
    for ln in open(fn, encoding='utf-8'):
        ln = ln.strip()
        if not ln or ln.startswith('#'): continue
        b, t, e, k = [x.strip() for x in ln.split('|')]
        assert t in ('현재', '과거', '미래'), ln
        vex.setdefault(b, []).append([t, e, k])
for v in verbs:
    l = ([['현재', v[4], v[5]]] if v[4] else []) + vex.pop(v[0], [])
    assert len(l) >= 3, (v[0], len(l))
    v.append(l)
assert not vex, list(vex)
_ve = [x[1] for v in verbs for x in v[8]]
assert len(set(_ve)) == len(_ve), [x for x in _ve if _ve.count(x) > 1][:5]

# ---- adjectives: 원급|비교급|최상급 (adj_forms.py) + 예문 (adj-ex-*.txt: 원급|종류|영어|한국어)
import sys; sys.path.insert(0, D); from adj_forms import forms as adj_forms
adjs, _as = [], set()
for w in words:
    if w[1] != 'adj.' or w[0] in _as: continue
    _as.add(w[0]); c, s_, k = adj_forms(w[0])
    adjs.append([w[0], c, s_, w[2], w[3], w[4], k, w[5]])
aex = {}
for fn in sorted(glob.glob(os.path.join(D, 'adj-ex-*.txt'))):
    for ln in open(fn, encoding='utf-8'):
        ln = ln.strip()
        if not ln or ln.startswith('#'): continue
        a, t, e, k = [x.strip() for x in ln.split('|')]
        assert t in ('원급', '비교급', '최상급'), ln
        aex.setdefault(a, []).append([t, e, k])
for a in adjs:
    l = ([['원급', a[4], a[5]]] if a[4] else []) + aex.pop(a[0], [])
    assert len(l) >= 3, (a[0], len(l))
    a.append(l)
assert not aex, list(aex)
_ae = [x[1] for a in adjs for x in a[8]]
assert len(set(_ae)) == len(_ae), [x for x in _ae if _ae.count(x) > 1][:5]
print('adjs', len(adjs), 'examples', len(_ae))

# ---- 영작 연습 (writing.txt: @ id | 제목 | 설명 / 한국어 | 정답 패턴)
def wshow(pat):  # 패턴에서 대표 정답 하나: [A/B] → A, (x) → x
    a = pat.split('||')[0].strip()
    a = re.sub(r'\[([^\]]*)\]', lambda m: m.group(1).split('/')[0], a)
    return re.sub(r'\(([^)]*)\)', r'\1', a).replace('  ', ' ')
write = []
for ln in open(os.path.join(D, 'writing.txt'), encoding='utf-8'):
    ln = ln.rstrip('\n')
    if not ln.strip() or ln.startswith('#'): continue
    if ln.startswith('@'):
        i, t, d = [x.strip() for x in ln[1:].split('|')]
        write.append({'id': i, 't': t, 'd': d, 'q': []}); continue
    ko, pat = [x.strip() for x in ln.split('|', 1)]
    assert pat.count('[') == pat.count(']') and pat.count('(') == pat.count(')'), ln
    write[-1]['q'].append([ko, pat, wshow(pat)])
assert all(len(w['q']) == 30 for w in write), [(w['id'], len(w['q'])) for w in write]
print('write', len(write), 'sets', sum(len(w['q']) for w in write))

# ---- idioms / phrasal verbs
ART = {'a','an','the','one\'s','someone','something','sb','sth','it','your','my','is','be','and','or','of'}
PART = ['up','down','out','off','over','back','away','in','on','around','through','into','along','by','after','about','across','apart','ahead','forward','to','for','at','with']
def blank(en, ex):
    toks = re.findall(r"[a-zA-Z']+", en)
    exw = {t.lower() for t in re.findall(r"[a-zA-Z']+", ex)}
    if len(toks) <= 3:
        for t in toks[1:]:
            if t.lower() in PART and t.lower() in exw: return t
    cand = [(len(t), i, t) for i, t in enumerate(toks) if t.lower() not in ART and t.lower() in exw]
    return max(cand)[2] if cand else ''
idioms, iseen = [], set()
for f in ('idioms-0.txt', 'phrasal-1.txt', 'idioms-2.txt'):
    for r in rows(f, 5):
        k = r[0].lower()
        if k in iseen: continue
        iseen.add(k)
        idioms.append([r[0], int(r[1]), r[2], r[3], r[4], blank(r[0], r[3])])

# ---- 문장 배열: 직접 만든 문장 + 단어·숙어 예문에서 레벨마다 300개
import random
SENT_PER_LEVEL = 300
sents, sseen = [], set()
cand = {1: [], 2: [], 3: []}
for r in rows('sentences.txt', 3):
    cand[int(r[0])].append([r[1], r[2], int(r[0]), 0])
for w in words: cand[w[5]].append([w[3], w[4], w[5], 1])
for i in idioms: cand[i[1]].append([i[3], i[4], i[1], 1])
# 문장 난이도: 들어 있는 단어의 최고 레벨과 문장 길이로 다시 매깁니다 (직접 만든 문장은 그대로).
IRR_PAST = {}
for b, r in irr.items():
    for f in r[1].split('/') + r[2].split('/'): IRR_PAST[f] = b
def base_of(t):
    t = t.lower().strip("'")
    if t in lv: return t
    if t in IRR_PAST: return IRR_PAST[t]
    t = re.sub(r"'(s|re|ve|ll|d|m|t)$", '', t)
    for suf, rep in (('ies', 'y'), ('ied', 'y'), ('ing', ''), ('ing', 'e'), ('ed', ''), ('ed', 'e'), ('es', ''), ('s', ''), ('ly', ''), ('er', ''), ('est', '')):
        if t.endswith(suf) and t[:-len(suf)] + rep in lv: return t[:-len(suf)] + rep
        if suf in ('ing', 'ed') and len(t) > 5 and t[-len(suf)-1] == t[-len(suf)-2] and t[:-len(suf)-1] in lv: return t[:-len(suf)-1]
    return None
def sent_level(en):
    toks = re.findall(r"[A-Za-z']+", en)
    levels = [lv[b] for b in (base_of(t) for t in toks) if b in lv]
    top = max(levels) if levels else 1
    n = len(toks)
    if top == 1 and n <= 8: return 1
    if top == 3 or n >= 12: return 3
    return 2
pool = {1: [], 2: [], 3: []}
for L in (1, 2, 3):
    for c in cand[L]:
        if not c[1] or re.search(r'[";:()]', c[0]) or not 4 <= len(c[0].split()) <= 14: continue
        pool[c[2] if c[3] == 0 else sent_level(c[0])].append(c)
for L in (1, 2, 3):
    mine = [c for c in pool[L] if c[3] == 0]
    rest = [c for c in pool[L] if c[3] == 1]
    random.Random(L).shuffle(rest)
    n = 0
    for c in mine + rest:
        if n >= SENT_PER_LEVEL: break
        k = c[0].lower()
        if k in sseen: continue
        sseen.add(k); sents.append([c[0], c[1], L]); n += 1
    print('sentence pool', L, len(pool[L]), '->', n)

# ---- 명언
quotes, qseen = [], set()
for f in sorted(x for x in os.listdir(D) if x.startswith('quotes-') and x.endswith('.txt')):
    for r in rows(f, 3):
        if r[0].lower() in qseen: continue
        qseen.add(r[0].lower()); quotes.append(r)

# ---- 주요 동사 10개의 쓰임
# core-verbs.txt 에 동사·쓰임을 정의하고, core-more-*.txt 의 예문은 같은 동사·같은 뜻의 쓰임에 합칩니다.
core, cur, use = [], None, None
for f in ['core-verbs.txt'] + sorted(x for x in os.listdir(D) if x.startswith('core-more-')):
    for ln in open(os.path.join(D, f), encoding='utf-8'):
        ln = ln.rstrip('\n')
        if not ln.strip() or ln.startswith('#'): continue
        if ln.startswith('@'):
            parts = [x.strip() for x in ln[1:].split('|')]
            cur = next((c for c in core if c['v'] == parts[0]), None)
            if cur is None:
                cur = {'v': parts[0], 'forms': [x.strip() for x in parts[1].split('·')], 'ko': parts[2], 'uses': []}; core.append(cur)
        elif ln.startswith('='):
            m, pat = [x.strip() for x in ln[1:].split('|')]
            use = next((u for u in cur['uses'] if u['m'] == m), None)
            if use is None:
                use = {'m': m, 'p': pat, 'ex': []}; cur['uses'].append(use)
        else:
            parts = [x.strip() for x in ln.split('|')]
            assert ln.count('[') == 1 and len(parts) in (2, 3), (f, ln)
            form = parts[0][parts[0].index('[') + 1:parts[0].index(']')]
            assert form.lower() in [x.lower() for x in cur['forms']], (f, 'blank is not a form of ' + cur['v'], ln)
            use['ex'].append(parts + ([''] if len(parts) == 2 else []))
# 같이 정답이 될 수 있는 동사(alt): 활용형으로 적어도 원형으로 바꾸고, 주요 동사가 아니면 뺍니다
fmap = {f.lower(): c['v'] for c in core for f in c['forms']}
for c in core:
    for u in c['uses']:
        for e in u['ex']:
            e[2] = ', '.join(dict.fromkeys(fmap[a.lower()] for a in (x.strip() for x in e[2].split(',')) if a and a.lower() in fmap and fmap[a.lower()] != c['v']))
seen_ex = set()
for c in core:
    for u in c['uses']:
        for e in u['ex']:
            k = e[0].replace('[', '').replace(']', '')
            assert k not in seen_ex, ('duplicate example', k); seen_ex.add(k)
assert len(core) == 10 and all(len(c['forms']) == 5 for c in core)

# ---- 생활영어 문장 (상황|영어|한국어)
daily = []
for ln in open(os.path.join(D, 'daily.txt'), encoding='utf-8'):
    ln = ln.strip()
    if not ln or ln.startswith('#'): continue
    c, e, k = [x.strip() for x in ln.split('|')]
    assert len(e.split()) >= 3, e
    daily.append([e, k, c])
assert len({d[0] for d in daily}) == len(daily)

# ---- 필수 표현 (잉글리스트 영상 목록, 예문은 새로 씀)
ess, cur = [], None
for ln in open(os.path.join(D, 'essential.txt'), encoding='utf-8'):
    ln = ln.rstrip('\n')
    if not ln.strip() or (ln.startswith('#') and not ln.startswith('# ')) or (ln.startswith('# ') and ln.count('|') != 2): continue
    if ln.startswith('# ') or ln.startswith('+ '):
        h, m, n = [x.strip() for x in ln[2:].split('|')]
        cur = {'h': h, 'm': m, 'n': n, 'ex': []}
        if ln.startswith('# '): cur['rel'] = []; ess.append(cur)
        else: ess[-1]['rel'].append(cur)
        continue
    e, k = [x.strip() for x in ln.split('|')]
    assert '[' in e and ']' in e, e
    cur['ex'].append([e, k])
ess_ex = [x[0] for it in ess for r in [it] + it['rel'] for x in r['ex']]
assert len(set(ess_ex)) == len(ess_ex) and all(len(it['ex']) >= 2 for it in ess)

# 필수 표현 예문도 생활영어 문장에 넣어요 (10개 표현씩 묶어서 '필수 표현 1–10' 같은 분류로)
_seen = {d[0] for d in daily}; n_ess_daily = 0
for i, it in enumerate(ess):
    g = i // 10; cat = '🔥 필수 %d–%d' % (g * 10 + 1, min(g * 10 + 10, len(ess)))
    for r in [it] + it['rel']:
        for e, k in r['ex']:
            e = e.replace('[', '').replace(']', '')
            if e in _seen or '—' in e or len(e.split()) < 3: continue
            _seen.add(e); daily.append([e, k, cat]); n_ess_daily += 1
print('ess -> daily', n_ess_daily)

js = ('/* generated by data/build.py — do not edit */\n'
      'window.WORDS=' + json.dumps(words, ensure_ascii=False, separators=(',', ':')) + ';\n'
      'window.VERBS=' + json.dumps(verbs, ensure_ascii=False, separators=(',', ':')) + ';\n'
      'window.WRITE=' + json.dumps(write, ensure_ascii=False, separators=(',', ':')) + ';\n'
      'window.ADJS=' + json.dumps(adjs, ensure_ascii=False, separators=(',', ':')) + ';\n'
      'window.IDIOMS=' + json.dumps(idioms, ensure_ascii=False, separators=(',', ':')) + ';\n'
      'window.SENTENCES=' + json.dumps(sents, ensure_ascii=False, separators=(',', ':')) + ';\n'
      'window.QUOTES=' + json.dumps(quotes, ensure_ascii=False, separators=(',', ':')) + ';\n'
      'window.CORE=' + json.dumps(core, ensure_ascii=False, separators=(',', ':')) + ';\n'
      'window.DAILY=' + json.dumps(daily, ensure_ascii=False, separators=(',', ':')) + ';\n'
      'window.ESS=' + json.dumps(ess, ensure_ascii=False, separators=(',', ':')) + ';\n')
open(OUT, 'w', encoding='utf-8').write(js)

# ---- 영화·드라마 대본 (직접 쓴 창작 장면) → site/scripts.js
import glob
scripts = []
for f in sorted(glob.glob(os.path.join(D, 'scripts-*.txt'))):
    kind = 'movie' if 'movie' in f else 'long' if 'long' in f else 'drama'
    for ln in open(f, encoding='utf-8'):
        ln = ln.rstrip('\n')
        if not ln.strip() or ln.startswith('#'): continue
        if ln.startswith('@'):
            sid, title, genre, desc, cast = [x.strip() for x in ln[1:].split('|')]
            cast = {c.split(':')[0].strip(): c.split(':')[1].strip() for c in cast.split(',')}
            scripts.append({'id': sid, 'kind': kind, 'title': title, 'genre': genre, 'desc': desc, 'cast': cast, 'lines': [], 'ex': []})
        elif ln.startswith('=='):  # 장편: 챕터 시작
            t, d = [x.strip() for x in ln[2:].split('|')]
            scripts[-1].setdefault('ch', []).append({'t': t, 'desc': d, 'lines': [], 'ex': []})
        elif ln.startswith('!'):
            e, k = [x.strip() for x in ln[1:].split('|')]
            (scripts[-1]['ch'][-1] if scripts[-1].get('ch') else scripts[-1])['ex'].append([e, k])
        else:
            sp, en, ko = [x.strip() for x in ln.split('|')]
            sc = scripts[-1]; g = sc['cast'].get(sp)
            if g is None:  # "DR. MILLER" 처럼 직함이 붙은 이름은 마지막 단어로 맞춥니다
                g = next((v for k, v in sc['cast'].items() if k.split()[-1] == sp.split()[-1]), None)
            assert g in ('m', 'f'), (sc['id'], sp)
            (sc['ch'][-1] if sc.get('ch') else sc)['lines'].append([sp, g, en, ko])
for sc in scripts:
    del sc['cast']
    if sc.get('ch'): del sc['lines'], sc['ex']
def all_lines(sc): return [l for c in sc['ch'] for l in c['lines']] if sc.get('ch') else sc['lines']
assert len(set(s['id'] for s in scripts)) == len(scripts)
open(os.path.join(D, '..', 'site', 'scripts.js'), 'w', encoding='utf-8').write(
    '/* generated by data/build.py — 영화·드라마 창작 대본 */\nwindow.SCRIPTS=' + json.dumps(scripts, ensure_ascii=False, separators=(',', ':')) + ';\n')

# ---- 원어민 음성 녹음 목록 (data/make-audio.sh 가 이 목록으로 audio/*.m4a 를 만듭니다)
def fnv(t):  # app.js 의 akey() 와 같은 계산 (UTF-16 코드 단위 기준 FNV-1a 32비트)
    h = 0x811c9dc5
    for c in t.encode('utf-16-le').decode('utf-16-le'):
        for u in ([ord(c)] if ord(c) < 0x10000 else [0xD800 + ((ord(c) - 0x10000) >> 10), 0xDC00 + ((ord(c) - 0x10000) & 0x3FF)]):
            h ^= u; h = (h * 0x01000193) & 0xFFFFFFFF
    return format(h, '08x')
texts = []
for w in words: texts += [w[0], w[3]]
for v in verbs: texts += [v[0], v[4]] + [x[1] for x in v[8]]
for a in adjs: texts += [a[0]] + [x for x in (a[1], a[2]) if x] + [x[1] for x in a[8]]
for v in verbs: texts += [f for f in v[1].split('/') + v[2].split('/')]
for w in write: texts += [q[2] for q in w['q']]
for i in idioms: texts += [i[0], i[3]]
for t in sents: texts.append(t[0])
for q in quotes: texts.append(q[0])
for d in daily: texts.append(d[0])
for t in ess_ex: texts.append(t.replace('[', '').replace(']', ''))
for it in ess:
    for r in [it] + it['rel']: texts.append(r['h'].replace(' / ', ', '))
for c in core:
    for u in c['uses']: texts += [e[0].replace('[', '').replace(']', '') for e in u['ex']]
texts += ["Hello! This is my voice.", "Nice to meet you. Let's study English together."]
seen_t, lines = {}, []
for t in texts:
    t = t.strip()
    if not t or t in seen_t: continue
    seen_t[t] = fnv(t); lines.append(seen_t[t] + '\t' + t)
for sc in scripts:
    for sp, g, en, ko in all_lines(sc):
        t = en.strip()
        if g == 'f':
            if t not in seen_t: seen_t[t] = fnv(t); lines.append(seen_t[t] + '\t' + t)
        else:
            k = 'm|' + t
            if k not in seen_t: seen_t[k] = fnv(k); lines.append(seen_t[k] + '\t' + t + '\tMALE')
assert len(set(seen_t.values())) == len(lines), 'hash collision'
open(os.path.join(D, '..', 'site', 'audio-list.txt'), 'w', encoding='utf-8').write('\n'.join(lines) + '\n')
print('audio clips', len(lines))
from collections import Counter
print('words', len(words), Counter(w[5] for w in words))
print('verbs', len(verbs), 'irregular', sum(v[6] for v in verbs))
print('idioms', len(idioms), Counter(i[1] for i in idioms), 'no-blank', sum(1 for i in idioms if not i[5]))
print('core', {c['v']: sum(len(u['ex']) for u in c['uses']) for c in core}, 'daily', len(daily), 'ess', len(ess), len(ess_ex), 'sentences', len(sents), 'quotes', len(quotes), 'scripts', len(scripts), sum(len(all_lines(x)) for x in scripts))
print(os.path.getsize(OUT)//1024, 'KB')
