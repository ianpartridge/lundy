# Lundy building photography audit before roof replacement

**Update** — The viewer now uses no aerial textures on buildings in either mode. The Quarters, Shop and Tavern have [modelled roof finishes](../src/buildings/roofing.ts). The Quarters uses shingles. Slate on the Shop and Tavern and standing seams on the shallow Tavern rear and annex are visual estimates. All six sections of [St Helen’s](village-stage-2.md#st-helens-church) and all 14 roof sections at the [three light stations](buildings-lights.md#roof-finishes) have detailed finishes. The [nine cottage sections](buildings-cottages.md#cottage-roof-finishes) at St John’s, Old School, Hanmers and Stoneycroft are also complete. The [castle and final outbuildings](buildings-review.md#castle-and-outbuilding-roofs) complete the surveyed roof replacements. Massing retains simplified surfaces. Terrain imagery is unchanged. The measurements below document the previous version.

The default **Façades** view exposes about **2,078 m²** of aerial roof imagery from above. Of 88 surveyed parts, 40 show photography over most of their footprint, six have partial exposure, 40 show less than 0.01 m² each from above and two at Tibbetts bypass the photo material entirely. Parts include wings, links and porches. The Radio Room counts once across its two modelled pitches.

**Massing** uses photographic roofs for all 63 village parts and 23 landmark parts. Façades adds detail over the same mesh. Switching the terrain surface leaves these materials unchanged. Selecting **None** hides the buildings, although the terrain itself may still show photographed structures.

## Where to start

The Quarters’ long range alone contributes about 310 m². Other large areas include the two keepers’ houses at North and South Lights, St Helen’s nave, St John’s cottages and both Shop sections. The Yard office intentionally retains the photographed finish. If the goal is to eliminate all photo sampling, replace the shared base material in both modes. Simply covering more roofs leaves the dependency in place.

## How to read the tables

The overhead percentage is the share of each projected base roof where its photograph is the nearest visible building surface. The area column measures that exposed portion in plan. The final column gives the largest exposed area projected onto the image plane from four 45° views. Small values can represent thin gaps between courses or edges. A dash means less than 0.01 m² in the sampled views.

These are geometry estimates. I projected the actual Three.js meshes per site with front-face culling and a depth buffer, sampling from above and from the four cardinal directions. The plan grid used 1 cm spacing. A second pass at 2 cm changed individual overhead areas by less than 0.02 m². The test includes neighbouring buildings within each site and excludes terrain, lighting, camera clipping and GPU depth precision. It cannot rule out gaps at other angles.

Survey names follow the [village](../public/village/survey.json) and [landmark](../public/landmarks/survey.json) files. West hall is the Black Shed, East cottages is Government House, Road store is the Rocket Shed and Bend store is the garden folly. Eastern house is Millcombe, Lane cottage is the Old School, Lane shed is identified as St John’s, Woodland is Bramble Villas and Lower road is Hanmers.

## Mostly photographic (40)

| Site | Survey part | Overhead | Exposed m² | Angled max m² |
|---|---|---:|---:|---:|
| village | Long range | 98.7% | 309.52 | 220.49 |
| north | North keepers | 93.1% | 132.92 | 91.66 |
| south | South keepers | 92.7% | 132.77 | 91.05 |
| village | St Helen’s nave | 92.6% | 127.57 | 89.92 |
| village | Lane shed | 96.2% | 108.19 | 80.41 |
| village | Shop north | 100.0% | 96.84 | 68.64 |
| village | Tavern rear | 96.6% | 86.67 | 64.74 |
| village | Shop south | 99.6% | 82.54 | 58.36 |
| old | Old west store | 98.6% | 75.94 | 53.70 |
| castle | Keep north | 89.0% | 68.65 | 59.76 |
| village | Yard office | 95.5% | 61.68 | 43.31 |
| south | South engine | 58.9% | 61.65 | 40.86 |
| village | St Helen’s chancel | 89.1% | 58.73 | 41.47 |
| castle | Keep east | 69.4% | 56.92 | 51.61 |
| village | Tavern lean-to | 96.8% | 56.52 | 59.11 |
| castle | Keep south | 87.2% | 51.29 | 44.68 |
| village | Road store | 95.9% | 37.19 | 26.52 |
| village | Lower road house | 97.7% | 34.36 | 24.57 |
| north | North link | 58.7% | 34.23 | 24.69 |
| village | Church tower | 77.6% | 31.86 | 17.33 |
| old | Old east store | 96.1% | 30.76 | 21.76 |
| stoney | Stoneycroft rear | 85.0% | 28.25 | 29.62 |
| village | West yard lean-to | 93.3% | 28.16 | 21.08 |
| village | Lane cottage | 94.5% | 25.11 | 17.66 |
| village | Vestry | 66.8% | 22.51 | 15.30 |
| south | South shelter | 96.2% | 22.49 | 15.97 |
| village | Yard store | 93.7% | 22.13 | 15.40 |
| south | South link | 66.5% | 20.48 | 13.52 |
| village | Long range porch | 93.5% | 19.00 | 13.50 |
| village | Tavern annex | 99.3% | 17.87 | 12.66 |
| south | South store | 82.2% | 17.00 | 11.14 |
| village | West yard return | 98.9% | 16.92 | 14.62 |
| village | Lane cottage return | 92.3% | 14.34 | 12.45 |
| village | East porch | 96.9% | 10.95 | 11.07 |
| stoney | Stoneycroft porch | 89.5% | 10.28 | 8.91 |
| village | Lane shed annex | 83.4% | 10.04 | 7.30 |
| south | South porch | 66.4% | 4.03 | 2.41 |
| north | North porch | 68.4% | 4.02 | 2.46 |
| village | Vestry porch | 73.3% | 3.65 | 4.51 |
| village | Tower stair | 61.4% | 2.89 | 0.75 |

## Partly photographic (6)

| Site | Survey part | Overhead | Exposed m² | Angled max m² |
|---|---|---:|---:|---:|
| north | North engine | 15.6% | 16.28 | 10.89 |
| old | Old passage | 42.8% | 12.99 | 7.55 |
| village | Square Cottage | 9.0% | 6.01 | 4.25 |
| village | Eastern bank range | 5.6% | 3.57 | 6.66 |
| village | Lower road wing | 4.0% | 1.74 | 2.56 |
| stoney | Stoneycroft | 1.3% | 0.74 | 1.23 |

## Covered or nearly covered from above (40)

| Site | Survey part | Overhead | Exposed m² | Angled max m² |
|---|---|---:|---:|---:|
| village | Rear cottages | — | — | 9.11 |
| village | Range corner | — | — | 4.90 |
| village | Yard west | — | — | 2.44 |
| village | Yard east | — | — | 1.67 |
| village | Stock shed | — | — | 0.70 |
| village | East cottages | — | — | 0.58 |
| old | Old keepers | — | — | 0.50 |
| village | Farm west | — | — | 0.45 |
| village | Farm east | — | — | 0.44 |
| village | Barn flats | — | — | 0.36 |
| village | Barn | — | — | 0.35 |
| village | Tavern | — | — | 0.35 |
| village | Farm cross range | — | — | 0.30 |
| village | West hall | — | — | 0.29 |
| village | Barn link | — | — | 0.29 |
| village | Upper east shed | — | — | 0.25 |
| village | Tavern wing | — | — | 0.22 |
| village | Upper west shed | — | — | 0.20 |
| village | Woodland north wing | — | — | 0.18 |
| village | North barn | — | — | 0.17 |
| village | Woodland south wing | — | — | 0.17 |
| landing | Jetty shed | — | — | 0.16 |
| village | Bend store | — | — | 0.15 |
| village | Eastern house front | — | — | 0.13 |
| village | Upper south extension | — | — | 0.11 |
| village | Upper east extension | — | — | 0.11 |
| village | Stock yard cabin | — | — | 0.10 |
| castle | Castle cottage | — | — | 0.10 |
| village | Radio Room | — | — | 0.09 |
| village | Woodland house | — | — | 0.07 |
| village | North barn porch | — | — | 0.04 |
| timehut | Time hut | — | — | 0.02 |
| village | Old House | — | — | — |
| village | Paddock shed | — | — | — |
| village | Roundhouse | — | — | — |
| village | Yard hut | — | — | — |
| village | Garden shed | — | — | — |
| village | Eastern house rear | — | — | — |
| village | Garden south shed | — | — | — |
| village | Garden hut | — | — | — |

## Structures without photographic materials

- [Tibbetts and its lookout](../src/buildings/tibbetts.ts) use custom masonry and coloured geometry in both modes.
- The three lighthouse towers and lanterns are separate from their adjoining photographic roofs. The [beacons and masonry](../src/buildings/landmarks.ts) use generated materials, as do the Castle walls, Battery cottages, magazine and gun house, Quarter Wall range and yard, and Quarry Hospital. Terrain can show through open ruins.
- The [jetty](../src/buildings/jetty.ts) and ship use geometry and colours. The Jetty shed is listed separately above.
- No building wall or façade material samples aerial imagery. Some dimensions and outlines were inferred from photographs.

## Former implementation

The [village](../tools/geoprocessing/village.py) and [landmark](../tools/geoprocessing/landmarks.py) exporters previously cropped the 2023 SWCM aerial survey into two roof atlases. [Building assembly](../src/buildings/village.ts#L173) previously applied them to roof triangles and generates granite for walls. [Façade geometry](../src/buildings/facades.ts) adds the detailed surfaces. The [viewer](../src/viewer/main.ts#L89) toggles their visibility independently of the base mesh.
