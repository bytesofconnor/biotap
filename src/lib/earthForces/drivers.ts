// Wallacea Wave 5 — Earth Forces drivers (Upgrade #21 / #23)
// Suggested path: src/lib/earthForces/drivers.ts
// Pure, deterministic, no DOM / MapLibre imports.

export type DriverId =
  | "cold-current"
  | "rain-shadow"
  | "deep-trench"
  | "gondwana-relic"
  | "sky-island"
  | "arid-belt"
  | "equatorial-belt"
  | "polar-ice"
  | "temperate-forest";

/** Overlay-only id used by warm-current features in earth-forces.geojson (no reveal badge). */
export type ForceDriverId = DriverId | "warm-current";

export type ForceType = "trench" | "cold_current" | "warm_current" | "uplift";
export type ForceCategory = "trench" | "currents" | "uplift";

export interface DriverMeta {
  id: DriverId;
  label: string;        // badge text
  color: string;        // text + dot color
  tint: string;         // badge fill
  border: string;       // badge border
  blurb: string;        // generic one-liner (used when a species has no curated "why")
  forceTypes: ForceType[]; // which Earth Forces layers explain this driver
  rule: 1 | 2 | 3;      // Bare Planet field-guide rule
}

export const DRIVER_ORDER: DriverId[] = [
  "cold-current", "rain-shadow", "deep-trench", "gondwana-relic",
  "sky-island", "arid-belt", "equatorial-belt", "polar-ice", "temperate-forest",
];

export const DRIVERS: Record<DriverId, DriverMeta> = {
  "cold-current": {
    id: "cold-current", label: "Cold Current", color: "#7dd3fc",
    tint: "rgba(125,211,252,.14)", border: "rgba(125,211,252,.45)",
    blurb: "Cold ocean water keeps this coast cool and full of food.",
    forceTypes: ["cold_current"], rule: 1,
  },
  "rain-shadow": {
    id: "rain-shadow", label: "Rain Shadow", color: "#d9a441",
    tint: "rgba(217,164,65,.14)", border: "rgba(217,164,65,.45)",
    blurb: "Mountains block the rain, leaving dry land on the sheltered side.",
    forceTypes: ["uplift"], rule: 2,
  },
  "deep-trench": {
    id: "deep-trench", label: "Deep Trench", color: "#c4b5fd",
    tint: "rgba(139,124,246,.16)", border: "rgba(240,179,90,.45)",
    blurb: "Wallacea's deep straits stayed flooded even in ice ages, so land animals rarely crossed Wallace's Line.",
    forceTypes: ["trench"], rule: 3,
  },
  "gondwana-relic": {
    id: "gondwana-relic", label: "Gondwana Relic", color: "#e8b64c",
    tint: "rgba(232,182,76,.14)", border: "rgba(232,182,76,.45)",
    blurb: "Ancient southern lands split apart, and life here evolved on its own.",
    forceTypes: [], rule: 3,
  },
  "sky-island": {
    id: "sky-island", label: "Sky Island", color: "#5eead4",
    tint: "rgba(94,234,212,.14)", border: "rgba(94,234,212,.45)",
    blurb: "High mountains are cool islands of habitat surrounded by warmer lowlands.",
    forceTypes: ["uplift"], rule: 2,
  },
  "arid-belt": {
    id: "arid-belt", label: "30° Arid Belt", color: "#e6c68a",
    tint: "rgba(230,198,138,.14)", border: "rgba(230,198,138,.45)",
    blurb: "Sinking dry air near 30° north and south makes the world's great deserts.",
    forceTypes: [], rule: 1,
  },
  "equatorial-belt": {
    id: "equatorial-belt", label: "Equatorial Belt", color: "#4ade80",
    tint: "rgba(74,222,128,.14)", border: "rgba(74,222,128,.45)",
    blurb: "Warm, rising air near the equator brings rain year-round and lush forests.",
    forceTypes: [], rule: 1,
  },
  "polar-ice": {
    id: "polar-ice", label: "Polar Sea Ice", color: "#dbeafe",
    tint: "rgba(219,234,254,.12)", border: "rgba(219,234,254,.40)",
    blurb: "Near the poles, ice and long cold seasons shape who can survive.",
    forceTypes: ["cold_current"], rule: 1,
  },
  "temperate-forest": {
    id: "temperate-forest", label: "Temperate & Boreal", color: "#52b788",
    tint: "rgba(82,183,136,.14)", border: "rgba(82,183,136,.42)",
    blurb: "Woods and northern forests with real seasons: warm summers, cold winters, and a burst of spring growth.",
    forceTypes: [], rule: 1,
  },
};

