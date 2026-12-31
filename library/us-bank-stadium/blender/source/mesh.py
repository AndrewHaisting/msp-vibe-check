"""Mesh accumulation and construction helpers. Points use glTF axes and are converted when finished."""
import math
import bpy
import numpy as np
from mathutils import Matrix
from mathutils.geometry import tessellate_polygon
import occlusion
from survey import V

UP = V(0, 1, 0)
SMOOTH = {'flags', 'etfe', 'gold', 'bronze', 'railing', 'stainless', 'chrome', 'steel', 'bark', 'wood', 'rock', 'gauge', 'gasket'}
parts = {}


def unit(v):
    return v / np.linalg.norm(v)


def to_blender(points):
    p = np.asarray(points, float)
    return np.c_[p[:, 0], -p[:, 2], p[:, 1]]


class Part:
    def __init__(self):
        self.points, self.faces, self.uvs = [], [], {}

    def add(self, points, faces, uvs=None):
        base = len(self.points)
        self.points.extend(points)
        for face in faces:
            if uvs is not None:
                self.uvs[len(self.faces)] = [uvs[i] for i in face]
            self.faces.append([base + i for i in face])


def part(group, material):
    return parts.setdefault((group, material), Part())


class Frame:
    """A planar working frame with u horizontal, v up the slope and w outward."""

    def __init__(self, a, b, c, outward, origin=None):
        n = unit(np.cross(b - a, c - a))
        self.n = n if n @ outward > 0 else -n
        self.u = unit(np.cross(UP, self.n)) if abs(self.n[1]) < .999 else V(1, 0, 0)
        self.v = np.cross(self.n, self.u)
        self.o = a if origin is None else origin

    def flat(self, p):
        d = p - self.o
        return d @ self.u, d @ self.v

    def at(self, u, v, w=0):
        return self.o + u * self.u + v * self.v + w * self.n


def face(group, material, points, uvs=None):
    part(group, material).add([V(*p) for p in points], [list(range(len(points)))], uvs)


def surface(group, material, loops, outward=UP):
    """Tessellate a polygon with optional hole loops."""
    points = [V(*p) for loop in loops for p in loop]
    n = unit(np.cross(points[1] - points[0], points[2] - points[1]))
    axis = int(np.argmax(np.abs(n)))
    keep = [i for i in range(3) if i != axis]
    flat = [[(*[p[i] for i in keep], 0) for p in loop] for loop in loops]
    faces = []
    for t in tessellate_polygon(flat):
        t = list(t)
        normal = np.cross(points[t[1]] - points[t[0]], points[t[2]] - points[t[0]])
        faces.append(t if normal @ outward > 0 else t[::-1])
    part(group, material).add(points, faces)


def slab(group, material, points, thickness, outward, edge=None):
    """Solid plate whose given face looks along outward and whose thickness goes the other way."""
    points = [V(*p) for p in points]
    n = sum(np.cross(points[i] - points[0], points[i + 1] - points[0]) for i in range(1, len(points) - 1))
    if n @ outward < 0:
        points, n = points[::-1], -n
    n = unit(n)
    back = [p - n * thickness for p in points]
    count = len(points)
    part(group, material).add(points + back, [list(range(count)), list(range(2 * count - 1, count - 1, -1))])
    for i in range(count):
        j = (i + 1) % count
        face(group, edge or material, [points[i], back[i], back[j], points[j]])


BOX = [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]


def block(group, material, center, x, y, z):
    corners = [center + i * x + j * y + k * z for i in (-.5, .5) for j in (-.5, .5) for k in (-.5, .5)]
    part(group, material).add(corners, BOX if np.cross(x, y) @ z > 0 else [f[::-1] for f in BOX])


