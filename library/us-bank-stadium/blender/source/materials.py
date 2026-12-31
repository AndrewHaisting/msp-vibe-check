"""Original procedural textures and the metallic-roughness material library."""
import math
import bpy
import numpy as np

random = np.random.default_rng(32)


def image(name, rgb, data=False):
    height, width = rgb.shape[:2]
    item = bpy.data.images.new(name, width, height, alpha=False)
    if data:
        item.colorspace_settings.name = 'Non-Color'
    rgba = np.ones((height, width, 4), np.float32)
    rgba[..., :3] = np.clip(rgb, 0, 1)
    item.pixels.foreach_set(rgba.ravel())
    item.file_format = 'PNG'
    item.pack()
    return item


def normals(height, strength):
    dx = (np.roll(height, -1, 1) - np.roll(height, 1, 1)) * strength
    dy = (np.roll(height, -1, 0) - np.roll(height, 1, 0)) * strength
    n = np.dstack((-dx, -dy, np.ones_like(height)))
    return n / np.linalg.norm(n, axis=2, keepdims=True) * .5 + .5


def noise(size, octaves=5, first=2):
    total = np.zeros((size, size))
    for octave in range(first, 2 + octaves):
        cells = 2 ** octave
        grid = random.random((cells, cells))
        axis = np.arange(size) * cells / size
        i = axis.astype(int)
        f = axis - i
        f = f * f * (3 - 2 * f)
        a, b = grid[i][:, i], grid[i][:, (i + 1) % cells]
        c, d = grid[(i + 1) % cells][:, i], grid[(i + 1) % cells][:, (i + 1) % cells]
        total += ((a * (1 - f) + b * f) * (1 - f)[:, None] + (c * (1 - f) + d * f) * f[:, None]) / 2 ** (octave - first + 1)
    return total / total.max()


def courses(size, rows, columns, stagger, joint):
    """Joint mask and per-panel value for a running-bond pattern."""
    y, x = np.mgrid[0:size, 0:size] / size
    row = (y * rows).astype(int)
    shifted = (x * columns + row * stagger) % columns
    column = shifted.astype(int)
    fy, fx = y * rows % 1, shifted % 1
    edge = np.minimum(np.minimum(fy, 1 - fy) / rows, np.minimum(fx, 1 - fx) / columns)
    return np.clip(edge / joint, 0, 1), random.random((rows, columns))[row, column], fy


def tint(value, color):
    return value[..., None] * np.array(color)


def pack(rough, metal=0.0):
    """Roughness in green and metalness in blue, as glTF expects."""
    return np.dstack((np.ones_like(rough), rough, np.full_like(rough, metal)))


def streaks(size, stretch):
    """Directional grain running along v."""
    value = noise(size, 6)
    rows = np.arange(size) // stretch
    return .5 * value[rows] + .5 * noise(size, 7)[rows]


def slabs(size, columns, rows, joint):
    y, x = np.mgrid[0:size, 0:size] / size
    fx, fy = x * columns % 1, y * rows % 1
    edge = np.minimum(np.minimum(fx, 1 - fx) / columns, np.minimum(fy, 1 - fy) / rows)
    tone = random.random((rows, columns))[(y * rows).astype(int), (x * columns).astype(int)]
    return edge, np.clip(edge / joint, 0, 1), tone


