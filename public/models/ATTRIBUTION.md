# 3D Specimen Model Attribution

All BioTap specimen GLBs under `/public/models/` are **CC0 1.0 Universal** (Public Domain Dedication).

## Wave 22 — Grab3D CC0 batch (14 models)

Verified 2026-12-23. Sourced from Grab3D CC0 public-domain releases, retopologized (Blender voxel remesh + Cycles color bake), then compressed with Meshopt + WebP (`EXT_meshopt_compression` + `KHR_mesh_quantization` + `EXT_texture_webp`). Grounded at y=0, centered XZ, unit bounding box, `metallic=0`, facing `+Z`.

| Species | File | Bytes | Source |
| --- | --- | ---: | --- |
| Emperor Penguin (`Aptenodytes forsteri`) | `emperor-penguin.4c4424ba.glb` | 237444 | https://grab3d.com/models/animals/penguin/ |
| Axolotl (`Ambystoma mexicanum`) | `axolotl.fd6ef3be.glb` | 268312 | https://grab3d.com/models/animals/axolotl/ |
| Red Panda (`Ailurus fulgens`) | `red-panda.2b42cbf9.glb` | 296148 | https://grab3d.com/models/animals/red-panda/ |
| Giant Panda (`Ailuropoda melanoleuca`) | `giant-panda.0fc9f46c.glb` | 228788 | https://grab3d.com/models/animals/panda/ |
| Polar Bear (`Ursus maritimus`) | `polar-bear.9b309e89.glb` | 333832 | https://grab3d.com/models/animals/polar-bear/ |
| Bengal Tiger (`Panthera tigris tigris`) | `bengal-tiger.08be28c3.glb` | 290584 | https://grab3d.com/models/animals/tiger/ |
| African Bush Elephant (`Loxodonta africana`) | `african-bush-elephant.609983a9.glb` | 242788 | https://grab3d.com/models/animals/elephant/ |
| Mountain Gorilla (`Gorilla beringei beringei`) | `mountain-gorilla.562b14c1.glb` | 250844 | https://grab3d.com/models/animals/gorilla/ |
| Red Kangaroo (`Osphranter rufus`) | `red-kangaroo.b73002e2.glb` | 298480 | https://grab3d.com/models/animals/kangaroo/ |
| Scarlet Macaw (`Ara macao`) | `scarlet-macaw.913ac18e.glb` | 304852 | https://grab3d.com/models/animals/parrot/ |
| Snowy Owl (`Bubo scandiacus`) | `snowy-owl.1da3d300.glb` | 290608 | https://grab3d.com/models/animals/snowy-owl/ |
| Grizzly Bear (`Ursus arctos horribilis`) | `grizzly-bear.ea8548ca.glb` | 319320 | https://grab3d.com/models/animals/grizzly-bear/ |
| Jaguar (`Panthera onca`) | `jaguar.134bf2f9.glb` | 296516 | https://grab3d.com/models/animals/jaguar/ |
| Saltwater Crocodile (`Crocodylus porosus`) | `saltwater-crocodile.829e5bd6.glb` | 335492 | https://grab3d.com/models/animals/crocodile/ |

Author credit for the Grab3D releases: **Grab3D (CC0 public domain release)**.

## Earlier pilots (4 models)

Also CC0 Meshopt+WebP exact-species models already in the live roster:

| Species | File | Bytes |
| --- | --- | ---: |
| Snow Leopard | `snow-leopard.b5bf423f.glb` | 351940 |
| Arctic Fox | `arctic-fox.4b671ab5.glb` | 548756 |
| Capybara | `capybara.2c89541f.glb` | 490700 |
| Bald Eagle | `bald-eagle.feee6331.glb` | 416436 |

These four remain the service-worker **install** precache set so SW install stays fast; additional models load on demand and are cached at runtime under `/models/*.glb`.
