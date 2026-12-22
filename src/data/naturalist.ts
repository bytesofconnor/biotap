export type NaturalistNote = {
  family: string;
  order: string;
  biome: string;
  climate: string;
  fieldCues: string;
};

export const NATURALIST_NOTES: Record<string, NaturalistNote> = {
  "emperor-penguin": {
    family: "Spheniscidae",
    order: "Sphenisciformes",
    biome: "Coastal Antarctic fast ice",
    climate: "Polar desert, winter sea ice",
    fieldCues:
      "Stay on the Antarctic coastline, not the interior ice sheet. Look for stable fast ice along the Ross, Weddell, and East Antarctic shores where winter colonies can persist.",
  },
  "snowy-owl": {
    family: "Strigidae",
    order: "Strigiformes",
    biome: "Arctic tundra",
    climate: "Polar, treeless, long summer light",
    fieldCues:
      "Follow the treeless tundra belt north of the boreal forest. Coasts of Alaska, Arctic Canada, Greenland, Scandinavia, and Siberia are the breeding ground; temperate forests are too wooded.",
  },
  "atlantic-puffin": {
    family: "Alcidae",
    order: "Charadriiformes",
    biome: "North Atlantic seabird cliffs",
    climate: "Cool oceanic, stormy coasts",
    fieldCues:
      "Read the North Atlantic rim: Iceland, Norway, Britain, Newfoundland, and Maine. Inland lakes and tropical islands are the wrong ocean.",
  },
  "bald-eagle": {
    family: "Accipitridae",
    order: "Accipitriformes",
    biome: "Nearctic rivers, lakes, and coasts",
    climate: "Temperate to subarctic, fish-rich water",
    fieldCues:
      "North America only. Trace salmon rivers, the Great Lakes, Chesapeake, and the Pacific Northwest coast. South America and Eurasia are outside the native range.",
  },
  "northern-cardinal": {
    family: "Cardinalidae",
    order: "Passeriformes",
    biome: "Eastern deciduous thickets",
    climate: "Humid subtropical to humid continental",
    fieldCues:
      "Eastern and central North America, from the Gulf Coast thickets up through the Ohio Valley and southern New England. The arid West and the boreal forest drop out.",
  },
  "harpy-eagle": {
    family: "Accipitridae",
    order: "Accipitriformes",
    biome: "Lowland tropical rainforest canopy",
    climate: "Hot, wet equatorial forest",
    fieldCues:
      "Find unbroken rainforest from southern Mexico through Amazonia. Dry Cerrado, Andes heights, and Caribbean dry islands are too open or too high.",
  },
  "resplendent-quetzal": {
    family: "Trogonidae",
    order: "Trogoniformes",
    biome: "Mesoamerican cloud forest",
    climate: "Cool, misty montane tropics",
    fieldCues:
      "A narrow highland belt from Chiapas to western Panama. Lowland jungle is too hot; the open Pacific slope is too dry.",
  },
  "scarlet-macaw": {
    family: "Psittacidae",
    order: "Psittaciformes",
    biome: "Neotropical humid lowland forest",
    climate: "Hot, seasonal to everwet tropics",
    fieldCues:
      "Humid forest from southern Mexico to the Amazon and western Brazil. Clay licks sit on river edges; deserts and high Andes are wrong.",
  },
  "toco-toucan": {
    family: "Ramphastidae",
    order: "Piciformes",
    biome: "Cerrado, gallery forest, forest edge",
    climate: "Tropical savanna with a dry season",
    fieldCues:
      "Central and eastern South America: Cerrado, Pantanal edges, and gallery woods. Deep unbroken Amazon interior is less typical than forest-savanna mosaic.",
  },
  "andean-condor": {
    family: "Cathartidae",
    order: "Cathartiformes",
    biome: "High Andes and Pacific desert coast",
    climate: "Cold alpine to hyper-arid coastal",
    fieldCues:
      "Follow the Andean spine from Venezuela to Tierra del Fuego, plus the dry Pacific slope. The Amazon basin and Brazilian shield are too low and forested.",
  },
  secretarybird: {
    family: "Sagittariidae",
    order: "Accipitriformes",
    biome: "Afrotropical savanna and grassland",
    climate: "Seasonal tropical, open country",
    fieldCues:
      "Open African grassland south of the Sahara and outside the Congo forest. The Kalahari, East African plains, and Sahel edges fit; rainforest does not.",
  },
  shoebill: {
    family: "Balaenicipitidae",
    order: "Pelecaniformes",
    biome: "East-central African papyrus swamps",
    climate: "Hot tropical wetlands",
    fieldCues:
      "Look for the Sudd, Lake Victoria basin, and Bangweulu-type papyrus. Dry savanna and coastal mangroves lack the still, vegetated water this bird needs.",
  },
  "indian-peafowl": {
    family: "Phasianidae",
    order: "Galliformes",
    biome: "Indian dry forest and village edge",
    climate: "Monsoon tropical, seasonal rain",
    fieldCues:
      "The Indian subcontinent, especially dry forest and farmland. Sri Lanka holds a related population; the Himalayan crest and Arabian desert do not.",
  },
  "rhinoceros-hornbill": {
    family: "Bucerotidae",
    order: "Bucerotiformes",
    biome: "Sundaland lowland dipterocarp forest",
    climate: "Everwet equatorial rainforest",
    fieldCues:
      "Malay Peninsula, Sumatra, Borneo, and Java west of Wallacea. East of Wallace's Line the forest bird community changes and this hornbill drops out.",
  },
  "superb-lyrebird": {
    family: "Menuridae",
    order: "Passeriformes",
    biome: "Southeast Australian wet sclerophyll",
    climate: "Cool temperate, moist forest",
    fieldCues:
      "A thin southeastern Australian strip from Victoria into southern Queensland ranges. The arid interior and tropical north are too dry.",
  },
  kea: {
    family: "Nestoridae",
    order: "Psittaciformes",
    biome: "Southern Alps beech and alpine zone",
    climate: "Cool oceanic, snowy mountains",
    fieldCues:
      "South Island, New Zealand only, especially the Southern Alps. North Island forests and Australia are the wrong islands.",
  },
  kakapo: {
    family: "Strigopidae",
    order: "Psittaciformes",
    biome: "Predator-free southern islands",
    climate: "Cool oceanic, wet forest",
    fieldCues:
      "Today only tiny predator-free islands off southern New Zealand. Mainland bush is historically right but now empty of wild birds.",
  },
  "wandering-albatross": {
    family: "Diomedeidae",
    order: "Procellariiformes",
    biome: "Subantarctic islands and Southern Ocean",
    climate: "Cold oceanic, roaring forties",
    fieldCues:
      "Breeding is on remote subantarctic islands such as South Georgia, Crozet, Kerguelen, and Macquarie. The foraging arc follows the westerlies around the Southern Ocean.",
  },
  "blue-footed-booby": {
    family: "Sulidae",
    order: "Suliformes",
    biome: "Eastern Pacific island colonies",
    climate: "Tropical to subtropical marine",
    fieldCues:
      "Gulf of California, Galápagos, and the dry Pacific coast of western South America. Atlantic colonies and cold Humboldt fog farther south are the wrong water.",
  },
  "snow-leopard": {
    family: "Felidae",
    order: "Carnivora",
    biome: "Alpine Central Asian mountains",
    climate: "Cold, dry, high elevation",
    fieldCues:
      "The high interior of Asia: Tien Shan, Pamir, Karakoram, Himalaya, and Tibetan rim. Stay above the treeline; lowland India and Siberian taiga are wrong.",
  },
  "giant-panda": {
    family: "Ursidae",
    order: "Carnivora",
    biome: "Central Chinese montane bamboo forest",
    climate: "Cool, misty, seasonal mountains",
    fieldCues:
      "A compact cluster of ranges in Sichuan, Shaanxi, and Gansu. Bamboo understory at mid-elevation is the tell; lowland rice plains are not habitat.",
  },
  "polar-bear": {
    family: "Ursidae",
    order: "Carnivora",
    biome: "Circumpolar Arctic sea ice",
    climate: "Polar marine, seasonal ice",
    fieldCues:
      "Read the Arctic Ocean rim: Beaufort and Chukchi coasts, Canadian archipelago, Hudson Bay, Greenland, Svalbard, and the Siberian shelf. Inland boreal forest is the wrong substrate.",
  },
  "arctic-fox": {
    family: "Canidae",
    order: "Carnivora",
    biome: "Circumpolar tundra",
    climate: "Polar, snow cover most of the year",
    fieldCues:
      "Tundra and sea-ice edges around the Arctic, including Iceland and Greenland. Closed boreal forest is red-fox country, not arctic-fox country.",
  },
  "grizzly-bear": {
    family: "Ursidae",
    order: "Carnivora",
    biome: "Western Nearctic mountains and salmon rivers",
    climate: "Temperate to subarctic, montane",
    fieldCues:
      "Western North America from Alaska through the Rockies. Salmon coasts and interior mountains fit; the eastern deciduous forest lost its grizzlies long ago.",
  },
  "american-bison": {
    family: "Bovidae",
    order: "Artiodactyla",
    biome: "Great Plains grassland",
    climate: "Continental, dry summers, cold winters",
    fieldCues:
      "The shortgrass and mixed-grass plains between the Rockies and the tallgrass prairie. Eastern forest and Pacific rainforest are the wrong biome.",
  },
  jaguar: {
    family: "Felidae",
    order: "Carnivora",
    biome: "Neotropical forest and wetland",
    climate: "Hot, wet to seasonally wet tropics",
    fieldCues:
      "From northern Mexico through Amazonia to the Pantanal. Rivers, flooded forest, and dense cover matter; high Andes and Patagonian steppe do not.",
  },
  capybara: {
    family: "Caviidae",
    order: "Rodentia",
    biome: "Neotropical wetlands and river grass",
    climate: "Warm, wet, lowland",
    fieldCues:
      "Lowland South America east of the Andes, wherever rivers and marshes hold grass. Dry Andes and cold Patagonia drop out.",
  },
  "giant-anteater": {
    family: "Myrmecophagidae",
    order: "Pilosa",
    biome: "Cerrado, llanos, and forest edge",
    climate: "Tropical savanna, seasonal rain",
    fieldCues:
      "Open and semi-open South America: llanos, Cerrado, and forest margins. Deep closed Amazon interior is less typical than the savanna mosaic.",
  },
  "african-bush-elephant": {
    family: "Elephantidae",
    order: "Proboscidea",
    biome: "African savanna and woodland",
    climate: "Seasonal tropical, wet-dry cycle",
    fieldCues:
      "Southern and East African savanna and miombo woodland. The Congo rainforest holds forest elephants, a different species; the Sahara is too dry.",
  },
  "mountain-gorilla": {
    family: "Hominidae",
    order: "Primates",
    biome: "Virunga and Bwindi montane forest",
    climate: "Cool, wet, high equatorial mountains",
    fieldCues:
      "Two tiny highland forests on the Albertine Rift: Virunga volcanoes and Bwindi. Lowland Congo forest is eastern-gorilla country, not mountain gorilla.",
  },
  okapi: {
    family: "Giraffidae",
    order: "Artiodactyla",
    biome: "Ituri closed-canopy rainforest",
    climate: "Hot, wet equatorial forest",
    fieldCues:
      "Northeastern Democratic Republic of the Congo, especially the Ituri. Savanna giraffes live in open country; the okapi stays under closed canopy.",
  },
  "ring-tailed-lemur": {
    family: "Lemuridae",
    order: "Primates",
    biome: "Madagascar spiny forest and gallery woods",
    climate: "Seasonally dry tropical",
    fieldCues:
      "Southern and southwestern Madagascar only. The island's wet east and Africa's mainland have other lemurs or none.",
  },
  "bengal-tiger": {
    family: "Felidae",
    order: "Carnivora",
    biome: "Indian forest, terai, and mangroves",
    climate: "Monsoon tropical to subtropical",
    fieldCues:
      "The Indian subcontinent: terai grasslands, dry forest, and the Sundarbans. Siberia is Amur tiger country; Southeast Asian islands are a different subspecies story.",
  },
  "bornean-orangutan": {
    family: "Hominidae",
    order: "Primates",
    biome: "Borneo lowland and peat forest",
    climate: "Everwet equatorial",
    fieldCues:
      "Borneo only. Sumatra has a sister species; Java and Sulawesi have none. Peat swamp and lowland dipterocarp forest are the core.",
  },
  "red-panda": {
    family: "Ailuridae",
    order: "Carnivora",
    biome: "Eastern Himalayan temperate forest",
    climate: "Cool, misty, montane",
    fieldCues:
      "A narrow cloud-forest belt from Nepal through Bhutan, northeast India, and northern Myanmar into Sichuan. Lowland jungle and dry Tibetan plateau are wrong.",
  },
  "red-kangaroo": {
    family: "Macropodidae",
    order: "Diprotodontia",
    biome: "Australian arid interior",
    climate: "Hot desert and dry grassland",
    fieldCues:
      "The red inland of Australia, not the wet coastal forests. If the map shows eucalypt ranges hugging the east coast, you are too far toward koala country.",
  },
  platypus: {
    family: "Ornithorhynchidae",
    order: "Monotremata",
    biome: "Eastern Australian freshwater creeks",
    climate: "Temperate to subtropical, permanent water",
    fieldCues:
      "Eastern Australia and Tasmania, always near freshwater. The dry interior lacks the streams this mammal hunts in.",
  },
  "tasmanian-devil": {
    family: "Dasyuridae",
    order: "Dasyuromorphia",
    biome: "Tasmanian forest, scrub, and coast",
    climate: "Cool temperate oceanic",
    fieldCues:
      "Tasmania only in the wild today. Mainland Australia lost the devil; the island's cool forests and coasts are the remaining range.",
  },
  koala: {
    family: "Phascolarctidae",
    order: "Diprotodontia",
    biome: "Eastern Australian eucalypt woodland",
    climate: "Temperate to subtropical, seasonal rain",
    fieldCues:
      "A coastal and near-coastal band down eastern Australia. Eucalypt woodland is required; the arid interior and Tasmania's deep wet forest are poorer fits.",
  },
  "komodo-dragon": {
    family: "Varanidae",
    order: "Squamata",
    biome: "Komodo and Flores dry monsoon islands",
    climate: "Hot, seasonally dry tropical",
    fieldCues:
      "A handful of Lesser Sunda islands: Komodo, Rinca, Flores, and nearby islets. Wallacea is the clue; Borneo and Java are too wet or too far west.",
  },
  "galapagos-tortoise": {
    family: "Testudinidae",
    order: "Testudines",
    biome: "Galápagos volcanic islands",
    climate: "Equatorial oceanic, dry lowlands to misty highlands",
    fieldCues:
      "The Galápagos archipelago on the equator, west of Ecuador. Mainland South America has other tortoises; these giants are island endemics.",
  },
  "marine-iguana": {
    family: "Iguanidae",
    order: "Squamata",
    biome: "Galápagos lava shores",
    climate: "Equatorial marine, cool upwelling",
    fieldCues:
      "Galápagos rocky coasts only. The cold Humboldt-influenced water around those islands is the feeding ground; mainland beaches are the wrong ocean.",
  },
  tuatara: {
    family: "Sphenodontidae",
    order: "Rhynchocephalia",
    biome: "New Zealand offshore island refuges",
    climate: "Cool oceanic",
    fieldCues:
      "Predator-free islands around New Zealand, including Cook Strait and northern islets. Mainland forests once held them; introduced mammals emptied those ranges.",
  },
  axolotl: {
    family: "Ambystomatidae",
    order: "Urodela",
    biome: "Xochimilco canals, Valley of Mexico",
    climate: "High-elevation subtropical highland",
    fieldCues:
      "A single lake-canal system in Mexico City's southern valley. If you are not on the Mexican plateau at about 2,200 m, you are not in axolotl water.",
  },
  "saltwater-crocodile": {
    family: "Crocodylidae",
    order: "Crocodilia",
    biome: "Indo-Pacific mangroves and estuaries",
    climate: "Tropical coastal, brackish water",
    fieldCues:
      "Follow mangroves and river mouths from eastern India through Southeast Asia to northern Australia. Inland freshwater specialists and African rivers are different crocodiles.",
  },
  "giant-sequoia": {
    family: "Cupressaceae",
    order: "Cupressales",
    biome: "Sierra Nevada mixed conifer groves",
    climate: "Mediterranean montane, snowy winters",
    fieldCues:
      "A thin west-slope band of California's Sierra Nevada. Coast redwoods hug foggy shores; sequoias sit inland at mid-elevation on granitic soils.",
  },
  "african-baobab": {
    family: "Malvaceae",
    order: "Malvales",
    biome: "African savanna and dry woodland",
    climate: "Seasonal tropical, long dry season",
    fieldCues:
      "Hot, seasonally dry Africa south of the Sahara, plus Madagascar's related species nearby. Rainforest and desert both exclude the classic mainland baobab.",
  },
  welwitschia: {
    family: "Welwitschiaceae",
    order: "Welwitschiales",
    biome: "Namib fog desert",
    climate: "Hyper-arid coastal desert with fog",
    fieldCues:
      "The Namib coast of Namibia and southern Angola. Fog from the cold Benguela Current is the water source; inland Kalahari sand is the wrong desert.",
  },
  rafflesia: {
    family: "Rafflesiaceae",
    order: "Malpighiales",
    biome: "Sundaland rainforest floor",
    climate: "Everwet equatorial",
    fieldCues:
      "Primary rainforest on Sumatra, Borneo, and the Malay Peninsula. The parasite needs Tetrastigma vines in intact forest; open plantations will not do.",
  },
  "blue-whale": {
    family: "Balaenopteridae",
    order: "Artiodactyla",
    biome: "Productive open ocean",
    climate: "Cold to temperate marine, upwelling",
    fieldCues:
      "Follow krill-rich water: California Current, North Atlantic, Chile-Peru, and the Southern Ocean. Shallow tropical shelves are poorer feeding grounds.",
  },
};
