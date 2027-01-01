"""Legacy Ship: brick deck, emerging hull ribs, shields, lit oars, curved display sail and dragon figurehead."""
import math
import numpy as np
from survey import *
from mesh import UP, Frame, beam, block, chamfered, face, letter, part, path_tube, place, slab, tube, unit
from gate import X, Y, Z, disc

SHIP = 'Legacy Ship'
ORIGIN = V(-166, PLAZA, 94)
FORE = unit(V(-1, 0, .45))
SIDE = np.cross(UP, FORE)
HALF, BEAM = 21.0, 5.5
RISE = -1.2
random = np.random.default_rng(1961)


def at(t, w, y=0.0):
    return ORIGIN + FORE * t + SIDE * w + UP * y


def half(t):
    return BEAM * max(0, 1 - abs(t / HALF) ** 2.5) ** .8


def inside(x, z, margin=0):
    d = V(x, PLAZA, z) - ORIGIN
    t, w = d @ FORE, d @ SIDE
    return abs(t) < HALF + margin and abs(w) < half(max(-HALF, min(HALF, t))) + margin


def sheer(t):
    u = (t - RISE) / (HALF - RISE)
    return .55 + .9 * u + 4.3 * u ** 3.2


def hull(t, k, s, lift=0.0):
    """Point on the hull side at height fraction k, flaring outward as it rises."""
    y = sheer(t) * k
    return at(t + .12 * y * max(0, t / HALF) ** 3, s * (half(t) + lift + .34 * math.sin(min(1, k) * 1.4) * min(1.6, sheer(t))), y)


def deck():
    marks = [*np.linspace(-HALF, -HALF + 2, 7)[:-1], *np.linspace(-HALF + 2, HALF - 2, 40), *np.linspace(HALF - 2, HALF, 7)[1:]]
    for a, b in zip(marks, marks[1:]):
        corners = [(a, -half(a)), (a, half(a)), (b, half(b)), (b, -half(b))]
        part(SHIP, 'bricks').add([at(*c, .035) for c in corners], [[0, 1, 2, 3]], [(w / 1.6, t / 1.6) for t, w in corners])
        for s in (-1, 1):
            p, q = at(a, s * half(a), .01), at(b, s * half(b), .01)
            beam(SHIP, 'galvanized', p, q, .16, .07)
    for s in (-.9, .9):
        block(SHIP, 'railing', at(-1.5, s, .037), FORE * 34, UP * .008, SIDE * .06)


def skeleton():
    ribs = [RISE + .3 + i * 1.18 for i in range(19)]
    for s in (-1, 1):
        for t in ribs:
            shape = [hull(t, k, s) for k in np.linspace(0, 1, 8)]
            path_tube(SHIP, 'galvanized', shape, .05, 10)
            disc(SHIP, 'galvanized', shape[0] + UP * .045, UP, .13, .02, 16)
            for turn in range(4):
                a = turn * math.pi / 2 + .5
                disc(SHIP, 'chrome', shape[0] + V(math.cos(a), 0, math.sin(a)) * .095 + UP * .065, UP, .014, .02, 6)
        fine = np.linspace(RISE, HALF - .05, 40)
        for k, radius in ((1, .095), (.72, .04)):
            path_tube(SHIP, 'galvanized', [hull(t, k, s) for t in fine], radius, 12)
        for i, (a, b) in enumerate(zip(ribs, ribs[1:])):
            rows = max(2, int(sheer((a + b) / 2) * .7 / .21))
            for r in range(rows):
                low, high = (r + .1) / rows * .7 + .02, (r + .92) / rows * .7 + .02
                p = [hull(a, low, s, -.055), hull(b, low, s, -.055), hull(b, high, s, -.055), hull(a, high, s, -.055)]
                n = np.cross(p[1] - p[0], p[3] - p[0])
                slab(SHIP, 'plank', p, .038, n if n @ SIDE * s > 0 else -n)
                for q in (lerp(p[0], p[3], .5), lerp(p[1], p[2], .5)):
                    disc(SHIP, 'chrome', q + SIDE * s * .004, SIDE * s, .013, .01, 6)
    for t in ribs[-5:]:
        for k in (.55, 1):
            tube(SHIP, 'galvanized', hull(t, k, -1), hull(t, k, 1), .035, 8)