def chamfered(group, material, center, x, y, z, bevel=.006):
    """Box with bevelled edges so that near surfaces catch a highlight."""
    lengths = [np.linalg.norm(a) for a in (x, y, z)]
    units = [a / n for a, n in zip((x, y, z), lengths)]
    half = [n / 2 for n in lengths]
    bevel = min(bevel, min(half) * .6)
    points, index = [], {}
    for sx in (-1, 1):
        for sy in (-1, 1):
            for sz in (-1, 1):
                s = (sx, sy, sz)
                for k in range(3):
                    index[(s, k)] = len(points)
                    points.append(center + sum(units[m] * s[m] * (half[m] - (0 if m == k else bevel)) for m in range(3)))
    corners = [(a, b, c) for a in (-1, 1) for b in (-1, 1) for c in (-1, 1)]
    faces = [[index[(c, k)] for k in range(3)] for c in corners]
    for k in range(3):
        p, q = [m for m in range(3) if m != k]
        for s in (-1, 1):
            ring = []
            for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                corner = [0, 0, 0]
                corner[k], corner[p], corner[q] = s, a, b
                ring.append(index[(tuple(corner), k)])
            faces.append(ring)
        for a in (-1, 1):
            for b in (-1, 1):
                ends = []
                for s in (-1, 1):
                    corner = [0, 0, 0]
                    corner[k], corner[p], corner[q] = s, a, b
                    ends.append(tuple(corner))
                faces.append([index[(ends[0], p)], index[(ends[1], p)], index[(ends[1], q)], index[(ends[0], q)]])
    fixed = []
    for f in faces:
        ring = [points[i] for i in f]
        outward = sum(ring) / len(ring) - center
        fixed.append(f if np.cross(ring[1] - ring[0], ring[2] - ring[0]) @ outward > 0 else f[::-1])
    part(group, material).add(points, fixed)


def extrude(group, material, shape, a, b, side, out, caps=True, closed=True):
    """Sweep a flat (side, out) shape from a to b."""
    if np.linalg.norm(b - a) < .02:
        return
    n = len(shape)
    points = [end + side * u + out * w for end in (a, b) for u, w in shape]
    area = sum(shape[i][0] * shape[(i + 1) % n][1] - shape[(i + 1) % n][0] * shape[i][1] for i in range(n))
    flip = (np.cross(side, out) @ (b - a) > 0) != (area > 0)
    faces = [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n if closed else n - 1)]
    if caps:
        faces += [list(range(n))[::-1], list(range(n, 2 * n))]
    part(group, material).add(points, [f[::-1] for f in faces] if flip else faces)


def bolt(group, p, n, radius=.018):
    """Hexagon head on a round washer, shared by every connection in the model."""
    if ('@bolt', 'chrome') not in parts:
        tube('@bolt', 'chrome', V(0, 0, 0), V(0, 0, .3), 1.75, 12)
        tube('@bolt', 'chrome', V(0, 0, .3), V(0, 0, 1.35), 1, 6, .94)
    side = np.cross(UP, n)
    side = V(1, 0, 0) if np.linalg.norm(side) < .1 else side
    place('@bolt', group, p, side, np.cross(n, unit(side)), n, radius)


CAP = [(-1, 0), (-1, .62), (-.72, 1), (.72, 1), (1, .62), (1, 0)]


def mullion(group, metal, a, b, width, out, inside, n):
    """Curtain wall member with an interior tube, gasket shadow line and bevelled pressure cap."""
    d = unit(b - a)
    side = np.cross(d, n)
    extrude(group, metal, [(u * width / 2, w * out + .012) for u, w in CAP], a, b, side, n)
    if inside > .02:
        beam(group, 'gasket', a, b, width * 1.35, .02, n)
        beam(group, metal, a - n * inside / 2, b - n * inside / 2, width * .9, inside, n)


def cuboid(group, material, center, size):
    block(group, material, V(*center), V(size[0], 0, 0), V(0, size[1], 0), V(0, 0, size[2]))


def axes(a, b, up=UP):
    d = unit(b - a)
    if abs(d @ up) > .98:
        up = V(1, 0, 0) if abs(d[0]) < .9 else V(0, 0, 1)
    side = unit(np.cross(d, up))
    return d, side, np.cross(side, d)


def beam(group, material, a, b, width, depth, up=UP):
    if np.linalg.norm(b - a) < .02:
        return
    d, side, top = axes(a, b, up)
    block(group, material, (a + b) / 2, b - a, side * width, top * depth)


def girder(group, material, a, b, width, depth, up=UP, flange=.045, web=.03):
    d, side, top = axes(a, b, up)
    for s in (-1, 1):
        offset = top * s * (depth - flange) / 2
        block(group, material, (a + b) / 2 + offset, b - a, side * width, top * flange)
    block(group, material, (a + b) / 2, b - a, side * web, top * (depth - 2 * flange))


def tube(group, material, a, b, radius, sides=8, end=None, caps=True):
    d, side, top = axes(a, b)
    end = radius if end is None else end
    rings = [[p + r * (math.cos(t) * side + math.sin(t) * top) for t in np.linspace(0, 2 * math.pi, sides, False)]
             for p, r in ((a, radius), (b, end))]
    faces = [[i, sides + i, sides + (i + 1) % sides, (i + 1) % sides] for i in range(sides)]
    if caps:
        faces += [list(range(sides)), list(range(2 * sides - 1, sides - 1, -1))]
    part(group, material).add(rings[0] + rings[1], faces)


