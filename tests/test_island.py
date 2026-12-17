import hashlib
import json
import unittest
from pathlib import Path
import numpy as np

class IslandCoverage(unittest.TestCase):
    def test_every_emerged_sample_survives_tile_packaging(self):
        root=Path('public/terrain/island')
        inventory=json.loads((root/'manifest.json').read_text())
        west,south,east,north=inventory['bounds']
        raster=np.full((north-south,east-west),inventory['nodata'],dtype='<i2')
        for tile in inventory['tiles']:
            raw=(root/tile['file']).read_bytes()
            self.assertEqual(hashlib.sha256(raw).hexdigest(),tile['sha256'])
            arr=np.frombuffer(raw,dtype='<i2').reshape(tile['height'],tile['width'])
            r,c=north-tile['north'],tile['west']-west
            window=raster[r:r+arr.shape[0],c:c+arr.shape[1]]
            overlap=window!=inventory['nodata']
            np.testing.assert_array_equal(window[overlap],arr[overlap])
            window[:]=arr
        self.assertEqual(int((raster>0).sum()),4379999)
        self.assertEqual(int(raster.max()),14403)
        for v in json.loads(Path('config/landmarks/views.json').read_text()):
            self.assertGreater(raster[north-v['northing'],v['easting']-west],-32768,v['name'])
