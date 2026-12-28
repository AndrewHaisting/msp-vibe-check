"""Fit the Tyler Street ground grid from 3DEP class 2 returns.

Usage: python scene/data-tools/tyler.py LOCAL.npy scene/places/tyler/ground.json

LOCAL.npy holds one row per return in the block frame described in
scene/places/tyler/frame.js: x south along Tyler, elevation in River metres,
z toward the street, then the ASPRS class. SHIFT_X and SHIFT_Z move the
returns onto the OpenStreetMap and county aerial positions of the same walls.
"""
import json
import sys

import numpy as np
from scipy.interpolate import griddata
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree

LEFT, TOP, STEP, COLUMNS, ROWS = -252, -180, 4, 107, 85
DATUM, UNIT = 11, .02

SHIFT_X, SHIFT_Z = 2.2, -2.2

points = np.load(sys.argv[1])
points[:, 0] += SHIFT_X
points[:, 2] += SHIFT_Z
ground = points[points[:, 3] == 2]
x = LEFT + STEP * np.arange(COLUMNS)
z = TOP + STEP * np.arange(ROWS)
near = ground[(ground[:, 0] > x[0] - 4) & (ground[:, 0] < x[-1] + 4) & (ground[:, 2] > z[0] - 4) & (ground[:, 2] < z[-1] + 4)]
near = near[np.random.default_rng(7).choice(len(near), min(len(near), 900000), False)]
tree = cKDTree(near[:, [0, 2]])
grid = np.stack(np.meshgrid(x, z), -1).reshape(-1, 2)
height = np.full(len(grid), np.nan)
for i, ids in enumerate(tree.query_ball_point(grid, 1.1)):
    if len(ids) > 5:
        height[i] = np.median(near[ids, 1])
known = ~np.isnan(height)
linear = griddata(grid[known], height[known], grid, 'linear')
nearest = griddata(grid[known], height[known], grid, 'nearest')
filled = np.where(np.isnan(linear), nearest, linear).reshape(ROWS, COLUMNS)
filled = np.where(known.reshape(ROWS, COLUMNS), filled, gaussian_filter(filled, 1))
units = np.rint((filled - DATUM) / UNIT).astype(int)
rows = np.diff(units, axis=1, prepend=0).ravel().tolist()
json.dump(dict(left=LEFT, top=TOP, step=STEP, columns=COLUMNS, rows=ROWS, datum=DATUM, unit=UNIT, deltas=rows),
          open(sys.argv[2], 'w'), separators=(',', ':'))
print('known', known.mean().round(2), 'range', filled.min().round(2), filled.max().round(2))
