# Lundy village façades

Choose **Façades** or **Massing** under Buildings to compare the same camera pose. **None** hides both layers. Direct links accept `?view=pub`, `?view=porch`, `?view=stores` or `?view=manor`. Append `&stage=1` to start with massing alone. The original trial is preserved on `codex/village-stage-1` at `33a9e94`.

## Evidence and limits

The 2023 overhead imagery supplied the roof traces. The LiDAR provides ground and building elevations. Neither resolves vertical window and door layouts reliably. The façade mesh uses hand-placed architectural details. All dimensions and positions are approximate, including on the elevations described below.

| Elevation | Evidence used | Interpretation |
| --- | --- | --- |
| Marisco Tavern, green side | [Geograph 7208582](https://www.geograph.org.uk/photo/7208582) | Two doorways, unevenly spaced windows, lamps, notice board and projecting wing. |
| Shop range | [Geograph 3113855](https://www.geograph.org.uk/photo/3113855) | Six shallow brick arches and stone piers. The three bays per roof section and simplified dark doors are estimates. |
| St Helen’s | [Historic England 1104955](https://historicengland.org.uk/listing/the-list/list-entry/1104955), [entrance and west end](https://www.geograph.org.uk/photo/7208774), [north elevation](https://tripbucket.com/dreams/dream/visit-st-helens-church-lundy-island-england/), [vestry and stair](https://www.geograph.org.uk/photo/4424467), [restored south and east elevations](https://www.mannwilliams.co.uk/projects/st-helens-church) | The model shows the church after the 2017 repairs. See the reconstruction notes below. |
| Old House | [National Trust MNA104962](https://heritagerecords.nationaltrust.org.uk/HBSMR/MonRecord.aspx?uid=MNA104962) | Sash patterns, stone courses and chimney stacks. The front is modelled flat and the opposite elevation repeats the main arrangement. |

## Additional elevations

Use the view IDs below with `?view=`. The names in parentheses correspond to the original roof survey. The photographs were used as visual references only. No image files or pixels from the linked sources are included in the model.

| View and survey parts | Reference | Features used and limits |
| --- | --- | --- |
| `square` · Square Cottage and Old House south end | [Landmark Trust](https://www.landmarktrust.org.uk/properties/square-cottage/), [Rob Farrow](https://www.geograph.org.uk/photo/7823911), [National Trust](https://heritagerecords.nationaltrust.org.uk/HBSMR/MonRecord.aspx?uid=MNA102483) | Unequal south casements and sashes, one vertical pair on the east, and windows in place of the assumed Old House end door. Courtyard arrangements are approximate. |
| `government` · Government House (East cottages) | [Julian Paren](https://www.geograph.org.uk/photo/6758281), [Landmark Trust](https://www.landmarktrust.org.uk/properties/government-house/) | Eight tall sashes around a pale door, stone band, plain end wall and stacks set in from the ends of the hips. Rear openings inferred. |
| `quarters` · The Quarters (Long range, porch and Rear cottages) | [Landmark Trust](https://www.landmarktrust.org.uk/properties/quarters/) | Weathered vertical boarding, mixed widths of casements on the church side. Spacing extrapolated beyond the photographed section. |
| `barn` · The Barn | [Landmark Trust](https://www.landmarktrust.org.uk/properties/the-barn/), [National Trust](https://heritagerecords.nationaltrust.org.uk/HBSMR/MonRecord.aspx?uid=MNA105178) | Six steps, offset gable door and high light, west road openings, north stack. The roundhouse and Barn Flats still need separate references. |
| `millcombe` · Millcombe House (Eastern house front and rear) | [Roger Cornfoot](https://www.geograph.org.uk/photo/7208550), [National Trust](https://heritagerecords.nationaltrust.org.uk/HBSMR/MonRecord.aspx?uid=MNA104884) | Cream render, parapet, pediment, blind upper light, blue door and sash divisions. The front projection is simplified and the original roof mesh remains. |
| `school` · Old School (Lane cottage and return) | [Landmark Trust](https://www.landmarktrust.org.uk/properties/old-school/), [National Trust](https://heritagerecords.nationaltrust.org.uk/HBSMR/MonRecord.aspx?uid=MNA101213) | Blue corrugated iron represented by narrow colour bands, projecting east porch, paired white windows and stone base. |
| `bramble` · Bramble Villas (Woodland house and wings) | [Landmark Trust](https://www.landmarktrust.org.uk/properties/bramble-villa-east/), [National Trust](https://heritagerecords.nationaltrust.org.uk/HBSMR/MonRecord.aspx?uid=MNA102902) | Cedar boards, two-light windows and shared veranda with four posts. Hidden sides are simplified. |
| `hanmers` · Hanmers (Lower road house and wing) | [Landmark Trust](https://www.landmarktrust.org.uk/properties/hanmers/), [National Trust](https://heritagerecords.nationaltrust.org.uk/HBSMR/MonRecord.aspx?uid=MNA102903) | Distant view from the path supports dark boards, three narrow sea-facing windows and a double-pot stack. Entrance located from the written description. |
| Radio Room | [National Trust](https://heritagerecords.nationaltrust.org.uk/HBSMR/MonRecord.aspx?uid=MNA100420) | Written evidence only. Two courtyard casements and a small north window. The recessed north cell is still represented by a single roof. |

The remaining cottages, sheds, farm buildings and obscured elevations use inferred patterns. Some small annexes and connecting walls remain plain. Mortar, glazing, colours and trim are illustrative. The aerial image still includes original shadows. No ground photographs are packaged. A dated, straight-on photograph of each elevation with a known reference dimension would allow the estimated layouts to be replaced.

## Maintenance

Edit the individual wall patterns in `src/buildings/facades.ts`. Wall coordinates run left to right viewed from outdoors. The survey generator in `tools/geoprocessing/village.py` samples terrain half a metre outside each wall at roughly metre intervals, relative to the section's ground datum. Changing the façade layout alone requires no survey rebuild. All details share one opaque mesh and material.

Run `npm test`, `.venv/bin/python -m unittest discover -s tests` and `npm run build`. Serve the build on port 4296 and run `node tools/inspect-village.mjs` to capture comparisons and close views in `output/village-stage-2`. Run `node tools/inspect-village.mjs --elevations` for the eight additional views. Set VIEWER_URL to use another server and PREVIEWS to override the output directory.

## St Helen’s Church

Directions follow the church axis. The west gable faces roughly northwest. The [Lundy Field Society report for 2017](https://lfs-resources.s3.amazonaws.com/ar67/LFS_Annual_Report_Vol_67.pdf#page=15) records reinstatement of the east window. The rectangular opening in the earlier vestry photograph predates that work. The restoration photograph supplies the three lights and tracery, stepped sill, grouped south chancel lancets, buttress and rainwater pipes.

The north wall has two nave windows between the tower and vestry, while the south has three. The west end has paired lancets, a rose and three narrow vents. The tower entrance has a gated arch, figure niche and clock in a diamond surround. The stair occupies part of the east belfry wall, leaving a single opening there.

`src/buildings/church.ts` adjusts the roof traces for the lean-to porch, tower junction and raised stair in both viewing modes. Both modes use untextured base roofs. The [restoration notes](https://sthelenslundy.co.uk/news/) describe slating during the 2017 works. Façades adds staggered slate courses to the nave, chancel, vestry and lean-to porch, with half-round clay ridges over the three gables. The two battlemented roofs have shallow falls, raised sheet joints, perimeter flashing and stone coping blocks. The lead finish, joint spacing, slate dimensions and ridge profiles are estimates. Turret height, opening dimensions, steps and mouldings are estimated from photographs. The niche carving, gargoyles, glass and tracery are simplified. The clock hands show a fixed illustrative time.
