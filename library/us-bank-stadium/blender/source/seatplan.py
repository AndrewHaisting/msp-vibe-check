"""Plan geometry of the seating bowl, measured from the published concourse level plans.

The reference curve is the faceted front edge of the club deck. Offsets are metres from the field
wall, so the club deck front lies at an offset of 31.
"""
import math
import numpy as np

CLUB_OFFSET = 31.0
SIDE = [(6.48, 69.47), (19.44, 68.96), (32.34, 67.89), (45.2, 66.26), (58.94, 63.96), (64.86, 62.33), (71.3, 59.36),
        (77.18, 55.39), (82.33, 50.5), (86.62, 44.86), (89.95, 38.58)]
END = [(92.3, 31.6), (93.35, 26.5), (94.25, 12.97)]
SOUTH_SHIFT = .29


def outline():
    """Clockwise in plan from due east, through south, west and north."""
    quarter = [(x, z) for x, z in [*SIDE, *END]]
    south = lambda z: z + SOUTH_SHIFT * min(1, max(0, (z - 58) / 6))
    points = [(94.5, 0)]
    points += [(x, south(z)) for x, z in quarter[::-1]] + [(-x, south(z)) for x, z in quarter]
    points += [(-94.5, 0)]
    points += [(-x, -z) for x, z in quarter[::-1]] + [(x, -z) for x, z in quarter]
    return np.array(points)


CORNERS = outline()
EDGES = np.roll(CORNERS, -1, axis=0) - CORNERS
SPANS = np.linalg.norm(EDGES, axis=1)
NORMALS = np.c_[EDGES[:, 1], -EDGES[:, 0]] / SPANS[:, None]
BEFORE = np.roll(NORMALS, 1, axis=0)
MITRES = (NORMALS + BEFORE) / (1 + np.einsum('ij,ij->i', NORMALS, BEFORE))[:, None]
measure = np.r_[0, np.cumsum(SPANS)]
LENGTH = measure[-1]
LOOP, SPOKES = np.r_[CORNERS, CORNERS[:1]], np.r_[MITRES, MITRES[:1]]


def along(s, table):
    s = np.asarray(s) % LENGTH
    return np.stack((np.interp(s, measure, table[:, 0]), np.interp(s, measure, table[:, 1])), -1)


def spoke(s):
    """Direction of increasing offset, lengthened at facet corners so that rows stay straight between them."""
    return along(s, SPOKES)


def base(s):
    return along(s, LOOP) - spoke(s) * CLUB_OFFSET


def outward(s):
    n = spoke(s)
    return n / np.linalg.norm(n, axis=-1, keepdims=True)


def locate(x, z):
    """Station and offset of a plan point."""
    s = np.linspace(0, LENGTH, 6001)[:-1]
    p, m = base(s), spoke(s)
    gap = (x - p[:, 0]) * -m[:, 1] + (z - p[:, 1]) * m[:, 0]
    reach = (x - p[:, 0]) * m[:, 0] + (z - p[:, 1]) * m[:, 1]
    gap = np.where(reach > 0, np.abs(gap), np.inf)
    k = int(np.argmin(gap))
    return float(s[k]), float(reach[k] / (m[k] @ m[k]))


def bearing(x, z):
    return locate(x, z)[0]


JOINT = 55.2
EAST_JOINTS, WEST_JOINTS = (476.6, LENGTH + 84), (196.2, 364)

AISLES = {
    'east': [492.3, 506.5, 520.8, 533.6, 547.6, 560.6, 573.0, 587.0, 599.8, 614.1, 628.1],
    'west': [212.4, 226.5, 240.7, 253.5, 267.6, 280.1, 292.9, 307.0, 319.7, 334.0, 348.2],
    'north': [373.7, 386.6, 400.4, 413.5, 427.0, 440.2, 454.1, 466.7],
    'south': [88.1, 101.2, 118.9, 131.9, 148.4, 161.4, 179.1, 192.1],
    'club north': [349.8, 359.1, 368.9, 381.4, 399.1, 412.0, 428.5, 441.5, 459.2, 472.1, 481.4, 490.9, 501.8, 512.2, 523.1, 536.5, 549.2, 558.7],
    'club south': [48.2, 58.6, 69.4, 78.9, 88.3, 101.2, 118.9, 131.9, 148.4, 161.4, 179.1, 191.9, 201.2, 211.0, 221.8],
}
SOUTH_SIDE_CLUB = (118, 166)
CLUB_STAIRS = {
    'south': [48.0, 58.6, 69.3, 79.0, 201.2, 211.0, 221.6],
    'north': [349.5, 359.2, 481.3, 491.0, 501.7, 512.3, 522.9, 536.3, 549.2, 558.7],
}
DECK_STAIRS = {
    'south': [11.0, 23.8, 37.4, 105.8, 118.8, 131.8, 148.6, 161.6, 174.4, 187.4, 197.5, 207.0, 214.2, 221.4],
    'north': [317.8, 324.9, 332.0, 339.1, 346.2, 353.3, 362.9, 373.1, 386.0, 398.9, 411.9, 428.7, 441.6, 454.6, 467.5, 477.7,
              487.3, 494.4, 501.5, 508.6, 515.7, 522.9, 530.1, 536.5, 548.9],
}
INNER_COLUMNS = [0, 46.2, 53.3, 60.4, 67.5, 74.7, 80.8, 94.8, 107.7, 120.7, 133.6, 146.6, 172.6, 185.6, 199.5, 205.5, 212.7, 219.8, 226.9,
                 312.2, 319.4, 326.5, 333.6, 340.7, 347.8, 354.9, 361.4, 374.9, 387.9, 400.8, 413.9, 426.8, 439.7, 452.7, 465.6, 479.6,
                 486.0, 492.9, 499.9, 507.0, 514.1, 521.2, 528.4, 534.4, 547.3]
