# Stage 2 beyond the village

This trial extends the [village model](village-stage-2.md) at commit `131309f`. Set Buildings to **On** for full detail or **Off** for terrain alone. Append `&stage=1` to a viewpoint URL to inspect massing. Massing retains the lighthouse silhouettes and surviving walls. Buildings off restores the unmodified aerial terrain. Start at any close view by appending `?view=` and a view ID below.

## What was modelled

Eleven sites contain 25 roof sections, three lighthouse towers and six roofless structures or enclosures. A section can be a porch, lean-to or connecting passage. The vertex positions use British National Grid metres and heights above Ordnance Datum. No Blender assets or third-party ground photographs are bundled.

| View ID | Features and references | Accuracy limits |
| --- | --- | --- |
| north | [North Lighthouse](https://www.trinityhouse.co.uk/lighthouses-and-lightvessels/lundy-north-lighthouse), [listing](https://historicengland.org.uk/listing/the-list/list-entry/1277976), [ground view](https://www.geograph.org.uk/photo/7937415) | 17 m tower, lattice lantern, gallery, stepped white parapets, passage and attached blocks. Some openings and the passage gradient are estimated. |
| south | [South Lighthouse](https://www.trinityhouse.co.uk/lighthouses-and-lightvessels/lundy-south-lighthouse), [listing](https://historicengland.org.uk/listing/the-list/list-entry/1326625), [view from the west](https://www.geograph.org.uk/photo/3951509) | 16 m tower, accommodation, link, engine room and auxiliary structures. Glazing and equipment are simplified. |
| old | [Old Light](https://historicengland.org.uk/listing/the-list/list-entry/1016039), [keepers’ house](https://heritagerecords.nationaltrust.org.uk/HBSMR/MonRecord.aspx?uid=MNA104405), [exterior](https://thefamilyfreestylers.com/accommodation-on-lundy-island-old-lighthouse-upper/) | Tapered 29.6 m shaft and lantern assembly, stone courses, gallery, vane, hipped north-east end and outbuildings. The aerial image retains a displaced image of the tower west of its base. |
| stoney | [Stoneycroft](https://www.landmarktrust.org.uk/properties/stoneycroft/), [heritage description](https://heritagerecords.nationaltrust.org.uk/HBSMR/MonRecord.aspx?uid=MNA100372) | Main roof, lower return, porch and end stacks. Opening locations estimated. |
| tibbetts | [Landmark Trust photographs and 2018 floor plan](https://www.landmarktrust.org.uk/properties/tibbetts/), [Historic England 1104918](https://historicengland.org.uk/listing/the-list/list-entry/1104918) | Both splays, paired north sashes, east plank door, converted kitchen opening and axial chimney. Opening heights, rooflight interpretation and enclosure profile are estimates. |
| castle | [West entrance](https://commons.wikimedia.org/wiki/File:Marisco_Castle_Lundy.jpg), [east face](https://www.geograph.org.uk/photo/7990200), [Castle Cottage](https://www.landmarktrust.org.uk/properties/castle-cottage/), [keep cottages](https://heritagerecords.nationaltrust.org.uk/HBSMR/MonRecord.aspx?uid=MNA102588) | Three inner ranges, outer cottage, west gate, battlements, east projection and brick reveals. The keep is simplified. The wider earthworks remain part of the terrain. |
| landing | [Jetty and shore building](https://www.geograph.org.uk/photo/7990179) | Gabled shed. Bay count, doors and cladding inferred. Pier engineering and vessels are outside this building layer. |
| fog | [Battery Point](https://www.lundy.org.uk/about-lundy/island-tour/99-battery-point), [cottages](https://www.nationaltrust.org.uk/visit/devon/lundy/history-of-lundy), [gun house](https://lundympa.org.uk/shipwrecks/shipwrecks-aplenty) | Roofless gun house, magazine, gunners’ cottages and chimney. Surviving wall heights, breaks and partitions approximate. |
| timehut | [Quarry Timekeeper’s Hut](https://heritagerecords.nationaltrust.org.uk/HBSMR/MonRecord.aspx?uid=MNA102333) | Sloping roof, south door, six-light east window and circular memorial. The inscription is represented schematically. |
| quarter | [Quarter Wall cottages](https://heritagerecords.nationaltrust.org.uk/HBSMR/MonRecord.aspx?uid=MNA103569) | Footprint of the roofless range and yard, with approximate room divisions. |
| hospital | [Quarry Hospital](https://heritagerecords.nationaltrust.org.uk/HBSMR/MonRecord.aspx?uid=MNA101941) | Roofless perimeter. Entrance and surviving heights estimated. |

### Tibbetts

The dedicated model in `src/buildings/tibbetts.ts` uses the Trust plan with north pointing right. The 2023 coastal orthophoto gives a roughly 9 m length and 6.9 m north frontage. The plan is scaled to those dimensions and rotated about 13° east of grid north. The survey supplies the ground datum. Its two rectangular roof samples remain in the atlas for provenance.

The listing identifies the twelve-pane sashes, dressed granite, cornice and tall glazed chimney pot. The Trust photographs guide the surrounds and downpipes. The model shows the present building, after the Trust removed the rooftop observation room in 1971 and added the stock wall in 1988. The aerial image locates the path opening, roof seams and two raised rectangular features. Their glazing and the kitchen window subdivisions are inferred.

## Rebuilding and verification

The survey began with OS OpenMap Local building footprints, then a comparison of 1 m EA surface and ground returns against the 2023 Southwest Coastal Monitoring aerial mosaic. Rocks, scrub and steep cliffs can also produce high returns. The selection is a visual survey of identifiable buildings. It excludes ambiguous low covers near the airfield, freestanding field walls, most archaeological foundations and possible structures concealed by vegetation.

Coordinates in `config/landmarks/roofs.json` are pixels east and south of each site's north-west origin, divided by its pixels-per-metre scale. The first edge follows the ridge direction or the high side of a lean-to. Tower centres use ground coordinates because the top of a tall tower can be significantly displaced in aerial photography. Tower heights follow the published dimensions, checked against the local LiDAR peak. The glazings are opaque and the lanterns are unlit.

With the village input rasters installed, run `.venv/bin/python tools/geoprocessing/landmarks.py` to regenerate the isolated roof atlas and survey. The script reads only the required raster windows and reuses the village fitting routine. Keep both generated files together. Run `npm test`, `.venv/bin/python -m unittest discover -s tests`, and `npm run build`. With the preview on port 4296, use `node tools/inspect-village.mjs --island`. Add `--webgl` for the fallback renderer and set PREVIEWS to a different directory to retain both sets of images.
