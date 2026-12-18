"""Rasterize a hierarchy of roads around the Twin Cities for night flight."""
from collections import defaultdict
from pathlib import Path
import sys

import numpy as np
import osmium
from rasterio.features import rasterize
from rasterio.transform import from_origin
from scipy.ndimage import gaussian_filter

from atlas import LAT, LON

# Degrees / pixel, centered on the flight column. Cover the western part
# of the metro and past Stillwater to the edge of the Minnesota extract.
SIZE, STEP = 8192, 14
DX, DY = STEP / 78865, STEP / 111130
LIGHT = dict(motorway=240, trunk=218, primary=205, secondary=182,
             tertiary=137, unclassified=65, residential=72, living_street=48,
             pedestrian=49, service=22)


def roads(folder):
    ways = (osmium.FileProcessor(str(folder/"minnesota.osm.pbf"), osmium.osm.NODE | osmium.osm.WAY)
            .with_locations("sparse_mem_array").with_filter(osmium.filter.KeyFilter("highway")))
    groups = defaultdict(list)
    for way in ways:
        if not way.is_way() or len(way.nodes) < 2 or not way.nodes[0].location.valid():
            continue
        if abs(way.nodes[0].lon-LON) > .78 or abs(way.nodes[0].lat-LAT) > .56:
            continue
        kind = way.tags["highway"].removesuffix("_link")
        if kind not in LIGHT or way.tags.get("tunnel") == "yes":
            continue
        coords = [(n.lon, n.lat) for n in way.nodes if n.location.valid()]
        if len(coords) > 1:
            groups[LIGHT[kind]].append(coords)
    print("Twin Cities roads", sum(map(len, groups.values())), flush=True)
    bounds = from_origin(LON-SIZE*DX/2, LAT+SIZE*DY/2, DX, DY)
    grid = np.zeros((SIZE, SIZE), "u1")
    for level in sorted(groups):
        paths = groups.pop(level)
        for i in range(0, len(paths), 6000):
            geometry = dict(type="MultiLineString", coordinates=paths[i:i+6000])
            rasterize([(geometry, level)], out=grid, transform=bounds)
    # Estimate lamp brightness and spill. Preserve intersections, ramps
    # and the hierarchy of local streets, arterials and freeways.
    sharp = gaussian_filter(grid, .52, output="f4")
    spill = gaussian_filter(grid, 2.15, output="f4")
    sharp *= 1.06
    sharp += .54*spill
    path = folder/"metro.npy"
    np.save(path, np.minimum(sharp, 255).astype("u1"))
    print(path.name, "grid ready", flush=True)


if __name__ == "__main__":
    roads(Path(sys.argv[1]))
