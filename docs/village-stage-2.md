# Lundy village façades

Choose **Façades** or **Massing** under Buildings to compare the same camera pose. Buildings off hides both layers. Direct links accept `?view=pub`, `?view=porch`, `?view=stores` or `?view=manor`. Append `&stage=1` to start with massing alone. The original trial is preserved on `codex/village-stage-1` at `33a9e94`.

## Evidence and limits

The 2023 overhead imagery supplies the roofs. The LiDAR provides ground and building elevations. Neither resolves vertical window and door layouts reliably. The façade mesh uses hand-placed architectural details. All dimensions and positions are approximate, including on the four best documented buildings.

| Elevation | Evidence used | Interpretation |
| --- | --- | --- |
| Marisco Tavern, green side | [Geograph 7208582](https://www.geograph.org.uk/photo/7208582) | Two doorways, unevenly spaced windows, lamps, notice board and projecting wing. |
| Shop range | [Geograph 3113855](https://www.geograph.org.uk/photo/3113855) | Six shallow brick arches and stone piers. The three bays per roof section and simplified dark doors are estimates. |
| St Helen’s | [Historic England 1104955](https://historicengland.org.uk/listing/the-list/list-entry/1104955) and [south elevation](https://www.geograph.org.uk/photo/4429416) | Clock and niche over the entrance, paired belfry openings, battlements, nave and chancel windows. Tracery and turret are simplified. |
| Old House | [National Trust MNA104962](https://heritagerecords.nationaltrust.org.uk/HBSMR/MonRecord.aspx?uid=MNA104962) | Sash patterns, stone courses and chimney stacks. The front is modelled flat and the opposite elevation repeats the main arrangement. |

The remaining cottages, sheds, farm buildings and obscured elevations use inferred patterns. Some small annexes and connecting walls remain plain. Mortar, glazing, colours and trim are illustrative. The aerial image still includes original shadows. No ground photographs are packaged. A dated, straight-on photograph of each elevation with a known reference dimension would allow the estimated layouts to be replaced.

## Maintenance

Edit the individual wall patterns in `src/buildings/facades.ts`. Wall coordinates run left to right viewed from outdoors. The survey generator in `tools/geoprocessing/village.py` samples terrain half a metre outside each wall at roughly metre intervals, relative to the section's ground datum. Changing the façade layout alone requires no survey rebuild. All details share one opaque mesh and material.

Run `npm test`, `.venv/bin/python -m unittest discover -s tests` and `npm run build`. Serve the build on port 4296 and run `node tools/inspect-village.mjs` to capture comparisons and close views in `output/village-stage-2`. Set VIEWER_URL to use another server and PREVIEWS to override the output directory.
