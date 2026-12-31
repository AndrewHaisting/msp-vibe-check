import json
import sys
from pathlib import Path

import bpy

bpy.ops.wm.read_factory_settings(use_empty=True)
palette = json.loads(Path(__file__).with_name("fixture.json").read_text())
for i, (name, rgb) in enumerate(palette):
    material = bpy.data.materials.new(name)
    inputs = material.node_tree.nodes.get("Principled BSDF").inputs
    inputs["Base Color"].default_value = (0.06, 0.06, 0.06, 1)
    inputs["Emission Color"].default_value = (*rgb, 1)
    inputs["Emission Strength"].default_value = 1
    bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=1, depth=0.5)
    lamp = bpy.context.object
    lamp.data.materials.append(material)
    lamp.rotation_euler.x = 1.5707963267948966
    lamp.location = (3 * (i - 2), 0, -2)
    other = lamp.copy()
    other.location.z = 2
    bpy.context.collection.objects.link(other)

result = bpy.ops.export_scene.gltf(filepath=sys.argv[-1], export_format="GLB", export_yup=True)
if "FINISHED" not in result:
    raise RuntimeError(result)
