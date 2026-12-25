"""Compile river walks and bikeways for the viewer and future route work.

Use the same PBF, features and point clouds as river-map.py and terrain.py.
This follows route relations, NOT a bicycle routing or access recommendation.
The tagged directions survive even when the itinerary follows a way in reverse.
"""

import json
import math
import re
import sys
from collections import defaultdict
from heapq import heappop, heappush
from itertools import groupby, pairwise
from pathlib import Path

import numpy as np
from scipy.ndimage import gaussian_filter1d
from scipy.spatial import cKDTree

from paving import paving

cache = Path(".overnight-viewer")
folder = Path("scene/trails")


def extract(pbf):
    # river-map.py preserves node order but drops the IDs. Restore them
    # from the matching extract so grade-separated crossings stay separate.
    import osmium

    ways = {
        wid: (tags, line)
        for wid, tags, line, holes in json.loads((cache / "features.json").read_text())
        if not holes and "highway" in tags and len(line) > 1
        and tags["highway"] not in ("motorway", "motorway_link", "trunk", "trunk_link")
    }
    out, routes = {}, {}
    for obj in osmium.FileProcessor(pbf, osmium.osm.WAY | osmium.osm.RELATION):
        if obj.is_relation():
            if obj.tags.get("route") != "bicycle":
                continue
            ids = [m.ref for m in obj.members if m.type == "w" and m.ref in ways]
            if ids:
                routes[obj.id] = (dict(obj.tags), ids)
        elif obj.id in ways:
            tags, line = ways[obj.id]
            assert len(line) == len(obj.nodes)
            out[obj.id] = (tags, line, [v.ref for v in obj.nodes])
    (cache / "loop.json").write_text(json.dumps([out, routes], separators=(",", ":")))


# Two mapped walks or bikeways on some spans, one shared deck on others.
spans = {
    "Camden": [194159477, 220666636],
    "Lowry": [187984870, 187984869],
    "Broadway": [194058324, 194058320],
    "Plymouth": [1191509488, 1191509485],
    "Hennepin": [151368641, 151368610],
    "Third Avenue": [151368620, 151368621],
    "Stone Arch": [23115958],
    "Tenth Avenue": [133885644],
    "Bridge No. 9": [107701356],
    "Washington Avenue": [23158774],
    "Franklin": [720899826, 720899823],
    "Lake Street": [147720919, 147720888],
    "Ford Parkway": [161610198, 118615441],
}
# Exclude the parallel road decks too, or a shortest approach can cross
# the river twice. East Channel is part of the route on Nicollet Island.
avoid = set(sum(spans.values(), [])) | {
    6041450, 6042436, 202347741, 6031971, 187984845, 202347746, 6041232,
    202322250, 6028398, 204923254, 23113477, 23113479, 6015542, 22911119,
    49824936, 49824935, 720899816, 720899823, 22881804, 22881805, 61913086,
    385443775, 1377449387, 1183839910, 431330347, 1246688019,
}
# Continue the two routes to either side of the dam, past the Ford crossing.
ends = [(13738639916, 5131133742), (1750619979, 248125717)]
tail = {1188962510, 23014296, 1188962511, 351550526, 23014299, 1104335714}
foot = ("footway", "path", "pedestrian")
no_access = ("private", "no", "customers")


def graph(prefer=(), exclude=()):
    edges = defaultdict(list)
    for key, (tags, _, nodes) in ways.items():
        h = tags["highway"]
        if key in avoid or key in exclude or tags.get("area") == "yes":
            continue
        if h in ("steps", "construction", "track", "proposed", "raceway", "bridleway"):
            continue
        if tags.get("access") in no_access or tags.get("bicycle") == "no":
            continue
        if key in prefer:
            factor = 1
        elif h == "cycleway" or tags.get("bicycle") == "designated":
            factor = 1.15
        elif h in foot:
            factor = 1.45 if tags.get("bicycle") == "yes" else 2
        elif "cycleway" in tags:
            factor = 1.8
        elif h in ("residential", "living_street", "unclassified"):
            factor = 2.6
        else:
            factor = 3.7
        if prefer and key not in prefer:
            factor *= 8
        for a, b in pairwise(nodes):
            d = math.dist(points[a], points[b]) * factor
            edges[a].append((b, d, key))
            edges[b].append((a, d, key))
    return edges


def route(edges, start, targets):
    prev, dists = {}, {}
    queue = [(0, start, None, None)]
    while queue:
        cost, b, a, key = heappop(queue)
        if b in prev:
            continue
        prev[b] = (a, key)
        if b in targets:
            break
        for c, w, k in edges[b]:
            if c not in prev and cost + w < dists.get(c, math.inf):
                dists[c] = cost + w
                heappush(queue, (cost + w, c, b, k))
    else:
        raise ValueError(f"no connection from {start}")
    out = []
    while (a := prev[b][0]) is not None:
        out.append((prev[b][1], a, b))
        b = a
    return out[::-1]


