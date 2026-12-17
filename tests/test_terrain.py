import sys,tempfile,unittest
from pathlib import Path
import numpy as np
import rasterio
from rasterio.transform import from_origin
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'tools/geoprocessing'))
from terrain import pack, MISSING
class SurveyTest(unittest.TestCase):
    def test_crop_scale_and_missing(self):
        with tempfile.TemporaryDirectory() as folder:
            src=Path(folder)/'sample.tif'
            with rasterio.open(src,'w',driver='GTiff',crs='EPSG:27700',transform=from_origin(212000,149000,4,4),width=2,height=2,count=1,dtype='float32',nodata=-9999) as dst:
                dst.write(np.array([[14.12,-9999],[-1.75,3]],dtype='float32'),1)
            m=pack(src,out=Path(folder))
            a=np.fromfile(Path(folder)/m['file'],dtype='<i2').reshape(m['height'],m['width'])
            self.assertEqual(a[:2,:2].tolist(),[[1412,MISSING],[-175,300]])
            self.assertEqual(m['valid'],3)
    def test_battery_wgs84_reference(self):
        from coordinates import local_point
        x,y,z=local_point(-4.678558,51.172744,42)
        self.assertAlmostEqual(x,-899,delta=6)
        self.assertAlmostEqual(z,1088,delta=6)
        self.assertEqual(y,42)
