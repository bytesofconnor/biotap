export type SpecimenModelRecord = {
  speciesId: string;
  file: string;
  bytes: number;
};

/** Exact-species Meshopt+WebP models. Unmatched GLBs stay unwired. See /models/ATTRIBUTION.md for licenses. */
export const SPECIMEN_MODELS: Record<string, SpecimenModelRecord> = {
  "snow-leopard": { speciesId: "snow-leopard", file: "snow-leopard.b5bf423f.glb", bytes: 351940 },
  "arctic-fox": { speciesId: "arctic-fox", file: "arctic-fox.4b671ab5.glb", bytes: 548756 },
  capybara: { speciesId: "capybara", file: "capybara.2c89541f.glb", bytes: 490700 },
  "bald-eagle": { speciesId: "bald-eagle", file: "bald-eagle.feee6331.glb", bytes: 416436 },
  "emperor-penguin": { speciesId: "emperor-penguin", file: "emperor-penguin.4c4424ba.glb", bytes: 237444 },
  axolotl: { speciesId: "axolotl", file: "axolotl.fd6ef3be.glb", bytes: 268312 },
  "red-panda": { speciesId: "red-panda", file: "red-panda.2b42cbf9.glb", bytes: 296148 },
  "giant-panda": { speciesId: "giant-panda", file: "giant-panda.0fc9f46c.glb", bytes: 228788 },
  "polar-bear": { speciesId: "polar-bear", file: "polar-bear.9b309e89.glb", bytes: 333832 },
  "bengal-tiger": { speciesId: "bengal-tiger", file: "bengal-tiger.08be28c3.glb", bytes: 290584 },
  "african-bush-elephant": { speciesId: "african-bush-elephant", file: "african-bush-elephant.609983a9.glb", bytes: 242788 },
  "mountain-gorilla": { speciesId: "mountain-gorilla", file: "mountain-gorilla.562b14c1.glb", bytes: 250844 },
  "red-kangaroo": { speciesId: "red-kangaroo", file: "red-kangaroo.b73002e2.glb", bytes: 298480 },
  "scarlet-macaw": { speciesId: "scarlet-macaw", file: "scarlet-macaw.913ac18e.glb", bytes: 304852 },
  "snowy-owl": { speciesId: "snowy-owl", file: "snowy-owl.1da3d300.glb", bytes: 290608 },
  "grizzly-bear": { speciesId: "grizzly-bear", file: "grizzly-bear.ea8548ca.glb", bytes: 319320 },
  jaguar: { speciesId: "jaguar", file: "jaguar.134bf2f9.glb", bytes: 296516 },
  "saltwater-crocodile": { speciesId: "saltwater-crocodile", file: "saltwater-crocodile.829e5bd6.glb", bytes: 335492 },
  addax: { speciesId: "addax", file: "addax.931ccc0f.glb", bytes: 198264 },
  "american-bison": { speciesId: "american-bison", file: "american-bison.073c9ddc.glb", bytes: 153344 },
  argali: { speciesId: "argali", file: "argali.e0f6e9a0.glb", bytes: 212316 },
  "atlantic-puffin": { speciesId: "atlantic-puffin", file: "atlantic-puffin.e79b052c.glb", bytes: 180700 },
  "aye-aye": { speciesId: "aye-aye", file: "aye-aye.9c2643f2.glb", bytes: 225780 },
  beluga: { speciesId: "beluga", file: "beluga.9dff240e.glb", bytes: 148244 },
  bongo: { speciesId: "bongo", file: "bongo.c23ccb04.glb", bytes: 203456 },
  coelacanth: { speciesId: "coelacanth", file: "coelacanth.86d86ffc.glb", bytes: 196416 },
  gelada: { speciesId: "gelada", file: "gelada.6475ab09.glb", bytes: 191880 },
  gemsbok: { speciesId: "gemsbok", file: "gemsbok.162eed7a.glb", bytes: 219720 },
  "giant-anteater": { speciesId: "giant-anteater", file: "giant-anteater.235a2824.glb", bytes: 307100 },
  "giant-river-otter": { speciesId: "giant-river-otter", file: "giant-river-otter.4be57758.glb", bytes: 170104 },
  "greater-roadrunner": { speciesId: "greater-roadrunner", file: "greater-roadrunner.3d293dcc.glb", bytes: 282320 },
  guanaco: { speciesId: "guanaco", file: "guanaco.4197272b.glb", bytes: 254644 },
  "harpy-eagle": { speciesId: "harpy-eagle", file: "harpy-eagle.97bc9e59.glb", bytes: 291992 },
  "iberian-lynx": { speciesId: "iberian-lynx", file: "iberian-lynx.940a02b0.glb", bytes: 243124 },
  "king-penguin": { speciesId: "king-penguin", file: "king-penguin.2252f253.glb", bytes: 169556 },
  koala: { speciesId: "koala", file: "koala.e236f837.glb", bytes: 220248 },
  "komodo-dragon": { speciesId: "komodo-dragon", file: "komodo-dragon.82268975.glb", bytes: 399508 },
  "leatherback-sea-turtle": { speciesId: "leatherback-sea-turtle", file: "leatherback-sea-turtle.ae98bf38.glb", bytes: 255256 },
  "leopard-seal": { speciesId: "leopard-seal", file: "leopard-seal.1bef3059.glb", bytes: 172868 },
  "magellanic-penguin": { speciesId: "magellanic-penguin", file: "magellanic-penguin.e0155336.glb", bytes: 175500 },
  mandrill: { speciesId: "mandrill", file: "mandrill.796ca0c7.glb", bytes: 185052 },
  "marine-iguana": { speciesId: "marine-iguana", file: "marine-iguana.05274db5.glb", bytes: 388204 },
  markhor: { speciesId: "markhor", file: "markhor.20c470e3.glb", bytes: 272072 },
  muskox: { speciesId: "muskox", file: "muskox.8a460dd2.glb", bytes: 283616 },
  narwhal: { speciesId: "narwhal", file: "narwhal.906bb582.glb", bytes: 188452 },
  "northern-cardinal": { speciesId: "northern-cardinal", file: "northern-cardinal.4a8c0867.glb", bytes: 214080 },
  okapi: { speciesId: "okapi", file: "okapi.6cd13adc.glb", bytes: 209416 },
  "pallas-cat": { speciesId: "pallas-cat", file: "pallas-cat.e2f184fa.glb", bytes: 205360 },
  platypus: { speciesId: "platypus", file: "platypus.5b0cc698.glb", bytes: 227652 },
  "proboscis-monkey": { speciesId: "proboscis-monkey", file: "proboscis-monkey.2542cdee.glb", bytes: 232876 },
  "przewalskis-horse": { speciesId: "przewalskis-horse", file: "przewalskis-horse.7e68948d.glb", bytes: 183220 },
  "pygmy-hippopotamus": { speciesId: "pygmy-hippopotamus", file: "pygmy-hippopotamus.d769ad92.glb", bytes: 171432 },
  quokka: { speciesId: "quokka", file: "quokka.7f83fb18.glb", bytes: 250820 },
  "ring-tailed-lemur": { speciesId: "ring-tailed-lemur", file: "ring-tailed-lemur.498a3077.glb", bytes: 216336 },
  shoebill: { speciesId: "shoebill", file: "shoebill.48c79813.glb", bytes: 231356 },
  "socotra-dragon-blood-tree": { speciesId: "socotra-dragon-blood-tree", file: "socotra-dragon-blood-tree.5375425b.glb", bytes: 259520 },
  "southern-cassowary": { speciesId: "southern-cassowary", file: "southern-cassowary.cda5b061.glb", bytes: 248708 },
  "spectacled-bear": { speciesId: "spectacled-bear", file: "spectacled-bear.0ca47d2c.glb", bytes: 170620 },
  "tasmanian-devil": { speciesId: "tasmanian-devil", file: "tasmanian-devil.196bf5ab.glb", bytes: 183500 },
  "thorny-devil": { speciesId: "thorny-devil", file: "thorny-devil.e564e049.glb", bytes: 453168 },
  "toco-toucan": { speciesId: "toco-toucan", file: "toco-toucan.ed221aed.glb", bytes: 184384 },
  vicuna: { speciesId: "vicuna", file: "vicuna.cec6aa27.glb", bytes: 186324 },
  walrus: { speciesId: "walrus", file: "walrus.51bfda8d.glb", bytes: 183436 },
  "wandering-albatross": { speciesId: "wandering-albatross", file: "wandering-albatross.6e2fba09.glb", bytes: 202404 },
  "wild-bactrian-camel": { speciesId: "wild-bactrian-camel", file: "wild-bactrian-camel.fb8c3593.glb", bytes: 270900 },
  wolverine: { speciesId: "wolverine", file: "wolverine.b18d940b.glb", bytes: 183816 },
  "whale-shark": { speciesId: "whale-shark", file: "whale-shark.da9bf331.glb", bytes: 364236 },
  "african-grey-parrot": { speciesId: "african-grey-parrot", file: "african-grey-parrot.c8e63df4.glb", bytes: 351956 },
  "clouded-leopard": { speciesId: "clouded-leopard", file: "clouded-leopard.1f2a0b1c.glb", bytes: 471092 },
  "maned-wolf": { speciesId: "maned-wolf", file: "maned-wolf.91f342f2.glb", bytes: 256304 },
  "fennec-fox": { speciesId: "fennec-fox", file: "fennec-fox.3c825b77.glb", bytes: 342512 },
  "keel-billed-toucan": { speciesId: "keel-billed-toucan", file: "keel-billed-toucan.b3678a5a.glb", bytes: 443076 },
  "andean-condor": { speciesId: "andean-condor", file: "andean-condor.add434a5.glb", bytes: 386916 },
  "blue-footed-booby": { speciesId: "blue-footed-booby", file: "blue-footed-booby.7c48d96e.glb", bytes: 449380 },
  "indian-peafowl": { speciesId: "indian-peafowl", file: "indian-peafowl.243747c4.glb", bytes: 582996 },
  kea: { speciesId: "kea", file: "kea.b425f5b3.glb", bytes: 368476 },
  "resplendent-quetzal": { speciesId: "resplendent-quetzal", file: "resplendent-quetzal.372573dc.glb", bytes: 413196 },
  "rhinoceros-hornbill": { speciesId: "rhinoceros-hornbill", file: "rhinoceros-hornbill.177369bd.glb", bytes: 325288 },
  secretarybird: { speciesId: "secretarybird", file: "secretarybird.19122c14.glb", bytes: 355688 },
  "superb-lyrebird": { speciesId: "superb-lyrebird", file: "superb-lyrebird.3f5a3eb0.glb", bytes: 429956 },
  "bornean-orangutan": { speciesId: "bornean-orangutan", file: "bornean-orangutan.fdc01025.glb", bytes: 412028 },
  "california-condor": { speciesId: "california-condor", file: "california-condor.0f459804.glb", bytes: 683696 },
  "galapagos-tortoise": { speciesId: "galapagos-tortoise", file: "galapagos-tortoise.c6a9f635.glb", bytes: 474076 },
  tuatara: { speciesId: "tuatara", file: "tuatara.8fc01460.glb", bytes: 430212 },
};

/** Models eagerly precached on service-worker install (keep this small). */
export const SPECIMEN_INSTALL_MODEL_IDS = [
  "snow-leopard",
  "arctic-fox",
  "capybara",
  "bald-eagle",
] as const;

export const SPECIMEN_MODEL_IDS = Object.keys(SPECIMEN_MODELS);

export function specimenModelUrl(speciesId: string): string | undefined {
  const record = SPECIMEN_MODELS[speciesId];
  return record ? `/models/${record.file}` : undefined;
}

export function specimenPreviewQueue(startId?: string): string[] {
  const ids = SPECIMEN_MODEL_IDS.filter((id) => SPECIMEN_MODELS[id]);
  if (!startId || !ids.includes(startId)) return ids;
  return [startId, ...ids.filter((id) => id !== startId)];
}
