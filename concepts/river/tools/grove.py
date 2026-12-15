"""Grow the fitted riverbank trees for grove.json. See SURVEY.md."""

import argparse
import base64
import json
import math
import re
import struct
from pathlib import Path

import numpy as np
from scipy.spatial import cKDTree

from survey import PLAN, WATER, samples

REGIONS = [(-142, 40, -12, 44, 13), (82, 117, -15, 8, 12)]
EXTENT = (-143, 120, -22, 54, 242, 282)
BANK = (PLAN.parent / "bank.js").read_text()
TABLE = BANK.split("const sections = ")[1].split("const offsets")[0]
SECTIONS = np.asarray(json.loads(re.sub(r",\s*]", "]", TABLE)))

# X, distance inland (m), X/Y/Z of a leader within a crown, form.
# Leaders trace the irregular outline in plan and elevation.
# Root positions are inferred on the slope below. The labels select
# silhouettes and twig angles. Species remain uncertain.
SEEDS = [
    (-128, 9.8, -130, 18.1, 24, 'fan'),
    (-125, 3.4, -125, 20.1, 32, 'tall'),
    (-118, 6.1, -120, 14.5, 23, 'fan'),
    (-117, 2.2, -115, 8.7, 35, 'trail'),
    (-111, 7.8, -112, 16.5, 24, 'tall'),
    (-109, 2.8, -109, 11.3, 30, 'arch'),
    (-104, 8.3, -103, 14.2, 25, 'arch'),
    (-101, 3.1, -101, 13.5, 31, 'fan'),
    (-98, 2, -99, 8.1, 35, 'trail'),
    (-96, 7.6, -97, 12.5, 22, 'arch'),
    (-92, 8.3, -91, 15.7, 20, 'tall'),
    (-90, 2.1, -89, 10.3, 25, 'arch'),
    (-82, 1, -80, 6.8, 28, 'trail'),
    (-76, 6.7, -74, 10.9, 15, 'fan'),
    (-74, 2, -73, 7.7, 25, 'arch'),
    (-69, 2.4, -68, 14.6, 23, 'fan'),
    (-68, 8.3, -68, 14.5, 16, 'tall'),
    (-64, 8.8, -65, 13.2, 13, 'arch'),
    (-63, 1.8, -63, 12.8, 23, 'trail'),
    (-56, 2.1, -56, 16.6, 21, 'tall'),
    (-54, 6.4, -53, 16.4, 16, 'arch'),
    (-52, 13.1, -52, 15.9, 8, 'fan'),
    (-48, 2.9, -49, 12.8, 18, 'arch'),
    (-43, 7.2, -43, 13.6, 11, 'fan'),
    (-43.1, 2.2, -42, 11.6, 18, 'trail'),
    (-37, 7.8, -37, 15.6, 9, 'arch'),
    (-36.3, 2.1, -36, 12.2, 18, 'fan'),
    (-31.7, 2.4, -31.5, 11, 17, 'trail'),
    (-28, 13.6, -28, 16.4, 4, 'fan'),
    (-25.6, 5.4, -26, 14.2, 13, 'bare'),
    (-24.1, 2.1, -23, 10.5, 17, 'arch'),
    (-20.2, 5.3, -20.6, 15.2, 11.5, 'bare'),
    (-18.3, 12.8, -18.2, 21.5, 3.9, 'tall'),
    (-16.2, 4.0, -17.1, 16.2, 10.2, 'fan'),
    (-13.2, 10.8, -12.2, 20.7, 2.8, 'arch'),
    (-12.3, 2.2, -12, 10.1, 15, 'trail'),
    (-9.1, 4.2, -9, 12.1, 8, 'fan'),
    (-2.6, 1.4, -1.3, 16.7, 11.1, 'arch'),
    (3.4, 1.3, 5.4, 15.9, 8.1, 'fan'),
    (8.4, 2.5, 8.9, 13.9, 6, 'arch'),
    (10.3, 13.5, 9.8, 18.1, -9, 'tall'),
    (12.5, 2.0, 14.5, 17, 5.9, 'fan'),
    (14.4, 7.1, 13.8, 16.3, 0, 'arch'),
    (18.2, 1.5, 18.6, 14.9, 10, 'trail'),
    (18.7, 12, 19.9, 18.3, -7, 'fan'),
    (21.2, 2, 20.8, 16.3, 5.2, 'arch'),
    (25.1, 4, 25, 17.1, 1, 'tall'),
    (25.7, 12.4, 25, 17.4, -11, 'arch'),
    (28.3, 1.5, 29, 13.6, 4.8, 'trail'),
    (30.8, 11.6, 30, 18.5, -7.9, 'tall'),
    (34.3, 8.5, 34.7, 16.8, -5, 'arch'),
    (90, 8.3, 91, 16.5, -10, 'tall'),
    (92, 3.4, 93, 13.1, -6, 'arch'),
    (95, 9.7, 94, 17.8, -13, 'fan'),
    (100.3, 6.1, 99, 21.8, -6.2, 'fan'),
    (104.2, 10.2, 104, 24.7, -12.5, 'tall'),
    (107.5, 6.7, 108, 17.2, -7, 'arch'),
]


