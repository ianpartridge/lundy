# Lundy Island Atlas

A navigable Three.js survey of Lundy in British National Grid metres. The bundled scene includes the island’s measured relief, a registered September satellite image, mapped tidal lines and an animated sea. Nine viewpoints include the island overview and the sites proposed for the film. The building sites currently show bare earth.

## Run on macOS

Use Node 24 LTS or newer and Chrome or Safari with hardware acceleration. The build here used Node 26.13.0. If Node is missing, Homebrew provides it with `brew install node`. From this directory run

```sh
npm ci
npm run dev -- --port 5173
```

Open [the viewer](http://127.0.0.1:5173/). All scene data ships in `public/terrain`. The browser makes no requests to mapping services. Drag to orbit, right-drag to pan and scroll to approach. In Drone mode, drag to look, use WASD to fly, Q/E to descend or climb and left Shift to accelerate. Camera clearance follows the measured terrain. The minimap ring marks the orbit focus or drone position. **Survey notes** shows credits and renderer-tracked resources. **Save still** exports the scene canvas without controls.

Use [clean output](http://127.0.0.1:5173/?clean), [fixed water time](http://127.0.0.1:5173/?static) or [forced WebGL 2](http://127.0.0.1:5173/?webgl). Combine query flags with `&`.

## Rebuild or validate

```sh
npm test
npm run build
```

The static deployment is in `dist/`. For survey processing, install Python 3.11 with `brew install python@3.11` if needed. The pinned NumPy/rasterio wheels also ran on the local Apple arm64 Python 3.9.6. Rasterio supplies the GDAL runtime. No separate GDAL CLI installation is required.

```sh
python3.11 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python tools/geoprocessing/download.py
python tools/geoprocessing/terrain.py
python tools/geoprocessing/shore.py
python tools/geoprocessing/coast.py
python tools/geoprocessing/imagery.py
python -m unittest discover -s tests
python tools/geoprocessing/coordinates.py -4.678558 51.172744 42
```

Run each processor independently. The download and coast tools reuse raw files in `data/raw`. To change the grid, supply a georeferenced single-band GeoTIFF in **ODN metres** to `terrain.py --input path/to/dtm.tif --step 4`. It reprojects horizontally and crops to Lundy. Rebuild shore.png after changing elevations. Raster dimensions must divide the fixed window exactly. The colour image and map use the same outer bounds. PNG world coordinates are defined by those bounds.

The terrain writer publishes the content-addressed binary before its manifest. Preserve old binaries while a server is serving old manifests. The OS download API follows the latest release, so the extractor checks the archive against the recorded October 2026 checksum. Archive the raw inputs for long-term reproduction. The published snapshot includes asset hashes in [the inventory](data/provenance/assets.json).

## Browser verification

With Vite running at port 5173 and Google Chrome installed in Applications, run

```sh
npm run inspect
npm run inspect -- --headed
npm run inspect -- --webgl
```

The script uses a temporary browser profile, captures the overview and west-cliff site, and writes the browser version, adapter request result, selected Three.js backend, viewport and 120 animation-frame intervals into `output/previews/`. It exits nonzero on a page or console error. These JPEGs are inspection stills. The viewer also supports lossless PNG capture.

## Production documents

- [Architecture, rendering comparison, storyboard, budgets and staged production plan](docs/production.md)
- [Dataset investigation, geographical QA, architectural and environmental references](docs/sources.md)
- [Verified browser results and visual assessment](docs/validation.md)

The present implementation covers the terrain milestone. The authored landmark models, final ocean and atmosphere, editorial timeline, offline multisample renderer and encoded film are production stages described in the plan.

## Battery west-cliff pass

[Compare the 1080p stills](output/battery/compare.html) or [play the matched six-second flight](output/battery/pass.mp4). The [native Battery view](http://127.0.0.1:5173/?view=battery) opens on the 1 m patch. [Survey details, image credits and reproduction commands](docs/battery.md)

## Full-island native LiDAR

[Open all 58 native 1 m tiles](http://127.0.0.1:5173/?detail=full) or choose **Full island · 1 m** in Terrain detail. The default Adaptive mode uses up to 12 nearby native tiles within 760 m and a 4 m overview farther away. Survey notes shows tile loading progress. Relief mode shows the measured shape without the satellite image. [Captured relief view](output/previews/island-1m-relief.png)

The build uses the Environment Agency 2022 1 m composite DTM in EPSG:27700 and ODN. Six previously cached, native north-up strips cover the 3.5 × 6 km study area. The local index verifies 1 m coverage; a fresh search for finer time-stamped coverage could not be completed. The importer skips entirely submerged tiles below −1.2 m ODN. All 4,379,999 unique positive centimetre-quantised heights are represented. The highest sample is 144.03 m ODN. Meshes fit the outermost vertex ring of each native tile to the neighbouring overview edges for mixed-resolution rendering. The existing 4 m shore foam mask and 10 m surface colour are independent layers.

The [island inventory](public/terrain/island/manifest.json) records exact source requests, checksums, resolution, tile origins and licence. To regenerate from the source service, run `.venv/bin/python tools/geoprocessing/island.py`. To reuse previously downloaded strips, append `--source "/path/to/strips"`. The acquisition used the cached strips in the sibling Lundy - Cinematic Digital Twin project. Regeneration from the published source requests is independent of that checkout.

Verification on the local in-app browser showed all 58 tiles loaded on WebGPU, 9,004,236 submitted triangles in the relief overview and 230.0 MiB of Three.js-tracked resources. Coverage tests reconstruct the tile mosaic, verify every checksum and overlapping border, count unique emerged cells and check the configured viewpoint anchors.
