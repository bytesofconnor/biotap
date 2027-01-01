# 3D Specimen Model Attribution

Most Wallacea specimen GLBs under `/public/models/` are **CC0 1.0 Universal** (Public Domain Dedication). The Whale Shark model and the TRELLIS.2 models are **not** CC0 1.0; see the separate non-CC0 section below.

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

## Wave 23 — CC0 1.0 batch (48 models)

Verified 2026-12-23. 47 models sourced from Mint.gg free CC0 releases and 1 (American Bison) from a Grab3D CC0 public-domain release. Compressed with Meshopt + WebP (`EXT_meshopt_compression` + `KHR_mesh_quantization` + `EXT_texture_webp`). Grounded at y=0, centered XZ, unit bounding box, `metallic=0`, facing `+Z`. License: [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/).

| Species | File | Bytes | Author | Source | License |
| --- | --- | ---: | --- | --- | --- |
| Addax (`Addax nasomaculatus`) | `addax.931ccc0f.glb` | 198264 | Mint (mint.gg) free CC0 models | https://mint.gg/free-3d-models/addax | https://creativecommons.org/publicdomain/zero/1.0/ |
| American Bison (`Bison bison`) | `american-bison.073c9ddc.glb` | 153344 | Grab3D (CC0 public domain release) | https://grab3d.com/models/animals/buffalo/ | https://creativecommons.org/publicdomain/zero/1.0/ |
| Argali (`Ovis ammon`) | `argali.e0f6e9a0.glb` | 212316 | Mint (mint.gg) free CC0 models | https://mint.gg/free-3d-models/argali-sheep | https://creativecommons.org/publicdomain/zero/1.0/ |
| Atlantic Puffin (`Fratercula arctica`) | `atlantic-puffin.e79b052c.glb` | 180700 | Mint (mint.gg) free CC0 models | https://mint.gg/free-3d-models/atlantic-puffin | https://creativecommons.org/publicdomain/zero/1.0/ |
| Aye-aye (`Daubentonia madagascariensis`) | `aye-aye.9c2643f2.glb` | 225780 | Mint (mint.gg) free CC0 models | https://mint.gg/free-3d-models/aye-aye | https://creativecommons.org/publicdomain/zero/1.0/ |
| Beluga Whale (`Delphinapterus leucas`) | `beluga.9dff240e.glb` | 148244 | Mint (mint.gg) free CC0 models | https://mint.gg/free-3d-models/beluga-whale | https://creativecommons.org/publicdomain/zero/1.0/ |
| Bongo (`Tragelaphus eurycerus`) | `bongo.c23ccb04.glb` | 203456 | Mint (mint.gg) free CC0 models | https://mint.gg/free-3d-models/bongo-antelope | https://creativecommons.org/publicdomain/zero/1.0/ |
| West Indian Ocean Coelacanth (`Latimeria chalumnae`) | `coelacanth.86d86ffc.glb` | 196416 | Mint (mint.gg) free CC0 models | https://mint.gg/free-3d-models/coelacanth | https://creativecommons.org/publicdomain/zero/1.0/ |
| Gelada (`Theropithecus gelada`) | `gelada.6475ab09.glb` | 191880 | Mint (mint.gg) free CC0 models | https://mint.gg/free-3d-models/gelada-baboon | https://creativecommons.org/publicdomain/zero/1.0/ |
| Gemsbok (`Oryx gazella`) | `gemsbok.162eed7a.glb` | 219720 | Mint (mint.gg) free CC0 models | https://mint.gg/free-3d-models/gemsbok-oryx | https://creativecommons.org/publicdomain/zero/1.0/ |
| Giant Anteater (`Myrmecophaga tridactyla`) | `giant-anteater.235a2824.glb` | 307100 | Mint (mint.gg) free CC0 models | https://mint.gg/free-3d-models/giant-anteater | https://creativecommons.org/publicdomain/zero/1.0/ |
| Giant River Otter (`Pteronura brasiliensis`) | `giant-river-otter.4be57758.glb` | 170104 | Mint (mint.gg) free CC0 models | https://mint.gg/free-3d-models/giant-otter | https://creativecommons.org/publicdomain/zero/1.0/ |
| Greater Roadrunner (`Geococcyx californianus`) | `greater-roadrunner.3d293dcc.glb` | 282320 | Mint (mint.gg) free CC0 models | https://mint.gg/free-3d-models/greater-roadrunner | https://creativecommons.org/publicdomain/zero/1.0/ |
| Guanaco (`Lama guanicoe`) | `guanaco.4197272b.glb` | 254644 | Mint (mint.gg) free CC0 models | https://mint.gg/free-3d-models/guanaco | https://creativecommons.org/publicdomain/zero/1.0/ |
| Harpy Eagle (`Harpia harpyja`) | `harpy-eagle.97bc9e59.glb` | 291992 | Mint (mint.gg) free CC0 models | https://mint.gg/free-3d-models/harpy-eagle | https://creativecommons.org/publicdomain/zero/1.0/ |
| Iberian Lynx (`Lynx pardinus`) | `iberian-lynx.940a02b0.glb` | 243124 | Mint (mint.gg) free CC0 models | https://mint.gg/free-3d-models/iberian-lynx | https://creativecommons.org/publicdomain/zero/1.0/ |
| King Penguin (`Aptenodytes patagonicus`) | `king-penguin.2252f253.glb` | 169556 | Mint (mint.gg) free CC0 models | https://mint.gg/free-3d-models/king-penguin | https://creativecommons.org/publicdomain/zero/1.0/ |
| Koala (`Phascolarctos cinereus`) | `koala.e236f837.glb` | 220248 | Mint (mint.gg) free CC0 models | https://mint.gg/free-3d-models/koala | https://creativecommons.org/publicdomain/zero/1.0/ |
| Komodo Dragon (`Varanus komodoensis`) | `komodo-dragon.82268975.glb` | 399508 | Mint (mint.gg) free CC0 models | https://mint.gg/free-3d-models/komodo-dragon | https://creativecommons.org/publicdomain/zero/1.0/ |
| Leatherback Sea Turtle (`Dermochelys coriacea`) | `leatherback-sea-turtle.ae98bf38.glb` | 255256 | Mint (mint.gg) free CC0 models | https://mint.gg/free-3d-models/leatherback-sea-turtle | https://creativecommons.org/publicdomain/zero/1.0/ |
| Leopard Seal (`Hydrurga leptonyx`) | `leopard-seal.1bef3059.glb` | 172868 | Mint (mint.gg) free CC0 models | https://mint.gg/free-3d-models/leopard-seal | https://creativecommons.org/publicdomain/zero/1.0/ |
| Magellanic Penguin (`Spheniscus magellanicus`) | `magellanic-penguin.e0155336.glb` | 175500 | Mint (mint.gg) free CC0 models | https://mint.gg/free-3d-models/magellanic-penguin | https://creativecommons.org/publicdomain/zero/1.0/ |
| Mandrill (`Mandrillus sphinx`) | `mandrill.796ca0c7.glb` | 185052 | Mint (mint.gg) free CC0 models | https://mint.gg/free-3d-models/mandrill-monkey | https://creativecommons.org/publicdomain/zero/1.0/ |
| Marine Iguana (`Amblyrhynchus cristatus`) | `marine-iguana.05274db5.glb` | 388204 | Mint (mint.gg) free CC0 models | https://mint.gg/free-3d-models/marine-iguana | https://creativecommons.org/publicdomain/zero/1.0/ |
| Markhor (`Capra falconeri`) | `markhor.20c470e3.glb` | 272072 | Mint (mint.gg) free CC0 models | https://mint.gg/free-3d-models/markhor | https://creativecommons.org/publicdomain/zero/1.0/ |
| Muskox (`Ovibos moschatus`) | `muskox.8a460dd2.glb` | 283616 | Mint (mint.gg) free CC0 models | https://mint.gg/free-3d-models/musk-ox | https://creativecommons.org/publicdomain/zero/1.0/ |
| Narwhal (`Monodon monoceros`) | `narwhal.906bb582.glb` | 188452 | Mint (mint.gg) free CC0 models | https://mint.gg/free-3d-models/narwhal | https://creativecommons.org/publicdomain/zero/1.0/ |
| Northern Cardinal (`Cardinalis cardinalis`) | `northern-cardinal.4a8c0867.glb` | 214080 | Mint (mint.gg) free CC0 models | https://mint.gg/free-3d-models/red-cardinal | https://creativecommons.org/publicdomain/zero/1.0/ |
| Okapi (`Okapia johnstoni`) | `okapi.6cd13adc.glb` | 209416 | Mint (mint.gg) free CC0 models | https://mint.gg/free-3d-models/okapi | https://creativecommons.org/publicdomain/zero/1.0/ |
| Pallas's Cat (`Otocolobus manul`) | `pallas-cat.e2f184fa.glb` | 205360 | Mint (mint.gg) free CC0 models | https://mint.gg/free-3d-models/pallass-cat | https://creativecommons.org/publicdomain/zero/1.0/ |
| Platypus (`Ornithorhynchus anatinus`) | `platypus.5b0cc698.glb` | 227652 | Mint (mint.gg) free CC0 models | https://mint.gg/free-3d-models/platypus | https://creativecommons.org/publicdomain/zero/1.0/ |
| Proboscis Monkey (`Nasalis larvatus`) | `proboscis-monkey.2542cdee.glb` | 232876 | Mint (mint.gg) free CC0 models | https://mint.gg/free-3d-models/proboscis-monkey | https://creativecommons.org/publicdomain/zero/1.0/ |
| Przewalski's Horse (`Equus przewalskii`) | `przewalskis-horse.7e68948d.glb` | 183220 | Mint (mint.gg) free CC0 models | https://mint.gg/free-3d-models/przewalskis-horse | https://creativecommons.org/publicdomain/zero/1.0/ |
| Pygmy Hippopotamus (`Choeropsis liberiensis`) | `pygmy-hippopotamus.d769ad92.glb` | 171432 | Mint (mint.gg) free CC0 models | https://mint.gg/free-3d-models/pygmy-hippopotamus | https://creativecommons.org/publicdomain/zero/1.0/ |
| Quokka (`Setonix brachyurus`) | `quokka.7f83fb18.glb` | 250820 | Mint (mint.gg) free CC0 models | https://mint.gg/free-3d-models/quokka | https://creativecommons.org/publicdomain/zero/1.0/ |
| Ring-tailed Lemur (`Lemur catta`) | `ring-tailed-lemur.498a3077.glb` | 216336 | Mint (mint.gg) free CC0 models | https://mint.gg/free-3d-models/ring-tailed-lemur | https://creativecommons.org/publicdomain/zero/1.0/ |
| Shoebill (`Balaeniceps rex`) | `shoebill.48c79813.glb` | 231356 | Mint (mint.gg) free CC0 models | https://mint.gg/free-3d-models/shoebill-stork | https://creativecommons.org/publicdomain/zero/1.0/ |
| Dragon's Blood Tree (`Dracaena cinnabari`) | `socotra-dragon-blood-tree.5375425b.glb` | 259520 | Mint (mint.gg) free CC0 models | https://mint.gg/free-3d-models/dragon-blood-tree | https://creativecommons.org/publicdomain/zero/1.0/ |
| Southern Cassowary (`Casuarius casuarius`) | `southern-cassowary.cda5b061.glb` | 248708 | Mint (mint.gg) free CC0 models | https://mint.gg/free-3d-models/southern-cassowary | https://creativecommons.org/publicdomain/zero/1.0/ |
| Spectacled Bear (`Tremarctos ornatus`) | `spectacled-bear.0ca47d2c.glb` | 170620 | Mint (mint.gg) free CC0 models | https://mint.gg/free-3d-models/spectacled-bear | https://creativecommons.org/publicdomain/zero/1.0/ |
| Tasmanian Devil (`Sarcophilus harrisii`) | `tasmanian-devil.196bf5ab.glb` | 183500 | Mint (mint.gg) free CC0 models | https://mint.gg/free-3d-models/tasmanian-devil | https://creativecommons.org/publicdomain/zero/1.0/ |
| Thorny Devil (`Moloch horridus`) | `thorny-devil.e564e049.glb` | 453168 | Mint (mint.gg) free CC0 models | https://mint.gg/free-3d-models/thorny-devil | https://creativecommons.org/publicdomain/zero/1.0/ |
| Toco Toucan (`Ramphastos toco`) | `toco-toucan.ed221aed.glb` | 184384 | Mint (mint.gg) free CC0 models | https://mint.gg/free-3d-models/toucan | https://creativecommons.org/publicdomain/zero/1.0/ |
| Vicuña (`Lama vicugna`) | `vicuna.cec6aa27.glb` | 186324 | Mint (mint.gg) free CC0 models | https://mint.gg/free-3d-models/vicuna | https://creativecommons.org/publicdomain/zero/1.0/ |
| Walrus (`Odobenus rosmarus`) | `walrus.51bfda8d.glb` | 183436 | Mint (mint.gg) free CC0 models | https://mint.gg/free-3d-models/walrus | https://creativecommons.org/publicdomain/zero/1.0/ |
| Wandering Albatross (`Diomedea exulans`) | `wandering-albatross.6e2fba09.glb` | 202404 | Mint (mint.gg) free CC0 models | https://mint.gg/free-3d-models/wandering-albatross | https://creativecommons.org/publicdomain/zero/1.0/ |
| Wild Bactrian Camel (`Camelus ferus`) | `wild-bactrian-camel.fb8c3593.glb` | 270900 | Mint (mint.gg) free CC0 models | https://mint.gg/free-3d-models/bactrian-camel | https://creativecommons.org/publicdomain/zero/1.0/ |
| Wolverine (`Gulo gulo`) | `wolverine.b18d940b.glb` | 183816 | Mint (mint.gg) free CC0 models | https://mint.gg/free-3d-models/wild-wolverine | https://creativecommons.org/publicdomain/zero/1.0/ |

