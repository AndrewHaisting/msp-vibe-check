"""Surveyed control geometry in glTF axes: +X plan east, +Y up, +Z plan south, metres."""
import numpy as np

PLAZA = 16.6
GRADE = 12.0


def north_plane(x, z):
    return 88.91 - 0.1115 * x + 0.28241 * z


def south_plane(x, z):
    return 80.61 - 0.06112 * x - 0.23854 * z


def roof_height(x, z):
    return min(north_plane(x, z), south_plane(x, z))


def ridge_z(x):
    return (80.61 - 88.91 + (0.1115 - 0.06112) * x) / (0.28241 + 0.23854)


def ridge(x):
    z = ridge_z(x)
    return np.array((x, roof_height(x, z), z))


def on_roof(x, z):
    return np.array((x, roof_height(x, z), z))


def V(*p):
    return np.array(p, float)


def lerp(a, b, t):
    return a + (b - a) * t


def at_height(a, b, y):
    return lerp(a, b, (y - a[1]) / (b[1] - a[1]))


def solve(axis, plane, **known):
    """Complete a point on the plane through three points, solving for one axis."""
    a, b, c = plane
    n = np.cross(b - a, c - a)
    index = 'xyz'.index(axis)
    p = V(*(known.get(k, 0) for k in 'xyz'))
    p[index] = (n @ a - sum(n[i] * p[i] for i in range(3) if i != index)) / n[index]
    return p


TIP = ridge(-166.7)
EAST = ridge(122.0)
N1, N2, N3 = on_roof(-53, -106), on_roof(70.6, -95.6), on_roof(110, -69)
S3, S2, S1 = on_roof(108.7, 80.8), on_roof(66.9, 93), on_roof(-9.3, 101.3)
SW, W1 = on_roof(-99, 91), on_roof(-120.3, -5)
FOOT = V(-126, PLAZA, -17.7)
SW_BASE = V(-102, PLAZA, 90.5)

P = at_height(FOOT, TIP, 77)
N1T = V(-59, 57.7, -107)
B1 = V(-82, GRADE, -113.5)
N2T = V(68, 46.6, -100)
NORTH = (N1T, B1, N2T)
NB1 = solve('z', NORTH, x=30.5, y=GRADE)
N_APEX = solve('z', NORTH, x=64.5, y=43.4)
NB2 = V(91, GRADE, -95)
NET = V(118, 51.5, -69)
NEB = V(131, GRADE, -66.5)
EGN_T, EGN_B = V(126, 69.5, -6.9), V(135, PLAZA, -13.8)
EGS_T, EGS_B = V(126, 69.5, 1.7), V(135, PLAZA, 21.4)
S3T = V(114, 47.5, 88.5)
SEB1, SEB2 = V(100, GRADE, 99), V(124, GRADE, 52)
S1T = V(-14.2, 48.8, 104.4)
BS = V(-33, 11.5, 112)
SOUTH = (S1T, S3T, BS)
S2T = solve('z', SOUTH, x=68, y=47.8)
S_APEX = solve('z', SOUTH, x=109, y=42.8)
SB = solve('z', SOUTH, x=69, y=GRADE)
SW_LOW = at_height(SW, BS, PLAZA)

FOOTPRINT = [(-125, -17.5), (-101.4, 89.2), (-39, 107.6), (-30, 108.7), (-16, 107.2), (-16, 102.2), (-8, 100), (53, 92.6), (53, 98.2),
             (67.6, 96.4), (79.8, 94.9), (95.2, 94.6), (102.2, 93.6), (105.2, 88.2), (116.1, 66.9), (121.1, 56.4), (123.1, 44.8), (127.2, 33.9),
             (131.4, 22.6), (129.9, 22), (129.9, -14.5), (131.7, -15), (131.5, -23.2), (130.2, -34.9), (129, -47), (127.7, -59.6), (127, -66),
             (121.2, -69.9), (100.2, -84), (84.2, -95.2), (57.8, -100.1), (47.6, -102), (37.7, -103.3), (26, -104), (26, -96.6), (-44, -101.2),
             (-44, -108.9), (-63.8, -110.2), (-77.6, -110.7)]
UPPER_FOOTPRINT = [(-118, -14), (-98, 83), (-60, 97), (-20, 99.5), (-8, 97), (66, 88), (96, 81), (108, 69), (116, 46),
                   (120.5, 19), (120.5, -12), (115, -60), (86, -87), (66, -90), (-56, -98), (-76, -96)]
ETFE = [(-113.8, -5.3), (120.0, -1.6), (106.8, 78), (66.9, 90.2), (-9.3, 98.3), (-92.3, 85.6)]
SEAM_LEAN = 0.238
