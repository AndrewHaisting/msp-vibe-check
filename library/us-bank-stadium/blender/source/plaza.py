"""Pedestrian plaza: paving hardware, planted glass base, lights, furniture, flags, pylon and sculpture."""
import math
import numpy as np
from survey import *
from mesh import (UP, Frame, beam, block, bolt, chamfered, cuboid, extrude, face, letter, part, path_tube, place, slab, surface, tube, unit)
from west import POSTS, BANKS, BANK_HALF, END, WALL, bank_sign, railing
from gate import X, Y, Z, disc
from ship import inside

SITE, HARDWARE, ART, PLANTING, SIGNS = 'Site and plaza', 'Plaza hardware', 'Plaza art', 'Planting', 'Signage'
random = np.random.default_rng(612)


def ground_at(u, w):
    p = WALL.at(u, 0, 0)
    n = unit(V(WALL.n[0], 0, WALL.n[2]))
    return V(p[0], PLAZA, p[2]) + n * w


def rock_kits():
    ring = 9
    for k in range(3):
        points, faces = [V(0, 1, 0)], []
        for i in range(1, 5):
            for j in range(ring):
                a, b = math.pi * i / 5, 2 * math.pi * (j + .5 * (i % 2)) / ring
                points.append(V(math.sin(a) * math.cos(b), math.cos(a), math.sin(a) * math.sin(b)))
        points.append(V(0, -1, 0))
        lobes = [(unit(random.normal(0, 1, 3)), random.uniform(.12, .34)) for _ in range(7)]
        points = [p * (1 + sum(d * min(0, .55 - p @ n) for n, d in lobes)) * V(1, .62, .8) for p in points]
        for j in range(ring):
            faces.append([0, 1 + (j + 1) % ring, 1 + j])
            for i in range(3):
                a, b = 1 + i * ring + j, 1 + i * ring + (j + 1) % ring
                c, d = a + ring, b + ring
                faces += ([[a, b, c], [b, d, c]] if i % 2 else [[a, b, d], [a, d, c]])
            faces.append([1 + 3 * ring + j, 1 + 3 * ring + (j + 1) % ring, len(points) - 1])
        part(f'@rock {k}', 'rock').add(points, faces)
    blades('@grass 0', 'grass', 34, .75, .16)
    blades('@grass 1', 'grass', 26, .5, .2)
    shrub()


def blades(kit, material, count, tall, spread):
    for _ in range(count):
        a, reach, height = random.uniform(0, 2 * math.pi), random.uniform(.3, 1) * spread, tall * random.uniform(.55, 1)
        d, side = V(math.cos(a), 0, math.sin(a)), V(-math.sin(a), 0, math.cos(a)) * .006
        root = d * random.uniform(0, .06)
        bend = [root, root + d * reach * .35 + UP * height * .6, root + d * reach + UP * height]
        part(kit, material).add([bend[0] - side, bend[0] + side, bend[1] + side, bend[1] - side, bend[2]], [[0, 1, 2, 3], [3, 2, 4]])


def shrub():
    for _ in range(16):
        d = unit(random.normal(0, 1, 3) * V(1, 0, 1) + UP * random.uniform(.9, 2))
        tip = d * random.uniform(.28, .5)
        tube('@shrub', 'bark', V(0, 0, 0), tip, .006, 4, .003, caps=False)
        for _ in range(7):
            p = d * random.uniform(.12, .5) + random.normal(0, .035, 3)
            u, v = unit(random.normal(0, 1, 3)) * .032, unit(random.normal(0, 1, 3)) * .02
            face('@shrub', 'green', [p - u, p - v, p + u, p + v])


