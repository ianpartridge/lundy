"""Compare the three existing Blender collections to local EA surfaces, in BNG metres."""
from pathlib import Path
import json
import numpy as np
import rasterio as rio
from PIL import Image

out=Path('output/village')
raw=Path('../Lundy - Cinematic Digital Twin/data/raw')
def grid(name,bounds):
    with rio.open(raw/name) as f:
        assert f.crs.to_epsg()==27700 and f.res==(1,1)
        w=f.window(*bounds)
        assert all(int(x)==x for x in w.flatten())
        a=f.read(1,window=w,masked=True)
        assert not a.mask.any()
        return a.data
s=grid('dsm-143000.tif',(213600,143900,213900,144300))
g=np.vstack([grid('ea_144000.tif',(213600,144000,213900,144300)),
             grid('ea_143000.tif',(213600,143900,213900,144000))])
model=np.load(out/'model.npy')
assert s.shape==g.shape==model.shape==(400,300)
def interior(mask):
    return np.lib.stride_tricks.sliding_window_view(np.pad(mask,1), (3,3)).all(axis=(2,3))

# NW corner followed by width and height. Each panel is north up.
windows={'Tavern and Old House':(213710,144070,72,56),
         'St Helen’s Church':(213755,143975,60,46),
         'Shop and barn':(213670,144175,90,72),
         'Farm sheds':(213638,144209,80,60),
         'West cottages':(213625,144110,90,74),
         'East range':(213790,144060,56,44)}
stats={}
def score(title,area):
    a=(s-g>2.5)&area
    b=(model-g>2.5)&area
    diff=model-s
    core=interior(a)&interior(b)
    stats[title]=dict(dsm_cells=int(a.sum()),model_cells=int(b.sum()),shared=int((a&b).sum()),
        intersection_over_union=round(float((a&b).sum()/(a|b).sum()),3),interior_samples=int(core.sum()),
        median_signed_m=round(float(np.median(diff[core])),2),
        median_absolute_m=round(float(np.median(abs(diff[core]))),2),
        p90_absolute_m=round(float(np.percentile(abs(diff[core]),90)),2))
    print(title,*stats[title].values())
score('All',np.ones_like(g,bool))
with rio.open('data/raw/swcm2023/Lundy-2023.vrt') as f:
    for i,(name,(e,n,w,h)) in enumerate(windows.items()):
        x,y=e-213600,144300-n
        area=np.zeros_like(g,bool)
        area[y:y+h,x:x+w]=True
        score(name,area)
        photo=f.read([1,2,3],window=f.window(e,n-h,e+w,n))
        assert photo.shape==(3,h*10,w*10)
        Image.fromarray(photo.transpose(1,2,0)).save(out/f'{i}.webp',quality=90)
        np.save(out/f'{i}.npy',np.stack([(a-g)[area].reshape(h,w) for a in [s,model]]))
(out/'audit.json').write_text(json.dumps(dict(windows=windows,stats=stats),indent=2)+'\n')
