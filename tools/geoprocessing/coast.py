"""Extract SS square tidal lines that intersect the Lundy study area."""
import io,json,zipfile,hashlib
from pathlib import Path
import shapefile
from subprocess import run
url='https://api.os.uk/downloads/v1/products/OpenMapLocal/downloads?area=SS&format=ESRI%C2%AE+Shapefile&redirect'
src=Path("data/raw/openmap-ss.zip")
if not src.exists():
    src.parent.mkdir(parents=True,exist_ok=True)
    run(["curl","-fLsS",url,"-o",str(src.with_suffix(".part"))],check=True)
    src.with_suffix(".part").replace(src)
if hashlib.md5(src.read_bytes()).hexdigest() != "4ba420da476be2b61d0965da557f3a4a":
    raise ValueError("OS release changed. Verify provenance before adopting a new release.")
with zipfile.ZipFile(src) as archive:
    files={ext:io.BytesIO(archive.read(next(n for n in archive.namelist() if n.endswith("SS_TidalBoundary."+ext)))) for ext in ("shp","shx","dbf")}
    layer=shapefile.Reader(**files)
    lines=[]
    for f in layer.iterShapeRecords(bbox=[212000,143000,215500,149000]):
        s=f.shape
        for a,b in zip(s.parts,list(s.parts[1:])+[len(s.points)]):
            points=[[round(x,1),round(y,1)] for x,y in s.points[a:b]]
            lines.append(dict(kind=f.record.as_dict(),points=points))
    print(len(lines),lines[0]["kind"])
    Path("public/terrain/tidal.json").write_text(json.dumps(lines,separators=(',',':')))