export function isDriverId(x: unknown): x is DriverId {
  return typeof x === "string" && (DRIVER_ORDER as string[]).includes(x);
}

// ---------------------------------------------------------------------------
// Species input: tolerant of the corpus shapes (rangeGeoJson may be a JSON string or object).
// ---------------------------------------------------------------------------
export interface DriverSpeciesInput {
  id: string;
  commonName?: string;
  realm?: string;
  biome?: string;
  clue?: string;
  fieldNote?: string;
  driverId?: string;          // optional explicit override stored on the species record
  driverWhy?: string;         // optional explicit one-liner
  rangeGeoJson?: unknown;
  range?: unknown;
}

export interface SpeciesDriver {
  driverId: DriverId;
  label: string;
  why: string;                // one-line explanation for the Field Note subtitle / tooltip
  source: "explicit" | "curated" | "inferred";
  meta: DriverMeta;
}

// ---------------------------------------------------------------------------
// Curated primary drivers, keyed by species id. Authoritative for the shipped catalog.
// Covers the original 50, the Wave 4 expansion, and the Wave 5 showcase species.
// Olm stays sky-island. Catalog id marine-iguana is aliased beside galapagos-marine-iguana.
// ---------------------------------------------------------------------------
type Curated = [DriverId, string];

export const CURATED_DRIVERS: Record<string, Curated> = {
  // Original catalog (50)
  "emperor-penguin": ["polar-ice", "Breeds on stable Antarctic fast ice, where chicks can fledge before the ice breaks out."],
  "bald-eagle": ["temperate-forest", "Follows fish-rich rivers, lakes, and coasts through temperate and boreal North America."],
  "northern-cardinal": ["temperate-forest", "Thrives in thickets and woodland edges of the seasonal temperate forests of eastern North America."],
  "harpy-eagle": ["equatorial-belt", "Hunts in the canopy of lowland tropical rainforest from southern Mexico to Amazonia."],
  "resplendent-quetzal": ["sky-island", "Nests in humid montane cloud forest of the Central American highlands."],
  "scarlet-macaw": ["equatorial-belt", "Follows the humid tropical forests of Central and South America."],
  "toco-toucan": ["equatorial-belt", "Lives in tropical forest edges and savanna woodland of South America."],
  "andean-condor": ["sky-island", "Soars along the high Andes, using mountain updrafts above open slopes."],
  "indian-peafowl": ["equatorial-belt", "Lives in tropical and subtropical forests and farmland of the Indian subcontinent."],
  "rhinoceros-hornbill": ["equatorial-belt", "Depends on tall lowland rainforest trees west of Wallace's Line."],
  "superb-lyrebird": ["gondwana-relic", "A ground bird of southeastern Australian forest, from lineages shaped after Gondwana split."],
  kakapo: ["gondwana-relic", "A flightless parrot found only in New Zealand, long isolated after Gondwana broke apart."],
  "blue-footed-booby": ["cold-current", "Nests where cold, upwelling Pacific water keeps fish plentiful around the Galápagos and nearby coasts."],
  "snow-leopard": ["sky-island", "Hunts on cold, broken ridges high in the mountains of Central Asia."],
  "giant-panda": ["sky-island", "Lives in cool bamboo forest on steep mountains of central China."],
  "polar-bear": ["polar-ice", "Hunts seals from Arctic sea ice, which it needs as a platform for travel and feeding."],
  "arctic-fox": ["polar-ice", "Follows the treeless Arctic tundra, caching food through the long polar winter."],
  "grizzly-bear": ["sky-island", "Uses mountain valleys, alpine meadows, and northern forests of western North America."],
  "american-bison": ["rain-shadow", "Grazes the dry interior grasslands that sit in the rain shadow of the Rockies."],
  jaguar: ["equatorial-belt", "Follows rivers and dense cover through the tropical forests of the Americas."],
  capybara: ["equatorial-belt", "Lives beside warm tropical wetlands and rivers of South America."],
  "giant-anteater": ["equatorial-belt", "Forages in tropical savanna and forest edges of Central and South America."],
  "african-bush-elephant": ["equatorial-belt", "Moves through tropical savanna and woodland across sub-Saharan Africa."],
  "mountain-gorilla": ["sky-island", "Lives only in cool montane forest of the Virunga volcanoes and nearby highlands."],
  "ring-tailed-lemur": ["gondwana-relic", "Found only on Madagascar, isolated for tens of millions of years after Gondwana split."],
  "bengal-tiger": ["equatorial-belt", "Hunts in tropical forest, grassland, and mangrove of the Indian subcontinent."],
  "bornean-orangutan": ["equatorial-belt", "Lives in the tropical rainforests of Borneo, west of Wallace's Line."],
  "red-panda": ["sky-island", "Climbs in cool temperate forest on the steep slopes of the eastern Himalaya."],
  "red-kangaroo": ["gondwana-relic", "A marsupial of Australia's dry interior, from lineages shaped after Gondwana split."],
  "tasmanian-devil": ["gondwana-relic", "A marsupial carnivore surviving on Tasmania, isolated after Australia's ancient split."],
  koala: ["gondwana-relic", "An Australian marsupial tied to eucalypt forest after Gondwana's breakup."],
  "galapagos-tortoise": ["cold-current", "Grazes on Galápagos islands cooled and moistened by surrounding ocean currents."],
  "marine-iguana": ["cold-current", "Grazes algae in the cold, nutrient-rich currents that meet at the Galápagos."],
  "saltwater-crocodile": ["equatorial-belt", "Lives in warm tropical estuaries and coasts from India through northern Australia."],
  "giant-sequoia": ["rain-shadow", "Grows on the western Sierra Nevada, where Pacific storms drop snow before the dry interior."],
  "african-baobab": ["arid-belt", "Stores water through the long dry season of Africa's tropical savannas."],
  "blue-whale": ["cold-current", "Follows krill blooms in cold, productive ocean currents around the world."],

  // Wave 4 expansion (50)
  "snowy-owl": ["polar-ice", "Breeds on open Arctic tundra, where summer daylight and lemmings shape its year."],
  "california-condor": ["sky-island", "Soars over rugged canyons and dry mountains of coastal California."],
  "atlantic-puffin": ["cold-current", "Nests where cold North Atlantic water keeps small fish plentiful near the colony."],
  "secretarybird": ["equatorial-belt", "Follows the warm tropical savannas north and south of Africa's rainforests."],
  "shoebill": ["equatorial-belt", "Tied to the great tropical papyrus swamps of central and eastern Africa."],
  "hoatzin": ["equatorial-belt", "Lives in flooded forest along warm tropical rivers of the Amazon and Orinoco."],
  "keel-billed-toucan": ["equatorial-belt", "Eats fruit year-round in the humid tropical lowlands of Central America."],
  "andean-cock-of-the-rock": ["sky-island", "Lives in humid cloud forest on the eastern slopes of the Andes."],
  "kea": ["sky-island", "The world's only alpine parrot lives high in New Zealand's Southern Alps."],
  "greater-bird-of-paradise": ["deep-trench", "Lives on the Australian side of the deep-water divide that stopped Asian mammals."],
  "philippine-eagle": ["deep-trench", "Found only on a few Philippine islands, cut off by deep seas east of Wallace's Line."],
  "himalayan-monal": ["sky-island", "A pheasant of high Himalayan slopes, from oak forest up to alpine meadow."],
  "kagu": ["gondwana-relic", "Evolved on New Caledonia, an ancient fragment of continental crust in the Pacific."],
  "new-caledonian-crow": ["gondwana-relic", "Endemic to New Caledonia, an ancient piece of continent long isolated in the Pacific."],
  "wandering-albatross": ["cold-current", "Rides the windy Southern Ocean currents that circle Antarctica."],
  "snow-petrel": ["polar-ice", "Breeds only in Antarctica, feeding at the edges of pack ice."],
  "pronghorn": ["rain-shadow", "Thrives on dry western prairies and steppe in the rain shadow of the Rockies."],
  "fennec-fox": ["arid-belt", "Lives in the Sahara, part of the dry belt near 30° north."],
  "addax": ["arid-belt", "Wanders the deep Sahara, one of the driest parts of the 30° dry belt."],
  "wild-bactrian-camel": ["rain-shadow", "Survives in cold Central Asian deserts, far from the sea and behind mountain walls."],
  "alpine-ibex": ["sky-island", "A wild goat of steep rocky slopes above the treeline in the Alps."],
  "giant-river-otter": ["equatorial-belt", "Follows the slow, fish-rich rivers of South America's tropical rainforests."],
  "vicuna": ["sky-island", "Lives on the high Andean altiplano, between about 3,200 and 4,800 meters."],
  "spectacled-bear": ["sky-island", "Follows the humid Andean cloud forest and páramo from Venezuela to Bolivia."],
  "fossa": ["gondwana-relic", "Madagascar's top predator evolved in isolation after the island split from other lands."],
  "aye-aye": ["gondwana-relic", "A lemur found only on Madagascar, isolated for tens of millions of years."],
  "gelada": ["sky-island", "Grazes on the cool, high plateaus of the Ethiopian Highlands."],
  "okapi": ["equatorial-belt", "Lives only in the dense tropical rainforest of the northeastern Congo basin."],
  "proboscis-monkey": ["equatorial-belt", "Lives in Borneo's tropical mangroves and swamp forest, west of Wallace's Line."],
  "sunda-pangolin": ["equatorial-belt", "Lives in the tropical forests of mainland and island Southeast Asia."],
  "clouded-leopard": ["equatorial-belt", "Climbs through dense tropical and subtropical forests of Southeast Asia."],
  "babirusa": ["deep-trench", "Lives on Sulawesi, east of Wallace's Line, where most Asian hoofed mammals never reached."],
  "spectral-tarsier": ["deep-trench", "Lives on Sulawesi in Wallacea, surrounded by deep seas that shaped its unusual mix of life."],
  "platypus": ["gondwana-relic", "An egg-laying mammal from an ancient lineage, living in eastern Australia."],
  "hawaiian-monk-seal": ["equatorial-belt", "One of the few seals adapted to warm tropical reefs, isolated in Hawaii."],
  "weddell-seal": ["polar-ice", "Lives farther south than any other mammal, beside Antarctic fast ice."],
  "leopard-seal": ["polar-ice", "Patrols the edges of Antarctic pack ice where penguins enter the water."],
  "gila-monster": ["arid-belt", "Lives in the Sonoran, Mojave, and Chihuahuan deserts near 30° north."],
  "galapagos-marine-iguana": ["cold-current", "Grazes algae in the cold, nutrient-rich currents that meet at the Galápagos."],
  "komodo-dragon": ["deep-trench", "Lives on a few small islands in Wallacea, within the deep-water zone around Wallace's Line."],
  "tuatara": ["gondwana-relic", "The last of an ancient reptile order, surviving on islands off New Zealand."],
  "thorny-devil": ["arid-belt", "Lives in Australia's arid interior, in the dry belt near 30° south."],
  "aldabra-giant-tortoise": ["gondwana-relic", "The last wild giant tortoise of the western Indian Ocean, isolated on Aldabra atoll."],
  "axolotl": ["sky-island", "Native only to high lakes in the Valley of Mexico, on the central Mexican plateau."],
  "narwhal": ["polar-ice", "Lives among Arctic sea ice in the waters of Canada and Greenland."],
  "coconut-crab": ["equatorial-belt", "Lives on warm tropical islands scattered across the Indian and Pacific Oceans."],
  "socotra-dragon-blood-tree": ["gondwana-relic", "Grows only on Socotra, long isolated off the Horn of Africa."],
  "rafflesia": ["equatorial-belt", "A parasite of vines in the equatorial rainforests of Sumatra and Borneo."],
  "antarctic-hair-grass": ["polar-ice", "One of only two flowering plants native to Antarctica."],
  "lord-howe-island-stick-insect": ["gondwana-relic", "A flightless insect endemic to remote Lord Howe Island in the Tasman Sea."],

  // Wave 5 showcase species (13) — matches the driverId shipped on each record in final-13-species.json
  "galapagos-penguin": ["cold-current", "The only penguin that breeds in the tropics, thanks to cold, fish-rich currents at the Galápagos."],
  "maleo": ["deep-trench", "Lives only on Sulawesi, east of Wallace's Line, where deep seas kept Asian and Australasian animals apart."],
  "andean-flamingo": ["sky-island", "Feeds in salty lakes high on the Andean Altiplano, between about 3,500 and 4,500 meters."],
  "oilbird": ["equatorial-belt", "Roosts in caves in the tropical mountains and forests of northern South America."],
  "wrybill": ["gondwana-relic", "Found only in New Zealand, which split from Gondwana long ago and evolved unique birds."],
  "namaqua-sandgrouse": ["arid-belt", "Lives in the dry lands of southwestern Africa, including the Namib and Kalahari."],
  "gemsbok": ["arid-belt", "Roams the dry savannas and deserts of southwestern Africa and can go long stretches without drinking."],
  "lowland-anoa": ["deep-trench", "A small wild buffalo of Sulawesi, east of Wallace's Line and its deep-water barrier."],
  "quokka": ["gondwana-relic", "A small wallaby of southwestern Australia, from the marsupials shaped by Gondwana's breakup."],
  "saiga-antelope": ["rain-shadow", "Lives on the dry Central Asian steppe, far inland and sheltered from moist ocean air."],
  "olm": ["sky-island", "Lives only in isolated flooded caves of the Dinaric Karst along the Adriatic."],
  "welwitschia": ["cold-current", "Gets much of its moisture from fog off the cold Benguela Current along the Namib coast."],
  "puya-raimondii": ["sky-island", "Grows in scattered high-Andean grasslands, mostly between about 3,200 and 4,800 meters."],

  // Wave 6 milestone species
  "bar-tailed-godwit": ["polar-ice", "Breeds on Arctic tundra in Alaska and Siberia, then winters on New Zealand and Australian tidal mudflats."],

  // Wave 13 catalog expansion — driverId values match the verified species records.
  "pallas-cat": ["rain-shadow", "Pallas's cat has a stocky body, dense fur, and ears set low on a flattened face, a shape that suits cold, open, rocky slopes."],
  "przewalskis-horse": ["rain-shadow", "Przewalski's horse is the only living wild horse never domesticated, with a stocky build and a short, upright mane."],
  "corsac-fox": ["rain-shadow", "The corsac fox is a small, sandy-coated fox that lives in burrows and hunts rodents, insects, and birds across open grassland."],
  "goitered-gazelle": ["rain-shadow", "Ranges across the arid and semi-arid lands of Central Asia, from the Caucasus and Iran through Kazakhstan to Mongolia and western China."],
  "argali": ["sky-island", "The argali is the largest wild sheep, and mature rams carry massive spiraling horns."],
  "markhor": ["sky-island", "The markhor is a wild goat whose horns twist into a dramatic corkscrew."],
  "siberian-musk-deer": ["temperate-forest", "The Siberian musk deer grows no antlers; instead, males carry long, saber-like upper canine teeth."],
  "baikal-seal": ["temperate-forest", "The Baikal seal lives only in a deep boreal rift lake and raises its pups on the lake's winter ice."],
  "stellers-sea-eagle": ["cold-current", "Breeds along the coasts and rivers of the Russian Far East and winters mainly on Hokkaido, gathering where salmon run and sea ice concentrates fish."],
  "wolverine": ["temperate-forest", "The wolverine is the largest land-dwelling member of the weasel family, with huge paws that act like snowshoes and jaws strong enough to crush frozen carcasses."],
  "beluga": ["polar-ice", "The beluga is a white, toothed whale with a flexible neck and a rounded forehead, or melon, used in echolocation."],
  "walrus": ["polar-ice", "The walrus uses its tusks to haul out onto ice and its sensitive whiskers to find clams on the seabed."],
  "muskox": ["polar-ice", "The muskox carries a dense underwool beneath long guard hairs and forms defensive rings when wolves approach."],
  "red-crowned-crane": ["temperate-forest", "The red-crowned crane is one of the largest cranes, white with a bare red crown, and it is famous for its leaping courtship dances."],
  "guanaco": ["rain-shadow", "The guanaco is a wild South American camelid and the wild ancestor of the domestic llama."],
  "patagonian-mara": ["rain-shadow", "The Patagonian mara is a large rodent with long legs that runs and bounds like a hare, and pairs often stay together for life."],
  "magellanic-penguin": ["cold-current", "The Magellanic penguin nests in burrows or under bushes and carries two dark bands across its chest."],
  "huemul": ["sky-island", "The huemul is a stocky deer adapted to cold, rugged terrain, and males grow short, forked antlers."],
  "kodkod": ["temperate-forest", "The kodkod, or güiña, is one of the smallest wild cats in the world and is an excellent climber."],
  "southern-right-whale": ["cold-current", "The southern right whale is recognized by the pale, crusty callosities on its head, each with its own pattern."],
  "darwins-rhea": ["rain-shadow", "Darwin's rhea, or lesser rhea, is a flightless bird that runs across open country, and males incubate the eggs."],
  "king-penguin": ["polar-ice", "The king penguin is the second-largest penguin, marked by vivid orange patches on the head and upper breast."],
  "magellanic-woodpecker": ["temperate-forest", "The Magellanic woodpecker is one of the largest woodpeckers, and males have a bright red head with a crest."],
  "pygmy-hippopotamus": ["equatorial-belt", "The pygmy hippopotamus is much smaller than its famous cousin and lives a mostly solitary, nocturnal life in forests."],
  "white-bellied-pangolin": ["equatorial-belt", "The white-bellied pangolin is covered in overlapping keratin scales and uses its long prehensile tail to climb trees in search of ants and termites."],
  "african-grey-parrot": ["equatorial-belt", "The African grey parrot is renowned for its ability to mimic sounds, including human speech."],
  "mandrill": ["equatorial-belt", "The mandrill is the largest monkey, and dominant males develop brilliant blue and red facial coloring."],
  "bongo": ["equatorial-belt", "The bongo is a large forest antelope with a chestnut coat, thin white stripes, and spiraling horns in both sexes."],
  "african-manatee": ["equatorial-belt", "The African manatee is a slow-moving aquatic mammal that grazes on aquatic plants in warm, shallow waters."],
  "iberian-lynx": ["temperate-forest", "The Iberian lynx is a medium-sized cat with black ear tufts, and European rabbits make up most of its diet."],
  "european-bison": ["temperate-forest", "The European bison, or wisent, is the heaviest living land animal in Europe."],
  "barbary-macaque": ["sky-island", "The Barbary macaque is a tailless monkey and the only macaque living wild outside Asia."],
  "mediterranean-monk-seal": ["temperate-forest", "The Mediterranean monk seal is one of the rarest seals and often gives birth in sheltered sea caves."],
  "east-caucasian-tur": ["sky-island", "The eastern tur is a sturdy wild goat with thick, curving horns, at home on steep cliffs and alpine meadows."],
  "gran-canaria-giant-lizard": ["arid-belt", "The Gran Canaria giant lizard lives on dry volcanic slopes and scrub near the subtropical arid belt."],
  "spanish-imperial-eagle": ["temperate-forest", "The Spanish imperial eagle is a large, dark eagle with white patches on its shoulders, and rabbits are among its main prey."],
  "hawaiian-goose": ["sky-island", "The nēnē is a highland endemic of volcanic lava slopes, shrubland, and montane bogs."],
  "satin-bowerbird": ["gondwana-relic", "Male satin bowerbirds are glossy blue-black and build stick bowers decorated with blue objects to attract females."],
  "dugong": ["equatorial-belt", "The dugong is a marine mammal that grazes on seagrass and has a downturned, bristled muzzle for cropping it."],
  "fiji-crested-iguana": ["rain-shadow", "The Fiji crested iguana survives in dry tropical forest on the drier sides of small volcanic islands."],
  "southern-cassowary": ["gondwana-relic", "The southern cassowary is a large flightless bird with a helmet-like casque, and it spreads the seeds of many rainforest fruits."],
  "ocean-sunfish": ["cold-current", "Occurs in temperate and tropical oceans worldwide, feeding largely on jellyfish."],
  "whale-shark": ["equatorial-belt", "Lives in tropical and warm temperate seas worldwide and gathers where food is concentrated."],
  "leatherback-sea-turtle": ["cold-current", "The leatherback is the largest sea turtle, with a flexible, leathery shell, and it feeds mainly on jellyfish."],
  "vaquita": ["cold-current", "The vaquita is the smallest cetacean and the most endangered marine mammal, threatened mainly by entanglement in gillnets."],
  "coelacanth": ["gondwana-relic", "The coelacanth is a living-fossil lobe-finned fish of deep rocky slopes, a lineage older than the breakup of the southern continents."],
  "maned-wolf": ["equatorial-belt", "The maned wolf is a long-legged canid that is not closely related to wolves or foxes, and it eats fruit as well as small animals."],
  "greater-roadrunner": ["arid-belt", "The greater roadrunner is a ground cuckoo that sprints after lizards, snakes, and insects rather than flying much."],
  "hyacinth-macaw": ["equatorial-belt", "The hyacinth macaw is the largest flying parrot, deep cobalt blue with yellow bare skin around its eyes and bill."],
  "humboldt-penguin": ["cold-current", "The Humboldt penguin nests in burrows dug into guano or in rock crevices along arid coasts."],
};

