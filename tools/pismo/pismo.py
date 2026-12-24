"""Zamienia krój Playwrite PL (polskie pismo szkolne, SIL OFL) na kreski do pisania po śladzie: js/pismo.js.

Użycie:  pip install fonttools uharfbuzz scikit-image scipy pillow
         python3 pismo.py PlaywritePL[wght].ttf > ../../js/pismo.js
         python3 pismo.py PlaywritePL[wght].ttf imiona.txt > ../../js/imiona.js   (imiona dzieci, nowe imię: dopisz do imiona.txt)

Krój ma obrysy, a gra potrzebuje środka kreski, kolejności i kierunku. Dlatego: cienka odmiana kroju → szkielet
(linia środkowa) → trasa po szkielecie przez punkty z tabeli ROUTES (kolejność szkolna) → gładkie krzywe.
Punkty są w jednostkach kroju (y w górę, 0 = linia, 500 = małe litery, 986 = wielkie).
"""
import sys, json, heapq, io
import numpy as np
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.basePen import BasePen
from PIL import Image, ImageDraw
from skimage.morphology import skeletonize
from scipy.ndimage import gaussian_filter1d
import uharfbuzz as hb

LETTERS = 'abcdefghijklłmnoprstuwyz' + 'ąćęńóśźż' + 'ABCDEFGHIJKLŁMNOPRSTUWZ'  # wielkie Y, Ć, Ó, Ś, Ź, Ż też działają: wystarczy dopisać
WORDS = 'Leon kot lew lis auto sowa smok tort dino pies ser kiwi ananas rower medal mleko kosmos miś słoń żaba żółw tęcza pączek zł cm kg'.split()

