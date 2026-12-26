"""Reduce the regional public extract to local map features and lidar.

The source map is ODbL. Its derived map data retain the same license.
"""
from collections import Counter
import json
from math import hypot
from pathlib import Path
import sys

import numpy as np
import osmium

from survey import samples

KEYS = ("building", "building:part", "highway", "railway", "water", "waterway",
        "bridge", "natural", "landuse", "leisure")
KEEP = set(KEYS + ("height", "min_height", "building:levels", "roof:shape", "roof:height",
                   "building:colour", "building:material", "tunnel", "width", "lanes",
                   "surface", "layer", "name", "oneway", "footway", "bicycle", "area", "sidewalk"))


def local(nodes):
    points = []
    for node in nodes:
        if not node.location.valid():
            continue
        e = (node.lon + 93.2634441) * 78865
        n = (node.lat - 44.9861386) * 111130
        points.append([round(.5197*e - .8543*n, 1), round(-.8543*e - .5197*n, 1)])
    return points


def features(folder):
    source = folder / "minnesota.osm.pbf"
    ways = []
    reader = (osmium.FileProcessor(str(source), osmium.osm.NODE | osmium.osm.WAY)
              .with_locations("sparse_mem_array")
              .with_filter(osmium.filter.EntityFilter(osmium.osm.WAY)))
    for way in reader:
        if not way.nodes or not way.nodes[0].location.valid():
            continue
        first = way.nodes[0]
        if abs(first.lat-44.9861386) > .056 or abs(first.lon+93.2634441) > .076:
            continue
        tags = {k: v for k, v in way.tags if k in KEEP}
        if not any(k in tags for k in KEYS):
            continue
        points = local(way.nodes)
        if points and min(hypot(x-13.2, z-141) for x, z in points) <= 4750:
            ways.append([way.id, tags, points])
    print("Local features", len(ways), Counter(k for _, t, _ in ways for k in t))
    (folder / "ways.json").write_text(json.dumps(ways, separators=(",", ":")))


def lidar(folder):
    regions = [(-4500, 4500, -4500, 4500, 5), (-2200, 2400, -1600, 2700, 7),
               (-900, 1100, -900, 930, 8)]
    points = samples(folder/"cache", False, regions, (-4500, 4500, -4500, 4500, 187, 576))
    np.save(folder/"city.npy", points)


if __name__ == "__main__":
    root = Path(sys.argv[1])
    features(root)
    lidar(root)
