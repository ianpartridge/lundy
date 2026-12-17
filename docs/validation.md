# First milestone verification

The environment was an arm64 Mac. Built with Three.js 0.187.0, TypeScript 7.0.2 and Vite 8.4.4. The production build completed; Vite reports a bundle-size advisory for the renderer bundle. Node tests cover the local CRS origin and axes, sample-centre inversion, binary size and a Beacon Hill elevation check. Python tests exercise real WGS84-to-BNG conversion against the Battery reference and synthetic elevation packing with nodata, negative height and crop padding.

## Renderer checks

Chrome 159.0.8154.59, 1280 × 720, device scale factor 1, fixed ocean time, one warmed overview. Each run measured 120 animation-frame intervals. Three’s memory counter reported about 30.6 MiB of tracked allocations. This excludes browser and driver overhead. The reported cadences include display scheduling, CPU submission and any GPU stalls. Dedicated GPU timestamp measurements and sustained thermal performance are pending.

| Run | Selected backend | Median / p95 interval | Live counter | Record |
|---|---|---:|---:|---|
| Headless Chrome | WebGPU, Apple adapter reported metal-3, fallback false | 16.7 / 16.8 ms | 60 fps | [JSON](../output/previews/headless.json) |
| Headed Chrome | WebGPU, Apple adapter reported metal-3, fallback false | 8.3 / 9.1 ms | 120 fps | [JSON](../output/previews/headed.json) |
| Headless Chrome, forced GL | WebGL 2 backend | 16.7 / 16.7 ms | 60 fps | [JSON](../output/previews/headless-gl.json) |

The automated probe requests WebGPU adapter information separately from reading the renderer’s active backend. Accordingly, the Apple adapter entry in the forced-GL report describes WebGPU availability only. No console or page errors were reported on the final three runs. Safari rendering and frame-by-frame equality between backends remain untested.

## Visual review

[Island overview](../output/previews/headless-viewer.jpg) · [West-coast close view](../output/previews/headless-cliffs.jpg)

The initial overview clipped part of the south coast at 16:9. The revised camera includes the full island. The plateau’s elongated shape, south fields and western cliff line are legible from offshore. The first Battery still exposed stretched satellite colour on steep slopes. The revised version blends stone colour in world coordinates and uses a distance-based surf mask. Coast and plateau close-ups still show coarse silhouettes, soft field detail and acquisition-time shadows. The sea remains too even offshore for a documentary close pass.

Next visual acceptance shot: repeat the Battery pass with native 1 m survey blocks, licensed oblique cliff references and a surface-normal detail layer. Check protruding rocks and waterline alignment against the independently mapped tidal lines before adding vegetation or grading. The northern close-up also exposed triangular holes from underwater vertex culling. Keeping the neighbouring underwater sample ring restored the surface intersection in the revised still. The current stills are terrain-development output.

A further browser check switched all three surface modes, entered drone mode, moved vertically, returned to orbit and exported the North Lighthouse site as a clean PNG. [Exported canvas](../output/previews/north-site.png)

The system Homebrew FFmpeg executable failed to load libvmaf.3.dylib. An isolated arm64 FFmpeg 7.1 from imageio-ffmpeg 0.6.0 encoded three-frame H.264 and ProRes probes from the exported PNG with the documented transfer conversion. The probes used a repeated still to test the codecs.
