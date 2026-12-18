import osmium as o, json
from pathlib import Path

root = Path(".overnight-viewer")


def local(lon, lat):
    e, n = (lon + 93.2634441) * 78865, (lat - 44.9861386) * 111130
    return (round(0.5197 * e - 0.8543 * n, 1), round(-0.8543 * e - 0.5197 * n, 1))


def near(loc):
    return -93.302 < loc.lon < -93.175 and 44.894 < loc.lat < 45.054


def path(nodes):
    return [local(n.lon, n.lat) for n in nodes if n.location.valid()]


features = []
for f in (
    o.FileProcessor(root / "mn.osm.pbf")
    .with_locations()
    .with_areas(o.filter.KeyFilter("water", "natural", "landuse", "place"))
    .with_filter(o.filter.EntityFilter(o.osm.WAY | o.osm.AREA))
    .with_filter(
        o.filter.KeyFilter(
            "bridge",
            "water",
            "waterway",
            "natural",
            "landuse",
            "man_made",
            "building",
            "place",
            "railway",
            "highway",
        )
    )
):
    if f.is_area():
        if not (
            f.tags.get("water")
            or f.tags.get("natural") in ("water", "wood", "beach")
            or f.tags.get("place") in ("islet", "island")
            or f.tags.get("landuse") in ("industrial", "forest")
        ):
            continue
        for ring in f.outer_rings():
            if any(n.location.valid() and near(n.location) for n in ring):
                features.append(
                    [
                        f.orig_id(),
                        dict(f.tags),
                        path(ring),
                        [path(r) for r in f.inner_rings(ring)],
                    ]
                )
    elif len(f.nodes) and any(
        n.location.valid() and near(n.location)
        for n in (f.nodes[0], f.nodes[len(f.nodes) // 2], f.nodes[-1])
    ):
        features.append([f.id, dict(f.tags), path(f.nodes), None])
print(len(features))
json.dump(features, open(root / "features.json", "w"), separators=(",", ":"))