// ---------------------------------------------------------------------------
// Geometry helpers (antimeridian-safe centroid)
// ---------------------------------------------------------------------------
type Pos = number[];

type GeoLike = {
  type?: string;
  features?: Array<{ geometry?: unknown }>;
  geometry?: unknown;
  geometries?: unknown[];
  coordinates?: unknown;
};

function collectPositions(g: unknown, out: Pos[]): void {
  if (!g || typeof g !== "object") return;
  const geo = g as GeoLike;
  if (geo.type === "FeatureCollection") {
    for (const feature of geo.features ?? []) collectPositions(feature.geometry, out);
    return;
  }
  if (geo.type === "Feature") {
    collectPositions(geo.geometry, out);
    return;
  }
  if (geo.type === "GeometryCollection") {
    for (const child of geo.geometries ?? []) collectPositions(child, out);
    return;
  }
  const walk = (coords: unknown) => {
    if (Array.isArray(coords) && typeof coords[0] === "number") out.push(coords as Pos);
    else if (Array.isArray(coords)) coords.forEach(walk);
  };
  walk(geo.coordinates);
}

export interface RangeStats { centroidLon: number; centroidLat: number; minLat: number; maxLat: number; meanAbsLat: number; }

export function rangeStats(rangeGeoJson: unknown): RangeStats | null {
  let g: unknown = rangeGeoJson;
  if (typeof g === "string") {
    try {
      g = JSON.parse(g) as unknown;
    } catch {
      return null;
    }
  }
  const pts: Pos[] = [];
  collectPositions(g, pts);
  const ok = pts.filter((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]));
  if (!ok.length) return null;
  let sx = 0, sy = 0, slat = 0, sabs = 0, minLat = 90, maxLat = -90;
  for (const [lon, lat] of ok) {
    const r = (lon * Math.PI) / 180;
    sx += Math.cos(r); sy += Math.sin(r);   // circular mean: safe for ranges crossing ±180°
    slat += lat; sabs += Math.abs(lat);
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
  }
  const n = ok.length;
  return {
    centroidLon: (Math.atan2(sy / n, sx / n) * 180) / Math.PI,
    centroidLat: slat / n,
    minLat, maxLat,
    meanAbsLat: sabs / n,
  };
}