# Kreski rozdziela „;”. Punkt „x,y” = jedź po szkielecie do najbliższego miejsca; „-x,y” = prosto; „!” = ostry róg lub powrót po śladzie.
# „=” przed ujemnym x = zwykły punkt. „X” = koniec litery (prawy dolny), „O” = początek łącznika przy literze o. Kreski po „|” pisze się na końcu wyrazu (kropki, poprzeczki).
ROUTES = {
 'a': '440,470 90,250 270,0 420,60 460,200 460,496! 460,200 X',
 'b': '136,980 136,200 300,0 480,250 400,506',
 'c': '438,436 300,500 90,250 300,0 X',
 'd': '440,470 90,250 270,0 420,60 460,200 460,982! 460,200 X',
 'e': '-56,2 100,40 -190,110 340,360 212,500 80,340 130,130 -200,50 300,0 454,88',
 'f': '-54,2 60,70 130,170 -190,300 330,800 250,986 166,850 166,400 -165,200 164,100 164,-480;102,12 250,20 386,162',
 'g': '440,470 90,250 270,0 420,60 460,200 460,496! 460,200 458,-300 300,-486 200,-340 330,-150 -540,0 X',
 'h': '138,986 138,500 138,10! 138,300 340,500 490,300 490,100 X',
 'i': '{l},496 {l},200 X|{l},748 -{l},722',
 'j': '158,496 158,100 158,-300 40,-486 =-55,-370 30,-150 -240,0 X|158,748 -158,722',
 'k': '{l},980 {l},10;442,496 -180,268! 300,100 X',
 'l': '{l},980 {l},200 X',
 'm': '{a} 110,470 {l},300 {l},6! {l},340 330,500 {r},350 {r},10! {r},340 700,500 830,300 830,100 X',
 'n': '{a} 110,470 {l},300 {l},6! {l},340 340,500 510,300 510,100 X',
 'o': 'O 300,500 95,250 300,0 505,250 O',
 'p': '138,496 138,100 136,-476! 138,100 142,340 340,500 490,350 465,100 X',
 'r': '{a} 110,470 {l},300 {l},6! {l},340 290,502! {t}',
 's': '{b} 207,425 224,526! 207,425 390,300 420,150 300,0 162,40',
 't': '166,716 166,300 X|52,484 {c},486',
 'u': '{l},494 {l},200 280,0 440,60 {r},200 {r},496! {r},200 X',
 'w': '{l},496 {l},200 280,0 420,60 {r},200 {r},496! {r},200 600,0 780,250 700,500',
 'y': '130,492 130,200 280,0 440,60 474,200 476,496! 476,200 476,-300 320,-486 220,-340 350,-150 -560,0 X',
 'z': '90,482 415,482! 95,20! {z}',
 'q': '440,470 90,250 270,0 420,60 460,200 460,496! 460,-476',
 'v': '{a} {l},200 {m},0 {r},230 {d}',
 'x': '{a} {d};{b} -{c}',
 'A': '58,20 330,150 540,700 604,970! 680,700 860,100 1116,252;460,357 750,357',
 'B': '330,844 330,200 200,0 62,88;112,830 500,986 800,780 621,545 514,530! 621,539 860,300 600,0 424,40',
 'C': '800,816 500,986 120,500 480,0 776,148',
 'D': '346,848 344,170 -330,85 220,0 130,80 210,140 -360,78 600,0 980,500 560,986 102,756',
 'E': '664,880 420,986 180,750 340,520 530,518! 340,518 130,250 400,0 690,152',
 'F': '330,968 330,200 200,0 64,82;66,858 330,968 764,968;330,492 694,494',
 'G': '782,864 500,986 130,500 450,30 760,300 816,450! 818,120 -818,-60 818,-300 660,-486 570,-340 760,-50 -870,80 1028,206',
 'H': '86,880 250,986 346,850 346,120 250,0 160,150 300,370 -400,410 700,550 -850,625 980,800 890,986 800,850 798,130 900,0 1058,84',
 'I': '82,862 170,955 300,935 412,968! 412,200 250,0 94,86',
 'J': '52,864 140,955 270,935 380,968! 381,120 -381,-60 381,-300 230,-486 125,-340 320,-50 -435,80 594,206',
 'K': '62,862 150,955 280,935 391,968! 391,500 394,8;1028,958 800,850 560,508 396,505! 560,504 750,250 950,0 1100,52',
 'L': '678,828 480,986 270,750 271,170 -258,85 150,0 60,70 140,140 -300,75 550,10 {x}',
 'M': '158,288 210,5 450,500 553,960! 650,500 789,15! 1000,600 1101,960! 1180,400 1320,5 1494,254',
 'N': '118,286 210,5 390,400 398,960! 650,500 896,20! 900,500 1050,980 1220,926',
 'O': '760,850 500,986 120,500 500,0 885,500 760,850',
 'P': '332,846 330,200 200,0 62,88;110,828 500,986 830,750 432,416',
 'Q': '760,850 500,986 120,500 500,0 885,500 760,850;524,164 -752,-160',
 'R': '328,842 330,200 200,0 62,88;110,828 500,986 820,750 525,458 456,478! 525,455 750,100 870,5 1002,72',
 'S': '634,882 400,986 150,770 400,510 640,250 380,0 102,108',
 'T': '428,966 428,200 300,0 162,88;32,830 200,960 760,970',
 'U': '44,880 200,986 300,850 300,200 510,0 740,100 790,200 796,982! 792,200 890,0 1022,90',
 'V': '28,854 160,986 300,800 540,0 820,600 805,920 752,962! 805,920 988,872',
 'X': '{a} {d};{b} -{c}',
 'W': '34,856 180,986 270,800 500,0 730,400 757,690! 790,400 1000,0 1230,500 -1204,920 1154,962! 1210,918 1390,870',
 'Z': '130,886 300,980 600,945 800,962! 105,18! 270,40 700,0 866,178',
}
def split_name(g): return g.split('.')[0], g.split('.')[1:]

class Flat(BasePen):
    def __init__(s, gs): super().__init__(gs); s.c = []
    def _moveTo(s, p): s.c.append([p])
    def _lineTo(s, p): s.c[-1].append(p)
    def _curveToOne(s, a, b, c):
        p = s.c[-1][-1]
        for i in range(1, 13):
            t = i / 12; u = 1 - t
            s.c[-1].append(tuple(u**3*p[k] + 3*u*u*t*a[k] + 3*u*t*t*b[k] + t**3*c[k] for k in (0, 1)))

