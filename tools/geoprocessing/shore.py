"""Nearshore distance in metres from the static 0 m ODN terrain intersection."""
import json
from pathlib import Path
import numpy as np
import rasterio
def build(folder=Path('public/terrain')):
    g=json.loads((folder/'manifest.json').read_text())
    h=np.fromfile(folder/g['file'],dtype='<i2').reshape(g['height'],g['width'])
    d=np.where(h>0,0,128).astype('float32')
    # Band-limited eight-neighbour distance; diagonals cost sqrt(2) cells.
    for _ in range(int(128/g['step'])+1):
        pad=np.pad(d,1,constant_values=128)
        prev=d.copy()
        for dx,dy in [(1,0),(-1,0),(0,1),(0,-1),(1,1),(-1,-1),(1,-1),(-1,1)]:
            n=pad[1+dy:1+dy+d.shape[0],1+dx:1+dx+d.shape[1]]
            np.minimum(d,n+g['step']*np.hypot(dx,dy),out=d)
        if np.array_equal(d,prev): break
    with rasterio.open(folder/'shore.png','w',driver='PNG',count=1,dtype='uint8',width=d.shape[1],height=d.shape[0]) as dst:
        dst.write(np.rint(d*255/128).astype('uint8'),1)
if __name__=='__main__':build()
