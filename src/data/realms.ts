import type { BiogeographicRealm, RangeGeoJSON } from "@/domain/types";

export type RealmDefinition = {
  realm: BiogeographicRealm;
  range: RangeGeoJSON;
  blurb: string;
};

function polygon(ring: Array<[number, number]>): RangeGeoJSON {
  const closed = [...ring];
  const first = closed[0];
  const last = closed[closed.length - 1];
  if (!first || !last) {
    throw new Error("Realm ring is empty");
  }
  if (first[0] !== last[0] || first[1] !== last[1]) {
    closed.push([first[0], first[1]]);
  }
  return { type: "Polygon", coordinates: [closed] };
}

function multi(rings: Array<Array<[number, number]>>): RangeGeoJSON {
  return {
    type: "MultiPolygon",
    coordinates: rings.map((ring) => {
      const geom = polygon(ring);
      if (geom.type !== "Polygon") {
        throw new Error("Expected polygon");
      }
      return geom.coordinates;
    }),
  };
}

export const REALM_DEFINITIONS: RealmDefinition[] = [
  {
    realm: "Antarctic",
    blurb: "Ice, polar desert, and the Southern Ocean fringe.",
    range: multi([
      [
        [-180, -60],
        [0, -60],
        [0, -90],
        [-180, -90],
        [-180, -60],
      ],
      [
        [0, -60],
        [180, -60],
        [180, -90],
        [0, -90],
        [0, -60],
      ],
    ]),
  },
  {
    realm: "Oceanic",
    blurb: "Open-ocean animals such as the Blue Whale, Ocean Sunfish, and Leatherback Sea Turtle, plus remote Pacific islands.",
    range: multi([
      [
        [-161, 23],
        [-154, 23],
        [-154, 18],
        [-161, 18],
        [-161, 23],
      ],
      [
        [170, -12],
        [-170, -12],
        [-170, -22],
        [170, -22],
        [170, -12],
      ],
      [
        [130, 12],
        [150, 12],
        [150, -2],
        [130, -2],
        [130, 12],
      ],
      [
        [-93, 1.8],
        [-89, 1.8],
        [-89, -1.6],
        [-93, -1.6],
        [-93, 1.8],
      ],
    ]),
  },
  {
    realm: "Australasian",
    blurb: "Australia, New Guinea, Wallacea, and New Zealand.",
    range: multi([
      [
        [113, -10],
        [154, -10],
        [154, -44],
        [113, -44],
        [113, -10],
      ],
      [
        [130, 0],
        [151, 0],
        [151, -11],
        [130, -11],
        [130, 0],
      ],
      [
        [166, -34],
        [179, -34],
        [179, -48],
        [166, -48],
        [166, -34],
      ],
      [
        [115, -8],
        [128, -8],
        [128, -11],
        [115, -11],
        [115, -8],
      ],
    ]),
  },
  {
    realm: "Indomalayan",
    blurb: "South and Southeast Asia west of the Wallace Line.",
    range: polygon([
      [61, 35],
      [78, 36],
      [97, 29],
      [109, 23],
      [120, 18],
      [120, 5],
      [109, -8],
      [95, -6],
      [80, 6],
      [72, 8],
      [66, 23],
      [61, 25],
      [61, 35],
    ]),
  },
  {
    realm: "Afrotropical",
    blurb: "Sub-Saharan Africa, Madagascar, and the southern Arabian fringe.",
    range: multi([
      [
        [-18, 20],
        [12, 23],
        [32, 31],
        [43, 12],
        [51, 12],
        [51, -12],
        [40, -35],
        [18, -35],
        [12, -17],
        [8, 4],
        [-8, 5],
        [-17, 14],
        [-18, 20],
      ],
      [
        [43, -12],
        [51, -12],
        [51, -26],
        [43, -26],
        [43, -12],
      ],
    ]),
  },
  {
    realm: "Neotropical",
    blurb: "Central and South America, the Caribbean, and tropical Mexico.",
    range: polygon([
      [-118, 32],
      [-80, 32],
      [-60, 18],
      [-34, -5],
      [-35, -23],
      [-48, -55],
      [-68, -56],
      [-75, -47],
      [-81, -5],
      [-79, 8],
      [-92, 14],
      [-105, 20],
      [-118, 28],
      [-118, 32],
    ]),
  },
  {
    realm: "Nearctic",
    blurb: "North America from the Mexican plateau to the high Arctic.",
    range: polygon([
      [-168, 72],
      [-140, 70],
      [-95, 74],
      [-60, 60],
      [-52, 47],
      [-67, 44],
      [-80, 25],
      [-97, 18],
      [-117, 32],
      [-125, 40],
      [-130, 54],
      [-153, 58],
      [-168, 65],
      [-168, 72],
    ]),
  },
  {
    realm: "Palearctic",
    blurb: "Europe, North Africa, and Asia north of the Himalayan barrier.",
    range: polygon([
      [-25, 36],
      [-10, 36],
      [10, 37],
      [32, 31],
      [43, 37],
      [60, 42],
      [80, 45],
      [110, 42],
      [140, 46],
      [145, 60],
      [180, 70],
      [180, 78],
      [100, 78],
      [40, 72],
      [20, 71],
      [-10, 64],
      [-25, 66],
      [-25, 36],
    ]),
  },
];

export const REALM_LOOKUP = REALM_DEFINITIONS.map(({ realm, range }) => ({ realm, range }));
