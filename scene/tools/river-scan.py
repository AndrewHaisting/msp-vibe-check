from survey import samples
from pathlib import Path
import numpy as np

cache = Path(".overnight-viewer")
pts = [
    (-93.283, 45.04),
    (-93.281, 45.032),
    (-93.278, 45.023),
    (-93.277, 45.015),
    (-93.273, 45.006),
    (-93.273, 44.999),
    (-93.27, 44.99),
    (-93.262, 44.985),
    (-93.253, 44.98),
    (-93.244, 44.977),
    (-93.235, 44.973),
    (-93.226, 44.971),
    (-93.222, 44.966),
    (-93.215, 44.961),
    (-93.214, 44.952),
    (-93.209, 44.945),
    (-93.202, 44.939),
    (-93.197, 44.931),
    (-93.2, 44.923),
    (-93.201, 44.914),
    (-93.194, 44.906),
]
regions = []
for lon, lat in pts:
    e, n = (lon + 93.2634441) * 78865, (lat - 44.9861386) * 111130
    x, z = 0.5197 * e - 0.8543 * n, -0.8543 * e - 0.5197 * n
    regions.append((x - 900, x + 900, z - 900, z + 900, 7))
data = samples(
    cache, False, regions, (-8000, 13000, -6000, 2000, 195, 600), min_tile_height=202
)
np.save(cache / "survey.npy", data)
print(np.unique(data[:, 3], return_counts=True))