def textures():
    mottle, grain = noise(1024, 6), streaks(1024, 9)
    zinc = .93 + .13 * (mottle - .5) + .09 * (grain - .5) + .04 * (random.random((1024, 1024)) - .5)
    waves = noise(1024, 3) * 2.2 + mottle * .16
    yield 'zinc', tint(zinc, (.178, .17, .166)), normals(waves, 2.6), pack(.45 + .22 * (mottle - .5) + .1 * (grain - .5), .5)
    size = 2048
    edge, joint, tone = slabs(size, 2, 6, .0009)
    cloud, fine = noise(size, 8, 5), random.random((size, size))
    y, x = np.mgrid[0:size, 0:size]
    broom = np.sin(x * 1.9 + 5 * cloud) * .5 + .5
    worn = np.clip(1 - edge / .012, 0, 1) * noise(size, 8)
    stain = np.clip((noise(size, 7, 4) - .7) * 6, 0, 1) * .07
    spots = (random.random((size, size)) > .99994).astype(float)
    spots = np.clip(sum(np.roll(np.roll(spots, i, 0), j, 1) for i in range(-3, 4) for j in range(-3, 4) if i * i + j * j < 11), 0, 1)
    shade = (.93 + .06 * tone + .12 * (cloud - .5) + .12 * (fine - .5) - .16 * worn - stain) * (.35 + .65 * joint) * (1 - .35 * spots)
    yield 'paving', tint(shade, (.36, .35, .33)), normals(joint * 1.6 + broom * .14 + fine * .2 + cloud * .8, 1.3), pack(.8 + .12 * (cloud - .5) - .2 * stain)
    grain = noise(1024, 7)
    pits = (noise(1024, 7, 8) > .9) * .3
    ties = np.zeros((1024, 1024))
    for i in (256, 768):
        for j in (256, 768):
            yy, xx = np.mgrid[0:1024, 0:1024]
            ties = np.maximum(ties, np.clip(1 - np.abs(np.hypot(yy - i, xx - j) - 0) / 6, 0, 1))
    _, form, tone = slabs(1024, 1, 2, .0015)
    wall = (.88 + .06 * tone + .3 * (grain - .5) - pits * .3 + .05 * (random.random((1024, 1024)) - .5)) * (.6 + .4 * form) * (1 - .5 * ties)
    yield 'concrete', tint(wall, (.42, .41, .39)), normals(grain * 1.4 + form * 1.5 - pits * .5 - ties, 1.2), None
    joint, tone, _ = courses(512, 4, 1, .5, .004)
    yield 'membrane', tint((.94 + .05 * tone + .1 * (noise(512) - .5)) * (.86 + .14 * joint), (.36, .4, .45)), normals(joint, 1.2), None
    fibre = random.random((1024, 1024))
    nap = sum(np.roll(np.roll(fibre, i, 0), j, 1) for i in range(5) for j in range(2)) / 10
    nap = (nap - nap.min()) / (nap.max() - nap.min())
    turf = tint(.6 + .7 * nap + .1 * (noise(1024, 7, 5) - .5), (.15, .285, .095))
    yield 'turf', turf, normals(nap, 1.1), None
    ground = noise(512, 6) * .5 + random.random((512, 512)) * .25 + .4
    yield 'planting', tint(ground, (.2, .19, .1)), normals(ground, 3), None
    tar, stone = noise(1024, 5), noise(1024, 7, 7)
    yield 'asphalt', tint(.82 + .3 * (tar - .5) + .5 * (stone - .5), (.12, .122, .125)), normals(stone * 3, .55), None
    straw, blade = noise(1024, 5, 6), noise(1024, 3, 2)
    y, x = np.mgrid[0:1024, 0:1024]
    mix = np.clip(.3 + 1.1 * (blade - .5) + .9 * (straw - .5), 0, 1)[..., None]
    lawn = (np.array((.105, .12, .045)) * (1 - mix) + np.array((.25, .21, .11)) * mix) * (.78 + .4 * straw[..., None])
    yield 'lawn', lawn, normals(straw * 2, 1), None
    chips = noise(1024, 6, 6)
    color = tint(.92 + .08 * noise(1024, 4), (.27, .26, .245))
    color[chips > .74] = (.47, .455, .425)
    color[chips < .3] = (.13, .125, .13)
    yield 'terrazzo', color, None, None
    yield brick_art()
    y, x = np.mgrid[0:256, 0:256] / 256
    rib = np.abs(np.sin(x * math.pi * 16))
    yield 'mat', tint(.45 + .55 * rib + .3 * (random.random((256, 256)) - .5), (.05, .05, .053)), normals(rib * 2, 2), None
    y, x = np.mgrid[0:512, 0:512] / 512
    rib = np.clip(np.abs((x * 10) % 1 - .5) * 6 - 1, 0, 1)
    lap = np.minimum(np.abs(y - .5), .5)
    yield 'liner', tint((.8 + .2 * rib) * (.75 + .25 * np.clip(lap / .004, 0, 1)) + .05 * (noise(512) - .5), (.36, .355, .35)), normals(rib * 3, 1), None
    peel = noise(512, 8)
    yield 'paint', None, normals(peel, .5), pack(.4 + .16 * (noise(512, 6) - .5), .35)
    brushed = streaks(512, 24).T
    yield 'brushed', tint(.93 + .14 * (brushed - .5), (.68, .68, .66)), normals(brushed, .35), pack(.24 + .22 * brushed, 1.0)
    y, x = np.mgrid[0:512, 0:512] / 32
    cell = np.random.default_rng(5).normal(0, .0042, (2, 16, 16))[:, y.astype(int), x.astype(int)]
    bow = .005
    flat = np.dstack((cell[0] + (x % 1 - .5) * bow, cell[1] + (y % 1 - .5) * bow, np.ones((512, 512))))
    yield 'panes', None, flat / np.linalg.norm(flat, axis=2, keepdims=True) * .5 + .5, None
    yield 'menu', menu_art(), None, None
    yield 'bottles', bottle_art(), None, None
    yield 'flags', flag_art(), None, None
    yield 'screen', screen_art(), None, None
    yield 'ribbon', ribbon_art(), None, None
    timber = veneer()
    yield 'wood', timber, None, None
    yield 'walnut', timber[::2, ::2] * (.42, .38, .4), None, None
    yield 'carpet', chevron_carpet(), None, None
    yield 'polished', polished_floor(), None, None
    yield acoustic_art()
    grain = np.repeat(noise(512, 7, 4)[:1], 512, 0) * .6 + .25 * noise(512, 7, 6)[:1] + .15 * noise(512, 6, 4)
    slat = np.arange(512) * 14 / 512
    groove = 1 - .72 * (slat % 1 < .16)[None, :]
    shade = (.86 + .28 * random.random(14))[slat.astype(int)][None, :]
    yield 'timber', tint((.45 + 1.0 * grain) * groove * shade, (.23, .18, .15)), None, None
    joint, tone, _ = courses(512, 8, 4, .5, .004)
    yield 'tile', tint((.9 + .07 * tone) * (.55 + .45 * joint), (.8, .79, .75)), normals(joint, 1), None
    yield 'weave', woven_carpet(), None, None
    yield 'mosaic', mosaic_tile(), None, None
    yield stone_weave()
    yield 'swirl', swirl_carpet(), None, None
    yield 'plank_floor', plank_floor(), None, None
    yield 'granite', granite(), None, None
    yield 'patch_carpet', patch_carpet(), None, None
    yield 'amber_floor', amber_floor(), None, None
    yield 'arena_screen', arena_screen(), None, None
    yield 'quilt_carpet', quilt_carpet(), None, None
    yield 'grain_print', grain_print(), None, None
    yield 'purple_floor', purple_floor(), None, None
    yield split_stone()
    joint, tone, _ = courses(512, 8, 4, 0, .0022)
    yield 'stack_tile', tint((.95 + .05 * tone) * (.62 + .38 * joint), (.72, .72, .7)), normals(joint, 1.1), None
    smoke = noise(512, 6)
    yield 'ember', np.dstack((.05 + .8 * smoke ** 1.7, .02 + .48 * smoke ** 2.6, .01 + .12 * smoke ** 4)), None, None
    yield 'haze', np.dstack((.08 + .42 * smoke ** 1.6, .02 + .16 * smoke ** 3, .16 + .7 * smoke)), None, None


def brick_art():
    """Commemorative clay pavers, each cut with two or three short lines."""
    joint, tone, _ = courses(1024, 16, 8, .5, .0022)
    cut = np.zeros((1024, 1024))
    chance = np.random.default_rng(2016)
    for row in range(16):
        for column in range(8):
            lines = int(chance.integers(2, 4))
            for line in range(lines):
                count = int(chance.integers(6, 15))
                y0 = row * 64 + 32 + int((line - (lines - 1) / 2) * 15) - 4
                x0 = int((column + .5 - row * .5) * 128) - count * 3
                for k in range(count):
                    if chance.random() < .14:
                        continue
                    glyph = np.kron(chance.random((3, 2)) < .66, np.ones((3, 2)))
                    cut[np.ix_(np.arange(y0, y0 + 9) % 1024, np.arange(x0 + k * 6, x0 + k * 6 + 4) % 1024)] = glyph
    clay = np.array((.36, .175, .12)) * (1 - tone[..., None]) + np.array((.25, .16, .135)) * tone[..., None]
    color = clay * (.85 + .3 * noise(1024, 8, 5) + .1 * (random.random((1024, 1024)) - .5))[..., None]
    color *= (1 - .55 * cut)[..., None]
    color = np.where(joint[..., None] < .6, np.array((.1, .095, .088)), color)
    return 'bricks', color, normals(joint * 1.6 - cut * .8, 1.1), None


