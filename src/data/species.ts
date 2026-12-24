import { enrichCatalog, type RawSpecies } from "./enrich";
import { WAVE4_RAW_SPECIES } from "./wave4";
import { WAVE5_RAW_SPECIES } from "./wave5";
import { WAVE6_RAW_SPECIES } from "./wave6";
import { WAVE13_RAW_SPECIES } from "./species-wave13";
import { hasBirdModeRecording } from "./verifiedBirdAudio";
import { specimenModelUrl } from "./specimenModels";

const RAW_SPECIES: RawSpecies[] = [
  {
    "id": "emperor-penguin",
    "commonName": "Emperor Penguin",
    "binomial": "Aptenodytes forsteri",
    "taxon": "Birds",
    "realm": "Antarctic",
    "difficulty": 5,
    "microEndemic": false,
    "fieldHook": "Sea ice, polar night, huddle",
    "whyHere": "Emperor penguins breed on stable Antarctic fast ice, where chicks can fledge before the ice breaks out.",
    "fieldNote": {
      "binomial": "Aptenodytes forsteri",
      "realm": "Antarctic",
      "habitat": "Antarctic fast ice and nearby Southern Ocean waters",
      "elevation": "Sea level to coastal ice shelves",
      "evolutionaryStory": "The largest living penguin, specialized for deep dives and winter breeding on ice rather than land.",
      "body": "Emperors walk inland onto stable sea ice to breed through the polar night. Males incubate a single egg on their feet while females forage at sea. The colony depends on ice that lasts until chicks can swim."
    },
    "biomeCue": "Coastal Antarctic sea ice",
    "conservation": "Near Threatened",
    "range": {
      "type": "Polygon",
      "coordinates": [
        [
          [
            -180,
            -64
          ],
          [
            -170,
            -64
          ],
          [
            -160,
            -64
          ],
          [
            -150,
            -64
          ],
          [
            -140,
            -64
          ],
          [
            -130,
            -64
          ],
          [
            -120,
            -64
          ],
          [
            -110,
            -64
          ],
          [
            -100,
            -64
          ],
          [
            -90,
            -64
          ],
          [
            -80,
            -64
          ],
          [
            -70,
            -64
          ],
          [
            -60,
            -64
          ],
          [
            -50,
            -64
          ],
          [
            -40,
            -64
          ],
          [
            -30,
            -64
          ],
          [
            -20,
            -64
          ],
          [
            -10,
            -64
          ],
          [
            0,
            -64
          ],
          [
            10,
            -64
          ],
          [
            20,
            -64
          ],
          [
            30,
            -64
          ],
          [
            40,
            -64
          ],
          [
            50,
            -64
          ],
          [
            60,
            -64
          ],
          [
            70,
            -64
          ],
          [
            80,
            -64
          ],
          [
            90,
            -64
          ],
          [
            100,
            -64
          ],
          [
            110,
            -64
          ],
          [
            120,
            -64
          ],
          [
            130,
            -64
          ],
          [
            140,
            -64
          ],
          [
            150,
            -64
          ],
          [
            160,
            -64
          ],
          [
            170,
            -64
          ],
          [
            180,
            -64
          ],
          [
            180,
            -90
          ],
          [
            -180,
            -90
          ],
          [
            -180,
            -64
          ]
        ]
      ]
    },
    "centroid": {
      "lng": 20,
      "lat": -78
    },
    "media": {
      "photoUrl": "https://upload.wikimedia.org/wikipedia/commons/a/a3/Aptenodytes_forsteri_-Snow_Hill_Island%2C_Antarctica_-adults_and_juvenile-8.jpg",
      "photoThumbUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a3/Aptenodytes_forsteri_-Snow_Hill_Island%2C_Antarctica_-adults_and_juvenile-8.jpg/960px-Aptenodytes_forsteri_-Snow_Hill_Island%2C_Antarctica_-adults_and_juvenile-8.jpg",
      "photoCredit": "Wikimedia Commons",
      "photoLicense": "Open license via Wikimedia Commons"
    },
    "storyTitle": "The Long Polar Night"
  },
  {
    "id": "snowy-owl",
    "commonName": "Snowy Owl",
    "binomial": "Bubo scandiacus",
    "taxon": "Birds",
    "realm": "Palearctic",
    "difficulty": 3,
    "microEndemic": false,
    "fieldHook": "Tundra, lemmings, silent wings",
    "whyHere": "Snowy owls nest on Arctic tundra, following lemming cycles across the Palearctic and Nearctic.",
    "fieldNote": {
      "binomial": "Bubo scandiacus",
      "realm": "Palearctic",
      "habitat": "Open Arctic tundra and coastal barrens",
      "elevation": "Sea level to low Arctic hills",
      "evolutionaryStory": "A diurnal owl of treeless country, with dense feathering and pale plumage for hunting in polar light.",
      "body": "Snowy owls breed where lemmings boom. In lean years they irrupt south across both northern continents. Their circumpolar range is treated here as Palearctic with a Nearctic extension."
    },
    "biomeCue": "Arctic tundra",
    "conservation": "Vulnerable",
    "range": {
      "type": "MultiPolygon",
      "coordinates": [
        [
          [
            [
              -168,
              71
            ],
            [
              -140,
              70
            ],
            [
              -95,
              73
            ],
            [
              -70,
              70
            ],
            [
              -60,
              66
            ],
            [
              -80,
              64
            ],
            [
              -120,
              68
            ],
            [
              -168,
              66
            ],
            [
              -168,
              71
            ]
          ]
        ],
        [
          [
            [
              5,
              71
            ],
            [
              30,
              71
            ],
            [
              60,
              72
            ],
            [
              100,
              74
            ],
            [
              140,
              72
            ],
            [
              180,
              70
            ],
            [
              180,
              66
            ],
            [
              140,
              68
            ],
            [
              80,
              68
            ],
            [
              40,
              68
            ],
            [
              10,
              69
            ],
            [
              5,
              71
            ]
          ]
        ]
      ]
    },
    "centroid": {
      "lng": -155.672,
      "lat": 87.942
    },
    "media": {
      "photoUrl": "https://upload.wikimedia.org/wikipedia/commons/f/f1/SnowyOwlAmericanBlackDuck.jpg",
      "photoThumbUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f1/SnowyOwlAmericanBlackDuck.jpg/960px-SnowyOwlAmericanBlackDuck.jpg",
      "photoCredit": "Wikimedia Commons",
      "photoLicense": "Open license via Wikimedia Commons"
    },
    "storyTitle": "White Wings Over Lemmings"
  },
  {
    "id": "atlantic-puffin",
    "commonName": "Atlantic Puffin",
    "binomial": "Fratercula arctica",
    "taxon": "Birds",
    "realm": "Palearctic",
    "difficulty": 2,
    "microEndemic": false,
    "fieldHook": "Sea cliffs, sand eels, burrows",
    "whyHere": "Puffins nest in burrows on North Atlantic cliffs and islands, feeding on cold, fish-rich seas.",
    "fieldNote": {
      "binomial": "Fratercula arctica",
      "realm": "Palearctic",
      "habitat": "Coastal cliffs, grassy island slopes, and offshore waters",
      "elevation": "Sea cliffs from a few meters to a few hundred meters",
      "evolutionaryStory": "An auk whose colorful bill is a breeding signal; winters far at sea after the colony empties.",
      "body": "Atlantic puffins commute between burrow colonies and productive shelf waters. Their range tracks the cool North Atlantic from Maine and Iceland to Norway and Brittany."
    },
    "biomeCue": "North Atlantic seabird cliffs",
    "conservation": "Vulnerable",
    "range": {
      "type": "Polygon",
      "coordinates": [
        [
          [
            -68,
            44
          ],
          [
            -55,
            48
          ],
          [
            -53,
            53
          ],
          [
            -20,
            66
          ],
          [
            -13,
            65
          ],
          [
            5,
            62
          ],
          [
            12,
            58
          ],
          [
            5,
            51
          ],
          [
            -5,
            50
          ],
          [
            -10,
            52
          ],
          [
            -25,
            63
          ],
          [
            -45,
            60
          ],
          [
            -60,
            52
          ],
          [
            -68,
            44
          ]
        ]
      ]
    },
    "centroid": {
      "lng": -31.143,
      "lat": 58.268
    },
    "media": {
      "photoUrl": "https://upload.wikimedia.org/wikipedia/commons/c/c4/Puffin_%28Fratercula_arctica%29.jpg",
      "photoThumbUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c4/Puffin_%28Fratercula_arctica%29.jpg/960px-Puffin_%28Fratercula_arctica%29.jpg",
      "photoCredit": "Wikimedia Commons",
      "photoLicense": "Open license via Wikimedia Commons"
    },
    "storyTitle": "Burrows Above Cold Water"
  },
  {
    "id": "bald-eagle",
    "commonName": "Bald Eagle",
    "binomial": "Haliaeetus leucocephalus",
    "taxon": "Birds",
    "realm": "Nearctic",
    "difficulty": 2,
    "microEndemic": false,
    "fieldHook": "Rivers, salmon, tall nests",
    "whyHere": "Bald eagles need fishable water and large nest trees across North America.",
    "fieldNote": {
      "binomial": "Haliaeetus leucocephalus",
      "realm": "Nearctic",
      "habitat": "Lakes, rivers, estuaries, and forested shorelines",
      "elevation": "Sea level to montane lakes",
      "evolutionaryStory": "A sea-eagle lineage that recolonized much of its range after pesticide bans and legal protection.",
      "body": "Bald eagles concentrate where open water meets tall timber. Alaska, the Pacific Northwest, the Great Lakes, and the Chesapeake remain strongholds."
    },
    "biomeCue": "Nearctic rivers, lakes, and coasts",
    "conservation": "Least Concern",
    "range": {
      "type": "Polygon",
      "coordinates": [
        [
          [
            -168,
            66
          ],
          [
            -140,
            60
          ],
          [
            -130,
            54
          ],
          [
            -124,
            48
          ],
          [
            -124,
            33
          ],
          [
            -117,
            32
          ],
          [
            -110,
            31
          ],
          [
            -97,
            26
          ],
          [
            -81,
            25
          ],
          [
            -80,
            32
          ],
          [
            -75,
            38
          ],
          [
            -70,
            44
          ],
          [
            -60,
            47
          ],
          [
            -55,
            52
          ],
          [
            -80,
            62
          ],
          [
            -110,
            68
          ],
          [
            -140,
            70
          ],
          [
            -168,
            66
          ]
        ]
      ]
    },
    "centroid": {
      "lng": -101.724,
      "lat": 51.592
    },
    "media": {
      "photoUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/db/Bald_eagle_about_to_fly_in_Alaska_%282016%29.jpg/3840px-Bald_eagle_about_to_fly_in_Alaska_%282016%29.jpg",
      "photoThumbUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/db/Bald_eagle_about_to_fly_in_Alaska_%282016%29.jpg/960px-Bald_eagle_about_to_fly_in_Alaska_%282016%29.jpg",
      "photoCredit": "Wikimedia Commons",
      "photoLicense": "Open license via Wikimedia Commons"
    },
    "storyTitle": "A Nest Above the River"
  },
  {
    "id": "northern-cardinal",
    "commonName": "Northern Cardinal",
    "binomial": "Cardinalis cardinalis",
    "taxon": "Birds",
    "realm": "Nearctic",
    "difficulty": 1,
    "microEndemic": false,
    "fieldHook": "Thickets, red flash, winter song",
    "whyHere": "Cardinals thrive in eastern North American thickets, suburbs, and forest edges.",
    "fieldNote": {
      "binomial": "Cardinalis cardinalis",
      "realm": "Nearctic",
      "habitat": "Woodland edges, hedgerows, gardens, and riparian scrub",
      "elevation": "Mostly lowlands below about 1,500 m",
      "evolutionaryStory": "A New World cardinal that expanded north as winters warmed and backyard feeding spread.",
      "body": "The male's red plumage and both sexes' songs make this a familiar Nearctic bird. The core range runs from the eastern United States into Mexico and Belize."
    },
    "biomeCue": "Eastern deciduous edge habitat",
    "conservation": "Least Concern",
    "range": {
      "type": "Polygon",
      "coordinates": [
        [
          [
            -105,
            32
          ],
          [
            -97,
            26
          ],
          [
            -90,
            29
          ],
          [
            -81,
            25
          ],
          [
            -80,
            32
          ],
          [
            -75,
            40
          ],
          [
            -70,
            43
          ],
          [
            -74,
            45
          ],
          [
            -88,
            46
          ],
          [
            -97,
            42
          ],
          [
            -104,
            36
          ],
          [
            -105,
            32
          ]
        ]
      ]
    },
    "centroid": {
      "lng": -89.262,
      "lat": 36.279
    },
    "media": {
      "photoUrl": "https://upload.wikimedia.org/wikipedia/commons/5/5c/Male_northern_cardinal_in_Central_Park_%2852612%29.jpg",
      "photoThumbUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5c/Male_northern_cardinal_in_Central_Park_%2852612%29.jpg/960px-Male_northern_cardinal_in_Central_Park_%2852612%29.jpg",
      "photoCredit": "Wikimedia Commons",
      "photoLicense": "Open license via Wikimedia Commons"
    },
    "storyTitle": "Red Flash in the Thicket"
  },
  {
    "id": "harpy-eagle",
    "commonName": "Harpy Eagle",
    "binomial": "Harpia harpyja",
    "taxon": "Birds",
    "realm": "Neotropical",
    "difficulty": 4,
    "microEndemic": false,
    "fieldHook": "Canopy, sloths, giant talons",
    "whyHere": "Harpy eagles hunt the unbroken canopy of lowland Neotropical rainforest.",
    "fieldNote": {
      "binomial": "Harpia harpyja",
      "realm": "Neotropical",
      "habitat": "Lowland tropical rainforest with emergent nest trees",
      "elevation": "Mostly below 900 m",
      "evolutionaryStory": "One of the world's most powerful eagles, built to take sloths and monkeys from the canopy.",
      "body": "Harpy eagles need large tracts of forest. Their range still spans southern Mexico through Amazonia, but fragmentation has emptied many former territories."
    },
    "biomeCue": "Amazon and Central American rainforest canopy",
    "conservation": "Vulnerable",
    "range": {
      "type": "Polygon",
      "coordinates": [
        [
          [
            -92,
            18
          ],
          [
            -84,
            15
          ],
          [
            -77,
            8
          ],
          [
            -70,
            8
          ],
          [
            -60,
            5
          ],
          [
            -50,
            2
          ],
          [
            -48,
            -5
          ],
          [
            -52,
            -12
          ],
          [
            -60,
            -15
          ],
          [
            -70,
            -12
          ],
          [
            -75,
            -5
          ],
          [
            -78,
            0
          ],
          [
            -80,
            7
          ],
          [
            -88,
            13
          ],
          [
            -92,
            18
          ]
        ]
      ]
    },
    "centroid": {
      "lng": -71.64,
      "lat": 3.109
    },
    "media": {
      "photoUrl": "https://upload.wikimedia.org/wikipedia/commons/3/3b/Harpia_harpyja_001_800.jpg",
      "photoThumbUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3b/Harpia_harpyja_001_800.jpg/960px-Harpia_harpyja_001_800.jpg",
      "photoCredit": "Wikimedia Commons",
      "photoLicense": "Open license via Wikimedia Commons"
    },
    "storyTitle": "Talons in the Canopy"
  },
  {
    "id": "resplendent-quetzal",
    "commonName": "Resplendent Quetzal",
    "binomial": "Pharomachrus mocinno",
    "taxon": "Birds",
    "realm": "Neotropical",
    "difficulty": 5,
    "microEndemic": true,
    "fieldHook": "Cloud forest, wild avocado",
    "whyHere": "Quetzals track fruiting laurels in cool montane cloud forest from Chiapas to western Panama.",
    "fieldNote": {
      "binomial": "Pharomachrus mocinno",
      "realm": "Neotropical",
      "habitat": "Montane cloud forest with abundant wild avocados",
      "elevation": "About 1,200–3,000 m",
      "evolutionaryStory": "A trogon whose iridescent train and fruit diet tie it to intact highland forest.",
      "body": "Resplendent quetzals nest in rotting snags and follow seasonal fruit. Their narrow elevational belt makes them sensitive to deforestation and warming."
    },
    "biomeCue": "Mesoamerican cloud forest",
    "conservation": "Near Threatened",
    "range": {
      "type": "Polygon",
      "coordinates": [
        [
          [
            -93.5,
            17.5
          ],
          [
            -91,
            16.5
          ],
          [
            -88,
            15.5
          ],
          [
            -85,
            14
          ],
          [
            -83,
            10.5
          ],
          [
            -82.2,
            8.8
          ],
          [
            -83.5,
            8.5
          ],
          [
            -85.5,
            10
          ],
          [
            -88,
            13.2
          ],
          [
            -91,
            15
          ],
          [
            -93.8,
            16.2
          ],
          [
            -93.5,
            17.5
          ]
        ]
      ]
    },
    "centroid": {
      "lng": -88.117,
      "lat": 13.635
    },
    "media": {
      "photoUrl": "https://upload.wikimedia.org/wikipedia/commons/8/80/Resplendent_quetzal_san_gerardo_de_dota_3.31.24_DSC_3989-topaz-denoiseraw.jpg",
      "photoThumbUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/80/Resplendent_quetzal_san_gerardo_de_dota_3.31.24_DSC_3989-topaz-denoiseraw.jpg/960px-Resplendent_quetzal_san_gerardo_de_dota_3.31.24_DSC_3989-topaz-denoiseraw.jpg",
      "photoCredit": "Wikimedia Commons",
      "photoLicense": "Open license via Wikimedia Commons"
    },
    "storyTitle": "A Tail Through Cloud Forest"
  },
  {
    "id": "scarlet-macaw",
    "commonName": "Scarlet Macaw",
    "binomial": "Ara macao",
    "taxon": "Birds",
    "realm": "Neotropical",
    "difficulty": 2,
    "microEndemic": false,
    "fieldHook": "River clay, loud pairs",
    "whyHere": "Scarlet macaws follow humid lowland forest and river corridors from Mexico to Amazonia.",
    "fieldNote": {
      "binomial": "Ara macao",
      "realm": "Neotropical",
      "habitat": "Humid evergreen forest, gallery forest, and forest edge",
      "elevation": "Mostly lowlands below 1,000 m",
      "evolutionaryStory": "A large seed-eating parrot whose strong bill and social flocks suit patchy tropical fruiting.",
      "body": "Scarlet macaws gather at clay licks for minerals and nest in large tree cavities. Captive trade and forest loss emptied parts of Central America."
    },
    "biomeCue": "Neotropical humid lowland forest",
    "conservation": "Least Concern",
    "range": {
      "type": "Polygon",
      "coordinates": [
        [
          [
            -93,
            18
          ],
          [
            -87,
            16
          ],
          [
            -83,
            10
          ],
          [
            -77,
            8
          ],
          [
            -70,
            6
          ],
          [
            -60,
            4
          ],
          [
            -52,
            -2
          ],
          [
            -55,
            -10
          ],
          [
            -64,
            -14
          ],
          [
            -72,
            -10
          ],
          [
            -76,
            -2
          ],
          [
            -78,
            4
          ],
          [
            -85,
            8
          ],
          [
            -90,
            14
          ],
          [
            -93,
            18
          ]
        ]
      ]
    },
    "centroid": {
      "lng": -75.571,
      "lat": 4.669
    },
    "media": {
      "photoUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/47/Scarlet_macaw_%28Ara_macao_cyanopterus%29_Copan.jpg/3840px-Scarlet_macaw_%28Ara_macao_cyanopterus%29_Copan.jpg",
      "photoThumbUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/47/Scarlet_macaw_%28Ara_macao_cyanopterus%29_Copan.jpg/960px-Scarlet_macaw_%28Ara_macao_cyanopterus%29_Copan.jpg",
      "photoCredit": "Wikimedia Commons",
      "photoLicense": "Open license via Wikimedia Commons"
    },
    "storyTitle": "Clay Licks at Dawn"
  },
  {
    "id": "toco-toucan",
    "commonName": "Toco Toucan",
    "binomial": "Ramphastos toco",
    "taxon": "Birds",
    "realm": "Neotropical",
    "difficulty": 3,
    "microEndemic": false,
    "fieldHook": "Woodland edge, giant bill",
    "whyHere": "Toco toucans favor semi-open woodland and forest edge across central and eastern South America.",
    "fieldNote": {
      "binomial": "Ramphastos toco",
      "realm": "Neotropical",
      "habitat": "Savanna woodland, gallery forest, and palm groves",
      "elevation": "Mostly below 1,200 m",
      "evolutionaryStory": "The largest toucan; its bill is a fruit tool and a radiator for dumping body heat.",
      "body": "Unlike deep-forest toucans, the toco often hunts the open cerrado and river woods of Brazil, Bolivia, and the Guianas."
    },
    "biomeCue": "Cerrado, gallery forest, and forest edge",
    "conservation": "Least Concern",
    "range": {
      "type": "Polygon",
      "coordinates": [
        [
          [
            -60,
            5
          ],
          [
            -50,
            2
          ],
          [
            -40,
            -3
          ],
          [
            -35,
            -8
          ],
          [
            -38,
            -16
          ],
          [
            -45,
            -23
          ],
          [
            -55,
            -22
          ],
          [
            -58,
            -16
          ],
          [
            -62,
            -10
          ],
          [
            -64,
            -4
          ],
          [
            -60,
            5
          ]
        ]
      ]
    },
    "centroid": {
      "lng": -51.609,
      "lat": -8.302
    },
    "media": {
      "photoUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5a/006_Toco_toucan_in_Encontro_das_%C3%81guas_State_Park_Photo_by_Giles_Laurent_%28cropped%29.jpg/3840px-006_Toco_toucan_in_Encontro_das_%C3%81guas_State_Park_Photo_by_Giles_Laurent_%28cropped%29.jpg",
      "photoThumbUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5a/006_Toco_toucan_in_Encontro_das_%C3%81guas_State_Park_Photo_by_Giles_Laurent_%28cropped%29.jpg/960px-006_Toco_toucan_in_Encontro_das_%C3%81guas_State_Park_Photo_by_Giles_Laurent_%28cropped%29.jpg",
      "photoCredit": "Wikimedia Commons",
      "photoLicense": "Open license via Wikimedia Commons"
    },
    "storyTitle": "The Bill That Sheds Heat"
  },
  {
    "id": "andean-condor",
    "commonName": "Andean Condor",
    "binomial": "Vultur gryphus",
    "taxon": "Birds",
    "realm": "Neotropical",
    "difficulty": 4,
    "microEndemic": false,
    "fieldHook": "High cliffs, rising air",
    "whyHere": "Condors ride Andean thermals from Venezuela to Tierra del Fuego, nesting on inaccessible cliffs.",
    "fieldNote": {
      "binomial": "Vultur gryphus",
      "realm": "Neotropical",
      "habitat": "Alpine grassland, cliffs, and open Pacific slopes",
      "elevation": "Sea cliffs to above 5,000 m",
      "evolutionaryStory": "A New World vulture built for soaring; one of the heaviest flying birds.",
      "body": "Andean condors cover huge distances on rising air. They nest on ledges and scavenge large carcasses across the mountain chain."
    },
    "biomeCue": "High Andes and Pacific desert coast",
    "conservation": "Vulnerable",
    "range": {
      "type": "Polygon",
      "coordinates": [
        [
          [
            -78,
            8
          ],
          [
            -72,
            7
          ],
          [
            -70,
            -5
          ],
          [
            -68,
            -16
          ],
          [
            -67,
            -23
          ],
          [
            -68,
            -35
          ],
          [
            -70,
            -45
          ],
          [
            -72,
            -54
          ],
          [
            -75,
            -52
          ],
          [
            -74,
            -40
          ],
          [
            -73,
            -30
          ],
          [
            -76,
            -18
          ],
          [
            -79,
            -5
          ],
          [
            -78,
            8
          ]
        ]
      ]
    },
    "centroid": {
      "lng": -72.968,
      "lat": -21.465
    },
    "media": {
      "photoUrl": "https://upload.wikimedia.org/wikipedia/commons/b/b9/AndeanCondorMale.jpg",
      "photoThumbUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b9/AndeanCondorMale.jpg/960px-AndeanCondorMale.jpg",
      "photoCredit": "Wikimedia Commons",
      "photoLicense": "Open license via Wikimedia Commons"
    },
    "storyTitle": "Thermals Along the Spine"
  },
  {
    "id": "secretarybird",
    "commonName": "Secretarybird",
    "binomial": "Sagittarius serpentarius",
    "taxon": "Birds",
    "realm": "Afrotropical",
    "difficulty": 3,
    "microEndemic": false,
    "fieldHook": "Open savanna, stomping snakes",
    "whyHere": "Secretarybirds hunt on foot across African grasslands and open savanna.",
    "fieldNote": {
      "binomial": "Sagittarius serpentarius",
      "realm": "Afrotropical",
      "habitat": "Open grassland, savanna, and lightly wooded plains",
      "elevation": "Mostly below 2,000 m",
      "evolutionaryStory": "A unique raptor lineage that evolved long legs for terrestrial hunting rather than aerial strikes.",
      "body": "Secretarybirds stride through grass, stamping snakes and insects. They need large open landscapes, now shrinking under agriculture."
    },
    "biomeCue": "Afrotropical savanna and grassland",
    "conservation": "Endangered",
    "range": {
      "type": "Polygon",
      "coordinates": [
        [
          [
            -16,
            16
          ],
          [
            0,
            15
          ],
          [
            15,
            14
          ],
          [
            32,
            12
          ],
          [
            42,
            10
          ],
          [
            42,
            2
          ],
          [
            40,
            -5
          ],
          [
            35,
            -15
          ],
          [
            32,
            -28
          ],
          [
            28,
            -34
          ],
          [
            20,
            -34
          ],
          [
            16,
            -28
          ],
          [
            12,
            -18
          ],
          [
            12,
            -5
          ],
          [
            8,
            4
          ],
          [
            -5,
            5
          ],
          [
            -16,
            12
          ],
          [
            -16,
            16
          ]
        ]
      ]
    },
    "centroid": {
      "lng": 15.576,
      "lat": -3.427
    },
    "media": {
      "photoUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/66/Secretary_bird_Mara_for_WC.jpg/3840px-Secretary_bird_Mara_for_WC.jpg",
      "photoThumbUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/66/Secretary_bird_Mara_for_WC.jpg/960px-Secretary_bird_Mara_for_WC.jpg",
      "photoCredit": "Wikimedia Commons",
      "photoLicense": "Open license via Wikimedia Commons"
    },
    "storyTitle": "A Raptor That Walks"
  },
  {
    "id": "shoebill",
    "commonName": "Shoebill",
    "binomial": "Balaeniceps rex",
    "taxon": "Birds",
    "realm": "Afrotropical",
    "difficulty": 4,
    "microEndemic": false,
    "fieldHook": "Papyrus swamp, still hunter",
    "whyHere": "Shoebills stand in papyrus and swamp grassland of the Nile and Congo basins.",
    "fieldNote": {
      "binomial": "Balaeniceps rex",
      "realm": "Afrotropical",
      "habitat": "Freshwater swamps, papyrus beds, and flooded grassland",
      "elevation": "Mostly 600–1,500 m basin wetlands",
      "evolutionaryStory": "A stork-like giant whose shoe-shaped bill seizes lungfish in oxygen-poor water.",
      "body": "Shoebills hunt by freezing, then lunging. Their strongholds are South Sudan, Uganda, and the Bangweulu and Malagarasi wetlands."
    },
    "biomeCue": "East-central African papyrus swamps",
    "conservation": "Vulnerable",
    "range": {
      "type": "Polygon",
      "coordinates": [
        [
          [
            28,
            10
          ],
          [
            33,
            9
          ],
          [
            34,
            4
          ],
          [
            32,
            0
          ],
          [
            30,
            -4
          ],
          [
            28,
            -8
          ],
          [
            26,
            -9
          ],
          [
            24,
            -6
          ],
          [
            25,
            0
          ],
          [
            27,
            5
          ],
          [
            28,
            10
          ]
        ]
      ]
    },
    "centroid": {
      "lng": 28.638,
      "lat": 1.002
    },
    "media": {
      "photoUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fe/Shoebill_%28Balaeniceps_rex%29%2C_Uganda_%2852948709877%29.jpg/3840px-Shoebill_%28Balaeniceps_rex%29%2C_Uganda_%2852948709877%29.jpg",
      "photoThumbUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fe/Shoebill_%28Balaeniceps_rex%29%2C_Uganda_%2852948709877%29.jpg/960px-Shoebill_%28Balaeniceps_rex%29%2C_Uganda_%2852948709877%29.jpg",
      "photoCredit": "Wikimedia Commons",
      "photoLicense": "Open license via Wikimedia Commons"
    },
    "storyTitle": "Stillness in the Papyrus"
  },
  {
    "id": "indian-peafowl",
    "commonName": "Indian Peafowl",
    "binomial": "Pavo cristatus",
    "taxon": "Birds",
    "realm": "Indomalayan",
    "difficulty": 1,
    "microEndemic": false,
    "fieldHook": "Dry forest, monsoon display",
    "whyHere": "Indian peafowl occupy deciduous forest, scrub, and farmland across the subcontinent.",
    "fieldNote": {
      "binomial": "Pavo cristatus",
      "realm": "Indomalayan",
      "habitat": "Dry deciduous forest, scrub, cultivation, and village groves",
      "elevation": "Lowlands to about 1,800 m",
      "evolutionaryStory": "A pheasant whose extravagant train evolved under sexual selection in open woodland.",
      "body": "Peafowl roost in trees and forage on the ground. The native range is the Indian subcontinent and Sri Lanka."
    },
    "biomeCue": "Indian dry forest and village edge",
    "conservation": "Least Concern",
    "range": {
      "type": "Polygon",
      "coordinates": [
        [
          [
            68,
            24
          ],
          [
            72,
            32
          ],
          [
            78,
            33
          ],
          [
            88,
            27
          ],
          [
            92,
            24
          ],
          [
            88,
            22
          ],
          [
            80,
            8
          ],
          [
            77,
            8
          ],
          [
            73,
            15
          ],
          [
            70,
            21
          ],
          [
            68,
            24
          ]
        ]
      ]
    },
    "centroid": {
      "lng": 77.623,
      "lat": 21.845
    },
    "media": {
      "photoUrl": "https://upload.wikimedia.org/wikipedia/commons/7/7f/Peacock_on_tree_%2852077240794%29.jpg",
      "photoThumbUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7f/Peacock_on_tree_%2852077240794%29.jpg/960px-Peacock_on_tree_%2852077240794%29.jpg",
      "photoCredit": "Wikimedia Commons",
      "photoLicense": "Open license via Wikimedia Commons"
    },
    "storyTitle": "A Train for the Monsoon"
  },
  {
    "id": "rhinoceros-hornbill",
    "commonName": "Rhinoceros Hornbill",
    "binomial": "Buceros rhinoceros",
    "taxon": "Birds",
    "realm": "Indomalayan",
    "difficulty": 5,
    "microEndemic": false,
    "fieldHook": "Tall dipterocarp, sealed nest",
    "whyHere": "This hornbill needs mature Sundaic rainforest with large nest cavities.",
    "fieldNote": {
      "binomial": "Buceros rhinoceros",
      "realm": "Indomalayan",
      "habitat": "Primary and tall secondary lowland rainforest",
      "elevation": "Mostly below 1,200 m",
      "evolutionaryStory": "A canopy frugivore; the female seals herself into a tree cavity while the male provisions her.",
      "body": "Rhinoceros hornbills range across the Malay Peninsula, Sumatra, Borneo, and Java. Logging removes the giant trees they nest in."
    },
    "biomeCue": "Lowland dipterocarp forest of Sundaland",
    "conservation": "Vulnerable",
    "range": {
      "type": "Polygon",
      "coordinates": [
        [
          [
            98,
            6
          ],
          [
            102,
            6
          ],
          [
            104,
            2
          ],
          [
            109,
            2
          ],
          [
            116,
            6
          ],
          [
            119,
            5
          ],
          [
            118,
            0
          ],
          [
            114,
            -3
          ],
          [
            110,
            -3
          ],
          [
            104,
            -5
          ],
          [
            102,
            -2
          ],
          [
            100,
            2
          ],
          [
            98,
            6
          ]
        ]
      ]
    },
    "centroid": {
      "lng": 107.228,
      "lat": 1.707
    },
    "media": {
      "photoUrl": "https://upload.wikimedia.org/wikipedia/commons/6/6f/Buceros_rhinoceros_-Singapore_Zoo_-pair-8a.jpg",
      "photoThumbUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6f/Buceros_rhinoceros_-Singapore_Zoo_-pair-8a.jpg/960px-Buceros_rhinoceros_-Singapore_Zoo_-pair-8a.jpg",
      "photoCredit": "Wikimedia Commons",
      "photoLicense": "Open license via Wikimedia Commons"
    },
    "storyTitle": "A Nest Sealed in Wood"
  },
  {
    "id": "superb-lyrebird",
    "commonName": "Superb Lyrebird",
    "binomial": "Menura novaehollandiae",
    "taxon": "Birds",
    "realm": "Australasian",
    "difficulty": 5,
    "microEndemic": false,
    "fieldHook": "Wet forest, borrowed songs",
    "whyHere": "Lyrebirds scratch leaf litter in wet forests of southeast Australia.",
    "fieldNote": {
      "binomial": "Menura novaehollandiae",
      "realm": "Australasian",
      "habitat": "Wet forest and rainforest gullies with deep litter",
      "elevation": "Foothills to montane forest",
      "evolutionaryStory": "A ground bird famous for mimicry; males display with a lyre-shaped tail on forest mounds.",
      "body": "Superb lyrebirds turn over soil as they feed, shaping forest litter communities. Their range hugs the wet southeast from Victoria to southeast Queensland."
    },
    "biomeCue": "Southeast Australian wet sclerophyll forest",
    "conservation": "Least Concern",
    "range": {
      "type": "Polygon",
      "coordinates": [
        [
          [
            145,
            -28
          ],
          [
            153,
            -28
          ],
          [
            153,
            -38
          ],
          [
            147,
            -39
          ],
          [
            145,
            -37
          ],
          [
            145,
            -28
          ]
        ]
      ]
    },
    "centroid": {
      "lng": 147.975,
      "lat": -33.052
    },
    "media": {
      "photoUrl": "https://upload.wikimedia.org/wikipedia/commons/a/ae/Superb_lyrbird_in_scrub.jpg",
      "photoThumbUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ae/Superb_lyrbird_in_scrub.jpg/960px-Superb_lyrbird_in_scrub.jpg",
      "photoCredit": "Wikimedia Commons",
      "photoLicense": "Open license via Wikimedia Commons"
    },
    "storyTitle": "The Forest That Mimics Itself"
  },
  {
    "id": "kea",
    "commonName": "Kea",
    "binomial": "Nestor notabilis",
    "taxon": "Birds",
    "realm": "Australasian",
    "difficulty": 4,
    "microEndemic": true,
    "fieldHook": "Alpine parrot, curious bill",
    "whyHere": "Kea live only in the South Island mountains of New Zealand.",
    "fieldNote": {
      "binomial": "Nestor notabilis",
      "realm": "Australasian",
      "habitat": "Mountain beech forest, subalpine scrub, and alpine basins",
      "elevation": "About 600–2,000 m",
      "evolutionaryStory": "An alpine parrot whose intelligence and boldness evolved with scarce, seasonal mountain food.",
      "body": "Kea are the world's only alpine parrots. They nest in rock cavities and range widely across the Southern Alps."
    },
    "biomeCue": "Southern Alps beech forest and alpine zone",
    "conservation": "Endangered",
    "range": {
      "type": "Polygon",
      "coordinates": [
        [
          [
            166.3,
            -40.8
          ],
          [
            168.5,
            -41.2
          ],
          [
            171.5,
            -42.5
          ],
          [
            173.2,
            -43.5
          ],
          [
            171.8,
            -45.2
          ],
          [
            169.5,
            -46.2
          ],
          [
            167.2,
            -45.8
          ],
          [
            166.5,
            -44
          ],
          [
            166.3,
            -40.8
          ]
        ]
      ]
    },
    "centroid": {
      "lng": 168.953,
      "lat": -43.361
    },
    "media": {
      "photoUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/34/Nestor_notabilis_-Fiordland%2C_New_Zealand-8b.jpg/3840px-Nestor_notabilis_-Fiordland%2C_New_Zealand-8b.jpg",
      "photoThumbUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/34/Nestor_notabilis_-Fiordland%2C_New_Zealand-8b.jpg/960px-Nestor_notabilis_-Fiordland%2C_New_Zealand-8b.jpg",
      "photoCredit": "Wikimedia Commons",
      "photoLicense": "Open license via Wikimedia Commons"
    },
    "storyTitle": "The Parrot Above the Bushline"
  },
  {
    "id": "kakapo",
    "commonName": "Kākāpō",
    "binomial": "Strigops habroptila",
    "taxon": "Birds",
    "realm": "Australasian",
    "difficulty": 5,
    "microEndemic": true,
    "fieldHook": "Night parrot, island refuge",
    "whyHere": "Wild kākāpō survive only on predator-free New Zealand islands after mainland extinction.",
    "fieldNote": {
      "binomial": "Strigops habroptila",
      "realm": "Australasian",
      "habitat": "Island forest and scrub managed as sanctuaries",
      "elevation": "Coastal hills to low mountains",
      "evolutionaryStory": "A flightless, nocturnal, lek-breeding parrot that evolved without mammalian predators.",
      "body": "Kākāpō once occupied both main islands. Introduced mammals erased them; remaining birds live on intensively managed offshore islands."
    },
    "biomeCue": "Predator-free southern islands",
    "conservation": "Critically Endangered",
    "range": {
      "type": "MultiPolygon",
      "coordinates": [
        [
          [
            [
              166.4,
              -46.7
            ],
            [
              167.9,
              -46.7
            ],
            [
              167.9,
              -47.3
            ],
            [
              166.4,
              -47.3
            ],
            [
              166.4,
              -46.7
            ]
          ]
        ],
        [
          [
            [
              167.6,
              -45.7
            ],
            [
              168.2,
              -45.7
            ],
            [
              168.2,
              -46.2
            ],
            [
              167.6,
              -46.2
            ],
            [
              167.6,
              -45.7
            ]
          ]
        ]
      ]
    },
    "centroid": {
      "lng": 167.424,
      "lat": -46.422
    },
    "media": {
      "photoUrl": "https://upload.wikimedia.org/wikipedia/commons/a/aa/Sirocco_full_length_portrait.jpg",
      "photoThumbUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/aa/Sirocco_full_length_portrait.jpg/960px-Sirocco_full_length_portrait.jpg",
      "photoCredit": "Wikimedia Commons",
      "photoLicense": "Open license via Wikimedia Commons"
    },
    "storyTitle": "The Night Parrot's Last Islands"
  },
  {
    "id": "wandering-albatross",
    "commonName": "Wandering Albatross",
    "binomial": "Diomedea exulans",
    "taxon": "Birds",
    "realm": "Oceanic",
    "difficulty": 5,
    "microEndemic": false,
    "fieldHook": "Open ocean, endless glide",
    "whyHere": "Wandering albatrosses breed on remote subantarctic islands and roam the Southern Ocean.",
    "fieldNote": {
      "binomial": "Diomedea exulans",
      "realm": "Oceanic",
      "habitat": "Oceanic islands for nesting; open Southern Ocean for foraging",
      "elevation": "Sea level nesting colonies",
      "evolutionaryStory": "The longest wings of any living bird, tuned for dynamic soaring in the roaring forties.",
      "body": "Birds nest on South Georgia, the Prince Edwards, Crozets, Kerguelen, and Macquarie, then circumnavigate the Southern Ocean between breeding years."
    },
    "biomeCue": "Subantarctic islands and Southern Ocean",
    "conservation": "Vulnerable",
    "range": {
      "type": "MultiPolygon",
      "coordinates": [
        [
          [
            [
              -38.2,
              -53.9
            ],
            [
              -36,
              -53.9
            ],
            [
              -36,
              -54.9
            ],
            [
              -38.2,
              -54.9
            ],
            [
              -38.2,
              -53.9
            ]
          ]
        ],
        [
          [
            [
              37.5,
              -46.6
            ],
            [
              38.1,
              -46.6
            ],
            [
              38.1,
              -47
            ],
            [
              37.5,
              -47
            ],
            [
              37.5,
              -46.6
            ]
          ]
        ],
        [
          [
            [
              51.5,
              -46.2
            ],
            [
              52.4,
              -46.2
            ],
            [
              52.4,
              -46.6
            ],
            [
              51.5,
              -46.6
            ],
            [
              51.5,
              -46.2
            ]
          ]
        ],
        [
          [
            [
              68.5,
              -48.5
            ],
            [
              70.6,
              -48.5
            ],
            [
              70.6,
              -49.8
            ],
            [
              68.5,
              -49.8
            ],
            [
              68.5,
              -48.5
            ]
          ]
        ],
        [
          [
            [
              158.7,
              -54.4
            ],
            [
              159,
              -54.4
            ],
            [
              159,
              -54.8
            ],
            [
              158.7,
              -54.8
            ],
            [
              158.7,
              -54.4
            ]
          ]
        ]
      ]
    },
    "centroid": {
      "lng": 51.893,
      "lat": -64.617
    },
    "media": {
      "photoUrl": "https://upload.wikimedia.org/wikipedia/commons/a/aa/Diomedea_exulans_-_SE_Tasmania.jpg",
      "photoThumbUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/aa/Diomedea_exulans_-_SE_Tasmania.jpg/960px-Diomedea_exulans_-_SE_Tasmania.jpg",
      "photoCredit": "Wikimedia Commons",
      "photoLicense": "Open license via Wikimedia Commons"
    },
    "storyTitle": "A Circle Around the Westerlies"
  },
  {
    "id": "blue-footed-booby",
    "commonName": "Blue-footed Booby",
    "binomial": "Sula nebouxii",
    "taxon": "Birds",
    "realm": "Oceanic",
    "difficulty": 4,
    "microEndemic": false,
    "fieldHook": "Blue feet, plunge dive",
    "whyHere": "Blue-footed boobies nest on arid eastern Pacific islands and plunge-dive in nearby upwelling seas.",
    "fieldNote": {
      "binomial": "Sula nebouxii",
      "realm": "Oceanic",
      "habitat": "Arid island coasts and nearby productive ocean",
      "elevation": "Sea-level colonies",
      "evolutionaryStory": "A sulid whose blue feet are a courtship signal; Galápagos birds are the best-known population.",
      "body": "Colonies span the Gulf of California, the Pacific coast of Mexico and Peru, and the Galápagos. Courtship dances show off the blue feet."
    },
    "biomeCue": "Eastern Pacific island colonies",
    "conservation": "Least Concern",
    "range": {
      "type": "MultiPolygon",
      "coordinates": [
        [
          [
            [
              -114,
              30
            ],
            [
              -109,
              28
            ],
            [
              -106,
              23
            ],
            [
              -105,
              20
            ],
            [
              -110,
              22
            ],
            [
              -114,
              28
            ],
            [
              -114,
              30
            ]
          ]
        ],
        [
          [
            [
              -91.8,
              0.8
            ],
            [
              -89.2,
              0.8
            ],
            [
              -89.2,
              -1.5
            ],
            [
              -91.8,
              -1.5
            ],
            [
              -91.8,
              0.8
            ]
          ]
        ],
        [
          [
            [
              -81.3,
              -3.5
            ],
            [
              -80,
              -3.5
            ],
            [
              -81,
              -6.5
            ],
            [
              -81.5,
              -5
            ],
            [
              -81.3,
              -3.5
            ]
          ]
        ]
      ]
    },
    "centroid": {
      "lng": -95.253,
      "lat": 9.485
    },
    "media": {
      "photoUrl": "https://upload.wikimedia.org/wikipedia/commons/3/3b/Blue-footed-booby.jpg",
      "photoThumbUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3b/Blue-footed-booby.jpg/960px-Blue-footed-booby.jpg",
      "photoCredit": "Wikimedia Commons",
      "photoLicense": "Open license via Wikimedia Commons"
    },
    "storyTitle": "Blue Feet on Black Lava"
  },
  {
    "id": "snow-leopard",
    "commonName": "Snow Leopard",
    "binomial": "Panthera uncia",
    "taxon": "Mammals",
    "realm": "Palearctic",
    "difficulty": 3,
    "microEndemic": false,
    "fieldHook": "High ridges, thin air",
    "whyHere": "Snow leopards hunt ibex and blue sheep on cold Central Asian ranges above the treeline.",
    "fieldNote": {
      "binomial": "Panthera uncia",
      "realm": "Palearctic",
      "habitat": "Alpine and subalpine rock, meadow, and ravine",
      "elevation": "Mostly 3,000–5,500 m",
      "evolutionaryStory": "A high-mountain cat with enlarged nasal cavities, huge paws, and a tail used as a wrap against cold.",
      "body": "The snow leopard's range stitches the Himalaya, Karakoram, Pamir, Tian Shan, and Altai. Prey follow the same cold, broken country."
    },
    "biomeCue": "Alpine Central Asian mountains",
    "conservation": "Vulnerable",
    "range": {
      "type": "Polygon",
      "coordinates": [
        [
          [
            70,
            40
          ],
          [
            75,
            42
          ],
          [
            80,
            45
          ],
          [
            88,
            48
          ],
          [
            96,
            46
          ],
          [
            102,
            42
          ],
          [
            98,
            32
          ],
          [
            90,
            28
          ],
          [
            80,
            30
          ],
          [
            74,
            34
          ],
          [
            70,
            36
          ],
          [
            70,
            40
          ]
        ]
      ]
    },
    "centroid": {
      "lng": 82.634,
      "lat": 39.119
    },
    "media": {
      "photoUrl": "https://upload.wikimedia.org/wikipedia/commons/a/a5/Irbis4.JPG",
      "photoThumbUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a5/Irbis4.JPG/960px-Irbis4.JPG",
      "photoCredit": "Wikimedia Commons",
      "photoLicense": "Open license via Wikimedia Commons"
    },
    "storyTitle": "Ghost of the High Ridges"
  },
  {
    "id": "giant-panda",
    "commonName": "Giant Panda",
    "binomial": "Ailuropoda melanoleuca",
    "taxon": "Mammals",
    "realm": "Palearctic",
    "difficulty": 2,
    "microEndemic": true,
    "fieldHook": "Bamboo forest, quiet chew",
    "whyHere": "Giant pandas persist in cool montane bamboo forests of central China.",
    "fieldNote": {
      "binomial": "Ailuropoda melanoleuca",
      "realm": "Palearctic",
      "habitat": "Temperate broadleaf and conifer forest with dense bamboo understory",
      "elevation": "About 1,200–3,400 m",
      "evolutionaryStory": "A bear that specialized on bamboo, with a false thumb for gripping stems.",
      "body": "Pandas now occupy fragmented reserves in Sichuan, Shaanxi, and Gansu. Bamboo die-offs and isolation remain the core risks."
    },
    "biomeCue": "Central Chinese montane bamboo forest",
    "conservation": "Vulnerable",
    "range": {
      "type": "Polygon",
      "coordinates": [
        [
          [
            102.5,
            34.5
          ],
          [
            105,
            34.2
          ],
          [
            107.5,
            33.5
          ],
          [
            108.2,
            32.2
          ],
          [
            107,
            30.5
          ],
          [
            104.5,
            29.5
          ],
          [
            102.8,
            30.2
          ],
          [
            102.2,
            32.5
          ],
          [
            102.5,
            34.5
          ]
        ]
      ]
    },
    "centroid": {
      "lng": 104.697,
      "lat": 32.42
    },
    "media": {
      "photoUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0f/Grosser_Panda.JPG/3840px-Grosser_Panda.JPG",
      "photoThumbUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0f/Grosser_Panda.JPG/960px-Grosser_Panda.JPG",
      "photoCredit": "Wikimedia Commons",
      "photoLicense": "Open license via Wikimedia Commons"
    },
    "storyTitle": "A Bear Made of Bamboo"
  },
  {
    "id": "polar-bear",
    "commonName": "Polar Bear",
    "binomial": "Ursus maritimus",
    "taxon": "Mammals",
    "realm": "Palearctic",
    "difficulty": 1,
    "microEndemic": false,
    "fieldHook": "Sea ice, seal breath",
    "whyHere": "Polar bears hunt seals from Arctic sea ice across the polar basin.",
    "fieldNote": {
      "binomial": "Ursus maritimus",
      "realm": "Palearctic",
      "habitat": "Sea ice, Arctic coasts, and polynyas",
      "elevation": "Sea level",
      "evolutionaryStory": "A marine bear that split from brown bears and specialized on ice-dependent seal hunting.",
      "body": "The species is circumpolar. This catalog places the core High Arctic range in the Palearctic with Nearctic coasts included in the polygon."
    },
    "biomeCue": "Circumpolar Arctic sea ice",
    "conservation": "Vulnerable",
    "range": {
      "type": "Polygon",
      "coordinates": [
        [
          [
            -180,
            66
          ],
          [
            -170,
            66
          ],
          [
            -160,
            66
          ],
          [
            -150,
            66
          ],
          [
            -140,
            66
          ],
          [
            -130,
            66
          ],
          [
            -120,
            66
          ],
          [
            -110,
            66
          ],
          [
            -100,
            66
          ],
          [
            -90,
            66
          ],
          [
            -80,
            66
          ],
          [
            -70,
            66
          ],
          [
            -60,
            66
          ],
          [
            -50,
            66
          ],
          [
            -40,
            66
          ],
          [
            -30,
            66
          ],
          [
            -20,
            66
          ],
          [
            -10,
            66
          ],
          [
            0,
            66
          ],
          [
            10,
            66
          ],
          [
            20,
            66
          ],
          [
            30,
            66
          ],
          [
            40,
            66
          ],
          [
            50,
            66
          ],
          [
            60,
            66
          ],
          [
            70,
            66
          ],
          [
            80,
            66
          ],
          [
            90,
            66
          ],
          [
            100,
            66
          ],
          [
            110,
            66
          ],
          [
            120,
            66
          ],
          [
            130,
            66
          ],
          [
            140,
            66
          ],
          [
            150,
            66
          ],
          [
            160,
            66
          ],
          [
            170,
            66
          ],
          [
            180,
            66
          ],
          [
            180,
            90
          ],
          [
            -180,
            90
          ],
          [
            -180,
            66
          ]
        ]
      ]
    },
    "centroid": {
      "lng": -40,
      "lat": 78
    },
    "media": {
      "photoUrl": "https://upload.wikimedia.org/wikipedia/commons/6/66/Polar_Bear_-_Alaska_%28cropped%29.jpg",
      "photoThumbUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/66/Polar_Bear_-_Alaska_%28cropped%29.jpg/960px-Polar_Bear_-_Alaska_%28cropped%29.jpg",
      "photoCredit": "Wikimedia Commons",
      "photoLicense": "Open license via Wikimedia Commons"
    },
    "storyTitle": "Hunting the Breathing Hole"
  },
  {
    "id": "arctic-fox",
    "commonName": "Arctic Fox",
    "binomial": "Vulpes lagopus",
    "taxon": "Mammals",
    "realm": "Palearctic",
    "difficulty": 4,
    "microEndemic": false,
    "fieldHook": "White coat, tundra dens",
    "whyHere": "Arctic foxes den in tundra soils and follow lemmings and coastal carrion around the pole.",
    "fieldNote": {
      "binomial": "Vulpes lagopus",
      "realm": "Palearctic",
      "habitat": "Arctic tundra, coastal cliffs, and sea ice edges",
      "elevation": "Sea level to low Arctic uplands",
      "evolutionaryStory": "A small canid with compact ears and a winter coat that tracks snow cover.",
      "body": "Arctic foxes live across Eurasian and North American tundra, Iceland, and Greenland. Inland populations track lemming cycles."
    },
    "biomeCue": "Circumpolar tundra",
    "conservation": "Least Concern",
    "range": {
      "type": "Polygon",
      "coordinates": [
        [
          [
            -180,
            64
          ],
          [
            -170,
            64
          ],
          [
            -160,
            64
          ],
          [
            -150,
            64
          ],
          [
            -140,
            64
          ],
          [
            -130,
            64
          ],
          [
            -120,
            64
          ],
          [
            -110,
            64
          ],
          [
            -100,
            64
          ],
          [
            -90,
            64
          ],
          [
            -80,
            64
          ],
          [
            -70,
            64
          ],
          [
            -60,
            64
          ],
          [
            -50,
            64
          ],
          [
            -40,
            64
          ],
          [
            -30,
            64
          ],
          [
            -20,
            64
          ],
          [
            -10,
            64
          ],
          [
            0,
            64
          ],
          [
            10,
            64
          ],
          [
            20,
            64
          ],
          [
            30,
            64
          ],
          [
            40,
            64
          ],
          [
            50,
            64
          ],
          [
            60,
            64
          ],
          [
            70,
            64
          ],
          [
            80,
            64
          ],
          [
            90,
            64
          ],
          [
            100,
            64
          ],
          [
            110,
            64
          ],
          [
            120,
            64
          ],
          [
            130,
            64
          ],
          [
            140,
            64
          ],
          [
            150,
            64
          ],
          [
            160,
            64
          ],
          [
            170,
            64
          ],
          [
            180,
            64
          ],
          [
            180,
            90
          ],
          [
            -180,
            90
          ],
          [
            -180,
            64
          ]
        ]
      ]
    },
    "centroid": {
      "lng": -50,
      "lat": 72
    },
    "media": {
      "photoUrl": "https://upload.wikimedia.org/wikipedia/commons/d/dc/Vulpes_lagopus_in_Iceland_%28cropped_3%29.jpg",
      "photoThumbUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/dc/Vulpes_lagopus_in_Iceland_%28cropped_3%29.jpg/960px-Vulpes_lagopus_in_Iceland_%28cropped_3%29.jpg",
      "photoCredit": "Wikimedia Commons",
      "photoLicense": "Open license via Wikimedia Commons"
    },
    "storyTitle": "Dens Beneath the Snow"
  },
  {
    "id": "grizzly-bear",
    "commonName": "Grizzly Bear",
    "binomial": "Ursus arctos horribilis",
    "taxon": "Mammals",
    "realm": "Nearctic",
    "difficulty": 3,
    "microEndemic": false,
    "fieldHook": "Salmon runs, berry slopes",
    "whyHere": "Grizzlies need large wild landscapes in western North America, from salmon rivers to alpine meadows.",
    "fieldNote": {
      "binomial": "Ursus arctos horribilis",
      "realm": "Nearctic",
      "habitat": "Montane forest, tundra, alpine meadow, and salmon streams",
      "elevation": "Valley bottoms to alpine ridges",
      "evolutionaryStory": "A North American brown bear shaped by seasonal foods: roots, berries, moths, and salmon.",
      "body": "Remaining strongholds are Alaska, western Canada, and a few recovered pockets in the northern Rockies."
    },
    "biomeCue": "Western Nearctic mountains and salmon rivers",
    "conservation": "Least Concern",
    "range": {
      "type": "Polygon",
      "coordinates": [
        [
          [
            -168,
            68
          ],
          [
            -140,
            60
          ],
          [
            -130,
            55
          ],
          [
            -125,
            50
          ],
          [
            -120,
            49
          ],
          [
            -114,
            49
          ],
          [
            -110,
            45
          ],
          [
            -113,
            42
          ],
          [
            -116,
            45
          ],
          [
            -122,
            48
          ],
          [
            -130,
            54
          ],
          [
            -150,
            59
          ],
          [
            -165,
            64
          ],
          [
            -168,
            68
          ]
        ]
      ]
    },
    "centroid": {
      "lng": -129.27,
      "lat": 55.407
    },
    "media": {
      "photoUrl": "https://upload.wikimedia.org/wikipedia/commons/a/a9/GrizzlyBearJeanBeaufort.jpg",
      "photoThumbUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a9/GrizzlyBearJeanBeaufort.jpg/960px-GrizzlyBearJeanBeaufort.jpg",
      "photoCredit": "Wikimedia Commons",
      "photoLicense": "Open license via Wikimedia Commons"
    },
    "storyTitle": "Following the Salmon"
  },
  {
    "id": "american-bison",
    "commonName": "American Bison",
    "binomial": "Bison bison",
    "taxon": "Mammals",
    "realm": "Nearctic",
    "difficulty": 1,
    "microEndemic": false,
    "fieldHook": "Prairie grass, thunder herds",
    "whyHere": "Bison are grazers of the North American Great Plains and parklands.",
    "fieldNote": {
      "binomial": "Bison bison",
      "realm": "Nearctic",
      "habitat": "Prairie, parkland, and managed grassland reserves",
      "elevation": "Mostly plains below 2,000 m",
      "evolutionaryStory": "A keystone grazer whose herds once structured prairie fire, nutrients, and plant diversity.",
      "body": "Wild plains bison survive in a handful of large herds after near-extinction in the nineteenth century. The ecological range remains the interior grassland."
    },
    "biomeCue": "Great Plains grassland",
    "conservation": "Near Threatened",
    "range": {
      "type": "Polygon",
      "coordinates": [
        [
          [
            -114,
            50
          ],
          [
            -104,
            52
          ],
          [
            -96,
            49
          ],
          [
            -96,
            40
          ],
          [
            -100,
            33
          ],
          [
            -104,
            32
          ],
          [
            -110,
            36
          ],
          [
            -114,
            42
          ],
          [
            -114,
            50
          ]
        ]
      ]
    },
    "centroid": {
      "lng": -105.587,
      "lat": 42.882
    },
    "media": {
      "photoUrl": "https://upload.wikimedia.org/wikipedia/commons/8/8d/American_bison_k5680-1.jpg",
      "photoThumbUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8d/American_bison_k5680-1.jpg/960px-American_bison_k5680-1.jpg",
      "photoCredit": "Wikimedia Commons",
      "photoLicense": "Open license via Wikimedia Commons"
    },
    "storyTitle": "Thunder on the Shortgrass"
  },
  {
    "id": "jaguar",
    "commonName": "Jaguar",
    "binomial": "Panthera onca",
    "taxon": "Mammals",
    "realm": "Neotropical",
    "difficulty": 2,
    "microEndemic": false,
    "fieldHook": "River forest, crushing bite",
    "whyHere": "Jaguars keep to wet forest, wetlands, and river corridors from Mexico to northern Argentina.",
    "fieldNote": {
      "binomial": "Panthera onca",
      "realm": "Neotropical",
      "habitat": "Rainforest, swamp, dry forest, and riparian corridors",
      "elevation": "Mostly lowlands to about 2,000 m",
      "evolutionaryStory": "The Americas' largest cat, with a bite powerful enough to pierce turtle shells and caiman skulls.",
      "body": "Jaguars need cover and prey. The Amazon and Pantanal remain cores; northern populations are fragmented."
    },
    "biomeCue": "Neotropical forest and wetland",
    "conservation": "Near Threatened",
    "range": {
      "type": "Polygon",
      "coordinates": [
        [
          [
            -106,
            30
          ],
          [
            -98,
            22
          ],
          [
            -90,
            18
          ],
          [
            -84,
            12
          ],
          [
            -77,
            8
          ],
          [
            -70,
            8
          ],
          [
            -60,
            5
          ],
          [
            -50,
            0
          ],
          [
            -48,
            -10
          ],
          [
            -52,
            -20
          ],
          [
            -58,
            -28
          ],
          [
            -64,
            -24
          ],
          [
            -70,
            -15
          ],
          [
            -76,
            -5
          ],
          [
            -78,
            2
          ],
          [
            -85,
            8
          ],
          [
            -92,
            14
          ],
          [
            -100,
            20
          ],
          [
            -106,
            26
          ],
          [
            -106,
            30
          ]
        ]
      ]
    },
    "centroid": {
      "lng": -78.097,
      "lat": 5.427
    },
    "media": {
      "photoUrl": "https://upload.wikimedia.org/wikipedia/commons/0/0a/Standing_jaguar.jpg",
      "photoThumbUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0a/Standing_jaguar.jpg/960px-Standing_jaguar.jpg",
      "photoCredit": "Wikimedia Commons",
      "photoLicense": "Open license via Wikimedia Commons"
    },
    "storyTitle": "The Bite That Cracks Shell"
  },
  {
    "id": "capybara",
    "commonName": "Capybara",
    "binomial": "Hydrochoerus hydrochaeris",
    "taxon": "Mammals",
    "realm": "Neotropical",
    "difficulty": 2,
    "microEndemic": false,
    "fieldHook": "River grass, social herds",
    "whyHere": "Capybaras live beside South American rivers, marshes, and seasonally flooded savanna.",
    "fieldNote": {
      "binomial": "Hydrochoerus hydrochaeris",
      "realm": "Neotropical",
      "habitat": "Marshes, riverbanks, flooded savanna, and ponds",
      "elevation": "Mostly lowlands",
      "evolutionaryStory": "The world's largest rodent, semi-aquatic, with eyes and nostrils set high for life in water.",
      "body": "Capybaras graze near water and dive to escape. Their range covers most of tropical and subtropical South America east of the Andes."
    },
    "biomeCue": "Neotropical wetlands and river grass",
    "conservation": "Least Concern",
    "range": {
      "type": "Polygon",
      "coordinates": [
        [
          [
            -78,
            8
          ],
          [
            -70,
            8
          ],
          [
            -60,
            6
          ],
          [
            -50,
            2
          ],
          [
            -40,
            -5
          ],
          [
            -38,
            -12
          ],
          [
            -42,
            -22
          ],
          [
            -52,
            -30
          ],
          [
            -58,
            -34
          ],
          [
            -62,
            -28
          ],
          [
            -64,
            -18
          ],
          [
            -70,
            -10
          ],
          [
            -75,
            -2
          ],
          [
            -78,
            4
          ],
          [
            -78,
            8
          ]
        ]
      ]
    },
    "centroid": {
      "lng": -61.241,
      "lat": -8.507
    },
    "media": {
      "photoUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/71/Capybaracropped.jpg/3840px-Capybaracropped.jpg",
      "photoThumbUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/71/Capybaracropped.jpg/960px-Capybaracropped.jpg",
      "photoCredit": "Wikimedia Commons",
      "photoLicense": "Open license via Wikimedia Commons"
    },
    "storyTitle": "The Herd at the Water's Edge"
  },
  {
    "id": "giant-anteater",
    "commonName": "Giant Anteater",
    "binomial": "Myrmecophaga tridactyla",
    "taxon": "Mammals",
    "realm": "Neotropical",
    "difficulty": 3,
    "microEndemic": false,
    "fieldHook": "Savanna ants, long snout",
    "whyHere": "Giant anteaters forage across Neotropical savanna and forest edge for ants and termites.",
    "fieldNote": {
      "binomial": "Myrmecophaga tridactyla",
      "realm": "Neotropical",
      "habitat": "Savanna, grassland, swamp edge, and open forest",
      "elevation": "Mostly below 1,500 m",
      "evolutionaryStory": "A toothless xenarthran with huge claws and a sticky tongue specialized for social insects.",
      "body": "Anteaters roam widely and rest in dense cover. Fire, roads, and dogs are major modern threats."
    },
    "biomeCue": "Cerrado, llanos, and forest edge",
    "conservation": "Vulnerable",
    "range": {
      "type": "Polygon",
      "coordinates": [
        [
          [
            -78,
            10
          ],
          [
            -70,
            8
          ],
          [
            -62,
            8
          ],
          [
            -52,
            4
          ],
          [
            -46,
            -2
          ],
          [
            -42,
            -8
          ],
          [
            -45,
            -18
          ],
          [
            -52,
            -24
          ],
          [
            -58,
            -22
          ],
          [
            -62,
            -14
          ],
          [
            -68,
            -8
          ],
          [
            -74,
            0
          ],
          [
            -78,
            6
          ],
          [
            -78,
            10
          ]
        ]
      ]
    },
    "centroid": {
      "lng": -61.904,
      "lat": -3.621
    },
    "media": {
      "photoUrl": "https://upload.wikimedia.org/wikipedia/commons/3/3b/Myresluger2.jpg",
      "photoThumbUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3b/Myresluger2.jpg/960px-Myresluger2.jpg",
      "photoCredit": "Wikimedia Commons",
      "photoLicense": "Open license via Wikimedia Commons"
    },
    "storyTitle": "A Tongue for the Termite Mound"
  },
  {
    "id": "african-bush-elephant",
    "commonName": "African Bush Elephant",
    "binomial": "Loxodonta africana",
    "taxon": "Mammals",
    "realm": "Afrotropical",
    "difficulty": 1,
    "microEndemic": false,
    "fieldHook": "Savanna water, memory trails",
    "whyHere": "Bush elephants follow water, browse, and seasonal grass across African savannas.",
    "fieldNote": {
      "binomial": "Loxodonta africana",
      "realm": "Afrotropical",
      "habitat": "Savanna, woodland, floodplain, and semi-arid scrub",
      "elevation": "Lowlands to montane foothills",
      "evolutionaryStory": "The largest land animal, a megaherbivore that opens woodland and disperses seeds.",
      "body": "Family groups travel between water and forage. Remaining populations concentrate in southern and eastern Africa."
    },
    "biomeCue": "African savanna and woodland",
    "conservation": "Endangered",
    "range": {
      "type": "Polygon",
      "coordinates": [
        [
          [
            12,
            -8
          ],
          [
            20,
            -10
          ],
          [
            28,
            -12
          ],
          [
            35,
            -5
          ],
          [
            40,
            -2
          ],
          [
            40,
            -12
          ],
          [
            36,
            -20
          ],
          [
            32,
            -26
          ],
          [
            26,
            -33
          ],
          [
            20,
            -34
          ],
          [
            16,
            -28
          ],
          [
            14,
            -18
          ],
          [
            12,
            -8
          ]
        ]
      ]
    },
    "centroid": {
      "lng": 25.552,
      "lat": -16.845
    },
    "media": {
      "photoUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/94/178_Male_African_bush_elephant_in_Etosha_National_Park_Photo_by_Giles_Laurent.jpg/3840px-178_Male_African_bush_elephant_in_Etosha_National_Park_Photo_by_Giles_Laurent.jpg",
      "photoThumbUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/94/178_Male_African_bush_elephant_in_Etosha_National_Park_Photo_by_Giles_Laurent.jpg/960px-178_Male_African_bush_elephant_in_Etosha_National_Park_Photo_by_Giles_Laurent.jpg",
      "photoCredit": "Wikimedia Commons",
      "photoLicense": "Open license via Wikimedia Commons"
    },
    "storyTitle": "Paths Remembered in Drought"
  },
  {
    "id": "mountain-gorilla",
    "commonName": "Mountain Gorilla",
    "binomial": "Gorilla beringei beringei",
    "taxon": "Mammals",
    "realm": "Afrotropical",
    "difficulty": 5,
    "microEndemic": true,
    "fieldHook": "Mist forest, gentle giants",
    "whyHere": "Mountain gorillas survive only in two highland forest blocks of the Albertine Rift.",
    "fieldNote": {
      "binomial": "Gorilla beringei beringei",
      "realm": "Afrotropical",
      "habitat": "Montane and bamboo forest",
      "elevation": "About 2,200–4,300 m",
      "evolutionaryStory": "A highland gorilla subspecies isolated by rift topography and cooler, herb-rich forest.",
      "body": "One population lives in the Virunga volcanoes; the other in Bwindi Impenetrable Forest. Both are tiny and closely guarded."
    },
    "biomeCue": "Virunga and Bwindi montane forest",
    "conservation": "Endangered",
    "range": {
      "type": "MultiPolygon",
      "coordinates": [
        [
          [
            [
              29.3,
              -1.2
            ],
            [
              29.8,
              -1.2
            ],
            [
              29.8,
              -1.6
            ],
            [
              29.3,
              -1.6
            ],
            [
              29.3,
              -1.2
            ]
          ]
        ],
        [
          [
            [
              29.55,
              -0.9
            ],
            [
              29.85,
              -0.9
            ],
            [
              29.85,
              -1.15
            ],
            [
              29.55,
              -1.15
            ],
            [
              29.55,
              -0.9
            ]
          ]
        ]
      ]
    },
    "centroid": {
      "lng": 29.585,
      "lat": -1.18
    },
    "media": {
      "photoUrl": "https://upload.wikimedia.org/wikipedia/commons/a/a0/Susa_group%2C_mountain_gorilla.jpg",
      "photoThumbUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a0/Susa_group%2C_mountain_gorilla.jpg/960px-Susa_group%2C_mountain_gorilla.jpg",
      "photoCredit": "Wikimedia Commons",
      "photoLicense": "Open license via Wikimedia Commons"
    },
    "storyTitle": "Two Forests in the Mist"
  },
  {
    "id": "okapi",
    "commonName": "Okapi",
    "binomial": "Okapia johnstoni",
    "taxon": "Mammals",
    "realm": "Afrotropical",
    "difficulty": 5,
    "microEndemic": true,
    "fieldHook": "Ituri shade, striped legs",
    "whyHere": "Okapi are secretive browsers of the Ituri rainforest in the northeast Congo basin.",
    "fieldNote": {
      "binomial": "Okapia johnstoni",
      "realm": "Afrotropical",
      "habitat": "Closed-canopy tropical rainforest",
      "elevation": "About 500–1,500 m",
      "evolutionaryStory": "The giraffe's only living relative, adapted to dark forest rather than open savanna.",
      "body": "Okapi browse leaves along forest trails and rarely leave cover. Their entire wild range sits inside the Democratic Republic of the Congo."
    },
    "biomeCue": "Ituri closed-canopy rainforest",
    "conservation": "Endangered",
    "range": {
      "type": "Polygon",
      "coordinates": [
        [
          [
            27.2,
            2.8
          ],
          [
            29.8,
            2.6
          ],
          [
            30.2,
            1.2
          ],
          [
            29.4,
            0.2
          ],
          [
            27.6,
            0.4
          ],
          [
            26.8,
            1.6
          ],
          [
            27.2,
            2.8
          ]
        ]
      ]
    },
    "centroid": {
      "lng": 28.314,
      "lat": 1.658
    },
    "media": {
      "photoUrl": "https://upload.wikimedia.org/wikipedia/commons/3/3a/Saint-Aignan_%28Loir-et-Cher%29._Okapi.jpg",
      "photoThumbUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3a/Saint-Aignan_%28Loir-et-Cher%29._Okapi.jpg/960px-Saint-Aignan_%28Loir-et-Cher%29._Okapi.jpg",
      "photoCredit": "Wikimedia Commons",
      "photoLicense": "Open license via Wikimedia Commons"
    },
    "storyTitle": "Stripes in the Ituri Shade"
  },
  {
    "id": "ring-tailed-lemur",
    "commonName": "Ring-tailed Lemur",
    "binomial": "Lemur catta",
    "taxon": "Mammals",
    "realm": "Afrotropical",
    "difficulty": 3,
    "microEndemic": true,
    "fieldHook": "Spiny forest, sunlit troops",
    "whyHere": "Ring-tailed lemurs live only in southern and southwestern Madagascar.",
    "fieldNote": {
      "binomial": "Lemur catta",
      "realm": "Afrotropical",
      "habitat": "Gallery forest, spiny thicket, and rocky scrub",
      "elevation": "Mostly below 1,200 m",
      "evolutionaryStory": "A diurnal lemur that spends more time on the ground than most of its forest-dwelling relatives.",
      "body": "Troops scent-mark and sunbathe in the dry south. Forest loss and hunting have made this famous lemur endangered."
    },
    "biomeCue": "Madagascar spiny forest and gallery woods",
    "conservation": "Endangered",
    "range": {
      "type": "Polygon",
      "coordinates": [
        [
          [
            43.2,
            -22.5
          ],
          [
            45.5,
            -22.8
          ],
          [
            47.2,
            -24.5
          ],
          [
            46.8,
            -25.6
          ],
          [
            44.5,
            -25.5
          ],
          [
            43.4,
            -24.2
          ],
          [
            43.2,
            -22.5
          ]
        ]
      ]
    },
    "centroid": {
      "lng": 44.82,
      "lat": -23.951
    },
    "media": {
      "photoUrl": "https://upload.wikimedia.org/wikipedia/commons/0/0b/Ring-tailed_lemur_%28Lemur_catta%29.jpg",
      "photoThumbUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0b/Ring-tailed_lemur_%28Lemur_catta%29.jpg/960px-Ring-tailed_lemur_%28Lemur_catta%29.jpg",
      "photoCredit": "Wikimedia Commons",
      "photoLicense": "Open license via Wikimedia Commons"
    },
    "storyTitle": "Tails Raised in the Spiny South"
  },
  {
    "id": "bengal-tiger",
    "commonName": "Bengal Tiger",
    "binomial": "Panthera tigris tigris",
    "taxon": "Mammals",
    "realm": "Indomalayan",
    "difficulty": 3,
    "microEndemic": false,
    "fieldHook": "Tall grass, striped ambush",
    "whyHere": "Bengal tigers need prey-rich forest and grassland across the Indian subcontinent.",
    "fieldNote": {
      "binomial": "Panthera tigris tigris",
      "realm": "Indomalayan",
      "habitat": "Tropical forest, grassland, mangrove, and dry woodland",
      "elevation": "Lowlands to Himalayan foothills",
      "evolutionaryStory": "The most numerous tiger subspecies, still dependent on connected prey landscapes.",
      "body": "India holds most remaining Bengal tigers, with smaller populations in Nepal, Bhutan, and Bangladesh's Sundarbans."
    },
    "biomeCue": "Indian forest, terai grassland, and mangroves",
    "conservation": "Endangered",
    "range": {
      "type": "Polygon",
      "coordinates": [
        [
          [
            73,
            28
          ],
          [
            78,
            30
          ],
          [
            84,
            28
          ],
          [
            89,
            27
          ],
          [
            92,
            24
          ],
          [
            90,
            22
          ],
          [
            88,
            21
          ],
          [
            80,
            16
          ],
          [
            76,
            12
          ],
          [
            74,
            15
          ],
          [
            72,
            22
          ],
          [
            73,
            28
          ]
        ]
      ]
    },
    "centroid": {
      "lng": 80.725,
      "lat": 22.915
    },
    "media": {
      "photoUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/84/Bengal_tiger_in_Sanjay_Dubri_Tiger_Reserve_December_2024_by_Tisha_Mukherjee_11.jpg/3840px-Bengal_tiger_in_Sanjay_Dubri_Tiger_Reserve_December_2024_by_Tisha_Mukherjee_11.jpg",
      "photoThumbUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/84/Bengal_tiger_in_Sanjay_Dubri_Tiger_Reserve_December_2024_by_Tisha_Mukherjee_11.jpg/960px-Bengal_tiger_in_Sanjay_Dubri_Tiger_Reserve_December_2024_by_Tisha_Mukherjee_11.jpg",
      "photoCredit": "Wikimedia Commons",
      "photoLicense": "Open license via Wikimedia Commons"
    },
    "storyTitle": "Stripes in the Tall Grass"
  },
  {
    "id": "bornean-orangutan",
    "commonName": "Bornean Orangutan",
    "binomial": "Pongo pygmaeus",
    "taxon": "Mammals",
    "realm": "Indomalayan",
    "difficulty": 4,
    "microEndemic": true,
    "fieldHook": "Peat forest, long arms",
    "whyHere": "Bornean orangutans live only on Borneo, especially in lowland and peat-swamp forest.",
    "fieldNote": {
      "binomial": "Pongo pygmaeus",
      "realm": "Indomalayan",
      "habitat": "Lowland dipterocarp, peat swamp, and hill forest",
      "elevation": "Mostly below 1,000 m",
      "evolutionaryStory": "A great ape that builds a new nest most nights and depends on fruit pulses in tall forest.",
      "body": "Fire, plantations, and hunting have fragmented the population. Remaining strongholds include Sabah, Sarawak, and Kalimantan peat forests."
    },
    "biomeCue": "Borneo lowland and peat forest",
    "conservation": "Critically Endangered",
    "range": {
      "type": "Polygon",
      "coordinates": [
        [
          [
            109.5,
            2.5
          ],
          [
            112,
            4.2
          ],
          [
            116,
            6.8
          ],
          [
            118.8,
            5.5
          ],
          [
            119.2,
            1.5
          ],
          [
            117.5,
            -3.2
          ],
          [
            114.5,
            -3.8
          ],
          [
            110.5,
            -2.5
          ],
          [
            109.2,
            0.5
          ],
          [
            109.5,
            2.5
          ]
        ]
      ]
    },
    "centroid": {
      "lng": 113.666,
      "lat": 1.403
    },
    "media": {
      "photoUrl": "https://upload.wikimedia.org/wikipedia/commons/d/d6/Tanjung_Puting30477.jpg",
      "photoThumbUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d6/Tanjung_Puting30477.jpg/960px-Tanjung_Puting30477.jpg",
      "photoCredit": "Wikimedia Commons",
      "photoLicense": "Open license via Wikimedia Commons"
    },
    "storyTitle": "Nests Above the Peat"
  },
  {
    "id": "red-panda",
    "commonName": "Red Panda",
    "binomial": "Ailurus fulgens",
    "taxon": "Mammals",
    "realm": "Indomalayan",
    "difficulty": 4,
    "microEndemic": false,
    "fieldHook": "Temperate bamboo, ringed tail",
    "whyHere": "Red pandas occupy cool eastern Himalayan forest with bamboo understory.",
    "fieldNote": {
      "binomial": "Ailurus fulgens",
      "realm": "Indomalayan",
      "habitat": "Temperate broadleaf and mixed forest with bamboo",
      "elevation": "About 2,200–4,800 m",
      "evolutionaryStory": "A specialist bamboo feeder unrelated to the giant panda, with a bushy tail for balance and warmth.",
      "body": "The range runs from Nepal through Bhutan, northeast India, northern Myanmar, and southwest China."
    },
    "biomeCue": "Eastern Himalayan temperate forest",
    "conservation": "Endangered",
    "range": {
      "type": "Polygon",
      "coordinates": [
        [
          [
            84,
            29
          ],
          [
            88,
            28.5
          ],
          [
            92,
            28
          ],
          [
            96,
            28.5
          ],
          [
            99,
            27.5
          ],
          [
            98,
            25.5
          ],
          [
            94,
            26
          ],
          [
            90,
            27
          ],
          [
            86,
            27.5
          ],
          [
            84,
            28.2
          ],
          [
            84,
            29
          ]
        ]
      ]
    },
    "centroid": {
      "lng": 90.486,
      "lat": 27.807
    },
    "media": {
      "photoUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e6/Red_Panda_%2824986761703%29.jpg/3840px-Red_Panda_%2824986761703%29.jpg",
      "photoThumbUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e6/Red_Panda_%2824986761703%29.jpg/960px-Red_Panda_%2824986761703%29.jpg",
      "photoCredit": "Wikimedia Commons",
      "photoLicense": "Open license via Wikimedia Commons"
    },
    "storyTitle": "Bamboo in the Cloud Belt"
  },
  {
    "id": "red-kangaroo",
    "commonName": "Red Kangaroo",
    "binomial": "Osphranter rufus",
    "taxon": "Mammals",
    "realm": "Australasian",
    "difficulty": 1,
    "microEndemic": false,
    "fieldHook": "Red dust, bounding herds",
    "whyHere": "Red kangaroos thrive in arid and semi-arid inland Australia.",
    "fieldNote": {
      "binomial": "Osphranter rufus",
      "realm": "Australasian",
      "habitat": "Desert grassland, shrubland, and open woodland",
      "elevation": "Mostly interior plains",
      "evolutionaryStory": "The largest living marsupial, with elastic tendons that make long-distance hopping efficient.",
      "body": "Red kangaroos follow rain and green pick across the inland. Females can pause embryo development until conditions improve."
    },
    "biomeCue": "Australian arid interior",
    "conservation": "Least Concern",
    "range": {
      "type": "Polygon",
      "coordinates": [
        [
          [
            116,
            -20
          ],
          [
            124,
            -18
          ],
          [
            134,
            -18
          ],
          [
            142,
            -22
          ],
          [
            145,
            -28
          ],
          [
            142,
            -33
          ],
          [
            132,
            -32
          ],
          [
            122,
            -30
          ],
          [
            116,
            -26
          ],
          [
            116,
            -20
          ]
        ]
      ]
    },
    "centroid": {
      "lng": 128.706,
      "lat": -25.102
    },
    "media": {
      "photoUrl": "https://upload.wikimedia.org/wikipedia/commons/f/fd/Gfp-red-kangaroo-side.jpg",
      "photoThumbUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fd/Gfp-red-kangaroo-side.jpg/960px-Gfp-red-kangaroo-side.jpg",
      "photoCredit": "Wikimedia Commons",
      "photoLicense": "Open license via Wikimedia Commons"
    },
    "storyTitle": "Bounding the Red Interior"
  },
  {
    "id": "platypus",
    "commonName": "Platypus",
    "binomial": "Ornithorhynchus anatinus",
    "taxon": "Mammals",
    "realm": "Australasian",
    "difficulty": 4,
    "microEndemic": false,
    "fieldHook": "Creek banks, electric bill",
    "whyHere": "Platypuses hunt invertebrates in freshwater streams of eastern Australia and Tasmania.",
    "fieldNote": {
      "binomial": "Ornithorhynchus anatinus",
      "realm": "Australasian",
      "habitat": "Streams, rivers, and lakes with earth banks for burrows",
      "elevation": "Lowland creeks to montane streams",
      "evolutionaryStory": "An egg-laying mammal whose bill detects the tiny electric fields of prey.",
      "body": "Platypuses close their eyes underwater and forage along the bottom. Drought, dams, and bank erosion threaten local populations."
    },
    "biomeCue": "Eastern Australian freshwater creeks",
    "conservation": "Near Threatened",
    "range": {
      "type": "Polygon",
      "coordinates": [
        [
          [
            145,
            -16
          ],
          [
            146,
            -20
          ],
          [
            150,
            -24
          ],
          [
            153,
            -28
          ],
          [
            153,
            -38
          ],
          [
            147,
            -39
          ],
          [
            145,
            -37
          ],
          [
            146,
            -32
          ],
          [
            148,
            -28
          ],
          [
            146,
            -22
          ],
          [
            145,
            -16
          ]
        ]
      ]
    },
    "centroid": {
      "lng": 147.566,
      "lat": -27.3
    },
    "media": {
      "photoUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1a/Duck-billed_platypus_%28Ornithorhynchus_anatinus%29_Scottsdale.jpg/3840px-Duck-billed_platypus_%28Ornithorhynchus_anatinus%29_Scottsdale.jpg",
      "photoThumbUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1a/Duck-billed_platypus_%28Ornithorhynchus_anatinus%29_Scottsdale.jpg/960px-Duck-billed_platypus_%28Ornithorhynchus_anatinus%29_Scottsdale.jpg",
      "photoCredit": "Wikimedia Commons",
      "photoLicense": "Open license via Wikimedia Commons"
    },
    "storyTitle": "A Bill That Feels Electricity"
  },
  {
    "id": "tasmanian-devil",
    "commonName": "Tasmanian Devil",
    "binomial": "Sarcophilus harrisii",
    "taxon": "Mammals",
    "realm": "Australasian",
    "difficulty": 5,
    "microEndemic": true,
    "fieldHook": "Island night, bone crack",
    "whyHere": "Wild Tasmanian devils now live only on Tasmania.",
    "fieldNote": {
      "binomial": "Sarcophilus harrisii",
      "realm": "Australasian",
      "habitat": "Forest, woodland, coastal scrub, and farmland edge",
      "elevation": "Sea level to highland plateaus",
      "evolutionaryStory": "A marsupial carnivore that became Tasmania's top native predator after mainland extinction.",
      "body": "Devils scavenge and hunt at night. A contagious facial tumor disease caused a severe decline; insurance populations now live on the mainland and islands."
    },
    "biomeCue": "Tasmanian forest, scrub, and coast",
    "conservation": "Endangered",
    "range": {
      "type": "Polygon",
      "coordinates": [
        [
          [
            144.5,
            -40.5
          ],
          [
            148.5,
            -40.5
          ],
          [
            148.4,
            -43.7
          ],
          [
            146,
            -43.7
          ],
          [
            144.6,
            -42.2
          ],
          [
            144.5,
            -40.5
          ]
        ]
      ]
    },
    "centroid": {
      "lng": 146.071,
      "lat": -41.863
    },
    "media": {
      "photoUrl": "https://upload.wikimedia.org/wikipedia/commons/4/43/Sarcophilus_harrisii_taranna.jpg",
      "photoThumbUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/43/Sarcophilus_harrisii_taranna.jpg/960px-Sarcophilus_harrisii_taranna.jpg",
      "photoCredit": "Wikimedia Commons",
      "photoLicense": "Open license via Wikimedia Commons"
    },
    "storyTitle": "The Island's Night Scavenger"
  },
  {
    "id": "koala",
    "commonName": "Koala",
    "binomial": "Phascolarctos cinereus",
    "taxon": "Mammals",
    "realm": "Australasian",
    "difficulty": 2,
    "microEndemic": false,
    "fieldHook": "Eucalypt leaves, long sleep",
    "whyHere": "Koalas live in eucalypt forest and woodland of eastern and southeastern Australia.",
    "fieldNote": {
      "binomial": "Phascolarctos cinereus",
      "realm": "Australasian",
      "habitat": "Eucalypt forest, woodland, and riparian corridors",
      "elevation": "Coastal lowlands to inland slopes",
      "evolutionaryStory": "A marsupial folivore with a specialized gut for toxic, low-nutrient eucalypt leaves.",
      "body": "Koalas sleep most of the day and feed at night. Heatwaves, fire, and habitat clearing have driven steep declines."
    },
    "biomeCue": "Eastern Australian eucalypt woodland",
    "conservation": "Vulnerable",
    "range": {
      "type": "Polygon",
      "coordinates": [
        [
          [
            145,
            -16
          ],
          [
            146,
            -20
          ],
          [
            150,
            -24
          ],
          [
            153,
            -28
          ],
          [
            153,
            -37
          ],
          [
            148,
            -38.5
          ],
          [
            145,
            -37
          ],
          [
            144,
            -34
          ],
          [
            146,
            -28
          ],
          [
            147,
            -22
          ],
          [
            145,
            -16
          ]
        ]
      ]
    },
    "centroid": {
      "lng": 147.398,
      "lat": -27.35
    },
    "media": {
      "photoUrl": "https://upload.wikimedia.org/wikipedia/commons/4/49/Koala_climbing_tree.jpg",
      "photoThumbUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/49/Koala_climbing_tree.jpg/960px-Koala_climbing_tree.jpg",
      "photoCredit": "Wikimedia Commons",
      "photoLicense": "Open license via Wikimedia Commons"
    },
    "storyTitle": "A Diet of Eucalypt"
  },
  {
    "id": "komodo-dragon",
    "commonName": "Komodo Dragon",
    "binomial": "Varanus komodoensis",
    "taxon": "Reptiles & Amphibians",
    "realm": "Australasian",
    "difficulty": 5,
    "microEndemic": true,
    "fieldHook": "Dry island, giant lizard",
    "whyHere": "Komodo dragons survive on a handful of Lesser Sunda islands east of the Wallace Line.",
    "fieldNote": {
      "binomial": "Varanus komodoensis",
      "realm": "Australasian",
      "habitat": "Dry savanna, monsoon forest, and coastal valleys",
      "elevation": "Mostly below 700 m",
      "evolutionaryStory": "The largest living lizard, an ambush predator of deer and pigs on arid Wallacean islands.",
      "body": "The wild range is tiny: Komodo, Rinca, Flores, and a few nearby islets. Rising seas and prey loss are growing threats."
    },
    "biomeCue": "Komodo and Flores dry monsoon islands",
    "conservation": "Endangered",
    "range": {
      "type": "MultiPolygon",
      "coordinates": [
        [
          [
            [
              119.3,
              -8.4
            ],
            [
              119.7,
              -8.4
            ],
            [
              119.7,
              -8.7
            ],
            [
              119.3,
              -8.7
            ],
            [
              119.3,
              -8.4
            ]
          ]
        ],
        [
          [
            [
              119.6,
              -8.6
            ],
            [
              120,
              -8.6
            ],
            [
              120,
              -8.9
            ],
            [
              119.6,
              -8.9
            ],
            [
              119.6,
              -8.6
            ]
          ]
        ],
        [
          [
            [
              119.8,
              -8.4
            ],
            [
              123.1,
              -8.3
            ],
            [
              123.2,
              -8.9
            ],
            [
              120,
              -8.9
            ],
            [
              119.8,
              -8.4
            ]
          ]
        ]
      ]
    },
    "centroid": {
      "lng": 120.133,
      "lat": -8.609
    },
    "media": {
      "photoUrl": "https://upload.wikimedia.org/wikipedia/commons/f/f5/202306_Varanus_komodoensis.jpg",
      "photoThumbUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f5/202306_Varanus_komodoensis.jpg/960px-202306_Varanus_komodoensis.jpg",
      "photoCredit": "Wikimedia Commons",
      "photoLicense": "Open license via Wikimedia Commons"
    },
    "storyTitle": "Dragons East of Wallace"
  },
  {
    "id": "galapagos-tortoise",
    "commonName": "Galápagos Tortoise",
    "binomial": "Chelonoidis niger complex",
    "taxon": "Reptiles & Amphibians",
    "realm": "Oceanic",
    "difficulty": 5,
    "microEndemic": true,
    "fieldHook": "Volcanic isles, slow giants",
    "whyHere": "Galápagos tortoises live only on the Galápagos archipelago.",
    "fieldNote": {
      "binomial": "Chelonoidis niger complex",
      "realm": "Oceanic",
      "habitat": "Arid lowlands and humid highland grasslands",
      "elevation": "Coast to volcanic highlands",
      "evolutionaryStory": "Island gigantism produced saddle-backed and dome-shelled forms on different volcanoes.",
      "body": "Sailors and introduced mammals devastated populations. Restoration now includes captive breeding and island rewilding."
    },
    "biomeCue": "Galápagos volcanic islands",
    "conservation": "Endangered",
    "range": {
      "type": "Polygon",
      "coordinates": [
        [
          [
            -91.8,
            0.8
          ],
          [
            -89.2,
            0.7
          ],
          [
            -89.2,
            -1.5
          ],
          [
            -91.7,
            -1.5
          ],
          [
            -91.8,
            0.8
          ]
        ]
      ]
    },
    "centroid": {
      "lng": -90.74,
      "lat": -0.14
    },
    "media": {
      "photoUrl": "https://upload.wikimedia.org/wikipedia/commons/4/42/Galapagos_giant_tortoise_Geochelone_elephantopus.jpg",
      "photoThumbUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/42/Galapagos_giant_tortoise_Geochelone_elephantopus.jpg/960px-Galapagos_giant_tortoise_Geochelone_elephantopus.jpg",
      "photoCredit": "Wikimedia Commons",
      "photoLicense": "Open license via Wikimedia Commons"
    },
    "storyTitle": "Shells Shaped by Islands"
  },
  {
    "id": "marine-iguana",
    "commonName": "Marine Iguana",
    "binomial": "Amblyrhynchus cristatus",
    "taxon": "Reptiles & Amphibians",
    "realm": "Oceanic",
    "difficulty": 5,
    "microEndemic": true,
    "fieldHook": "Black lava, undersea grazing",
    "whyHere": "Marine iguanas are endemic to the Galápagos, grazing algae in cold upwelling water.",
    "fieldNote": {
      "binomial": "Amblyrhynchus cristatus",
      "realm": "Oceanic",
      "habitat": "Rocky intertidal shores and nearby nesting flats",
      "elevation": "Sea level",
      "evolutionaryStory": "The only lizard that forages in the ocean, flattening its tail for swimming and sneezing out salt.",
      "body": "Colonies bask on black lava to warm up after cold dives. El Niño years can starve populations when algae fail."
    },
    "biomeCue": "Galápagos lava shores",
    "conservation": "Vulnerable",
    "range": {
      "type": "Polygon",
      "coordinates": [
        [
          [
            -91.8,
            0.8
          ],
          [
            -89.2,
            0.7
          ],
          [
            -89.2,
            -1.5
          ],
          [
            -91.7,
            -1.5
          ],
          [
            -91.8,
            0.8
          ]
        ]
      ]
    },
    "centroid": {
      "lng": -90.74,
      "lat": -0.14
    },
    "media": {
      "photoUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5a/Amblyrhynchus_cristatus_%283838137696%29.jpg/3840px-Amblyrhynchus_cristatus_%283838137696%29.jpg",
      "photoThumbUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5a/Amblyrhynchus_cristatus_%283838137696%29.jpg/960px-Amblyrhynchus_cristatus_%283838137696%29.jpg",
      "photoCredit": "Wikimedia Commons",
      "photoLicense": "Open license via Wikimedia Commons"
    },
    "storyTitle": "Lizards That Graze the Sea"
  },
  {
    "id": "tuatara",
    "commonName": "Tuatara",
    "binomial": "Sphenodon punctatus",
    "taxon": "Reptiles & Amphibians",
    "realm": "Australasian",
    "difficulty": 5,
    "microEndemic": true,
    "fieldHook": "Island night, living fossil",
    "whyHere": "Tuatara survive on predator-free New Zealand islands and a few fenced sanctuaries.",
    "fieldNote": {
      "binomial": "Sphenodon punctatus",
      "realm": "Australasian",
      "habitat": "Coastal forest, scrub, and seabird-burrowed island soils",
      "elevation": "Mostly coastal islands",
      "evolutionaryStory": "The last rhynchocephalian, a reptile lineage distinct from lizards and snakes.",
      "body": "Tuatara grow slowly, live for decades, and nest in burrows. Mainland populations vanished after mammal introductions."
    },
    "biomeCue": "New Zealand offshore island refuges",
    "conservation": "Least Concern",
    "range": {
      "type": "MultiPolygon",
      "coordinates": [
        [
          [
            [
              174.6,
              -35.8
            ],
            [
              175,
              -35.8
            ],
            [
              175,
              -36.1
            ],
            [
              174.6,
              -36.1
            ],
            [
              174.6,
              -35.8
            ]
          ]
        ],
        [
          [
            [
              174.7,
              -40.8
            ],
            [
              175.2,
              -40.8
            ],
            [
              175.2,
              -41.2
            ],
            [
              174.7,
              -41.2
            ],
            [
              174.7,
              -40.8
            ]
          ]
        ],
        [
          [
            [
              173.8,
              -40.6
            ],
            [
              174.3,
              -40.6
            ],
            [
              174.3,
              -41
            ],
            [
              173.8,
              -41
            ],
            [
              173.8,
              -40.6
            ]
          ]
        ]
      ]
    },
    "centroid": {
      "lng": 174.558,
      "lat": -39.215
    },
    "media": {
      "photoUrl": "https://upload.wikimedia.org/wikipedia/commons/7/70/Tuatara_%285205719005%29.jpg",
      "photoThumbUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/70/Tuatara_%285205719005%29.jpg/960px-Tuatara_%285205719005%29.jpg",
      "photoCredit": "Wikimedia Commons",
      "photoLicense": "Open license via Wikimedia Commons"
    },
    "storyTitle": "A Line Older Than Lizards"
  },
  {
    "id": "axolotl",
    "commonName": "Axolotl",
    "binomial": "Ambystoma mexicanum",
    "taxon": "Reptiles & Amphibians",
    "realm": "Neotropical",
    "difficulty": 5,
    "microEndemic": true,
    "fieldHook": "Canal water, forever young",
    "whyHere": "Wild axolotls are native only to the remnant canals of Lake Xochimilco near Mexico City.",
    "fieldNote": {
      "binomial": "Ambystoma mexicanum",
      "realm": "Neotropical",
      "habitat": "High-altitude freshwater canals and remaining lake beds",
      "elevation": "About 2,200 m",
      "evolutionaryStory": "A salamander that usually keeps larval gills for life, a classic case of neoteny.",
      "body": "The wild population is tiny and threatened by pollution, invasive fish, and urban water demand. Captive axolotls are common; wild ones are not."
    },
    "biomeCue": "Xochimilco canals, Valley of Mexico",
    "conservation": "Critically Endangered",
    "range": {
      "type": "Polygon",
      "coordinates": [
        [
          [
            -99.15,
            19.32
          ],
          [
            -99.02,
            19.32
          ],
          [
            -99.02,
            19.24
          ],
          [
            -99.15,
            19.24
          ],
          [
            -99.15,
            19.32
          ]
        ]
      ]
    },
    "centroid": {
      "lng": -99.098,
      "lat": 19.288
    },
    "media": {
      "photoUrl": "https://upload.wikimedia.org/wikipedia/commons/0/00/Axolotl_ganz.jpg",
      "photoThumbUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/00/Axolotl_ganz.jpg/960px-Axolotl_ganz.jpg",
      "photoCredit": "Wikimedia Commons",
      "photoLicense": "Open license via Wikimedia Commons"
    },
    "storyTitle": "The Lake That Kept Its Gills"
  },
  {
    "id": "saltwater-crocodile",
    "commonName": "Saltwater Crocodile",
    "binomial": "Crocodylus porosus",
    "taxon": "Reptiles & Amphibians",
    "realm": "Indomalayan",
    "difficulty": 3,
    "microEndemic": false,
    "fieldHook": "Estuary, armored ambush",
    "whyHere": "Saltwater crocodiles occupy mangroves, estuaries, and coastal rivers from India to northern Australia.",
    "fieldNote": {
      "binomial": "Crocodylus porosus",
      "realm": "Indomalayan",
      "habitat": "Mangroves, estuaries, tidal rivers, and coastal swamps",
      "elevation": "Sea level to lowland rivers",
      "evolutionaryStory": "The largest living reptile, able to cross open sea and colonize distant coasts.",
      "body": "This catalog places the core Southeast Asian range in the Indomalayan realm; the species also reaches Australasia. Strongholds include northern Australia and New Guinea."
    },
    "biomeCue": "Indo-Pacific mangroves and estuaries",
    "conservation": "Least Concern",
    "range": {
      "type": "Polygon",
      "coordinates": [
        [
          [
            80,
            16
          ],
          [
            88,
            22
          ],
          [
            98,
            16
          ],
          [
            104,
            8
          ],
          [
            110,
            2
          ],
          [
            120,
            -2
          ],
          [
            130,
            -8
          ],
          [
            142,
            -12
          ],
          [
            145,
            -16
          ],
          [
            140,
            -18
          ],
          [
            130,
            -14
          ],
          [
            120,
            -8
          ],
          [
            110,
            -4
          ],
          [
            100,
            2
          ],
          [
            92,
            8
          ],
          [
            84,
            12
          ],
          [
            80,
            16
          ]
        ]
      ]
    },
    "centroid": {
      "lng": 110.152,
      "lat": 1.257
    },
    "media": {
      "photoUrl": "https://upload.wikimedia.org/wikipedia/commons/4/43/SaltwaterCrocodile%28%27Maximo%27%29.jpg",
      "photoThumbUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/43/SaltwaterCrocodile%28%27Maximo%27%29.jpg/960px-SaltwaterCrocodile%28%27Maximo%27%29.jpg",
      "photoCredit": "Wikimedia Commons",
      "photoLicense": "Open license via Wikimedia Commons"
    },
    "storyTitle": "Ambush at the River Mouth"
  },
  {
    "id": "giant-sequoia",
    "commonName": "Giant Sequoia",
    "binomial": "Sequoiadendron giganteum",
    "taxon": "Marine & Plants",
    "realm": "Nearctic",
    "difficulty": 4,
    "microEndemic": true,
    "fieldHook": "Sierra snow, fire cones",
    "whyHere": "Giant sequoias grow only in scattered groves on the western slope of California's Sierra Nevada.",
    "fieldNote": {
      "binomial": "Sequoiadendron giganteum",
      "realm": "Nearctic",
      "habitat": "Moist mixed-conifer groves with summer drought",
      "elevation": "About 1,400–2,150 m",
      "evolutionaryStory": "A relict redwood lineage; thick bark and serotinous cones tie reproduction to fire.",
      "body": "Fewer than eighty native groves remain. Snowmelt feeds the shallow roots, and periodic fire opens seedbeds."
    },
    "biomeCue": "Sierra Nevada mixed conifer groves",
    "conservation": "Endangered",
    "range": {
      "type": "Polygon",
      "coordinates": [
        [
          [
            -120.9,
            39.2
          ],
          [
            -120.2,
            38.8
          ],
          [
            -118.7,
            36.8
          ],
          [
            -118.5,
            35.9
          ],
          [
            -118.9,
            35.8
          ],
          [
            -119.4,
            36.6
          ],
          [
            -120.4,
            38.2
          ],
          [
            -120.9,
            39.2
          ]
        ]
      ]
    },
    "centroid": {
      "lng": -119.722,
      "lat": 37.566
    },
    "media": {
      "photoUrl": "https://upload.wikimedia.org/wikipedia/commons/1/1c/Grizzly_Giant_Mariposa_Grove.jpg",
      "photoThumbUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1c/Grizzly_Giant_Mariposa_Grove.jpg/960px-Grizzly_Giant_Mariposa_Grove.jpg",
      "photoCredit": "Wikimedia Commons",
      "photoLicense": "Open license via Wikimedia Commons"
    },
    "storyTitle": "Cones That Wait for Fire"
  },
  {
    "id": "african-baobab",
    "commonName": "African Baobab",
    "binomial": "Adansonia digitata",
    "taxon": "Marine & Plants",
    "realm": "Afrotropical",
    "difficulty": 2,
    "microEndemic": false,
    "fieldHook": "Dry season, water trunk",
    "whyHere": "Baobabs store water in swollen trunks across Africa's hot, seasonally dry savannas.",
    "fieldNote": {
      "binomial": "Adansonia digitata",
      "realm": "Afrotropical",
      "habitat": "Hot dry savanna, woodland, and rocky plains",
      "elevation": "Mostly lowlands below 1,500 m",
      "evolutionaryStory": "A deciduous giant that drops leaves in drought and relies on bats and bushbabies for pollination.",
      "body": "Baobabs can live for more than a thousand years. Their range spans the Sahel, East Africa, and southern savannas."
    },
    "biomeCue": "African dry savanna",
    "conservation": "Least Concern",
    "range": {
      "type": "Polygon",
      "coordinates": [
        [
          [
            -16,
            16
          ],
          [
            0,
            15
          ],
          [
            15,
            14
          ],
          [
            32,
            12
          ],
          [
            40,
            5
          ],
          [
            38,
            -5
          ],
          [
            35,
            -16
          ],
          [
            32,
            -24
          ],
          [
            28,
            -25
          ],
          [
            22,
            -20
          ],
          [
            16,
            -16
          ],
          [
            14,
            -8
          ],
          [
            12,
            0
          ],
          [
            0,
            8
          ],
          [
            -12,
            12
          ],
          [
            -16,
            16
          ]
        ]
      ]
    },
    "centroid": {
      "lng": 15.067,
      "lat": -0.995
    },
    "media": {
      "photoUrl": "https://upload.wikimedia.org/wikipedia/commons/0/09/Baobab_and_elephant%2C_Tanzania.jpg",
      "photoThumbUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/09/Baobab_and_elephant%2C_Tanzania.jpg/960px-Baobab_and_elephant%2C_Tanzania.jpg",
      "photoCredit": "Wikimedia Commons",
      "photoLicense": "Open license via Wikimedia Commons"
    },
    "storyTitle": "A Trunk Full of Rain"
  },
  {
    "id": "welwitschia",
    "commonName": "Welwitschia",
    "binomial": "Welwitschia mirabilis",
    "taxon": "Marine & Plants",
    "realm": "Afrotropical",
    "difficulty": 5,
    "microEndemic": true,
    "fieldHook": "Fog desert, two leaves",
    "whyHere": "Welwitschia grows only in the Namib Desert of Namibia and southern Angola, drinking coastal fog.",
    "fieldNote": {
      "binomial": "Welwitschia mirabilis",
      "realm": "Afrotropical",
      "habitat": "Gravel desert plains and dry riverbeds in the fog belt",
      "elevation": "Mostly below 1,000 m",
      "evolutionaryStory": "A gymnosperm with only two continuously growing leaves, isolated in an ancient desert lineage.",
      "body": "Plants can live more than a thousand years. Fog condenses on the leaves and gravel, supplying water where rain is rare."
    },
    "biomeCue": "Namib fog desert",
    "conservation": "Near Threatened",
    "range": {
      "type": "Polygon",
      "coordinates": [
        [
          [
            12,
            -14
          ],
          [
            14.2,
            -14.2
          ],
          [
            14.8,
            -18
          ],
          [
            14.5,
            -23.5
          ],
          [
            13.6,
            -23.8
          ],
          [
            12.4,
            -21
          ],
          [
            11.8,
            -17
          ],
          [
            12,
            -14
          ]
        ]
      ]
    },
    "centroid": {
      "lng": 13.152,
      "lat": -18.19
    },
    "media": {
      "photoUrl": "https://upload.wikimedia.org/wikipedia/commons/0/0c/Welwitschia_mirabilis%282%29.jpg",
      "photoThumbUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0c/Welwitschia_mirabilis%282%29.jpg/960px-Welwitschia_mirabilis%282%29.jpg",
      "photoCredit": "Wikimedia Commons",
      "photoLicense": "Open license via Wikimedia Commons"
    },
    "storyTitle": "Two Leaves in the Fog"
  },
  {
    "id": "rafflesia",
    "commonName": "Rafflesia",
    "binomial": "Rafflesia arnoldii",
    "taxon": "Marine & Plants",
    "realm": "Indomalayan",
    "difficulty": 5,
    "microEndemic": true,
    "fieldHook": "Rainforest floor, giant bloom",
    "whyHere": "Rafflesia arnoldii parasitizes Tetrastigma vines in the rainforests of Sumatra and Borneo.",
    "fieldNote": {
      "binomial": "Rafflesia arnoldii",
      "realm": "Indomalayan",
      "habitat": "Humid lowland and hill rainforest",
      "elevation": "Mostly below 1,000 m",
      "evolutionaryStory": "A holoparasite with no leaves or stems of its own; the bloom is among the largest flowers on Earth.",
      "body": "Buds take months to open and last only days, smelling of carrion to attract flies. Forest loss removes both host vines and blooms."
    },
    "biomeCue": "Sumatran and Bornean rainforest floor",
    "conservation": "Endangered",
    "range": {
      "type": "MultiPolygon",
      "coordinates": [
        [
          [
            [
              100,
              2.5
            ],
            [
              102.5,
              1
            ],
            [
              103.5,
              -2
            ],
            [
              102,
              -5.5
            ],
            [
              100.5,
              -4
            ],
            [
              99.8,
              -1
            ],
            [
              100,
              2.5
            ]
          ]
        ],
        [
          [
            [
              110,
              2
            ],
            [
              114,
              3.5
            ],
            [
              117.5,
              4
            ],
            [
              118,
              1
            ],
            [
              116,
              -1.5
            ],
            [
              112,
              -1
            ],
            [
              110,
              2
            ]
          ]
        ]
      ]
    },
    "centroid": {
      "lng": 107.555,
      "lat": 0.252
    },
    "media": {
      "photoUrl": "https://upload.wikimedia.org/wikipedia/commons/d/dd/Rafflesia_arnoldii%2C_Sumatra.jpg",
      "photoThumbUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/dd/Rafflesia_arnoldii%2C_Sumatra.jpg/960px-Rafflesia_arnoldii%2C_Sumatra.jpg",
      "photoCredit": "Wikimedia Commons",
      "photoLicense": "Open license via Wikimedia Commons"
    },
    "storyTitle": "A Flower With No Leaves"
  },
  {
    "id": "blue-whale",
    "commonName": "Blue Whale",
    "binomial": "Balaenoptera musculus",
    "taxon": "Marine & Plants",
    "realm": "Oceanic",
    "difficulty": 3,
    "microEndemic": false,
    "fieldHook": "Open ocean, krill bloom",
    "whyHere": "Blue whales follow krill blooms across cold, productive ocean basins.",
    "fieldNote": {
      "binomial": "Balaenoptera musculus",
      "realm": "Oceanic",
      "habitat": "Open ocean, especially cold productive waters",
      "elevation": "Surface to deep feeding dives",
      "evolutionaryStory": "The largest animal known; baleen plates filter swarms of krill in a single gulp.",
      "body": "Populations migrate between high-latitude feeding grounds and warmer winter waters. Recovery from industrial whaling is still incomplete."
    },
    "biomeCue": "Productive polar and upwelling seas",
    "conservation": "Endangered",
    "range": {
      "type": "MultiPolygon",
      "coordinates": [
        [
          [
            [
              -180,
              -40
            ],
            [
              -120,
              -45
            ],
            [
              -70,
              -50
            ],
            [
              -40,
              -40
            ],
            [
              0,
              -38
            ],
            [
              0,
              -70
            ],
            [
              -90,
              -68
            ],
            [
              -180,
              -62
            ],
            [
              -180,
              -40
            ]
          ]
        ],
        [
          [
            [
              0,
              -38
            ],
            [
              20,
              -30
            ],
            [
              40,
              -40
            ],
            [
              80,
              -35
            ],
            [
              120,
              -40
            ],
            [
              160,
              -45
            ],
            [
              180,
              -40
            ],
            [
              180,
              -62
            ],
            [
              90,
              -68
            ],
            [
              0,
              -70
            ],
            [
              0,
              -38
            ]
          ]
        ],
        [
          [
            [
              -160,
              30
            ],
            [
              -140,
              40
            ],
            [
              -125,
              35
            ],
            [
              -130,
              20
            ],
            [
              -150,
              18
            ],
            [
              -160,
              30
            ]
          ]
        ]
      ]
    },
    "centroid": {
      "lng": -20,
      "lat": -48
    },
    "media": {
      "photoUrl": "https://upload.wikimedia.org/wikipedia/commons/1/1c/Anim1754_-_Flickr_-_NOAA_Photo_Library.jpg",
      "photoThumbUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1c/Anim1754_-_Flickr_-_NOAA_Photo_Library.jpg/960px-Anim1754_-_Flickr_-_NOAA_Photo_Library.jpg",
      "photoCredit": "Wikimedia Commons",
      "photoLicense": "Open license via Wikimedia Commons"
    },
    "storyTitle": "Krill Blooms on the Open Sea"
  }
];

export const SPECIES_CATALOG = enrichCatalog([
  ...RAW_SPECIES,
  ...WAVE4_RAW_SPECIES,
  ...WAVE5_RAW_SPECIES,
  ...WAVE6_RAW_SPECIES,
  ...WAVE13_RAW_SPECIES,
]).map((species) => {
  const model3dUrl = specimenModelUrl(species.id);
  return model3dUrl ? { ...species, media: { ...species.media, model3dUrl } } : species;
});

export const SPECIES_BY_ID: Record<string, (typeof SPECIES_CATALOG)[number]> = Object.fromEntries(
  SPECIES_CATALOG.map((species) => [species.id, species]),
);

export function getSpecies(id: string) {
  const species = SPECIES_BY_ID[id];
  if (!species) {
    throw new Error(`Unknown species: ${id}`);
  }
  return species;
}

export const BIRD_SPECIES = SPECIES_CATALOG.filter((species) => species.taxon === "Birds");

export const BIRDS_MODE_SPECIES = BIRD_SPECIES.filter((species) => hasBirdModeRecording(species.id));