def chains(edges):
    for key, items in groupby(edges, key=lambda e: e[0]):
        group = list(items)
        yield key, [group[0][1]] + [i[2] for i in group]


def connect():
    members = [set(routes[i][1]) for i in (2175906, 3365974)]
    paths, nodes = [], []
    for i, (root, end) in enumerate(ends):
        # Bypass the construction ways at the U on East River Parkway.
        prefer = members[i] - {704086795, 704086796}
        edges = graph(prefer, members[1 - i] - prefer - tail)
        bank = route(edges, root, {end})
        paths.append(list(chains(bank)))
        nodes.append({a for k, a, b in bank} | {end})
        print("west" if not i else "east", len(bank), "edges",
              round(sum(math.dist(points[a], points[b]) for k, a, b in bank), 2), "m")
        del edges
    edges = graph()
    links = []
    for name, keys in spans.items():
        for key in keys:
            deck = ways[key][2]
            if points[deck[0]][1] < points[deck[-1]][1]:
                deck = deck[::-1]
            legs = [list(chains(route(edges, tip, bank)))
                    for tip, bank in zip([deck[0], deck[-1]], nodes)]
            links.append((name, (key, deck), *legs))
    return paths, links


def position(nodes):
    return np.array([points[n] for n in nodes])


def stations(xz):
    return np.r_[0, np.cumsum(np.linalg.norm(np.diff(xz, axis=0), axis=1))]


def sampled(xz, step):
    s = stations(xz)
    u = np.linspace(0, s[-1], max(2, math.ceil(s[-1] / step) + 1))
    return np.column_stack([np.interp(u, s, v) for v in xz.T]), s, u


def parse_width(text):
    if text:
        if re.fullmatch(r"\d+(\.\d+)?( m)?", text):
            return float(text.split()[0])
        m = re.fullmatch(r"""(\d+)'(\d+)"?""", text)
        if m:
            return int(m[1]) * .3048 + int(m[2]) * .0254


def category(tags):
    h = tags["highway"]
    if h == "cycleway" or (h in foot and tags.get("bicycle") == "designated"):
        return "cycle", 3.05
    if h in foot:
        return "walk", 1.85 if tags.get("footway") == "sidewalk" else 2.45
    if h == "service":
        return "local", 4.8
    n = tags.get("lanes", "")
    lanes = int(n) if n.isdecimal() else 1 if tags.get("oneway") == "yes" else 2
    bike = sum(tags.get("cycleway:" + side) == "lane" for side in ("left", "right"))
    if tags.get("cycleway") == "lane" or tags.get("cycleway:both") == "lane":
        bike = 2
    width = 3.24 * lanes + 1.62 * bike + .68
    if bike == 2:
        return "lanes", width
    if lanes == 1 or h in ("residential", "unclassified", "living_street"):
        return "local", width
    return "road", width


def section(key, nodes):
    tags, _, all_nodes = ways[key]
    kind, default = category(tags)
    w = parse_width(tags.get("width"))
    data = dict(way=key, kind=kind, width=round(w or default, 2),
                widthSource="tag" if w else "estimate", highway=tags["highway"])
    for t in ("name", "bridge", "tunnel", "layer", "surface", "segregated", "access",
              "bicycle", "foot", "oneway", "oneway:bicycle", "cycleway", "cycleway:width",
              "cycleway:left", "cycleway:right", "footway", "crossing"):
        if t in tags:
            data[t] = tags[t]
    data["reversed"] = all_nodes.index(nodes[0]) > all_nodes.index(nodes[1])
    data["nodes"] = [[n, points[n][0], round(float(grades[n]), 3), points[n][1]] for n in nodes]
    return data


def deck_grade(name, xz):
    # Same deck datums and profile approximations as the span models.
    x, z = xz.T
    if name == "Camden":
        t = -.211 * (x + 5185) + .978 * (z + 1358)
        return 13.39 - 7.45 * np.clip((t - 227) / 171, 0, 1)
    if name == "Lowry":
        t = -.497 * (x + 3013.5) + .868 * (z + 808.7)
        return 13.03 - 8.04 * np.clip((t - 168) / 178, 0, 1)
    if name == "Hennepin":
        d = np.maximum(z - 186, 0)
        k = np.minimum(d, 28)
        return 12.744 - .000131 * (z - 74.25)**2 + .00053 * k * (2*d - k) + .000131 * (d-k)**2
    if name == "Third Avenue":
        return np.interp(-z, [-144.6, -81, 60.4, 200.3, 272.1, 361.6, 414.9],
                         [13.21, 14.28, 15.3, 15.86, 15.82, 15.06, 13.97]) + .16
    if name == "Franklin":
        t = (x - 3788)*.151 + (z + 1444)*.989 - 12
        return 9.41 - .0307 * (np.hypot(t, 27) - 27) + .0043*t
    if name == "Lake Street":
        t = (x - 6105)*-.521 + (z + 1964)*.854 - 36
        return 8.61 - .023 * (np.hypot(t, 48) - 48)
    if name == "Ford Parkway":
        t = (x - 9018)*-.515 + (z + 230)*.857
        return 6.99 + .00268*t - .000056*t*t
    return np.full(len(x), {
        "Broadway": 10.91, "Plymouth": 11.42,
        "Stone Arch": 1.18, "Tenth Avenue": 11.53, "Bridge No. 9": 3.74,
        "Washington Avenue": 10,
    }[name])


