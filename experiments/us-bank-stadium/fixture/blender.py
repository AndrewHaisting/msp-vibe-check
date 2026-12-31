import bpy
import sys
from pathlib import Path
from math import pi

bpy.ops.wm.read_factory_settings(use_empty=True)

def finish(name, color, alpha=1):
    obj = bpy.context.object
    obj.name = name
    mat = bpy.data.materials.new(name)
    mat.use_backface_culling = alpha == 1
    inputs = mat.node_tree.nodes.get("Principled BSDF").inputs
    inputs["Base Color"].default_value = (*color, 1)
    inputs["Alpha"].default_value = alpha
    inputs["Roughness"].default_value = 1
    if alpha < 1:
        mat.surface_render_method = 'BLENDED'
    obj.data.materials.append(mat)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    return obj, inputs

bpy.ops.mesh.primitive_plane_add(size=1, location=(0,-9,3))
bpy.context.object.scale = (22,6,1)
bpy.context.object.rotation_euler.x = pi/2
finish("Glass",(.18,.46,.65),.24)
bpy.ops.mesh.primitive_plane_add(size=1, location=(0,0,7))
bpy.context.object.scale = (22,18,1)
finish("Roof",(.75,.86,.95),.52)
bpy.ops.mesh.primitive_cube_add(size=1, location=(0,-7,5))
bpy.context.object.scale = (6,.2,1)
sign, inputs = finish("Sign",(.45,.1,.04))
inputs["Emission Color"].default_value = (1,.22,.05,1)
inputs["Emission Strength"].default_value = 3
bpy.ops.mesh.primitive_cube_add(size=1)
bpy.context.object.scale = (.44,.48,.42)
seat, _ = finish("Seats",(.25,.04,.55))
group = bpy.data.objects.new("Seating", None)
bpy.context.collection.objects.link(group)
for i in range(1000):
    obj = seat if i == 0 else seat.copy()
    if i:
        bpy.context.collection.objects.link(obj)
    obj.parent = group
    row = i//40
    obj.location = ((i%40-19.5)*.53,-7.8+row*.65,.25+row*.15)
path = str(Path(__file__).parent / "out" / "blender.glb")
result = bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", export_yup=True, export_gpu_instances=True)
if "FINISHED" not in result:
    sys.exit(1)
