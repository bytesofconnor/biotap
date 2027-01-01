import type { ConnectionsPuzzle } from "@/domain/connections";

function group(
  id: string,
  title: string,
  tier: 1 | 2 | 3,
  insight: string,
  speciesIds: readonly [string, string, string],
) {
  return { id, title, tier, insight, speciesIds };
}

/**
 * Additional 3×3 boards. Each group is one catalog family, so a species fits
 * only one group on its board.
 */
export const CONNECTIONS_EXTRA_PUZZLES: ConnectionsPuzzle[] = [
  {
    id: "family-board-1",
    title: "Family Board 1",
    groups: [
      group("family-board-1-accipitridae", "Hawks and Eagles", 1, "These three species belong to hawks and eagles, the family Accipitridae.", ["bald-eagle","harpy-eagle","philippine-eagle"]),
      group("family-board-1-alcedinidae", "Kingfishers", 2, "These three species belong to kingfishers, the family Alcedinidae.", ["common-kingfisher","laughing-kookaburra","belted-kingfisher"]),
      group("family-board-1-anatidae", "Ducks and Geese", 3, "These three species belong to ducks and geese, the family Anatidae.", ["mallard","mandarin-duck","snow-goose"]),
    ],
  },
  {
    id: "family-board-2",
    title: "Family Board 2",
    groups: [
      group("family-board-2-bovidae", "Cattle, Sheep, and Antelopes", 1, "These three species belong to cattle, sheep, and antelopes, the family Bovidae.", ["alpine-ibex","gemsbok","lowland-anoa"]),
      group("family-board-2-camelidae", "Camels and Their Kin", 2, "These three species belong to camels and their kin, the family Camelidae.", ["wild-bactrian-camel","vicuna","guanaco"]),
      group("family-board-2-canidae", "Dogs, Wolves, and Foxes", 3, "These three species belong to dogs, wolves, and foxes, the family Canidae.", ["african-wild-dog","coyote","gray-wolf"]),
    ],
  },
  {
    id: "family-board-3",
    title: "Family Board 3",
    groups: [
      group("family-board-3-cathartidae", "New World Vultures", 1, "These three species belong to new world vultures, the family Cathartidae.", ["california-condor","king-vulture","andean-condor"]),
      group("family-board-3-cercopithecidae", "Old World Monkeys", 2, "These three species belong to old world monkeys, the family Cercopithecidae.", ["gelada","proboscis-monkey","mandrill"]),
      group("family-board-3-cervidae", "Deer", 3, "These three species belong to deer, the family Cervidae.", ["elk","moose","red-deer"]),
    ],
  },
  {
    id: "family-board-4",
    title: "Family Board 4",
    groups: [
      group("family-board-4-cheloniidae", "Hard-Shelled Sea Turtles", 1, "These three species belong to hard-shelled sea turtles, the family Cheloniidae.", ["green-sea-turtle","hawksbill-sea-turtle","loggerhead-sea-turtle"]),
      group("family-board-4-ciconiidae", "Storks", 2, "These three species belong to storks, the family Ciconiidae.", ["marabou-stork","white-stork","jabiru"]),
      group("family-board-4-corvidae", "Crows and Jays", 3, "These three species belong to crows and jays, the family Corvidae.", ["eurasian-magpie","new-caledonian-crow","blue-jay"]),
    ],
  },
  {
    id: "family-board-5",
    title: "Family Board 5",
    groups: [
      group("family-board-5-crocodylidae", "Crocodiles", 1, "These three species belong to crocodiles, the family Crocodylidae.", ["nile-crocodile","saltwater-crocodile","american-crocodile"]),
      group("family-board-5-delphinidae", "Ocean Dolphins", 2, "These three species belong to ocean dolphins, the family Delphinidae.", ["common-bottlenose-dolphin","orca","short-beaked-common-dolphin"]),
      group("family-board-5-elapidae", "Cobras and Mambas", 3, "These three species belong to cobras and mambas, the family Elapidae.", ["indian-cobra","king-cobra","black-mamba"]),
    ],
  },
  {
    id: "family-board-6",
    title: "Family Board 6",
    groups: [
      group("family-board-6-felidae", "Cats", 1, "These three species belong to cats, the family Felidae.", ["eurasian-lynx","leopard","lion"]),
      group("family-board-6-gruidae", "Cranes", 2, "These three species belong to cranes, the family Gruidae.", ["sarus-crane","red-crowned-crane","black-necked-crane"]),
      group("family-board-6-iguanidae", "Iguanas", 3, "These three species belong to iguanas, the family Iguanidae.", ["marine-iguana","fiji-crested-iguana","green-iguana"]),
    ],
  },
  {
    id: "family-board-7",
    title: "Family Board 7",
    groups: [
      group("family-board-7-macropodidae", "Kangaroos and Wallabies", 1, "These three species belong to kangaroos and wallabies, the family Macropodidae.", ["red-kangaroo","quokka","eastern-grey-kangaroo"]),
      group("family-board-7-mustelidae", "Weasels, Otters, and Badgers", 2, "These three species belong to weasels, otters, and badgers, the family Mustelidae.", ["honey-badger","sea-otter","giant-river-otter"]),
      group("family-board-7-phasianidae", "Pheasants and Turkeys", 3, "These three species belong to pheasants and turkeys, the family Phasianidae.", ["red-junglefowl","wild-turkey","indian-peafowl"]),
    ],
  },
  {
    id: "family-board-8",
    title: "Family Board 8",
    groups: [
      group("family-board-8-phocidae", "True Seals", 1, "These three species belong to true seals, the family Phocidae.", ["mediterranean-monk-seal","hawaiian-monk-seal","weddell-seal"]),
      group("family-board-8-psittacidae", "Parrots", 2, "These three species belong to parrots, the family Psittacidae.", ["african-grey-parrot","hyacinth-macaw","galah"]),
      group("family-board-8-rhinocerotidae", "Rhinoceroses", 3, "These three species belong to rhinoceroses, the family Rhinocerotidae.", ["indian-rhinoceros","white-rhinoceros","black-rhinoceros"]),
    ],
  },
  {
    id: "family-board-9",
    title: "Family Board 9",
    groups: [
      group("family-board-9-spheniscidae", "Penguins", 1, "These three species belong to penguins, the family Spheniscidae.", ["galapagos-penguin","magellanic-penguin","king-penguin"]),
      group("family-board-9-suidae", "Pigs", 2, "These three species belong to pigs, the family Suidae.", ["wild-boar","babirusa","common-warthog"]),
      group("family-board-9-testudinidae", "Tortoises", 3, "These three species belong to tortoises, the family Testudinidae.", ["galapagos-tortoise","aldabra-giant-tortoise","desert-tortoise"]),
    ],
  },
  {
    id: "family-board-10",
    title: "Family Board 10",
    groups: [
      group("family-board-10-ursidae", "Bears", 1, "These three species belong to bears, the family Ursidae.", ["giant-panda","polar-bear","grizzly-bear"]),
      group("family-board-10-accipitridae", "Hawks and Eagles", 2, "These three species belong to hawks and eagles, the family Accipitridae.", ["harpy-eagle","philippine-eagle","stellers-sea-eagle"]),
      group("family-board-10-alcedinidae", "Kingfishers", 3, "These three species belong to kingfishers, the family Alcedinidae.", ["laughing-kookaburra","belted-kingfisher","common-kingfisher"]),
    ],
  },
  {
    id: "family-board-11",
    title: "Family Board 11",
    groups: [
      group("family-board-11-anatidae", "Ducks and Geese", 1, "These three species belong to ducks and geese, the family Anatidae.", ["hawaiian-goose","canada-goose","mallard"]),
      group("family-board-11-bovidae", "Cattle, Sheep, and Antelopes", 2, "These three species belong to cattle, sheep, and antelopes, the family Bovidae.", ["gemsbok","lowland-anoa","saiga-antelope"]),
      group("family-board-11-camelidae", "Camels and Their Kin", 3, "These three species belong to camels and their kin, the family Camelidae.", ["vicuna","guanaco","wild-bactrian-camel"]),
    ],
  },
  {
    id: "family-board-12",
    title: "Family Board 12",
    groups: [
      group("family-board-12-canidae", "Dogs, Wolves, and Foxes", 1, "These three species belong to dogs, wolves, and foxes, the family Canidae.", ["gray-wolf","red-fox","arctic-fox"]),
      group("family-board-12-cathartidae", "New World Vultures", 2, "These three species belong to new world vultures, the family Cathartidae.", ["king-vulture","andean-condor","california-condor"]),
      group("family-board-12-cercopithecidae", "Old World Monkeys", 3, "These three species belong to old world monkeys, the family Cercopithecidae.", ["japanese-macaque","gelada","proboscis-monkey"]),
    ],
  },
  {
    id: "family-board-13",
    title: "Family Board 13",
    groups: [
      group("family-board-13-cervidae", "Deer", 1, "These three species belong to deer, the family Cervidae.", ["white-tailed-deer","huemul","elk"]),
      group("family-board-13-cheloniidae", "Hard-Shelled Sea Turtles", 2, "These three species belong to hard-shelled sea turtles, the family Cheloniidae.", ["hawksbill-sea-turtle","loggerhead-sea-turtle","green-sea-turtle"]),
      group("family-board-13-ciconiidae", "Storks", 3, "These three species belong to storks, the family Ciconiidae.", ["white-stork","jabiru","marabou-stork"]),
    ],
  },
  {
    id: "family-board-14",
    title: "Family Board 14",
    groups: [
      group("family-board-14-corvidae", "Crows and Jays", 1, "These three species belong to crows and jays, the family Corvidae.", ["eurasian-magpie","new-caledonian-crow","blue-jay"]),
      group("family-board-14-crocodylidae", "Crocodiles", 2, "These three species belong to crocodiles, the family Crocodylidae.", ["saltwater-crocodile","american-crocodile","nile-crocodile"]),
      group("family-board-14-delphinidae", "Ocean Dolphins", 3, "These three species belong to ocean dolphins, the family Delphinidae.", ["orca","short-beaked-common-dolphin","common-bottlenose-dolphin"]),
    ],
  },
  {
    id: "family-board-15",
    title: "Family Board 15",
    groups: [
      group("family-board-15-elapidae", "Cobras and Mambas", 1, "These three species belong to cobras and mambas, the family Elapidae.", ["indian-cobra","king-cobra","black-mamba"]),
      group("family-board-15-felidae", "Cats", 2, "These three species belong to cats, the family Felidae.", ["jaguar","bengal-tiger","clouded-leopard"]),
      group("family-board-15-gruidae", "Cranes", 3, "These three species belong to cranes, the family Gruidae.", ["red-crowned-crane","black-necked-crane","common-crane"]),
    ],
  },
  {
    id: "family-board-16",
    title: "Family Board 16",
    groups: [
      group("family-board-16-iguanidae", "Iguanas", 1, "These three species belong to iguanas, the family Iguanidae.", ["marine-iguana","fiji-crested-iguana","green-iguana"]),
      group("family-board-16-macropodidae", "Kangaroos and Wallabies", 2, "These three species belong to kangaroos and wallabies, the family Macropodidae.", ["quokka","eastern-grey-kangaroo","red-kangaroo"]),
      group("family-board-16-mustelidae", "Weasels, Otters, and Badgers", 3, "These three species belong to weasels, otters, and badgers, the family Mustelidae.", ["eurasian-badger","honey-badger","sea-otter"]),
    ],
  },
  {
    id: "family-board-17",
    title: "Family Board 17",
    groups: [
      group("family-board-17-phasianidae", "Pheasants and Turkeys", 1, "These three species belong to pheasants and turkeys, the family Phasianidae.", ["indian-peafowl","himalayan-monal","red-junglefowl"]),
      group("family-board-17-phocidae", "True Seals", 2, "These three species belong to true seals, the family Phocidae.", ["baikal-seal","mediterranean-monk-seal","hawaiian-monk-seal"]),
      group("family-board-17-psittacidae", "Parrots", 3, "These three species belong to parrots, the family Psittacidae.", ["sulphur-crested-cockatoo","scarlet-macaw","african-grey-parrot"]),
    ],
  },
  {
    id: "family-board-18",
    title: "Family Board 18",
    groups: [
      group("family-board-18-rhinocerotidae", "Rhinoceroses", 1, "These three species belong to rhinoceroses, the family Rhinocerotidae.", ["indian-rhinoceros","white-rhinoceros","black-rhinoceros"]),
      group("family-board-18-spheniscidae", "Penguins", 2, "These three species belong to penguins, the family Spheniscidae.", ["emperor-penguin","galapagos-penguin","magellanic-penguin"]),
      group("family-board-18-suidae", "Pigs", 3, "These three species belong to pigs, the family Suidae.", ["babirusa","common-warthog","wild-boar"]),
    ],
  },
  {
    id: "family-board-19",
    title: "Family Board 19",
    groups: [
      group("family-board-19-testudinidae", "Tortoises", 1, "These three species belong to tortoises, the family Testudinidae.", ["galapagos-tortoise","aldabra-giant-tortoise","desert-tortoise"]),
      group("family-board-19-ursidae", "Bears", 2, "These three species belong to bears, the family Ursidae.", ["polar-bear","grizzly-bear","spectacled-bear"]),
      group("family-board-19-accipitridae", "Hawks and Eagles", 3, "These three species belong to hawks and eagles, the family Accipitridae.", ["philippine-eagle","stellers-sea-eagle","spanish-imperial-eagle"]),
    ],
  },
  {
    id: "family-board-20",
    title: "Family Board 20",
    groups: [
      group("family-board-20-alcedinidae", "Kingfishers", 1, "These three species belong to kingfishers, the family Alcedinidae.", ["laughing-kookaburra","belted-kingfisher","common-kingfisher"]),
      group("family-board-20-anatidae", "Ducks and Geese", 2, "These three species belong to ducks and geese, the family Anatidae.", ["snow-goose","hawaiian-goose","canada-goose"]),
      group("family-board-20-bovidae", "Cattle, Sheep, and Antelopes", 3, "These three species belong to cattle, sheep, and antelopes, the family Bovidae.", ["lowland-anoa","saiga-antelope","goitered-gazelle"]),
    ],
  },
  {
    id: "family-board-21",
    title: "Family Board 21",
    groups: [
      group("family-board-21-camelidae", "Camels and Their Kin", 1, "These three species belong to camels and their kin, the family Camelidae.", ["vicuna","guanaco","wild-bactrian-camel"]),
      group("family-board-21-canidae", "Dogs, Wolves, and Foxes", 2, "These three species belong to dogs, wolves, and foxes, the family Canidae.", ["fennec-fox","corsac-fox","maned-wolf"]),
      group("family-board-21-cathartidae", "New World Vultures", 3, "These three species belong to new world vultures, the family Cathartidae.", ["andean-condor","california-condor","king-vulture"]),
    ],
  },
  {
    id: "family-board-22",
    title: "Family Board 22",
    groups: [
      group("family-board-22-cercopithecidae", "Old World Monkeys", 1, "These three species belong to old world monkeys, the family Cercopithecidae.", ["mandrill","barbary-macaque","japanese-macaque"]),
      group("family-board-22-cervidae", "Deer", 2, "These three species belong to deer, the family Cervidae.", ["red-deer","white-tailed-deer","huemul"]),
      group("family-board-22-cheloniidae", "Hard-Shelled Sea Turtles", 3, "These three species belong to hard-shelled sea turtles, the family Cheloniidae.", ["loggerhead-sea-turtle","green-sea-turtle","hawksbill-sea-turtle"]),
    ],
  },
  {
    id: "family-board-23",
    title: "Family Board 23",
    groups: [
      group("family-board-23-ciconiidae", "Storks", 1, "These three species belong to storks, the family Ciconiidae.", ["white-stork","jabiru","marabou-stork"]),
      group("family-board-23-corvidae", "Crows and Jays", 2, "These three species belong to crows and jays, the family Corvidae.", ["new-caledonian-crow","blue-jay","eurasian-magpie"]),
      group("family-board-23-crocodylidae", "Crocodiles", 3, "These three species belong to crocodiles, the family Crocodylidae.", ["american-crocodile","nile-crocodile","saltwater-crocodile"]),
    ],
  },
  {
    id: "family-board-24",
    title: "Family Board 24",
    groups: [
      group("family-board-24-delphinidae", "Ocean Dolphins", 1, "These three species belong to ocean dolphins, the family Delphinidae.", ["orca","short-beaked-common-dolphin","common-bottlenose-dolphin"]),
      group("family-board-24-elapidae", "Cobras and Mambas", 2, "These three species belong to cobras and mambas, the family Elapidae.", ["king-cobra","black-mamba","indian-cobra"]),
      group("family-board-24-felidae", "Cats", 3, "These three species belong to cats, the family Felidae.", ["iberian-lynx","bobcat","cheetah"]),
    ],
  },
  {
    id: "family-board-25",
    title: "Family Board 25",
    groups: [
      group("family-board-25-gruidae", "Cranes", 1, "These three species belong to cranes, the family Gruidae.", ["red-crowned-crane","black-necked-crane","common-crane"]),
      group("family-board-25-iguanidae", "Iguanas", 2, "These three species belong to iguanas, the family Iguanidae.", ["fiji-crested-iguana","green-iguana","marine-iguana"]),
      group("family-board-25-macropodidae", "Kangaroos and Wallabies", 3, "These three species belong to kangaroos and wallabies, the family Macropodidae.", ["eastern-grey-kangaroo","red-kangaroo","quokka"]),
    ],
  },
  {
    id: "family-board-26",
    title: "Family Board 26",
    groups: [
      group("family-board-26-mustelidae", "Weasels, Otters, and Badgers", 1, "These three species belong to weasels, otters, and badgers, the family Mustelidae.", ["giant-river-otter","wolverine","eurasian-badger"]),
      group("family-board-26-phasianidae", "Pheasants and Turkeys", 2, "These three species belong to pheasants and turkeys, the family Phasianidae.", ["wild-turkey","indian-peafowl","himalayan-monal"]),
      group("family-board-26-phocidae", "True Seals", 3, "These three species belong to true seals, the family Phocidae.", ["leopard-seal","baikal-seal","mediterranean-monk-seal"]),
    ],
  },
  {
    id: "family-board-27",
    title: "Family Board 27",
    groups: [
      group("family-board-27-psittacidae", "Parrots", 1, "These three species belong to parrots, the family Psittacidae.", ["galah","rainbow-lorikeet","red-and-green-macaw"]),
      group("family-board-27-rhinocerotidae", "Rhinoceroses", 2, "These three species belong to rhinoceroses, the family Rhinocerotidae.", ["white-rhinoceros","black-rhinoceros","indian-rhinoceros"]),
      group("family-board-27-spheniscidae", "Penguins", 3, "These three species belong to penguins, the family Spheniscidae.", ["humboldt-penguin","emperor-penguin","galapagos-penguin"]),
    ],
  },
  {
    id: "family-board-28",
    title: "Family Board 28",
    groups: [
      group("family-board-28-suidae", "Pigs", 1, "These three species belong to pigs, the family Suidae.", ["babirusa","common-warthog","wild-boar"]),
      group("family-board-28-testudinidae", "Tortoises", 2, "These three species belong to tortoises, the family Testudinidae.", ["aldabra-giant-tortoise","desert-tortoise","galapagos-tortoise"]),
      group("family-board-28-ursidae", "Bears", 3, "These three species belong to bears, the family Ursidae.", ["grizzly-bear","spectacled-bear","american-black-bear"]),
    ],
  },
  {
    id: "family-board-29",
    title: "Family Board 29",
    groups: [
      group("family-board-29-accipitridae", "Hawks and Eagles", 1, "These three species belong to hawks and eagles, the family Accipitridae.", ["philippine-eagle","stellers-sea-eagle","spanish-imperial-eagle"]),
      group("family-board-29-alcedinidae", "Kingfishers", 2, "These three species belong to kingfishers, the family Alcedinidae.", ["belted-kingfisher","common-kingfisher","laughing-kookaburra"]),
      group("family-board-29-anatidae", "Ducks and Geese", 3, "These three species belong to ducks and geese, the family Anatidae.", ["mandarin-duck","snow-goose","hawaiian-goose"]),
    ],
  },
  {
    id: "family-board-30",
    title: "Family Board 30",
    groups: [
      group("family-board-30-bovidae", "Cattle, Sheep, and Antelopes", 1, "These three species belong to cattle, sheep, and antelopes, the family Bovidae.", ["lowland-anoa","saiga-antelope","goitered-gazelle"]),
      group("family-board-30-camelidae", "Camels and Their Kin", 2, "These three species belong to camels and their kin, the family Camelidae.", ["guanaco","wild-bactrian-camel","vicuna"]),
      group("family-board-30-canidae", "Dogs, Wolves, and Foxes", 3, "These three species belong to dogs, wolves, and foxes, the family Canidae.", ["african-wild-dog","coyote","gray-wolf"]),
    ],
  },
  {
    id: "family-board-31",
    title: "Family Board 31",
    groups: [
      group("family-board-31-cathartidae", "New World Vultures", 1, "These three species belong to new world vultures, the family Cathartidae.", ["andean-condor","california-condor","king-vulture"]),
      group("family-board-31-cercopithecidae", "Old World Monkeys", 2, "These three species belong to old world monkeys, the family Cercopithecidae.", ["proboscis-monkey","mandrill","barbary-macaque"]),
      group("family-board-31-cervidae", "Deer", 3, "These three species belong to deer, the family Cervidae.", ["moose","red-deer","white-tailed-deer"]),
    ],
  },
  {
    id: "family-board-32",
    title: "Family Board 32",
    groups: [
      group("family-board-32-cheloniidae", "Hard-Shelled Sea Turtles", 1, "These three species belong to hard-shelled sea turtles, the family Cheloniidae.", ["loggerhead-sea-turtle","green-sea-turtle","hawksbill-sea-turtle"]),
      group("family-board-32-ciconiidae", "Storks", 2, "These three species belong to storks, the family Ciconiidae.", ["jabiru","marabou-stork","white-stork"]),
      group("family-board-32-corvidae", "Crows and Jays", 3, "These three species belong to crows and jays, the family Corvidae.", ["blue-jay","eurasian-magpie","new-caledonian-crow"]),
    ],
  },
  {
    id: "family-board-33",
    title: "Family Board 33",
    groups: [
      group("family-board-33-crocodylidae", "Crocodiles", 1, "These three species belong to crocodiles, the family Crocodylidae.", ["american-crocodile","nile-crocodile","saltwater-crocodile"]),
      group("family-board-33-delphinidae", "Ocean Dolphins", 2, "These three species belong to ocean dolphins, the family Delphinidae.", ["short-beaked-common-dolphin","common-bottlenose-dolphin","orca"]),
      group("family-board-33-elapidae", "Cobras and Mambas", 3, "These three species belong to cobras and mambas, the family Elapidae.", ["black-mamba","indian-cobra","king-cobra"]),
    ],
  },
  {
    id: "family-board-34",
    title: "Family Board 34",
    groups: [
      group("family-board-34-felidae", "Cats", 1, "These three species belong to cats, the family Felidae.", ["eurasian-lynx","leopard","lion"]),
      group("family-board-34-gruidae", "Cranes", 2, "These three species belong to cranes, the family Gruidae.", ["black-necked-crane","common-crane","grey-crowned-crane"]),
      group("family-board-34-iguanidae", "Iguanas", 3, "These three species belong to iguanas, the family Iguanidae.", ["green-iguana","marine-iguana","fiji-crested-iguana"]),
    ],
  },
  {
    id: "family-board-35",
    title: "Family Board 35",
    groups: [
      group("family-board-35-macropodidae", "Kangaroos and Wallabies", 1, "These three species belong to kangaroos and wallabies, the family Macropodidae.", ["eastern-grey-kangaroo","red-kangaroo","quokka"]),
      group("family-board-35-mustelidae", "Weasels, Otters, and Badgers", 2, "These three species belong to weasels, otters, and badgers, the family Mustelidae.", ["sea-otter","giant-river-otter","wolverine"]),
      group("family-board-35-phasianidae", "Pheasants and Turkeys", 3, "These three species belong to pheasants and turkeys, the family Phasianidae.", ["red-junglefowl","wild-turkey","indian-peafowl"]),
    ],
  },
  {
    id: "family-board-36",
    title: "Family Board 36",
    groups: [
      group("family-board-36-phocidae", "True Seals", 1, "These three species belong to true seals, the family Phocidae.", ["hawaiian-monk-seal","weddell-seal","leopard-seal"]),
      group("family-board-36-psittacidae", "Parrots", 2, "These three species belong to parrots, the family Psittacidae.", ["african-grey-parrot","hyacinth-macaw","galah"]),
      group("family-board-36-rhinocerotidae", "Rhinoceroses", 3, "These three species belong to rhinoceroses, the family Rhinocerotidae.", ["black-rhinoceros","indian-rhinoceros","white-rhinoceros"]),
    ],
  },
  {
    id: "family-board-37",
    title: "Family Board 37",
    groups: [
      group("family-board-37-spheniscidae", "Penguins", 1, "These three species belong to penguins, the family Spheniscidae.", ["magellanic-penguin","king-penguin","humboldt-penguin"]),
      group("family-board-37-suidae", "Pigs", 2, "These three species belong to pigs, the family Suidae.", ["common-warthog","wild-boar","babirusa"]),
      group("family-board-37-testudinidae", "Tortoises", 3, "These three species belong to tortoises, the family Testudinidae.", ["desert-tortoise","galapagos-tortoise","aldabra-giant-tortoise"]),
    ],
  },
  {
    id: "family-board-38",
    title: "Family Board 38",
    groups: [
      group("family-board-38-ursidae", "Bears", 1, "These three species belong to bears, the family Ursidae.", ["grizzly-bear","spectacled-bear","american-black-bear"]),
      group("family-board-38-accipitridae", "Hawks and Eagles", 2, "These three species belong to hawks and eagles, the family Accipitridae.", ["stellers-sea-eagle","spanish-imperial-eagle","african-fish-eagle"]),
      group("family-board-38-alcedinidae", "Kingfishers", 3, "These three species belong to kingfishers, the family Alcedinidae.", ["common-kingfisher","laughing-kookaburra","belted-kingfisher"]),
    ],
  },
  {
    id: "family-board-39",
    title: "Family Board 39",
    groups: [
      group("family-board-39-anatidae", "Ducks and Geese", 1, "These three species belong to ducks and geese, the family Anatidae.", ["canada-goose","mallard","mandarin-duck"]),
      group("family-board-39-bovidae", "Cattle, Sheep, and Antelopes", 2, "These three species belong to cattle, sheep, and antelopes, the family Bovidae.", ["saiga-antelope","goitered-gazelle","argali"]),
      group("family-board-39-camelidae", "Camels and Their Kin", 3, "These three species belong to camels and their kin, the family Camelidae.", ["wild-bactrian-camel","vicuna","guanaco"]),
    ],
  },
  {
    id: "family-board-40",
    title: "Family Board 40",
    groups: [
      group("family-board-40-canidae", "Dogs, Wolves, and Foxes", 1, "These three species belong to dogs, wolves, and foxes, the family Canidae.", ["gray-wolf","red-fox","arctic-fox"]),
      group("family-board-40-cathartidae", "New World Vultures", 2, "These three species belong to new world vultures, the family Cathartidae.", ["california-condor","king-vulture","andean-condor"]),
      group("family-board-40-cercopithecidae", "Old World Monkeys", 3, "These three species belong to old world monkeys, the family Cercopithecidae.", ["gelada","proboscis-monkey","mandrill"]),
    ],
  },
  {
    id: "family-board-41",
    title: "Family Board 41",
    groups: [
      group("family-board-41-cervidae", "Deer", 1, "These three species belong to deer, the family Cervidae.", ["huemul","elk","moose"]),
      group("family-board-41-cheloniidae", "Hard-Shelled Sea Turtles", 2, "These three species belong to hard-shelled sea turtles, the family Cheloniidae.", ["green-sea-turtle","hawksbill-sea-turtle","loggerhead-sea-turtle"]),
      group("family-board-41-ciconiidae", "Storks", 3, "These three species belong to storks, the family Ciconiidae.", ["marabou-stork","white-stork","jabiru"]),
    ],
  },
  {
    id: "family-board-42",
    title: "Family Board 42",
    groups: [
      group("family-board-42-corvidae", "Crows and Jays", 1, "These three species belong to crows and jays, the family Corvidae.", ["blue-jay","eurasian-magpie","new-caledonian-crow"]),
      group("family-board-42-crocodylidae", "Crocodiles", 2, "These three species belong to crocodiles, the family Crocodylidae.", ["nile-crocodile","saltwater-crocodile","american-crocodile"]),
      group("family-board-42-delphinidae", "Ocean Dolphins", 3, "These three species belong to ocean dolphins, the family Delphinidae.", ["common-bottlenose-dolphin","orca","short-beaked-common-dolphin"]),
    ],
  },
  {
    id: "family-board-43",
    title: "Family Board 43",
    groups: [
      group("family-board-43-elapidae", "Cobras and Mambas", 1, "These three species belong to cobras and mambas, the family Elapidae.", ["black-mamba","indian-cobra","king-cobra"]),
      group("family-board-43-felidae", "Cats", 2, "These three species belong to cats, the family Felidae.", ["jaguar","bengal-tiger","clouded-leopard"]),
      group("family-board-43-gruidae", "Cranes", 3, "These three species belong to cranes, the family Gruidae.", ["common-crane","grey-crowned-crane","sandhill-crane"]),
    ],
  },
  {
    id: "family-board-44",
    title: "Family Board 44",
    groups: [
      group("family-board-44-iguanidae", "Iguanas", 1, "These three species belong to iguanas, the family Iguanidae.", ["green-iguana","marine-iguana","fiji-crested-iguana"]),
      group("family-board-44-macropodidae", "Kangaroos and Wallabies", 2, "These three species belong to kangaroos and wallabies, the family Macropodidae.", ["red-kangaroo","quokka","eastern-grey-kangaroo"]),
      group("family-board-44-mustelidae", "Weasels, Otters, and Badgers", 3, "These three species belong to weasels, otters, and badgers, the family Mustelidae.", ["honey-badger","sea-otter","giant-river-otter"]),
    ],
  },
  {
    id: "family-board-45",
    title: "Family Board 45",
    groups: [
      group("family-board-45-phasianidae", "Pheasants and Turkeys", 1, "These three species belong to pheasants and turkeys, the family Phasianidae.", ["indian-peafowl","himalayan-monal","red-junglefowl"]),
      group("family-board-45-phocidae", "True Seals", 2, "These three species belong to true seals, the family Phocidae.", ["mediterranean-monk-seal","hawaiian-monk-seal","weddell-seal"]),
      group("family-board-45-psittacidae", "Parrots", 3, "These three species belong to parrots, the family Psittacidae.", ["sulphur-crested-cockatoo","scarlet-macaw","african-grey-parrot"]),
    ],
  },
  {
    id: "family-board-46",
    title: "Family Board 46",
    groups: [
      group("family-board-46-rhinocerotidae", "Rhinoceroses", 1, "These three species belong to rhinoceroses, the family Rhinocerotidae.", ["black-rhinoceros","indian-rhinoceros","white-rhinoceros"]),
      group("family-board-46-spheniscidae", "Penguins", 2, "These three species belong to penguins, the family Spheniscidae.", ["galapagos-penguin","magellanic-penguin","king-penguin"]),
      group("family-board-46-suidae", "Pigs", 3, "These three species belong to pigs, the family Suidae.", ["wild-boar","babirusa","common-warthog"]),
    ],
  },
  {
    id: "family-board-47",
    title: "Family Board 47",
    groups: [
      group("family-board-47-testudinidae", "Tortoises", 1, "These three species belong to tortoises, the family Testudinidae.", ["desert-tortoise","galapagos-tortoise","aldabra-giant-tortoise"]),
      group("family-board-47-ursidae", "Bears", 2, "These three species belong to bears, the family Ursidae.", ["spectacled-bear","american-black-bear","sloth-bear"]),
      group("family-board-47-accipitridae", "Hawks and Eagles", 3, "These three species belong to hawks and eagles, the family Accipitridae.", ["spanish-imperial-eagle","african-fish-eagle","golden-eagle"]),
    ],
  },
  {
    id: "family-board-48",
    title: "Family Board 48",
    groups: [
      group("family-board-48-alcedinidae", "Kingfishers", 1, "These three species belong to kingfishers, the family Alcedinidae.", ["common-kingfisher","laughing-kookaburra","belted-kingfisher"]),
      group("family-board-48-anatidae", "Ducks and Geese", 2, "These three species belong to ducks and geese, the family Anatidae.", ["hawaiian-goose","canada-goose","mallard"]),
      group("family-board-48-bovidae", "Cattle, Sheep, and Antelopes", 3, "These three species belong to cattle, sheep, and antelopes, the family Bovidae.", ["goitered-gazelle","argali","markhor"]),
    ],
  },
  {
    id: "owls-deserts-insects",
    title: "Owls, Deserts, Insects",
    groups: [
      group("owls-deserts-insects-owls", "Owls", 1, "Barn owls, great horned owls, and snowy owls are owls, hunting with silent flight and forward-facing eyes.", ["barn-owl", "great-horned-owl", "snowy-owl"]),
      group("owls-deserts-insects-plants", "Desert Plants", 2, "Joshua trees, saguaros, and baobabs are desert plants that store water or survive long dry seasons.", ["joshua-tree", "saguaro", "african-baobab"]),
      group("owls-deserts-insects-insects", "Familiar Insects", 3, "Honey bees, monarch butterflies, and atlas moths are insects known for colonies, migration, or huge wings.", ["western-honey-bee", "monarch-butterfly", "atlas-moth"]),
    ],
  },
  {
    id: "frogs-turtles-sharks",
    title: "Frogs, Turtles, Sharks",
    groups: [
      group("frogs-turtles-sharks-frogs", "Frogs", 1, "Bullfrogs, common frogs, and poison frogs are amphibians that begin life in water.", ["american-bullfrog", "common-frog", "dyeing-poison-frog"]),
      group("frogs-turtles-sharks-turtles", "Freshwater Turtles", 2, "Snapping turtles, box turtles, and painted turtles live in fresh water or come ashore from it.", ["common-snapping-turtle", "eastern-box-turtle", "painted-turtle"]),
      group("frogs-turtles-sharks-sharks", "Sharks", 3, "Tiger sharks, great white sharks, and hammerheads are cartilaginous ocean predators.", ["tiger-shark", "great-white-shark", "scalloped-hammerhead"]),
    ],
  },
];