S, OX, OY, WW, HH, AA = 0.5, 400, 1400, 2200, 2000, 4
class Skel:
    """Linia środkowa znaku jako graf pikseli."""
    def __init__(self, gs, name):
        pen = Flat(gs); gs[name].draw(pen); acc = np.zeros((int(HH*S*AA), int(WW*S*AA)), np.int8)
        for c in pen.c:
            q = [((x+OX)*S*AA, (OY-y)*S*AA) for x, y in c]
            area = sum(q[i-1][0]*q[i][1] - q[i][0]*q[i-1][1] for i in range(len(q)))
            m = Image.new('L', (acc.shape[1], acc.shape[0])); ImageDraw.Draw(m).polygon(q, fill=1); acc += np.array(m).astype(np.int8) * (1 if area > 0 else -1)
        big = (acc != 0).astype(np.float32); h, w = big.shape
        self.sk = skeletonize(big.reshape(h//AA, AA, w//AA, AA).mean((1, 3)) > .5)
        self.px = set(zip(*map(lambda a: a.tolist(), np.where(self.sk)))); self.arr = np.array(sorted(self.px))
        nb = lambda p: sum((p[0]+a, p[1]+b) in self.px for a in (-1,0,1) for b in (-1,0,1)) - 1
        self.ends = [self.xy(p) for p in self.px if nb(p) == 1]
    def xy(self, p): return (p[1]/S - OX, OY - p[0]/S)
    def near(self, x, y, quiet=False):
        d = np.hypot(self.arr[:,1]/S - OX - x, OY - self.arr[:,0]/S - y); i = d.argmin()
        if d[i] > 60 and not quiet: print('daleko', x, y, d[i], file=sys.stderr)
        return tuple(self.arr[i].tolist())
    def walk(self, a, b):
        q = [(0, a)]; D = {a: 0}; P = {}
        while q:
            d, p = heapq.heappop(q)
            if p == b: break
            if d > D[p]: continue
            for i in (-1,0,1):
                for j in (-1,0,1):
                    r = (p[0]+i, p[1]+j)
                    if (i or j) and r in self.px and d + (i*i+j*j)**.5 < D.get(r, 1e9): D[r] = d + (i*i+j*j)**.5; P[r] = p; heapq.heappush(q, (D[r], r))
        o = [b]
        while o[-1] != a: o.append(P[o[-1]])
        return [self.xy(p) for p in o[::-1]]

def fit(pts, tol=3.0):
    """Schneider: krzywe trzeciego stopnia przez punkty."""
    pts = np.array(pts, float); n = len(pts)
    def unit(v): return v / (np.hypot(*v) or 1)
    def tang(i, side):
        k = min(9, n - 1); return unit(pts[min(n-1, i+k)] - pts[i]) if side > 0 else unit(pts[max(0, i-k)] - pts[i])
    def rec(a, b, t1, t2):
        P = pts[a:b+1]; d = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; L = d[-1]
        if b - a < 3: return [(P[0], P[0] + t1*L/3, P[-1] + t2*L/3, P[-1])]
        u = d / L
        for _ in range(5):
            B = np.array([(1-u)**3, 3*u*(1-u)**2, 3*u*u*(1-u), u**3]); A1 = t1*B[1][:, None]; A2 = t2*B[2][:, None]
            C = np.array([[np.sum(A1*A1), np.sum(A1*A2)], [np.sum(A1*A2), np.sum(A2*A2)]]); T = P - (P[0]*(B[0]+B[1])[:, None] + P[-1]*(B[2]+B[3])[:, None])
            X = np.array([np.sum(A1*T), np.sum(A2*T)]); det = np.linalg.det(C); al = np.linalg.solve(C, X) if abs(det) > 1e-9 else [L/3, L/3]
            if al[0] < L*.05 or al[1] < L*.05 or al[0] > L*1.5 or al[1] > L*1.5: al = [L/3, L/3]
            c = [P[0], P[0]+t1*al[0], P[-1]+t2*al[1], P[-1]]; Q = B.T @ np.array(c); e = np.hypot(*(Q - P).T)
            if e.max() < tol: return [c]
            d1 = 3*((1-u)**2)[:, None]*(c[1]-c[0]) + 6*(u*(1-u))[:, None]*(c[2]-c[1]) + 3*(u*u)[:, None]*(c[3]-c[2])
            d2 = 6*(1-u)[:, None]*(c[2]-2*c[1]+c[0]) + 6*u[:, None]*(c[3]-2*c[2]+c[1])
            de = np.sum(d1*d1, 1) + np.sum((Q-P)*d2, 1); u = np.clip(u - np.where(np.abs(de) > 1e-9, np.sum((Q-P)*d1, 1)/np.where(de == 0, 1, de), 0), 0, 1)
        m = a + min(max(int(e.argmax()), 2), b - a - 2); t = unit(pts[max(a, m-5)] - pts[min(b, m+5)])
        return rec(a, m, t1, t) + rec(m, b, -t, t2)
    return rec(0, n-1, tang(0, 1), tang(n-1, -1))

def smooth(p):
    """równy krok i wygładzenie (szkielet lekko skręca przy skrzyżowaniach); końce zostają"""
    p = np.array(p, float); keep = np.r_[True, np.hypot(*np.diff(p, axis=0).T) > 0]; p = p[keep]
    if len(p) < 3: return p
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]; n = max(4, int(d[-1] / 4)); t = np.linspace(0, d[-1], n); q = np.c_[np.interp(t, d, p[:, 0]), np.interp(t, d, p[:, 1])]
    sg = min(7, n / 8); k = min(n - 1, 28)
    ext = np.r_[2*q[0] - q[k:0:-1], q, 2*q[-1] - q[-2:-k-2:-1]]; return gaussian_filter1d(ext, sg, axis=0)[k:k+n]

def strokes(sk, name, o_at):
    """kreski znaku: (podstawowe, na koniec wyrazu); każda = lista gładkich odcinków punktów"""
    base, var = split_name(name); ends = sk.ends; low = [e for e in ends if e[1] <= 100]
    route = Y_UP if base == 'Y' else ROUTES[base]
    v = {}
    if base == 'i': v['l'] = round(next(e[0] for e in ends if 480 < e[1] < 510))
    if base in 'kl': v['l'] = round(max(ends, key=lambda e: e[1])[0])
    if base in 'mnr':
        ini = [e for e in ends if e[0] < 130 and e[1] > 300]; v['a'] = '%d,%d' % min(ini); st = sorted(round(e[0]) for e in ends if e[1] < 12 and e[0] < 560); v['l'] = st[0]; v['r'] = st[1] if len(st) > 1 else 0
        if base == 'r': tail = [e for e in ends if e[0] > 500]; v['t'] = '350,390 %d,%d' % tail[0] if tail else ''
    if base in 'xXv': pt = lambda e: '%d,%d' % e; up = sorted(e for e in ends if e[1] > 400); v['a'], v['d' if base == 'v' else 'b'] = map(pt, up[:2])
    if base in 'xX': v['c'], v['d'] = map(pt, sorted(e for e in ends if e[1] <= 400)[:2])
    if base == 'v': v['l'] = round(up[0][0]); v['m'] = v['l'] + 150; v['r'] = v['l'] + 340
    if base in 'uw': up = sorted(round(e[0]) for e in ends if 490 < e[1] < 500.5); v['l'], v['r'] = up[0], up[1]
    if base == 't': v['c'] = round(max(e[0] for e in ends if 470 < e[1] < 500))
    if base == 's': v['b'] = '-58,0' if any(e[0] < 0 for e in ends) else ''
    if base == 'z': v['z'] = '270,30 %d,%d' % max((e for e in ends if e[1] < 60), key=lambda e: e[0])
    if base == 'L': v['x'] = '%d,%d' % max(ends, key=lambda e: (e[0] > 740, e[0]))
    if base == 's': route = ROUTES['s'].replace('{b} 207,425 224,526! 207,425', '-58,0 100,150 207,425 224,526! 207,425' if v['b'] else '224,526 207,425')
    if base == 's' and any(e[0] > 450 for e in low): route += '! 300,0 494,0'
    if base == 'e' and 'med' in var: route = '182,92 340,360 212,500'
    if base == 'e' and var[-1] == 'med_o_': route = '120,258 330,300 248,500'
    if base == 'e' and ('ini' in var or var[-1:] == ['med_g_']) and max(e[0] for e in ends) < 220: route = '%d,%d 340,360 212,500' % min(ends, key=lambda e: e[1])
    if base == 'f' and 'ful_de' in var and var[-1] in ('med', 'fin'): route = '336,834 250,986 166,850 166,400 -165,200 164,100 164,-480;103,11 %d,%d' % max(low if 'med' in var else [(386, 162)])
    # w wyrazie pętlę G, J i Y domyka dopiero łącznik
    if base in 'GJY' and 'ini' in var: route = route[:route.index({'G': ' 760,-50', 'J': ' 320,-50', 'Y': ' 690,-90'}[base])].replace('125,-340', '100,-368').replace('570,-340', '534,-366').replace('525,-370', '482,-372')
    if base == 'r' and 'med' in var or base == 'r' and var[-1] == 'ini': route = ROUTES['r'].replace('! {t}', '')
    X = '%d,%d' % max(low, key=lambda e: e[0]) if low else ''
    O = '%d,%d' % (o_at or (430, 470))
    route = route.format(**v).replace('X', X).replace('O', O)
    def run(txt, tail=base.isupper()):
        segs, cur, last = [], [], None
        toks = txt.split()
        for ti, tok in enumerate(toks):
            c = tok.endswith('!'); tok = tok.rstrip('!'); jump = tok.startswith('-') and tok.count(',') == 1 and last is not None
            x, y = map(float, (tok[1:] if jump else tok.lstrip('=')).split(','))
            if tail and ti == len(toks) - 1 and segs + cur: # wielka litera w wyrazie ma krótszy ogonek niż sama: jedź do jego prawdziwego końca
                q = [e for e in ends if e[1] < 260 and e[0] > x - 460]; far = np.hypot(*np.subtract(sk.xy(sk.near(x, y, True)), (x, y))) > 60
                if far and q: x, y = max(q)
            if jump: cur = cur or [last]; p = cur[-1]; k = max(2, int(np.hypot(x-p[0], y-p[1]) / 3)); cur += [(p[0] + (x-p[0])*i/k, p[1] + (y-p[1])*i/k) for i in range(1, k+1)]
            elif last is None: cur = [sk.xy(sk.near(x, y))]
            else: cur += sk.walk(sk.near(*cur[-1]), sk.near(x, y))
            last = cur[-1]
            if c: segs.append(cur); cur = [last]
        if len(cur) > 1: segs.append(cur)
        return segs
    main, _, late = route.partition('|')
    return [run(t) for t in main.split(';')], [run(t) for t in late.split(';')] if late else []
Y_UP = '44,874 200,986 300,850 300,300 500,80 700,180 766,300 766,978! 766,100 -766,-60 766,-300 610,-486 525,-370 690,-90 -800,30 972,182'
# łączniki i znaki diakrytyczne: zwykłe linie, tylko kierunek (od lewej); e zaczyna się od góry
LATE = ('acute', 'dotaccent', 'ogonek', 'slashshort')

def main(path, names=None):
    letters, words = (LETTERS, WORDS) if not names else ('ĆÓŚŹŻYVXQvxq', open(names).read().split())
    f = instantiateVariableFont(TTFont(path), {'wght': 100}); b = io.BytesIO(); f.save(b); gs = f.getGlyphSet()
    font = hb.Font(hb.Face(b.getvalue())); cache = {}; out = {}
    def sk(n):
        if n not in cache: cache[n] = Skel(gs, n)
        return cache[n]
    for w in list(letters) + words:
        buf = hb.Buffer(); buf.add_str(w); buf.guess_segment_properties(); hb.shape(font, buf)
        gl = [(font.glyph_to_string(i.codepoint), p) for i, p in zip(buf.glyph_infos, buf.glyph_positions)]; x = 0; now, late = [], []
        move = lambda segs, dx, dy: [[(a+dx, b_+dy) for a, b_ in s] for s in segs]
        for i, (n, p) in enumerate(gl):
            X, Y = x + p.x_offset, p.y_offset; x += p.x_advance; k = sk(n)
            if n.startswith('cnct'):
                a, z = sorted(k.ends)[0], sorted(k.ends)[-1]
                if n.split('.')[1].split('_')[1] == 'e': a = max((e for e in k.ends if e[0] < 0), key=lambda e: e[1])
                line = move([k.walk(k.near(*a), k.near(*z))], X, Y)[0]
                t = min(range(prev, len(now)), key=lambda j: (np.hypot(now[j][-1][-1][0]-line[0][0], now[j][-1][-1][1]-line[0][1]) // 20, -j)); last = now[t][-1]  # w A łącznik wychodzi z nogi, nie z poprzeczki
                gap = np.hypot(last[-1][0]-line[0][0], last[-1][1]-line[0][1])
                if gap > 25: print('przerwa', w, n, round(gap), last[-1], line[0], file=sys.stderr)
                now[t][-1] = last + line; continue
            if n.startswith(LATE):
                e = sorted(k.ends); a, z = (e[0], e[-1])
                if n.startswith('acute'): a, z = max(e, key=lambda q: q[1]), min(e, key=lambda q: q[1])
                if n.startswith('ogonek'): a, z = max(e, key=lambda q: q[1]), min(e, key=lambda q: (q[1] > -60, -q[0]))
                line = [(a[0], a[1]+13), (a[0], a[1]-13)] if n.startswith('dotaccent') else k.walk(k.near(*a), k.near(*z))
                if n == 'slashshortcomb':  # małe ł: w szkole kreska (lekka fala) leży na czubku l i go dotyka, a nie przecina laski
                    c = (a[0] + z[0]) / 2 - 12; line = [(c - 140 + 280*i/40, 982 - Y + 20*np.sin(2*np.pi*i/40)) for i in range(41)]
                late.append(move([line], X, Y)); continue
            o_at = None
            nx = next((q for q in gl[i+1:] if not q[0].startswith(LATE)), None)  # łącznik może stać za kreską nad ó
            if split_name(n)[0] == 'o' and nx and nx[0].startswith('cnct'): c = sorted(sk(nx[0]).ends)[0]; o_at = (c[0] + p.x_advance + nx[1].x_offset, c[1])
            m, l = strokes(k, n, o_at); prev = len(now); now += [move(s, X, Y) for s in m]; late += [move(s, X, Y) for s in l]
        paths = []
        for s in now + late:
            d = ''
            for seg in s:
                c = fit(smooth(seg)); r = lambda q: '%d %d' % (round(q[0]), round(-q[1]))
                d += (('M' + r(c[0][0])) if not d else '') + ''.join(' C' + ' '.join(map(r, q[1:])) for q in c)
            paths.append(d)
        out[w] = paths; print(w, len(paths), sum(map(len, paths)), file=sys.stderr)
    print('/* Plik wygenerowany przez tools/pismo/pismo.py, nie poprawiaj ręcznie.\n   Polskie pismo szkolne: kreski liter i wyrazów według kroju Playwrite PL (TypeTogether, SIL OFL 1.1).\n   y = 0 to linia, -500 góra małych liter, -986 góra wielkich, 486 dół ogonków. */')
    print(('Object.assign(PISMO, {\n' if names else 'const PISMO = {\n') + ',\n'.join('  %s: %s' % (json.dumps(k, ensure_ascii=False), json.dumps(v)) for k, v in out.items()) + ('\n});' if names else '\n};'))
main(*sys.argv[1:])
