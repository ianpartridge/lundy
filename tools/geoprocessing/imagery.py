"""Windowed read of the Sentinel-2 cloud-optimized GeoTIFF into the DTM grid."""
import rasterio
from rasterio.vrt import WarpedVRT
from rasterio.enums import Resampling
from rasterio.transform import from_origin
from pathlib import Path

URL = "https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/30/U/UB/2024/9/S2A_30UUB_20240918_0_L2A/TCI.tif"
def build():
    out = Path("public/terrain/colour.png")
    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR", CPL_VSIL_CURL_ALLOWED_EXTENSIONS=".tif"), rasterio.open(URL) as source:
        with WarpedVRT(source, crs="EPSG:27700", transform=from_origin(212000,149000,10,10), width=350,height=600,resampling=Resampling.bilinear) as grid:
            rgb=grid.read([1,2,3])
    if rgb.max()==0: raise ValueError("Empty image")
    with rasterio.open(out.with_suffix(".tmp"), "w", driver="PNG", width=350,height=600,count=3,dtype="uint8") as dest:
        dest.write(rgb)
    out.with_suffix(".tmp").replace(out)
if __name__ == "__main__": build()