// ---------------------------------------------------------------------------
// Inference fallback (used only when no explicit or curated driver exists)
// ---------------------------------------------------------------------------
const has = (text: string, words: string[]) => words.some((w) => text.includes(w));

export function inferDriver(species: DriverSpeciesInput): { driverId: DriverId; why: string } {
  const biome = (species.biome ?? "").toLowerCase();
  const realm = (species.realm ?? "").toLowerCase();
  const text = [species.commonName, species.clue, species.fieldNote].filter(Boolean).join(" ").toLowerCase();
  const geo = rangeStats(species.rangeGeoJson ?? species.range);
  const absLat = geo ? Math.abs(geo.centroidLat) : null;
  const reach = geo ? Math.max(Math.abs(geo.minLat), Math.abs(geo.maxLat)) : null;

  // 1. Polar ice & tundra (Southern Ocean wanderers like albatrosses belong to the cold currents instead)
  const southernOcean = has(text, ["southern ocean", "dynamic soaring"]);
  if (!southernOcean && (realm.startsWith("antarc") || has(text, ["pack ice", "sea ice", "fast ice", "arctic tundra", "antarctica"]) ||
      (absLat !== null && absLat >= 62) || (biome === "alpine-polar" && reach !== null && reach >= 66.5 && absLat! >= 55))) {
    return { driverId: "polar-ice", why: DRIVERS["polar-ice"].blurb };
  }
  // 2. Cold currents
  if (has(text, ["cold, nutrient", "cold nutrient", "cold water", "cold current", "cold, productive", "humboldt", "benguela", "southern ocean", "cold north atlantic", "upwelling"])) {
    return { driverId: "cold-current", why: DRIVERS["cold-current"].blurb };
  }
  // 3. Deep-water lines
  if (biome === "wallacea-australasia" || has(text, ["wallace", "deep-water", "wallacea"])) {
    return { driverId: "deep-trench", why: DRIVERS["deep-trench"].blurb };
  }
  // 4. Sky islands (checked before Gondwana so New Zealand alpine species read as mountain refuges)
  if (biome === "alpine-polar" || has(text, ["altiplano", "plateau", "high lakes", "above the treeline", "alpine", "cloud forest", "high mountain", "high plateau", "highland"])) {
    return { driverId: "sky-island", why: DRIVERS["sky-island"].blurb };
  }
  // 5. Gondwana relics & ancient island isolates
  if (has(text, ["madagascar", "gondwana", "monotreme", "ancient", "split from other landmasses", "tens of millions of years",
                 "socotra", "aldabra", "new caledonia", "lord howe", "new zealand"])) {
    return { driverId: "gondwana-relic", why: DRIVERS["gondwana-relic"].blurb };
  }
  // 6. Deserts: rain shadow (continental / interior / behind mountains) vs 30° arid belt
  const dryBiome = biome === "desert-rain-shadow";
  if (dryBiome || ((biome === "" || biome === "temperate-boreal") && has(text, ["desert", "arid"]))) {
    if (has(text, ["rain shadow", "central asia", "patagon", "great basin", "steppe", "behind"])) {
      return { driverId: "rain-shadow", why: DRIVERS["rain-shadow"].blurb };
    }
    return { driverId: "arid-belt", why: DRIVERS["arid-belt"].blurb };
  }
  // 6b. Dry interior grasslands in the lee of mountain walls
  if (has(text, ["prairie", "sagebrush", "steppe", "grasslands of western"])) {
    return { driverId: "rain-shadow", why: DRIVERS["rain-shadow"].blurb };
  }
  // 7. Tropical belt
  if (biome === "rainforest-canopy" || has(text, ["rainforest", "tropical"]) || (absLat !== null && absLat <= 20)) {
    return { driverId: "equatorial-belt", why: DRIVERS["equatorial-belt"].blurb };
  }
  // 8. Island endemics not caught above
  if (biome === "island-endemic") {
    return absLat !== null && absLat <= 25
      ? { driverId: "equatorial-belt", why: DRIVERS["equatorial-belt"].blurb }
      : { driverId: "gondwana-relic", why: DRIVERS["gondwana-relic"].blurb };
  }
  // 9. Latitude bands as the last resort. Mid-latitude leftovers are temperate, never equatorial.
  if (absLat !== null && absLat >= 55) return { driverId: "polar-ice", why: DRIVERS["polar-ice"].blurb };
  if (absLat !== null && absLat > 28) return { driverId: "temperate-forest", why: DRIVERS["temperate-forest"].blurb };
  if (absLat !== null && absLat >= 22 && absLat <= 28) return { driverId: "arid-belt", why: DRIVERS["arid-belt"].blurb };
  return { driverId: "equatorial-belt", why: DRIVERS["equatorial-belt"].blurb };
}