def bed(a, b, outward, width=1.5, density=5.5):
    """Mow kerb, dark soil, stones and grasses along the foot of a glass wall."""
    length = np.linalg.norm(b - a)
    d = (b - a) / length
    slab(PLANTING, 'planting', [a + UP * .03, b + UP * .03, b + outward * width + UP * .03, a + outward * width + UP * .03], .1, UP)
    pieces = max(1, round(length / 1.83))
    for i in range(pieces):
        p, q = a + d * (length * i / pieces + .004), a + d * (length * (i + 1) / pieces - .004)
        chamfered(PLANTING, 'concrete', (p + q) / 2 + outward * (width + .075) + UP * .06, q - p, UP * .24, outward * .15, .015)
    for end, s in ((a, 1), (b, -1)):
        chamfered(PLANTING, 'concrete', end + outward * (width / 2 + .07) + d * s * .075 + UP * .06, d * .15, UP * .24, outward * (width + .1), .015)
    for _ in range(int(length * width * density)):
        p = a + d * random.uniform(.2, length - .2) + outward * random.uniform(.12, width - .05)
        turn, size = random.uniform(0, 6.28), random.lognormal(-2.15, .42)
        place(f'@rock {random.integers(3)}', PLANTING, p + UP * (.03 + size * .22), V(math.cos(turn), 0, math.sin(turn)), scale=min(size, .34))
    for _ in range(int(length * width * 1.25)):
        p = a + d * random.uniform(.25, length - .25) + outward * random.uniform(.25, width - .2) + UP * .03
        turn = random.uniform(0, 6.28)
        kit = ('@grass 0', '@grass 1', '@shrub')[random.choice(3, p=(.35, .35, .3))]
        place(kit, PLANTING, p, V(math.cos(turn), 0, math.sin(turn)), scale=random.uniform(.7, 1.25))


def beds():
    rock_kits()
    out = unit(V(WALL.n[0], 0, WALL.n[2]))
    bed(ground_at(.4, .2), ground_at(BANKS[0] - BANK_HALF - .35, .2), out, 1.2)
    bed(ground_at(BANKS[-1] + BANK_HALF + .35, .2), ground_at(END - 1.5, .2), out, 1.2)
    corner = V(SW_BASE[0], PLAZA, SW_BASE[2])
    d = unit(V(SW_LOW[0] - corner[0], 0, SW_LOW[2] - corner[2]))
    bed(corner + d * 1.6, corner + d * 58, unit(V(-d[2], 0, d[0]) * (1 if d[0] > 0 else -1)), 2.2)
    lobby = [V(-126.6, PLAZA, -18.6), V(-130, PLAZA, -31), V(-137, PLAZA, -47), V(-137.5, PLAZA, -58), V(-129, PLAZA, -66), V(-93, PLAZA, -106)]
    for i, (a, b) in enumerate(zip(lobby, lobby[1:])):
        d = unit(b - a)
        n = np.cross(UP, d)
        n = n if n @ V(-1, 0, -.7) > 0 else -n
        if i == 1:
            gap = (V(-133.9, PLAZA, -39.2) - a) @ d
            bed(a + n * .2 + d * .3, a + n * .2 + d * (gap - 2.9), n, 1.1)
            bed(a + n * .2 + d * (gap + 2.9), b + n * .2 - d * .3, n, 1.1)
        else:
            bed(a + n * .2 + d * .3, b + n * .2 - d * .3, n, 1.3)


def light_pole():
    kit = '@light pole'
    tube(kit, 'concrete', V(0, -.05, 0), V(0, .06, 0), .34, 24)
    chamfered(kit, 'charcoal', V(0, .075, 0), X * .42, Y * .03, Z * .42, .006)
    for a in (-.155, .155):
        for b in (-.155, .155):
            tube(kit, 'chrome', V(a, .06, b), V(a, .17, b), .012, 8)
            tube(kit, 'chrome', V(a, .09, b), V(a, .115, b), .024, 6)
    tube(kit, 'charcoal', V(0, .09, 0), V(0, .2, 0), .16, 24, .115)
    tube(kit, 'charcoal', V(0, .09, 0), V(0, 9.8, 0), .1, 24, .066)
    tube(kit, 'charcoal', V(0, 9.8, 0), V(0, 9.86, 0), .076, 24, .05)
    chamfered(kit, 'charcoal', V(0, .72, .098), X * .1, Y * .24, Z * .014, .004)
    for s in (-1, 1):
        disc(kit, 'chrome', V(0, .72 + s * .1, .107), Z, .006, .004, 8)
    for height, turn in ((9.2, .4), (8.35, 2.2), (7.5, 4.3), (4.3, 3.1)):
        flood(kit, height, turn, .095 - height * .003)


