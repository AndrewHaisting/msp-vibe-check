"""Check that people can walk each public concourse, from the exported model.

blender --background --factory-startup --python source/circulation.py -- MODEL.glb OUT_FOLDER

Every cell of a 0.4 m grid is open when a ray dropped from head height reaches the floor. The open area,
shrunk by half a shoulder width, is flooded from a start point. Green is reachable, red is cut off, dark is
furniture or walls. Prints the reachable share and whether each named point can be reached."""
import sys
from collections import deque

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

CELL = .4
LEVELS = {
    'main': (16.6, (-117.7, 4.0), {'field rail at section 142': (-97.9, -12.6), '1st and Fry': (-110.6, -19), 'Polaris Club door': (-50.2, -69.6), 'Red Zone Grill, 106': (-47, -86),
                                  'Rusty Taco, 105': (-60, -89), 'Gold Lobby': (-39.6, -94.5), 'Union, 111': (30, -96), 'Curds N Cakes, 114': (72, -76), 'Pothole Pizza, 114': (90, -64),
                                  'east rail': (103, -8), 'Rusty Taco, 122': (117, 27), 'North Star Grill, 124': (101, 56), '1st and Fry, 129': (58, 85), 'Purple Lobby': (10.5, 94.5),
                                  'North Star Grill, 132': (-45, 93), 'south-west rail': (-66, 70)}),
    'upper': (33.3, (0, -78), {'section 304': (-104, -58.7), 'section 325': (114.3, -26.7)}),
}


def tree_of(low, high):
    points, faces, base = [], [], 0
    for item in bpy.context.evaluated_depsgraph_get().object_instances:
        if item.object.type != 'MESH' or not len(item.object.data.vertices):
            continue
        matrix, mesh = np.array(item.matrix_world), item.object.data
        if (mesh.materials and mesh.materials[0].name == 'light_bar') or 'chair' in item.object.name:
            continue
        co = np.empty(len(mesh.vertices) * 3, np.float32)
        mesh.vertices.foreach_get('co', co)
        co = co.reshape(-1, 3) @ matrix[:3, :3].T + matrix[:3, 3]
        mesh.calc_loop_triangles()
        tri = np.empty(len(mesh.loop_triangles) * 3, np.int32)
        mesh.loop_triangles.foreach_get('vertices', tri)
        tri = tri.reshape(-1, 3)
        z = co[tri][..., 2]
        keep = (z.max(1) > low) & (z.min(1) < high)
        if keep.any():
            points.append(co)
            faces.append(tri[keep] + base)
            base += len(co)
    return BVHTree.FromPolygons(np.concatenate(points).tolist(), np.concatenate(faces).tolist())


def survey(y, start, marks):
    tree = tree_of(y - .3, y + 2.1)
    xs, zs = np.arange(-128, 134, CELL), np.arange(-112, 112, CELL)
    down = Vector((0, 0, -1))
    floor = np.zeros((len(zs), len(xs)), bool)
    solid = np.zeros_like(floor)
    for i, z in enumerate(zs):
        for j, x in enumerate(xs):
            hit = tree.ray_cast(Vector((x, -z, y + 1.9)), down, 2.1)
            if hit[3] is not None:
                floor[i, j] = abs(1.9 - hit[3]) < .12
                solid[i, j] = not floor[i, j]
    room = floor.copy()
    for shift in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        room &= np.roll(floor, shift, (0, 1))
    for height in (.5, 1.2):
        for i, j in np.argwhere(room):
            origin = Vector((xs[j], -zs[i], y + height))
            if any(tree.ray_cast(origin, Vector(d), .32)[0] is not None for d in ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0))):
                room[i, j] = False
    cell = lambda p: (int(round((p[1] - zs[0]) / CELL)), int(round((p[0] - xs[0]) / CELL)))
    free = np.argwhere(room)
    first = tuple(free[np.argmin(((free - cell(start)) ** 2).sum(1))])
    seen = np.zeros_like(room)
    seen[first] = True
    queue = deque([first])
    while queue:
        i, j = queue.popleft()
        for a, b in ((i + 1, j), (i - 1, j), (i, j + 1), (i, j - 1)):
            if 0 <= a < room.shape[0] and 0 <= b < room.shape[1] and room[a, b] and not seen[a, b]:
                seen[a, b] = True
                queue.append((a, b))
    print(f'open floor {room.sum() * CELL ** 2:.0f} m2, reachable {seen.sum() / room.sum():.1%}')
    reached = np.argwhere(seen)
    for name, p in marks.items():
        gap = np.sqrt(((reached - cell(p)) ** 2).sum(1).min()) * CELL
        print(f'  {name:28s} nearest reachable floor {gap:.1f} m away')
    picture = np.full((*room.shape, 3), .93)
    picture[solid] = (.2, .2, .22)
    picture[floor] = (.8, .82, .8)
    picture[room & ~seen] = (.85, .25, .2)
    picture[seen] = (.3, .68, .42)
    return picture


def write(path, picture):
    big = np.repeat(np.repeat(picture, 3, 0), 3, 1)[::-1]
    image = bpy.data.images.new('map', big.shape[1], big.shape[0])
    image.pixels.foreach_set(np.dstack((big, np.ones(big.shape[:2]))).astype(np.float32).ravel())
    image.filepath_raw, image.file_format = path, 'PNG'
    image.save()


def main():
    model, folder = sys.argv[sys.argv.index('--') + 1:]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=model)
    for name, (y, start, marks) in LEVELS.items():
        print(name, 'concourse at', y)
        write(f'{folder}/circulation-{name}.png', survey(y, start, marks))


main()
