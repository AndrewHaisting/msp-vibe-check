"""Reduce mapped streets and riverfront trails to connected centre lines.

The derived database, like ways.json, is available under the ODbL.
Widths are estimates where the map only describes a path or a lane count.
"""
from collections import Counter, defaultdict
import json
from math import hypot
from pathlib import Path
import struct
import sys

import numpy as np
import shapely as sh


def number(tag, fallback):
    try:
        return float(tag.split(';')[0])
    except (ValueError, AttributeError):
        return fallback


def section(tags, distance):
    name = tags.get('name', '')
    kind = tags.get('highway', '')
    river = any(s in name for s in ('River Parkway', 'Parkway Trail', 'River Road', 'River Trail'))
    if (not kind or tags.get('area') == 'yes' or tags.get('tunnel') == 'yes'
            or tags.get('bridge', 'no') != 'no' or tags.get('layer', '').startswith('-')):
        return None
    if tags.get('footway') == 'crossing':
        if distance > 1100:
            return None
        return 8, 3.25, 0
    lanes = 0
    if kind in ('footway', 'steps', 'path', 'pedestrian', 'cycleway'):
        cycle = kind == 'cycleway' or tags.get('bicycle') == 'designated'
        if not river and distance > (1675 if cycle else 925):
            return None
        level = 2 if cycle else 1 if kind == 'pedestrian' else 0
        width = [1.94, 3.26, 3.15][level]
        if tags.get('surface') in ('ground', 'dirt', 'gravel', 'fine_gravel'):
            width *= .73
    elif kind == 'service':
        if distance > 1160:
            return None
        level, width = 3, 4.24
    else:
        key = kind.removesuffix('_link')
        if key not in ('residential', 'unclassified', 'living_street', 'tertiary',
                       'secondary', 'primary', 'trunk', 'motorway'):
            return None
        level = (5 if river else 7 if key in ('motorway', 'trunk') else
                 6 if key in ('tertiary', 'secondary', 'primary') else 4)
        one = tags.get('oneway') in ('yes', '1', '-1') or level == 7
        lanes = int(number(tags.get('lanes'), 1 if one else 2))
        lanes = min(6, max(1, lanes))
        width = lanes * (3.20 if level == 5 else 3.45)
        width += [2.9, 1.0, 1.54, 2.75][level - 4]
        if one or lanes == 1:
            lanes = -lanes
    return level, number(tags.get('width'), width), lanes


def extract(folder, out):
    tracks = defaultdict(list)
    bounds = sh.box(-3330, -3190, 3330, 3470)
    for wid, tags, path in json.loads((folder/'ways.json').read_text()):
        if len(path) < 2 or 'highway' not in tags:
            continue
        distance = min(hypot(x-13, z-141) for x, z in path)
        style = section(tags, distance)
        if style is None or distance > 3750:
            continue
        kind, width, lanes = style
        key = (kind, max(12, min(255, round(width * 10))), lanes)
        way = sh.LineString(path)
        if way.is_ring and kind <= 1 and way.length < 30:
            continue
        if not bounds.contains(way):
            way = way.intersection(bounds)
        for part in sh.get_parts(way):
            if part.geom_type == 'LineString' and part.length > .6:
                tracks[key].append(part)
    counts = Counter()
    raw = bytearray()
    for (kind, width, lanes), paths in sorted(tracks.items()):
        lines = sh.line_merge(sh.MultiLineString(paths))
        for path in sh.get_parts(lines):
            coords = sh.get_coordinates(path)
            distance = np.min(np.hypot(coords[:, 0], coords[:, 1] - 141))
            # Preserve paving curves beside the camera. Out at the edge of
            # the 3D terrain, keep bends a little finer than their image.
            tolerance = .19 + .00042 * distance
            points = sh.get_coordinates(path.simplify(tolerance))
            xy = np.rint(points*4).astype('i4')
            xy = xy[np.r_[True, np.any(np.diff(xy, axis=0), axis=1)]]
            if len(xy) < 2:
                continue
            counts[kind] += 1
            raw.extend(struct.pack('<BBbH', kind, width, lanes, len(xy)))
            deltas = np.diff(xy, axis=0, prepend=[[0, 0]])
            raw.extend(deltas.astype('<i2').tobytes())
    print('Street chains by type', counts, len(raw), 'bytes')
    out.write_bytes(raw)


if __name__ == '__main__':
    extract(Path(sys.argv[1]), Path(sys.argv[2]))
