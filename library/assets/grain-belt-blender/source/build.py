import sys
import time
from pathlib import Path

import bpy

ROOT = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(ROOT / 'source'), str(ROOT / '.deps')]
sys.dont_write_bytecode = True
if bpy.app.version != (5,3,1):
    raise RuntimeError('This project was built with Blender 5.3.1')
bpy.ops.wm.read_factory_settings(use_empty=True)

import artwork
import reflection
import finishes
import badge
import materials
import face
import steel
import lighting
import service
from shop import COUNT

started = time.perf_counter()
def progress(stage):
    print(f'{time.perf_counter()-started:6.2f} s    {stage}',flush=True)

def build():
    scene = bpy.context.scene
    scene.name = 'Grain Belt · Nicollet Island'
    scene.unit_settings.system = 'METRIC'
    scene.unit_settings.length_unit = 'METERS'
    progress('Baking surface maps')
    artwork.bake()
    reflection.bake()
    finishes.hardware()
    badge.proof()
    materials.create()
    progress('Cutting porcelain panels')
    face.build()
    progress('Rolling frame and fabricating steel')
    steel.build()
    progress('Installing lamps and luminous contours')
    lighting.build()
    progress('Installing services')
    service.build()
    progress(f'{len(COUNT)} distinct meshes, {sum(COUNT.values())} placements')
    bpy.context.view_layer.update()
    for area in bpy.context.screen.areas:
        if area.type == 'VIEW_3D':
            view = area.spaces.active
            view.clip_start=.001
            view.clip_end=3000
            view.region_3d.view_location=(0,0,-3.6)
            view.region_3d.view_distance=34
            view.region_3d.view_rotation=(.69,.69,.153,.153)
            view.shading.color_type='TEXTURE'
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.file.pack_all()
    progress('Saving editable assembly')
    bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'source'/'Grain Belt.blend'),compress=True)
    progress('Writing master')
    done = bpy.ops.export_scene.gltf(
        filepath=str(ROOT/'output'/'master.glb'),
        export_format='GLB',export_yup=True,export_materials='EXPORT',
        export_lights=False,export_cameras=False,export_image_format='AUTO',
        export_animations=False,export_skins=False,export_morph=False,
        export_texcoords=True,export_normals=True,export_tangents=True,export_vertex_color='ACTIVE',
        export_apply=False,export_gpu_instances=False,
    )
    if 'FINISHED' not in done:
        raise RuntimeError(done)
    progress('Complete')

build()
