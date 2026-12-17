# Production design

## Working baseline and rendering decision

Keep survey processing independent of Three.js. The browser loads local data products and constructs north-up indexed tiles with a shared border. It draws satellite colour over the measured heights and blends a procedural stone colour on steep slopes. The sea uses TSL wave normals, an approximate grazing-angle sky reflection and a shore-distance field. The analytic sky, hemisphere light and directional key share one scene with both camera modes. The present sun direction is an art-directed test setting.

| Approach | Benefit | Cost or limitation | Decision |
|---|---|---|---|
| WebGPURenderer with native WebGPU | TSL node materials, compute, programmable passes and a Metal-backed route on Apple hardware | Capability and timestamps depend on the adapter. Compile and warm pipelines before measuring. | Primary. Tested on this machine in headed and headless Chrome. |
| Same renderer with WebGL 2 backend | Most raster materials share the node graph. Useful for comparing geography and colour on other browsers. | Storage buffers, compute pipelines and multi-target limits need individual capability checks. | Tested with the fallback forced. Keep an analytic sea and instanced geometry path. |
| Classic WebGLRenderer | Mature third-party GLSL effects and EffectComposer | Separate shader and post stacks add maintenance. Materials built for this path need porting. | Consider only for a specific dependency. |
| GPU path tracing | Multi-bounce illumination and contact lighting can improve static architectural reference frames. | Dynamic water, displaced vertices, vegetation wind, custom materials and sky integration require a separate compatibility test. BVH updates, noise and shutter sampling multiply cost. | Prototype one static village crop against the raster reference. Adopt for a shot only if the improvement survives motion and the measured render budget. |