def shield():
    for name, tone in (('@shield a', 'banner'), ('@shield b', 'gold_paint')):
        rings = [(.46, .0), (.44, .035), (.3, .075), (.13, .09)]
        for (r0, z0), (r1, z1) in zip(rings, rings[1:]):
            tube(name, tone if r1 < .4 else 'galvanized', Z * z0, Z * z1, r0, 40, r1, caps=False)
        disc(name, 'gasket', Z * -.004, Z, .455, .008, 40)
        tube(name, 'galvanized', Z * .085, Z * .13, .13, 24, .1)
        tube(name, 'galvanized', Z * .13, Z * .165, .1, 24, .03)
        for k in range(8):
            a = k * math.pi / 4
            d = X * math.cos(a) + Y * math.sin(a)
            for (r0, z0), (r1, z1) in (((.13, .094), (.3, .079)), ((.3, .079), (.43, .042))):
                beam(name, 'gold_paint' if name == '@shield a' else 'banner', d * r0 + Z * z0, d * r1 + Z * z1, .05, .016, Z)
            disc(name, 'chrome', d * .425 + Z * .045, Z, .013, .02, 6)


def shields():
    shield()
    for s in (-1, 1):
        for i in range(17):
            t = RISE + .9 + i * 1.18
            p = hull(t, .86, s, .1)
            ahead = unit(hull(t + .3, .86, s, .1) - hull(t - .3, .86, s, .1))
            normal = unit(np.cross(ahead, UP))
            normal = normal if normal @ SIDE * s > 0 else -normal
            place('@shield ' + 'ab'[i % 2], SHIP, p, np.cross(UP, normal), UP, normal, .74 + .012 * i)


def oar():
    """Oar authored along +y, blade at the tip, with a light line facing local +z."""
    kit = '@oar'
    tube(kit, 'plank', V(0, 0, 0), V(0, 5.3, 0), .06, 14, .045)
    for y in (.5, 1.1, 5.1):
        tube(kit, 'galvanized', V(0, y, 0), V(0, y + .09, 0), .072, 14)
    outline = [(-.045, 5.2), (.045, 5.2), (.17, 5.75), (.19, 6.5), (.12, 7.0), (-.12, 7.0), (-.19, 6.5), (-.17, 5.75)]
    slab(kit, 'plank', [V(x, y, .022) for x, y in outline], .044, Z)
    slab(kit, 'galvanized', [V(x * .82, 5.75 + (y - 5.75) * .8, .03) for x, y in outline[2:]], .006, Z)
    block(kit, 'gasket', V(0, 3.1, .062), X * .05, Y * 3.7, Z * .03)
    block(kit, 'lamp', V(0, 3.1, .08), X * .03, Y * 3.64, Z * .012)


def oars():
    oar()
    for i in range(6):
        t = 1.8 + i * 1.9
        for s in (-1, 1):
            foot = hull(t, 1, s, -.05)
            tip = at(t + .35 * s, -s * .75, 6.3 + .13 * i)
            along = unit(tip - foot)
            inner = unit(np.cross(np.cross(along, -UP), along))
            place('@oar', SHIP, foot - along * .5, np.cross(along, inner), along, inner)
            chamfered(SHIP, 'galvanized', foot + UP * .02, FORE * .3, UP * .16, SIDE * .3, .02)


SAIL_WIDE, SAIL_TALL, SAIL_FOOT, SAIL_AT = 17.4, 10.7, 6.05, -4.0
RADIUS = 18.5


def sail(u, v, w=0.0):
    """Curved display surface: u across, v up from its foot, w out toward the bow."""
    a = u / RADIUS
    r = RADIUS + w
    return at(SAIL_AT + r * math.cos(a) - RADIUS, r * math.sin(a), SAIL_FOOT + v)


