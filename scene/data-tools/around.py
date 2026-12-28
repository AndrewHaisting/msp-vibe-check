"""Collect the mapped buildings, roads and tree crowns around Tyler Street.

Usage: python scene/data-tools/around.py LOCAL.npy AREA.osm OUTPUT.json GROUND.json

LOCAL.npy is the input of tyler.py. AREA.osm is an OpenStreetMap API extract.
OUTPUT.json holds decimetres in the block frame of scene/places/tyler/frame.js and
leaves out the block modeled by hand. GROUND.json is an eight metre height grid.
"""
import json
import math
import sys
import xml.etree.ElementTree as ET

import numpy as np
from scipy.interpolate import griddata
from scipy.ndimage import gaussian_filter, maximum_filter

ORIGIN, SOUTH = (-655.1, -2015.6), (.85832, .51311)
SHIFT_X, SHIFT_Z = 2.2, -2.2
LEFT, TOP, STEP, COLUMNS, ROWS = -396, -376, 8, 108, 98
DATUM, UNIT = 1, .05
WIDTHS = dict(primary=15, secondary=14, tertiary=12, residential=9, unclassified=9, service=5)


def contains(path, spots):
    hit = np.zeros(len(spots), bool)
    x, z = spots[:, 0], spots[:, 1]
    for (x0, z0), (x1, z1) in zip(path, np.roll(path, -1, axis=0)):
        if z0 != z1:
            hit ^= ((z0 > z) != (z1 > z)) & (x < (x1 - x0) * (z - z0) / (z1 - z0) + x0)
    return hit


def block(lon, lat):
    east, north = (lon + 93.2634441) * 78865, (lat - 44.9861386) * 111130
    x, z = .5197 * east - .8543 * north, -.8543 * east - .5197 * north
    dx, dz = x - ORIGIN[0], z - ORIGIN[1]
    return dx * SOUTH[0] + dz * SOUTH[1], dz * SOUTH[0] - dx * SOUTH[1]


def modeled(x, z):
    return -201 < x < 122 and -112 < z < 137


def covered(x, z):
    return LEFT < x < LEFT + STEP * (COLUMNS - 1) and TOP < z < TOP + STEP * (ROWS - 1)


points = np.load(sys.argv[1]).astype(np.float32)
points[:, 0] += SHIFT_X
points[:, 2] += SHIFT_Z
ground = points[points[:, 3] == 2]
column = np.floor((ground[:, 0] - LEFT) / STEP + .5).astype(int)
row = np.floor((ground[:, 2] - TOP) / STEP + .5).astype(int)
near = (np.abs(ground[:, 0] - LEFT - column * STEP) < 2) & (np.abs(ground[:, 2] - TOP - row * STEP) < 2)
near &= (column >= 0) & (column < COLUMNS) & (row >= 0) & (row < ROWS)
key = (row * COLUMNS + column)[near]
order = np.argsort(key)
levels, sortedKey = ground[near][order, 1], key[order]
grid = np.full(COLUMNS * ROWS, np.nan)
starts = np.searchsorted(sortedKey, np.arange(COLUMNS * ROWS + 1))
for i in range(COLUMNS * ROWS):
    if starts[i + 1] - starts[i] > 4:
        grid[i] = np.median(levels[starts[i]:starts[i + 1]])
sites = np.stack(np.meshgrid(np.arange(COLUMNS), np.arange(ROWS)), -1).reshape(-1, 2)
known = ~np.isnan(grid)
filled = griddata(sites[known], grid[known], sites, 'nearest')
linear = griddata(sites[known], grid[known], sites, 'linear')
filled = np.where(np.isnan(linear), filled, linear).reshape(ROWS, COLUMNS)
units = np.rint((filled - DATUM) / UNIT).astype(int)
json.dump(dict(left=LEFT, top=TOP, step=STEP, columns=COLUMNS, rows=ROWS, datum=DATUM, unit=UNIT,
               deltas=np.diff(units, axis=1, prepend=0).ravel().tolist()), open(sys.argv[4], 'w'), separators=(',', ':'))


def level(x, z):
    i, j = np.clip((x - LEFT) / STEP, 0, COLUMNS - 1), np.clip((z - TOP) / STEP, 0, ROWS - 1)
    return filled[np.rint(j).astype(int), np.rint(i).astype(int)]


