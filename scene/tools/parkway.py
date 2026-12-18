"""Fit the trees beside the West River Parkway footway. See scene/SURVEY.md."""
import argparse
import json
import subprocess
from pathlib import Path

import numpy as np
from grove import targets, grow, smooth, foliage, straighten, pack
from survey import PLAN, WATER, samples

# Three of the EPT windows overlap. Include finer returns where branches
# overhang the first 100 metres. Depth falls off beyond the post office.
REGIONS = [(-110, 550, 20, 310, 9), (-20, 295, 90, 235, 11),
           (0, 148, 121, 221, 12), (260, 530, 40, 165, 10)]
EXTENT = (-50, 345, 88, 205, 243, 267)

# Interpreted stem X, position across path relative to the bank line,
# leader height relative to pavement, shift in X and Z, crown radius,
# minimum return height above the walk, and growth habit. Waterline
# plants grow out of joints below the coping. Stem positions there are
# extrapolated back from the tops of the sprays out over the water.
PLANTINGS = [
    (18.8, -.61, 5.5, -.3, -2.35, 2.28, -1.35, 'trail'),
    (22.3, -.64, 6.3, -.6, -.84, 2.79, -1.22, 'trail'),
    (29.8, -.63, 5.1, .3, -2.74, 2.74, -1.23, 'trail'),
    (35.5, -.47, 2.69, .2, -2.74, 2.39, -1.23, 'fan'),
    (91.4, -.54, 4.68, -.59, -2.65, 2.44, -1.47, 'trail'),
    (93.3, -.54, 4.41, .26, -1.04, 1.95, -1.27, 'trail'),
    (98.8, -.47, 2.27, -.1, -.85, 1.66, -1.4, 'fan'),
    (92.23, 5.26, 6.45, .15, -.96, 4.38, 2.23, 'arch'),
    (101.42, 5.18, 2.52, .04, -.15, 1.49, 1.46, 'fan'),
    (109.88, 5.21, 4.22, -.15, -1.01, 3.24, 2.26, 'arch'),
    (117.57, 12.1, 3.68, .2, -.12, 1.92, 1.7, 'arch'),
    (125.49, 5.58, 2.95, .06, -.18, 1.12, 1.28, 'fan'),
    (132.36, 5.45, 2.61, -.21, .32, .89, 1.32, 'fan'),
    (138.88, 8.66, 6.83, .13, .32, 3.15, 1.82, 'arch'),
    (145.51, 7.81, 6.65, -.54, .2, 3.04, 1.89, 'arch'),
    (149.79, 4.73, 4.59, -.11, -1.37, 3.47, 2.37, 'arch'),
    (144.47, -.42, 2.24, .15, -2.82, 1.86, -1.75, 'fan'),
    (150.2, -.56, 5.21, -.13, -3.5, 2.74, -1.56, 'trail'),
    (153.21, -.64, 2.71, -.64, -3.87, 2.06, -1.68, 'trail'),
    (157.32, -1.88, 3.48, -.08, -1.82, 3.12, -1.39, 'trail'),
    (164.4, -1.81, 2.46, .05, -1.26, 1.73, -1.62, 'fan'),
    (169.69, -1.86, 3.31, .78, -1.33, 2.7, -1.63, 'fan'),
    (157.27, 6.24, 8.62, -.26, -.7, 5.11, 3.62, 'tall'),
    (163.69, 5.68, 3.82, -.18, .32, 1.8, 1.89, 'arch'),
    (173.65, 5.76, 3.8, .05, -.01, 1.89, 1.81, 'arch'),
    # High, relatively clear stems make a second roof above the bricks.
    (180.7, 4.6, 10.1, -.24, 1.4, 4.86, 3.65, 'tall'),
    (186.52, 4.72, 13.45, -.1, .18, 4.97, 3.68, 'tall'),
    (192.44, 4.86, 11.13, -.35, .05, 4.01, 4.04, 'tall'),
    (198.46, 4.64, 11.61, .44, .05, 4.62, 4.01, 'tall'),
    (204.3, 4.68, 11.56, .61, .25, 4.89, 3.94, 'tall'),
    (210.22, 4.72, 12.12, .04, -.09, 4.31, 4.16, 'tall'),
    (216.35, 4.68, 11.19, -.31, .41, 4.45, 3.62, 'tall'),
    (228.31, 4.71, 12.17, .62, .2, 4.9, 3.89, 'tall'),
    (234.06, 4.65, 12.02, .13, .51, 4.74, 4.03, 'tall'),
    (240.09, 4.67, 12.34, -.21, .36, 4.62, 4.1, 'tall'),
    (246.31, 4.62, 12.33, .36, .22, 4.27, 4.23, 'tall'),
    (252.03, 4.68, 10.89, .18, .11, 4.76, 4.1, 'tall'),
    (262.44, 4.78, 6.24, -.11, .26, 4.12, 2.28, 'arch'),
    (265.66, 7.27, 5.97, .36, .47, 2.93, 2.19, 'arch'),
    (271.13, 5.39, 4.16, -.15, .21, 1.94, 1.83, 'arch'),
    (281.7, 5.61, 4.54, -.37, -.24, 1.98, 1.9, 'arch'),
    (289.35, 5.1, 10.57, -.21, .12, 5.28, 3.8, 'tall'),
    (294.66, 6.42, 11.76, .04, .72, 4.5, 3.7, 'tall'),
    (294.38, -.68, 3.63, -.32, -1.4, 1.79, -1.15, 'fan'),
    (299.53, -.46, 5.51, .18, -.75, 2.35, -.82, 'trail'),
    (304.92, -.57, 5.67, -.2, -1.73, 3.31, -.91, 'trail'),
    (315.26, -.46, 2.1, .08, -1.18, 2.36, -1.22, 'fan'),
    (320.69, -.46, 1.8, .07, -.62, 1.23, -1.18, 'fan'),
    (312.56, 6.91, 10.23, .25, -.28, 4.51, 3.89, 'tall'),
    (319.35, 6.22, 9.76, -.37, .17, 3.87, 3.59, 'tall'),
    (324.31, 5.57, 12.49, .13, -.42, 4.56, 3.58, 'tall'),
]


