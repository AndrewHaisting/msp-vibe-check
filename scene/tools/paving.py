"""Draw the routes and their immediate context without shipping an OSM graph."""

from collections import Counter
import json
from itertools import pairwise

import numpy as np
from scipy.spatial import cKDTree
import shapely as s

from rivercodec import pack


def paving(folder, network, ways, category, parse_width, avoid):
    used = set()
    surfaces = []
    guide = []

    def add(tags, kind, width, points, raised=False):
        material = tags.get("surface")
        crossing = tags.get("footway") == "crossing" or tags.get("cycleway") == "crossing"
        if kind in ("road", "lanes", "local"):
            code = {"local": 0, "road": 1, "lanes": 2}[kind]
        elif crossing:
            code = 6
        elif material in ("fine_gravel", "gravel", "compacted", "ground", "dirt", "unpaved"):
            code = 7
        elif material == "wood":
            code = 8
        elif kind == "cycle":
            code = 4 if tags.get("oneway") != "yes" and width >= 2.65 else 3
        elif material == "asphalt":
            code = 3
        else:
            code = 5
        surfaces.append((code, round(10 * min(18, max(width, 1))), points, raised))

    def emit(row, bank=False):
        k = row["way"]
        line = [(x, z, y) for _, x, y, z in row["nodes"]]
        # Clipped spurs often converge on the same short sidewalk.
        chain = []
        for start, end in pairwise(row["nodes"]):
            edge = (k, min(start[0], end[0]), max(start[0], end[0]))
            if edge in used:
                if chain:
                    add(row, row["kind"], row["width"], chain, (2 if bank else 1) if "bridge" in row else 0)
                    chain = []
                continue
            used.add(edge)
            if not chain:
                chain.append((start[1], start[3], start[2]))
            chain.append((end[1], end[3], end[2]))
        if chain:
            add(row, row["kind"], row["width"], chain, (2 if bank else 1) if "bridge" in row else 0)
        guide.append(s.LineString([(x, z) for x, z, y in line]))

    for row in network["west"] + network["east"]:
        emit(row, True)
    for crossing in network["crossings"]:
        for row in crossing["west"] + crossing["east"]:
            emit(row)
    print(len(surfaces), "route sections")
    # Include nearby parallel sidewalks, trails and streets, with enough
    # of each intersecting street to understand the corners at eye height.
    tree = cKDTree(s.get_coordinates(s.segmentize(guide, 5)))
    for key, (tags, line, nodes) in ways.items():
        if key in avoid or "bridge" in tags or "tunnel" in tags or tags.get("area") == "yes":
            continue
        if tags.get("access") in ("private", "no", "customers"):
            continue
        h = tags["highway"]
        if h not in ("secondary", "tertiary", "primary", "residential", "unclassified", "living_street",
                     "cycleway", "footway", "path", "pedestrian"):
            continue
        if (tags.get("footway") == "link" or tags.get("indoor") == "yes" or
                tags.get("surface") in ("ground", "dirt", "grass", "sand")):
            continue
        kind, width = category(tags)
        width = parse_width(tags.get("width")) or width
        margin = 27 if kind == "walk" else 42 if kind == "cycle" else 54
        # Reject distant streets before asking for the nearest path.
        xz = np.asarray(line)
        if (xz[:, 0].max() < -5500 or xz[:, 0].min() > 9600 or
                xz[:, 1].max() < -2410 or xz[:, 1].min() > 660):
            continue
        distances = tree.query(xz)[0]
        mask = np.minimum(distances[1:], distances[:-1]) < margin
        if not mask.any():
            continue
        chain = []
        for j, (a, b) in enumerate(pairwise(nodes)):
            if mask[j] and (key, min(a, b), max(a, b)) not in used:
                if not chain:
                    chain.append(line[j])
                chain.append(line[j+1])
            elif chain:
                add(tags, kind, width, chain)
                chain = []
        if chain:
            add(tags, kind, width, chain)

    # Delta positions in decimetres, and centimetre heights only on small
    # overpasses. The main bridge decks already have their own geometry.
    out = []
    x = z = 0
    counts = Counter()
    for code, width, line, raised in surfaces:
        pts = np.round(np.asarray(line) * ([10, 10, 100] if len(line[0]) == 3 else 10)).astype(int)
        pts = pts[np.r_[True, np.any(np.diff(pts[:, :2], axis=0), axis=1)]]
        if len(pts) < 2:
            continue
        out.extend([code + (16 if raised == 2 else 0), width, -len(pts) if raised else len(pts)])
        for p in pts:
            out.extend([p[0] - x, p[1] - z])
            if raised:
                out.append(p[2])
            x, z = p[:2]
        counts[code] += len(pts) - 1
    (folder / "paving.json").write_text(json.dumps(pack(out)) + "\n")
    print(sum(counts.values()), "stretches", dict(counts), len(pack(out)), "bytes")