def display():
    columns, rows = 18, 11
    us, vs = np.linspace(-SAIL_WIDE / 2, SAIL_WIDE / 2, columns + 1), np.linspace(0, SAIL_TALL, rows + 1)
    for i in range(columns):
        for j in range(rows):
            a, b, c, d = us[i] + .006, us[i + 1] - .006, vs[j] + .006, vs[j + 1] - .006
            uv = lambda u, v: (u / SAIL_WIDE + .5, v / SAIL_TALL)
            part(SHIP, 'screen').add([sail(a, c), sail(b, c), sail(b, d), sail(a, d)], [[0, 1, 2, 3]], [uv(a, c), uv(b, c), uv(b, d), uv(a, d)])
        a, b = us[i], us[i + 1]
        slab(SHIP, 'gasket', [sail(a, 0, -.012), sail(b, 0, -.012), sail(b, SAIL_TALL, -.012), sail(a, SAIL_TALL, -.012)], .26, FORE)
        for j in range(rows):
            c, d = vs[j] + .05, vs[j + 1] - .05
            slab(SHIP, 'charcoal', [sail(a + .05, c, -.28), sail(b - .05, c, -.28), sail(b - .05, d, -.28), sail(a + .05, d, -.28)], .05, -FORE)
        for v, size in ((-.09, .16), (SAIL_TALL + .09, .16)):
            beam(SHIP, 'galvanized', sail(a, v, -.12), sail(b, v, -.12), .42, size)
        for v in (.6, 3.8, 7.0, 10.1):
            tube(SHIP, 'galvanized', sail(a, v, -.52), sail(b, v, -.52), .07, 10)
        for v in (.6, 3.8, 7.0, 10.1):
            tube(SHIP, 'galvanized', sail(a, v, -.3), sail(a, v, -.52), .03, 8)
    for u in (-SAIL_WIDE / 2, SAIL_WIDE / 2):
        beam(SHIP, 'galvanized', sail(u, -.17, -.12), sail(u, SAIL_TALL + .17, -.12), .16, .42, FORE)
    for text, v, tall, tone, gap in (('SKOL', SAIL_TALL * .42, 3.4, 'white', 1), ('MINNEAPOLIS', SAIL_TALL * .28, .8, 'gold_letters', 1.2)):
        letter(SHIP, tone, None, text, 0, v, tall, .02, gap, .06, .035, place=sail)


def mast():
    top = SAIL_FOOT + SAIL_TALL
    for w in (-3.1, 3.1):
        front = SAIL_AT + RADIUS * math.cos(w / RADIUS) - RADIUS - .85
        for back in (front, front - 1.5):
            chamfered(SHIP, 'concrete', at(back, w, .14), FORE * .95, UP * .3, SIDE * .95, .03)
            chamfered(SHIP, 'galvanized', at(back, w, .31), FORE * .7, UP * .04, SIDE * .7, .008)
            for a in (-.27, .27):
                for b in (-.27, .27):
                    tube(SHIP, 'chrome', at(back + a, w + b, .32), at(back + a, w + b, .42), .02, 8)
            tube(SHIP, 'galvanized', at(back, w, .3), at(back, w, top - .3), .19, 20, .15)
        levels = np.linspace(.9, top - .6, 9)
        for i, (a, b) in enumerate(zip(levels, levels[1:])):
            x0, x1 = (front, front - 1.5) if i % 2 else (front - 1.5, front)
            tube(SHIP, 'galvanized', at(x0, w, a), at(x1, w, b), .06, 10)
            tube(SHIP, 'galvanized', at(front, w, b), at(front - 1.5, w, b), .06, 10)
        for v in (.6, 3.8, 7.0, 10.1):
            tube(SHIP, 'galvanized', sail(w, v, -.52), at(front, w, SAIL_FOOT + v), .07, 10)
    for y in (SAIL_FOOT + .6, SAIL_FOOT + 5.4, SAIL_FOOT + 10.1):
        t = SAIL_AT + RADIUS * math.cos(3.1 / RADIUS) - RADIUS - 2.35
        tube(SHIP, 'galvanized', at(t, -3.1, y), at(t, 3.1, y), .1, 14)
    for s in (-1, 1):
        for t in (1.5, 5.5):
            tube(SHIP, 'stainless', sail(s * (SAIL_WIDE / 2 - .3), SAIL_TALL + .1, -.3), hull(t, 1, s), .016, 6)


HEAD = [(.0, .0), (.35, .75), (.2, 1.35), (.42, 1.95), (.1, 2.5), (-.55, 2.75), (-.95, 3.35), (-.35, 3.2), (-.15, 3.35), (-.75, 4.3), (.35, 3.55),
        (.95, 3.3), (1.5, 2.95), (2.35, 2.8), (2.95, 2.95), (3.15, 2.65), (3.0, 2.3), (2.75, 2.35), (2.6, 2.1), (2.4, 2.35), (2.15, 2.1), (1.95, 2.35),
        (1.6, 2.15), (1.3, 2.2), (1.35, 1.85), (1.7, 1.75), (1.85, 1.95), (2.0, 1.7), (2.35, 1.72), (2.5, 1.9), (2.7, 1.5), (2.2, 1.2), (1.5, 1.05), (1.15, .6), (.95, .0)]


