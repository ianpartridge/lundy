"""Download lossless 10 cm WMS renderings in the Lundy project grid."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import subprocess
from PIL import Image

raw = Path("data/raw/swcm2023")
url = "https://www.coastalmonitoring.org/maps?map=/home/www/cco/lib/services/maps/etc/main-wms.map&SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&SRS=EPSG:27700&FORMAT=image/png&TRANSPARENT=TRUE&LAYERS=a2023r&STYLES="
W,H = 35000,60000
BLOCK = 4000

def get(name, x, y, w, h, scale=1):
    path = raw / (name+'.png')
    if not path.exists():
        e,n = 212000+x//10,149000-y//10
        query = f'{url}&WIDTH={w//scale}&HEIGHT={h//scale}&BBOX={e},{n-h//10},{e+w//10},{n}'
        temp = path.with_suffix('.part')
        subprocess.run(['curl','-fsSL','--retry','4','--retry-all-errors','--max-time','180',query,'-o',str(temp)],check=True)
        with Image.open(temp) as im:
            assert im.size == (w//scale,h//scale) and im.mode=='RGBA'
            im.verify()
        temp.replace(path)
    print(name, path.stat().st_size,flush=True)

def blocks():
    mask = Image.open(raw/'index.png').getchannel('A')
    for y in range(0,H,BLOCK):
        for x in range(0,W,BLOCK):
            w,h = min(BLOCK,W-x),min(BLOCK,H-y)
            if mask.crop((x//20-2,y//20-2,(x+w)//20+2,(y+h)//20+2)).getbbox():
                yield f'{x//BLOCK}-{y//BLOCK}',x,y,w,h

def mosaic():
    """Expose all saved RGBA blocks as one georeferenced GDAL raster."""
    from xml.etree import ElementTree as xml
    vrt = xml.Element('VRTDataset',rasterXSize=str(W),rasterYSize=str(H))
    xml.SubElement(vrt,'SRS').text = 'EPSG:27700'
    xml.SubElement(vrt,'GeoTransform').text = '212000,0.1,0,149000,0,-0.1'
    for i,channel in enumerate(['Red','Green','Blue','Alpha'],1):
        band = xml.SubElement(vrt,'VRTRasterBand',dataType='Byte',band=str(i))
        xml.SubElement(band,'ColorInterp').text = channel
        for name,x,y,w,h in blocks():
            path = raw/(name+'.png')
            with Image.open(path) as im:
                assert im.size==(w,h) and im.mode=='RGBA'
            source = xml.SubElement(band,'SimpleSource')
            xml.SubElement(source,'SourceFilename',relativeToVRT='1').text = path.name
            xml.SubElement(source,'SourceBand').text = str(i)
            xml.SubElement(source,'SrcRect',xOff='0',yOff='0',xSize=str(w),ySize=str(h))
            xml.SubElement(source,'DstRect',xOff=str(x),yOff=str(y),xSize=str(w),ySize=str(h))
    xml.ElementTree(vrt).write(raw/'Lundy-2023.vrt')

if __name__=='__main__':
    raw.mkdir(exist_ok=True,parents=True)
    get('index',0,0,W,H,20)
    with ThreadPoolExecutor(4) as pool:
        tasks = [pool.submit(get,*block) for block in blocks()]
        for task in tasks:
            task.result()
    mosaic()
