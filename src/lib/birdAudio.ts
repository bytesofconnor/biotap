import { playbackCandidates } from "@/data/verifiedBirdAudio";
import { getAudioContext, isMuted, readyAudio, unlockAudioFromGesture } from "@/lib/audio";

export type BirdCallType =
  | "whistle"
  | "trill"
  | "hoot"
  | "chatter"
  | "caw"
  | "wail"
  | "boom"
  | "trumpet"
  | "laugh"
  | "rattle"
  | "mimic";

export type BirdCallProfile = {
  id: string;
  callType: BirdCallType;
  baseHz: number;
  contour: number[];
  syllables: number;
  cadenceMs: number;
  harmonics: number[];
  fmDepth: number;
  vibratoHz: number;
  vibratoDepth: number;
  gain: number;
  family?: string;
};

export const CLIP_READY_TIMEOUT_MS = 3500;
export const MAX_CALL_DURATION_MS = 5000;
export const MAX_CLIP_DURATION_MS = 25000;

const PROFILES: Record<string, BirdCallProfile> = {
  "northern-cardinal": profile("northern-cardinal", "whistle", 3200, [1, 0.92, 0.78, 0.7], 4, 280, [1, 0.35], 0.04, 6, 0.03, 0.42, "Cardinalidae"),
  "great-horned-owl": profile("great-horned-owl", "hoot", 280, [1, 1, 0.96, 1, 0.94], 5, 620, [1, 0.4, 0.18], 0.02, 2, 0.04, 0.5, "Strigidae"),
  "common-loon": profile("common-loon", "wail", 780, [0.7, 1.15, 1.35, 0.85], 3, 780, [1, 0.28], 0.08, 4, 0.12, 0.46, "Gaviidae"),
  "bald-eagle": profile("bald-eagle", "chatter", 2400, [1, 1.08, 0.96, 1.12, 0.9], 6, 160, [1, 0.45], 0.12, 9, 0.05, 0.4, "Accipitridae"),
  "superb-lyrebird": profile("superb-lyrebird", "mimic", 1400, [0.8, 1.4, 0.6, 1.7, 1.1, 0.9], 8, 210, [1, 0.5, 0.22], 0.18, 7, 0.08, 0.44, "Menuridae"),
  kakapo: profile("kakapo", "boom", 92, [1, 0.92, 1.04], 4, 540, [1, 0.55, 0.3], 0.06, 1.4, 0.08, 0.55, "Strigopidae"),
  "emperor-penguin": profile("emperor-penguin", "trumpet", 420, [0.85, 1.2, 1.05, 0.9], 4, 460, [1, 0.6, 0.25], 0.1, 3, 0.06, 0.48, "Spheniscidae"),
  "common-raven": profile("common-raven", "caw", 380, [1, 0.82, 1.05], 4, 340, [1, 0.5, 0.2], 0.14, 3, 0.04, 0.5, "Corvidae"),
  "black-capped-chickadee": profile("black-capped-chickadee", "whistle", 4100, [1.2, 0.72], 2, 420, [1, 0.25], 0.03, 5, 0.02, 0.38, "Paridae"),
  "mourning-dove": profile("mourning-dove", "hoot", 360, [0.9, 1.05, 0.88, 1], 4, 500, [1, 0.3], 0.02, 2.2, 0.05, 0.4, "Columbidae"),
  "barred-owl": profile("barred-owl", "hoot", 310, [1, 0.98, 1.2, 0.7], 5, 480, [1, 0.35], 0.03, 2, 0.05, 0.48, "Strigidae"),
  "wood-thrush": profile("wood-thrush", "whistle", 2100, [1, 1.25, 0.9, 1.4], 5, 300, [1, 0.4, 0.15], 0.05, 5.5, 0.04, 0.4, "Turdidae"),
  "laughing-kookaburra": profile("laughing-kookaburra", "laugh", 680, [1, 1.15, 0.85, 1.2, 0.75], 7, 180, [1, 0.42], 0.16, 8, 0.1, 0.46, "Alcedinidae"),
  "resplendent-quetzal": profile("resplendent-quetzal", "whistle", 1600, [1, 0.86, 1.08], 3, 520, [1, 0.33], 0.04, 4, 0.05, 0.42, "Trogonidae"),
  "eurasian-wren": profile("eurasian-wren", "trill", 5200, [1, 1.05, 0.98, 1.08], 10, 90, [1, 0.3], 0.1, 12, 0.06, 0.36, "Troglodytidae"),
  "red-winged-blackbird": profile("red-winged-blackbird", "trill", 2800, [0.8, 1.3, 0.7], 6, 150, [1, 0.48], 0.2, 10, 0.09, 0.4, "Icteridae"),
  "common-cuckoo": profile("common-cuckoo", "whistle", 620, [1, 0.75], 2, 560, [1, 0.22], 0.02, 3, 0.03, 0.44, "Cuculidae"),
  "sandhill-crane": profile("sandhill-crane", "wail", 540, [0.9, 1.1, 1.25, 0.95], 4, 500, [1, 0.5, 0.2], 0.07, 3.5, 0.1, 0.5, "Gruidae"),
  "eurasian-hoopoe": profile("eurasian-hoopoe", "hoot", 480, [1, 1, 1], 3, 380, [1, 0.28], 0.03, 2.5, 0.03, 0.42, "Upupidae"),
  "snowy-owl": profile("snowy-owl", "hoot", 260, [1, 0.94, 1.02, 0.9], 4, 640, [1, 0.38], 0.02, 1.8, 0.04, 0.5, "Strigidae"),
  "atlantic-puffin": profile("atlantic-puffin", "rattle", 340, [1, 0.9, 1.1, 0.85], 6, 140, [1, 0.4], 0.15, 6, 0.05, 0.4, "Alcidae"),
  "harpy-eagle": profile("harpy-eagle", "wail", 980, [0.8, 1.3, 1.5, 0.9], 4, 420, [1, 0.36], 0.09, 4.5, 0.08, 0.44, "Accipitridae"),
  "scarlet-macaw": profile("scarlet-macaw", "chatter", 1100, [1, 1.2, 0.8, 1.15], 7, 150, [1, 0.5], 0.17, 7, 0.07, 0.46, "Psittacidae"),
  "toco-toucan": profile("toco-toucan", "rattle", 290, [1, 0.88, 1.05], 5, 200, [1, 0.45], 0.12, 4, 0.04, 0.42, "Ramphastidae"),
  "andean-condor": profile("andean-condor", "rattle", 180, [1, 0.8, 1.1], 4, 260, [1, 0.5, 0.2], 0.11, 2, 0.05, 0.4, "Cathartidae"),
  secretarybird: profile("secretarybird", "caw", 450, [1, 0.9, 1.08], 4, 300, [1, 0.4], 0.1, 3, 0.04, 0.42, "Sagittariidae"),
  shoebill: profile("shoebill", "rattle", 160, [1, 1.05, 0.95, 1.1], 8, 110, [1, 0.55], 0.2, 5, 0.04, 0.48, "Balaenicipitidae"),
  "indian-peafowl": profile("indian-peafowl", "wail", 720, [0.75, 1.2, 1.4, 0.8], 4, 540, [1, 0.42], 0.08, 3.8, 0.11, 0.5, "Phasianidae"),
  "rhinoceros-hornbill": profile("rhinoceros-hornbill", "trumpet", 390, [0.9, 1.15, 0.95], 4, 360, [1, 0.48], 0.09, 2.8, 0.05, 0.46, "Bucerotidae"),
  kea: profile("kea", "chatter", 1500, [1, 1.18, 0.86, 1.22], 7, 140, [1, 0.4], 0.14, 8, 0.06, 0.4, "Nestoridae"),
  "wandering-albatross": profile("wandering-albatross", "wail", 500, [0.85, 1.05, 1.2, 0.9], 3, 700, [1, 0.3], 0.05, 2.6, 0.08, 0.44, "Diomedeidae"),
  "blue-footed-booby": profile("blue-footed-booby", "whistle", 1300, [1, 1.1, 0.92], 4, 260, [1, 0.28], 0.06, 5, 0.04, 0.4, "Sulidae"),
  "california-condor": profile("california-condor", "chatter", 180, [1, 0.92, 0.84], 3, 620, [1, 0.4], 0.08, 2, 0.05, 0.5, "Cathartidae"),
  hoatzin: profile("hoatzin", "rattle", 380, [1.1, 0.95, 0.86, 0.8], 8, 120, [1, 0.45], 0.18, 8, 0.06, 0.46, "Opisthocomidae"),
  "keel-billed-toucan": profile("keel-billed-toucan", "chatter", 1500, [0.97, 1.07, 0.93], 10, 155, [1, 0.35, 0.12], 0.14, 6, 0.04, 0.42, "Ramphastidae"),
  "andean-cock-of-the-rock": profile("andean-cock-of-the-rock", "caw", 900, [0.91, 1.28, 0.98], 3, 480, [1, 0.4], 0.1, 4, 0.05, 0.44, "Cotingidae"),
  "greater-bird-of-paradise": profile("greater-bird-of-paradise", "caw", 850, [0.94, 1.15, 1.01], 8, 130, [1, 0.38], 0.12, 5, 0.04, 0.44, "Paradisaeidae"),
  "philippine-eagle": profile("philippine-eagle", "whistle", 1800, [0.83, 1.28, 1.17], 3, 540, [1, 0.2], 0.04, 6, 0.04, 0.42, "Accipitridae"),
  "himalayan-monal": profile("himalayan-monal", "whistle", 2600, [0.96, 1.19, 1.04], 3, 500, [1, 0.15], 0.03, 8, 0.05, 0.4, "Phasianidae"),
  kagu: profile("kagu", "trumpet", 1200, [0.92, 1.25, 1.08], 9, 160, [1, 0.42], 0.11, 7, 0.06, 0.44, "Rhynochetidae"),
  "new-caledonian-crow": profile("new-caledonian-crow", "caw", 700, [0.93, 1.09, 0.97], 3, 360, [1, 0.4], 0.13, 4, 0.05, 0.42, "Corvidae"),
  "snow-petrel": profile("snow-petrel", "chatter", 1100, [1, 0.86], 12, 100, [1, 0.3], 0.16, 9, 0.05, 0.4, "Procellariidae"),
  "galapagos-penguin": profile("galapagos-penguin", "trumpet", 445, [0.9, 1.24, 1.05, 0.88], 4, 505, [1, 0.6, 0.4, 0.25], 0.12, 3.2, 0.08, 0.5, "Spheniscidae"),
  maleo: profile("maleo", "caw", 910, [0.84, 1.38, 0.91], 4, 455, [1, 0.5, 0.3], 0.11, 9, 0.06, 0.48, "Megapodiidae"),
  "andean-flamingo": profile("andean-flamingo", "trumpet", 330, [1, 0.92, 1.04], 6, 365, [1, 0.7, 0.5, 0.35], 0.08, 2.4, 0.05, 0.46, "Phoenicopteridae"),
  oilbird: profile("oilbird", "chatter", 2480, [1, 1.12, 0.78, 1.2], 8, 95, [1, 0.35], 0.2, 11, 0.07, 0.44, "Steatornithidae"),
  wrybill: profile("wrybill", "whistle", 3380, [0.94, 1.09, 0.97], 5, 245, [1, 0.08], 0.03, 6, 0.03, 0.4, "Charadriidae"),
  "namaqua-sandgrouse": profile("namaqua-sandgrouse", "whistle", 1520, [1.1, 0.86, 1.22], 6, 275, [1, 0.25, 0.08], 0.05, 7, 0.04, 0.42, "Pteroclidae"),
  "bar-tailed-godwit": profile("bar-tailed-godwit", "wail", 1680, [0.82, 1.18, 1.32, 0.88], 5, 335, [1, 0.34, 0.12], 0.09, 4.2, 0.09, 0.44, "Scolopacidae"),
  "red-crowned-crane": profile("red-crowned-crane", "whistle", 480, [1, 0.94, 1.06, 0.88], 3, 140, [1, 0.32], 0.06, 3, 0.05, 0.42, "Gruidae"),
  "king-penguin": profile("king-penguin", "trill", 517, [1, 0.94, 1.06, 0.88], 4, 151, [1, 0.32], 0.06, 4, 0.05, 0.42, "Spheniscidae"),
  "magellanic-woodpecker": profile("magellanic-woodpecker", "hoot", 554, [1, 0.94, 1.06, 0.88], 5, 162, [1, 0.32], 0.06, 5, 0.05, 0.42, "Picidae"),
  "african-grey-parrot": profile("african-grey-parrot", "chatter", 591, [1, 0.94, 1.06, 0.88], 6, 173, [1, 0.32], 0.06, 6, 0.05, 0.42, "Psittacidae"),
  "hawaiian-goose": profile("hawaiian-goose", "caw", 628, [1, 0.94, 1.06, 0.88], 7, 184, [1, 0.32], 0.06, 7, 0.05, 0.42, "Anatidae"),
  "satin-bowerbird": profile("satin-bowerbird", "wail", 665, [1, 0.94, 1.06, 0.88], 3, 195, [1, 0.32], 0.06, 8, 0.05, 0.42, "Ptilonorhynchidae"),
  "southern-cassowary": profile("southern-cassowary", "boom", 702, [1, 0.94, 1.06, 0.88], 4, 206, [1, 0.32], 0.06, 3, 0.05, 0.42, "Casuariidae"),
  "greater-roadrunner": profile("greater-roadrunner", "trumpet", 739, [1, 0.94, 1.06, 0.88], 5, 217, [1, 0.32], 0.06, 4, 0.05, 0.42, "Cuculidae"),
  "hyacinth-macaw": profile("hyacinth-macaw", "laugh", 776, [1, 0.94, 1.06, 0.88], 6, 228, [1, 0.32], 0.06, 5, 0.05, 0.42, "Psittacidae"),
  "african-fish-eagle": profile("african-fish-eagle", "rattle", 813, [1, 0.94, 1.06, 0.88], 7, 239, [1, 0.32], 0.06, 6, 0.05, 0.42, "Accipitridae"),
  "american-robin": profile("american-robin", "mimic", 850, [1, 0.94, 1.06, 0.88], 3, 250, [1, 0.32], 0.06, 7, 0.05, 0.42, "Turdidae"),
  "arctic-tern": profile("arctic-tern", "whistle", 887, [1, 0.94, 1.06, 0.88], 4, 261, [1, 0.32], 0.06, 8, 0.05, 0.42, "Laridae"),
  "barn-owl": profile("barn-owl", "trill", 924, [1, 0.94, 1.06, 0.88], 5, 272, [1, 0.32], 0.06, 3, 0.05, 0.42, "Tytonidae"),
  "barn-swallow": profile("barn-swallow", "hoot", 961, [1, 0.94, 1.06, 0.88], 6, 283, [1, 0.32], 0.06, 4, 0.05, 0.42, "Hirundinidae"),
  "belted-kingfisher": profile("belted-kingfisher", "chatter", 998, [1, 0.94, 1.06, 0.88], 7, 294, [1, 0.32], 0.06, 5, 0.05, 0.42, "Alcedinidae"),
  "black-necked-crane": profile("black-necked-crane", "caw", 1035, [1, 0.94, 1.06, 0.88], 3, 305, [1, 0.32], 0.06, 6, 0.05, 0.42, "Gruidae"),
  "blue-jay": profile("blue-jay", "wail", 1072, [1, 0.94, 1.06, 0.88], 4, 316, [1, 0.32], 0.06, 7, 0.05, 0.42, "Corvidae"),
  "california-quail": profile("california-quail", "boom", 1109, [1, 0.94, 1.06, 0.88], 5, 140, [1, 0.32], 0.06, 8, 0.05, 0.42, "Odontophoridae"),
  "canada-goose": profile("canada-goose", "trumpet", 1146, [1, 0.94, 1.06, 0.88], 6, 151, [1, 0.32], 0.06, 3, 0.05, 0.42, "Anatidae"),
  "common-blackbird": profile("common-blackbird", "laugh", 1183, [1, 0.94, 1.06, 0.88], 7, 162, [1, 0.32], 0.06, 4, 0.05, 0.42, "Turdidae"),
  "common-crane": profile("common-crane", "rattle", 1220, [1, 0.94, 1.06, 0.88], 3, 173, [1, 0.32], 0.06, 5, 0.05, 0.42, "Gruidae"),
  "common-kingfisher": profile("common-kingfisher", "mimic", 1257, [1, 0.94, 1.06, 0.88], 4, 184, [1, 0.32], 0.06, 6, 0.05, 0.42, "Alcedinidae"),
  "common-myna": profile("common-myna", "whistle", 1294, [1, 0.94, 1.06, 0.88], 5, 195, [1, 0.32], 0.06, 7, 0.05, 0.42, "Sturnidae"),
  "eurasian-magpie": profile("eurasian-magpie", "trill", 1331, [1, 0.94, 1.06, 0.88], 6, 206, [1, 0.32], 0.06, 8, 0.05, 0.42, "Corvidae"),
  "european-robin": profile("european-robin", "hoot", 1368, [1, 0.94, 1.06, 0.88], 7, 217, [1, 0.32], 0.06, 3, 0.05, 0.42, "Muscicapidae"),
  "galah": profile("galah", "chatter", 1405, [1, 0.94, 1.06, 0.88], 3, 228, [1, 0.32], 0.06, 4, 0.05, 0.42, "Psittacidae"),
  "golden-eagle": profile("golden-eagle", "caw", 1442, [1, 0.94, 1.06, 0.88], 4, 239, [1, 0.32], 0.06, 5, 0.05, 0.42, "Accipitridae"),
  "great-blue-heron": profile("great-blue-heron", "wail", 1479, [1, 0.94, 1.06, 0.88], 5, 250, [1, 0.32], 0.06, 6, 0.05, 0.42, "Ardeidae"),
  "grey-heron": profile("grey-heron", "boom", 1516, [1, 0.94, 1.06, 0.88], 6, 261, [1, 0.32], 0.06, 7, 0.05, 0.42, "Ardeidae"),
  "hamerkop": profile("hamerkop", "trumpet", 1553, [1, 0.94, 1.06, 0.88], 7, 272, [1, 0.32], 0.06, 8, 0.05, 0.42, "Scopidae"),
  "magnificent-frigatebird": profile("magnificent-frigatebird", "laugh", 1590, [1, 0.94, 1.06, 0.88], 3, 283, [1, 0.32], 0.06, 3, 0.05, 0.42, "Fregatidae"),
  "mallard": profile("mallard", "rattle", 1627, [1, 0.94, 1.06, 0.88], 4, 294, [1, 0.32], 0.06, 4, 0.05, 0.42, "Anatidae"),
  "mandarin-duck": profile("mandarin-duck", "mimic", 1664, [1, 0.94, 1.06, 0.88], 5, 305, [1, 0.32], 0.06, 5, 0.05, 0.42, "Anatidae"),
  "northern-gannet": profile("northern-gannet", "whistle", 1701, [1, 0.94, 1.06, 0.88], 6, 316, [1, 0.32], 0.06, 6, 0.05, 0.42, "Sulidae"),
  "oriental-pied-hornbill": profile("oriental-pied-hornbill", "trill", 1738, [1, 0.94, 1.06, 0.88], 7, 140, [1, 0.32], 0.06, 7, 0.05, 0.42, "Bucerotidae"),
  "osprey": profile("osprey", "hoot", 1775, [1, 0.94, 1.06, 0.88], 3, 151, [1, 0.32], 0.06, 8, 0.05, 0.42, "Pandionidae"),
  "peregrine-falcon": profile("peregrine-falcon", "chatter", 1812, [1, 0.94, 1.06, 0.88], 4, 162, [1, 0.32], 0.06, 3, 0.05, 0.42, "Falconidae"),
  "pileated-woodpecker": profile("pileated-woodpecker", "caw", 1849, [1, 0.94, 1.06, 0.88], 5, 173, [1, 0.32], 0.06, 4, 0.05, 0.42, "Picidae"),
  "rainbow-lorikeet": profile("rainbow-lorikeet", "wail", 1886, [1, 0.94, 1.06, 0.88], 6, 184, [1, 0.32], 0.06, 5, 0.05, 0.42, "Psittacidae"),
  "red-junglefowl": profile("red-junglefowl", "boom", 1923, [1, 0.94, 1.06, 0.88], 7, 195, [1, 0.32], 0.06, 6, 0.05, 0.42, "Phasianidae"),
  "red-and-green-macaw": profile("red-and-green-macaw", "trumpet", 1960, [1, 0.94, 1.06, 0.88], 3, 206, [1, 0.32], 0.06, 7, 0.05, 0.42, "Psittacidae"),
  "red-tailed-hawk": profile("red-tailed-hawk", "laugh", 1997, [1, 0.94, 1.06, 0.88], 4, 217, [1, 0.32], 0.06, 8, 0.05, 0.42, "Accipitridae"),
  "ruby-throated-hummingbird": profile("ruby-throated-hummingbird", "rattle", 2034, [1, 0.94, 1.06, 0.88], 5, 228, [1, 0.32], 0.06, 3, 0.05, 0.42, "Trochilidae"),
  "rufous-hornero": profile("rufous-hornero", "mimic", 2071, [1, 0.94, 1.06, 0.88], 6, 239, [1, 0.32], 0.06, 4, 0.05, 0.42, "Furnariidae"),
  "snow-goose": profile("snow-goose", "whistle", 2108, [1, 0.94, 1.06, 0.88], 7, 250, [1, 0.32], 0.06, 5, 0.05, 0.42, "Anatidae"),
  "southern-lapwing": profile("southern-lapwing", "trill", 2145, [1, 0.94, 1.06, 0.88], 3, 261, [1, 0.32], 0.06, 6, 0.05, 0.42, "Charadriidae"),
  "sulphur-crested-cockatoo": profile("sulphur-crested-cockatoo", "hoot", 2182, [1, 0.94, 1.06, 0.88], 4, 272, [1, 0.32], 0.06, 7, 0.05, 0.42, "Psittacidae"),
  "superb-fairywren": profile("superb-fairywren", "chatter", 2219, [1, 0.94, 1.06, 0.88], 5, 283, [1, 0.32], 0.06, 8, 0.05, 0.42, "Maluridae"),
  "superb-starling": profile("superb-starling", "caw", 2256, [1, 0.94, 1.06, 0.88], 6, 294, [1, 0.32], 0.06, 3, 0.05, 0.42, "Sturnidae"),
  "tawny-frogmouth": profile("tawny-frogmouth", "wail", 2293, [1, 0.94, 1.06, 0.88], 7, 305, [1, 0.32], 0.06, 4, 0.05, 0.42, "Podargidae"),
  "wedge-tailed-eagle": profile("wedge-tailed-eagle", "boom", 2330, [1, 0.94, 1.06, 0.88], 3, 316, [1, 0.32], 0.06, 5, 0.05, 0.42, "Accipitridae"),
  "white-stork": profile("white-stork", "trumpet", 2367, [1, 0.94, 1.06, 0.88], 4, 140, [1, 0.32], 0.06, 6, 0.05, 0.42, "Ciconiidae"),
  "wild-turkey": profile("wild-turkey", "laugh", 2404, [1, 0.94, 1.06, 0.88], 5, 151, [1, 0.32], 0.06, 7, 0.05, 0.42, "Phasianidae"),
};