Includes previously held heroes Giant River Otter, Komodo Dragon, and Platypus.

## Separate Non-CC0 / AI-Generated models (18)

These assets are **not** CC0 1.0. Keep them labeled separately from the CC0 roster.

| Species | File | Bytes | License |
| --- | --- | ---: | --- |
| Whale Shark (`Rhincodon typus`) | `whale-shark.da9bf331.glb` | 364236 | Non-CC0 (MIT weights + Meta DINOv3 encoder; Space license `other`) |
| African Grey Parrot (`Psittacus erithacus`) | `african-grey-parrot.c8e63df4.glb` | 351956 | Non-CC0 (MIT weights + Meta DINOv3 encoder; Space license `other`) |
| Clouded Leopard (`Neofelis nebulosa`) | `clouded-leopard.1f2a0b1c.glb` | 471092 | Non-CC0 (MIT weights + Meta DINOv3 encoder; Space license `other`) |
| Maned Wolf (`Chrysocyon brachyurus`) | `maned-wolf.91f342f2.glb` | 256304 | Non-CC0 (MIT weights + Meta DINOv3 encoder; Space license `other`) |
| Fennec Fox (`Vulpes zerda`) | `fennec-fox.3c825b77.glb` | 342512 | Non-CC0 (MIT weights + Meta DINOv3 encoder; Space license `other`) |
| Keel-billed Toucan (`Ramphastos sulfuratus`) | `keel-billed-toucan.b3678a5a.glb` | 443076 | Non-CC0 (MIT weights + Meta DINOv3 encoder; Space license `other`) |
| Andean Condor (`Vultur gryphus`) | `andean-condor.add434a5.glb` | 386916 | Non-CC0 (MIT weights + Meta DINOv3 encoder; Space license `other`) |
| Blue-footed Booby (`Sula nebouxii`) | `blue-footed-booby.7c48d96e.glb` | 449380 | Non-CC0 (MIT weights + Meta DINOv3 encoder; Space license `other`) |
| Indian Peafowl (`Pavo cristatus`) | `indian-peafowl.243747c4.glb` | 582996 | Non-CC0 (MIT weights + Meta DINOv3 encoder; Space license `other`) |
| Kea (`Nestor notabilis`) | `kea.b425f5b3.glb` | 368476 | Non-CC0 (MIT weights + Meta DINOv3 encoder; Space license `other`) |
| Resplendent Quetzal (`Pharomachrus mocinno`) | `resplendent-quetzal.372573dc.glb` | 413196 | Non-CC0 (MIT weights + Meta DINOv3 encoder; Space license `other`) |
| Rhinoceros Hornbill (`Buceros rhinoceros`) | `rhinoceros-hornbill.177369bd.glb` | 325288 | Non-CC0 (MIT weights + Meta DINOv3 encoder; Space license `other`) |
| Secretarybird (`Sagittarius serpentarius`) | `secretarybird.19122c14.glb` | 355688 | Non-CC0 (MIT weights + Meta DINOv3 encoder; Space license `other`) |
| Superb Lyrebird (`Menura novaehollandiae`) | `superb-lyrebird.3f5a3eb0.glb` | 429956 | Non-CC0 (MIT weights + Meta DINOv3 encoder; Space license `other`) |
| Bornean Orangutan (`Pongo pygmaeus`) | `bornean-orangutan.fdc01025.glb` | 412028 | Non-CC0 (MIT weights + Meta DINOv3 encoder; Space license `other`) |
| California Condor (`Gymnogyps californianus`) | `california-condor.0f459804.glb` | 683696 | Non-CC0 (MIT weights + Meta DINOv3 encoder; Space license `other`) |
| Galápagos Tortoise (`Chelonoidis niger complex`) | `galapagos-tortoise.c6a9f635.glb` | 474076 | Non-CC0 (MIT weights + Meta DINOv3 encoder; Space license `other`) |
| Tuatara (`Sphenodon punctatus`) | `tuatara.8fc01460.glb` | 430212 | Non-CC0 (MIT weights + Meta DINOv3 encoder; Space license `other`) |

