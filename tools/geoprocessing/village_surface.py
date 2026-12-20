import bpy
from pathlib import Path
bpy.ops.wm.read_factory_settings(use_empty=True)
for n in ['TavernCore','ChurchCore','HamletStation']:
 with bpy.data.libraries.load(str(Path('../Lundy - Cinematic Digital Twin/build',n+'.blend').resolve())) as (src,dst):
  print(n,src.collections[:6])
  dst.collections=src.collections
 for col in dst.collections:
  if any(col in c.children[:] for c in dst.collections): continue
  bpy.context.scene.collection.children.link(col)
  print(col.name,len(col.all_objects),[(o.name,tuple(round(x,2) for x in o.location)) for o in col.all_objects if not o.parent][:5],sum(len(o.data.polygons) for o in col.all_objects if o.type=='MESH'))
# Blender XY is east/north relative to E213500 N145750. Sample at EA pixel centres.
import numpy as np
scene=bpy.context.scene
bpy.context.view_layer.update()
deps=bpy.context.evaluated_depsgraph_get()
counts={}
for col in scene.collection.children:
    total=0
    for obj in col.all_objects:
        if obj.type=='MESH':
            mesh=obj.evaluated_get(deps).data
            total+=sum(len(poly.vertices)-2 for poly in mesh.polygons)
    counts[col.name]=total
print('Evaluated mesh triangles',counts)
height=np.zeros((400,300),np.float32)
for r in range(400):
    for c in range(300):
        hit,location,*_=scene.ray_cast(deps,(100.5+c,-1450.5-r,200),(0,0,-1),distance=150)
        if hit:height[r,c]=location.z
print('Max Z',height.max())
Path('output/village').mkdir(exist_ok=True,parents=True)
np.save('output/village/model.npy',height)
