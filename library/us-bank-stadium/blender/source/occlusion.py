"""Geometric ambient occlusion, sampled per face corner and stored as a ramp coordinate in UV1.

No sun, lamp or sky colour is involved. Geometry Nodes raycasts measure how much of the hemisphere
above each face corner is open within REACH metres.
"""
import math
import bpy
import numpy as np

REACH = 9.0
RAYS = 36
LEVELS = 48


def corner_samples(points, loops, starts, totals, normals):
    owner = np.repeat(np.arange(len(totals)), totals)
    corners = points[loops]
    centers = np.add.reduceat(corners, starts, axis=0) / totals[:, None]
    toward = centers[owner] - corners
    distance = np.linalg.norm(toward, axis=1, keepdims=True)
    inset = corners + toward * np.minimum(.22, .1 / np.maximum(distance, 1e-6))
    return inset + normals[owner] * .012, centers + normals * .012, normals[owner], owner


def merged(meshes):
    points, loops, totals, base = [], [], [], 0
    for co, index, _, count, _ in meshes:
        points.append(co)
        loops.append(index + base)
        totals.append(count)
        base += len(co)
    points, loops, totals = map(np.concatenate, (points, loops, totals))
    mesh = bpy.data.meshes.new('occluder')
    mesh.vertices.add(len(points))
    mesh.vertices.foreach_set('co', points.astype(np.float32).ravel())
    mesh.loops.add(len(loops))
    mesh.loops.foreach_set('vertex_index', loops.astype(np.int32))
    mesh.polygons.add(len(totals))
    mesh.polygons.foreach_set('loop_start', np.r_[0, np.cumsum(totals)[:-1]].astype(np.int32))
    mesh.update()
    return mesh


def raycaster(target):
    tree = bpy.data.node_groups.new('openness', 'GeometryNodeTree')
    tree.interface.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry')
    tree.interface.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry')
    source, sink = tree.nodes.new('NodeGroupInput'), tree.nodes.new('NodeGroupOutput')
    info = tree.nodes.new('GeometryNodeObjectInfo')
    info.inputs['Object'].default_value = target
    aim = tree.nodes.new('GeometryNodeInputNamedAttribute')
    aim.data_type = 'FLOAT_VECTOR'
    aim.inputs['Name'].default_value = 'aim'
    cast = tree.nodes.new('GeometryNodeRaycast')
    cast.inputs['Ray Length'].default_value = REACH
    keep = tree.nodes.new('GeometryNodeStoreNamedAttribute')
    keep.data_type, keep.domain = 'FLOAT', 'POINT'
    keep.inputs['Name'].default_value = 'distance'
    choose = tree.nodes.new('GeometryNodeSwitch')
    choose.input_type = 'FLOAT'
    choose.inputs['False'].default_value = REACH
    link = tree.links.new
    link(info.outputs['Geometry'], cast.inputs['Target Geometry'])
    link(aim.outputs['Attribute'], cast.inputs['Ray Direction'])
    link(cast.outputs['Is Hit'], choose.inputs['Switch'])
    link(cast.outputs['Hit Distance'], choose.inputs['True'])
    link(source.outputs[0], keep.inputs['Geometry'])
    link(choose.outputs[0], keep.inputs['Value'])
    link(keep.outputs[0], sink.inputs[0])
    return tree


def measure(positions, normals, meshes):
    scene = bpy.context.scene
    blocker = bpy.data.objects.new('occluder', merged(meshes))
    cloud = bpy.data.meshes.new('probes')
    count = len(positions)
    cloud.vertices.add(count)
    cloud.vertices.foreach_set('co', positions.astype(np.float32).ravel())
    cloud.attributes.new('aim', 'FLOAT_VECTOR', 'POINT')
    probes = bpy.data.objects.new('probes', cloud)
    for item in (blocker, probes):
        scene.collection.objects.link(item)
    probes.modifiers.new('openness', 'NODES').node_group = raycaster(blocker)
    helper = np.where(np.abs(normals[:, 2:3]) < .9, (0, 0, 1), (1, 0, 0))
    u = np.cross(helper, normals)
    u /= np.maximum(np.linalg.norm(u, axis=1, keepdims=True), 1e-9)
    v = np.cross(normals, u)
    openness = np.zeros(count)
    distance = np.empty(count, np.float32)
    for k in range(RAYS):
        radius, turn = math.sqrt((k + .5) / RAYS), k * 2.399963
        aim = u * radius * math.cos(turn) + v * radius * math.sin(turn) + normals * math.sqrt(1 - radius * radius)
        cloud.attributes['aim'].data.foreach_set('vector', aim.astype(np.float32).ravel())
        cloud.update_tag()
        bpy.context.view_layer.update()
        result = probes.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
        result.attributes['distance'].data.foreach_get('value', distance)
        openness += np.minimum(distance / REACH, 1) ** .6
    for item in (probes, blocker):
        mesh = item.data
        bpy.data.objects.remove(item)
        bpy.data.meshes.remove(mesh)
    return openness / RAYS
