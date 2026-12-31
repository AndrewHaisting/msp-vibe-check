"""Matched roof evidence: resample viewer renders into the solved cameras of three federal and Commons aerials.

python3 source/photo_match.py shots GLB PREFIX        renders the three matched poses (needs node)
python3 source/photo_match.py sheets PHOTO_DIR BEFORE_PREFIX AFTER_PREFIX   writes evidence/roof
python3 source/photo_match.py measure                 prints landmark distances

PHOTO_DIR holds south.jpg and west.jpg. The north photograph is research/north-roof-ICE.jpg."""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'source'))
sys.dont_write_bytecode = True
CAMERAS = json.loads((ROOT / 'source' / 'photo_cameras.json').read_text())
FIELD_OF_VIEW = 50


def basis(eye, yaw, pitch, roll):
    forward = np.array((np.cos(pitch) * np.cos(yaw), np.sin(pitch), np.cos(pitch) * np.sin(yaw)))
    right = np.cross(forward, (0, 1, 0))
    right /= np.linalg.norm(right)
    up = np.cross(right, forward)
    return forward, right * np.cos(roll) + up * np.sin(roll), up * np.cos(roll) - right * np.sin(roll)


def project(name, points):
    camera = CAMERAS[name]
    p = np.array(camera['solve'])
    f, r, u = basis(p[:3], *p[3:6])
    d = np.atleast_2d(points) - p[:3]
    return np.c_[camera['centre'][0] + p[6] * (d @ r) / (d @ f), camera['centre'][1] - p[6] * (d @ u) / (d @ f)]


def resample(name, shot, width):
    from PIL import Image
    camera = CAMERAS[name]
    p, (l, t, w, h) = np.array(camera['solve']), camera['crop']
    image = np.asarray(Image.open(shot).convert('RGB')).astype(float)
    high, wide = image.shape[:2]
    scale = width / w
    x, y = np.meshgrid(l + (np.arange(width) + .5) / scale, t + (np.arange(round(h * scale)) + .5) / scale)
    f, r, u = basis(p[:3], *p[3:6])
    d = f + r * ((x - camera['centre'][0]) / p[6])[..., None] - u * ((y - camera['centre'][1]) / p[6])[..., None]
    g = np.array(camera['target']) - p[:3]
    ahead, right, up = basis(p[:3], np.arctan2(g[2], g[0]), np.arcsin(g[1] / np.linalg.norm(g)), 0)
    k, z = high / 2 / np.tan(np.radians(FIELD_OF_VIEW / 2)), d @ ahead
    x, y = np.clip(wide / 2 + k * (d @ right) / z - .5, 0, wide - 2), np.clip(high / 2 - k * (d @ up) / z - .5, 0, high - 2)
    a, b = x.astype(int), y.astype(int)
    fx, fy = (x - a)[..., None], (y - b)[..., None]
    return (image[b, a] * (1 - fx) + image[b, a + 1] * fx) * (1 - fy) + (image[b + 1, a] * (1 - fx) + image[b + 1, a + 1] * fx) * fy


def photograph(name, folder, width):
    from PIL import Image
    Image.MAX_IMAGE_PIXELS = None
    l, t, w, h = CAMERAS[name]['crop']
    path = ROOT / 'research' / 'north-roof-ICE.jpg' if name == 'north' else Path(folder) / (name + '.jpg')
    return Image.open(path).convert('RGB').crop((l, t, l + w, t + h)).resize((width, round(h * width / w)), Image.LANCZOS)


def sheets(folder, before, after, width=1200):
    from PIL import Image, ImageDraw
    target = ROOT / 'evidence' / 'roof'
    target.mkdir(parents=True, exist_ok=True)
    for name in CAMERAS:
        photo = photograph(name, folder, width)
        old, new = (Image.fromarray(resample(name, f'{prefix}{name}.png', width).astype('uint8')) for prefix in (before, after))
        mixed = Image.blend(photo, new, .5)
        sheet = Image.new('RGB', (width * 2, photo.height * 2))
        for k, (tile, label) in enumerate(((photo, 'Photograph'), (old, 'Checkpoint 10'), (new, 'This model'), (mixed, 'Photograph and this model, half and half'))):
            ImageDraw.Draw(tile).text((14, 12), label, fill=(255, 220, 60), font_size=28, stroke_width=3, stroke_fill=(0, 0, 0))
            sheet.paste(tile, (k % 2 * width, k // 2 * photo.height))
        sheet.save(target / f'{name}.jpg', quality=88)
        print(target / f'{name}.jpg')


def wordmark_points():
    from survey import EAST, N1, N2, N3, TIP
    unit_vector = lambda v: v / np.linalg.norm(v)
    along = unit_vector(TIP - EAST)
    normal = unit_vector(np.cross(N1 - EAST, N3 - EAST))
    normal = normal if normal[1] > 0 else -normal
    rise = np.cross(normal, along)
    rise = rise if rise @ (N2 - EAST) < 0 else -rise
    at = lambda x, y: EAST + along * (x + .39) + rise * (y - 26 + .0073 * (x - 80))
    return at, along, rise


def measure():
    from survey import EAST, N2, N3, TIP
    at, along, _ = wordmark_points()
    marks = {'shield top, east corner': (at(53.1, 14.1), (3060, 1640)), 'shield top, west corner': (at(77.95, 14.05), (3190, 1560)),
             'shield low point': (at(65.3, -4.55), (3290, 1670)), 'end of the m': (at(191.8, 0), (3750, 1310)),
             'east ridge end': (EAST, (2640, 1780)), 'prow tip': (TIP, (3860, 1070)), 'north edge bend': (N2, (3810, 1925)), 'eastern chamfer': (N3, (3370, 1985))}
    for name, (point, guide) in marks.items():
        x, y = project('north', point)[0]
        print(f'{name:26s} model at {x:7.1f} {y:7.1f}  guide {guide}, apart {np.hypot(x - guide[0], y - guide[1]):.0f} px')
    ridge = float(np.linalg.norm(TIP - EAST))
    print(f'ridge {ridge:.1f} m, east margin {53.1 + .39:.1f} m, mark width {191.8 - 53.1:.1f} m, west margin {ridge - 191.8 - .39:.1f} m')
    print(f'shield top to ridge {26 - 14.1 - .0073 * (53.1 - 80):.1f} m at the east end, x-height line of the m to ridge {26 - 10.8 - .0073 * (191.8 - 80):.1f} m at the west end')


def shots(model, prefix):
    poses = ROOT / 'evidence' / 'roof' / 'poses.json'
    poses.parent.mkdir(parents=True, exist_ok=True)
    poses.write_text(json.dumps({name: {'eye': c['solve'][:3], 'target': c['target']} for name, c in CAMERAS.items()}, indent=1))
    subprocess.run(['node', 'source/photo_shots.mjs', model, prefix, str(poses), ','.join(CAMERAS)], check=True, cwd=ROOT)


if __name__ == '__main__':
    {'shots': shots, 'sheets': sheets, 'measure': measure}[sys.argv[1]](*sys.argv[2:])
