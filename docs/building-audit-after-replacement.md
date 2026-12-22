# Lundy building audit after roof replacement

## Follow-up repairs after 12471aa

The [North Light passage](../output/roof-fixes/real-north-top.jpg) now meets the keepers’ house. A tapered apron joins [Castle Cottage](../output/roof-fixes/real-cable.jpg) to Keep North without moving the rooflights or flue. Both [farm ranges](../output/roof-fixes/real-farm-join.jpg) meet the cross range at their existing heights. These joins are reconstructions from the surveyed outlines. The six original millimetre scans found no remaining opening. The [regression tests](../tests/roof-joins.test.ts) also check 40 positions along each of four seams in Massing and detail.

The [yard roofs](../output/roof-fixes/marked-yard.jpg) now have closed course edges and folded verges. The [Government House porch](../output/roof-fixes/marked-porch.jpg) has matching vertices on the slates and lips. At 100 samples per projected metre, none of the three roofs showed exposed backing overhead or from eight directions at 45°. The magenta line above the porch belongs to the main house eave.

Folded metal edges now wrap the [stock yard cabin](../output/roof-fixes/marked-cabin.jpg) and [Barn link](../output/roof-fixes/marked-link.jpg). Both measured zero exposed backing across the same nine views, down from peaks of 1.49% and 1.02% respectively.

The [Stock shed](../output/roof-fixes/marked-stock-shed.jpg), [Barn flats](../output/roof-fixes/marked-barn-flats.jpg) and [Barn](../output/roof-fixes/marked-barn-roof.jpg) now have continuous trim along the eaves and up the gables. Peak exposure fell from 0.51%, 0.61% and 0.54% respectively to zero across all nine views. The small magenta line at the lower left of the Barn flats preview is on the neighbouring farm roof.

At [Hanmers](../output/roof-fixes/real-hanmers.jpg), the drone now accounts for the full stack when façades are visible. In Chrome, the minimum camera elevation above each pot was 101.022 m, 2 m above the 99.022 m pot tops. Massing retained its 98.920 m minimum at the same positions.

## Original findings at 12471aa

**No whole roof is missing from the current building inventory.** There are real gaps between some buildings, exposed strips of the backing roof under several finishes, and a camera clearance problem. No model files were changed for this audit.

The old [photography audit](building-roof-audit.md) records the position before replacement. This review covers the current working tree, including the uncommitted roof work. It does not assess the deployed site.

## 1. Open joins to investigate first

The figures below measure open sky down to ground level between building meshes. I sampled north–south lines at 1 mm intervals, counting the detailed roof and wall geometry. Dimensions are approximate and local to the stated section. Coordinates are British National Grid metres. Terrain is excluded from the ray test. I confirmed at least one clear vertical ray through the complete building group at each of the first three joins.

