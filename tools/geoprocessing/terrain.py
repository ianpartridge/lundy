"""Reproject an ODN-metre GeoTIFF onto the fixed, north-up Lundy grid."""
import argparse
import hashlib
import json
from pathlib import Path
import numpy as np
import rasterio
from rasterio.transform import from_origin
from rasterio.warp import reproject, Resampling
from download import RAW, URL

BOUNDS = (212000,143000,215500,149000)
MISSING = -32768
def pack(source, step=4, out=Path("public/terrain")):
    west,south,east,north = BOUNDS
    if step <= 0 or (east-west)%step or (north-south)%step:
        raise ValueError("Spacing must divide both crop dimensions")
    width,height = (east-west)//step,(north-south)//step
    grid = np.full((height,width), np.nan, dtype="float32")
    with rasterio.open(source) as src:
        reproject(rasterio.band(src,1),grid,src_nodata=src.nodata,
                  dst_transform=from_origin(west,north,step,step),dst_crs="EPSG:27700",
                  dst_nodata=np.nan,resampling=Resampling.nearest)
    valid=np.isfinite(grid)
    if not valid.any() or grid[valid].min()<=-327.68 or grid[valid].max()>327.67:
        raise ValueError("Missing survey or invalid height range for Lundy")
    data=np.full(grid.shape,MISSING,dtype="<i2")
    data[valid]=np.rint(grid[valid]*100).astype("<i2")
    out.mkdir(parents=True,exist_ok=True)
    raw=data.tobytes()
    name="height-"+hashlib.sha256(raw).hexdigest()[:12]+".bin"
    (out/name).write_bytes(raw)
    meta=dict(width=width,height=height,step=step,west=west,north=north,origin=[213750,146000],
              crs="EPSG:27700",vertical="ODN",scale=.01,nodata=MISSING,file=name,
              source=URL if Path(source)==RAW else str(source),sourceSHA256=hashlib.sha256(Path(source).read_bytes()).hexdigest(),
              valid=int(valid.sum()),maxM=float(grid[valid].max()),minM=float(grid[valid].min()))
    temp=out/'manifest.tmp'
    temp.write_text(json.dumps(meta,indent=2))
    temp.replace(out/'manifest.json')
    return meta

if __name__ == "__main__":
    ap=argparse.ArgumentParser()
    ap.add_argument("--input",type=Path,default=RAW)
    ap.add_argument("--step",type=int,default=4)
    args=ap.parse_args()
    print(pack(args.input,args.step))