def veneer():
    """Quarter-sawn timber with the grain running up the board."""
    y, x = np.mgrid[0:1024, 0:1024] / 1024
    drift = noise(1024, 3)
    figure = np.sin((x * 26 + 1.3 * drift + .25 * np.sin(y * 2 * math.pi)) * 2 * math.pi) * .5 + .5
    pores = random.random((1024, 1024))
    pores = sum(np.roll(pores, i, 0) for i in range(48)) / 48
    pores = (pores - pores.min()) / (pores.max() - pores.min())
    mix = np.clip(.3 + .4 * figure * noise(1024, 7, 6) + .9 * (pores - .5) + .5 * (drift - .5), 0, 1)[..., None]
    return np.array((.3, .162, .083)) * (1 - mix) + np.array((.13, .07, .038)) * mix


def chevron_carpet():
    """Loop-pile carpet tile with staggered broken diagonals in warm greys."""
    y, x = np.mgrid[0:512, 0:512] / 512
    lane = (x * 8).astype(int)
    lean = np.where(lane % 2 == 0, 1, -1)
    bars = ((y + lean * (x * 8 % 1) * .11 + lane * .37) * 6 % 1) < .34
    tone = np.where(bars, .27, .13) * (.8 + .4 * random.random((512, 512)))
    return tint(tone, (1, .96, .93))


def polished_floor():
    """Ground and sealed slab: warm mottling, faint trowel marks, sawn joints."""
    cloud, fine = noise(1024, 6), noise(1024, 7, 5)
    y, x = np.mgrid[0:1024, 0:1024] / 1024
    edge = np.minimum(np.minimum(x, 1 - x), np.minimum(y, 1 - y))
    joint = np.clip(edge / .0016, 0, 1)
    tone = (.84 + .16 * (cloud - .5) + .16 * (fine - .5) + .05 * (random.random((1024, 1024)) - .5)) * (.55 + .45 * joint)
    warm = np.clip(noise(1024, 6, 3), 0, 1)[..., None]
    return tone[..., None] * (np.array((.3, .28, .25)) * (1 - warm) + np.array((.275, .25, .212)) * warm)


def acoustic_art():
    """Draped perforated ceiling panels: overlapping scalloped sheets in running bond."""
    size, rows, columns = 1024, 12, 6
    y, x = np.mgrid[0:size, 0:size] / size
    sag = lambda row: .3 * (2 * ((x * columns + row * .5) % 1) - 1) ** 2
    row = np.floor(y * rows - .3 * (2 * ((x * columns) % 1) - 1) ** 2).astype(int)
    height = np.zeros((size, size))
    shade = np.zeros((size, size))
    tone = np.random.default_rng(31).random((rows + 2, columns))
    for r in range(-1, rows + 1):
        fall = y * rows - r - sag(r)
        inside = (fall >= 0) & (fall < 1.35)
        across = (x * columns + r * .5) % 1
        cell = tone[r % rows, ((x * columns + r * .5) % columns).astype(int)]
        gap = np.clip(np.minimum(across, 1 - across) / .02, 0, 1)
        lip = np.clip(fall / .06, 0, 1) * (.72 + .28 * np.clip(fall / 1.0, 0, 1))
        shade = np.where(inside & (shade == 0), lip * (.55 + .45 * gap) * (.92 + .1 * cell), shade)
        height = np.where(inside & (height == 0), 1.2 - fall * .8, height)
    return 'acoustic', tint(shade, (.5, .485, .455)), normals(height * 2, 1), None


def woven_carpet():
    """Tan loop pile with a small ribbed weave."""
    y, x = np.mgrid[0:512, 0:512] / 512
    rib = np.sin((x * 32 + .6 * np.sin(y * 16 * math.pi)) * 2 * math.pi) * .5 + .5
    return tint(.62 + .3 * rib + .3 * (random.random((512, 512)) - .5), (.33, .225, .135))


def stone_weave():
    """Split-faced stone blocks in a stepped basket weave, alternating polished brown and rough cream."""
    cells, size = 16, 1024
    step = size // cells
    y, x = np.mgrid[0:size, 0:size]
    row, column = y // step, x // step
    chance = np.random.default_rng(7)
    pale = (row + column) % 2 == 0
    pick = chance.random((cells, cells))[row, column]
    brown = np.array((.2, .125, .07)) * (.7 + .7 * pick)[..., None]
    cream = np.array((.5, .4, .28)) * (.72 + .45 * pick)[..., None]
    grain = noise(size, 7, 4)
    color = np.where(pale[..., None], cream, brown) * (.72 + .5 * grain)[..., None]
    inner_x, inner_y = x % step, y % step
    joint = (inner_x < 2) | (inner_y < 2)
    color[joint] = (.05, .036, .026)
    height = np.where(pale, .5 + .5 * grain, .28 * pick) - joint * .4
    return 'stone_weave', color, normals(height * 3, 1), None


def swirl_carpet():
    """Aubergine tiles crossed by loose cream loops, an original pattern in the manner of the club carpet."""
    size = 1024
    chance = np.random.default_rng(51)
    y, x = np.mgrid[0:size, 0:size]
    patch = noise(size, 5, 3) > .5
    color = np.where(patch[..., None], (.15, .03, .07), (.03, .015, .018))
    for _ in range(84):
        cx, cy, r, lean = chance.uniform(0, size), chance.uniform(0, size), chance.uniform(40, 150), chance.uniform(.6, 1.5)
        dx, dy = (x - cx + size / 2) % size - size / 2, ((y - cy + size / 2) % size - size / 2) * lean
        start, sweep = chance.uniform(0, 6.283), chance.uniform(2, 5.4)
        turn = (np.arctan2(dy, dx) - start) % 6.283
        width = 4.5 * np.sin(np.clip(turn / sweep, 0, 1) * 3.1416) + 1.2
        line = (np.abs(np.hypot(dx, dy) - r - 9 * np.sin(turn * 1.5)) < width) & (turn < sweep) & (random.random((size, size)) > .12)
        color[line] = (.6, .47, .33) if chance.random() < .72 else (.27, .06, .11)
    return color * (.78 + .44 * random.random((size, size)))[..., None]