def path_tube(group, material, points, radius, sides=8):
    for a, b in zip(points, points[1:]):
        tube(group, material, a, b, radius, sides)


def lattice(group, material, top, bottom, panels, chord, web, up=UP, posts=True, skip_chords=False):
    """Planar truss between two chord segments given as point pairs."""
    tops = [top[0] + (top[1] - top[0]) * i / panels for i in range(panels + 1)]
    lows = [bottom[0] + (bottom[1] - bottom[0]) * i / panels for i in range(panels + 1)]
    if not skip_chords:
        girder(group, material, top[0], top[1], chord, chord, up)
        girder(group, material, bottom[0], bottom[1], chord, chord, up)
    for i in range(panels):
        a, b = (tops[i], lows[i + 1]) if i % 2 else (lows[i], tops[i + 1])
        beam(group, material, a, b, web, web, up)
        if posts:
            beam(group, material, tops[i], lows[i], web * .8, web * .8, up)
    if posts:
        beam(group, material, tops[-1], lows[-1], web * .8, web * .8, up)


def crossings(polygon, axis, value):
    """Intervals where a line of constant u or v lies inside a flat polygon."""
    other = 1 - axis
    hits = []
    for p, q in zip(polygon, polygon[1:] + polygon[:1]):
        if (p[axis] > value) != (q[axis] > value):
            hits.append(p[other] + (value - p[axis]) / (q[axis] - p[axis]) * (q[other] - p[other]))
    hits.sort()
    return list(zip(hits[::2], hits[1::2]))


def curtain(group, frame, points, glass, du, dv, vertical, horizontal, anchor=(0, 0), heavy=0,
            metal='mullion', transom=None, inside=.12, edges=True):
    """Glaze a polygon and lay fins on it. Fin sizes are (width, projection)."""
    flat = [frame.flat(V(*p)) for p in points]
    face(group, glass, [frame.at(*p) for p in flat], [((u - anchor[0]) / du / 16, (v - anchor[1]) / dv / 16) for u, v in flat])
    for axis, step, size, name in ((0, du, vertical, metal), (1, dv, horizontal, transom or metal)):
        low, high = min(p[axis] for p in flat), max(p[axis] for p in flat)
        for k in range(math.ceil((low - anchor[axis]) / step), math.floor((high - anchor[axis]) / step) + 1):
            value = anchor[axis] + k * step + 1e-5
            width, out = size
            if axis == 1 and heavy and k % heavy == 0:
                width, out = width * 2.4, out * 1.25
            for a, b in crossings(flat, axis, value):
                if b - a < .15:
                    continue
                ends = [frame.at(*((value, t) if axis == 0 else (t, value))) for t in (a, b)]
                mullion(group, name, ends[0], ends[1], width, out, inside, frame.n)
    if edges:
        for p, q in zip(flat, flat[1:] + flat[:1]):
            mullion(group, metal, frame.at(*p, .02), frame.at(*q, .02), .13, .07, .2, frame.n)


def ruled_curtain(group, a, b, c, d, glass, count, rows, vertical, metal='mullion', transom=None, outward=None, inside=.14):
    """Glaze between a base edge a-b and a head edge d-c with verticals that follow the ruled surface."""
    base = [a + (b - a) * i / count for i in range(count + 1)]
    head = [d + (c - d) * i / count for i in range(count + 1)]
    n = unit(np.cross(b - a, d - a))
    n = n if outward is None or n @ outward > 0 else -n
    grid = [[p + (q - p) * j / rows for j in range(rows + 1)] for p, q in zip(base, head)]
    for i in range(count):
        for j in range(rows):
            face(group, glass, [grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]],
                 [(x / 16, y / 16) for x, y in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))])
    for p, q in zip(base, head):
        mullion(group, metal, p, q, *vertical, inside, n)
    if transom:
        for j in range(1, rows):
            for i in range(count):
                mullion(group, transom, grid[i][j], grid[i + 1][j], .045, .03, inside * .5, n)
    return n