def flood(kit, height, turn, radius):
    d, side = V(math.cos(turn), 0, math.sin(turn)), V(-math.sin(turn), 0, math.cos(turn))
    root = Y * height
    tube(kit, 'charcoal', root - Y * .05, root + Y * .05, radius + .022, 20)
    for s in (-1, 1):
        beam(kit, 'charcoal', root + side * s * .1 + d * radius * .4, root + side * s * .1 + d * .42, .012, .05)
    aim = unit(d - Y * .75)
    center = root + d * .42 - Y * .02
    tube(kit, 'charcoal', center - aim * .16, center + aim * .12, .082, 20, .095)
    for k in range(5):
        disc(kit, 'charcoal', center - aim * (.17 - k * .022), aim, .088, .008, 20)
    tube(kit, 'charcoal', center + aim * .12, center + aim * .2, .102, 20, .106, caps=False)
    disc(kit, 'lamp', center + aim * .125, aim, .09, .006, 20)
    tube(kit, 'chrome', center - side * .115, center + side * .115, .01, 8)


def bollard():
    kit = '@bollard'
    disc(kit, 'chrome', V(0, .006, 0), Y, .155, .014, 28)
    for k in range(4):
        a = k * math.pi / 2 + .4
        disc(kit, 'railing', V(.13 * math.cos(a), .015, .13 * math.sin(a)), Y, .009, .006, 6)
    tube(kit, 'stainless', V(0, 0, 0), V(0, .9, 0), .084, 28)
    tube(kit, 'charcoal', V(0, .72, 0), V(0, .82, 0), .0855, 28)
    tube(kit, 'lamp', V(0, .75, 0), V(0, .785, 0), .0865, 28, caps=False)
    for r0, y0, r1, y1 in ((.084, .9, .078, .922), (.078, .922, .055, .938), (.055, .938, .001, .944)):
        tube(kit, 'stainless', V(0, y0, 0), V(0, y1, 0), r0, 28, r1, caps=False)


def litter_bin():
    kit = '@litter bin'
    tube(kit, 'charcoal', V(0, .03, 0), V(0, .1, 0), .24, 28)
    tube(kit, 'gasket', V(0, .1, 0), V(0, .86, 0), .235, 28)
    for k in range(32):
        a = k * math.pi / 16
        n, side = V(math.cos(a), 0, math.sin(a)), V(-math.sin(a), 0, math.cos(a))
        block(kit, 'charcoal', n * .275 + Y * .47, side * .028, Y * .78, n * .008)
    for y in (.09, .47, .86):
        for k in range(28):
            a, b = 2 * math.pi * k / 28, 2 * math.pi * (k + 1) / 28
            beam(kit, 'charcoal', V(.284 * math.cos(a), y, .284 * math.sin(a)), V(.284 * math.cos(b), y, .284 * math.sin(b)), .01, .05)
    for r0, y0, r1, y1 in ((.3, .88, .3, .92), (.3, .92, .24, .985), (.24, .985, .15, 1.01)):
        tube(kit, 'charcoal', V(0, y0, 0), V(0, y1, 0), r0, 28, r1, caps=y0 == .88)
    tube(kit, 'gasket', V(0, .985, 0), V(0, 1.0, 0), .15, 24)


