# Village trial

This local branch adds 63 roof sections, including attached wings and small outbuildings. Open `/?view=village` or use the Viewpoint menu. The other shortcuts are `?view=tavern`, `?view=farm` and `?view=church`. Select **None** under Buildings to compare from the same camera or append `&buildings=off` to start without geometry. Aerial photography shows existing shadows in both views.

## Reversibility

The branch is `codex/village-stage-1`. The original main branch remains at `712f0fa`. To return to it, stop the preview, switch with `git switch main` and rebuild the local preview using `npm run build`. This preserves the experiment on its own branch. The photo pyramid, terrain data, original survey and previous investigation files were left intact.

## Inputs and method

- [Roof controls](../config/village/roofs.json) are manually traced in north-up 2023 Southwest Coastal Monitoring imagery. Each panel specifies its NW corner relative to E213600 N144000 and pixels per metre. Four successive corners describe a roof. The first edge is parallel to the ridge or the high edge of a lean-to. Names are working identifiers. The mapped village includes Manor Farm, St Helen’s, the cottages, shop, farm ranges and eastern approaches. The study window runs from E213600 to 214100 and N143850 to 144330. Small ambiguous structures and anything hidden under trees may be missing.
- [Survey builder](../tools/geoprocessing/village.py) samples the EA surface and terrain models independently at matched 1 m cell centres. Eaves and rises are estimated by fitting a constrained slope to the interior surface values. Heights are in metres ODN. The floor extends down into the terrain. The lower eave limit for minor sheds and the 65 cm tower parapet are modelling assumptions. The fitted roof profiles and shapes are approximations. Roof edges can differ from the wall line and the surveys may be from different years.
- The 2048 × 2048 WebP atlas retains 10 cm source sampling with margins. Projected roof coordinates are inset slightly at the eaves. [Three.js code](../src/buildings/village.ts) builds one roof batch and one wall batch, using a repeating procedural stone material. The height check uses downward roof rays. It is not a full collision system. No Blender geometry, ground patches, dynamic building shadows, openings or chimney models are included.
- Data credits and licences are in [the project source register](sources.md). Contains Southwest Coastal Monitoring aerial photography 2023. © Environment Agency copyright and/or database right 2022. All rights reserved. [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/).

## Rebuild

Generated geometry controls and roof atlas are included, so the browser needs no external survey services. Regeneration requires the SWCM VRT and adjacent PNG files plus a directory containing `dsm-143000.tif`, `ea_143000.tif` and `ea_144000.tif` in EPSG:27700. The default raw directory is the neighbouring Lundy survey checkout. Override it with `--raw`.

```sh
.venv/bin/python tools/geoprocessing/village.py
npm test
npm run build
npx vite preview --host localhost --port 4296
```

With the preview running, use `node tools/inspect-village.mjs` or `node tools/inspect-village.mjs --webgl` for browser checks and comparison views.
