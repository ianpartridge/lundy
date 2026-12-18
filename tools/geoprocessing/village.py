"""Build roof atlas and massing controls from north-up SWCM crops and EA grids."""
import json
from pathlib import Path
import argparse
import numpy as np
import rasterio
from PIL import Image

OUT = Path('public/village')
BOUNDS = (213600,143850,214100,144330)
SIZE, PAD = 2048, 12


def read_grid(path, bounds):
    with rasterio.open(path) as f:
        window = f.window(*bounds)
        assert f.crs.to_epsg() == 27700 and f.res == (1,1)
        assert all(v == int(v) for v in window.flatten())
        a = f.read(1,window=window,masked=True)
        assert not a.mask.any()
        return a.data


def fit(points, kind, surface, ground):
    # Coordinates are metres east and south from the survey window's NW corner.
    i,j = np.floor(points.min(0)).astype(int)
    k,l = np.ceil(points.max(0)).astype(int)
    y,x = np.mgrid[j:l,i:k]
    a,b,c,d = points
    length = (b+c-a-d)/2
    width = (c+d-a-b)/2
    delta = np.stack((x+.5,y+.5),axis=-1)-points.mean(0)
    u,v = (delta @ np.linalg.inv([length,width])+.5).transpose(2,0,1)
    dist = np.minimum.reduce([u,1-u,v,1-v])
    inside = dist>.07
    if inside.sum()<5: inside = dist>=0
    u,v = u[inside],v[inside]
    z,g = surface[y[inside],x[inside]], ground[y[inside],x[inside]]
    base = float(np.median(g))
    peak = float(np.percentile(z,95))
    if peak-base < 1.2: raise ValueError('Insufficient height for roof')
    span = float(np.linalg.norm(width))
    run = span/2
    profile = 1-np.abs(v*2-1)
    if kind=='hip':
        profile = np.minimum(profile, np.minimum(u,1-u)*np.linalg.norm(length)/run)
    if kind=='lean':
        profile = 1-v
        run = span
    if kind in ('tower','flat','bay'):
        rise = 0.
        eave = peak if kind=='tower' else float(np.median(z))
    else:
        # Robust intercept for each candidate slope. Constrain sparse eave returns.
        pitches = np.linspace(.10,.85,76) if kind!='lean' else np.linspace(.05,.45,41)
        candidates = pitches*run
        residual = z-profile[None,:]*candidates[:,None]
        intercept = np.median(residual,axis=1)
        cost = np.median(np.abs(residual-intercept[:,None]),axis=1)
        best = np.argmin(cost+.12*np.abs(pitches-(.4 if kind!='lean' else .2)))
        eave,rise = float(intercept[best]),float(candidates[best])
    # Stabilise low shed edges when the DSM includes nearby ground returns.
    eave = max(eave, base+1.3)
    return dict(samples=len(z),ground=round(base,2),observed=round(peak,2),
                bottom=round(float(g.min())-2,2),eave=round(eave,2),rise=round(rise,2))


def build(raw):
    w,s,e,n=BOUNDS
    surface=read_grid(raw/'dsm-143000.tif',BOUNDS)
    ground=np.vstack([read_grid(raw/'ea_144000.tif',(w,144000,e,n)),
                      read_grid(raw/'ea_143000.tif',(w,s,e,144000))])
    cfg=json.loads(Path('config/village/roofs.json').read_text())
    parts=[]
    for panel in cfg['panels']:
        x,y=np.array(cfg['origin'])+panel['northwest']
        for name,kind,*coords in panel['roofs']:
            p=np.array(coords).reshape(4,2)/panel['pxPerMetre']+[x-w,n-y]
            fitted=fit(p,kind,surface,ground)
            # Relative threshold levels sampled half a metre outside each wall,
            # left to right when standing in front of it.
            grade=[]
            reverse=np.linalg.det([p[1]-p[0],p[3]-p[0]])<0
            for start,end in zip(p,np.roll(p,-1,axis=0)):
                if not reverse: start,end=end,start
                dx,dz=end-start
                length=np.hypot(dx,dz)
                q=np.linspace(start,end,max(3,int(np.ceil(length))+1))+.5*np.array([-dz,dx])/length
                col,row=q.astype(int).T
                grade.append((ground[row,col].astype(float)-fitted['ground']).round(2).tolist())
            parts.append(dict(name=name,kind=kind,points=p.round(3).tolist(),grade=grade,**fitted))
    with rasterio.open('data/raw/swcm2023/Lundy-2023.vrt') as f:
        assert f.crs.to_epsg()==27700 and f.res==(.1,.1)
        pixels=f.read([1,2,3],window=f.window(*BOUNDS)).transpose(1,2,0)
    # Pack north-up rectangles. Keep the original 10 cm spacing on every roof.
    atlas=np.zeros((SIZE,SIZE,3),np.uint8)
    x=y=row=0
    for part in sorted(parts,key=lambda p:-np.ptp(np.array(p['points'])[:,1])):
        p=np.array(part['points'])*10
        i,j=np.floor(p.min(0)).astype(int)
        k,l=np.ceil(p.max(0)).astype(int)
        width,height=int(k-i)+2*PAD,int(l-j)+2*PAD
        if x+width>SIZE: x,y,row=0,y+row,0
        assert y+height<=SIZE, 'Roof atlas overflow'
        atlas[y:y+height,x:x+width]=pixels[j-PAD:l+PAD,i-PAD:k+PAD]
        part['offset']=[int(x+PAD-i),int(y+PAD-j)]
        row=max(row,height)
        x+=width
    OUT.mkdir(exist_ok=True,parents=True)
    Image.fromarray(atlas).save(OUT/'roofs.webp',quality=95)
    for part in parts:
        print(part['name'],part['samples'],round(part['observed']-part['ground'],1),
              round(part['eave']-part['ground'],1),part['rise'])
    (OUT/'survey.json').write_text(json.dumps(dict(west=w,north=n,size=SIZE,parts=parts),indent=2)+'\n')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--raw',type=Path,default=Path('../Lundy - Cinematic Digital Twin/data/raw'))
    build(parser.parse_args().raw)