OUTER_COLUMNS = sorted({*INNER_COLUMNS, 12.9, 25.6, 31.7, 39.1})
REAR_COLUMNS = [(0, 59.6), (13, 57.6), (25.5, 56), (31.6, 56.2), (39, 57.9), (53.3, 59.1), (60.4, 59.1), (74.9, 60.8), (81, 60.9), (94.7, 60.2),
                (107.7, 59.9), (120.7, 60.2), (133.6, 61), (172.6, 60.7), (185.6, 60.4), (199.3, 60.7), (205.4, 62.1), (212.5, 59), (219.8, 59),
                (319.4, 60.6), (326.5, 60.6), (333.6, 59.4), (340.7, 57.8), (347.8, 58.4), (354.9, 60.8), (361, 59), (374.9, 59), (387.8, 59.1),
                (400.8, 59.1), (413.8, 62.5), (426.8, 61.2), (439.8, 60.5), (452.7, 60.4), (465.7, 61), (479.6, 62.1), (485.8, 61.4),
                (492.8, 59.3), (499.9, 59), (507, 60.7), (514.1, 59.6), (521.2, 56.7), (528.7, 55.7), (534.8, 56.1), (547.4, 58.7)]
CAP = [(0, 57.8), (10, 57), (20, 55.5), (33, 55.4), (45, 59), (56, 59.2), (75, 59.2), (90, 57.8), (100, 57.4), (127, 56.9), (155, 58.2),
       (180, 57.6), (205, 61.2), (222, 61.2), (300, 60), (316, 60), (335, 58.5), (350, 58.6), (365, 60), (393, 60), (420, 61.4), (445, 60),
       (470, 60.3), (495, 58), (510, 59.6), (530, 59.2), (545, 57.6), (555, 58.8)]

LOWER = {120: [564.7], 121: [577.5], 122: [591.9, 606.6], 124: [622.7, 638.3], 126: [87.9], 128: [96.9], 130: [106.6], 131: [177.2],
         133: [187.6], 135: [196.1], 136: [206.1, 222.3], 138: [235.9, 249.6], 140: [263.7], 141: [275.8], 142: [288.5], 143: [301.0],
         101: [314.7, 327.8], 103: [341.6, 355.0], 105: [367.7], 106: [379.5], 107: [389.1], 111: [448.1], 112: [457.7], 113: [469.2],
         114: [481.6, 496.5], 116: [510.2, 524.1], 118: [539.8], 119: [552.7]}
CLUB = {225: 44.7, 226: 54.4, 227: 66.2, 228: 76.9, 229: 86.8, 230: 97.8, 231: 107.5, 237: 176.1, 238: 185.3, 239: 196.1, 240: 206.5,
        241: 216.7, 242: 224.8, 206: 364.4, 207: 375.2, 208: 384.2, 214: 452.4, 215: 462.3, 216: 473.4, 217: 482.9, 218: 493.7, 219: 504.6,
        220: 516.2, 221: 526.8, 222: 536.8, 223: 548.1, 224: 558.2}
UPPER = {327: 5.6, 328: 17.2, 329: 27.6, 330: 35.4, 331: 42.9, 332: 49.9, 333: 56.9, 334: 64.4, 335: 72.1, 336: 77.9, 337: 87.9, 338: 101.6,
         339: 114.8, 340: 127.7, 341: 141.9, 342: 155.5, 343: 168.9, 344: 182.0, 345: 195.0, 346: 204.0, 347: 211.1, 348: 218.3, 349: 225.1,
         350: 232.9, 351: 241.8, 352: 249.0, 301: 314.5, 302: 321.7, 303: 328.5, 304: 335.3, 305: 342.3, 306: 349.3, 307: 356.0, 308: 365.5,
         309: 378.2, 310: 391.4, 311: 404.2, 312: 418.5, 313: 433.0, 314: 445.5, 315: 459.0, 316: 471.6, 317: 482.0, 318: 489.2, 319: 496.6,
         320: 503.8, 321: 510.5, 322: 518.0, 323: 525.1, 324: 532.1, 325: 541.2}


def cap(s):
    stations, offsets = np.array(CAP).T
    return np.interp(np.asarray(s) % LENGTH, stations, offsets, period=LENGTH)


def apart(a, b):
    """Signed station difference, wrapped to the shorter way round."""
    return (a - b + LENGTH / 2) % LENGTH - LENGTH / 2


def joint(offset, near):
    """Station where a row at this offset meets the movement joint closest to a given station."""
    s = np.linspace(near - 30, near + 30, 1201)
    x = np.abs((base(s) + spoke(s) * offset)[:, 0])
    return float(s[np.argmin(np.abs(x - JOINT))])


def nearest(table, s):
    pairs = [(abs(apart(s, v)), name) for name, values in table.items() for v in (values if isinstance(values, list) else [values])]
    return min(pairs)[1]
