"""Draws every sprite and one ground image from scratch, per season.

Usage: uv run --no-project --with pillow python tools/art/generate.py MAP.json OUT_DIR [season ...]

Writes SEASON.png, SEASON_ground.png, atlas.json (frame: [x, y, width, height]) and
animations.json (name: frames in order, frames per second, whether it loops).

MAP.json is a Tiled map made of objects, as described in src/maps/index.ts. The ground image shows
its trails, creek, bridges, fields, clearings and the shadows of everything that never moves.
"""
import json, math, os, random, sys
from PIL import Image, ImageDraw

MAP = json.load(open(sys.argv[1]))
OUT = sys.argv[2]
PICK = sys.argv[3:]
os.makedirs(OUT, exist_ok=True)

def c(h): return tuple(int(h[i:i+2], 16) for i in (0, 2, 4)) + (255,)

INK = c('2b1d2a')
WOOD = [c(x) for x in ('3d2926', '5c3c2e', '80543a', 'a67649', 'c99c64')]
COPPER = [c(x) for x in ('5e2822', '94402a', 'c4652f', 'e79a4c', 'ffd694')]
STONE = [c(x) for x in ('3f3d48', '5f5e68', '85847f', 'ada999', 'd2cbb2')]
TIN = [c(x) for x in ('444a55', '66707a', '8b969a', 'b3bab3')]
RUST = [c(x) for x in ('6b3327', '93482c', 'b5653a')]
WATER = [c(x) for x in ('2b4456', '3c6474', '5b8b91', '9fc4b8')]
DIRT = [c(x) for x in ('6b4a37', '8a6344', 'a67e55', 'bd9868')]

SEASONS = {
 'spring': dict(grass=['4f6b3c','64824a','7d9a55','9cb368'], leaf=['2f4a35','456a3c','6b8f47','9db75a','c9d27c'], accent=['e9b7c0','f6e3c5','d98aa0']),
 'summer': dict(grass=['405a35','527041','68854a','839b57'], leaf=['263d30','355636','4d743d','749349','a3b25d'], accent=['e4c65a','d7d9b0','c9663f']),
 'autumn': dict(grass=['5f5a34','78703e','93874a','ae9d59'], leaf=['5a2a27','8c3f2a','bd6230','dc9240','f0c264'], accent=['b5502c','dc9240','8c3f2a']),
 'winter': dict(grass=['a9b7bd','c3ced0','d9e0dc','eceee6'], leaf=['2b3f3b','3b554a','53705c','c9d5d3','f1f3ec'], accent=['9c8f76','b7b09a','7f8f95']),
}
for s in SEASONS.values():
    for k in s: s[k] = [c(x) for x in s[k]]

class Cv:
    def __init__(s, w, h): s.w, s.h, s.im = w, h, Image.new('RGBA', (w, h)); s.p = s.im.load()
    def px(s, x, y, col):
        x, y = int(x), int(y)
        if col and 0 <= x < s.w and 0 <= y < s.h: s.p[x, y] = col
    def get(s, x, y): return s.p[x, y] if 0 <= x < s.w and 0 <= y < s.h else (0, 0, 0, 0)
    def rect(s, x, y, w, h, col):
        for j in range(y, y+h):
            for i in range(x, x+w): s.px(i, j, col)
    def outline(s, col=INK):
        add = [(x, y) for y in range(s.h) for x in range(s.w) if not s.p[x, y][3]
               and any(s.get(x+a, y+b)[3] for a, b in ((1,0),(-1,0),(0,1),(0,-1)))]
        for x, y in add: s.p[x, y] = col
    def line(s, x0, y0, x1, y1, cols):
        n = int(max(abs(x1-x0), abs(y1-y0), 1))
        for i in range(n+1):
            x, y = round(x0+(x1-x0)*i/n), round(y0+(y1-y0)*i/n)
            for k, col in enumerate(cols):
                if abs(x1-x0) >= abs(y1-y0): s.px(x, y+k, col)
                else: s.px(x+k, y, col)

def h2(x, y, s=0):
    n = (x*374761393 + y*668265263 + s*982451653) & 0xffffffff
    n = ((n ^ (n >> 13))*1274126177) & 0xffffffff
    return ((n ^ (n >> 16)) & 0xffff)/65535

def noise(x, y, s=0):
    xi, yi = math.floor(x), math.floor(y); fx, fy = x-xi, y-yi
    fx, fy = fx*fx*(3-2*fx), fy*fy*(3-2*fy)
    a = h2(xi, yi, s)*(1-fx)+h2(xi+1, yi, s)*fx
    b = h2(xi, yi+1, s)*(1-fx)+h2(xi+1, yi+1, s)*fx
    return a*(1-fy)+b*fy

