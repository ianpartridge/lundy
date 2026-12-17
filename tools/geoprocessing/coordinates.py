"""Convert a WGS84 point to BNG and scene X/Z. Survey elevations enter as ODN."""
import argparse
from rasterio.warp import transform
def local_point(lon,lat,height_odn):
    east,north=transform("EPSG:4326","EPSG:27700",[lon],[lat])
    return east[0]-213750,height_odn,146000-north[0]
if __name__=='__main__':
    parser=argparse.ArgumentParser()
    for arg in ('longitude','latitude','height_odn'):parser.add_argument(arg,type=float)
    args=parser.parse_args()
    print(local_point(args.longitude,args.latitude,args.height_odn))