def text(body, height, weight=0, spacing=1.0, depth=.1):
    """Return lettering as flat (u, v, w) points centred on u with the baseline at v = 0."""
    curve = bpy.data.curves.new('lettering', 'FONT')
    curve.body, curve.size, curve.align_x = body, 1, 'CENTER'
    curve.offset, curve.space_character, curve.resolution_u = weight, spacing, 2 if height < .5 else 5
    curve.extrude = .5 if depth > .015 else 0
    curve.font = lettering_font()
    item = bpy.data.objects.new('lettering', curve)
    bpy.context.collection.objects.link(item)
    bpy.context.view_layer.update()
    mesh = item.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    points = np.array([v.co[:] for v in mesh.vertices])
    faces = [list(p.vertices) for p in mesh.polygons]
    bpy.data.objects.remove(item)
    points *= (height / .73, height / .73, depth)
    return points, faces


def lettering_font():
    name = 'Inter.woff2'
    found = next((f for f in bpy.data.fonts if f.filepath.endswith(name)), None)
    return found or bpy.data.fonts.load(bpy.utils.system_resource('DATAFILES', path='fonts') + '/' + name)


def letter(group, material, frame, body, u, v, height, weight=0, spacing=1.0, depth=.1, lift=0, place=None, start=False):
    points, faces = text(body, height, weight, spacing, depth)
    if start:
        points[:, 0] -= points[:, 0].min()
    place = place or frame.at
    part(group, material).add([place(u + p[0], v + p[1], lift + depth / 2 + p[2]) for p in points], faces)
    return u + points[:, 0].max()


def place(kit, group, origin, x=V(1, 0, 0), y=UP, z=None, scale=1.0):
    """Stand an instance of a kit, authored in local x right, y up, z outward, somewhere in the model."""
    x, y = unit(x), unit(y)
    z = unit(np.cross(x, y)) if z is None else unit(z)
    y = np.cross(z, x)
    placements.setdefault((kit, group), []).append((np.c_[x, y, z] * scale, V(*origin)))


def compile_mesh(name, entries, materials, tiles, textured):
    """Join the parts of one object into a mesh with one slot per material."""
    points, faces, uvs, slots, sizes = [], [], {}, [], []
    mesh = bpy.data.meshes.new(name)
    for slot, (material, data) in enumerate(entries):
        ring, overrides = refine(data, FINE.get(material))
        start, first = len(points), len(faces)
        points.extend(data.points)
        faces.extend([[start + i for i in f] for f in ring])
        uvs.update({first + k: v for k, v in overrides.items()})
        slots += [slot] * len(ring)
        sizes += [tiles.get(material, 4) if material in textured else np.inf] * len(ring)
        mesh.materials.append(materials[material])
    mesh.from_pydata(to_blender(points).tolist(), [], faces)
    mesh.polygons.foreach_set('material_index', slots)
    smooth = [entries[s][0] in SMOOTH for s in slots]
    if any(smooth):
        mesh.polygons.foreach_set('use_smooth', smooth)
        mesh.set_sharp_from_angle(angle=math.radians(40))
    apply_uvs(mesh, uvs, np.array(sizes))
    return mesh


SWAP = np.array(((1, 0, 0), (0, 0, -1), (0, 1, 0)), float)


def matrix(turn, origin):
    result = np.eye(4)
    result[:3, :3], result[:3, 3] = SWAP @ turn @ SWAP.T, SWAP @ origin
    return result