raised = points[points[:, 3] == 1]
above = raised[:, 1] - level(raised[:, 0], raised[:, 2])
raised, above = raised[(above > 2) & (above < 45)], above[(above > 2) & (above < 45)]
order = np.argsort(raised[:, 0])
raised, above = raised[order], above[order]

root = ET.parse(sys.argv[2]).getroot()
nodes = {n.get('id'): block(float(n.get('lon')), float(n.get('lat'))) for n in root.iter('node')}
buildings, roads, lots, outlines = [], [], [], []
decimetres = lambda path: [round(v * 10) for p in path for v in p]
for way in root.iter('way'):
    tags = {t.get('k'): t.get('v') for t in way.iter('tag')}
    path = [nodes[r.get('ref')] for r in way.iter('nd')]
    cx, cz = np.mean(path[:-1], axis=0) if len(path) > 2 else path[0]
    if 'building' in tags:
        outlines.append(path)
        if modeled(cx, cz) or not covered(cx, cz) or tags['building'] == 'roof':
            continue
        xs, zs = zip(*path)
        a, b = np.searchsorted(raised[:, 0], [min(xs), max(xs)])
        inside = contains(np.array(path[:-1]), raised[a:b][:, [0, 2]])
        tops = raised[a:b][inside][:, 1]
        if len(tops) < 12:
            continue
        base = float(level(cx, cz))
        area = abs(sum(x0 * z1 - x1 * z0 for (x0, z0), (x1, z1) in zip(path, path[1:]))) / 2
        eave, ridge = np.percentile(tops, [12, 96])
        pitched = area < 330 and ridge - eave > .9
        top = ridge if pitched else np.median(tops)
        buildings.append([round(base * 10), round((eave if pitched else top) * 10), round(top * 10) if pitched else 0,
                          int(way.get('id')) % 997, decimetres(path[:-1])])
    elif tags.get('highway') in WIDTHS and tags.get('service') != 'parking_aisle':
        roads.append([WIDTHS[tags['highway']], decimetres(path)])
    elif tags.get('amenity') == 'parking' and not modeled(cx, cz) and len(path) > 3 and covered(cx, cz):
        lots.append(decimetres(path[:-1]))

tall = above > 3.5
size = STEP * (COLUMNS - 1), STEP * (ROWS - 1)
canopy = np.zeros((size[1], size[0]), np.float32)
i, j = np.floor(raised[tall, 0] - LEFT).astype(int), np.floor(raised[tall, 2] - TOP).astype(int)
fits = (i >= 0) & (i < size[0]) & (j >= 0) & (j < size[1])
np.maximum.at(canopy, (j[fits], i[fits]), above[tall][fits])
cells = np.stack(np.meshgrid(np.arange(size[0]) + .5 + LEFT, np.arange(size[1]) + .5 + TOP), -1).reshape(-1, 2)
for path in outlines:
    q = np.array(path)
    middle = q.mean(0)
    wide = middle + (q - middle) * (1 + 1.5 / np.maximum(1, np.linalg.norm(q - middle, axis=1, keepdims=True)))
    low, high = wide.min(0) - 1, wide.max(0) + 1
    x0, z0 = np.maximum(0, np.floor(low - (LEFT, TOP))).astype(int)
    x1, z1 = np.floor(high - (LEFT, TOP)).astype(int)
    window = cells.reshape(size[1], size[0], 2)[z0:z1, x0:x1]
    if window.size:
        hit = contains(wide[:-1], window.reshape(-1, 2)).reshape(window.shape[:2])
        canopy[z0:z1, x0:x1][hit] = 0
cover = gaussian_filter((canopy > 3.5).astype(np.float32), 1.6)
smooth = gaussian_filter(canopy, 1.4)
peak = (smooth == maximum_filter(smooth, 7)) & (cover > .62) & (smooth > 3)
trees = []
for j, i in zip(*np.nonzero(peak)):
    x, z = i + .5 + LEFT, j + .5 + TOP
    if not modeled(x, z):
        trees.append([round(x * 10), round(z * 10), round(float(canopy[max(0, j - 2):j + 3, max(0, i - 2):i + 3].max()) * 10)])
json.dump(dict(buildings=buildings, roads=roads, lots=lots, trees=trees), open(sys.argv[3], 'w'), separators=(',', ':'))
pitched = sum(1 for b in buildings if b[2])
print('buildings', len(buildings), 'pitched', pitched, 'roads', len(roads), 'lots', len(lots), 'trees', len(trees))
print('ground known', known.mean().round(2), filled.min().round(1), filled.max().round(1))