def patch_carpet():
    """Sharp-edged patches of plum, charcoal and ribbed ochre, an original pattern in the manner of the street-level club."""
    size, count = 1024, 150
    chance = np.random.default_rng(100)
    y, x = np.mgrid[0:size, 0:size] / size
    nearest, owner = np.full((size, size), 9.0), np.zeros((size, size), int)
    for k in range(count):
        cx, cy = chance.random(2)
        dx, dy = (x - cx + .5) % 1 - .5, (y - cy + .5) % 1 - .5
        reach = np.maximum.reduce((np.abs(dx + .45 * dy) * 1.2, np.abs(dy - .35 * dx), (dx - dy) * .9))
        closer = reach < nearest
        nearest[closer], owner[closer] = reach[closer], k
    kind = chance.choice(4, count, p=(.34, .24, .28, .14))[owner]
    lean = chance.integers(0, 3, count)[owner]
    line = np.choose(lean, (x * 128, y * 128, (x + y) * 96)) % 1 < .5
    base = np.array(((.06, .018, .062), (.026, .018, .026), (.07, .032, .04), (.11, .058, .022)))[kind]
    rib = np.array(((.1, .034, .1), (.05, .032, .044), (.36, .2, .07), (.46, .28, .1)))[kind]
    color = np.where((line & (random.random((size, size)) > .1))[..., None], rib, base)
    return color * (.74 + .5 * random.random((size, size)))[..., None]


def quilt_carpet():
    """Loose quilt of purple, amber, coral and cream blocks with hand-drawn rings, an original pattern in the manner of Club Purple."""
    size, cells = 1024, 8
    chance = np.random.default_rng(71)
    y, x = np.mgrid[0:size, 0:size] / size
    wave = .018 * np.sin(x * 12.566 + 2 * np.sin(y * 6.283)) + .012 * np.sin(y * 18.85)
    drift = .016 * np.sin(y * 12.566 + 1.7 * np.sin(x * 6.283))
    u, v = ((x + drift) % 1) * cells, ((y + wave) % 1) * cells
    i, j = u.astype(int) % cells, v.astype(int) % cells
    fu, fv = u % 1 - .5, v % 1 - .5
    tones = np.array(((.42, .16, .5), (.8, .53, .13), (.72, .4, .27), (.78, .7, .6), (.27, .15, .17), (.34, .1, .42)))
    outer, inner, core = (chance.integers(0, len(tones), (cells, cells))[j, i] for _ in range(3))
    kind = chance.random((cells, cells))[j, i]
    round_, square = np.hypot(fu * 1.15, fv), np.maximum(np.abs(fu), np.abs(fv) * 1.2)
    reach = np.where(kind < .6, round_, square) + .03 * np.sin(np.arctan2(fv, fu) * 3 + kind * 9)
    color = np.where((reach < .36)[..., None], tones[inner], tones[outer])
    color = np.where((np.abs(reach - .29) < .035)[..., None], (.17, .1, .12), color)
    color = np.where((reach < .15)[..., None], tones[core], color)
    comb = (np.sin(x * 804) > .1) & (kind > .45)
    color = np.where((comb & (reach > .36))[..., None], color * .72, color)
    return color * (.8 + .35 * random.random((size, size)))[..., None]


def grain_print():
    """Oversized grey wood grain printed on boards laid at a slant."""
    size = 1024
    y, x = np.mgrid[0:size, 0:size] / size
    lane = (x + y) * 6
    board = lane.astype(int) % 6
    along = (x - y) + np.array((.1, .55, .3, .8, .02, .67))[board]
    across = lane % 1 - .5
    knot = np.hypot(((along * 2) % 1 - .5) * 2.4, across * 1.5)
    rings = np.sin(knot * 46 + 3 * noise(size, 5)) * .5 + .5
    shade = (.2 + .5 * rings) * np.array((1, .72, 1.25, .85, 1.1, .6))[board]
    shade = np.where(np.abs(across) > .485, .05, shade)
    return tint(np.clip(shade, 0, 1), (.82, .82, .85))


def purple_floor():
    """Flecked purple sheet flooring."""
    size = 512
    fleck = random.random((size, size))
    color = np.zeros((size, size, 3)) + np.array((.25, .125, .31))
    color[fleck > .93] = (.5, .32, .56)
    color[fleck < .06] = (.2, .09, .24)
    return color


def amber_floor():
    """Poured metallic floor in marbled amber."""
    size = 1024
    y, x = np.mgrid[0:size, 0:size] / size * 2 * math.pi
    broad, fine = noise(size, 5), noise(size, 7, 4)
    veil = .5 + .5 * np.sin(np.sin(x) * 2.2 + np.cos(y * 2) * 1.6 + broad * 13 + fine * 4)
    mix = np.clip(.25 + .75 * veil * (.6 + .7 * fine), 0, 1)[..., None]
    return np.array((.36, .2, .06)) * (1 - mix) + np.array((.58, .37, .1)) * mix


def arena_screen():
    """Two-up match graphic: a plain field seen from above and a violet card, under a pale band."""
    height, width = 512, 1408
    y, x = np.mgrid[0:height, 0:width]
    u, v = x / width, y / height
    color = np.zeros((height, width, 3)) + np.array((.34, .37, .36))
    field = (u > .045) & (u < .5) & (v > .07) & (v < .84)
    depth = (v - .07) / .77
    across = (u - .27) * (1.7 + depth * 1.1)
    turf = np.array((.09, .3, .08)) * (.9 + .16 * ((across * 9).astype(int) % 2))[..., None]
    lines = (np.abs((across * 9) % 1 - .5) < .03) | (np.abs(depth - .06) < .012) | (np.abs(depth - .94) < .01)
    turf = np.where(lines[..., None], (.85, .87, .85), turf)
    turf = np.where(((np.abs(across) > .36) & (depth > .06) & (depth < .94))[..., None], (.2, .07, .42), turf)
    color = np.where(field[..., None], turf, color)
    card = (u > .515) & (u < .955) & (v > .07) & (v < .84)
    beam = np.clip(1 - np.abs((u - .72) * 3 - (v - .4) * .8), 0, 1)
    violet = np.array((.2, .07, .5)) * (.35 + 1.1 * beam)[..., None]
    violet = np.where((np.abs((u * 9 + v * 2.4) % 1 - .5) < .05)[..., None], violet * 1.6, violet)
    violet = np.where((np.abs(v - .2 - .02 * np.sin(u * 40)) < .012)[..., None], (1, .72, .15), violet)
    return np.where(card[..., None], violet, color)


