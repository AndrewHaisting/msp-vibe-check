"""Rebuild the stadium: blender --background --factory-startup --python source/build.py -- [draft] [plain] [blend]

Writes output/raw.glb. Then run: node source/pack.mjs output/raw.glb output/master.glb"""
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'source'))
sys.dont_write_bytecode = True

import bpy

OPTIONS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
bpy.ops.wm.read_factory_settings(use_empty=True)

import bowl
import club_purple
import club_rooms
import concourse
import dressing
import envelope
import gate
import interior
import plaza
import materials
import mesh
import roof
import ship
import site_works
import two_storey_club
import west


def main():
    started = time.time()
    library = materials.build()
    for module in (envelope, roof, west, gate, site_works, plaza, ship, concourse, interior, two_storey_club, club_rooms, club_purple, dressing):
        module.build()
    bowl.build('draft' not in OPTIONS or 'seats' in OPTIONS)
    mesh.finish(library, materials.TILES, materials.TEXTURED, 'plain' not in OPTIONS)
    print('shaded in', round(time.time() - started, 1), flush=True)
    target = ROOT / 'output' / ('draft.glb' if 'draft' in OPTIONS else 'raw.glb')
    if 'blend' in OPTIONS:
        bpy.ops.wm.save_as_mainfile(filepath=str(ROOT / 'output' / 'master.blend'), compress=True)
    result = bpy.ops.export_scene.gltf(
        filepath=str(target), export_format='GLB', export_yup=True, export_gpu_instances=True,
        export_animations=False, export_skins=False, export_morph=False, export_image_format='AUTO', export_apply=False)
    if 'FINISHED' not in result:
        sys.exit(1)
    print('exported in', round(time.time() - started, 1), flush=True)


main()
