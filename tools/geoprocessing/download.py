"""Cache one 4 m national grid window from Defra WCS."""
from pathlib import Path
from subprocess import run
from urllib.parse import urlencode

RAW = Path("data/raw/lundy-dtm.tif")
URL = "https://environment.data.gov.uk/spatialdata/lidar-composite-digital-terrain-model-dtm-1m/wcs?" + urlencode([
    ("service", "WCS"), ("version", "2.0.1"), ("request", "GetCoverage"),
    ("coverageId", "13787b9a-26a4-4775-8523-806d13af58fc__Lidar_Composite_Elevation_DTM_1m"),
    ("subset", "E(212000,215500)"), ("subset", "N(143000,149000)"), ("scalefactor", "0.25"), ("format", "image/tiff")], safe="(),/")
if __name__ == "__main__" and not RAW.exists():
    RAW.parent.mkdir(parents=True, exist_ok=True)
    temp = RAW.with_suffix(".part")
    run(["curl", "-fLsS", "--retry", "3", URL, "-o", str(temp)], check=True)
    with temp.open("rb") as f:
        if f.read(4) not in [b"II*\x00", b"MM\x00*"]:
            raise ValueError(temp.read_bytes()[:500])
    temp.replace(RAW)
