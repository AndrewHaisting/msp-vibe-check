"""Download open raster inputs for atlas.py. The browser never visits these services."""
from pathlib import Path
import subprocess
import sys

import requests

NASA = "https://assets.science.nasa.gov/content/dam/science/esd/eo"
BLUE = NASA + "/images/bmng/bmng-topography/august/world.topo.200408.3x"
BLACK = NASA + "/images/imagerecords/144000/144898/BlackMarble_2016_"
STAC = "https://planetarycomputer.microsoft.com/api"
ITEM = "LC09_L2SP_027029_20230819_02_T1"
WMS = ("https://imageserver.gisdata.mn.gov/cgi-bin/wms?"
       "SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=fsa2023&STYLES="
       "&FORMAT=image/jpeg&CRS=EPSG:26915&BBOX=")


def download(url, path):
    if path.exists():
        return
    pending = path.with_suffix(".part")
    subprocess.run(["curl", "-fsSL", "--retry", "2", "--max-time", "240", url,
                    "-o", pending], check=True)
    pending.replace(path)


def landsat(folder):
    # Public access signatures are short lived. Never write them to the cache.
    missing = [band for band in ("red", "green", "blue", "nir08")
               if not (folder / (band + ".tif")).exists()]
    if not missing:
        return
    item = requests.get(f"{STAC}/stac/v1/collections/landsat-c2-l2/items/{ITEM}", timeout=30)
    item.raise_for_status()
    access = requests.get(f"{STAC}/sas/v1/token/landsat-c2-l2", timeout=30)
    access.raise_for_status()
    for band in missing:
        path = folder / (band + ".tif")
        href = item.json()["assets"][band]["href"]
        try:
            with requests.get(href + "?" + access.json()["token"], timeout=120, stream=True) as res:
                if res.status_code != 200:
                    raise RuntimeError(f"Cannot fetch {band}, status {res.status_code}")
                with path.with_suffix(".part").open("wb") as f:
                    for block in res.iter_content(1024 * 1024):
                        f.write(block)
        except requests.RequestException:
            raise RuntimeError(f"Cannot fetch {band}") from None
        path.with_suffix(".part").replace(path)


def rasters(folder):
    folder.mkdir(parents=True, exist_ok=True)
    for span in (2048, 8192, 32768):
        h = span / 2
        x, y = 479231.57, 4981444.33
        bounds = ",".join(f"{n:.2f}" for n in (x - h, y - h, x + h, y + h))
        download(WMS + bounds + "&WIDTH=4096&HEIGHT=4096", folder / f"mn{span}.jpg")
    landsat(folder)
    for tile in ("A1", "B1"):
        download(BLUE + f"21600x21600.{tile}.jpg", folder / f"blue{tile}.jpg")
        download(BLACK.replace("144898", "144897") + tile + "_gray.jpg", folder / f"light{tile}.jpg")
    download(BLUE + "21600x10800.jpg", folder / "blue.jpg")
    download(BLACK + "3km.jpg", folder / "night.jpg")
    download(NASA + "/content-feature/bluemarble/images/cloud_combined_2048.jpg", folder / "cloud.jpg")


# L2 scenes around the central, higher resolution survey. Only read overviews.
NEIGHBORS = (
    "LC08_L2SP_025029_20240831_02_T1",
    "LC08_L2SP_026028_20210814_02_T1",
    "LC08_L2SP_026029_20200811_02_T1",
    "LC08_L2SP_026030_20200811_02_T1",
    "LC09_L2SP_027028_20220901_02_T1",
    "LC08_L2SP_027030_20230811_02_T1",
    "LC08_L2SP_028028_20210812_02_T1",
    "LC08_L2SP_028029_20210812_02_T1",
    "LC08_L2SP_028030_20210727_02_T1",
    "LC08_L2SP_029028_20250713_02_T1",
    "LC09_L2SP_029029_20240803_02_T1",
)


def neighbors(folder):
    import numpy as np
    import rasterio
    import logging
    # Restrict GDAL diagnostics to avoid printing signed download locations.
    logging.getLogger("rasterio").setLevel(logging.CRITICAL)
    for scene in NEIGHBORS:
        final = folder / (scene + ".npz")
        if final.exists():
            continue
        item = requests.get(f"{STAC}/stac/v1/collections/landsat-c2-l2/items/{scene}", timeout=30)
        item.raise_for_status()
        access = requests.get(f"{STAC}/sas/v1/token/landsat-c2-l2", timeout=30)
        access.raise_for_status()
        values = []
        with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR",
                          GDAL_HTTP_MAX_RETRY=2, GDAL_HTTP_TIMEOUT=45):
            for band in ("red", "green", "blue", "nir08"):
                url = item.json()["assets"][band]["href"] + "?" + access.json()["token"]
                try:
                    with rasterio.open(url) as ds:
                        values.append(ds.read(1, out_shape=((ds.height+3)//4, (ds.width+3)//4)))
                        bounds = np.array(ds.bounds)
                        crs = ds.crs.to_epsg()
                except rasterio.errors.RasterioError:
                    raise RuntimeError(f"Cannot read {scene}, band {band}") from None
        np.savez(final, bounds=bounds, epsg=crs, data=np.stack(values))
        print(scene, crs, bounds, flush=True)


if __name__ == "__main__":
    rasters(Path(sys.argv[1]))
    neighbors(Path(sys.argv[1]))