def bench():
    kit = '@bench'
    for i in range(6):
        chamfered(kit, 'wood', V(0, .447, -.24 + i * .096), X * 2.74, Y * .04, Z * .084, .007)
    for x in (-1.05, 0, 1.05):
        chamfered(kit, 'charcoal', V(x, .418, 0), X * .06, Y * .012, Z * .54, .002)
        for z in (-.2, .2):
            chamfered(kit, 'charcoal', V(x, .21, z), X * .06, Y * .41, Z * .012, .002)
        chamfered(kit, 'charcoal', V(x, .008, 0), X * .1, Y * .016, Z * .5, .004)
        for i in range(6):
            disc(kit, 'chrome', V(x, .468, -.24 + i * .096), Y, .007, .003, 8)
    for x in (-.53, .53):
        path_tube(kit, 'charcoal', [V(x, .42, -.22), V(x, .64, -.22), V(x, .66, -.19), V(x, .66, .19), V(x, .64, .22), V(x, .42, .22)], .012, 10)


def tree_grate():
    kit = '@tree grate'
    for k in range(4):
        d, side = (X, Z) if k % 2 else (Z, X)
        s = 1 if k < 2 else -1
        block(kit, 'charcoal', d * s * .9 + Y * .008, side * 1.85, Y * .03, d * .05)
    for k in range(48):
        a = 2 * math.pi * k / 48
        d = V(math.cos(a), 0, math.sin(a))
        far = .88 / max(abs(d[0]), abs(d[2]))
        beam(kit, 'charcoal', d * .3 + Y * .008, d * far + Y * .008, .034, .02)
    for r in (.3, .6, .86):
        for k in range(32):
            a, b = (2 * math.pi * (k + j) / 32 for j in (0, 1))
            beam(kit, 'charcoal', V(r * math.cos(a), .008, r * math.sin(a)), V(r * math.cos(b), .008, r * math.sin(b)), .03, .022)
    surface(kit, 'planting', [[V(-.9, -.004, -.9), V(-.9, -.004, .9), V(.9, -.004, .9), V(.9, -.004, -.9)]])


def tree(index):
    kit = f'@tree {index}'
    branch = np.random.default_rng(40 + index)
    height = 3.1 + index * .3
    tube(kit, 'bark', V(0, -.02, 0), V(0, .18, 0), .13, 12, .09)
    tube(kit, 'bark', V(0, .18, 0), V(.03, height, .02), .09, 12, .055, caps=False)

    def grow(a, direction, length, radius, depth):
        bend = a + direction * length * .5 + branch.normal(0, .03, 3)
        b = a + direction * length + UP * length * .1
        sides = 8 if depth > 2 else 5 if depth > 1 else 4
        tube(kit, 'bark', a, bend, radius, sides, radius * .82, caps=False)
        tube(kit, 'bark', bend, b, radius * .82, sides, radius * .62, caps=False)
        if depth:
            for k in range(3 if depth < 3 else 2):
                grow(b if k else bend, unit(direction + branch.normal(0, .42, 3) + UP * .15), length * branch.uniform(.6, .82), radius * .56, depth - 1)

    for k in range(6):
        a = k * 2.4 + index
        grow(V(.02, height * (.62 + k * .075), .01), unit(V(math.cos(a), 1.05, math.sin(a))), 1.15 - k * .08, .038, 3)
    grow(V(.03, height, .02), UP, 1.0, .05, 3)


def terrace_set():
    kit = '@terrace set'
    disc(kit, 'charcoal', V(0, .01, 0), Y, .28, .02, 24)
    tube(kit, 'charcoal', V(0, 0, 0), V(0, 1.02, 0), .035, 14)
    chamfered(kit, 'charcoal', V(0, 1.015, 0), X * .4, Y * .02, Z * .05, .004)
    disc(kit, 'wood', V(0, 1.045, 0), Y, .38, .035, 32)
    for k in range(3):
        c = V(.78 * math.cos(k * 2.1), 0, .78 * math.sin(k * 2.1))
        for j in range(4):
            a = j * math.pi / 2 + .78
            tube(kit, 'charcoal', c + V(.2 * math.cos(a), 0, .2 * math.sin(a)), c + V(.13 * math.cos(a), .72, .13 * math.sin(a)), .011, 8)
            b = a + math.pi / 2
            beam(kit, 'charcoal', c + V(.18 * math.cos(a), .25, .18 * math.sin(a)), c + V(.18 * math.cos(b), .25, .18 * math.sin(b)), .014, .014)
        disc(kit, 'wood', c + UP * .74, Y, .18, .035, 24)


