# Village buildings feasibility study

## Decision

Start with Marisco Tavern, Old House and the yard, then add St Helen’s. Reuse the existing Blender geometry as a measured starting point and check the farm separately. No changes to the live viewer were made for this study.

## Evidence

I loaded the three local Blender libraries together at identity, cast vertical rays at 120,000 cell centres over E213600–213900 and N143900–144300 and compared the highest model intersections with the EA surface grid. Both EA rasters have 1 m cells and the same British National Grid alignment. Subtracting the bare-earth DTM from each surface allows comparison on sloping ground. Each mask includes cells more than 2.5 m above the DTM. The overlap is intersection divided by union. Height comparisons use absolute elevations only where both masks include the full surrounding 3 × 3 neighbourhood. See the [window definitions and results](../output/village/audit.json).

| Review window | Mask overlap | Shared interior cells | Median absolute difference | 90th percentile |
|---|---:|---:|---:|---:|
| Tavern and Old House | 87.2% | 367 | 0.16 m | 0.47 m |
| St Helen’s | 85.8% | 177 | 0.21 m | 1.00 m |
| Shop and barn | 80.3% | 491 | 0.34 m | 0.76 m |
| Farm sheds | 66.2% | 543 | 0.26 m | 0.67 m |
| West cottages | 76.1% | 262 | 0.12 m | 1.25 m |
| East range | 87.9% | 83 | 0.14 m | 0.52 m |

These are window statistics. Adjacent structures, trees, equipment and missing buildings can contribute. Windows can overlap. The original modellers used the same DSM, so the results measure agreement with the reference. They do not establish survey accuracy or validate vertical walls. The exact EA flight dates remain unverified. The coastal programme imagery was sampled at 10 cm, which does not guarantee 10 cm positional accuracy. Shadows and apparent roof displacement need separate checks.

The [tavern crop](../output/village/0.webp) shows a roof junction at the east end, a row of rooflights on the south side and a curved feature on Old House’s east side. Check these against the detailed mesh. In the [church crop](../output/village/1.webp) the dark projection north-east of the tower is shadow. In the [farm crop](../output/village/3.webp), check the continuous southern roof, transverse link and northern yard against the low sections of the model. Do not infer a global shift from that window. [National Trust building history](https://heritagerecords.nationaltrust.org.uk/HBSMR/MonRecord.aspx?uid=MNA103227) and [conservation photographs](https://www.oldlightbuildingconservation.uk/project/lundy-marisco-tavern/) provide reference for identifying buildings and checking doors and stonework. Obtain permission before distributing any third-party photographic textures.

## Proposed implementation

1. Trace ridge and eave lines in the original north-up image. Use OS polygons for context, then fit separate roof planes to interior DSM returns, excluding chimneys and roof-edge mixtures. Keep absolute roof Z values and check each visible wall base against the native 1 m DTM. Extend foundations down to avoid gaps at the 4 m terrain transition. Do not add DTM height twice.
2. Blender coordinates are east, north and up relative to E213500 N145750, with Z in metres ODN. The viewer origin is E213750 N146000. After standard glTF Y-up conversion, translate the world-preserving scene by (-250, 0, 250) in Three.js. For site-local exports subtract the site datum once in Blender and position at (E−213750, ODN, 146000−N). The tavern yard datum should land at (-1, 112.94, 1961). Verify a second point at the church (34, 114.18, 2049). Avoid applying the local building rotations twice.
3. The evaluated mesh counts were 92,488 triangles for TavernCore, 171,823 for ChurchCore and 542,136 for HamletStation, excluding two text objects. Convert lettering to geometry or bake it. I found procedural noise and bump nodes in 44 of 60 materials. Bake reusable stone, slate and trim maps before GLB export. Use a simple roof silhouette at distance, and stream detailed materials and geometry per cluster on approach. Exclude duplicate paths and terrain. Measure actual GPU costs before deciding on distance thresholds.
4. Keep original imagery intact. Use a local ground patch beneath and immediately around each model to remove duplicate roof prints and conflicting photographic shadows. Switch together with the geometry. Verify from above and obliquely in both adaptive and full terrain modes. Check surface selection, camera collisions and at least 60 fps during approach. Roof details and façades need independent ground-level checks before claiming building-level accuracy.

## Reproduce

From the project root, with the sibling Lundy - Cinematic Digital Twin checkout and local raw survey files present, run

```sh
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --disable-autoexec --python tools/geoprocessing/village_surface.py
.venv/bin/python tools/geoprocessing/village_check.py
```

The intermediate NumPy grids are local diagnostics. Survey attribution and source links are in [the register](sources.md). Contains Southwest Coastal Monitoring aerial photography 2023 and OS data © Crown copyright and database right 2026. © Environment Agency copyright and/or database right 2022. All rights reserved. [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/).