def split_stone():
    """Dark split-face strips laid in thin uneven courses."""
    size = 1024
    joint, tone, height = courses(size, 26, 5, .37, .0012)
    rough = noise(size, 7, 4)
    shade = (.5 + .7 * tone) * (.6 + .6 * rough) * (.3 + .7 * joint)
    return 'split_stone', tint(shade, (.17, .165, .17)), normals((tone * .8 + rough * .7) * joint * 3, 1.3), None


def plank_floor():
    """Pale limed oak boards."""
    size = 1024
    y, x = np.mgrid[0:size, 0:size]
    board = y // 128
    offset = (np.arange(8) * 379 % size)[board]
    piece = ((x + offset) % size) // 512
    tone = np.random.default_rng(9).random((8, 2))[board, piece]
    grain = np.repeat(noise(size, 7, 2)[:, ::16], 16, 1)[:, :size]
    joint = (y % 128 < 2) | ((x + offset) % 512 < 2)
    return tint((.74 + .3 * tone) * (.82 + .3 * grain) * (1 - .55 * joint), (.52, .44, .34))


def mosaic_tile():
    """Small glass tiles in browns, bronze and copper with dark grout."""
    cells = 24
    y, x = np.mgrid[0:768, 0:768]
    palette = np.array(((.13, .06, .03), (.24, .12, .055), (.37, .2, .09), (.46, .29, .15), (.2, .13, .1), (.07, .04, .03)))
    choice = np.random.default_rng(16).choice(6, (cells, cells), p=(.22, .24, .2, .1, .14, .1))
    color = palette[choice[y // 32, x // 32]] * (.9 + .25 * (1 - (x % 32) / 32))[..., None]
    color[(y % 32 < 2) | (x % 32 < 2)] = (.05, .042, .036)
    return color


def granite():
    """Dark polished stone with brown and pale mineral flecks."""
    coarse, fine = noise(512, 6, 5), noise(512, 7, 6)
    color = tint(.6 + .5 * coarse, (.085, .07, .064))
    color[fine > .73] = (.3, .22, .17)
    color[coarse > .84] = (.4, .36, .32)
    return color


def flag_art():
    """National, state and club-coloured flags stacked in one atlas."""
    y, x = np.mgrid[0:192, 0:320]
    nation = np.where((y * 13 // 192 % 2 == 0)[..., None], (.5, .02, .05), (.86, .86, .84))
    canton = (y < 104) & (x < 128)
    nation[canton] = (.02, .04, .16)
    for row in range(9):
        for column in range(11):
            if (row + column) % 2 == 0:
                nation[np.hypot(y - 104 * (row + 1) / 10, x - 128 * (column + 1) / 12) < 3.4] = (.86, .86, .84)
    state = np.full((192, 320, 3), (.25, .55, .75))
    state[x < 130 - np.abs(y - 96) * .55 + 20] = (.008, .03, .12)
    turn = np.arctan2(y - 96, x - 60)
    state[np.hypot(y - 96, x - 60) < 24 / np.cos((turn + math.pi / 8) % (math.pi / 4) - math.pi / 8) * (.72 + .28 * np.abs(np.cos(4 * turn)))] = (.9, .9, .88)
    club = np.full((192, 320, 3), (.07, .015, .19))
    club[(y < 14) | (y > 178)] = (.9, .5, .04)
    return np.concatenate((nation, state, club))


def menu_art():
    """Three generic menu boards: a heading rule, item lines and price ticks."""
    chance = np.random.default_rng(77)
    board = np.full((256, 768, 3), (.012, .011, .02))
    for k, heading in enumerate(((.95, .6, .08), (.5, .2, .95), (.95, .6, .08))):
        x = k * 256 + 14
        board[222:234, x:x + 120] = heading
        board[212:214, x:x + 228] = (.5, .48, .45)
        for row in range(7):
            y = 188 - row * 25
            at = x
            for _ in range(chance.integers(2, 4)):
                word = int(chance.integers(18, 46))
                glyphs = (np.arange(word) % 7 < 5)
                board[y:y + 9, at:at + word][:, glyphs] = (.82, .8, .74)
                at += word + 7
            board[y - 7:y - 4, x:x + int(chance.integers(60, 130))] = (.22, .21, .2)
            board[y:y + 9, x + 200:x + 222][:, np.arange(22) % 7 < 5] = heading
    return board


def bottle_art():
    y, x = np.mgrid[0:256, 0:256] / 256
    cell, shelf = (x * 14).astype(int), (y * 5).astype(int)
    tones = np.random.default_rng(9).choice(6, (5, 14))
    palette = np.array(((.5, .08, .05), (.75, .5, .08), (.08, .25, .5), (.1, .35, .12), (.55, .55, .52), (.3, .08, .45)))
    fx, fy = x * 14 % 1 - .5, y * 5 % 1
    half = np.where(fy < .52, .36, np.where(fy < .66, .36 - (fy - .52) * 1.5, .14))
    color = palette[tones[shelf, np.minimum(cell, 13)]] * (.55 + .9 * np.clip(.4 - np.abs(fx + .1), 0, 1))[..., None]
    color[(fy > .2) & (fy < .4)] *= 1.7
    color[(np.abs(fx) > half) | (fy > .8)] = (.12, .13, .14)
    color[fy < .05] = (.6, .62, .62)
    return color


def screen_art():
    y, x = np.mgrid[0:1024, 0:2048] / 1024
    sweep = np.abs(((x * 1.3 + y * .8) * 3) % 2 - 1)
    beam = np.clip(1 - np.abs(x - 1 - .35 * (y - .5)) * 1.4, 0, 1)
    color = tint(.16 + .3 * beam + .12 * sweep, (.52, .2, 1))
    for offset in (.06, .1):
        cover = np.clip((.0095 - np.abs(y - offset - .02 * np.sin(x * 9))) * 1024 + .5, 0, 1)[..., None]
        color = color * (1 - cover) + np.array((1, .74, .16)) * cover
    dots = ((x * 256 % 1 > .86) | (y * 128 % 1 > .9))
    return np.where(dots[..., None], color * .72, color)


def ribbon_art():
    y, x = np.mgrid[0:64, 0:1024] / 64
    color = tint(np.full_like(x, .5) + .2 * np.sin(x * 2.36), (.36, .1, .72))
    color[np.abs((x + np.abs(y - .5)) % 4 - 2) < .12] = (1, .73, .15)
    color[(y < .07) | (y > .93)] = (.95, .85, .6)
    return color


LIBRARY = {
    'zinc': dict(map='zinc', metal=.35, rough=.48),
    'trim': dict(color=(.042, .04, .038), metal=.3, rough=.5),
    'subwall': dict(color=(.03, .029, .028), metal=0, rough=.85),
    'liner': dict(map='liner', metal=.1, rough=.6),
    'soffit': dict(color=(.075, .072, .07), metal=.3, rough=.6),
    'copper': dict(color=(.22, .095, .055), metal=.65, rough=.42),
    'stripe': dict(color=(.74, .75, .74), metal=0, rough=.4),
    'mullion': dict(color=(.36, .355, .335), metal=.45, rough=.4),
    'transom': dict(color=(.12, .14, .145), metal=.7, rough=.4),
    'portal': dict(color=(.37, .368, .35), metal=.35, rough=.4, normal='paint'),
    'door_metal': dict(color=(.4, .395, .37), metal=.6, rough=.34, normal='paint'),
    'stainless': dict(map='brushed', metal=1, rough=.25),
    'chrome': dict(color=(.75, .75, .74), metal=1, rough=.14),
    'gauge': dict(color=(.62, .5, .2), metal=.8, rough=.35),
    'gasket': dict(color=(.018, .018, .02), metal=0, rough=.75),
    'steel': dict(color=(.42, .435, .43), metal=.1, rough=.5),
    'deck': dict(color=(.045, .05, .057), metal=.2, rough=.75),
    'glass_west': dict(color=(.01, .025, .031), metal=0, rough=.1, alpha=.7, specular=.16, normal='panes'),
    'glass_side': dict(color=(.017, .042, .05), metal=0, rough=.09, alpha=.6, specular=.45, normal='panes'),
    'glass_door': dict(color=(.05, .08, .085), metal=0, rough=.04, alpha=.32),
    'glass_clear': dict(color=(.1, .15, .16), metal=0, rough=.08, alpha=.24),
    'etfe': dict(color=(.09, .18, .295), metal=0, rough=.24, alpha=.84),
    'membrane': dict(map='membrane', metal=0, rough=.62),
    'wordmark': dict(color=(.024, .031, .041), metal=0, rough=.85, specular=.3),
    'day_dark': dict(color=(.035, .034, .036), metal=0, rough=.45, glow=((1, .97, .9), .6)),
    'white': dict(color=(.9, .89, .85), metal=0, rough=.42, glow=((1, .97, .9), .6)),
    'gold_letters': dict(color=(.95, .56, .07), metal=.1, rough=.4, glow=((1, .56, .08), 1.3)),
    'purple_letters': dict(color=(.19, .06, .36), metal=.1, rough=.4, glow=((.42, .1, .95), 1.4)),
    'screen': dict(map='screen', metal=0, rough=.62, glow=('screen', 1.7)),
    'ribbon': dict(map='ribbon', metal=0, rough=.4, glow=('ribbon', 1.05)),
    'lamp': dict(color=(.95, .93, .88), metal=0, rough=.4, glow=((1, .86, .66), 1.9)),
    'cove': dict(color=(.9, .82, .7), metal=0, rough=.6, glow=((1, .66, .34), 1)),
    'luminous': dict(color=(.5, .47, .42), metal=0, rough=.7, glow=((1, .7, .4), .6)),
    'uplight': dict(color=(.5, .4, .8), metal=0, rough=.5, glow=((.36, .08, 1), 1.7)),
    'concrete': dict(map='concrete', metal=0, rough=.84),
    'paving': dict(map='paving', metal=0, rough=.8),
    'tread': dict(color=(.15, .15, .155), metal=0, rough=.86),
    'aisle': dict(color=(.29, .285, .27), metal=0, rough=.8),
    'interior': dict(color=(.24, .225, .21), metal=0, rough=.75),
    'plaster': dict(color=(.5, .48, .45), metal=0, rough=.8),
    'terrazzo': dict(map='terrazzo', metal=0, rough=.72),
    'mat': dict(map='mat', metal=0, rough=.95),
    'rock': dict(color=(.075, .073, .072), metal=0, rough=.8),
    'grass': dict(color=(.3, .235, .12), metal=0, rough=.95),
    'green': dict(color=(.045, .075, .035), metal=0, rough=.9),
    'flags': dict(map='flags', metal=0, rough=.85),
    'charcoal': dict(color=(.032, .033, .036), metal=.5, rough=.42),
    'gold_paint': dict(color=(.72, .4, .05), metal=.2, rough=.4),
    'white_plain': dict(color=(.8, .79, .76), metal=0, rough=.55),
    'bricks': dict(map='bricks', metal=0, rough=.82),
    'galvanized': dict(color=(.36, .37, .38), metal=.55, rough=.42),
    'plank': dict(color=(.2, .115, .06), metal=0, rough=.7),
    'nosing': dict(color=(.1, .1, .105), metal=0, rough=.9),
    'cooler': dict(color=(.75, .2, .02), metal=0, rough=.45),
    'banner': dict(color=(.085, .022, .2), metal=0, rough=.8),
    'slate': dict(color=(.06, .062, .068), metal=.1, rough=.45),
    'solid_surface': dict(color=(.62, .6, .56), metal=0, rough=.25),
    'menu': dict(map='menu', metal=0, rough=.3, glow=('menu', 1.1)),
    'chilled': dict(map='bottles', metal=0, rough=.35, glow=('bottles', .75)),
    'panel_light': dict(color=(.9, .89, .86), metal=0, rough=.6, glow=((1, .9, .76), 2)),
    'bark': dict(color=(.13, .105, .085), metal=0, rough=.9),
    'wood': dict(map='wood', metal=0, rough=.55),
    'polished': dict(map='polished', metal=0, rough=.6),
    'weave': dict(map='weave', metal=0, rough=.95),
    'tan': dict(color=(.5, .4, .29), metal=0, rough=.8),
    'walnut': dict(map='walnut', metal=0, rough=.4),
    'carpet': dict(map='carpet', metal=0, rough=.95),
    'mosaic': dict(map='mosaic', metal=0, rough=.22),
    'stone_weave': dict(map='stone_weave', metal=0, rough=.5),
    'swirl': dict(map='swirl', metal=0, rough=.95),
    'plank_floor': dict(map='plank_floor', metal=0, rough=.42),
    'cedar': dict(color=(.27, .125, .06), metal=0, rough=.5),
    'tan_plaster': dict(color=(.5, .4, .29), metal=0, rough=.85),
    'cream_stone': dict(color=(.55, .47, .37), metal=0, rough=.14),
    'plum_leather': dict(color=(.075, .036, .042), metal=0, rough=.36),
    'plum_seam': dict(color=(.05, .025, .03), metal=0, rough=.6),
    'gold_leather': dict(color=(.235, .13, .045), metal=0, rough=.34),
    'violet_glow': dict(color=(.5, .2, .85), metal=0, rough=.5, glow=((.5, .16, 1), 1.8)),
    'shade_glow': dict(color=(.9, .86, .78), metal=0, rough=.8, glow=((1, .86, .66), .8)),
    'flame': dict(color=(1, .45, .1), metal=0, rough=.6, glow=((1, .36, .06), 4)),
    'granite': dict(map='granite', metal=0, rough=.16),
    'patch_carpet': dict(map='patch_carpet', metal=0, rough=.95),
    'amber_floor': dict(map='amber_floor', metal=0, rough=.24),
    'arena_screen': dict(map='arena_screen', metal=0, rough=.6, glow=('arena_screen', 1.3)),
    'split_stone': dict(map='split_stone', metal=0, rough=.7),
    'ember': dict(map='ember', metal=0, rough=.12, glow=('ember', .25)),
    'haze': dict(map='haze', metal=0, rough=.12, glow=('haze', .25)),
    'baffle': dict(color=(.4, .38, .365), metal=0, rough=.85),
    'baffle_violet': dict(color=(.3, .17, .52), metal=0, rough=.85, glow=((.24, .03, .85), .42)),
    'grill_red': dict(color=(.55, .022, .02), metal=0, rough=.4, glow=((1, .03, .02), .35)),
    'grill_white': dict(color=(.85, .85, .86), metal=0, rough=.4, glow=((1, .98, .95), .8)),
    'stack_tile': dict(map='stack_tile', metal=0, rough=.2),
    'quilt_carpet': dict(map='quilt_carpet', metal=0, rough=.95),
    'grain_print': dict(map='grain_print', metal=0, rough=.4),
    'purple_floor': dict(map='purple_floor', metal=0, rough=.5),
    'purple_paint': dict(color=(.045, .018, .13), metal=0, rough=.5),
    'pale_timber': dict(color=(.56, .5, .41), metal=0, rough=.6),
    'violet_fabric': dict(color=(.1, .03, .27), metal=0, rough=.9),
    'aluminium': dict(color=(.5, .51, .52), metal=.6, rough=.35),
    'gloss_black': dict(color=(.014, .014, .016), metal=0, rough=.12),
    'rust_leather': dict(color=(.2, .08, .036), metal=0, rough=.36),
    'umber_leather': dict(color=(.05, .03, .024), metal=0, rough=.32),
    'copper_glow': dict(color=(.9, .55, .4), metal=0, rough=.5, glow=((1, .5, .3), 1.6)),
    'copper_haze': dict(color=(.1, .066, .06), metal=0, rough=.5, glow=((.5, .2, .1), .12)),
    'ink_wall': dict(color=(.013, .012, .017), metal=0, rough=.55),
    'pale_floor': dict(color=(.3, .275, .24), metal=0, rough=.3),
    'white_gloss': dict(color=(.66, .66, .67), metal=0, rough=.16),
    'club_gold': dict(color=(.72, .4, .035), metal=0, rough=.2),
    'panel_violet': dict(color=(.12, .035, .3), metal=0, rough=.2),
    'aubergine': dict(color=(.05, .022, .085), metal=0, rough=.6),
    'ochre': dict(color=(.29, .165, .055), metal=0, rough=.75),
    'magenta_glow': dict(color=(.8, .2, .8), metal=0, rough=.5, glow=((.85, .1, 1), 2.4)),
    'magenta_wash': dict(color=(.4, .12, .4), metal=0, rough=.8, glow=((.6, .05, .75), .55)),
    'rose_glow': dict(color=(.75, .3, .45), metal=0, rough=.5, glow=((.9, .25, .5), .7)),
    'corrugated': dict(color=(.4, .4, .4), metal=.95, rough=.3),
    'brushed_door': dict(color=(.42, .42, .42), metal=.8, rough=.34),
    'bar_glow': dict(color=(.75, .72, .75), metal=0, rough=.4, glow=((.9, .62, 1), .55)),
    'leather': dict(color=(.022, .021, .022), metal=0, rough=.42),
    'white_steel': dict(color=(.66, .67, .67), metal=.1, rough=.45),
    'gold_mark': dict(color=(.86, .56, .03), metal=0, rough=.6),
    'purple_mark': dict(color=(.12, .035, .3), metal=0, rough=.6),
    'ceiling': dict(color=(.045, .045, .048), metal=0, rough=.9),
    'light_bar': dict(color=(.95, .95, .93), metal=0, rough=.5, glow=((1, .97, .92), 2.6)),
    'globe': dict(color=(.95, .88, .76), metal=0, rough=.2, glow=((1, .8, .52), .75)),
    'picture': dict(color=(.62, .6, .56), metal=0, rough=.3),
    'acoustic': dict(map='acoustic', metal=0, rough=.85),
    'soffit_concrete': dict(color=(.56, .545, .51), metal=0, rough=.9),
    'timber': dict(map='timber', metal=0, rough=.5),
    'tile': dict(map='tile', metal=0, rough=.22),
    'taupe': dict(color=(.3, .28, .25), metal=0, rough=.62),
    'purple_print': dict(color=(.085, .03, .235), metal=0, rough=.6),
    'panel_purple': dict(color=(.2, .06, .5), metal=0, rough=.5, glow=((.4, .14, .95), .9)),
    'panel_blue': dict(color=(.018, .045, .24), metal=0, rough=.6),
    'panel_grey': dict(color=(.45, .45, .44), metal=0, rough=.65),
    'bank_red': dict(color=(.62, .02, .035), metal=0, rough=.45, glow=((.9, .03, .05), .5)),
    'sign_face': dict(color=(.52, .52, .5), metal=.1, rough=.45),
    'sign_ink': dict(color=(.035, .035, .045), metal=0, rough=.6),
    'sign_glow': dict(color=(.93, .88, .68), metal=0, rough=.45, glow=((1, .86, .58), 1.1)),
    'sign_red': dict(color=(.5, .03, .025), metal=0, rough=.45),
    'halo': dict(color=(.85, .9, .9), metal=0, rough=.6, glow=((.85, 1, .97), 1.5)),
    'exit_green': dict(color=(.1, .8, .25), metal=0, rough=.5, glow=((.1, 1, .25), 1.6)),
    'coupling': dict(color=(.42, .06, .03), metal=.2, rough=.5),
    'toe_blue': dict(color=(.02, .024, .045), metal=0, rough=.5),
    'glass_dark': dict(color=(.012, .015, .018), metal=0, rough=.08),
    'turf': dict(map='turf', metal=0, rough=.95),
    'border': dict(color=(.034, .011, .085), metal=0, rough=.95),
    'paint': dict(color=(.93, .93, .9), metal=0, rough=.9),
    'paint_gold': dict(color=(.9, .56, .06), metal=0, rough=.9),
    'planting': dict(map='planting', metal=0, rough=1),
    'lawn': dict(map='lawn', metal=0, rough=1),
    'asphalt': dict(map='asphalt', metal=0, rough=.95),
    'gold': dict(color=(.93, .58, .1), metal=.35, rough=.27),
    'bronze': dict(color=(.06, .05, .05), metal=.6, rough=.35),
    'railing': dict(color=(.2, .21, .22), metal=.8, rough=.35),
    'seat': dict(color=(.1, .052, .25), metal=0, rough=.5),
    'seat_metal': dict(color=(.05, .05, .055), metal=.4, rough=.5),
    'seat_club': dict(color=(.022, .022, .026), metal=0, rough=.5),
}
TEXTURED = {name for name, spec in LIBRARY.items() if 'map' in spec or 'normal' in spec}
TILES = {'zinc': 4.8, 'liner': 3, 'paving': 9.144, 'terrazzo': 1.0, 'mat': .32, 'portal': 1.2, 'door_metal': .8, 'stainless': .6, 'concrete': 5, 'membrane': 12, 'turf': 4, 'bricks': 1.6, 'wood': 1.6, 'carpet': 2.4, 'polished': 6.1, 'weave': 1.2, 'walnut': 1.6, 'mosaic': .6, 'granite': .9, 'stone_weave': 1.6, 'swirl': 2.8, 'plank_floor': 1.6, 'patch_carpet': 4.2, 'amber_floor': 5.5, 'split_stone': 1.6, 'quilt_carpet': 4.4, 'grain_print': 2.6, 'purple_floor': 1.1, 'stack_tile': 1.2, 'arena_screen': 1, 'ember': 3, 'haze': 3, 'planting': 3, 'lawn': 7, 'asphalt': 6, 'ribbon': 1.0, 'acoustic': 7.3, 'tile': .6, 'timber': 1.2}


def occlusion_slot(tree, ramp):
    """Connect the UV1 ramp to the glTF occlusion input."""
    group = bpy.data.node_groups.get('glTF Material Output')
    if not group:
        group = bpy.data.node_groups.new('glTF Material Output', 'ShaderNodeTree')
        group.interface.new_socket('Occlusion', in_out='INPUT', socket_type='NodeSocketFloat')
    output = tree.nodes.new('ShaderNodeGroup')
    output.node_tree = group
    texture = tree.nodes.new('ShaderNodeTexImage')
    texture.image, texture.extension = ramp, 'EXTEND'
    coordinate = tree.nodes.new('ShaderNodeUVMap')
    coordinate.uv_map = 'Occlusion'
    tree.links.new(coordinate.outputs['UV'], texture.inputs['Vector'])
    tree.links.new(texture.outputs['Color'], output.inputs['Occlusion'])


def build():
    ramp = image('occlusion_ramp', np.tile(np.linspace(0, 1, 64)[None, :, None], (4, 1, 3)), True)
    images = {}
    for name, color, normal, surface in textures():
        images[name] = (color is not None and image(name + '_color', color),
                        normal is not None and image(name + '_normal', normal, True),
                        surface is not None and image(name + '_surface', surface, True))
    result = {}
    for name, spec in LIBRARY.items():
        material = bpy.data.materials.new(name)
        tree = material.node_tree
        shader = tree.nodes.get('Principled BSDF')
        inputs = shader.inputs

        def sample(source):
            node = tree.nodes.new('ShaderNodeTexImage')
            node.image = source
            return node.outputs['Color']

        source = images.get(spec.get('normal', spec.get('map')), (None, None, None))
        if 'map' in spec:
            tree.links.new(sample(images[spec['map']][0]), inputs['Base Color'])
        else:
            inputs['Base Color'].default_value = (*spec['color'], 1)
        bumps, finish = source[1:]
        if bumps:
            node = tree.nodes.new('ShaderNodeNormalMap')
            tree.links.new(sample(bumps), node.inputs['Color'])
            tree.links.new(node.outputs['Normal'], inputs['Normal'])
        inputs['Metallic'].default_value = spec['metal']
        inputs['Roughness'].default_value = spec['rough']
        if finish:
            split = tree.nodes.new('ShaderNodeSeparateColor')
            tree.links.new(sample(finish), split.inputs['Color'])
            tree.links.new(split.outputs['Green'], inputs['Roughness'])
            tree.links.new(split.outputs['Blue'], inputs['Metallic'])
        if 'specular' in spec:
            inputs['Specular IOR Level'].default_value = spec['specular'] / 2
        if 'alpha' in spec:
            inputs['Alpha'].default_value = spec['alpha']
            material.surface_render_method = 'BLENDED'
        if 'glow' in spec:
            tone, strength = spec['glow']
            inputs['Emission Strength'].default_value = strength
            if isinstance(tone, str):
                tree.links.new(sample(images[tone][0]), inputs['Emission Color'])
            else:
                inputs['Emission Color'].default_value = (*tone, 1)
        if 'alpha' not in spec:
            occlusion_slot(tree, ramp)
        material.use_backface_culling = False
        result[name] = material
    return result