def fit(paths, links):
    # Model heights, not an engineering survey. Filter on distance, not
    # node number. Keep the independent bridge decks above the water.
    cloud = np.load(cache / "survey.npy", mmap_mode="r")
    cloud = cloud[cloud[:, 3] == 2]
    tree = cKDTree(cloud[:, [0, 2]])
    alt = cloud[:, 1] - 244.53

    def profile(parts, bank=None):
        if not parts:
            return
        ids = [parts[0][1][0]]
        decks = []
        for k, ns in parts:
            assert ids[-1] == ns[0]
            start = len(ids) - 1
            ids.extend(ns[1:])
            if "bridge" in ways[k][0]:
                decks.append((start, len(ids) - 1))
        q, s, u = sampled(position(ids), 1.5)
        y = np.median(alt[tree.query(q, 7)[1]], axis=1)
        for a, b in decks:
            keep = (u < s[a] - 3) | (u > s[b] + 3)
            if np.any(keep):
                y = np.interp(u, u[keep], y[keep])
        y = gaussian_filter1d(y, 5, mode="nearest")
        if bank is not None:
            # East River Road follows the rim above a cut. Some returns
            # fall into the trench beneath. At the BNSF underpass keep
            # the lower level and spread the climb out onto both banks.
            if bank == 1:
                y = np.maximum(y, np.interp(u, [9300, 9310, 9410, 9420], [-100, 10.1, 10, -100]))
                # The campus bypass runs under the lower Washington
                # Avenue girders. Cut the model bed for head clearance.
                y = np.minimum(y, np.interp(u, [10028, 10043, 10077, 10091], [30, -5.45, -5.45, 30]))
            if bank == 0:
                y = np.minimum(y, np.interp(u, [3651, 3656, 3668, 3673], [100, 2.83, 2.83, 100]))
            # Limit the estimated grade to about 8% between survey anchors.
            # Open the approaches to steep dips, then soften the crests.
            slope = .08 * np.diff(u)
            for i, limit in enumerate(slope):
                y[i + 1] = min(y[i + 1], y[i] + limit)
            for i in reversed(range(len(slope))):
                y[i] = min(y[i], y[i + 1] + slope[i])
            y = gaussian_filter1d(y, 3.5)
        # Hold the endpoints shared with a deck or another approach.
        fixed = [j for j, n in enumerate(ids) if n in grades]
        if fixed:
            anchors = s[fixed]
            delta = [grades[ids[j]] for j in fixed] - np.interp(anchors, u, y)
            falloff = np.minimum(abs(u - anchors[0]), abs(u - anchors[-1]))
            y += np.interp(u, anchors, delta) * np.clip(1 - falloff / 90, 0, 1)
        for n, h in zip(ids, np.interp(s, u, y)):
            grades.setdefault(n, h)

    for i, bank in enumerate(paths):
        profile(bank, i)
    for name, (_, deck), west, east in links:
        for n, h in zip(deck, deck_grade(name, position(deck))):
            grades.setdefault(n, h)
    for name, _, west, east in links:
        profile(west)
        profile(east)


def build(paths, links):
    def route_data(parts):
        return [section(k, ns) for k, ns in parts]

    crossings = []
    for name, deck, west, east in links:
        row = section(*deck)
        # Many deck ways have just two or three nodes. A straight chord
        # between heights can run through the crown of a long bridge.
        # Give the model profile its own distance axis, preserving IDs.
        xz, _, s = sampled(position(deck[1]), 5)
        y = deck_grade(name, xz)
        row["profile"] = [[round(float(t), 3), round(float(h), 3)] for t, h in zip(s, y)]
        crossings.append(dict(name=name, deck=row, west=route_data(west), east=route_data(east)))
    data = dict(source="© OpenStreetMap contributors, ODbL 1.0", columns=["node", "x", "y", "z"],
                west=route_data(paths[0]), east=route_data(paths[1]), crossings=crossings)
    paving(folder, data, ways, category, parse_width, avoid)
    (folder / "network.json").write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    if "--extract" in sys.argv or not (cache / "loop.json").exists():
        extract(cache / "mn.osm.pbf")
    ways, routes = [{int(k): v for k, v in table.items()}
                    for table in json.loads((cache / "loop.json").read_text())]
    points = {n: p for _, pts, ns in ways.values() for p, n in zip(pts, ns)}
    paths, links = connect()
    grades = {}
    fit(paths, links)
    build(paths, links)