def shore(x):
    """Waterline from bank.js before the landing correction."""
    return (np.interp(x, SECTIONS[:, 0], SECTIONS[:, 1]) + .32 * np.sin(.92 * x)
            + .23 * np.sin(1.47 * x + 1.4) + .6 * np.sin(.21 * x - .27))


def root(x, inland):
    levels = [0] + [np.interp(x, SECTIONS[:, 0], SECTIONS[:, j]) for j in range(2, 8)]
    height = np.interp(inland, [0, 2, 7, 13, 22, 33, 52], levels) - .37
    return np.array([x, height, shore(x) - inland])


def forest(data):
    """Mask out the sign, bridge and roofs, then remove low returns."""
    x, h, z, code = data.T
    y = h - WATER
    d = shore(x) - z
    a = .949 * (x - .36) - .315 * (z - 2.78)
    b = .315 * (x - .36) + .949 * (z - 2.78)
    region = (x > -131) & (x < 38) & (d > -13) & (d < 18.8)
    region &= ~((x < -65) & (d > 13.4)) & ~((x < -45) & (z < 0))
    region &= ~((abs(a) < 10.6) & (b < 1.6) & (b > -6))
    region |= (x > 87) & (x < 111) & (z > -16.5) & (z < 5.5) & ((x > 89) | (z > -14))
    land = code == 2
    terrain = cKDTree(np.column_stack((x[land], z[land])))
    sel = region & (y > .7) & (code == 1) & (y < 25.3)
    u, v, w = x[sel], y[sel], z[sel]
    dist, near = terrain.query(np.column_stack((u, w)), k=4)
    ground = np.median(y[land][near], axis=1)
    ground = np.where((w > shore(u)) & (dist[:, 0] > .8), 0, ground)
    return np.column_stack((u, v, w))[v > ground + 1.22]


def targets(points, unit=.78):
    """Each populated cell supplies a target, weighted by return density."""
    keys = np.floor(points / unit).astype(int)
    dims = np.ptp(keys, axis=0) + 1
    ids = np.ravel_multi_index((keys - keys.min(axis=0)).T, dims)
    _, groups, counts = np.unique(ids, return_counts=True, return_inverse=True)
    total = np.stack([np.bincount(groups, weights=k) for k in points.T], axis=1)
    keep = counts >= 5
    weights = np.minimum(1., (counts[keep] / (27 * unit**3))**.5)
    return total[keep] / counts[keep, None], weights


def normalize(v):
    return v / np.maximum(1e-6, np.linalg.norm(v, axis=-1, keepdims=True))


def grow(target, weights, length=.68):
    """Space colonization. All trees compete for the same canopy volume."""
    rng = np.random.default_rng(191)
    nodes, trees, parents, visible = [], [], [], []
    for i, (u, d, x, y, z, form) in enumerate(SEEDS):
        start = root(u, d)
        delta = np.array([x, y, z]) - start
        n = max(3, round(np.linalg.norm(delta) / length))
        leader = {'tall': .91, 'arch': .70, 'trail': .65, 'fan': .61, 'bare': .72}[form]
        phase = rng.random() * 6.
        for j in range(round(leader * n) + 1):
            f = j / n
            drift = np.array([math.sin(phase + j * .9), 0, math.cos(.84 * j - phase)])
            nodes.append(start + f * delta + (drift * (.081 + .067 * f) if j else 0))
            trees.append(i)
            parents.append(len(parents) - 1 if j else -1)
            if j > 1 or (j and form == 'trail'):
                visible.append(len(nodes) - 1)
    nodes, trees, parents, visible = map(np.array, (nodes, trees, parents, visible))
    for _ in range(42):
        # Drop reached targets. Group the others by nearest branch.
        dist, closest = cKDTree(nodes[visible]).query(target)
        keep = dist > 1.11
        target, weights = target[keep], weights[keep]
        near = dist[keep] < 4.
        if not near.any():
            break
        source = visible[closest[keep][near]]
        aim = normalize(target[near] - nodes[source]) * weights[near, None]
        seed, groups = np.unique(source, return_inverse=True)
        # Blend the average pull with the current direction and some upward bias.
        forward = normalize(nodes[seed] - nodes[parents[seed]])
        toward = normalize(np.stack([np.bincount(groups, weights=d) for d in aim.T], axis=1))
        noise = rng.normal(0, .095, toward.shape)
        direction = normalize(toward + forward * .2 + noise + [0, .096, 0])
        tips = nodes[seed] + length * direction
        keep = cKDTree(nodes).query(tips)[0] > .4 * length
        if not keep.any():
            break
        visible = np.r_[visible, np.arange(len(nodes), len(nodes) + keep.sum())]
        nodes = np.vstack((nodes, tips[keep]))
        trees = np.r_[trees, trees[seed[keep]]]
        parents = np.r_[parents, seed[keep]]
    return nodes, parents, trees


