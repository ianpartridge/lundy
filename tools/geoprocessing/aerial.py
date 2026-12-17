"""Build the terrain-aligned KTX2 pyramid from lossless SWCM exports."""
import json, platform, subprocess, sys, time
from functools import lru_cache
from pathlib import Path
from tempfile import TemporaryDirectory
from hashlib import sha256
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
from swcm import blocks, raw, BLOCK, W, H, url

terrain = Path('public/terrain')
dest = terrain/'aerial'
arch = {'aarch64':'arm64','x86_64':'x64'}.get(platform.machine(),platform.machine())
encoder = Path('node_modules/@gpu-tex-enc/basis/bin') / (sys.platform+'-'+arch) / 'basisu'
grid = json.loads((terrain/'manifest.json').read_text())
land = np.fromfile(terrain/grid['file'], '<i2').reshape(grid['height'],grid['width']) >= -120
sources = {(x//BLOCK,y//BLOCK):raw/(name+'.png') for name,x,y,w,h in blocks()}
# The first overview vertex is 2 m inside the survey. Each native mesh
# spans 96 m. Include 32 extra texels on each edge for texture filtering.
def tiles():
    # Small isolated rocks may be absent in the downsampled 4 m DTM.
    native = set()
    inventory = json.loads((terrain/'island/manifest.json').read_text())
    for patch in inventory['tiles']:
        data = np.fromfile(terrain/'island'/patch['file'],'<i2').reshape(patch['height'],patch['width'])
        for row in range(0,patch['height']-1,96):
            for col in range(0,patch['width']-1,96):
                if data[row:row+97,col:col+97].max() >= -120:
                    for level in range(6):
                        native.add((level,(4*patch['col']+col)//(96<<level),
                                    (4*patch['row']+row)//(96<<level)))
    for level in range(6):
        step = 24 << level
        for y in range(0,land.shape[0],step):
            for x in range(0,land.shape[1],step):
                if (level,x//step,y//step) in native or land[max(0,y-2):y+step+3,max(0,x-2):x+step+3].any():
                    yield level,x//step,y//step

def region(tile):
    level,i,j = tile
    scale = 1<<level
    x,y = [20+(k*960-32)*scale for k in (i,j)]
    size = 1024*scale
    for b in range(y//BLOCK,(y+size-1)//BLOCK+1):
        for a in range(x//BLOCK,(x+size-1)//BLOCK+1):
            if (a,b) in sources:
                yield sources[a,b],a*BLOCK-x,b*BLOCK-y

@lru_cache(8)
def read(path):
    return Image.open(path).convert('RGB')

def render(tile):
    scale = 1<<tile[0]
    # Both the mesh origin and all export boundaries are divisible by
    # four pixels. Assemble at that common resolution before reducing
    # more to avoid introducing black lines where blocks meet.
    factor = min(scale,4)
    size = 1024*scale//factor
    image = Image.new('RGB',(size,size))
    for path,x,y in region(tile):
        left,top = max(0,-x),max(0,-y)
        right,bottom = min(BLOCK,1024*scale-x),min(BLOCK,1024*scale-y)
        piece = read(path).crop((left,top,right,bottom))
        if factor>1: piece = piece.resize((piece.width//factor,piece.height//factor),Image.Resampling.BOX)
        image.paste(piece,((x+left)//factor,(y+top)//factor))
    return image if size==1024 else image.reduce(size//1024)

def encode(tile):
    key = '-'.join(map(str,tile))
    with TemporaryDirectory() as tmp:
        source = Path(tmp)/'rgb.png'
        target = Path(tmp)/'tile.ktx2'
        render(tile).save(source,compress_level=0)
        subprocess.run([encoder,'-ktx2','-mipmap','-q','160','-comp_level','1',
                        '-max_threads','2','-file',source,'-output_file',target],
                       check=True,stdout=subprocess.DEVNULL)
        data = target.read_bytes()
        filename = f'{key}-{sha256(data).hexdigest()[:12]}.ktx2'
        (dest/filename).write_bytes(data)
        return key,filename

def build():
    dest.mkdir(parents=True,exist_ok=True)
    pending = list(tiles())
    files = {}
    with ThreadPoolExecutor(3) as pool:
        while pending:
            ready = [t for t in pending if all(p.exists() for p,_,_ in region(t))]
            if not ready:
                if '--wait' not in sys.argv: raise RuntimeError('Download missing blocks first')
                time.sleep(5)
                continue
            for key,name in pool.map(encode,ready):
                files[key]=name
            pending = [t for t in pending if t not in ready]
            print(len(files),'encoded,',len(pending),'pending',flush=True)
    publish(files)

def publish(files):
    Image.open(raw/'index.png').convert('RGB').save(dest/'small.webp',quality=84)
    overview = Image.new('RGB',(W//10,H//10))
    hashes = {}
    for (a,b),path in sources.items():
        im = read(path)
        overview.paste(im.resize((im.width//10,im.height//10),Image.Resampling.BOX),(400*a,400*b))
        hashes[path.name]=sha256(path.read_bytes()).hexdigest()
    (raw/'checksums.json').write_text(json.dumps(hashes,indent=2))
    overview.save(dest/'overview.webp',quality=84)
    manifest = dict(source=url,credit='Southwest Coastal Monitoring, 2023',
                    licence='https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/',
                    grid=grid['file'],tiles=files)
    (dest/'manifest.json').write_text(json.dumps(manifest,sort_keys=True,indent=2)+'\n')

if __name__=='__main__':
    build()