def trench():
    """Slot drain in one-metre grate sections set flush in the paving."""
    kit = '@drain grate'
    block(kit, 'gasket', V(0, .002, 0), X * .996, Y * .004, Z * .25)
    for z in (-.125, .125):
        block(kit, 'railing', V(0, .006, z), X * .996, Y * .012, Z * .02)
    for x in (-.488, .488):
        block(kit, 'railing', V(x, .006, 0), X * .02, Y * .012, Z * .25)
    for k in range(27):
        block(kit, 'railing', V(-.468 + k * .036, .005, 0), X * .014, Y * .01, Z * .25)
    for u in np.arange(1.5, 108):
        place(kit, HARDWARE, ground_at(u, 3.4), WALL.u, UP)


def furniture():
    for build_kit in (light_pole, bollard, litter_bin, bench, tree_grate, terrace_set):
        build_kit()
    for index in range(3):
        tree(index)
    for u in np.linspace(4.5, 106, 8):
        place('@light pole', HARDWARE, ground_at(u, 17), V(0, 0, 1))
    for z in np.arange(-78, 112, 24):
        if inside(-176, z, 3.5):
            continue
        place('@light pole', HARDWARE, V(-176, PLAZA, z), V(0, 0, 1))
    for z in np.arange(-68, 86, 1.9):
        place('@bollard', HARDWARE, V(-190, PLAZA, z))
    for i, center in enumerate(BANKS):
        place('@litter bin', HARDWARE, ground_at(center + 6.2 if i < 6 else BANKS[-1] - 6.4, 1.5))
    for z in (-6, 18, 42, 66):
        for w in (0, 3.2):
            place('@bench', HARDWARE, V(-152 + z * .12, PLAZA, z + w), V(.12, 0, 1))
    spots = [(x, z) for z in np.arange(-88, -40, 12) for x in (-160, -172)] + [(-199, z) for z in np.arange(8, 100, 15)]
    for i, (x, z) in enumerate(q for q in spots if not inside(*q, 4)):
        place('@tree grate', PLANTING, V(x, PLAZA, z))
        place(f'@tree {i % 3}', PLANTING, V(x, PLAZA, z), V(math.cos(i * 1.7), 0, math.sin(i * 1.7)), scale=1 + .12 * math.sin(i * 2.3))


def paving_bands():
    """Dark stone bands that carry the pivot-door jambs out across the plaza."""
    lift = UP * .03
    across = unit(ground_at(1, 0) - ground_at(0, 0))
    out = unit(ground_at(0, 1) - ground_at(0, 0))
    strip = lambda a, b, side: slab(SITE, 'terrazzo', [a - side + lift, b - side + lift, b + side + lift, a + side + lift], .05, UP)
    for u in POSTS:
        strip(ground_at(u, 3.9), ground_at(u, 44), across * .3)
    for w in (17, 44):
        strip(ground_at(POSTS[0] - .3, w), ground_at(POSTS[-1] + .3, w), out * .3)


def lower_lawns():
    """Trees and path lights on the lawns that flank the west arrival stair."""
    for i, z in enumerate((-98, -86, -74, -62, -50, -38, 56, 68, 80, 92, 104)):
        turn = i * 2.1
        place(f'@tree {i % 3}', PLANTING, V(-214 + 1.8 * math.sin(i * 1.3), GRADE + .1, z), V(math.cos(turn), 0, math.sin(turn)), scale=1.25 + .16 * math.sin(i * 2.9))
    for z in (-92, -56, 62, 98):
        place('@light pole', HARDWARE, V(-220, GRADE + .1, z), V(0, 0, 1))