def smooth(nodes, parents):
    """Relax branch angles while holding roots and end points fixed."""
    child = parents >= 0
    counts = np.bincount(parents[child], minlength=len(nodes))
    middle = child & (counts > 0)
    for factor in (.35, .18):
        total = np.stack([np.bincount(parents[child], weights=v, minlength=len(nodes))
                          for v in nodes[child].T], axis=1)
        mean = total[middle] / counts[middle, None]
        nodes[middle] = ((1 - factor) * nodes[middle]
                         + .5 * factor * (mean + nodes[parents[middle]]))
    return counts == 0


def foliage(points, weights, nodes, parents, tips):
    """Estimate leaf density from nearby cells and wood thickness from tip load."""
    near, idx = cKDTree(points).query(nodes, k=6)
    mass = np.sum(np.exp(-1.65 * near**2) * weights[idx], axis=1)
    load = (.42 + .58 * np.minimum(1, mass / 2.9)) * (.16 + .84 * tips)
    for i in range(len(nodes) - 1, -1, -1):
        if parents[i] >= 0:
            load[parents[i]] += load[i]
    radius = np.minimum(.37, .015 * np.power(load, .55) + .006)
    thin = 1 - .82 * np.clip((radius - .029) / .046, 0, 1)
    leaves = (tips * 1.2 + .55) * thin * np.clip(mass / 2.15, .025, 1)
    return radius, leaves


def shape(nodes, parents, trees):
    """Preserve sightlines and soften abrupt bends between forks."""
    for i, (x, *_, form) in enumerate(SEEDS):
        # Shorten a shoot under the green tube. Separate the pale branches
        # and the lower crown in front of the school in the July photo.
        adjust = {-2.6: (6, -.105), -24.1: (4, -.05)}
        if form == 'bare' or x in adjust:
            base, amount = (5, .026) if form == 'bare' else adjust[x]
            nodes[trees == i, 1] += np.maximum(nodes[trees == i, 1] - base, 0) * amount

    child = parents >= 0
    counts = np.bincount(parents[child], minlength=len(nodes))
    mid = np.flatnonzero(child & (counts == 1))
    next_node = np.zeros(len(nodes), int)
    next_node[parents[child]] = np.flatnonzero(child)
    for _ in range(3):
        a, b = nodes[parents[mid]], nodes[next_node[mid]]
        use = np.linalg.norm(a - b, axis=1)**2 > .14
        nodes[mid[use]] += .58 * (.5 * (a[use] + b[use]) - nodes[mid[use]])


def pack(nodes, parents, trees, radius, leaves):
    """One record per tree. Keep the JS build independent of survey tools."""
    positions = np.rint(nodes * 100).astype(int)
    sections = np.rint(radius * 1000).astype(int)
    density = np.rint(leaves * 100).astype(int)
    out = []
    for i, seed in enumerate(SEEDS):
        subset = np.flatnonzero(trees == i)
        order = {key: j for j, key in enumerate(subset)}
        body = bytearray()
        for key in subset[1:]:
            parent = parents[key]
            offset = positions[key] - positions[parent]
            # Local parent index, signed offset in cm, radius in mm, leaf weight.
            body.extend(struct.pack('<HbbbHB', order[parent], *offset, sections[key], density[key]))
        out.append([seed[-1], positions[subset[0]].tolist(), base64.b64encode(body).decode('ascii')])
    return out


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--cache", type=Path)
    parser.add_argument("--offline", action="store_true")
    options = parser.parse_args()
    folder = options.output
    if folder.resolve() == PLAN.parent:
        parser.error("Choose a review directory separate from the live datasets")
    folder.mkdir(parents=True, exist_ok=True)
    data = samples(options.cache or folder / "cache", options.offline, REGIONS, EXTENT)
    canopy = forest(data)
    points, weights = targets(canopy)
    nodes, parents, trees = grow(points, weights)
    tips = smooth(nodes, parents)
    radius, leaves = foliage(points, weights, nodes, parents, tips)
    shape(nodes, parents, trees)
    records = pack(nodes, parents, trees, radius, leaves)
    print(len(canopy), "returns,", len(points), "cells,", len(records), "trees,",
          len(nodes), "nodes,", tips.sum(), "tips")
    path = folder / "grove.json"
    path.write_text("[\n" + ",\n".join(json.dumps(row) for row in records) + "\n]\n")
    live = PLAN.parent / path.name
    if live.exists():
        print(path, "matches" if path.read_bytes() == live.read_bytes() else "differs")


if __name__ == "__main__":
    main()
