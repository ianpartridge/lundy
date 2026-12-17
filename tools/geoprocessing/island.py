"""Assemble six native EA composite strips and package overlapping local terrain tiles."""
import argparse
import hashlib
import json
from pathlib import Path
from subprocess import run

import numpy as np
import rasterio
from rasterio.transform import from_origin
from rasterio.windows import Window

from terrain import BOUNDS, MISSING

DATASET = "13787b9a-26a4-4775-8523-806d13af58fc"
WCS = f"https://environment.data.gov.uk/geoservices/datasets/{DATASET}/wcs"
OUT = Path("public/terrain/island")
BASE = Path("public/terrain/manifest.json")
TILE_CELLS = 96

def strip(source, y):
    path = source / f"ea_{y}.tif"
    url = (f"{WCS}?service=WCS&version=1.0.0&request=GetCoverage"
           f"&coverage={DATASET}:Lidar_Composite_Elevation_DTM_1m"
           f"&crs=EPSG:27700&format=GeoTIFF&width=5000&height=1000&bbox=211000,{y},216000,{y+1000}")
    src = path
    if not path.exists():
        source.mkdir(parents=True, exist_ok=True)
        src = path.with_suffix(".part")
        run(["curl","-fsSL","--retry","3","--max-time","180",url,"-o",str(src)],check=True)
    with rasterio.open(src) as d:
        if (d.crs.to_epsg(),d.transform,d.shape,d.count) != (27700,from_origin(211000,y+1000,1,1),(1000,5000),1):
            raise ValueError(f"Unexpected native grid in {src}")
        west,_,east,_ = BOUNDS
        heights = d.read(1, window=Window(west-211000,0,east-west,1000), masked=True)
    valid = heights.compressed()
    if not valid.size or not np.isfinite(valid).all() or valid.min() <= -327.68 or valid.max() > 327.67:
        raise ValueError(f"Invalid elevations in {src}")
    if src != path:
        src.replace(path)
    info = dict(file=path.name,url=url,sha256=hashlib.sha256(path.read_bytes()).hexdigest())
    packed = np.full(heights.shape, MISSING, dtype="<i2")
    packed[~np.ma.getmaskarray(heights)] = np.rint(valid*100).astype("<i2")
    return packed,info

def build(source):
    west,south,east,north = BOUNDS
    grid = np.full((north-south,east-west),MISSING,dtype="<i2")
    sources = []
    for y in range(south,north,1000):
        band,info = strip(source,y)
        grid[north-y-1000:north-y,:] = band
        sources.append(info)
    base=json.loads(BASE.read_text())
    if (base["west"],base["north"],base["step"],base["width"],base["height"]) != (west,north,4,875,1500):
        raise ValueError("Island patch set requires the original 4 m reference grid")
    # Crop lies offshore on all sides; no emerged samples may fall beyond the tile envelope.
    emerged = grid>0
    rows,cols=np.nonzero(emerged)
    if min(rows.min(),cols.min(),grid.shape[0]-1-rows.max(),grid.shape[1]-1-cols.max())<4:
        raise ValueError("Extend the survey bounds to include the shoreline")
    OUT.mkdir(parents=True,exist_ok=True)
    tiles=[]
    for row in range(0,base["height"]-1,TILE_CELLS):
        for col in range(0,base["width"]-1,TILE_CELLS):
            r,c=row*4+2,col*4+2
            height=4*min(TILE_CELLS,base["height"]-1-row)+1
            width=4*min(TILE_CELLS,base["width"]-1-col)+1
            block=grid[r:r+height,c:c+width]
            if block.max() < -120:
                continue
            raw=block.tobytes()
            sha=hashlib.sha256(raw).hexdigest()
            name=f"{col}-{row}-{sha[:12]}.bin"
            if not (OUT/name).exists():
                (OUT/name).write_bytes(raw)
            tiles.append(dict(col=col,row=row,west=west+c,north=north-r,width=width,height=height,
                              file=name,sha256=sha))
    info=dict(sourceProduct="Environment Agency 2022 LiDAR Composite DTM",
              attribution="© Environment Agency copyright and/or database right 2022. All rights reserved.",
              licence="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/",
              sources=sources,crs="EPSG:27700",vertical="ODN",bounds=BOUNDS,step=1,scale=.01,nodata=MISSING,
              surveyed=int(np.sum(grid!=MISSING)),emerged=int(emerged.sum()),maxM=int(grid.max())*.01,
              base=base["file"],tiles=tiles)
    tmp=OUT/"manifest.tmp"
    tmp.write_text(json.dumps(info,indent=2)+"\n")
    tmp.replace(OUT/"manifest.json")
    print(f'{len(tiles)} native tiles, {info["emerged"]:,} emerged samples, {info["maxM"]:.2f} m maximum')

if __name__ == "__main__":
    ap=argparse.ArgumentParser()
    ap.add_argument("--source",type=Path,default=Path("data/raw/island"))
    build(ap.parse_args().source)