/** Primary driver for any species: explicit record field → curated map → inference. Never returns null. */
export function getSpeciesDriver(species: DriverSpeciesInput): SpeciesDriver {
  let driverId: DriverId;
  let why: string;
  let source: SpeciesDriver["source"];
  const curated = CURATED_DRIVERS[species.id];
  if (isDriverId(species.driverId)) {
    driverId = species.driverId;
    why = species.driverWhy ?? curated?.[1] ?? DRIVERS[driverId].blurb;
    source = "explicit";
  } else if (curated) {
    [driverId, why] = curated;
    source = "curated";
  } else {
    ({ driverId, why } = inferDriver(species));
    source = "inferred";
  }
  const meta = DRIVERS[driverId];
  return { driverId, label: meta.label, why, source, meta };
}

// ---------------------------------------------------------------------------
// Earth Forces lens helpers (Upgrade #22 / #23)
// ---------------------------------------------------------------------------

/** Which overlay category best explains a driver (null = no overlay highlights it). */
export function forceCategoryForDriver(driverId: DriverId): ForceCategory | null {
  switch (driverId) {
    case "deep-trench": return "trench";
    case "cold-current":
    case "polar-ice": return "currents";
    case "sky-island":
    case "rain-shadow": return "uplift";
    default: return null; // gondwana-relic, arid-belt, equatorial-belt: show all, dimmed equally
  }
}