def fit(data):
    # Sample the same fitted ground as the renderer. Node is already
    # required by the build. Keep one copy of the profile controls.
    program = """
      import { bankZ, walkY, landY } from './parkway/profile.js'
      const stems = JSON.parse(process.argv[1])
      const line = []
      for(let i = -500; i <= 3450; i++) line.push([i/10,bankZ(i/10),walkY(i/10)])
      console.log(JSON.stringify([line,stems.map(([x,d])=>landY(x,bankZ(x)+d))]))
    """
    rows = subprocess.check_output(
        ["node", "--input-type=module", "-e", program, json.dumps(PLANTINGS)], cwd=PLAN.parent)
    line, roots = json.loads(rows)
    x, y, z, classes = data.T
    s, bank, path = np.asarray(line).T
    y = y - WATER
    d = z - np.interp(x, s, bank)
    h = y - np.interp(x, s, path)
    candidate = (classes == 1) & (y > .3) & (d > -7.8) & (d < 16)
    x, y, z, d, h = [v[candidate] for v in (x, y, z, d, h)]
    plantings, keep = [], np.zeros(len(x), dtype=bool)
    for params, root in zip(PLANTINGS, roots):
        u, offset, height, dx, dz, radius, minimum, form = params
        w = np.interp(u, s, bank) + offset
        ground = .18 if offset < 0 else root - .13
        top = np.interp(u, s, path) + height
        start = np.array([u, ground, w])
        plantings.append((start, [u + dx, top, w + dz], form))
        near = (x - u - dx)**2 + (z - w - dz)**2 <= radius**2
        near &= (d < -.32) if offset < 0 else (d > 0)
        keep |= near & (h >= minimum) & (h < height + .81)
    samples = np.column_stack((x[keep], y[keep], z[keep]))
    points, weights = targets(samples, unit=.59)
    nodes, parents, trees = grow(points, weights, length=.52, plantings=plantings)
    tips = smooth(nodes, parents)
    radius, leaves = foliage(points, weights, nodes, parents, tips)
    straighten(nodes, parents)
    records = pack(nodes, parents, trees, radius, leaves, plantings)
    print(len(samples), "returns,", len(points), "cells,", len(records), "trees,",
          len(nodes), "nodes,", tips.sum(), "tips")
    return records


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--cache", type=Path)
    parser.add_argument("--offline", action="store_true")
    options = parser.parse_args()
    folder = options.output
    if folder.resolve() == PLAN.parent or folder.resolve() == PLAN.parent / "parkway":
        parser.error("Choose a review directory separate from the live datasets")
    folder.mkdir(parents=True, exist_ok=True)
    data = samples(options.cache or folder / "cache", options.offline, REGIONS, EXTENT)
    trees = fit(data)
    path = folder / "allee.json"
    path.write_text("[\n" + ",\n".join(json.dumps(row) for row in trees) + "\n]\n")
    live = PLAN.parent / "parkway" / path.name
    if live.exists():
        print(path, "matches" if path.read_bytes() == live.read_bytes() else "differs")