def street_side():
    """Trees and lights along the lower walks on the other three sides."""
    index = 0
    for path in ([(-60, -119.5), (30, -117.5), (94, -102), (136, -70)], [(-20, 122), (66, 113.5), (104, 106), (128, 62)]):
        marks = np.r_[0, np.cumsum([math.dist(a, b) for a, b in zip(path, path[1:])])]
        for k, t in enumerate(np.arange(4, marks[-1], 9.5)):
            p = V(np.interp(t, marks, [q[0] for q in path]), GRADE + .06, np.interp(t, marks, [q[1] for q in path]))
            if k % 3 == 2:
                place('@light pole', HARDWARE, p, V(0, 0, 1))
                continue
            index += 1
            place('@tree grate', PLANTING, p)
            place(f'@tree {index % 3}', PLANTING, p, V(math.cos(k * 1.9), 0, math.sin(k * 1.9)), scale=1.05 + .14 * math.sin(k * 2.7))


def flagpoles():
    for i, x in enumerate((-146, -150.5, -155)):
        p = V(x, PLAZA, -74 + i * 1.2)
        tube(HARDWARE, 'concrete', p, p + UP * .12, .55, 28)
        for r0, y0, r1, y1 in ((.22, .12, .2, .16), (.2, .16, .12, .26), (.09, .26, .05, 12), (.05, 12, .03, 12.05)):
            tube(HARDWARE, 'stainless', p + UP * y0, p + UP * y1, r0, 20, r1)
        tube(HARDWARE, 'gauge', p + UP * 12.05, p + UP * 12.13, .03, 14, .075)
        tube(HARDWARE, 'gauge', p + UP * 12.13, p + UP * 12.21, .075, 14, .02)
        tube(HARDWARE, 'white', p + V(.075, 1.2, 0), p + V(.075, 11.95, 0), .004, 5)
        chamfered(HARDWARE, 'chrome', p + V(.09, 1.25, 0), V(.03, 0, 0), UP * .16, V(0, 0, .02), .004)
        flag(p + UP * 11.8, (1, 0, 2)[i])


def flag(p, row):
    wide, tall, columns, rows = 3.05, 1.83, 18, 6
    points, uvs, faces = [], [], []
    for j in range(rows + 1):
        for i in range(columns + 1):
            t = i / columns
            wave = .2 * t * math.sin(t * 7.5 + j * .35 + row) + .06 * math.sin(t * 15 - j * .5)
            points.append(p + V(.06 + t * wide * .9, -j / rows * tall - .32 * t * t, wave + .25 * t))
            uvs.append((t, (row + j / rows) / 3))
    for j in range(rows):
        for i in range(columns):
            k = j * (columns + 1) + i
            faces.append([k, k + columns + 1, k + columns + 2, k + 1])
    part(HARDWARE, 'flags').add(points, faces, uvs)


def pylon():
    """Tapered dark name pylon with a pointed crown, after the west aerial."""
    p = V(-150, PLAZA, -34)
    x, z = unit(V(1, 0, .25)), unit(V(-.25, 0, 1))
    at = lambda a, y, b: p + x * a + UP * y + z * b
    chamfered(ART, 'concrete', at(0, .06, 0), x * 1.5, UP * .24, z * 2.3, .02)
    levels = [(.2, .55, .92), (2.6, .52, .9), (5.0, .49, .88), (7.4, .46, .86)]
    for (y0, a0, b0), (y1, a1, b1) in zip(levels, levels[1:]):
        low = [at(-a0, y0 + .006, -b0), at(a0, y0 + .006, -b0), at(a0, y0 + .006, b0), at(-a0, y0 + .006, b0)]
        high = [at(-a1, y1 - .006, -b1), at(a1, y1 - .006, -b1), at(a1, y1 - .006, b1), at(-a1, y1 - .006, b1)]
        for i in range(4):
            j = (i + 1) % 4
            face(ART, 'charcoal', [low[i], high[i], high[j], low[j]])
    block(ART, 'gasket', at(0, 3.8, 0), x * .86, UP * 7.2, z * 1.66)
    ring = [at(-.46, 7.406, -.86), at(.46, 7.406, -.86), at(.46, 7.406, .86), at(-.46, 7.406, .86)]
    crown = at(0, 8.9, 0)
    for i in range(4):
        face(ART, 'charcoal', [ring[(i + 1) % 4], ring[i], crown])
    for s in (-1, 1):
        frame = Frame(at(s * .5, 0, 0), at(s * .5, 0, 1), at(s * .5 - s * .0125, 1, 0), x * s, at(s * .503, .95, 0))
        turned = lambda u, v, w=0: frame.at(-v + .2, u, w)
        bank_sign(SIGNS, turned, 1.97, 0, .0375, False, .01, .035)
        for lift in (.35, .5):
            block(ART, 'uplight', at(s * .56, lift, 0), x * .01, UP * .012, z * 1.7)


