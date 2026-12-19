# The fog battery at Battery Point

[Whole site](../output/battery/site-0.jpg) · [Gun house](../output/battery/site-1.jpg) · [Cottages](../output/battery/site-2.jpg)

The [Three.js model](../src/buildings/battery.ts) depicts the ruins. The 2023 SWCM orthophoto at 10 cm per pixel gives the building axes, the projecting porch, the extent of the gun terrace and the diagonal access route. The EA terrain and surface grids give independent checks on levels. The gun room floor sits near 46.4 m ODN, the magazine ridge near 55.3 m and the cottage chimney near 65 m. The 1 m samples do not resolve individual lintels or steps.

* The [gun house listing](https://historicengland.org.uk/listing/the-list/list-entry/1104917) distinguishes the sea-facing port and buttresses from the broad landward entrance. [Robert Irving’s photograph](https://lundympa.org.uk/images/basic-pages/The_Fog_Battery_Lundy_IMG2945_Robert_Irving.jpg) shows the shallow gable, square side opening and corroded gun. The floor, tracks and timber jambs follow the [National Trust survey](https://heritagerecords.nationaltrust.org.uk/HBSMR/MonRecord.aspx?uid=MNA104421). Both guns are modelled following the [scheduled monument description](https://historicengland.org.uk/listing/the-list/list-entry/1016038). The south gun is clearer in the imagery. The north carriage is inferred by symmetry.
* The original magazine trace covers the eastern privies. The [listing](https://historicengland.org.uk/listing/the-list/list-entry/1326648) identifies three doors across two gables. The [National Trust record](https://heritagerecords.nationaltrust.org.uk/HBSMR/MonRecord.aspx?uid=MNA100821) describes a pitched exterior over a brick vault with missing slates. The neighbouring privies remain open.
* The [cottages record](https://historicengland.org.uk/listing/heritage-gateway/results/record/c39bc47e-3b72-4a06-9863-681629e456a2/MDV45901) and [National Trust photograph](https://nt.global.ssl.fastly.net/binaries/content/gallery/website/national/regions/devon/places/lundy/library/built-heritage-history-and-collections/remains-of-cottages-beside-the-old-battery-lundy-devon.jpg) informed the shared porch with side entries, recessed end rooms, central stack and surviving gables.

Opening dimensions, stair count, wall thicknesses, masonry colours and gun profiles are estimates. The terrain still contains photographic shadows and softened cliff edges. The earlier comparison images and film below document the terrain experiment and predate this reconstruction.

## Earlier west-cliff comparison

Open the [wipe comparison](../output/battery/compare.html) directly in a browser or through [the local Vite server](http://127.0.0.1:5173/output/battery/compare.html). Use the slider or drag across the picture. The [matched flight](../output/battery/pass.mp4) covers a 36 m lateral camera path at 6 m/s, with the original Battery viewpoint at the midpoint. Each panel contains a 960 × 540 render. Both sides use identical times at 30 fps. The finished MP4 decoded as 180 frames in 6.00 s.

## Elevation and registration

Downloaded an unscaled 1 m window from the EA 2022 LiDAR Composite DTM WCS. The GeoTIFF has 1,153 × 1,153 valid samples, EPSG:27700 horizontal coordinates and ODN heights from −5.014 to 142.702 m. The processor checks the affine transform, CRS, shape and validity, then encodes centre-sampled elevations directly to signed centimetres. It performs no reprojection, resampling or surface smoothing. The manifest records both source and packed hashes. © Environment Agency copyright and/or database right 2022. All rights reserved. [Source product](https://environment.data.gov.uk/dataset/13787b9a-26a4-4775-8523-806d13af58fc) · [Licence](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/) · [Exact request and asset inventory](../public/terrain/battery/manifest.json)

Nine 384 m square coarse tiles are replaced. The rendered patch boundary spans E 212386–213538 and N 144390–145542. Only the patch’s outermost ring is fitted to the linear edges of the surrounding 4 m mesh. Interior vertices use native cell centres, and colour UVs reference the island-wide image. Collision height switches to the fine grid inside the patch. All saved site views continue to use the original island grid as a stable camera datum. The SS1244 coverage index lists source surveys from 2009, 2019 and 2022; the composite year is not a per-pixel acquisition date.

## Matched renders

Both 1920 × 1080 PNGs use WebGPU, 44° vertical field of view, local camera (−1164, 186.85, 1223) and target (−899, 81.85, 1088). The target is the previous inspection anchor uphill of the lower terrace. Lighting, material graph, Sentinel-2 colour, shore-distance map and zero-time sea match. The stored camera positions and quaternions agree exactly. The baseline PNG regenerated through the new base-only switch matched the original pre-change capture by SHA-256.

| Battery still | Submitted triangles | Three.js tracked memory |
|---|---:|---:|
| Original 4 m | 321,353 | 43.8 MiB |
| Native 1 m patch | 1,588,190 | 77.5 MiB |

These single-view renderer counters were collected in Chrome 159.0.8154.59. Finer sampling separates rocks at the waterline below the central cleft, breaks up the previously smooth terrace lip and reveals ledges on the foreground spur. Some colour differences arise because the existing shader blends stone according to the finer surface normals. The broad vegetation patches are still limited by the 10 m satellite observation. The water mask still follows the original 4 m terrain, and a height field cannot recover recessed faces or overhangs.

## Oblique reference photographs

**Grant Sherman, “Battery Point from the sea.”** This 640 × 480 photograph taken from the Jessica Hettie shows the west-facing cliff from the water, including the dark cleft, terrace and upright rock ribs. The unmodified JPEG is included under CC BY-SA 2.0. Its lower camera position changes the apparent skyline and overlap between cliff faces. A single view at this resolution provides a reference for silhouette and material review. Applying its pixels across the full offshore pass would require camera calibration, visibility masking and complementary views of the occluded surfaces. [Local photograph](references/battery-from-sea.jpg) · [Original and author](https://www.geograph.org.uk/photo/73865) · [Commons record](https://commons.wikimedia.org/wiki/File:Battery_Point_from_the_sea._-_geograph.org.uk_-_73865.jpg) · [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/)

**Martin Richard Phelan, “Battery Point view from above - Lundy Island.”** September 1997, looking west from SS 1287 4488 towards SS 1273 4487. This reverse view supplies terrace layout and relationships hidden from the sea. The two frames in this comparison use the same existing land colour to isolate the effect of the LiDAR change. [Photograph, location and licence](https://www.geograph.org.uk/photo/6760675)

## Reproduce

With the project environment and dependencies from the README and Vite on localhost port 5173, run

```sh
.venv/bin/python tools/geoprocessing/battery.py
npm test
npm run build
node tools/battery-view.mjs before
node tools/battery-view.mjs after
.venv/bin/python -m pip install imageio-ffmpeg==0.6.0
LUNDY_FFMPEG="$(.venv/bin/python -c 'import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())')" node tools/battery-film.mjs
```

The movie exporter requests a canvas render for each exact frame time, streams PNGs to lossless intermediate videos, then pairs and labels the two views. [Original still and pose](../output/battery/before.json) · [Native still and pose](../output/battery/after.json)