export function forceTypesForCategory(cat: ForceCategory | "all"): ForceType[] {
  if (cat === "trench") return ["trench"];
  if (cat === "currents") return ["cold_current", "warm_current"];
  if (cat === "uplift") return ["uplift"];
  return ["trench", "cold_current", "warm_current", "uplift"];
}

/** Field Atlas filter + Earth Forces pack membership. */
export function filterSpeciesByDriver<T extends DriverSpeciesInput>(species: T[], driver: DriverId | "all"): T[] {
  if (driver === "all") return species.slice();
  return species.filter((s) => getSpeciesDriver(s).driverId === driver);
}

/** Drivers featured in Practice Pack #7 "Earth Forces". */
export const EARTH_FORCES_PACK_DRIVERS: DriverId[] = ["cold-current", "rain-shadow", "deep-trench", "gondwana-relic", "sky-island"];

export function earthForcesPackPool<T extends DriverSpeciesInput>(species: T[]): T[] {
  return species.filter((s) => EARTH_FORCES_PACK_DRIVERS.includes(getSpeciesDriver(s).driverId));
}

export function speciesToDriverInput(species: {
  id: string;
  commonName?: string;
  realm?: string;
  biomeCue?: string;
  fieldHook?: string;
  driverId?: string;
  range?: unknown;
  fieldNote?: string | { body?: string; biome?: string; climate?: string };
}): DriverSpeciesInput {
  const note = species.fieldNote;
  const fieldNote =
    typeof note === "string"
      ? note
      : [note?.body, note?.biome, note?.climate].filter(Boolean).join(" ");
  return {
    id: species.id,
    commonName: species.commonName,
    realm: species.realm,
    biome: typeof note === "object" ? note?.biome : species.biomeCue,
    clue: species.fieldHook,
    fieldNote,
    driverId: species.driverId,
    rangeGeoJson: species.range,
    range: species.range,
  };
}

export function driverForSpecies(species: Parameters<typeof speciesToDriverInput>[0]) {
  return getSpeciesDriver(speciesToDriverInput(species));
}
