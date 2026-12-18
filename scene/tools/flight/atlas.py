"""Reproject open surveys into a texture for flight above one point.

Horizontal coordinate is bearing. Equal steps vertically double distance.
All layers below are prepared offline, so a turn or descent needs no I/O.
"""
import argparse
import json
from math import pi
from pathlib import Path
import warnings

import numpy as np
from PIL import Image
from pyproj import Transformer
import rasterio
from rasterio.enums import Resampling
from rasterio.errors import NotGeoreferencedWarning
from rasterio.windows import Window
from scipy.ndimage import gaussian_filter, map_coordinates

warnings.filterwarnings("ignore", category=NotGeoreferencedWarning)
RADIUS = 6371008.8
# From scene/map.py, SURVEY.md and navigation.js. Keep the camera coordinates
# separate from the surveyed origin at the sign.
X, Z = 13.2, 141
LAT = 44.9861386 + (-.8543*X - .5197*Z)/111130
LON = -93.2634441 + (.5197*X - .8543*Z)/78865
MIN, MAX = 20, 3500000
UTM = Transformer.from_crs(4326, 26915, always_xy=True)
W, H = 4096, 4096


def smooth(x, lo, hi):
    t = np.clip((x-lo)/(hi-lo), 0, 1)
    return t*t*(3-2*t)


def mix(a, b, weight):
    return a + (b-a)*weight


def sample(grid, u, v):
    # Pixel centers are half-integers in all input grids.
    coords = (v-.5, u-.5)
    return np.stack([map_coordinates(band, coords, order=1, output='f4',
                                     mode='nearest') for band in grid], axis=-1)


def read(path, size=None, window=None, count=3):
    with rasterio.open(path) as ds:
        if not size:
            size = (ds.height, ds.width) if window is None else (int(window.height), int(window.width))
        return ds.read(list(range(1, count+1)), window=window, out_shape=(count, *size),
                       resampling=Resampling.average)


def encode(path, data, quality, subsampling="4:2:0"):
    pixels = np.clip(np.rint(data), 0, 255).astype('u1')
    Image.fromarray(pixels).save(path, quality=quality, speed=6, subsampling=subsampling, max_threads=4)
    print(path.name, path.stat().st_size, flush=True)


def chart(rows):
    az = ((np.arange(W)+.5)/W-.5)*2*pi
    r = MIN*(MAX/MIN)**((rows[:, None]+.5)/H)
    # A spherical direct geodesic shares the renderer's origin and radius.
    d, lat0 = r/RADIUS, np.radians(LAT)
    sin, cos = np.sin, np.cos
    lat = np.arcsin(sin(lat0)*cos(d)+cos(lat0)*sin(d)*cos(az))
    lon = LON+np.degrees(np.arctan2(sin(az)*sin(d)*cos(lat0),
                                    cos(d)-sin(lat0)*sin(lat)))
    return r, lon, np.degrees(lat)


def blue_marble(rgb):
    # The original shaded relief uses a much darker, more saturated palette
    # than surface reflectance. Lift dark land but keep open water deep blue.
    r, g, b = np.moveaxis(rgb.astype('f4'), -1, 0)
    land = smooth(g-.72*b, 0, 27)
    target = np.stack((r*1.55+g*.18, g*1.37+.1*r, b+g*.64), axis=-1)
    light = mix(rgb, target, land[..., None])
    return np.minimum(light, 200+55*smooth(light, 200, 340))


def reflectance(levels):
    signals = np.maximum(0, levels*.0000275-.2)
    color = np.sqrt(signals[..., :3])*np.array([371, 367, 350], 'f4') + [6, 6, 3]
    water = 1-smooth(signals[..., 3], .03, .105)
    return mix(color, np.array([25, 50, 59])+color*.16, water[..., None])


