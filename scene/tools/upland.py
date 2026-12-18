"""Fit the plateau and the walls of the downtown cuts beyond the river banks."""

import numpy as np
from scipy.spatial import cKDTree, Delaunay
import shapely as s


def ease(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


def city_survey(file):
    cloud = np.load(file, mmap_mode="r")
    ground = cloud[cloud[:, 3] == 2]
    tree = cKDTree(ground[:, (0, 2)])

    def levels(points):
        _, ids = tree.query(points, k=9)
        y = np.median(ground[ids, 1], axis=1) - 244.53
        # Keep the Hennepin cut below the deck right up to its abutment.
        x, z = points.T
        approach = (x >= 46) & (x <= 93)
        y[approach & (z > 237) & (z <= 257)] = 4.3
        y[approach & (z >= 261) & (z <= 275)] = 10.2
        return y

    return levels


def refine(points, land, shore, levels):
    # Start with the graded grid from the flight survey. Select vertices
    # by height error, keeping the existing bank, bluff and rail sections.
    steps = np.arange(-124, 125)
    axis = np.round((5.5 * steps + .00162 * steps ** 3) * 4) / 4
    grid = np.stack(np.meshgrid(axis, axis), axis=-1).reshape(-1, 2)
    room = s.contains_xy(land, *grid.T) & (shore.query(grid)[0] > 46)
    room &= cKDTree(points).query(grid)[0] > 3.8
    abutment = np.array([(x, z) for x in range(46, 94, 4) for z in (257, 261, 272)])
    xz = np.vstack((points, abutment, grid[room]))
    y = levels(xz)
    radius = np.linalg.norm(xz - [13.2, 141], axis=1)
    tolerance = .31 + radius * .00056
    selected = np.ones(len(xz), dtype=bool)
    selected[len(points) + len(abutment):] = (
        (np.indices((249, 249)) % 4).sum(axis=0).ravel()[room] == 0
    )
    for threshold in (1.55, 1, 1):
        missing = np.flatnonzero(~selected)
        tri = Delaunay(xz[selected])
        face = tri.find_simplex(xz[missing])
        basis = tri.transform[face]
        uv = np.einsum("nij,nj->ni", basis[:, :2], xz[missing] - basis[:, 2])
        weights = np.column_stack((uv, 1 - uv.sum(axis=1)))
        interp = (weights * y[selected][tri.simplices[face]]).sum(axis=1)
        error = abs(interp - y[missing])
        selected[missing[error > threshold * tolerance[missing]]] = True
    print("upland survey", selected.sum() - len(points), "added vertices")
    return xz[selected]


def blend(v, heights, levels, distance):
    # At the outer edge both datasets meet the same curved horizon.
    # Far downriver do this inland only. The low pools must keep their
    # true elevation all the way to the end of the modeled channel.
    extent = np.max(abs(v), axis=1)
    weight = ease((distance - 44) / 62) * ease((3840 - extent) / 390)
    fitted = heights + (levels(v) - heights) * weight
    radius2 = ((v - [13.2, 141]) ** 2).sum(axis=1)
    rim = ease((distance - 700) / 452) * ease((extent - 2780) / 1050)
    return (1 - rim) * fitted - rim * radius2 / (2 * 6371008.8)


def envelope(river):
    # The regular water sheet extends under the shoreline. Bound it
    # well before the terrain tapers down to the globe.
    region = river.buffer(350, quad_segs=2)
    left, bottom, right, top = region.bounds
    limits = []
    for x in np.linspace(left + 2, right - 2, 146).round():
        section = region.intersection(s.LineString([(x, bottom - 1), (x, top + 1)]))
        if not section.is_empty:
            limits.append([int(x), int(section.bounds[1]), int(section.bounds[3])])
    return limits