# ---------------------------------------------------------------- characters (16 x 28, lanky)
BODY_F = """
..ORRONNNNORRO..
.ORRRDONNODRRRO.
.ORrRDDOODDRrRO.
.ORrODWDDWDOrRO.
.ORrODDDDDDOrRO.
.ORrODDddDDOrRO.
.OSSODDDDDdOSSO.
..OOODDDDDdOOO.."""
BODY_B = """
..ORRONNNNORRO..
.ORRRDRRRRDRRRO.
.ORrRRDRRDRRrRO.
.ORrORRDDRROrRO.
.ORrODDDDDDOrRO.
.ORrODDDDDDOrRO.
.OSSODdDDdDOSSO.
..OOODDDDDdOOO.."""
BODY_S = """
....ORRRONNO....
....ORRRRDOO....
....ORRRRDDO....
....ODRRrDDO....
....ODRRrDDO....
....ODRRrDDO....
....ODOSSODO....
....ODDOODDO...."""
LEGS_F = ["""
....ODDOODdO....
....ODDOODdO....
....ODDOODdO....
....ODdOODdO....
....OKKOOKKO....
....OKkOOKkO....""", """
....ODDOODdO....
....ODDOODdO....
....ODDOODdO....
....OKKOODdO....
....OKkOOKKO....
.....OO.OKkO....""", """
....ODDOODdO....
....ODDOODdO....
....ODDOODdO....
....ODdOOKKO....
....OKKOOKkO....
....OKkO.OO....."""]
LEGS_S = ["""
.....ODDDDO.....
.....ODDdDO.....
.....ODDdDO.....
.....ODDdDO.....
.....OKKKKO.....
.....OKKkKKO....""", """
....ODDDDDO.....
....ODDOdDDO....
...ODDO.OdDDO...
..OKDO...OdDO...
..OKKO...OKKKO..
...OO....OKkKO..""", """
....ODDDDDO.....
....OddODDDO....
...OddO.ODDDO...
..OKdO...ODDO...
..OKKO...OKKKO..
...OO....OKkKO.."""]
HEADS = {
 'felt': ("""
.....OOOOOO.....
....OHHLLHHO....
....OHHHHHhO....
....OhhhhhhO....
.OOOHHHHHHHHOOO.
.OHHLLHHHHHhhhO.
..OOOssssssOOO..
...OsSSSSSSsO...
...OSeSSSSeSO...
...OSSSTTSSSO...
...OBBBssBBBO...
...OBBBBBBBBO...
...OCBBBBBBCO...
...OOCBBBBCOO...""", """
.....OOOOOO.....
....OHHLLHHO....
....OHHHHHhO....
....OhhhhhhO....
.OOOHHHHHHHHOOO.
.OHHLLHHHHHhhhO.
..OOOhhhhhhOOO..
...OCBBBBBBCO...
...OBBBBBBBBO...
...OCBBBBBBCO...
...OsCBBBBCsO...
....OsCCCCsO....
.....OssssO.....
.....OOOOOO.....""", """
.....OOOOO......
....OHLLHHO.....
....OHHHHhO.....
....OhhhhhO.....
...OHHHHHHHOOO..
..OHLLHHHHHhhhO.
...OOCssssOOOO..
....OCBSSSSO....
....OBBSSeSO....
....OBsSSSTTO...
....OCBBSSSO....
....OCBBBBBBO...
.....OCBBBBBO...
.....OOCBBBBO..."""),
 'oldtimer': ("""
................
.....OOOOOO.....
....OHLHHHHO....
...OHHLHHLHHO...
OOOhhhhhhhhhhOOO
OHHLHHHHLHHHHhhO
.OOOOssssssOOOO.
...OSSSSSSSSO...
...OBeSSSSeBO...
...OBSSTTSSBO...
...OBBBssBBBO...
...OBBBBBBBBO...
...OBBBBBBBBO...
...OCBBBBBBCO...""",)*1,
 'bandana': ("""
................
.....OOOOOO.....
....OHHLHHHO....
...OHLHHHLHhO...
...OHHHLHHHhO...
...OhHHHHHhhO...
...OBBBssBBBO...
...OBSSSSSSBO...
...OBeSSSSeBO...
..OBOSSTTSSOBO..
..OBOSSSSSSOBO..
..OCOsSuuSsOCO..
..OBOOssssOOBO..
..OCO.OssO.OCO..""",),
 'deputy': ("""
.....OOOOOO.....
....OHLOOHhO....
....OHLHHHhO....
....OhhYYhhO....
OOOOHHHHHHHHOOOO
OHLLHHHHHHHHhhhO
.OOOOssssssOOOO.
...OSSSSSSSSO...
...OeLeSSeLeO...
...OSeSTTSeSO...
...OSBBBBBBSO...
...OSBSuuSBSO...
...OsSSSSSSsO...
....OOssssOO....""",),
}
CH = {
 'player':   dict(head='felt', H='6e5a3c', h='4b3a2d', L='94794d', B='a3512b', C='7a3826', R='b0453a', r='7d2c32', D='4a6588', d='324763', N='a3512b'),
 'oldtimer': dict(head='oldtimer', H='d0ab5c', h='9c7740', L='ecd085', B='ddd6c4', C='b3a997', R='8c8a6a', r='66654f', D='5f5a52', d='45413e', N='ddd6c4'),
 'smith':    dict(head='bandana', H='b0453a', h='7d2c32', L='e7a08a', B='5a3527', C='3f2522', R='d7c7a0', r='ab9870', D='56704f', d='3c5140', N='d29a70'),
 'hiker':    dict(head='felt', H='4f7a78', h='33555a', L='7fa3a0', B='e3ab7e', C='bd7c5a', R='3f8a86', r='2c6468', D='8a7a58', d='655840', N='e3ab7e', back='5a3527'),
 'hunter':   dict(head='felt', H='e07a2c', h='a84e22', L='f4a85a', B='5a3527', C='3f2522', R='e07a2c', r='a84e22', D='5c6142', d='434830', N='5a3527'),
 'patrol':   dict(head='felt', H='a88c5c', h='7b6343', L='cbb27c', B='e3ab7e', C='bd7c5a', R='c4ad7c', r='94805a', D='5b4d40', d='41362f', N='3a2522', back='4b3026'),
 'deputy':   dict(head='deputy', H='a88c5c', h='7b6343', L='cbb27c', B='4b3026', C='3a2522', R='b8a272', r='8d7850', D='6a5b48', d='4b4037', N='6a5b48'),
}
BASE = dict(O='2b1d2a', S='e3ab7e', s='bd7c5a', T='cf8a66', e='2b1d2a', W='f0c264', K='4b3128', k='6d4a38', u='a5524a', Y='f0c264')

def grid(t): return [r for r in t.strip('\n').split('\n')]
def stamp(cv, rows, pal, ox=0, oy=0):
    for j, r in enumerate(rows):
        assert len(r) == 16, (len(r), r)
        for i, ch in enumerate(r):
            if ch != '.': cv.px(ox+i, oy+j, pal[ch])

def palette(name, view):
    spec = CH[name]; pal = {k: c(v) for k, v in {**BASE, **{k: v for k, v in spec.items() if k not in ('head', 'back')}}.items()}
    if view == 'b' and 'back' in spec: pal['B'] = pal['C'] = c(spec['back'])
    return pal

def char(name, view, frame):
    spec = CH[name]; pal = palette(name, view)
    heads = HEADS[spec['head']]; i = dict(f=0, b=1, s=2)[view]
    head = grid(heads[i] if i < len(heads) else heads[0])
    body = grid([BODY_F, BODY_B, BODY_S][i]); legs = grid((LEGS_S if view == 's' else LEGS_F)[frame])
    if name == 'deputy': body = [r.replace('W', 'Y') if j == 3 else r for j, r in enumerate(body)]
    cv = Cv(16, 28); bob = 1 if frame else 0
    stamp(cv, legs, pal, 0, 22)
    stamp(cv, body, pal, 0, 14+bob)
    stamp(cv, head, pal, 0, bob)
    return cv

# ---------------------------------------------------------------- poses
# A pose is the same 16 x 28 figure, jointed: torso and head keep their approved drawings, arms and
# legs are drawn per frame. Coordinates are those of the 16 x 28 figure; the canvas adds PAD_TOP rows
# above and equal room on both sides, so every frame still stands on the middle of its bottom edge.
PAD_TOP = 2
TORSO_F = """
....RONNNNOR....
....RDONNODR....
....RDDOODDR....
.....DWDDWD.....
.....DDDDDD.....
.....DDddDD.....
.....DDDDDd.....
.....DDDDDd....."""
TORSO_B = """
....RONNNNOR....
....RDRRRRDR....
....RRDRRDRR....
.....RRDDRR.....
.....DDDDDD.....
.....DDDDDD.....
.....DdDDdD.....
.....DDDDDd....."""
TORSO_S = """
.....RRRONN.....
.....RRRRDO.....
.....RRRRDD.....
.....DRRDDD.....
.....DDDDDD.....
.....DDDDDD.....
.....DDDDDD.....
.....DDDDDD....."""
HAT_ROWS = 7
SHOULDERS, HIPS, ALL = range(0, 17), range(21, 28), range(-PAD_TOP, 28)   # rows where parts merge