def mosaic(folder, rgb, ranges):
    """Feather the scene footprints before blending with the 500 m survey."""
    from fetch import NEIGHBORS

    lo, hi = np.searchsorted(ranges, [15700, 220000])
    r, lon, lat = chart(np.arange(lo, hi))
    total = np.zeros_like(rgb[lo:hi])
    weights = np.zeros_like(lon, dtype="f4")
    grids = {}
    for scene in NEIGHBORS:
        with np.load(folder/(scene+".npz")) as image:
            zone = int(image["epsg"])
            if zone not in grids:
                grids[zone] = Transformer.from_crs(4326, zone, always_xy=True).transform(lon, lat)
            e, n = grids[zone]
            left, bottom, right, top = image["bounds"]
            sel = (e>left)&(e<right)&(n>bottom)&(n<top)
            if not sel.any():
                continue
            data = image["data"]
            _, h, w = data.shape
            u = w*(e[sel]-left)/(right-left)
            v = h*(top-n[sel])/(top-bottom)
            pixels = sample(data, u, v)
            color = reflectance(pixels)
            # Fade out no-data margins of these rotated WRS footprints.
            good = (data.min(axis=0)>6900).astype('f4')
            confidence = sample(gaussian_filter(good, 22)[None], u, v)[:, 0]
            weight = smooth(confidence, .64, .99)*(pixels.min(axis=1)>6800)
            weight *= 1-smooth(color[:, 0], 190, 245)
            total[sel] += color*weight[:, None]
            weights[sel] += weight
    source = total/np.maximum(weights[..., None], .00001)
    influence = smooth(weights, .02, .9)*(1-smooth(r, 110000, 220000))
    rgb[lo:hi] = mix(rgb[lo:hi], source, influence[..., None])


def region(folder, rgb, lights, start):
    # Only the northern half of the western hemisphere intersects this disk.
    rows = np.arange(start, H)
    radii, lon, lat = chart(rows)
    for tile, west in (("A1", -180), ("B1", -90)):
        sel = (lon >= west) & (lon < west+90)
        u = (lon[sel]-west)*240
        v = (90-lat[sel])*240
        left = max(0, int(u.min())-3)
        top = max(0, int(v.min())-3)
        window = Window(left, top, min(21600, int(u.max())+4)-left,
                        min(21600, int(v.max())+4)-top)
        day = read(folder / f"blue{tile}.jpg", window=window)
        rgb[start:][sel] = sample(day, u-left, v-top)
        del day
        light = read(folder / f"light{tile}.jpg", window=window, count=1)
        lights[start:][sel] = sample(light, u-left, v-top)[:, 0]
    rgb[start:] = blue_marble(rgb[start:])
    # Night radiance here describes a footprint, not a point source.
    lights[start:] = 167*(lights[start:]/255.)**1.3
    # The atlas compresses long distances. Low-pass the last octaves before
    # encoding so the far radial rows don't twinkle during a pan.
    for data in (rgb, lights):
        dims = (1.05, .77) + (0,)*(data.ndim-2)
        weight = smooth(radii, 250000, 1800000)
        area = data[start:]
        area[:] = mix(area, gaussian_filter(area, dims), weight if area.ndim==2 else weight[..., None])


def landsat(folder, grid, e, n):
    window = Window(2680, 650, 3840, 3840)
    values = []
    for name in ('red', 'green', 'blue', 'nir08'):
        with rasterio.open(folder / (name+'.tif')) as ds:
            inv = ~ds.window_transform(window)
            u, v = inv * (e, n)
            values.append(sample(ds.read([1], window=window), u, v))
    levels = np.concatenate(values, axis=-1)
    color = reflectance(levels)
    # Reject oblique scene borders and residual very bright clouds.
    valid = (levels.min(axis=-1)>0)*(1-smooth(color[:, :, 0], 202, 255))
    return mix(grid, color, valid[..., None])

def streets(folder):
    # Pools along mapped roads. Brightest at intersections. Locations and
    # spacing of individual lamps are illustrative.
    size = 4096
    heat = np.zeros((size, size), 'f4')
    intensity = dict(motorway=1.4, trunk=1.55, primary=1.8, secondary=1.4,
                     tertiary=1.1, residential=.72, unclassified=.66,
                     living_street=.47, pedestrian=.42, service=.22, cycleway=.15)
    for wid, tags, pts in json.loads((folder/'ways.json').read_text()):
        kind = tags.get('highway', '').removesuffix('_link')
        if kind not in intensity or tags.get('tunnel') == 'yes' or len(pts)<2:
            continue
        x, z = np.asarray(pts).T
        arc = np.r_[0, np.cumsum(np.hypot(np.diff(x), np.diff(z)))]
        length = arc[-1]
        stops = np.linspace(0, length, max(2, round(length/28)+1))
        u, v = [np.floor(np.interp(stops, arc, dim)*.5+size*.5).astype(int) for dim in (x,z)]
        keep = (u>=0)&(v>=0)&(u<size)&(v<size)
        np.add.at(heat, (v[keep], u[keep]), intensity[kind])
    return np.clip(gaussian_filter(heat, 1.9)*16 + gaussian_filter(heat, 6)*26, 0, 1)