const FAMILY_BASE: Record<string, { callType: BirdCallType; baseHz: number }> = {
  Strigidae: { callType: "hoot", baseHz: 290 },
  Accipitridae: { callType: "chatter", baseHz: 1800 },
  Spheniscidae: { callType: "trumpet", baseHz: 420 },
  Psittacidae: { callType: "chatter", baseHz: 1200 },
  Corvidae: { callType: "caw", baseHz: 400 },
};

function profile(
  id: string,
  callType: BirdCallType,
  baseHz: number,
  contour: number[],
  syllables: number,
  cadenceMs: number,
  harmonics: number[],
  fmDepth: number,
  vibratoHz: number,
  vibratoDepth: number,
  gain: number,
  family?: string,
): BirdCallProfile {
  return {
    id,
    callType,
    baseHz,
    contour,
    syllables,
    cadenceMs,
    harmonics,
    fmDepth,
    vibratoHz,
    vibratoDepth,
    gain: Math.min(0.65, gain),
    family,
  };
}

function hashId(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function profileDurationMs(profileValue: BirdCallProfile): number {
  const syllableMs = Math.max(70, Math.round(profileValue.cadenceMs * 0.72));
  return (profileValue.syllables - 1) * profileValue.cadenceMs + syllableMs;
}

export function listBirdCallProfiles(): BirdCallProfile[] {
  return Object.values(PROFILES);
}

export function getBirdCallProfile(speciesId: string, family?: string): BirdCallProfile {
  const named = PROFILES[speciesId];
  if (named) return named;
  const hash = hashId(speciesId);
  const familyPreset = family ? FAMILY_BASE[family] : undefined;
  const callTypes: BirdCallType[] = ["whistle", "trill", "hoot", "chatter", "caw", "wail", "rattle"];
  const callType = familyPreset?.callType ?? callTypes[hash % callTypes.length] ?? "whistle";
  const baseHz = (familyPreset?.baseHz ?? 700) + (hash % 240) - 80;
  return profile(
    speciesId,
    callType,
    Math.max(90, baseHz),
    [1, 0.92 + ((hash >> 3) % 20) / 100, 1.05, 0.84],
    3 + (hash % 4),
    180 + (hash % 220),
    [1, 0.3 + ((hash >> 5) % 20) / 100],
    0.04 + ((hash >> 7) % 10) / 100,
    2 + (hash % 8),
    0.03 + ((hash >> 9) % 6) / 100,
    0.4,
    family,
  );
}

type PlaybackHandle = {
  stop: () => void;
  source: "clip";
  durationMs: number;
  caption: string | null;
  attributionUrl: string | null;
};

let activeStop: (() => void) | null = null;

export function getBirdAnalyser(): AnalyserNode | null {
  return null;
}

let activeElement: HTMLAudioElement | null = null;

async function playViaWebAudio(audioUrl: string, capMs: number): Promise<{ stop: () => void; durationMs: number }> {
  const audio = (await readyAudio()) ?? unlockAudioFromGesture() ?? getAudioContext();
  if (!audio) throw new Error("Web Audio is unavailable");
  const response = await fetch(audioUrl);
  if (!response.ok) throw new Error("audio clip failed");
  const buffer = await audio.decodeAudioData(await response.arrayBuffer());
  const source = audio.createBufferSource();
  const gain = audio.createGain();
  gain.gain.value = isMuted() ? 0 : 1;
  source.buffer = buffer;
  source.connect(gain);
  gain.connect(audio.destination);
  source.start(0);
  const durationMs = Math.min(capMs, Math.max(250, buffer.duration * 1000));
  const stopAt = window.setTimeout(() => {
    try {
      source.stop();
    } catch {
      // Already stopped.
    }
  }, durationMs);
  return {
    durationMs,
    stop: () => {
      window.clearTimeout(stopAt);
      try {
        source.stop();
      } catch {
        // Already stopped.
      }
    },
  };
}

async function playLocalMp3(
  audioUrl: string,
  capMs: number,
): Promise<{ stop: () => void; durationMs: number }> {
  if (typeof Audio === "undefined") {
    return playViaWebAudio(audioUrl, capMs);
  }

  unlockAudioFromGesture();
  const element = new Audio();
  element.preload = "auto";
  element.setAttribute("playsinline", "true");
  element.setAttribute("webkit-playsinline", "true");
  element.src = audioUrl;
  element.muted = isMuted();
  activeElement = element;

  try {
    await element.play();
  } catch {
    if (activeElement === element) activeElement = null;
    return playViaWebAudio(audioUrl, capMs);
  }

  const naturalMs =
    Number.isFinite(element.duration) && element.duration > 0 ? element.duration * 1000 : Math.min(capMs, 8000);
  const durationMs = Math.min(capMs, naturalMs);
  const stopAt = window.setTimeout(() => {
    element.pause();
  }, durationMs);

  return {
    durationMs,
    stop: () => {
      window.clearTimeout(stopAt);
      element.pause();
      element.currentTime = 0;
      if (activeElement === element) activeElement = null;
    },
  };
}

export async function playBirdsong(speciesId: string): Promise<PlaybackHandle> {
  unlockAudioFromGesture();
  activeStop?.();
  const candidate = playbackCandidates(speciesId)[0];
  if (!candidate || !candidate.url.startsWith("/audio/birds/") || !candidate.url.endsWith(".mp3")) {
    throw new Error(`No verified local MP3 for ${speciesId}`);
  }

  const clip = await playLocalMp3(candidate.url, MAX_CLIP_DURATION_MS);
  activeStop = clip.stop;
  return {
    ...clip,
    source: "clip",
    caption: candidate.creditLine,
    attributionUrl: candidate.attributionUrl,
  };
}

export function stopBirdsong(): void {
  activeStop?.();
  activeStop = null;
  if (activeElement) {
    activeElement.pause();
    activeElement = null;
  }
}

export function syncBirdMute(): void {
  if (activeElement) activeElement.muted = isMuted();
}