class Figure:
    """One frame, built from back to front. Every part gets its own dark outline."""
    def __init__(s, name, view, w=24):
        s.name, s.view, s.pal = name, view, palette(name, view)
        s.ox, s.cv = (w-16)//2, Cv(w, 28+PAD_TOP)
    def part(s, pixels, join=()):
        """pixels: {(x, y): colour key or colour}. In the rows of `join` the part merges into what is already there."""
        cv = Cv(s.cv.w, s.cv.h)
        for (x, y), col in pixels.items(): cv.px(x+s.ox, y+PAD_TOP, s.pal[col] if isinstance(col, str) else col)
        solid = cv.im.getchannel('A').load(); solid = {(x, y) for y in range(cv.h) for x in range(cv.w) if solid[x, y]}
        cv.outline()
        for y in range(cv.h):
            for x in range(cv.w):
                q = cv.get(x, y)
                if not q[3] or ((x, y) not in solid and y-PAD_TOP in join and s.cv.get(x, y)[3]): continue
                s.cv.px(x, y, q)
    def rows(s, rows, y, lean=0, join=()):
        """Stamp a drawing; `lean` shifts its top row sideways, fading to nothing at the bottom row."""
        n = len(rows)-1
        s.part({(i+round(lean*(n-j)/n), y+j): ch for j, r in enumerate(rows) for i, ch in enumerate(r) if ch != '.'}, join)
    def torso(s, drop=0, lean=0): s.rows(grid(dict(f=TORSO_F, b=TORSO_B, s=TORSO_S)[s.view]), 14+drop, lean, join=HIPS)
    def head(s, drop=0, dx=0, hat=0, look=0, blink=False):
        heads = HEADS[CH[s.name]['head']]; i = dict(f=0, b=1, s=2)[s.view]; rows = grid(heads[i])
        for j, r in enumerate(rows):                         # turning: nose and near eye move, the far eye stays
            eyes = [k for k, q in enumerate(r) if q == 'e']; nose = [k for k, q in enumerate(r) if q == 'T']
            near = eyes[0 if look > 0 else -1] if eyes else None
            to = {k+(look if k == near else 0): 's' if blink else 'e' for k in eyes} | {k+look: 'T' for k in nose}
            rows[j] = ''.join(to.get(k, 'S' if q in 'eT' else q) for k, q in enumerate(r))
        for part, dy in ((rows, 0), (rows[:HAT_ROWS], -hat)) if hat else ((rows, 0),):
            for j, r in enumerate(part):
                for k, ch in enumerate(r):
                    if ch != '.': s.cv.px(k+dx+s.ox, j+drop+dy+PAD_TOP, s.pal[ch])
    def arm(s, pts, w=2, far=False, join=SHOULDERS, hand=True, flat=False):
        """Sleeve along the joints `pts` (top left of the sleeve), ending in a hand."""
        path = trace(pts); out = {}; lit, dark, skin = ('r', 'r', 's') if far else ('R', 'r', 'S')
        for k, (x, y) in enumerate(path):
            x1, y1 = path[min(k+1, len(path)-1)]; steep = k+1 < len(path) and y1 != y
            for i in range(w if steep or w == 2 else 2):
                for j in range(1 if steep else 2): out.setdefault((x+i, y+j), dark)
        for x, y in path: out[x, y] = lit
        if w == 3:
            for x, y in path:
                if (x+1, y) in out: out[x+1, y] = lit
        if hand:
            x, y = path[-1]
            for i in range(5 if flat else 2):
                for j in range(1 if flat else 2): out[x+i, y+j] = skin if j == 0 or far else 's'
        s.part(out, join)
    def side_leg(s, hip, foot, lift=0, tilt=0, far=False, knee=0):
        """Leg in side view from hip (x, y) to a foot `foot` columns ahead of the hip, `lift` rows off the ground."""
        (hx, hy), fx, ankle = hip, 8+foot, 25-lift; out = {}; n = max(1, ankle-hy)
        for y in range(hy, ankle+1):
            t = (y-hy)/n; x = round(hx+(fx-hx)*t+knee*math.sin(t*math.pi))
            for i in (-1, 0, 1): out[x+i, y] = 'd' if far or i == -1 else 'D'
        shape = {0: ((-1, 0, 1), (-1, 0, 1, 2)), 1: ((-1, 0, 1, 2), (-1, 0)), -1: ((-1, 0, 1), (0, 1, 2))}[tilt]   # flat, toe up, heel up
        for j, xs in enumerate(shape):
            for i in xs: out[fx+i, ankle+1+j] = 'k' if not far and i == 0 and j == 1 else 'K'
        s.part(out, range(0, 23))
    def front_leg(s, side, lift=0, drop=0):
        """Leg in front or back view; a raised foot is foreshortened. side: 0 left, 1 right on screen."""
        x = 9 if side else 5; ankle = 25-lift; out = {}
        for y in range(21+drop, ankle+1): out[x, y] = 'D'; out[x+1, y] = 'd' if side else 'D'
        if lift > 1: out[x, ankle] = out[x+1, ankle] = 'd'
        sole = s.view == 'b' and lift > 1
        for j in (1, 2): out[x, ankle+j] = 'k' if sole and j == 2 else 'K'; out[x+1, ankle+j] = 'k' if j == 2 else 'K'
        s.part(out, range(0, 22+drop))

def trace(pts):
    """Every pixel from joint to joint, without repeats."""
    out = [pts[0]]
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        n = max(abs(x1-x0), abs(y1-y0))
        for i in range(1, n+1):
            q = (round(x0+(x1-x0)*i/n), round(y0+(y1-y0)*i/n))
            if q != out[-1]: out.append(q)
    return out

# A gait is one leg's way through eight frames; the other leg runs four frames behind. Side view uses foot
# (columns ahead of the hip), lift and tilt; front and back view use step, the rows the foot is raised.
WALK = dict(foot=[5, 3, 0, -2, -5, -3, 1, 4], lift=[0, 0, 0, 0, 0, 2, 2, 1], tilt=[1, 0, 0, 0, -1, -1, 0, 1],
            step=[0, 0, 0, 0, 1, 2, 2, 1], bob=[1, 1, 0, 0])
# both feet are off the ground in frames 3 and 7
RUN = dict(foot=[5, 1, -3, -6, -6, -3, 2, 5], lift=[0, 0, 0, 2, 3, 4, 3, 3], tilt=[0, 0, 0, -1, -1, -1, 0, 1],
           step=[0, 0, 1, 2, 3, 3, 2, 2], bob=[0, 1, 0, -1])
WALK_ARM = [-1, -1, 0, 1, 1, 1, 0, -1]                        # swings against the leg of the same side

def stride(f, gait, frame):
    """Draws both legs."""
    bob = gait['bob'][frame % 4]; near, far = frame, (frame+4) % 8
    if f.view == 's':
        for k, dark in ((far, True), (near, False)):
            lift = gait['lift'][k]; f.side_leg((8, 21+bob), gait['foot'][k], lift, gait['tilt'][k], dark, knee=2 if lift > 1 else 0)
    else:
        for side, k in enumerate((near, far)): f.front_leg(side, gait['step'][k], bob)

def swing_arm(f, side, swing, bob):
    """Hanging arm in front or back view. swing: 1 forward, -1 back."""
    toward = swing if f.view == 'f' else -swing               # towards the viewer the hand hangs lower and further in
    n = 19+bob+(toward > 0)-(toward < 0); bend = 1 if toward > 0 else 0
    x = 2 if side == 0 else 12; inner = x+(bend if side == 0 else -bend)
    out = {(3 if side == 0 else 12, 14+bob): 'R'}
    for y in range(15+bob, n+1):
        q = inner if y > 17+bob else x
        out[q, y], out[q+1, y] = ('R', 'r') if side == 0 else ('r', 'R')
    for i in (0, 1):
        out[inner+i, n+1] = 'S'
        if toward > 0: out[inner+i, n+2] = 's'
    f.part(out, SHOULDERS)

