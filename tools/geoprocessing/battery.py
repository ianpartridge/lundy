"""Package the unscaled EA WCS Battery window directly on its native sample centres."""
import hashlib
import json
from pathlib import Path
from subprocess import run
from urllib.parse import urlencode

import numpy as np
import rasterio
from rasterio.transform import from_origin

from download import URL as BASE_URL

WEST, NORTH, SIZE = 212386, 145542, 1153
URL = BASE_URL.split("?")[0] + "?" + urlencode([
    ("service", "WCS"), ("version", "2.0.1"), ("request", "GetCoverage"),
    ("coverageId", "13787b9a-26a4-4775-8523-806d13af58fc__Lidar_Composite_Elevation_DTM_1m"),
    ("subset", f"E({WEST},{WEST + SIZE})"), ("subset", f"N({NORTH - SIZE},{NORTH})"),
    ("format", "image/tiff")], safe="(),/")
RAW = Path("data/raw/battery-1m.tif")
OUT = Path("public/terrain/battery")

def build():
    path = RAW
    if not RAW.exists():
        RAW.parent.mkdir(parents=True, exist_ok=True)
        path = RAW.with_suffix(".part")
        run(["curl", "-fLsS", "--retry", "3", URL, "-o", str(path)], check=True)
    with rasterio.open(path) as src:
        if (src.crs.to_epsg(), src.transform, src.shape) != (27700, from_origin(WEST, NORTH, 1, 1), (SIZE, SIZE)):
            raise ValueError("Unexpected native LiDAR grid")
        heights = src.read(1, masked=True)
    valid = heights.compressed()
    if not valid.size or not np.isfinite(valid).all() or valid.min() < -327.67 or valid.max() > 327.67:
        raise ValueError("Invalid elevation range")
    if path != RAW:
        path.replace(RAW)
    OUT.mkdir(parents=True, exist_ok=True)
    packed = np.rint(heights * 100).filled(-32768).astype("<i2").tobytes()
    digest = hashlib.sha256(packed).hexdigest()
    name = f"height-{digest[:12]}.bin"
    (OUT / name).write_bytes(packed)
    manifest = dict(file=name, sha256=digest, width=SIZE, height=SIZE, step=1, west=WEST,
                    north=NORTH, origin=[213750,146000], crs="EPSG:27700", vertical="ODN",
                    scale=.01, nodata=-32768, minM=float(valid.min()), maxM=float(valid.max()),
                    valid=int(valid.size), source=URL, sourceSHA256=hashlib.sha256(RAW.read_bytes()).hexdigest(),
                    licence="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/",
                    attribution="© Environment Agency copyright and/or database right 2022. All rights reserved.")
    tmp = OUT / "manifest.tmp"
    tmp.write_text(json.dumps(manifest, indent=2) + "\n")
    tmp.replace(OUT / "manifest.json")

if __name__ == "__main__":
    build()