| Priority | Place and evidence | What I found | Recommended repair |
|---|---|---|---|
| High | [North Light passage](../output/roof-audit/roofaudit-real-north-top.jpg) | A strip of daylight separates the passage from the keepers’ house. Near N148119 the opening is about 38 cm at E213061, 31 cm at E213062 and 25 cm at E213063. The [listing](https://historicengland.org.uk/listing/the-list/list-entry/1277976) describes a connecting passage. | Extend the high end to meet the accommodation wall, including the sides, cap and flashing. Carry the join into Massing. |
| High | [Castle Cottage and Keep North](../output/roof-audit/roofaudit-real-cable.jpg) | About 51 cm open near E214142 N143782. The rooflights and flue are present. The gap runs along the high side, between the cottage and masonry. The 2023 plan view suggests a much closer attachment. | Check the intended abutment against a side photograph. Fit the upper edge and wall to the keep, preserving the lights, flue and chimney. |
| Medium | [Farm west and cross range](../output/roof-audit/roofaudit-real-farm-join.jpg) | About 12 cm at E213664 and 17 cm at E213672 near N144179.5. A narrow strip is open along the change of level. | Add a stepped apron or gutter to bridge the junction while retaining the height difference. |

### Other separations

- [Upper east shed, north end](../output/roof-audit/roofaudit-real-upper.jpg) has about 1.08 m open at E213695. The [south end](../output/roof-audit/roofaudit-real-upper-south.jpg) has about 10 cm at E213697. The 2023 imagery shows dark breaks and small enclosures beside the two cross wings. The model omits those enclosure details. Confirm which gaps are access ways before joining the roofs.
- [Tavern annex](../output/roof-audit/roofaudit-real-tavern.jpg) has roughly 1 m of open space at E213751 near N144063. The aerial shows a dark division and a small enclosed area. The separation may be intentional.
- [Barn link](../output/roof-audit/roofaudit-real-barn.jpg) has a gap between the survey outlines, but the detailed geometry closes the tested centre line. The chimney and trim explain why a footprint-only check would flag it.
- The [castle courtyard](../output/roof-audit/roofaudit-marked-castle.jpg) is intentionally open. The three finished keep slopes meet with abrupt steps. A more convincing valley and lead lining where the south and east ranges meet would improve close views. The [South Keep inventory](https://heritagerecords.nationaltrust.org.uk/HBSMR/MonRecord.aspx?uid=MNA102588) records a valley.

## 2. Roof finish gaps

The diagnostic previews use a temporary magenta colour for the solid backing roof, injected into the browser preview only. **Magenta means a finish is missing at that pixel. There is still a solid roof underneath.** The actual viewer uses ordinary muted backing colours. No roof photographs were requested.

| Roof | Largest exposed share at 45° | Interpretation |
|---|---:|---|
| Yard west | 7.2% | [Normal](../output/roof-audit/roofaudit-real-yard.jpg) and [highlighted](../output/roof-audit/roofaudit-marked-yard.jpg). The rows in [pairRoof](../src/buildings/yard-pair.ts#L49) finish at 33 mm and the next starts at 60 mm. The 27 mm step has no closing face. |
| Yard east | 7.3% | Same construction and repair. Add the exposed lip to every row on both slopes. |
| Government House porch | 5.4% | [Normal](../output/roof-audit/roofaudit-real-porch.jpg) and [highlighted](../output/roof-audit/roofaudit-marked-porch.jpg). [The slates](../src/buildings/roofing.ts#L45) follow the diagonal of the backing surface. Their full-width lip bridges across that bend. Split each lip at the same points as its tiles. |
| Stock yard cabin | 1.5% | Small exposed perimeter. Inspect edge returns before adding more detail. |
| Barn link | 1.0% | Mostly a detail-layer issue. Check the hip edges and eaves. |

Narrow edges are also visible on the [farm roofs](../output/roof-audit/roofaudit-marked-farm.jpg). Some exposure is expected at trim, recessed mortar joints or deliberate gaps. The [church parapet](../src/buildings/church.ts#L273) leaves 12 mm between coping blocks over the continuous backing. Do not fill every diagnostic pixel indiscriminately. The [Millcombe service range](../output/roof-audit/roofaudit-marked-bank.jpg) and [Square Cottage](../output/roof-audit/roofaudit-real-square.jpg) now have continuous main pitches at normal viewing distances.

## 3. Other modelling findings

- **Drone clearance at Hanmers.** The [viewer](../src/viewer/main.ts#L259) allows a camera height 2 m above the [solid building mesh](../src/buildings/village.ts#L214). The [two pots](../src/buildings/hanmers.ts#L81) are façade details. At the centre of each pot the minimum camera height is 98.920 m and its top is 99.022 m. That puts the camera about 10 cm inside the pot at minimum height. Add clearance proxies for tall stacks. Check projecting details when flying close.
- **Simplified finishes.** The [Barn, Old House, Government House, Millcombe and garden folly](../src/buildings/facades.ts#L877) use broad bands of colour across each pitch. They have roof surfaces but lack the individual slates and closed course edges used on newer roofs. They are cosmetic upgrades after the open joins.
- **Ground imagery.** The aerial terrain still shows photographed walls, shadows and pads. These can look like duplicate edges or floating structures around the mesh. Examples include [Tibbetts](../output/roof-audit/roofaudit-real-tibbetts.jpg), [North Light](../output/roof-audit/roofaudit-real-trinity.jpg) and the [farm](../output/roof-audit/roofaudit-real-airfield.jpg). Correct local terrain imagery separately from the roofs.
- **Site details.** The lower round apron by the North Light engine room and the [rectangular structure on the rocks](../output/roof-audit/roofaudit-real-north-rock.jpg) are candidates for additional geometry. The local imagery does not establish another enclosed, roofed building there. The [stock shed](../src/buildings/stock.ts#L61) has four modelled tanks. The 2023 mosaic near E213660 N144215 appears to show six circular tops. Check the two additional positions against the intended date before adding them.

## 4. Inventory and independent checks

- The two surveys contain 63 village and 25 island records. 86 use the standard roof builder. Radio Room divides into two roof sections within one record. [Tibbetts](../src/buildings/tibbetts.ts) replaces its two survey records with one custom building, with a seamed deck, rooflights and chimney. The historical lookout is deliberately absent according to the [project notes](island-stage-2.md). The three lanterns are separate from the surveyed roofs.
- The six ruin records cover the Battery cottages, magazine and gun house, Quarter Wall range and yard, and Quarry Hospital. Open shells and courtyards are intentional. The Battery magazine retains its vault. The jetty, ship, lighthouses, attached porches, bays and secondary detailing were checked through source or scene inspection. They are not additional entries in the percentage table.
- Of 34 OS OpenMap Local building polygons in the island window, 33 intersect at least one survey outline or light footprint on a 20 cm grid. The other is [a flat pad beside South Light’s helipad](../output/roof-audit/roofaudit-real-south.jpg), centred near E214417.6 N143653.4. A 10 × 9 m window of 1 m EA surface-minus-ground heights there peaks at about 0.5 m. I would not add a building on that evidence. The polygon comparison is a screening check. OS aggregates buildings and generalises boundaries.
- I also screened local EA elevation returns outside the outlines and inspected selected compact clusters against the 2023 Southwest Coastal Monitoring mosaic. Several were rocks, scrub, stacked materials or tanks. This was a targeted image review, not a census of every possible structure beneath vegetation or a check of construction since the survey.
- Source data and licensing are listed in [sources.md](sources.md). OS comparison contains Ordnance Survey data © Crown copyright and database right 2026. Environment Agency elevation data and Southwest Coastal Monitoring imagery were used as local reference data.

## 5. Measurements by survey part

The table measures the nearest visible solid roof surface in the detailed scene, as a percentage of that part’s projected base roof. It includes occlusion by other buildings in the same site. The calculation uses the actual mesh triangles, front faces, a 2 cm plan grid, an overhead view and eight 45° views at 45° compass intervals. A dash means less than 0.01%. The angled column is the largest percentage across those eight views. Oblique percentages measure projected area, not the physical area of missing tiles. Terrain occlusion, GPU precision and unsampled views can change the result. The measurements cannot detect empty space beyond a footprint, which is why the join checks above are separate.

A second 1 cm pass over 13 parts reproduced the largest problems. Yard west, Yard east and East porch measured 7.21%, 7.33% and 5.47% respectively. No part exceeded 0.43% backing exposure overhead. I also captured 26 Chrome views, including five diagnostic views, and ran the existing 51 tests and TypeScript checks successfully. The existing tests do not establish that separate buildings meet.

| Site | Survey part | Overhead | Largest angled share |
|---|---|---:|---:|
| village | Tavern | — | 0.01% |
| village | Tavern lean-to | — | 0.02% |
| village | Tavern rear | — | — |
| village | Tavern wing | — | — |
| village | Tavern annex | — | — |
| village | Old House | — | — |
| village | Radio Room | — | 0.61% |
| village | Square Cottage | — | — |
| village | West hall | — | 0.22% |
| village | West yard lean-to | — | — |
| village | West yard return | — | — |
| village | East cottages | — | 0.42% |
| village | East porch | 0.06% | 5.43% |
| village | Long range | — | — |
| village | Long range porch | — | — |
| village | Range corner | 0.01% | 0.01% |
| village | Rear cottages | — | — |
| village | Shop south | — | — |
| village | Shop north | — | — |
| village | Yard hut | — | — |
| village | Yard west | — | 7.21% |
| village | Yard east | — | 7.33% |
| village | Yard store | — | — |
| village | Garden shed | — | — |
| village | Farm west | — | 0.19% |
| village | Farm east | — | 0.18% |
| village | Farm cross range | — | 0.26% |
| village | Stock shed | — | 0.51% |
| village | Yard office | — | — |
| village | Barn flats | — | 0.61% |
| village | Barn link | — | 1.02% |
| village | Barn | — | 0.54% |
| village | Roundhouse | — | — |
| village | Road store | — | — |
| village | North barn | — | 0.07% |
| village | North barn porch | — | 0.43% |
| village | Upper west shed | — | 0.19% |
| village | Upper east shed | — | 0.11% |
| village | Upper east extension | — | 0.52% |
| village | Upper south extension | — | 0.50% |
| village | Paddock shed | — | — |
| village | St Helen’s nave | — | 0.02% |
| village | St Helen’s chancel | 0.01% | 0.02% |
| village | Church tower | 0.01% | 0.02% |
| village | Tower stair | 0.42% | 0.25% |
| village | Vestry | — | 0.01% |
| village | Vestry porch | 0.02% | — |
| village | Eastern house front | — | 0.38% |
| village | Eastern house rear | — | — |
| village | Eastern bank range | 0.02% | 0.53% |
| village | Lane cottage | — | — |
| village | Lane cottage return | — | — |
| village | Lane shed | — | — |
| village | Lane shed annex | — | — |
| village | Woodland house | — | 0.14% |
| village | Woodland south wing | — | 0.40% |
| village | Woodland north wing | — | 0.39% |
| village | Garden south shed | — | — |
| village | Stock yard cabin | 0.02% | 1.48% |
| village | Bend store | — | 0.99% |
| village | Lower road house | — | — |
| village | Lower road wing | — | — |
| village | Garden hut | — | — |
| north | North engine | — | — |
| north | North link | — | — |
| north | North keepers | — | — |
| north | North porch | — | — |
| south | South keepers | — | — |
| south | South porch | — | — |
| south | South link | — | — |
| south | South engine | — | — |
| south | South store | — | — |
| south | South shelter | — | — |
| old | Old keepers | — | 0.01% |
| old | Old passage | — | — |
| old | Old east store | — | — |
| old | Old west store | — | — |
| stoney | Stoneycroft | — | — |
| stoney | Stoneycroft rear | — | — |
| stoney | Stoneycroft porch | — | 0.78% |
| castle | Castle cottage | — | — |
| castle | Keep north | — | — |
| castle | Keep east | — | — |
| castle | Keep south | — | — |
| landing | Jetty shed | — | 0.14% |
| timehut | Time hut | — | 0.45% |
| tibbetts | Tibbetts | Custom deck | Custom deck |
| tibbetts | Tibbetts lookout | Historical record | Not present in target period |