def footings(path, cross, axis):
    """Bolted base plates where the band passes into its plinth."""
    level = PLAZA + .16
    for a, b in zip(path, path[1:]):
        if (a[1] - level) * (b[1] - level) > 0:
            continue
        p = a + (b - a) * (level - a[1]) / (b[1] - a[1])
        chamfered(ART, 'charcoal', p + UP * .012, axis * 1.2, UP * .03, cross * .62, .006)
        for u in (-.5, .5):
            for w in (-.22, .22):
                q = p + axis * u + cross * w + UP * .026
                tube(ART, 'stainless', q, q + UP * .025, .024, 6)


def sculpture():
    """One continuous diminishing band, gold turning to bronze, inferred from the public-domain west aerial."""
    start, axis = V(-158, PLAZA, 28), unit(V(-.1, 0, 1))
    cross = unit(np.cross(axis, UP))
    turns, steps = 5.6, 340
    rings, travel = [], -1.6
    for k in range(steps + 1):
        t = k / steps
        a = t * turns * 2 * math.pi - math.pi / 2 + .5
        radius = 4.1 * (1 - t) ** 1.05 + .75
        travel += (4.3 - 2.6 * t) * turns / steps
        radial = cross * math.cos(a) + UP * math.sin(a)
        center = start + axis * travel + UP * (radius * .74 + .1)
        wide = axis * (.44 - .2 * t) + radial * .1 * math.sin(a * .5)
        p = center + radial * radius
        rings.append([p - wide, p + wide, p + wide - radial * .07, p - wide - radial * .07])
    split = int(steps * .43)
    for name, low, high in (('gold', 0, split), ('bronze', split, steps)):
        points = [q for ring in rings[low:high + 1] for q in ring]
        faces = [[k * 4 + j, k * 4 + (j + 1) % 4, k * 4 + 4 + (j + 1) % 4, k * 4 + 4 + j] for k in range(high - low) for j in range(4)]
        part(ART, name).add(points, [[0, 1, 2, 3], *faces, [len(points) - 1 - j for j in range(4)]])
    footings([sum(ring) / 4 for ring in rings], cross, axis)
    middle = start + axis * 7.4
    half, reach = 6.4, 11.4
    slab(ART, 'paving', [middle + cross * a * half + axis * b * reach + UP * .16 for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))], .3, UP, 'concrete')
    corners = [middle + cross * a * (half - .1) + axis * b * (reach - .1) + UP * .16 for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    for a, b in zip(corners, corners[1:] + corners[:1]):
        railing(HARDWARE, a, b, 1.05, 1.8)
    for k in range(5):
        for s in (-1, 1):
            q = middle + axis * (k * 4.4 - 8.8) + cross * s * 5.4 + UP * .16
            tube(ART, 'railing', q, q + UP * .09, .1, 16)
            disc(ART, 'lamp', q + UP * .092, UP, .08, .006, 16)
    plaque = middle - cross * (half + .5) + axis * 9
    block(ART, 'charcoal', plaque + UP * .45, axis * .1, UP * .9, cross * .1)
    chamfered(ART, 'gauge', plaque + UP * .93, axis * .5, unit(UP + cross) * .32, unit(UP - cross) * .02, .004)


def build():
    beds()
    trench()
    furniture()
    street_side()
    lower_lawns()
    paving_bands()
    flagpoles()
    pylon()
    sculpture()