Safari 26 shipped WebGPU on macOS. The renderer can fall back automatically. Check the selected backend after initialization and adapter information on each browser/OS combination used for delivery. Use Three’s node-based render pipeline for bloom, depth and grading. Probe each effect in WebGL 2 before enabling the compatibility preset. [Three.js renderer guide](https://threejs.org/manual/pages/webgpurenderer) · [WebKit release notes](https://webkit.org/blog/17333/webkit-features-in-safari-26-0/) · [Path tracing implementation](https://github.com/gkjohnson/three-gpu-pathtracer)

## Data pipeline and project layout

```text
data/raw/                 cached WCS GeoTIFF and OS archive
data/provenance/          source register, coverage records and hashes
tools/geoprocessing/      acquisition, reprojection, crop, packing and shore distance
public/terrain/           manifest, signed heights, colour, tidal lines and distance field
config/landmarks/         sourced inspection targets and view offsets
src/terrain/              grid transforms, tiled meshes, normals and materials
src/ocean/                TSL ocean and supplied simulation time
src/viewer/               navigation, minimap, controls and still export
tests/                    transformation, real survey and synthetic raster checks
tools/inspect.mjs         automated renderer probe and representative views
output/previews/          captured views and measured browser cadence
docs/                     source register, production design and verification
```

Extend with `data/cache/` for hash-keyed intermediate rasters, `assets/{models,textures,imagery,hdris}/` for source assets, `config/{shots,presets}/` for validated editorial settings, and `src/{buildings,landmarks,vegetation,lighting,atmosphere,cinematography,postprocessing,rendering}/` as those modules acquire implementations. Put GLB generators in `tools/asset-generation/`, frame workers in `tools/render/`, encoding in `tools/video-encoding/`, and render products in `output/{frames,videos}/`.

1. Cache immutable source windows with source CRS, affine transform, nodata, edition, vertical datum, licence and checksum. Use the original OSGB raster as the registration master. Reject inputs with unknown vertical units.
2. Warp colour and continuous elevation independently. For the current terrain grid use nearest-neighbour sampling to retain measured samples, and bilinear resampling for RGB. Preserve a validity mask independent of sea level. Downsample texture overviews with appropriate low-pass filtering.
3. Quantise to signed centimetres, reserving −32768 for missing data. Mesh overlapping 97 × 97 sample windows. Compute slope normals using adjacent samples in the full grid, including across tile boundaries. Skip triangles touching missing vertices. The viewer culls submerged interiors below −1.2 m ODN while retaining one surrounding sample ring to complete intersecting triangles. No cliff smoothing pass occurs.
4. For production, acquire native 1 m blocks around the actual camera frusta. Build 1/2/4/8/16 m tile pyramids with min/max relief and measured geometric error. Refine when projected error exceeds about one pixel, add hysteresis and prefetch along shot paths. Require adjacent tiles to differ by at most one level. Stitch edge indices and morph shared heights over a transition band. Keep cliff breaklines and isolated offshore stacks during simplification. Benchmark against the current fixed 4 m grid.
5. Clip tidal vectors to the project, retain both named water marks, and derive a signed distance field for each selected tide. Join bathymetry only after horizontal and vertical datum reconciliation. Missing underwater values stay explicitly unknown. Keep the analytic deep-water surface independent of seabed coverage.
6. Generate GLBs per landmark with local pivots, metre dimensions, north-relative heading, material IDs and source references. Use footprints for the plan and DSM-minus-DTM, known dimensions and multi-angle photographs for heights and roof pitches. Verify a known control point and two independent silhouettes per hero landmark.
7. Package per-tile colour/material maps with KTX2 mipmaps, use texture arrays for common surfaces and spatially batch vegetation. Keep one high-resolution working copy of a tile on unified memory. Decompress and prepare meshes in workers, bound the upload queue, share materials and dispose evicted GPU resources. Profile the CPU copy retained by Three and the readback staging buffers separately.

## Environmental and photographic design

The west-facing cliff shots need oblique detail. A DTM stores one height per horizontal location, so it cannot describe undersides, caves or an overhang. Surveyed point clouds and licensed oblique photogrammetry can supply these faces. Use seeded fractured-rock pieces at documented outcrops. Blend registered land colour with triplanar granite and south-east slate, detail normals, roughness, wet rock and slope/exposure masks. Tune granite in neutral light before grading.

Use habitat polygons, land use, plateau exposure, slope, elevation and deterministic cluster noise to place grassland, heather, bracken and patches of gorse. Keep tracks, walls, roofs and bare rock as exclusion masks. Place sparse wind-shaped woody plants mainly on sheltered slopes. Stream instanced 3D tufts near the camera, cards at mid-distance and material detail far away. Anchor wind to world position and a shared simulation time. Inspect silhouettes against the sea.

The current normal-based ocean is an inspection surface. For the cinematic pass, start with directional Gerstner swell and smaller wind ripples on a camera-centred nested mesh. Use an offshore spectral FFT only if the panoramic shots reveal a benefit. Compare fixed wind/fetch spectra in a 256² and 512² compute grid with identical shutter sampling. Damp and refract incident energy in shallow water, advect foam with flow, bind whitecaps to crest compression, and modulate shore foam by wave exposure and wetting. Prevent repeating spectra with several non-aligned wave scales. FFT alone does not resolve breakers against granite.

Choose a specific late-August date and UTC shot times at Lundy, calculate solar azimuth/elevation and account for the difference between true and grid north. Vary time of day gently across cuts. Build sky-derived HDR environment maps at key times, cascade sun shadows locally, add baked horizon/ambient occlusion and a slowly varying cloud-shadow field. Keep coastal haze distance-based. A low-resolution volumetric cloud pass with temporal history merits a comparison against an analytic sky for the final panorama.

Render linear scene colour to RGBA16F. Accumulate shutter samples in linear light, then apply exposure, restrained highlight bloom, ACES-style tone mapping, a calibrated output transform and dithering. Keep optical depth of field small for these wide aerial lenses. Reserve a depth-aware pass or sampled thin lens for the tavern/church foreground reveal. Use shutter integration for local wind and wave motion as well as camera motion. Validate colour bars and highlight ramps after FFmpeg conversion to tagged BT.709 video.

## Editorial storyboard

Proposed timing at 30 fps totals exactly 1,800 frames. Lens numbers are full-frame equivalents. These are separate drone takes with continuous screen direction within a take. The distant closing view can begin offshore at altitude.

| Time | Duration | Lens | Camera move and edit |
|---|---:|---:|---|
| 00–08 | 8 s | 28 mm | Approach from the southwest with the island emerging through haze. Move about 85 m and let the west escarpment open across frame. |
| 08–15 | 7 s | 24 mm | Cut low beside the western granite. Track roughly parallel to the face at 7–10 m/s, with a stack moving across the foreground. |
| 15–21 | 6 s | 35 mm | Sweep around North Light from offshore. Keep lantern and keeper buildings clear of the plateau silhouette. |
| 21–27 | 6 s | 35 mm | Cut to the Battery terrace. A lateral move reveals the structures against the sea. |
| 27–33 | 6 s | 40 mm | Across Beacon Hill, let Old Light pass off-centre with a low ridge as the foreground wipe. |
| 33–40 | 7 s | 35 mm | At the village, rise slowly past the tavern roofline to reveal St Helen’s tower. Target 3–5 m/s with a stabilised gimbal. |
| 40–46 | 6 s | 35 mm | Arc past Marisco Castle on its promontory. Hold sufficient lateral separation to see the cliff beneath it. |
| 46–51 | 5 s | 28 mm | Match the cliff direction into Landing Bay. Cross the ferry jetty obliquely, retaining the coastline in frame. |
| 51–55 | 4 s | 40 mm | Short, nearly level South Light pass with restrained parallax. Cut on movement toward open water. |
| 55–60 | 5 s | 24 mm | Wide offshore panorama from an already high camera. Drift back about 45 m as the full island clears the foreground. |

Store each shot with integer frame bounds, metre-based position knots, quaternion gimbal keys, focal length, focus distance and exposure. Use arc-length parameterisation with bounded velocity/acceleration and quaternion hemisphere correction. Preflight the entire shutter interval against terrain and building bounds, including the near-plane footprint. Lock edit boundaries so shutter sampling never crosses a cut.

## Proposed delivery presets and budgets

| Preset | Target | Geometry and lighting | Sampling |
|---|---|---|---|
| Preview | 1280 × 720 interactive | 4–16 m tiles, reduced plant density, simple wind waves and local shadows | Raster AA, adaptive display pixel ratio |
| Draft | 1920 × 1080, 30 fps | Native detail in shot corridors, dense vegetation, cascaded shadows, haze and shore-aware swell | Start at 4 shutter/jitter samples per frame |
| Final | 3840 × 2160, 30 fps | Maximum shot-local terrain, full hero assets, high-resolution shadow and atmospheric passes | Start at 16 samples, test 32 at high-contrast water edges; 180° shutter |

**Memory estimates.** A single UHD RGBA16F surface is 63.3 MiB. Two HDR targets plus 32-bit depth and a separate RGBA16F accumulation target consume about 221.5 MiB before multisampling, transient passes, environment maps or shadows. A fully resident 1 m land mesh over 4.5 km² costs roughly 140 MiB for 32-byte vertices alone, before indices and tile overlap. For planning, allow 0.2–0.8 GiB preview, 1–3 GiB draft, 2–6 GiB final scene GPU allocations, plus browser/OS memory. These ranges assume shot-local streaming. A 16K uncompressed RGBA texture with mipmaps alone is about 1.33 GiB. Measure working set on the actual Mac before setting cache limits.

**Render-time scenarios.** For 1,800 frames, use `frames × (samples × measured sample time + per-frame readback/write time)`. A draft at 4 × 40 ms plus 100 ms write costs about 7.8 minutes. Final at 16 × 150 ms plus 400 ms costs 84 minutes. At 32 × 500 ms plus 1 s it costs 8.5 hours. These are conditional estimates. The current 720p viewer timings do not measure the cost of final-quality vegetation, water, shadows or 4K readback.

**Storage estimates.** 1,800 UHD 8-bit RGB frames occupy 44.8 GB uncompressed (decimal), or 89.6 GB at 16 bits/channel. RGBA16F raw occupies 119.4 GB. Lossless compression depends strongly on foam, grain and foliage. Retain 150–250 GB free for high-bit-depth frames, failed takes, assets and masters. A 40–80 Mb/s MP4 is about 0.30–0.60 GB for one minute. A master encoded around 700–900 Mb/s is about 5.25–6.75 GB. Benchmark a ten-frame encode before committing the entire disk budget.

## Offline production contract

Give the renderer an explicit `renderAt(shot, frame, sample)` entry point independent of wall-clock time. Use a fixed seed, fixed aspect, fixed spatial jitter and deterministic simulation time for every pass. Warm pipelines and preload required tiles before capture. Reset temporal histories at cuts and on random access. For stateful foam or clouds, use shot checkpoints or a bounded preroll.

A Node worker should launch one validated Playwright browser, verify its adapter and selected backend, and render the requested frame interval. Export pixels from a render target via asynchronous readback. Store the linear accumulation or tone-mapped PNG sequence with frame index, shot/config hash, asset hash, browser build and sample count. Publish each file by atomic rename. On resume, validate dimensions, hash and frame metadata before skipping it. Collect GPU timings where supported and separately record readback, encode time and peak process memory. Use the same configuration for a headed/headless image-difference test before final delivery.

Proposed encoding commands for a complete, colour-managed sRGB PNG sequence numbered from zero are shown below. These require the later frame-export stage. Use a colour-managed FFmpeg build with zscale and inspect the actual transfer and gamut tags of the input frames.

```sh
# Run inside the project virtual environment.
python -m pip install imageio-ffmpeg==0.6.0
LUNDY_FFMPEG="$(python -c 'import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())')"
mkdir -p output/videos
"$LUNDY_FFMPEG" -framerate 30 -start_number 0 -i output/frames/%06d.png -frames:v 1800 \
  -vf 'format=gbrpf32le,zscale=pin=709:tin=iec61966-2-1:p=709:t=709:m=709:r=limited,format=yuv420p' \
  -c:v libx264 -preset slow -crf 16 -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
  -movflags +faststart output/videos/lundy.mp4

"$LUNDY_FFMPEG" -framerate 30 -start_number 0 -i output/frames/%06d.png -frames:v 1800 \
  -vf 'format=gbrpf32le,zscale=pin=709:tin=iec61966-2-1:p=709:t=709:m=709:r=limited,format=yuv422p10le' \
  -c:v prores_ks -profile:v 3 -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
  output/videos/lundy-master.mov
```

## Implementation phases and acceptance checks

| Phase | Deliverable and inspection |
|---|---|
| 1. Survey viewer, implemented | Open the full island, navigate to north/south and west cliffs, compare mapped shore and DTM, inspect overview and cliff stills, run transform/packing tests and backend probe. |
| 2. Hero terrain and imagery | Acquire native blocks, validate imagery rights and registration, measure screen-space terrain error and tile seams at film distances. Capture matched close-ups before/after. |
| 3. Environmental look | Compare analytical and spectral water in a ten-second offshore-to-shore test. Approve sun position, cloud movement and wet rock against late-summer reference photography. |
| 4. Landmark pass | Validate individual anchor, heading, dimensions, materials and two reference angles. Review each GLB in isolation and against terrain, then the whole village skyline. |
| 5. Vegetation and grading | Validate habitat masks, wall continuity, wind coherence, specular stability and grass density at three altitudes. Profile the worst shot. |
| 6. Editorial and inspection tools | Implement keyframe save/import, path overlay, shot solo, timeline scrubbing, environment controls and the proposed quality presets. Review a complete timecoded draft for speed, clipping and cut continuity. |
| 7. Deterministic delivery | Compare random-access and sequential frame hashes on the same machine. Interrupt and resume a 30-frame range. Inspect a 4K crop, estimate actual thermal render time, then export both masters and verify decoded frame count, colour tags and duration. |

The largest visual risks are cliff geometry in grazing views, mixed acquisition dates, low-resolution land colour, uncertain nearshore depths, and missing architectural dimensions. The largest delivery risks are unstable temporal sampling, water aliasing, GPU-device loss and memory pressure during unified-memory readback. Each has a shot-level validation step before the final render.