def figurehead():
    """Neck of tube frames and folded plates carrying an abstract plate-cut dragon that tops out at 43 ft."""
    line = [V(HALF - .7, .2, 0), V(HALF + .55, 2.2, 0), V(HALF + 1.3, 4.3, 0), V(HALF + 1.35, 6.2, 0), V(HALF + .75, 7.7, 0), V(HALF + .3, 8.8, 0)]
    fine = np.linspace(0, len(line) - 1, 19)
    spine = [V(*[np.interp(k, range(len(line)), [p[c] for p in line]) for c in range(3)]) for k in fine]
    frames = []
    for i, p in enumerate(spine):
        ahead = unit(spine[min(i + 1, 18)] - spine[max(i - 1, 0)])
        out = V(ahead[1], -ahead[0], 0)
        deep, wide = lerp(.95, .5, i / 18), lerp(.55, .36, i / 18)
        spots = [p + out * a * deep for a in (1, -1)]
        frames.append([at(spots[0][0], b * wide * .45, spots[0][1]) for b in (-1, 1)] + [at(spots[1][0], b * wide, spots[1][1]) for b in (1, -1)])
    for i, (a, b) in enumerate(zip(frames, frames[1:])):
        for j in range(4):
            tube(SHIP, 'galvanized', a[j], b[j], .06, 12)
            tube(SHIP, 'galvanized', a[j], a[(j + 1) % 4], .035, 8)
        for j in (1, 3):
            tube(SHIP, 'galvanized', a[j], b[(j + 1) % 4], .028, 8)
            low, high = lerp(a[j], a[(j + 1) % 4], .12), lerp(b[j], b[(j + 1) % 4], .5)
            far = lerp(a[j], a[(j + 1) % 4], .88)
            n = np.cross(far - low, high - low)
            slab(SHIP, 'bronze' if i % 2 else 'gold_paint', [low, far, high], .02, n if n @ SIDE * (1 if j == 1 else -1) > 0 else -n)
        crest = lerp(b[0], b[1], .5)
        rootward = lerp(a[0], a[1], .5)
        slab(SHIP, 'galvanized', [rootward, crest, crest + unit(rootward - a[2]) * .32 + UP * .12], .03, SIDE)
    base = (HALF - .15, 8.76)
    outline = lambda grow, w: [at(base[0] + x * grow + (1 - grow) * 1.2, w, base[1] + y * grow + (1 - grow) * 2) for x, y in HEAD]
    for w, grow, tone in ((-.36, .94, 'galvanized'), (.36, .94, 'galvanized'), (0, 1.0, 'bronze')):
        slab(SHIP, tone, outline(grow, w + .02), .04, SIDE)
    for x, y in ((.25, .4), (.75, .4), (.3, 1.6), (.8, 1.5), (.5, 2.5), (-.35, 2.95), (1.1, 2.7), (1.9, 2.55), (2.7, 2.6), (1.7, 1.45), (2.3, 1.5), (.0, 3.4)):
        tube(SHIP, 'galvanized', at(base[0] + x, -.37, base[1] + y), at(base[0] + x, .37, base[1] + y), .045, 10)
    for s in (-1, 1):
        eye = at(base[0] + 1.25, s * .4, base[1] + 2.86)
        disc(SHIP, 'gauge', eye, SIDE * s, .17, .03, 24)
        disc(SHIP, 'uplight', eye + SIDE * s * .02, SIDE * s, .1, .03, 20)
        for cx, cy, size, turn in ((.55, 2.15, .42, 1), (.62, .95, .36, -1), (1.95, 2.52, .2, 1)):
            knot = [at(base[0] + cx + turn * size * (1 - k / 26) * math.cos(k * .55), s * .39, base[1] + cy + size * (1 - k / 26) * math.sin(k * .55)) for k in range(24)]
            path_tube(SHIP, 'gold_paint', knot, .022, 8)


