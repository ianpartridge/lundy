"""Sample disjoint island sites without allocating a full-island 10 cm raster."""
import argparse
import json
from pathlib import Path
import numpy as np
from PIL import Image
import rasterio
from village import fit, PAD, read_grid

OUT = Path('public/landmarks')
SIZE = 1024


def build(raw):
    sites = json.loads(Path('config/landmarks/roofs.json').read_text())
    atlas = np.zeros((SIZE, SIZE, 3), np.uint8)
    surveys = []
    patches = []
    with rasterio.open('data/raw/swcm2023/Lundy-2023.vrt') as aerial:
        assert aerial.crs.to_epsg() == 27700 and aerial.res == (.1, .1)
        for site in sites:
            west, north = site['nw']
            bounds = west-10, north-100, west+120, north+10
            strips = range(bounds[3]//1000*1000, bounds[1]-1000, -1000)
            ground = np.vstack([read_grid(raw/f'ea_{n}.tif',
                                 (bounds[0],max(n,bounds[1]),bounds[2],min(n+1000,bounds[3])))
                                for n in strips if n+1000>bounds[1] and n<bounds[3]])
            assert ground.shape == (110,130)
            surface = read_grid(raw/('dsm-146000.tif' if north>146000 else 'dsm-143000.tif'), bounds)
            parts = []
            survey = dict(site=site['site'], west=west, north=north, size=SIZE, parts=parts)
            surveys.append(survey)
            if 'light' in site:
                e,n,r,h = site['light']
                i,j = int(e-west)+10, int(north-n)+10
                area = np.s_[j-2:j+3, i-2:i+3]
                survey['light'] = dict(e=e,n=n,r=r,h=h,ground=round(float(np.median(ground[area])),2),
                                       observed=round(float(surface[area].max()),2))
            for name,kind,*xy in site.get('roofs',[])+[[name,'ruin',*p] for name,*p in site.get('ruins',[])]:
                p = np.array(xy).reshape(4,2)/site['scale']
                if kind=='ruin':
                    # Record wall runs separately so there is no invented roof.
                    path = []
                    for a,b in zip(p,np.roll(p,-1,axis=0)):
                        pts = np.linspace(a,b,int(np.ceil(np.linalg.norm(b-a)))+1)
                        x,y = (pts+10).astype(int).T
                        path.append(ground[y,x].astype(float).round(2).tolist())
                    survey.setdefault('ruins',[]).append(dict(name=name,points=p.round(3).tolist(),grade=path))
                    continue
                fitted = fit(p+10,kind,surface,ground)
                # Very small porches have mixed returns. Carry the flat roof
                # across from the attached keepers' block. For the Old Light
                # hipped end and courtyard ranges, preserve the measured peak
                # while constraining the eaves from the visible upper storey.
                if name=='Time hut':
                    # NT MNA102333 records 2.7–3.5 m on a bank.
                    fitted.update(eave=round(fitted['ground']+2.7,2), rise=.8)
                if name in ('North porch','South porch'):
                    fitted['eave'] = next(p['eave'] for p in parts if p['name'].endswith('keepers'))
                if name=='Old keepers' or name.startswith('Keep '):
                    peak = fitted['observed']
                    fitted['eave'] = round(fitted['ground']+(5.93 if name=='Old keepers' else 4.43),2)
                    fitted['rise'] = round(max(.32,peak-fitted['eave']),2)
                grade = []
                for a,b in zip(p,np.roll(p,-1,axis=0)):
                    if np.linalg.det([p[1]-p[0],p[3]-p[0]])>0:
                        a,b = b,a
                    length = np.linalg.norm(b-a)
                    dx,dy = b-a
                    pts = np.linspace(a,b,max(3,int(np.ceil(length))+1))+.5*np.array([-dy,dx])/length
                    x,y = (pts+10).astype(int).T
                    grade.append((ground[y,x].astype(float)-fitted['ground']).round(2).tolist())
                part = dict(name=name,kind=kind,points=p.round(3).tolist(),grade=grade,**fitted)
                parts.append(part)
                i,j = np.floor(p.min(0)*10).astype(int)-PAD
                k,l = np.ceil(p.max(0)*10).astype(int)+PAD
                window = aerial.window(west+i/10,north-l/10,west+k/10,north-j/10)
                pixels = aerial.read([1,2,3],window=window).transpose(1,2,0)
                patches.append((part,pixels,i,j))
                print(name, fitted['ground'],fitted['eave'],fitted['rise'],fitted['observed'])
    x = y = row = 0
    for part,pixels,i,j in sorted(patches,key=lambda item:-item[1].shape[0]):
        h,w = pixels.shape[:2]
        if x+w>SIZE:
            x,y,row = 0,y+row,0
        assert y+h<=SIZE, 'atlas overflow'
        atlas[y:y+h,x:x+w] = pixels
        part['offset'] = [int(x-i),int(y-j)]
        x += w
        row = max(row,h)
    OUT.mkdir(exist_ok=True,parents=True)
    Image.fromarray(atlas).save(OUT/'roofs.webp',quality=95)
    (OUT/'survey.json').write_text(json.dumps(surveys,indent=2)+'\n')


if __name__=='__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--raw',type=Path,default=Path('../Lundy - Cinematic Digital Twin/data/raw'))
    build(parser.parse_args().raw)