def walk(name, view, frame):
    f = Figure(name, view); bob = WALK['bob'][frame % 4]
    if view == 's':
        reach = [-4, -3, 0, 3, 4, 3, 0, -3][frame]           # near arm, against the near leg
        f.arm([(8, 15+bob), (8-reach//2+(reach < 0), 17+bob), (8-reach+(reach < 0), 20+bob-(abs(reach) > 2))], far=True)
        stride(f, WALK, frame); f.torso(bob); f.head(bob)
        f.arm([(6, 15+bob), (6+reach//3, 18+bob), (7+reach, 20+bob-(abs(reach) > 2))], w=3, join=ALL)
        return f.cv
    stride(f, WALK, frame); f.torso(bob)
    for side in (0, 1): swing_arm(f, side, WALK_ARM[(frame+4*side) % 8], bob)
    f.head(bob); return f.cv

def log_end(x, y):
    """The sawn end of a log, 4 x 4."""
    return {(x+i, y+j): WOOD[1] if (i in (0, 3)) != (j in (0, 3)) else WOOD[4] if (i, j) == (1, 1) else WOOD[3]
            for i in range(4) for j in range(4) if not (i in (0, 3) and j in (0, 3))}
def log_side(x, y, n):
    """A log seen from the side, n long, 3 thick, with the sawn end on the left."""
    out = {(x+i, y+j): WOOD[(2, 1, 0)[j]] for i in range(n) for j in range(3)}
    for j in range(3): out[x, y+j] = WOOD[4]
    for i in range(3, n-1): out[x+i, y] = WOOD[3 if i % 5 < 3 else 2]
    return out

def carry(name, view, frame):
    """Walking with an armful of firewood. The load lands one frame after the body."""
    f = Figure(name, view); bob = WALK['bob'][frame % 4]; load = WALK['bob'][(frame-1) % 4]
    if view == 's':
        stride(f, WALK, frame); f.torso(bob); f.head(bob, dx=-1)
        for x, y in ((10, 18), (14, 18), (12, 15)): f.part(log_end(x, y+load))
        f.arm([(6, 15+bob), (6, 19+bob), (8, 21+load), (12, 21+load)], join=ALL)
    elif view == 'f':
        stride(f, WALK, frame); f.torso(bob)
        for pts in ([(2, 15+bob), (1, 18+bob), (2, 21+load)], [(12, 15+bob), (13, 18+bob), (12, 21+load)]): f.arm(pts, hand=False)
        f.head(bob)
        for x, y, n in ((2, 16, 11), (-1, 19, 17)): f.part(log_side(x, y+load, n))
        for x in (2, 12): f.part({(x+i, 21+load+j): 'S' if j == 0 else 's' for i in (0, 1) for j in (0, 1)})
    else:
        for x, y, n in ((1, 16, 14), (-1, 19, 18)): f.part(log_side(x, y+load, n))
        stride(f, WALK, frame); f.torso(bob)
        for pts in ([(2, 15+bob), (2, 19+bob)], [(12, 15+bob), (12, 19+bob)]): f.arm(pts, hand=False)
        f.head(bob)
    return f.cv

# feeding the fire: drop of the hips, lean, hand (x, y), log (x, y) or None
FEED = [(0, 0, (11, 19), (8, 18)), (1, -1, (8, 19), (4, 18)), (2, 1, (12, 20), (10, 19)), (3, 4, (16, 22), (15, 21)),
        (3, 4, (18, 22), None), (2, 2, (14, 19), None), (1, 0, (11, 17), None), (0, 0, (8, 20), None)]
def feed(name, frame):
    """Pushing a log into a firebox on the right, played once."""
    drop, lean, (x, y), log = FEED[frame]; f = Figure(name, 's', 36)
    f.side_leg((8, 21+drop), -2 if drop else 0, 0, -1 if drop > 2 else 0, True, knee=drop)
    f.side_leg((8, 21+drop), 3 if drop else 0, knee=drop/2)
    f.torso(drop, lean); f.head(drop, dx=lean)
    if log: f.part(log_side(*log, 10))
    f.arm([(6+lean, 15+drop), ((6+lean+x)//2-1, max(18+drop, y-1)), (x, y)], join=ALL)
    return f.cv

def flee(name, view, frame):
    """Running flat out, one hand on the hat, which hops whenever both feet leave the ground."""
    f = Figure(name, view); bob = RUN['bob'][frame % 4]; hat = 1 if bob < 0 else 0
    if view == 's':
        lean = 2; reach = [-5, -3, 0, 4, 5, 3, 0, -4][frame]
        f.arm([(10, 15+bob), (10-reach//2, 18+bob), (10-reach+(reach < -3), 17+bob if reach < 0 else 19+bob)], far=True)
        stride(f, RUN, frame); f.torso(bob, lean); f.head(bob, dx=lean, hat=hat)
        f.arm([(7, 16+bob), (2, 12+bob), (4, 4+bob-hat)])
        return f.cv
    stride(f, RUN, frame); f.torso(bob)
    swing_arm(f, 0, 1 if frame in (2, 3, 4, 5) else -1, bob)
    f.head(bob, hat=hat)
    f.arm([(12, 15+bob), (15, 11+bob), (13, 5+bob-hat)])
    return f.cv

# lookout: direction of the gaze, rise onto the toes, blink
LOOKOUT = [(-1, 0, False), (-1, 1, False), (0, 0, True), (1, 0, False), (1, 1, False), (0, 0, False)]
def lookout(name, frame):
    """Keeping watch: one hand shades the eyes, the other rests on the hip."""
    look, up, blink = LOOKOUT[frame]; f = Figure(name, 'f')
    for side in (0, 1): f.front_leg(side, 0, -up)
    f.torso(-up)
    f.arm([(12, 15-up), (14, 17-up), (11, 20-up)])
    f.head(-up, dx=look, look=look, blink=blink)
    f.arm([(2, 15-up), (0, 12-up), (2+look, 6-up)], flat=True, join=range(9, 17))
    return f.cv

# motion: (who, views, frames, frames per second, loops, drawing)
MOTIONS = {
 'walk':    ('player', 'fbs', 8, 16, True, walk),
 'carry':   ('player', 'fbs', 8, 14, True, carry),
 'flee':    ('player', 'fbs', 8, 16, True, flee),
 'feed':    ('player', 's', len(FEED), 9, False, lambda name, view, i: feed(name, i)),
 'lookout': ('oldtimer', 'f', len(LOOKOUT), 2, True, lambda name, view, i: lookout(name, i)),
}
def motions():
    """Every frame by name, and which frames make up which animation."""
    frames, animations = {}, {}
    for motion, (who, views, n, fps, loop, draw) in MOTIONS.items():
        for v in views:
            names = [f'{who}_{motion}_{v}{i}' for i in range(n)]
            frames |= {k: draw(who, v, i) for i, k in enumerate(names)}
            animations[f'{who}_{motion}_{v}'] = dict(frames=names, fps=fps, loop=loop)
    return frames, animations

# ---------------------------------------------------------------- props
def foliage(cv, blobs, pal, seed, bias=0.0):
    own = {}
    for k, (cx, cy, r) in enumerate(blobs):
        for y in range(int(cy-r)-1, int(cy+r)+2):
            for x in range(int(cx-r)-1, int(cx+r)+2):
                a = math.atan2(y-cy, x-cx)
                rr = r + (noise(a*3+10, k*5, seed)-.5)*2.6
                d = math.hypot(x-cx, (y-cy)*1.08)
                if d <= rr: own[x, y] = (k, (x-cx)/r, (y-cy)/r, d/rr)
    for (x, y), (k, nx, ny, d) in own.items():
        v = .50 - nx*.22 - ny*.40 + bias + (h2(x//2, (y+x//3)//2, seed)-.5)*.42
        below = own.get((x, y+1))
        if below is None or (below[0] > k): v -= .28
        if own.get((x+1, y)) is None: v -= .15
        cv.px(x, y, pal[max(0, min(4, int(v*5)))])

def oak(season, seed, w=46, h=56):
    P = SEASONS[season]['leaf']; cv = Cv(w, h); R = random.Random(seed); m = w//2
    for y in range(h-22, h-1):
        flare = max(0, y-(h-6))
        for x in range(m-3-flare, m+4+flare):
            t = (x-(m-3-flare))/(7+2*flare)
            cv.px(x, y, WOOD[3] if t < .25 else WOOD[2] if t < .5 else WOOD[1] if t < .8 else WOOD[0])
            if h2(x, y//3, seed) > .8: cv.px(x, y, WOOD[0])
    if season == 'winter':
        def branch(x, y, a, l, t):
            x2, y2 = x+math.cos(a)*l, y+math.sin(a)*l
            cv.line(x, y, x2, y2, [WOOD[2], WOOD[1], WOOD[0]][:t])
            if abs(math.cos(a)) > .35: cv.line(x, y-1, x2, y2-1, [P[4]])
            if l > 4:
                for da in (-.55, .5): branch(x2, y2, a+da+R.uniform(-.2, .2), l*R.uniform(.62, .8), max(1, t-1))
        for a in (-2.35, -1.6, -.85): branch(m, h-21, a, 13, 3)
        cv.outline(); return cv
    blobs = [(m-11, 25, 10), (m+11, 24, 10), (m, 30, 10), (m-7, 15, 10), (m+8, 14, 9), (m, 21, 11)]
    foliage(cv, [(x+R.uniform(-1.5, 1.5), y+R.uniform(-1.5, 1.5), r) for x, y, r in blobs], P, seed)
    cv.outline(); return cv

def spruce(season, seed, w=32, h=58):
    P = SEASONS['summer']['leaf'][:4] if season != 'winter' else SEASONS['winter']['leaf']
    P = [c('1f3433'), c('2c4a41'), c('3f6650'), c('5f8560')] + ([c('e8eeea')] if season == 'winter' else [c('7f9d69')])
    cv = Cv(w, h); m = w//2
    cv.rect(m-2, h-9, 2, 8, WOOD[2]); cv.rect(m, h-9, 2, 8, WOOD[0])
    for t in range(5, -1, -1):
        top, hh, half = 2+t*8, 14, 4+t*2
        for j in range(hh):
            ww = half*(j+1)/hh+1
            for x in range(math.floor(m-ww), math.ceil(m+ww)):
                edge = abs(x+.5-m)/ww
                if j == hh-1 and (x+t) % 3 == 0: continue
                if j >= hh-2 and (x+t) % 3 == 1 and edge > .3: continue
                v = 2.3-(x-m)/ww*1.1-j/hh*1.5+(h2(x, (top+j)//2, seed)-.5)*1.2
                col = P[max(0, min(3, int(v)))]
                if season == 'winter' and j < hh*.55 and v > 1.2: col = P[4] if v > 1.7 else c('b6c8cc')
                cv.px(x, top+j, col)
    cv.outline(); return cv

def hut(season):
    cv = Cv(104, 92); ox = 4
    for y in range(2, 34):                                    # chimney
        for x in range(72, 85):
            row = y//4; b = (x+(row % 2)*3)//6
            v = STONE[1+int(h2(b, row, 3)*2.9)]
            if y % 4 == 3 or (x+(row % 2)*3) % 6 == 5: v = STONE[0]
            cv.px(x, y, v)
    cv.rect(70, 1, 17, 3, STONE[3]); cv.rect(70, 3, 17, 1, STONE[1])
    for y in range(48, 82):                                   # log wall
        for x in range(10, 94):
            r = (y-48) % 6
            col = WOOD[[3, 2, 2, 2, 1, 0][r]]
            if r in (1, 2, 3) and h2(x//5, y, 7) > .80: col = WOOD[1]
            if y < 52: col = WOOD[0] if r > 2 or y < 50 else WOOD[1]   # eave shadow
            cv.px(x, y, col)
    for y0 in range(48, 82, 6):                               # log ends
        for x0 in (7, 92):
            cv.rect(x0, y0, 5, 5, WOOD[3]); cv.rect(x0+1, y0+1, 3, 3, WOOD[4]); cv.px(x0+2, y0+2, WOOD[2]); cv.rect(x0, y0+5, 5, 1, INK)
    def window(x, y):
        cv.rect(x-1, y-1, 17, 14, INK); cv.rect(x, y, 15, 12, WOOD[4]); cv.rect(x+1, y+1, 13, 10, c('e9a94a'))
        cv.rect(x+2, y+2, 11, 5, c('ffd978')); cv.rect(x+7, y+1, 1, 10, WOOD[2]); cv.rect(x+1, y+6, 13, 1, WOOD[2])
        for i in range(4): cv.px(x+1+i, y+1, RUST[2]); cv.px(x+13-i, y+1, RUST[2]); cv.px(x+1, y+1+i, RUST[2]); cv.px(x+13, y+1+i, RUST[2])
        cv.rect(x-2, y+12, 19, 2, WOOD[3]); cv.rect(x-2, y+14, 19, 1, INK)
    window(19, 57); window(70, 57)
    cv.rect(43, 53, 18, 29, INK); cv.rect(44, 54, 16, 28, WOOD[4])
    for x in range(46, 58):
        for y in range(56, 82): cv.px(x, y, RUST[0] if (x-46) % 4 == 3 else RUST[1] if h2(x, y//4, 5) > .25 else RUST[2])
    cv.rect(46, 60, 12, 1, RUST[0]); cv.rect(46, 74, 12, 1, RUST[0]); cv.rect(55, 68, 2, 2, c('f0c264'))
    for y in range(12, 50):                                   # tin roof
        t = (y-12)/38; x0, x1 = round(14-12*t), round(90+12*t)
        for x in range(x0, x1):
            u = (x-52)/(38+12*t)*38
            k = math.floor(u) % 5
            col = TIN[[3, 2, 2, 1, 0][k]]
            n = noise(x/9, y/7, 21)+(h2(x, y, 8)-.5)*.14
            if n > .60: col = RUST[[2, 1, 1, 1, 0][k]]
            if y in (24, 37): col = TIN[0] if n <= .60 else RUST[0]
            if y == 12 or y == 13: col = TIN[3]
            if y >= 48: col = TIN[0]
            if season == 'winter' and (y < 40+6*noise(x/6, 3, 4)) and n < .72: col = c('eef1ea') if k < 3 else c('c9d5d8')
            cv.px(x, y, col)
    cv.rect(60, 27, 12, 8, WOOD[2]); cv.rect(60, 27, 12, 1, WOOD[4]); cv.rect(61, 30, 10, 1, WOOD[1]); cv.rect(60, 34, 12, 1, WOOD[0])   # patched board
    cv.px(61, 28, INK); cv.px(70, 28, INK)
    for y in range(82, 90):                                   # porch
        for x in range(5, 99):
            col = WOOD[4] if y == 82 else WOOD[3] if y < 86 else WOOD[1] if y == 86 else WOOD[0]
            if x % 8 == 0 and y < 86: col = WOOD[1]
            cv.px(x, y, col)
    cv.rect(42, 86, 20, 2, WOOD[4]); cv.rect(42, 88, 20, 3, WOOD[2])
    for x in (8, 93):
        cv.rect(x, 50, 3, 33, WOOD[3]); cv.rect(x+2, 50, 1, 33, WOOD[1]); cv.rect(x-1, 50, 1, 33, INK); cv.rect(x+3, 50, 1, 33, INK)
    cv.outline(); return cv

def roof(cv, x0, x1, top, bottom, slope, pal, season):
    """A roof seen from the front, wider at the eaves by `slope` on each side."""
    for y in range(top, bottom):
        t = (y-top)/(bottom-top-1)
        for x in range(round(x0+slope*(1-t)), round(x1-slope*(1-t))):
            k = (2, 2, 1, 0)[x % 4] + (1 if y < top+2 else 0)
            col = pal[min(len(pal)-1, k)]
            if y % 7 == 6: col = pal[0]
            if y >= bottom-2: col = WOOD[0]
            if season == 'winter' and y < top+9+4*noise(x/6, 3, 4): col = c('eef1ea') if k else c('c9d5d8')
            cv.px(x, y, col)

def pane(cv, x, y, w, h):
    cv.rect(x-1, y-1, w+2, h+2, INK); cv.rect(x, y, w, h, c('e9a94a')); cv.rect(x+1, y+1, w-2, h//2-1, c('ffd978'))
    cv.rect(x+w//2, y, 1, h, WOOD[2]); cv.rect(x, y+h//2, w, 1, WOOD[2]); cv.rect(x-1, y+h+1, w+2, 2, WOOD[3])

def door(cv, x, y, w, h):
    cv.rect(x-1, y-1, w+2, h+1, INK); cv.rect(x, y, w, h, RUST[1])
    for i in range(3, w, 4): cv.rect(x+i, y, 1, h, RUST[0])
    cv.rect(x+w-3, y+h//2, 2, 2, c('f0c264'))

def planks(cv, x, y, w, h, pal, step):
    for j in range(h):
        for i in range(w):
            col = pal[2] if j % step else pal[0]
            if j % step == 1: col = pal[3]
            if h2((i+(j//step)*7)//9, j//step, 31) > .8 and j % step: col = pal[1]
            cv.px(x+i, y+j, col)

def house(season, kind):
    cv = Cv(58, 54); painted = kind == 'painted'
    wall = [c(x) for x in (('6d6655', '8f8770', 'b7ad8f', 'd3c9a8') if painted else ('3d2926', '5c3c2e', '80543a', 'a67649'))]
    cv.rect(41, 4, 7, 12, STONE[2]); cv.rect(40, 3, 9, 2, STONE[3])
    planks(cv, 4, 27, 50, 25, wall, 4 if painted else 5)
    roof(cv, 1, 57, 9, 29, 11, TIN if painted else RUST+[COPPER[3]], season)
    door(cv, 24 if painted else 10, 36, 11, 16)
    for x in ((9, 40) if painted else (28, 42)): pane(cv, x, 34, 9, 9)
    cv.rect(3, 52, 52, 1, STONE[1]); cv.outline(); return cv

def pictogram(cv, kind, x, y):
    """What a shop sells, without words."""
    cv.rect(x-1, y-1, 20, 15, INK); cv.rect(x, y, 18, 13, WOOD[4])
    if kind == 'general':                                      # a sack
        cloth = c('efe2bd'); cv.rect(x+5, y+4, 8, 8, cloth); cv.rect(x+4, y+6, 10, 5, cloth)
        cv.rect(x+7, y+2, 4, 2, cloth); cv.rect(x+6, y+4, 6, 1, RUST[0]); cv.rect(x+6, y+8, 6, 1, RUST[1])
    else:                                                      # a hammer
        cv.rect(x+4, y+2, 10, 4, TIN[1]); cv.rect(x+4, y+2, 10, 1, TIN[3]); cv.rect(x+8, y+6, 3, 6, WOOD[1])

def store(season, kind):
    cv = Cv(74, 66)
    wall = [c(x) for x in (('4d2b25', '7a3b2b', '9c4f36', 'bb6a45') if kind == 'general' else ('2b3f45', '3c5860', '52727a', '6f9096'))]
    planks(cv, 4, 6, 66, 58, wall, 5)                          # the false front
    cv.rect(2, 4, 70, 3, WOOD[4]); cv.rect(2, 7, 70, 1, WOOD[1]); cv.rect(22, 1, 30, 4, wall[2]); cv.rect(20, 0, 34, 2, WOOD[4])
    pictogram(cv, kind, 28, 11)
    for x in range(2, 72):                                     # striped awning
        col = c('eee3c4') if (x//6) % 2 else wall[1]
        if season == 'winter': cv.rect(x, 28, 1, 2, c('eef1ea'))
        cv.rect(x, 29 if season != 'winter' else 30, 1, 6, col); cv.px(x, 35, col if x % 6 in (1, 2, 3, 4) else None)
    cv.rect(4, 36, 66, 3, wall[0])
    pane(cv, 9, 43, 20, 13); pane(cv, 45, 43, 20, 13)
    door(cv, 31, 41, 12, 23)
    cv.rect(3, 63, 68, 2, WOOD[3]); cv.rect(3, 65, 68, 1, WOOD[0])
    cv.outline(); return cv

def signpost():
    cv = Cv(18, 24)
    cv.rect(8, 3, 3, 20, WOOD[2]); cv.rect(10, 3, 1, 20, WOOD[0])
    for y, left in ((3, True), (10, False)):
        for j in range(5):
            tip = 2-abs(2-j); x0, x1 = (3-tip, 15) if left else (3, 15+tip)
            cv.rect(x0, y+j, x1-x0, 1, WOOD[4] if j < 4 else WOOD[3])
        cv.rect(5, y+2, 8, 1, WOOD[1])
    cv.outline(); return cv

def barrel(cv, x, y, w, h, open_=False, pal=WOOD):
    for j in range(h):
        bul = 1 if 3 < j < h-4 else 0
        for i in range(-bul, w+bul):
            t = (i+bul)/(w+2*bul-1)
            k = 2 if t < .12 else 3 if t < .3 else 4 if t < .42 else 3 if t < .6 else 2 if t < .82 else 1
            if i % 4 == 3: k = max(0, k-1)
            col = pal[k]
            if j in (4, 5, h-6, h-5): col = TIN[max(0, min(3, k-1))]
            cv.px(x+i, y+j, col)
    for j in range(5):
        for i in range(w):
            if ((i-(w-1)/2)/(w/2))**2+((j-2)/2.5)**2 <= 1.02:
                cv.px(x+i, y-2+j, (WATER[2] if (i+j) % 5 else WATER[3]) if open_ and 0 < j < 4 else pal[4] if j < 4 else pal[2])

def still():
    cv = Cv(88, 60)
    for y in range(32, 58):                                   # stone furnace
        for x in range(3, 35):
            if y < 34 and (x < 5 or x > 32): continue
            row = (y-32)//5; off = (row % 2)*4; b = (x+off)//8
            v = 1+int(h2(b, row, 12)*2.6)+(1 if (y-32) % 5 == 0 else 0)-(1 if x > 27 else 0)
            col = STONE[max(0, min(4, v))]
            if (y-32) % 5 == 4 or (x+off) % 8 == 7: col = STONE[0]
            cv.px(x, y, col)
    for y in range(43, 58):
        for x in range(12, 26):
            if y < 46 and abs(x-18.5) > 3+(y-43)*1.6: continue
            cv.px(x, y, INK)
    for x in range(13, 25): cv.rect(x, 55-(x % 3 == 0), 1, 2, WOOD[1] if x % 4 else WOOD[2])
    def shade(x, a, b, y):                                    # copper, lit from the left
        t = (x-a)/max(1, b-a)
        k = 1 if t < .06 else 2 if t < .16 else 3 if t < .24 else 4 if t < .34 else 3 if t < .46 else 2 if t < .72 else 1 if t < .9 else 0
        if (x+y) % 2 and .40 < t < .50: k = 2
        if (x+y) % 2 and .68 < t < .76: k = 1
        return COPPER[k]
    prof = {}
    for y in range(13, 34): prof[y] = 8+8*math.sin(min(1, (y-12)/14)*math.pi/2)-(max(0, y-29)*.6)
    for y in range(9, 13): prof[y] = 5
    for y in range(0, 10): prof[y] = 2.2+6.2*math.sin((y+1)/11*math.pi)
    for y, r in prof.items():
        a, b = round(19-r), round(19+r)
        for x in range(a, b): cv.px(x, y+1, shade(x, a, b-1, y))
    for y in (13, 22, 30):                                    # seams and rivets
        r = prof[y]; a, b = round(19-r), round(19+r)
        for x in range(a, b): cv.px(x, y+1, COPPER[1] if (x-a)/(b-a) < .7 else COPPER[0])
        if y != 13:
            for x in range(a+2, b-1, 4): cv.px(x, y+2, COPPER[4])
    pipe = [COPPER[4], COPPER[2], COPPER[0]]
    cv.line(25, 4, 45, 9, pipe); cv.line(44, 9, 44, 30, pipe)
    barrel(cv, 39, 32, 14, 25)
    cv.line(48, 13, 48, 31, pipe); cv.line(49, 12, 66, 12, pipe); cv.line(65, 13, 65, 22, pipe)
    cv.rect(47, 12, 2, 2, COPPER[3])
    barrel(cv, 60, 23, 18, 34, True)
    for k in range(2): cv.line(63, 22+k*0, 73, 22, [COPPER[3]])
    cv.line(79, 45, 82, 47, pipe); cv.outline()
    cv.rect(80, 51, 6, 8, INK); cv.rect(81, 52, 4, 6, c('c9dcd4')); cv.rect(81, 54, 4, 4, c('eef3e4')); cv.rect(81, 51, 4, 1, TIN[2]); cv.px(84, 55, c('a9c3bf'))
    cv.px(82, 50, c('eef3e4'))
    return cv

def sacks():
    cv = Cv(28, 20); A = [c(x) for x in ('8d7a5c', 'b7a27a', 'd8c69c', 'efe2bd')]
    for ox, oy in ((2, 8), (14, 9), (8, 2)):
        for y in range(10):
            for x in range(12):
                if (x in (0, 11) and y in (0, 1, 8, 9)) or (y == 0 and x in (1, 10)): continue
                k = 2 if y < 6 else 1
                if x < 3 or y < 2: k = 3
                if x > 9 or y > 8: k = 0
                cv.px(ox+x, oy+y, A[k])
        cv.rect(ox+4, oy+4, 4, 1, RUST[1]); cv.rect(ox+3, oy+6, 6, 1, RUST[1])
        for x in range(12):
            if not (x in (0, 11)): cv.px(ox+x, oy+10, INK)
    cv.outline(); return cv

def crate():
    cv = Cv(24, 20)
    for i in range(4):
        x = 3+i*5; cv.rect(x, 3, 4, 7, c('c9dcd4')); cv.rect(x, 5, 4, 5, c('eef3e4')); cv.rect(x, 2, 4, 1, TIN[1]); cv.rect(x+3, 4, 1, 5, c('a9c3bf')); cv.px(x+4, 5, INK)
    for y in range(9, 18):
        for x in range(1, 23): cv.px(x, y, WOOD[4] if y in (9, 14) else WOOD[1] if y in (12, 13, 17) else WOOD[3])
    cv.rect(1, 9, 2, 9, WOOD[2]); cv.rect(21, 9, 2, 9, WOOD[2]); cv.outline(); return cv

def logs():
    cv = Cv(30, 20)
    for row, n in ((2, 4), (1, 3), (0, 2)):
        for i in range(n):
            x, y = 2+(2-row)*3+i*6+(0), 2+row*5
            for yy in range(6):
                for xx in range(6):
                    d = math.hypot(xx-2.5, yy-2.5)
                    if d < 3.2: cv.px(x+xx, y+yy, WOOD[1] if d > 2.3 else WOOD[4] if d > 1.2 else WOOD[3])
            cv.px(x+5, y+5, INK)
    cv.outline(); return cv

def stump():
    cv = Cv(26, 24)
    for y in range(12, 22):
        for x in range(4, 20): cv.px(x, y, WOOD[2] if x < 9 else WOOD[1] if x < 15 else WOOD[0])
    for y in range(7, 15):
        for x in range(4, 20):
            d = ((x-11.5)/8)**2+((y-11)/4)**2
            if d <= 1: cv.px(x, y, WOOD[4] if d > .6 or d < .15 else WOOD[3])
    cv.line(13, 10, 21, 2, [WOOD[4], WOOD[1]]); cv.rect(10, 6, 4, 6, TIN[2]); cv.rect(10, 6, 1, 6, TIN[3]); cv.rect(13, 6, 1, 6, TIN[0])
    cv.outline(); return cv

def rock(seed):
    cv = Cv(20, 16); foliage(cv, [(7, 9, 5), (12, 8, 6)], STONE, seed, .05); cv.outline(); return cv

def bush(season, seed):
    cv = Cv(24, 20); P = SEASONS[season]['leaf']
    foliage(cv, [(7, 12, 5.5), (16, 12, 5.5), (12, 9, 6.5)], P, seed)
    if season != 'winter':
        R = random.Random(seed)
        for _ in range(6):
            x, y = R.randint(5, 18), R.randint(6, 14)
            if cv.get(x, y)[3]: cv.px(x, y, SEASONS[season]['accent'][0])
    cv.outline(); return cv

def hound():
    g = """
..OOO...............
.OTTTO..............
OTtTeTO.............
OtOTTTOOOOOOOOO.....
OtOTTwwTTTTWWTTOO...
OtOwwwTTTTWWWTTTtO..
.OOwwOTTTTTTTTTTttO.
...OOOOTTTOOOTTTOtO.
..OwwTTOOwwTTTTOOtO.
..OOOOOOOOOOOOOO.OO."""
    rows = [r.ljust(20, '.') for r in g.strip('\n').split('\n')]; cv = Cv(20, 10)
    pal = dict(O=INK, T=c('a5673a'), t=c('5c3429'), w=c('e6d3ad'), W=c('3f2a2b'), e=INK)
    for j, r in enumerate(rows):
        for i, ch in enumerate(r):
            if ch != '.': cv.px(i, j, pal[ch])
    return cv

def campfire(frame):
    """A ring of stones with burning logs; three frames of flicker."""
    cv = Cv(16, 18)
    for x, y in ((0, 13), (3, 11), (10, 11), (13, 13), (11, 15), (6, 15), (1, 15)):
        cv.rect(x, y, 3, 2, STONE[2]); cv.rect(x, y, 2, 1, STONE[3])
    cv.line(3, 12, 12, 14, [WOOD[2], WOOD[0]]); cv.line(12, 12, 3, 14, [WOOD[3], WOOD[1]])
    for x, height in ((5, (5, 7, 4)), (7, (10, 8, 11)), (9, (6, 4, 7))):
        h = height[frame]
        for j in range(h):
            y = 12-j
            for i in range(2 if j < h-3 else 1):
                cv.px(x+i, y, COPPER[2] if j > h*.6 else COPPER[3] if j > h*.3 else COPPER[4])
    cv.outline(); return cv

# ---------------------------------------------------------------- ground
W, H = MAP['width']*MAP['tilewidth'], MAP['height']*MAP['tileheight']
LAYERS = {layer['name']: layer['objects'] for layer in MAP['layers']}
def line(o): return [(o['x']+p['x'], o['y']+p['y']) for p in o['polyline']]
def box(o): return o['x'], o['y'], o['width'], o['height']
PATHS = [line(o) for o in LAYERS['ground'] if o['type'] == 'trail']
CREEK = next(line(o) for o in LAYERS['ground'] if o['type'] == 'creek')
BRIDGES = [box(o) for o in LAYERS['ground'] if o['type'] == 'bridge']
FIELDS = [box(o) for o in LAYERS['ground'] if o['type'] == 'field']
# trodden ground: where the game starts, and every Clearing, shop door and farmyard
TRODDEN = [(o['x'], o['y'], dict(clearing=14, start=24, shop=14, farmer=20)[o['type']])
             for o in LAYERS['places'] if o['type'] in ('clearing', 'start', 'shop', 'farmer')]

BLOCK, REACH = 64, 28
def index(lines):
    """The segments near each block of the map, so that not every pixel looks at all of them."""
    near = {}
    for pts in lines:
        for (ax, ay), (bx, by) in zip(pts, pts[1:]):
            for j in range(int(min(ay, by)-REACH)//BLOCK, int(max(ay, by)+REACH)//BLOCK+1):
                for i in range(int(min(ax, bx)-REACH)//BLOCK, int(max(ax, bx)+REACH)//BLOCK+1):
                    near.setdefault((i, j), []).append((ax, ay, bx, by))
    return near
def dist(near, x, y):
    """Distance to the closest segment; anything beyond REACH may come out as far away."""
    best = 1e9
    for ax, ay, bx, by in near.get((x//BLOCK, y//BLOCK), ()):
        t = max(0, min(1, ((x-ax)*(bx-ax)+(y-ay)*(by-ay))/((bx-ax)**2+(by-ay)**2)))
        best = min(best, math.hypot(x-ax-t*(bx-ax), y-ay-t*(by-ay)))
    return best
TRAILS, WATERS = index(PATHS), index([CREEK])
def trodden(x, y):
    """How far outside the nearest trodden patch a point is; negative inside."""
    return min(math.hypot((x-cx)/1.75, y-cy)-r for cx, cy, r in TRODDEN)

def shadows(cv, items):
    """Soft shadows under everything that stands still, painted into the ground once."""
    cast = [(o['x'], o['y'], items[o['type']].w*.72) for o in LAYERS['props']]
    cast += [(o['x'], o['y'], 20) for o in LAYERS['bushes']]
    cast += [(o['x'], o['y'], 14) for o in LAYERS['signs']]
    cast += [(o['x'], o['y'], 16) for o in LAYERS['fires']]
    cast += [(o['x']+o['width']/2, o['y']+o['height'], o['width']+8) for o in LAYERS['buildings']]
    layer = Image.new('RGBA', (W, H))
    draw = ImageDraw.Draw(layer)
    for x, y, w in cast: draw.ellipse((x-w/2, y-4, x+w/2, y+2), fill=(30, 22, 48, 66))
    cv.im.alpha_composite(layer)

def bridge(cv, x, y, w, h):
    for i in range(w):
        for j in range(h):
            col = WOOD[1] if i % 6 == 5 else WOOD[3] if h2((x+i)//6, y, 41) > .5 else WOOD[2]
            cv.px(x+i, y+j, col)
    for dy in (0, h-3):                                        # rails
        cv.rect(x-2, y+dy, w+4, 1, WOOD[4]); cv.rect(x-2, y+dy+1, w+4, 1, WOOD[2]); cv.rect(x-2, y+dy+2, w+4, 1, INK)

def ground(season, items):
    S = SEASONS[season]; G = S['grass']; A = S['accent']; cv = Cv(W, H); win = season == 'winter'
    for y in range(H):
        for x in range(W):
            n = noise(x/26, y/20, 1)*.65+noise(x/9, y/7, 2)*.35
            k = 1 if n < .40 else 2
            if abs(n-.40) < .02 and (x+y) % 2: k = 3-k
            col = G[k]
            wob = (noise(x/7, y/7, 5)-.5)*6
            m = min(dist(TRAILS, x, y)-7, trodden(x, y))+wob
            if m < 0:
                col = DIRT[2] if noise(x/8, y/5, 9) > .42 else DIRT[1]
                if m > -2: col = DIRT[1]
                if h2(x, y, 4) > .985: col = DIRT[3]
                if h2(x, y, 6) > .99: col = STONE[2]
                if win and noise(x/6, y/5, 13) > .50: col = G[2] if m > -5 else G[1]
            elif m < 1.5: col = DIRT[0] if not win else G[0]
            w = dist(WATERS, x, y)+(noise(x/8, y/8, 15)-.5)*5
            if w < 14:
                col = WATER[1] if w < 9 else WATER[2]
                if w < 5: col = WATER[0] if noise(x/5, y/12, 17) > .45 else WATER[1]
                if w >= 12: col = DIRT[0]
                elif w >= 10.6: col = WATER[3] if not win else c('dfeaea')
                if win and 5.5 < w < 12: col = c('b9d2d8') if (x*2+y) % 11 else c('e4efee')
            elif w < 16: col = G[0] if not win else G[0]
            cv.px(x, y, col)
    for fx, fy, fw, fh in FIELDS:                              # furrows with stubble
        for y in range(fy, fy+fh):
            for x in range(fx, fx+fw):
                r = (y-fy) % 8
                if x in (fx, fx+fw-1) and (y % 3): continue
                cv.px(x, y, (DIRT[0] if r < 3 else DIRT[1]) if season != 'winter' else (G[0] if r < 3 else G[2]))
                if r == 5 and h2(x, y, 33) > .7 and season != 'winter': cv.px(x, y-1, DIRT[3]); cv.px(x, y, DIRT[2])
    for b in BRIDGES: bridge(cv, *b)
    R = random.Random(5)
    def on(boxes, x, y): return any(bx-4 <= x < bx+bw+4 and by-4 <= y < by+bh+4 for bx, by, bw, bh in boxes)
    def free(x, y, m=3): return dist(TRAILS, x, y) > 8+m and dist(WATERS, x, y) > 16+m and trodden(x, y) > 2+m and not on(FIELDS+BRIDGES, x, y)
    for _ in range(W*H//146):                                     # tufts
        x, y = R.randint(2, W-4), R.randint(3, H-3)
        if free(x, y):
            hi, lo = G[3], G[0]
            for dx, dy, q in ((0, 0, lo), (1, -1, hi), (1, 0, lo), (2, 0, lo), (3, -1, hi), (0, -1, hi if R.random() > .5 else None)): cv.px(x+dx, y+dy, q)
    for _ in range(int(dict(spring=70, summer=34, autumn=260, winter=14)[season]*W*H/61440)):
        x, y = R.randint(2, W-4), R.randint(3, H-3)
        if season == 'autumn' or free(x, y):
            if (dist(WATERS, x, y) < 14 and R.random() > .2) or on(BRIDGES, x, y): continue
            q = R.choice(A)
            if season == 'autumn': cv.px(x, y, q); cv.px(x+1, y, q) if R.random() > .4 else None
            else:
                for dx, dy in ((0, -1), (-1, 0), (1, 0), (0, 1)): cv.px(x+dx, y+dy, q)
                cv.px(x, y, c('f0c264'))
    shadows(cv, items)
    return cv

# ---------------------------------------------------------------- pack
def pack(items, width=384):
    x = y = row = 0; pos = {}; order = sorted(items, key=lambda k: -items[k].h)
    for k in order:
        cv = items[k]
        if x+cv.w > width: x, y, row = 0, y+row+1, 0
        pos[k] = [x, y, cv.w, cv.h]; x += cv.w+1; row = max(row, cv.h)
    im = Image.new('RGBA', (width, y+row))
    for k, (a, b, _, _) in pos.items(): im.paste(items[k].im, (a, b))
    return im, pos

meta = {}; frames, animations = motions()
for s in PICK or SEASONS:
    items = {'oak1': oak(s, 3), 'oak2': oak(s, 8), 'spruce1': spruce(s, 2), 'spruce2': spruce(s, 6), 'hut': hut(s), 'still': still(),
             'sacks': sacks(), 'crate': crate(), 'logs': logs(), 'stump': stump(), 'rock': rock(4), 'bush': bush(s, 9), 'hound': hound(),
             'house1': house(s, 'log'), 'house2': house(s, 'painted'), 'store_general': store(s, 'general'), 'store_hardware': store(s, 'hardware'),
             'signpost': signpost()}
    items.update({f'campfire{i}': campfire(i) for i in range(3)})
    for v in 'fbs':
        for f in range(3): items[f'player_{v}{f}'] = char('player', v, f)
    for n in ('hiker', 'hunter', 'patrol'):
        for v in 'fbs':
            for f in range(3): items[f'{n}_{v}{f}'] = char(n, v, f)
    for n in ('oldtimer', 'smith', 'deputy'):
        for f in range(3): items[f'{n}_f{f}'] = char(n, 'f', f)
    items.update(frames)
    im, pos = pack(items); im.save(f'{OUT}/{s}.png', optimize=True); ground(s, items).im.save(f'{OUT}/{s}_ground.png', optimize=True); meta = pos
json.dump(meta, open(f'{OUT}/atlas.json', 'w'))
json.dump(animations, open(f'{OUT}/animations.json', 'w'))

