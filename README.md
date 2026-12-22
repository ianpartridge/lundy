# Lundy Island

A navigable Three.js survey of Lundy in British National Grid metres. The bundled scene includes the island’s measured relief, streamed 2023 aerial photography and a September 2024 satellite image, mapped tidal lines and an animated sea. The viewer includes switchable 3D buildings, an island overview and close viewpoints.

## Tide

Open **Tide** in the bottom toolbar at [Landing Bay](http://127.0.0.1:5173/?view=landing). **Mid** starts at the original 0 m ODN. **Low** (−1.90 m) and **High** (+3.00 m) use the [median terrain heights at mapped water marks](docs/sources.md) as visual presets. Drag the slider for a custom level. All three presets and manual adjustment work offline.

Selecting **Now** or starting playback with **Space** requests the [Open-Meteo Marine forecast](https://open-meteo.com/en/docs/marine-weather-api) near Lundy (51.175° N, 4.64° W). The viewer interpolates hourly Copernicus Marine sea levels, updates once a minute and refreshes data after six hours. The graph spans 12 hours either side of now. Times use the UK clock. The viewer shifts the entire forecast 33 minutes later based on a comparison with Lundy tide tables across spring and neap tides in November and December 2026. This empirical adjustment applies to Now, the graph and playback. It preserves the predicted high and low heights. If the forecast fails, the viewer holds the selected height and allows retry. No key is required for non-commercial use. Review [service terms](https://open-meteo.com/en/terms) before deploying.

Drag or tap the graph to hold a forecast time and change the water level. With the graph focused, the arrow keys step five minutes, Page Up and Page Down step an hour, and Home and End go to the edges. **Play cycle** chooses the nearest starting high or low water with a complete cycle visible and runs to the next matching tide in 30 seconds. While the Tide panel is open, press **Space** to play, pause or resume. Space loads the forecast first if needed. Dragging stops playback. Select **Now** to return to the current forecast.

The forecast includes weather effects. It is a model estimate, unsuitable for navigation. Global mean sea level is treated as approximately 0 m ODN without a surveyed local correction. The scene limits water to −2.5 through +5 m and reports any prediction beyond those bounds. Extensive water returns below the intertidal zone make deeper exposure unreliable. The 4 m overview supplies moving shoreline foam and fills gaps in native tile coverage. Aerial photographs retain the waterline at capture time.

## Buildings

See the [building review and visual comparisons](docs/buildings-review.md) for the revised models, sources and remaining estimates.

Buildings are **On** by default with full architectural detail. Press **B** or use the Buildings switch to hide or show them. Try [Old Light](http://127.0.0.1:5173/?view=old), [the castle gate](http://127.0.0.1:5173/?view=castle) or [the tavern](http://127.0.0.1:5173/?view=pub). Append `&stage=1` to inspect building massing or `&buildings=off` to start with buildings hidden. The [village notes](docs/village-stage-2.md) and [island notes](docs/island-stage-2.md) describe the reference photographs, estimates, reproduction steps and limitations.

## Run on macOS

Use Node 24 LTS or newer and Chrome or Safari with hardware acceleration. The build here used Node 26.13.0. If Node is missing, Homebrew provides it with `brew install node`. From this directory run

```sh
npm ci
npm run dev -- --port 5173
```

Open [the viewer](http://127.0.0.1:5173/). All scene data ships in `public/terrain`. The browser makes no requests to mapping services. Drag to orbit, right-drag to pan and scroll to approach. In Drone mode, drag to look, use WASD to fly, Q/E to descend or climb and left Shift to accelerate. Camera clearance follows the measured terrain. The minimap ring marks the orbit focus or drone position. In either mode, press T to toggle **Tide**, P for **Stats** or C for **Credits**. **Save still** exports the scene canvas without controls.

Select **Hide interface** or press **H** to hide the title, map and controls. Drag and zoom as usual. Click or tap the view, press **H** again or press **Esc** to bring them back.

Use [clean output](http://127.0.0.1:5173/?clean), [fixed water time](http://127.0.0.1:5173/?static) or [forced WebGL 2](http://127.0.0.1:5173/?webgl). Combine query flags with `&`.

## Publish manually to GitHub Pages

The [live atlas](https://ianpartridge.github.io/lundy/) serves the root of `gh-pages`. Pushing `main` saves the source only. To publish from Terminal, run these commands from the repository root with GitHub write access. Start on `main` with your source changes committed. Check that `git status --short` shows no pending changes to the viewer or its public data.

```sh
git status --short
git pull --ff-only origin main &&
git fetch origin gh-pages:refs/remotes/origin/gh-pages &&
npm ci &&
npm test &&
npm run build -- --base=/lundy/ &&
touch dist/.nojekyll &&
git push origin main
```

Continue only if all commands succeeded. The trailing slash in `/lundy/` keeps asset URLs under the project site. The following block stages only the contents of `dist/` in a temporary Git index. Paste the entire block including the parentheses so the temporary index stays local to the subshell.

```sh
(
  set -e
  temp=$(mktemp -d)
  export GIT_INDEX_FILE="$temp/pages.index"
  git read-tree origin/gh-pages
  git --work-tree="$PWD/dist" add -f -A -- .
  git diff --cached --stat origin/gh-pages
  if git diff --cached --quiet origin/gh-pages; then
    echo "Already up to date"
    exit 0
  fi
  printf 'Publish these changes? [y/N] '
  read -r answer
  [ "$answer" = y ] || exit 0
  tree=$(git write-tree)
  release=$(git commit-tree "$tree" -p origin/gh-pages -m "Deploy Lundy from $(git rev-parse --short HEAD)")
  git push origin "${release}:refs/heads/gh-pages"
)
```

Review the file list before typing `y`. Stop if you see unexpected deletions. If Git rejects a push because the remote changed, fetch and review the new commits before rebuilding. Avoid force-pushing.

Wait for [Pages deployment](https://github.com/ianpartridge/lundy/actions) to finish, then reload the [live atlas](https://ianpartridge.github.io/lundy/) with **Command–Shift–R**. To check the deployed JavaScript filename, compare the two lines printed below.

```sh
grep -o 'index-[A-Za-z0-9_-]*\.js' dist/index.html
curl -fsSL https://ianpartridge.github.io/lundy/ | grep -o 'index-[A-Za-z0-9_-]*\.js'
```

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

The present implementation covers the terrain and Stage 2 building trial. The final ocean and atmosphere, editorial timeline, offline multisample renderer and encoded film are production stages described in the plan.

## Battery west-cliff pass

[Compare the 1080p stills](output/battery/compare.html) or [play the matched six-second flight](output/battery/pass.mp4). The [Battery viewpoint](http://127.0.0.1:5173/?view=battery) shows the cottages, magazine and gun house together from offshore. [Survey details, image credits and reproduction commands](docs/battery.md)

## Full-island native LiDAR

[Open all 58 native 1 m tiles](http://127.0.0.1:5173/?detail=full) or choose **Full island · 1 m** in Terrain detail. The default Adaptive mode uses up to 12 nearby native tiles within 760 m and a 4 m overview farther away. **Stats** shows tile loading progress, frame timing and renderer counters. **Credits** lists datasets, licences and modelling references. Relief mode shows the measured shape without photographic colour. [Captured relief view](output/previews/island-1m-relief.png)

The build uses the Environment Agency 2022 1 m composite DTM in EPSG:27700 and ODN. Six previously cached, native north-up strips cover the 3.5 × 6 km study area. The local index verifies 1 m coverage; a fresh search for finer time-stamped coverage could not be completed. The importer skips entirely submerged tiles below −1.2 m ODN. All 4,379,999 unique positive centimetre-quantised heights are represented. The highest sample is 144.03 m ODN. Meshes fit the outermost vertex ring of each native tile to the neighbouring overview edges for mixed-resolution rendering. The viewer derives foam from the overview heights at runtime. The 10 m backup satellite colour is an independent layer.

The [island inventory](public/terrain/island/manifest.json) records exact source requests, checksums, resolution, tile origins and licence. To regenerate from the source service, run `.venv/bin/python tools/geoprocessing/island.py`. To reuse previously downloaded strips, append `--source "/path/to/strips"`. The acquisition used the cached strips in the sibling Lundy - Cinematic Digital Twin project. Regeneration from the published source requests is independent of that checkout.

Verification on the local in-app browser showed all 58 tiles loaded on WebGPU, 9,004,236 submitted triangles in the relief overview and 230.0 MiB of Three.js-tracked resources. Coverage tests reconstruct the tile mosaic, verify every checksum and overlapping border, count unique emerged cells and check the configured viewpoint anchors.

## Aerial photography

The default **Aerial** surface uses Southwest Coastal Monitoring's [orthophotography](https://southwest.coastalmonitoring.org/data/aerial-photography/) under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/). Select **Satellite** or start with [the satellite layer](http://127.0.0.1:5173/?satellite) to use the previous image. The terrain retains the original photographed roofs and shadows beneath the separate building meshes.

A 1 m WebP overview (2 m on coarse-pointer devices) replaces the initial satellite image. Only visible terrain patches request additional KTX2 data. Each tile covers 960 interior texels plus a 32-texel margin per edge, with 11 mip levels. The six available spacings run from 10 cm to 3.2 m in powers of two. The viewer skips levels coarser than the active overview. It requests up to three tiles at once, uses two transcoder workers and keeps up to 80 desktop or 40 mobile tiles when GPU compression is supported. Devices without compression use smaller caches. During loading, cached parents or the overview remain visible.

To regenerate after installing the dependencies, run the following from the repository root with the Python environment active. Allow several GB for lossless source files. The second command requires the existing base and island LiDAR grids.

```sh
python tools/geoprocessing/swcm.py
python tools/geoprocessing/aerial.py
npm run build
```

Open `data/raw/swcm2023/Lundy-2023.vrt` alongside its PNG blocks in a GIS. This is a georeferenced mosaic of the programme's 2023 map-service exports at 0.1 m spacing. The original survey archive and flight metadata are separate products. The downloader reuses completed blocks. The browser receives the derived tiles under `public/terrain/aerial`. Buildings use vertex-coloured roofs and generated stone in both viewing modes.

To test production streaming, run `npx vite preview --port 4193` followed in another terminal by `node tools/inspect-aerial.mjs`. Use `--webgl` to exercise WebGL or `--failure` to simulate unavailable 10 cm tiles.

For terrain debugging, open [Wireframe](http://127.0.0.1:5173/?wireframe) with `?wireframe`. Choose Aerial, Satellite or Relief from the Surface menu to leave Wireframe. Reload the debug URL to return.

## Frame rate and power settings

Chrome Energy Saver can limit even an empty page to 30 animation callbacks per second. On battery, use AC power or run `npm run view:performance` to build and open the viewer in a temporary Chrome profile with Energy Saver off. The launcher uses the English Chrome settings page, leaves the regular profile alone and exits when you close the window. Higher refresh rates use more battery. Rendering remains synchronised to the browser. Resolution, antialiasing and terrain detail are unchanged.

For a repeatable comparison, run `npm run build`, then `npm run benchmark` and `npm run benchmark -- --no-saver --transitions`. Add `--retina` to emulate a 2× device at the existing 1.5× rendering cap. The benchmark compares a blank page with the overview, North Lighthouse and village, measuring 60 animation intervals per sample. The two frame-time numbers are median and 95th percentile milliseconds. Queue completion includes time waiting for earlier GPU work and callback delivery. It does not measure display presentation.

Native terrain patches are built in a worker and transferred as typed buffers. The overview remains available until the patch is ready. If the worker is unavailable the same builder runs on the main thread.