Shared TRELLIS.2 provenance:

- Generated with [`microsoft/TRELLIS.2-4B`](https://huggingface.co/microsoft/TRELLIS.2-4B) (MIT weights) plus the bundled Meta `DINOv3` encoder (separate Meta license).
- Inference Space: [`suvadityamuk/trellis2-cuda`](https://huggingface.co/spaces/suvadityamuk/trellis2-cuda) (license `"other"` — **not** CC0 1.0).
- Same Meshopt + WebP pipeline as the CC0 models: grounded at y=0, centered XZ, unit bounding box, `metallic=0`, facing `+Z`.
- Track separately from CC0 1.0 assets before commercial distribution.

Reference photos:

- Whale Shark: NOAA public-domain image [https://commons.wikimedia.org/wiki/File:Rhincodon_typus_fgbnms_(cropped).jpg](https://commons.wikimedia.org/wiki/File:Rhincodon_typus_fgbnms_(cropped).jpg) (Wikimedia Commons / NOAA (Public Domain)).
- African Grey Parrot: [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) — Toumoto(おぴ～＠コザクラインコ)　-> http://opi.toumoto.net — [https://commons.wikimedia.org/wiki/File:2007-10-28_AfricanGrayParrot_SideView_Meru.jpg](https://commons.wikimedia.org/wiki/File:2007-10-28_AfricanGrayParrot_SideView_Meru.jpg).
- Clouded Leopard: [CC0](https://creativecommons.org/publicdomain/zero/1.0/) — Daderot — [https://commons.wikimedia.org/wiki/File:Neofelis_nebulosa_macrosceloides_-_Museo_Civico_di_Storia_Naturale_Giacomo_Doria_-_Genoa,_Italy_-_DSC02745.JPG](https://commons.wikimedia.org/wiki/File:Neofelis_nebulosa_macrosceloides_-_Museo_Civico_di_Storia_Naturale_Giacomo_Doria_-_Genoa,_Italy_-_DSC02745.JPG).
- Maned Wolf: [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) — Jonathan Wilkins — [https://commons.wikimedia.org/wiki/File:Maned_wolf_walking_in_the_Serra_da_Canastra_against_a_white_background.png](https://commons.wikimedia.org/wiki/File:Maned_wolf_walking_in_the_Serra_da_Canastra_against_a_white_background.png).
- Fennec Fox: [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) — Daderot — [https://commons.wikimedia.org/wiki/File:Vulpes_zerda_(Fennecus_zerda)_-_Museo_Civico_di_Storia_Naturale_Giacomo_Doria_-_Genoa,_Italy_-_DSC02615.JPG](https://commons.wikimedia.org/wiki/File:Vulpes_zerda_(Fennecus_zerda)_-_Museo_Civico_di_Storia_Naturale_Giacomo_Doria_-_Genoa,_Italy_-_DSC02615.JPG).
- Keel-billed Toucan: [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) — Nicolás Díez Cruz — [https://commons.wikimedia.org/wiki/File:Colores_en_Tuchín.jpg](https://commons.wikimedia.org/wiki/File:Colores_en_Tuchín.jpg).
- Bornean Orangutan: [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) — Nanosanchez — [https://commons.wikimedia.org/wiki/File:Tanjung_Puting30477.jpg](https://commons.wikimedia.org/wiki/File:Tanjung_Puting30477.jpg).
- California Condor: [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/) — Don Graham — [https://commons.wikimedia.org/wiki/File:California-condor-gymnogyps-californianus-078_(21196759264).jpg](https://commons.wikimedia.org/wiki/File:California-condor-gymnogyps-californianus-078_(21196759264).jpg).
- Galápagos Tortoise: [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) — Matthew Field — [https://commons.wikimedia.org/wiki/File:Galapagos_giant_tortoise_Geochelone_elephantopus.jpg](https://commons.wikimedia.org/wiki/File:Galapagos_giant_tortoise_Geochelone_elephantopus.jpg).
- Tuatara: [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) — Sid Mosdell — [https://commons.wikimedia.org/wiki/File:Tuatara_(5205719005).jpg](https://commons.wikimedia.org/wiki/File:Tuatara_(5205719005).jpg).

`european-bison.glb` was generated in the same Wave 24 batch and is intentionally unwired: the reference photo is black-and-white, so the texture is grayscale pending a color regeneration. Wave 25 holds remaining: `blue-whale` (flat back slice), `hyacinth-macaw` (cropped tail). The December 2026 eight-bird batch wires Andean Condor, Blue-footed Booby, Indian Peafowl, Kea, Resplendent Quetzal, Rhinoceros Hornbill, Secretarybird, and Superb Lyrebird. The December 31 batch wires Bornean Orangutan, California Condor, Galápagos Tortoise, and Tuatara.