def timeline_panel():
    """Slanted reader rail, 1.5 m wide, facing local +z."""
    kit = '@timeline panel'
    for x in (-.55, .55):
        chamfered(kit, 'galvanized', V(x, .42, -.05), X * .06, Y * .84, Z * .1, .008)
        disc(kit, 'galvanized', V(x, .05, -.05), Y, .1, .02, 16)
    lean, face_up = unit(V(0, .55, -.83)), unit(V(0, .83, .55))
    center = V(0, .93, 0)
    spot = lambda u, v, w=0: center + X * u + lean * v + face_up * w
    chamfered(kit, 'galvanized', center, X * 1.46, lean * .62, face_up * .05, .01)
    panel = lambda name, u, v, w, h, lift=.028: block(kit, name, spot(u, v, lift), X * w, lean * h, face_up * .006)
    panel('banner', 0, 0, 1.4, .56)
    panel('gold_paint', 0, .235, 1.4, .02, .031)
    panel('slate', -.42, -.02, .46, .4, .031)
    panel('white_plain', .02, .17, .3, .05, .031)
    for r in range(7):
        panel('white_plain', .24 - (.03 if r in (3, 6) else 0), .08 - r * .045, .74 - (.06 if r in (3, 6) else 0), .012, .031)


def displays():
    timeline_panel()
    for s in (-1, 1):
        for i in range(15):
            t = RISE - 1.4 - i * 1.12
            if i in (4, 5, 10, 11):
                continue
            p, q = at(t - .3, s * (half(t - .3) - .45)), at(t + .3, s * (half(t + .3) - .45))
            normal = unit(np.cross(unit(q - p), UP))
            normal = normal if normal @ SIDE * s < 0 else -normal
            place('@timeline panel', SHIP, lerp(p, q, .5) + UP * .03, np.cross(UP, normal), UP, normal, .72)
        for i in range(6):
            t = 1.4 + i * 2.3
            p, q = at(t, s * (half(t) - .62)), at(t + 2.0, s * (half(t + 2.0) - .62))
            run = unit(q - p)
            chamfered(SHIP, 'concrete', lerp(p, q, .5) + UP * .22, q - p, UP * .4, np.cross(UP, run) * .42, .02)
            for k in (-.15, 0, .15):
                chamfered(SHIP, 'plank', lerp(p, q, .5) + UP * .445 + np.cross(UP, run) * k, q - p, UP * .045, np.cross(UP, run) * .13, .006)


def waterline():
    """Stones, grasses and in-ground lights breaking along the bow like water."""
    marks = np.linspace(3.5, HALF - .3, 12)
    for s in (-1, 1):
        edge = lambda t, w: at(t, s * (half(t) + w))
        for a, b in zip(marks, marks[1:]):
            grow = lambda t: .5 + 1.5 * (t - 3.5) / (HALF - 3.5)
            quad = [edge(a, .14) + UP * .05, edge(b, .14) + UP * .05, edge(b, grow(b)) + UP * .05, edge(a, grow(a)) + UP * .05]
            slab(SHIP, 'planting', quad, .06, UP)
            beam(SHIP, 'galvanized', quad[3] - UP * .01, quad[2] - UP * .01, .05, .13)
            light = lerp(quad[2], quad[3], .5) + SIDE * s * .45 - UP * .035
            disc(SHIP, 'stainless', light, UP, .11, .02, 20)
            disc(SHIP, 'uplight', light + UP * .012, UP, .075, .008, 16)
            for _ in range(int(26 * grow(a))):
                p = lerp(lerp(quad[0], quad[1], random.random()), lerp(quad[3], quad[2], random.random()), random.uniform(.05, .92))
                turn, size = random.uniform(0, 6.28), min(random.lognormal(-2.0, .45), .36)
                place(f'@rock {random.integers(3)}', SHIP, p + UP * size * .2, V(math.cos(turn), 0, math.sin(turn)), scale=size)
            for _ in range(int(4 * grow(a))):
                p = lerp(lerp(quad[0], quad[1], random.random()), lerp(quad[3], quad[2], random.random()), random.uniform(.2, .85))
                turn = random.uniform(0, 6.28)
                place(('@grass 0', '@grass 1')[random.integers(2)], SHIP, p, V(math.cos(turn), 0, math.sin(turn)), scale=random.uniform(.6, 1.05))


def build():
    deck()
    skeleton()
    shields()
    oars()
    display()
    mast()
    figurehead()
    displays()
    waterline()