def twin_cities(folder, rgb, lights, end):
    from metro import DX, DY, SIZE
    outer = np.load(folder/"metro.npy", mmap_mode="r")
    heat = streets(folder)
    for first in range(0, end, 256):
        stop = min(end, first+256)
        rows = np.arange(first, stop)
        r, lon, lat = chart(rows)
        az = ((np.arange(W)+.5)/W-.5)*2*pi
        east, north = r*np.sin(az), r*np.cos(az)
        # Undo the local survey's linearization before entering UTM. The
        # correction is small, but a metre matters at the water's edge.
        true = smooth(r, 4000, 25000)
        e, n = UTM.transform(mix(LON+east/78865, lon, true),
                             mix(LAT+north/111130, lat, true))
        area = rgb[first:stop]
        if r.max()>9000:
            medium = landsat(folder, area, e, n)
            area[:] = mix(medium, area, smooth(r, 29000, 60000)[..., None])

        for span in (32768,8192,2048):
            if r.min()>span*.49:
                continue
            src = read(folder / f'mn{span}.jpg')
            u = (e-479231.57)*4096/span + 2048
            v = (4981444.33-n)*4096/span + 2048
            near = sample(src, u, v)
            near *= 1-.14*smooth(r, 4500, 15600)[..., None]
            edge = np.maximum(abs(u-2048), abs(v-2048))
            area[:] = mix(near, area, smooth(edge, 1460, 2000)[..., None])

        # Add block-scale light structure to the much coarser VIIRS signal.
        luma = area.mean(axis=-1)
        roads = smooth(luma, 108, 218)
        glow = lights[first:stop]
        neighborhood = gaussian_filter(roads, (1.35, 1.35))
        block = np.minimum(255, (roads*.76+neighborhood*.46)*242)
        x = .5197*east - .8543*north + X
        z = -.8543*east - .5197*north + Z
        lamps = sample(heat[None], 2048+x*.5, 2048+z*.5)[...,0]
        city = block*.08+lamps*238
        # Resolve the VIIRS footprints into the roads passing through
        # them. Guard the inner radius of the satellite layer (9 km).
        u = (mix(LON+east/78865, lon, true)-LON)/DX + SIZE/2
        v = (LAT-mix(LAT+north/111130, lat, true))/DY + SIZE/2
        network = sample(outer[None], u, v)[..., 0]
        footprint = np.clip(glow / 136, 0, 1)
        lit = mix(1, .23+.77*np.sqrt(footprint), smooth(r, 11000, 24000))
        suburban = (network*1.22 + block*.15)*lit
        local = mix(city, suburban, smooth(r, 2450, 3850))
        # The per-pixel energy in the coarse orbital lights is much
        # lower than in the thin street network at the center.
        glow[:] = mix(local, glow, smooth(r, 18500, 46000))


def atlas(folder):
    color = np.zeros((H, W, 3), 'f4')
    lights = np.zeros((H, W), 'f4')
    ranges = MIN*(MAX/MIN)**((np.arange(H)+.5)/H)
    region(folder, color, lights, int(np.searchsorted(ranges, 9000)))
    mosaic(folder, color, ranges)
    twin_cities(folder, color, lights, int(np.searchsorted(ranges, 68000)))
    lights *= mix(1., .5, smooth(ranges[:, None], 15000, 42500))
    # Keep an uncompressed working set for checking new compression settings.
    np.save(folder/'color.npy', np.clip(color,0,255).astype('u1'))
    np.save(folder/'glow.npy', np.clip(lights,0,255).astype('u1'))


def publish(folder, destination):
    color = np.load(folder/'color.npy')
    glow = np.load(folder/'glow.npy')
    encode(destination/'meridian.avif', color, 46)
    emit = glow.reshape(H//2,2,W//2,2)
    glow = mix(emit.mean(axis=(1,3)), emit.max(axis=(1,3)), .32)
    encode(destination/'lamps.avif', glow, 50)
    earth = read(folder/'blue.jpg', size=(2048,4096))
    encode(destination/'earth.avif', blue_marble(earth.transpose(1,2,0)), 56)
    night = read(folder/'night.jpg', size=(1024,2048))
    encode(destination/'night.avif', night.transpose(1,2,0), 55)
    clouds = read(folder/'cloud.jpg', count=1)[0]
    encode(destination/'clouds.avif', clouds, 46)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path)
    parser.add_argument("destination", type=Path)
    parser.add_argument("--encode-only", action="store_true")
    args = parser.parse_args()
    args.destination.mkdir(exist_ok=True, parents=True)
    if not args.encode_only:
        atlas(args.cache)
    publish(args.cache, args.destination)