def finish(materials, tiles, textured, shaded=True):
    """Create one object per section and material, plus instanced kits, with occlusion in UV1."""
    sections, built, kits, copies, meshes = {}, [], {}, [], {}

    def section(group):
        if group not in sections:
            sections[group] = bpy.data.objects.new(group, None)
            bpy.context.collection.objects.link(sections[group])
        return sections[group]

    for (group, name), data in parts.items():
        if group.startswith('@'):
            kits.setdefault(group, []).append((name, data))
            continue
        mesh = compile_mesh(group + ' ' + name, [(name, data)], materials, tiles, textured)
        built.append((mesh, None, name not in CLEAR))
        item = bpy.data.objects.new(mesh.name, mesh)
        bpy.context.collection.objects.link(item)
        item.parent = section(group)
    for kit, entries in kits.items():
        mesh = compile_mesh(kit[1:], entries, materials, tiles, textured)
        spots = [(group, spot) for (name, group), found in placements.items() if name == kit for spot in found]
        if not spots:
            print('kit never placed', kit, flush=True)
            continue
        turn, origin = spots[len(spots) // 2][1]
        slender = kit.startswith(SLENDER)
        built.append((mesh, (turn, origin + UP * ISOLATION * slender), True))
        copies += [(mesh, spot) for k, (_, spot) in enumerate(spots) if k != len(spots) // 2 and kit not in SPARSE and not slender]
        meshes[kit] = mesh
    if shaded:
        shade(built, copies)
    for (kit, group), found in placements.items():
        root = bpy.data.objects.new(f'{kit[1:]} · {group}', None)
        bpy.context.collection.objects.link(root)
        root.parent = section(group)
        batch = bpy.data.collections.new(root.name)
        for index, (turn, origin) in enumerate(found):
            item = bpy.data.objects.new(f'{root.name} {index}', meshes[kit])
            item.parent = root
            item.matrix_basis = Matrix(matrix(turn, origin).tolist())
            batch.objects.link(item)
        bpy.context.scene.collection.children.link(batch)
    return sections


placements = {}
SPARSE = {'@chair seat', '@chair seat_club', '@bolt', '@rock', '@grass', '@shrub', '@panel light'}
SLENDER = ('@tree', '@bollard', '@light pole', '@bench', '@litter bin', '@stanchion', '@ticket reader', '@point of sale')
ISOLATION = 500
CLEAR = {'glass_west', 'glass_side', 'glass_door', 'glass_clear', 'etfe', 'flags', 'wordmark'}
FINE = {'paving': 4.5, 'concrete': 5, 'interior': 4.5, 'soffit': 4.5, 'membrane': 9, 'deck': 9, 'terrazzo': 2.4, 'polished': 3.0, 'asphalt': 12, 'plaster': 3, 'acoustic': 9, 'taupe': 3}
LIT = ('Concourse', 'Concession', 'Norseman', 'Loft', 'Clubs', 'Entrance hall', 'Building services', 'Wayfinding', 'Bowl stairs')


def refine(data, limit):
    """Split oversized flat faces so that per-corner occlusion has somewhere to vary."""
    if not limit:
        return data.faces, data.uvs
    faces, uvs = [], {}
    points = data.points
    for index, polygon in enumerate(data.faces):
        ring = np.array([points[i] for i in polygon])
        if index in data.uvs or np.ptp(ring, axis=0).max() < limit * 1.3:
            if index in data.uvs:
                uvs[len(faces)] = data.uvs[index]
            faces.append(polygon)
            continue
        if len(polygon) == 3:
            stack = [list(polygon)]
        else:
            n = np.abs(np.cross(ring[1] - ring[0], ring[2] - ring[0]))
            keep = [i for i in range(3) if i != int(np.argmax(n))]
            stack = [[polygon[k] for k in t] for t in tessellate_polygon([[(*p[keep], 0) for p in ring]])]
            normal = np.cross(ring[1] - ring[0], ring[2] - ring[0])
            stack = [t if np.cross(points[t[1]] - points[t[0]], points[t[2]] - points[t[0]]) @ normal > 0 else t[::-1] for t in stack]
        middles = {}
        while stack:
            t = stack.pop()
            spans = [np.linalg.norm(points[t[k]] - points[t[(k + 1) % 3]]) for k in range(3)]
            k = int(np.argmax(spans))
            if spans[k] <= limit:
                faces.append(t)
                continue
            a, b, c = t[k], t[(k + 1) % 3], t[(k + 2) % 3]
            key = (min(a, b), max(a, b))
            if key not in middles:
                middles[key] = len(points)
                points.append((points[a] + points[b]) / 2)
            m = middles[key]
            stack += [[a, m, c], [m, b, c]]
    return faces, uvs


def arrays(mesh):
    count = len(mesh.polygons)
    points = np.empty(len(mesh.vertices) * 3, np.float32)
    mesh.vertices.foreach_get('co', points)
    normals = np.empty(count * 3, np.float32)
    mesh.polygons.foreach_get('normal', normals)
    totals, starts = np.empty(count, int), np.empty(count, int)
    mesh.polygons.foreach_get('loop_total', totals)
    mesh.polygons.foreach_get('loop_start', starts)
    loops = np.empty(len(mesh.loops), int)
    mesh.loops.foreach_get('vertex_index', loops)
    return points.reshape(-1, 3), loops, starts, totals, normals.reshape(-1, 3)


def moved(entry, spot):
    if spot is None:
        return entry
    points, loops, starts, totals, normals = entry
    change = matrix(*spot)
    size = np.linalg.norm(change[:3, 0])
    return points @ change[:3, :3].T + change[:3, 3], loops, starts, totals, normals @ change[:3, :3].T / size


def opaque(mesh, entry):
    """Drop glazing faces so that they do not darken what they cover."""
    points, loops, starts, totals, normals = entry
    clear = [slot for slot, material in enumerate(mesh.materials) if material.name in CLEAR or material.name == 'mat']
    if not clear:
        return entry
    slots = np.empty(len(totals), int)
    mesh.polygons.foreach_get('material_index', slots)
    keep = ~np.isin(slots, clear)
    kept = np.repeat(keep, totals)
    return points, loops[kept], starts[keep], totals[keep], normals[keep]


def see_open_side(openness, samples, positions, normals, blockers):
    """Sheets drawn once are seen from both sides, so one that faces a sealed gap takes the openness of its other side."""
    chosen, at = [], 0
    for corner, center, _, owner in samples:
        middle = at + len(corner)
        faces = np.arange(middle, middle + len(center))
        shut = openness[faces] < .16
        chosen.append(np.c_[at + np.flatnonzero(shut[owner]), faces[owner[shut[owner]]]])
        chosen.append(np.c_[faces[shut], faces[shut]])
        at = middle + len(center)
    probe, face_probe = np.concatenate(chosen).T
    other = np.zeros(len(openness))
    other[probe] = .1 + .9 * occlusion.measure(positions[probe] - normals[probe] * .024, -normals[probe], blockers)
    better = other[face_probe] > .4
    openness = openness.copy()
    openness[probe[better]] = other[probe[better]]
    return openness


def shade(built, copies):
    targets = [(mesh, spot) for mesh, spot, solid in built if solid]
    data = [moved(arrays(mesh), spot) for mesh, spot in targets]
    blockers = [opaque(mesh, entry) for (mesh, _), entry in zip(targets, data)]
    blockers += [moved(opaque(mesh, arrays(mesh)), spot) for mesh, spot in copies]
    samples = [occlusion.corner_samples(*entry) for entry in data]
    positions = np.concatenate([part for corner, center, _, _ in samples for part in (corner, center)])
    normals = np.concatenate([part for entry, (_, _, direction, _) in zip(data, samples) for part in (direction, entry[4])])
    openness = .1 + .9 * occlusion.measure(positions, normals, blockers)
    print('occlusion probes', len(positions), flush=True)
    openness = see_open_side(openness, samples, positions, normals, blockers)
    at = 0
    for (mesh, _), (corner, center, _, owner) in zip(targets, samples):
        middle = at + len(corner)
        at_end = middle + len(center)
        shut = np.mean(openness[middle:at_end] < .102)
        if shut > .2:
            print('mostly enclosed', mesh.name, round(shut, 2), len(center), flush=True)
        value = np.maximum(openness[at:middle], openness[middle:at_end][owner] * .55)
        store(mesh, floor_of(mesh.name) + (1 - floor_of(mesh.name)) * value)
        at = at_end


def floor_of(name):
    """Least light a surface keeps: lit rooms and pale-reflecting seat rows never fall to full black."""
    if name.startswith(LIT) or name.startswith('club '):
        return .4
    return .42 if name.startswith('chair') else 0


def store(mesh, value):
    value = np.round(np.clip(value, 0, 1) * occlusion.LEVELS) / occlusion.LEVELS
    layer = mesh.uv_layers.get('Occlusion') or mesh.uv_layers.new(name='Occlusion', do_init=False)
    layer.data.foreach_set('uv', np.c_[np.clip(value, .01, .99), np.full(len(value), .5)].astype(np.float32).ravel())


def apply_uvs(mesh, overrides, sizes):
    points, loops, starts, totals, normals = arrays(mesh)
    owner = np.repeat(np.arange(len(totals)), totals)
    p = points[loops]
    u = np.c_[-normals[:, 1], normals[:, 0], np.zeros(len(normals))]
    size = np.linalg.norm(u, axis=1)
    u = np.where((size > .02)[:, None], u / np.maximum(size, .02)[:, None], (1, 0, 0))
    v = np.cross(normals, u)
    uv = np.c_[(p * u[owner]).sum(1), (p * v[owner]).sum(1)] / sizes[owner][:, None]
    for polygon, values in overrides.items():
        uv[starts[polygon]:starts[polygon] + totals[polygon]] = values
    mesh.uv_layers.new(name='UVMap').data.foreach_set('uv', uv.astype(np.float32).ravel())
    store(mesh, np.ones(len(p)))
