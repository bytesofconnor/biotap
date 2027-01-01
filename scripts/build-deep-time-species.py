#!/usr/bin/env python3
"""Curate Deep Time species from the Paleobiology Database and Wikimedia Commons."""

from __future__ import annotations

import json
import math
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT_JSON = ROOT / "src" / "data" / "deepTime" / "catalog.json"
IMG_DIR = ROOT / "public" / "deep-time" / "specimens"
UA = {"User-Agent": "WallaceaDeepTime/1.0 (https://github.com/bytesofconnor/biotap; educational)"}


def sources_for_pack(pack: str) -> list[str]:
    fossils = "Paleobiology Database occurrence download, CC BY 4.0, https://paleobiodb.org"
    if pack == "ice":
        return [
            fossils,
            "Natural Earth 50m land, public domain, https://www.naturalearthdata.com",
            "Batchelor et al. 2019 LGM ice outlines, CC BY 4.0",
        ]
    if pack == "recent":
        return [fossils, "Natural Earth 50m land, public domain, https://www.naturalearthdata.com"]
    return [
        fossils,
        "Cao et al. 2017 paleogeography / Matthews et al. 2016 plate model, EarthByte, CC BY 4.0",
        "Natural Earth 50m land, public domain, https://www.naturalearthdata.com",
    ]

# Curated v1 roster. Dropped candidates are listed in DROPPED.
SPECIES = [
    # Age of Dinosaurs
    dict(id="tyrannosaurus-rex", pbdb="Tyrannosaurus rex", pack="dinosaurs", slice="76ma", reveal="plates",
         common="Tyrannosaurus rex", binomial="Tyrannosaurus rex", group="Theropod dinosaur", size="About 12 m long",
         timeChip="Late Cretaceous · 66 million years ago", ageMa=66, yearsBackLabel="66 Ma",
         guessHint="Next you'll see Earth as it was near the end of the dinosaur age. Drop a pin where you think T. rex lived.",
         lived="All known T. rex fossils come from western North America, from Alberta and Saskatchewan south to New Mexico. Back then this was Laramidia, a long island continent cut off from eastern North America by a shallow inland sea.",
         whyTitle="The fossils rode with the plate",
         why="The bones were buried in rock on the North American plate. As the plate drifted, the rock and the fossils moved with it. The inland sea drained away, and the Atlantic Ocean opened wider between North America and Europe.",
         thenCaption="Laramidia, west of the inland sea", nowCaption="Alberta to New Mexico, USA and Canada",
         image="File:Hancock TRex.JPG"),
    dict(id="triceratops-horridus", pbdb="Triceratops horridus", pack="dinosaurs", slice="76ma", reveal="plates",
         common="Triceratops", binomial="Triceratops horridus", group="Horned dinosaur", size="About 9 m long",
         timeChip="Late Cretaceous · 66 million years ago", ageMa=66, yearsBackLabel="66 Ma",
         guessHint="Earth still had a shallow inland sea through North America. Drop a pin where you think Triceratops lived.",
         lived="Triceratops fossils are recorded from western North America, especially Montana, Wyoming, and the Dakotas, with finds north into Canada. In the latest Cretaceous this was still Laramidia, west of the inland sea.",
         whyTitle="The fossils rode with the plate",
         why="Triceratops bones were buried on Laramidia. The North American plate carried that rock, and the fossils in it, to their present places after the inland sea disappeared.",
         thenCaption="Western Laramidia", nowCaption="Western interior of North America",
         image="File:Triceratops AMNH 01.jpg"),
    dict(id="stegosaurus-stenops", pbdb="Stegosaurus stenops", pack="dinosaurs", slice="152ma", reveal="plates",
         common="Stegosaurus", binomial="Stegosaurus stenops", group="Plated dinosaur", size="About 7 m long",
         timeChip="Late Jurassic · 152 million years ago", ageMa=152, yearsBackLabel="152 Ma",
         guessHint="The Atlantic was still a narrow ocean. Drop a pin where you think Stegosaurus lived.",
         lived="Stegosaurus stenops is known from the Morrison Formation of the western United States. In the Late Jurassic those rocks sat farther south and east than the modern Rockies, on a drier North America.",
         whyTitle="The fossils rode with the plate",
         why="The plates carrying western North America have shifted since the Jurassic. The Morrison fossils moved with that crust to Colorado, Wyoming, and neighbouring states.",
         thenCaption="Western North America, Late Jurassic", nowCaption="Morrison Formation, western USA",
         image="File:Journal.pone.0138352.g001A.jpg"),
    dict(id="allosaurus-fragilis", pbdb="Allosaurus fragilis", pack="dinosaurs", slice="152ma", reveal="plates",
         common="Allosaurus", binomial="Allosaurus fragilis", group="Theropod dinosaur", size="About 8.5 m long",
         timeChip="Late Jurassic · 152 million years ago", ageMa=152, yearsBackLabel="152 Ma",
         guessHint="Drop a pin where you think Allosaurus lived on the Jurassic Earth.",
         lived="Allosaurus fragilis fossils come from the Morrison Formation of the western United States. The animal lived on a seasonally dry floodplain landscape in Late Jurassic North America.",
         whyTitle="The fossils rode with the plate",
         why="Those floodplain rocks now sit in the western United States because the North American plate has moved since the Jurassic, carrying the fossils with it.",
         thenCaption="Morrison floodplains", nowCaption="Western United States",
         image="File:WLA hmns Allosaurus White Background.jpg"),
    dict(id="diplodocus", pbdb="Diplodocus", pack="dinosaurs", slice="152ma", reveal="plates",
         common="Diplodocus", binomial="Diplodocus", group="Sauropod dinosaur", size="About 24 m long",
         timeChip="Late Jurassic · 152 million years ago", ageMa=152, yearsBackLabel="152 Ma",
         guessHint="Drop a pin where you think Diplodocus lived.",
         lived="Diplodocus fossils are recorded from the Morrison Formation of the western United States. PBDB records used here are identified as Diplodocus; some older labels mix species within the genus.",
         whyTitle="The fossils rode with the plate",
         why="Like other Morrison dinosaurs, Diplodocus was buried in western North America. Plate motion since the Jurassic carried those rocks, and the bones, to their modern map positions.",
         thenCaption="Morrison Basin", nowCaption="Western United States",
         image="File:CM Diplodocus.jpg"),
    dict(id="velociraptor-mongoliensis", pbdb="Velociraptor mongoliensis", pack="dinosaurs", slice="76ma", reveal="plates",
         common="Velociraptor", binomial="Velociraptor mongoliensis", group="Theropod dinosaur", size="About 2 m long",
         timeChip="Late Cretaceous · 75 million years ago", ageMa=75, yearsBackLabel="75 Ma",
         guessHint="Asia looked different, with shallow seas and desert basins. Drop a pin where you think Velociraptor lived.",
         lived="Velociraptor mongoliensis is known from the Gobi Desert of Mongolia and nearby China. In the Late Cretaceous this was an arid basin on the Asian plate.",
         whyTitle="The fossils rode with the plate",
         why="The Gobi fossils sit on the Asian plate. Since the Cretaceous, Asia has shifted and India has collided with it, but the Velociraptor sites remain in the Gobi region.",
         thenCaption="Gobi basins of Asia", nowCaption="Mongolia and northern China",
         image="File:Velociraptor skeleton white background.jpg"),
    dict(id="spinosaurus-aegyptiacus", pbdb="Spinosaurus aegyptiacus", pack="dinosaurs", slice="90ma", reveal="plates",
         common="Spinosaurus", binomial="Spinosaurus aegyptiacus", group="Theropod dinosaur", size="About 14 m long",
         timeChip="Late Cretaceous · 95 million years ago", ageMa=95, yearsBackLabel="95 Ma",
         guessHint="Africa was closer to South America, and shallow seas crossed the north. Drop a pin where you think Spinosaurus lived.",
         lived="Spinosaurus aegyptiacus fossils come from North Africa, including Egypt, Morocco, and neighbouring countries. In the mid-Cretaceous this margin faced the Tethys Sea.",
         whyTitle="The fossils rode with the plate",
         why="North Africa has moved with the African plate as the Atlantic opened and the Tethys narrowed. The Spinosaurus sites rode with that plate to today's Sahara and coastal margins.",
         thenCaption="North Africa on the Tethys", nowCaption="Egypt, Morocco, and nearby North Africa",
         image="File:FSAC-KK-11888.jpg"),
    dict(id="ankylosaurus-magniventris", pbdb="Ankylosaurus magniventris", pack="dinosaurs", slice="76ma", reveal="plates",
         common="Ankylosaurus", binomial="Ankylosaurus magniventris", group="Armoured dinosaur", size="About 6 m long",
         timeChip="Late Cretaceous · 66 million years ago", ageMa=66, yearsBackLabel="66 Ma",
         guessHint="Drop a pin where you think Ankylosaurus lived.",
         lived="Ankylosaurus magniventris is known from western North America, including Montana, Wyoming, and Alberta. It lived on Laramidia in the latest Cretaceous.",
         whyTitle="The fossils rode with the plate",
         why="The armour and bones were buried on the North American plate. After the inland sea drained, those sites remained in the western interior as the plate continued to move.",
         thenCaption="Laramidia", nowCaption="Montana, Wyoming, and Alberta",
         image="File:Ankylosaurus.jpg"),
    dict(id="iguanodon-bernissartensis", pbdb="Iguanodon bernissartensis", pack="dinosaurs", slice="126ma", reveal="plates",
         common="Iguanodon", binomial="Iguanodon bernissartensis", group="Ornithopod dinosaur", size="About 10 m long",
         timeChip="Early Cretaceous · 126 million years ago", ageMa=126, yearsBackLabel="126 Ma",
         guessHint="Europe was a chain of islands. Drop a pin where you think Iguanodon lived.",
         lived="The famous Iguanodon bernissartensis skeletons come from Bernissart in Belgium, with other Early Cretaceous records from western Europe. Europe was then an island archipelago.",
         whyTitle="The fossils rode with the plate",
         why="Those island rocks now sit in Belgium and nearby Europe because the Eurasian plate carried them as the Atlantic opened to the west.",
         thenCaption="Island Europe", nowCaption="Belgium and western Europe",
         image="File:Iguanodon de Bernissart IRSNB 01.JPG"),
    dict(id="archaeopteryx-lithographica", pbdb="Archaeopteryx lithographica", pack="dinosaurs", slice="152ma", reveal="plates",
         common="Archaeopteryx", binomial="Archaeopteryx lithographica", group="Early bird-like dinosaur", size="About 0.5 m long",
         timeChip="Late Jurassic · 150 million years ago", ageMa=150, yearsBackLabel="150 Ma",
         guessHint="Drop a pin where you think Archaeopteryx lived.",
         lived="Archaeopteryx lithographica is known from the Solnhofen limestones of southern Germany. In the Late Jurassic this was a lagoon belt on the northern margin of the Tethys.",
         whyTitle="The fossils rode with the plate",
         why="The Solnhofen lagoons sat on crust that is now southern Germany. Europe's slow drift since the Jurassic moved those lagoon rocks, and the fossils, to their present place.",
         thenCaption="Solnhofen lagoons", nowCaption="Southern Germany",
         image="File:Archaeopteryx lithographica (Berlin specimen).jpg"),
    dict(id="plateosaurus", pbdb="Plateosaurus", pack="dinosaurs", slice="218ma", reveal="plates",
         common="Plateosaurus", binomial="Plateosaurus", group="Early sauropodomorph", size="About 8 m long",
         timeChip="Late Triassic · 215 million years ago", ageMa=215, yearsBackLabel="215 Ma",
         guessHint="The continents were still gathered as Pangaea. Drop a pin where you think Plateosaurus lived.",
         lived="Plateosaurus is known from Late Triassic rocks in Germany, Switzerland, and France. At that time those sites lay in the interior of Pangaea, not on a separate European continent.",
         whyTitle="The fossils rode with the plate",
         why="Pangaea later rifted apart. The Plateosaurus bonebeds rode with the European crust as the Atlantic began to open.",
         thenCaption="Pangaea, central Europe", nowCaption="Germany, Switzerland, and France",
         image="File:Plateosaurus Skelett 2.jpg"),
    dict(id="coelophysis-bauri", pbdb="Coelophysis bauri", pack="dinosaurs", slice="218ma", reveal="plates",
         common="Coelophysis", binomial="Coelophysis bauri", group="Theropod dinosaur", size="About 3 m long",
         timeChip="Late Triassic · 210 million years ago", ageMa=210, yearsBackLabel="210 Ma",
         guessHint="Pangaea was still mostly one landmass. Drop a pin where you think Coelophysis lived.",
         lived="Coelophysis bauri is famous from Ghost Ranch in New Mexico, with other Late Triassic records from the southwestern United States. Those sites lay in western Pangaea.",
         whyTitle="The fossils rode with the plate",
         why="Western Pangaea later became North America. The Ghost Ranch fossils moved with that crust as the Atlantic opened.",
         thenCaption="Western Pangaea", nowCaption="New Mexico and the southwestern USA",
         image="File:Coelophysis bauri mount.jpg"),
    dict(id="edmontosaurus-annectens", pbdb="Edmontosaurus annectens", pack="dinosaurs", slice="76ma", reveal="plates",
         common="Edmontosaurus", binomial="Edmontosaurus annectens", group="Duck-billed dinosaur", size="About 12 m long",
         timeChip="Late Cretaceous · 66 million years ago", ageMa=66, yearsBackLabel="66 Ma",
         guessHint="Drop a pin where you think Edmontosaurus lived.",
         lived="Edmontosaurus annectens fossils come from the northern western interior of North America, including the Dakotas, Montana, and Wyoming. This was Laramidia and nearby coastal plains.",
         whyTitle="The fossils rode with the plate",
         why="The duck-bill bonebeds were buried on the North American plate. After the inland sea withdrew, the fossils stayed with that plate in the northern Great Plains and Rockies.",
         thenCaption="Northern Laramidia", nowCaption="Dakotas, Montana, and Wyoming",
         image="File:Senckenberg Edmontosaurus.jpg"),
    dict(id="corythosaurus-casuarius", pbdb="Corythosaurus casuarius", pack="dinosaurs", slice="76ma", reveal="plates",
         common="Corythosaurus", binomial="Corythosaurus casuarius", group="Duck-billed dinosaur", size="About 9 m long",
         timeChip="Late Cretaceous · 77 million years ago", ageMa=77, yearsBackLabel="77 Ma",
         guessHint="Drop a pin where you think Corythosaurus lived.",
         lived="Corythosaurus casuarius is known from the Late Cretaceous of western North America, especially Alberta. It lived on Laramidia, west of the inland sea.",
         whyTitle="The fossils rode with the plate",
         why="The helmet-crested skeletons were buried on the North American plate. After the inland sea drained, those sites stayed in what is now Alberta as the plate continued to move.",
         thenCaption="Laramidia", nowCaption="Alberta, Canada",
         image="File:Corythosaurus casuarius.jpg"),
    dict(id="deinonychus-antirrhopus", pbdb="Deinonychus antirrhopus", pack="dinosaurs", slice="126ma", reveal="plates",
         common="Deinonychus", binomial="Deinonychus antirrhopus", group="Theropod dinosaur", size="About 3 m long",
         timeChip="Early Cretaceous · 115 million years ago", ageMa=115, yearsBackLabel="115 Ma",
         guessHint="Drop a pin where you think Deinonychus lived.",
         lived="Deinonychus antirrhopus is known from the Early Cretaceous of the western United States, including Montana, Wyoming, and Oklahoma. The inland sea was beginning to spread through the continent.",
         whyTitle="The fossils rode with the plate",
         why="Those Early Cretaceous rocks sit on the North American plate. Later plate motion and the rise of the Rockies left the fossils in the western interior.",
         thenCaption="Western North America", nowCaption="Montana, Wyoming, and Oklahoma",
         image="File:Deinonychus cast.jpg"),
    # After the dinosaurs
    dict(id="basilosaurus-cetoides", pbdb="Basilosaurus cetoides", pack="after", slice="33ma", reveal="plates",
         common="Basilosaurus", binomial="Basilosaurus cetoides", group="Early whale", size="About 18 m long",
         timeChip="Late Eocene · 34 million years ago", ageMa=34, yearsBackLabel="34 Ma",
         guessHint="A shallow sea covered parts of the southern United States. Drop a pin where you think Basilosaurus lived.",
         lived="Basilosaurus cetoides fossils come from the southeastern United States, including Alabama, Mississippi, and Louisiana. In the late Eocene this was a shallow marine shelf.",
         whyTitle="The fossils rode with the plate",
         why="The Gulf Coast shelf has stayed on the North American plate. Sea level fell and the shoreline moved, leaving the whale bones inland of today's coast.",
         thenCaption="Eocene Gulf shelf", nowCaption="Alabama, Mississippi, and Louisiana",
         image="File:Basilosaurus cetoides (1).jpg"),
    dict(id="otodus-megalodon", pbdb="Otodus megalodon", pack="after", slice="6ma", reveal="plates",
         common="Megalodon", binomial="Otodus megalodon", group="Giant shark", size="Teeth to 18 cm",
         timeChip="Miocene–Pliocene · 6 million years ago", ageMa=6, yearsBackLabel="6 Ma",
         guessHint="The continents were close to today's map. Drop a pin where you think megalodon lived.",
         lived="Otodus megalodon teeth are recorded from warm coastal seas on several continents. The curated sites used here are PBDB records with usable coordinates; teeth can be moved after death, so dots are finds, not a swimming track.",
         whyTitle="The fossils rode with the plate",
         why="By 6 million years ago the continents were nearly in their modern places. Megalodon teeth mark warm shelf seas; later uplift and erosion exposed them on land.",
         thenCaption="Warm shelf seas", nowCaption="Coastal finds on several continents",
         image="File:Megalodon jaw, Tellus Science Museum.jpg"),
    dict(id="gastornis", pbdb="Gastornis", pack="after", slice="53ma", reveal="plates",
         common="Gastornis", binomial="Gastornis", group="Giant flightless bird", size="About 2 m tall",
         timeChip="Eocene · 53 million years ago", ageMa=53, yearsBackLabel="53 Ma",
         guessHint="The Atlantic was narrower, and Europe was closer to North America. Drop a pin where you think Gastornis lived.",
         lived="Gastornis fossils are recorded from Europe and North America. In the early Eocene a high-latitude land corridor still linked those continents at times.",
         whyTitle="The fossils rode with the plate",
         why="As the North Atlantic opened, European and North American Gastornis sites drifted farther apart. Each fossil stayed on the plate where it was buried.",
         thenCaption="Europe and North America, closer together", nowCaption="Western Europe and western North America",
         image="File:Gastornis, a large flightless bird from the Eocene of Wyoming.jpg"),
    dict(id="uintatherium-anceps", pbdb="Uintatherium anceps", pack="after", slice="53ma", reveal="plates",
         common="Uintatherium", binomial="Uintatherium anceps", group="Uintathere mammal", size="About 4 m long",
         timeChip="Eocene · 50 million years ago", ageMa=50, yearsBackLabel="50 Ma",
         guessHint="Drop a pin where you think Uintatherium lived.",
         lived="Uintatherium anceps is known from Eocene lake and river deposits of the western United States, especially Wyoming and Utah.",
         whyTitle="The fossils rode with the plate",
         why="The lake beds of the western interior sit on the North American plate. Since the Eocene that plate has moved only modestly, but the Rockies continued to rise around the basins.",
         thenCaption="Eocene western interior", nowCaption="Wyoming and Utah",
         image="File:Museum of Natural History Uintatherium.jpg"),
    dict(id="paraceratherium", pbdb="Paraceratherium", pack="after", slice="33ma", reveal="plates",
         common="Paraceratherium", binomial="Paraceratherium", group="Giant rhinoceros relative", size="About 7 m long",
         timeChip="Oligocene · 30 million years ago", ageMa=30, yearsBackLabel="30 Ma",
         guessHint="Drop a pin where you think Paraceratherium lived.",
         lived="Paraceratherium fossils come from Asia, including Pakistan, China, Kazakhstan, and nearby regions. In the Oligocene these were inland basins north of the rising Himalaya.",
         whyTitle="The fossils rode with the plate",
         why="India's collision with Asia continued through the Oligocene. The Paraceratherium basins stayed on the Asian plate as the mountains rose to the south.",
         thenCaption="Asian inland basins", nowCaption="Pakistan, China, and Central Asia",
         image="File:Indricotherium.jpg"),
    dict(id="dorudon-atrox", pbdb="Dorudon atrox", pack="after", slice="33ma", reveal="plates",
         common="Dorudon", binomial="Dorudon atrox", group="Early whale", size="About 5 m long",
         timeChip="Late Eocene · 34 million years ago", ageMa=34, yearsBackLabel="34 Ma",
         guessHint="Drop a pin where you think Dorudon lived.",
         lived="Dorudon atrox is best known from Wadi Al-Hitan in Egypt, with related records from other Tethys shores. It swam in the warm late-Eocene sea.",
         whyTitle="The fossils rode with the plate",
         why="Egypt's Eocene sea floor is now desert because the African plate moved and the Tethys withdrew. The whale skeletons stayed in those rocks.",
         thenCaption="Tethys shore of Egypt", nowCaption="Wadi Al-Hitan, Egypt",
         image="File:Dorudon atrox Senckenberg.jpg"),
    dict(id="pakicetus", pbdb="Pakicetus", pack="after", slice="53ma", reveal="plates",
         common="Pakicetus", binomial="Pakicetus", group="Early whale", size="About 2 m long",
         timeChip="Early Eocene · 50 million years ago", ageMa=50, yearsBackLabel="50 Ma",
         guessHint="India was still an island continent approaching Asia. Drop a pin where you think Pakicetus lived.",
         lived="Pakicetus is known from northern Pakistan and nearby India. In the early Eocene this was the coastal margin of the Indian plate, before the full Himalayan collision.",
         whyTitle="The fossils rode with the plate",
         why="The Indian plate carried Pakicetus north into Asia. The fossils now sit in Pakistan because they rode with India as the Tethys closed.",
         thenCaption="Indian plate shoreline", nowCaption="Northern Pakistan",
         image="File:Pakicetus Canada.jpg"),
    dict(id="entelodon", pbdb="Entelodon", pack="after", slice="33ma", reveal="plates",
         common="Entelodon", binomial="Entelodon", group="Entelodont mammal", size="About 2 m long",
         timeChip="Oligocene · 30 million years ago", ageMa=30, yearsBackLabel="30 Ma",
         guessHint="Drop a pin where you think Entelodon lived.",
         lived="Entelodon fossils are recorded from Europe and Asia. These pig-like mammals lived in Oligocene woodlands and floodplains after the dinosaur age.",
         whyTitle="The fossils rode with the plate",
         why="By the Oligocene, Eurasia was close to its modern outline. The fossils mark recorded finds across that landmass, not every valley Entelodon walked.",
         thenCaption="Oligocene Eurasia", nowCaption="Europe and Asia",
         image="File:Entelodon magnus 2 canines MHNT.PAL.2013.0.1016.1-2.jpg"),
    # Ice Age
    dict(id="mammuthus-primigenius", pbdb="Mammuthus primigenius", pack="ice", slice="ice", reveal="ice",
         common="Woolly mammoth", binomial="Mammuthus primigenius", group="Elephant relative", size="About 3 m tall",
         timeChip="Ice Age · about 20,000 years ago", ageMa=0.02, yearsBackLabel="20,000 years ago",
         guessHint="Continents were almost where they are now. Ice and lower sea level changed the map. Drop a pin where you think the woolly mammoth lived.",
         lived="Woolly mammoths lived across the cold, dry grasslands of northern Eurasia and North America. The continents were almost exactly where they are now. What changed was the ice: sea level was lower, and land joined Siberia and Alaska where the Bering Strait is today.",
         whyTitle="Why no drifting plates?",
         why="20,000 years is too short for continents to move noticeably. Here the story is ice and sea level. The last mammoths lived on Wrangel Island until about 4,000 years ago.",
         thenCaption="Mammoth steppe and ice sheets", nowCaption="Northern Eurasia and North America",
         image="File:Siegsdorfer Mammut.jpg"),
    dict(id="smilodon-fatalis", pbdb="Smilodon fatalis", pack="ice", slice="ice", reveal="ice",
         common="Smilodon", binomial="Smilodon fatalis", group="Saber-toothed cat", size="About 1 m tall",
         timeChip="Ice Age · Pleistocene", ageMa=0.02, yearsBackLabel="Ice Age",
         guessHint="Drop a pin where you think Smilodon lived.",
         lived="Smilodon fatalis is recorded from North and South America, including the famous Rancho La Brea pits in California. Ice Age climates shifted its open habitats, but the continents were already in place.",
         whyTitle="Why no drifting plates?",
         why="The Pleistocene is too recent for visible continental drift. Smilodon sites follow Ice Age habitats in the Americas, from the southern United States into South America.",
         thenCaption="Ice Age Americas", nowCaption="North and South America",
         image="File:Smilodon fatalis skeleton.jpg"),
    dict(id="megatherium-americanum", pbdb="Megatherium americanum", pack="ice", slice="ice", reveal="ice",
         common="Megatherium", binomial="Megatherium americanum", group="Giant ground sloth", size="About 6 m long",
         timeChip="Ice Age · Pleistocene", ageMa=0.02, yearsBackLabel="Ice Age",
         guessHint="Drop a pin where you think Megatherium lived.",
         lived="Megatherium americanum fossils come from South America, especially Argentina and neighbouring countries. Darwin collected related ground-sloth bones on the Beagle voyage.",
         whyTitle="Why no drifting plates?",
         why="South America was already in its modern place. Megatherium lived on Ice Age plains and woodlands; the fossils stayed where the animal died.",
         thenCaption="Ice Age South America", nowCaption="Argentina and nearby South America",
         image="File:Megatherium americanum Skeleton NHM.JPG"),
    dict(id="coelodonta-antiquitatis", pbdb="Coelodonta antiquitatis", pack="ice", slice="ice", reveal="ice",
         common="Woolly rhinoceros", binomial="Coelodonta antiquitatis", group="Rhinoceros", size="About 3.5 m long",
         timeChip="Ice Age · Pleistocene", ageMa=0.02, yearsBackLabel="Ice Age",
         guessHint="Drop a pin where you think the woolly rhinoceros lived.",
         lived="The woolly rhinoceros lived on the mammoth steppe of northern Eurasia, from Britain and Spain east across Siberia. Ice sheets covered the far north, so finds cluster south of the ice.",
         whyTitle="Why no drifting plates?",
         why="Eurasia had already reached its modern position. Ice sheets and cold steppe, not drifting continents, set where this rhinoceros could live.",
         thenCaption="Mammoth steppe of Eurasia", nowCaption="Europe to Siberia",
         image="File:Coelodonta antiquitatis .jpg"),
    dict(id="mammut-americanum", pbdb="Mammut americanum", pack="ice", slice="ice", reveal="ice",
         common="American mastodon", binomial="Mammut americanum", group="Elephant relative", size="About 3 m tall",
         timeChip="Ice Age · Pleistocene", ageMa=0.02, yearsBackLabel="Ice Age",
         guessHint="Drop a pin where you think the American mastodon lived.",
         lived="American mastodons lived in North America, especially woodlands and wetlands south of the ice sheets, from Alaska to Florida and Mexico.",
         whyTitle="Why no drifting plates?",
         why="North America was already in place. Mastodon range followed Ice Age forests and wetlands as the ice sheets grew and melted.",
         thenCaption="South of the ice sheets", nowCaption="North America",
         image="File:Mastodon skeleton at AMNH.jpg"),
    dict(id="megaloceros-giganteus", pbdb="Megaloceros giganteus", pack="ice", slice="ice", reveal="ice",
         common="Irish elk", binomial="Megaloceros giganteus", group="Giant deer", size="Antlers to 3.5 m across",
         timeChip="Ice Age · Pleistocene", ageMa=0.02, yearsBackLabel="Ice Age",
         guessHint="Drop a pin where you think the Irish elk lived.",
         lived="Despite the nickname, Megaloceros giganteus lived across Europe and western Asia, not only Ireland. Many famous skeletons come from Irish lake sediments.",
         whyTitle="Why no drifting plates?",
         why="Europe's outline was already modern. Lower sea level exposed land that is now seabed, and ice sheets covered the far north.",
         thenCaption="Ice Age Europe and western Asia", nowCaption="Ireland to Siberia",
         image="File:Irish Elk Side (white background).jpg"),
    dict(id="glyptodon", pbdb="Glyptodon", pack="ice", slice="ice", reveal="ice",
         common="Glyptodon", binomial="Glyptodon", group="Giant armadillo relative", size="About 3 m long",
         timeChip="Ice Age · Pleistocene", ageMa=0.02, yearsBackLabel="Ice Age",
         guessHint="Drop a pin where you think Glyptodon lived.",
         lived="Glyptodon fossils come from South America, including Argentina, Brazil, and neighbouring countries. These armoured mammals lived on open Ice Age landscapes.",
         whyTitle="Why no drifting plates?",
         why="South America was already joined to North America at Panama. Glyptodon stayed a South American animal; the fossils did not ride a moving plate in any visible way.",
         thenCaption="Ice Age South America", nowCaption="Argentina, Brazil, and nearby countries",
         image="File:Glyptodon-1.jpg"),
    dict(id="ursus-spelaeus", pbdb="Ursus spelaeus", pack="ice", slice="ice", reveal="ice",
         common="Cave bear", binomial="Ursus spelaeus", group="Bear", size="About 3.5 m long",
         timeChip="Ice Age · Pleistocene", ageMa=0.02, yearsBackLabel="Ice Age",
         guessHint="Drop a pin where you think the cave bear lived.",
         lived="Cave bears are recorded from caves across Europe, from Spain to the Urals. They used caves as dens, so many finds are cave deposits rather than open-air camps.",
         whyTitle="Why no drifting plates?",
         why="Europe was already in place. Cave-bear bones mark dens used during the Ice Age, south of the Scandinavian ice sheet.",
         thenCaption="Ice Age Europe", nowCaption="Spain to the Urals",
         image="File:Teufelshöhle-Höhlenbär-Dreiviertelprofil.jpg"),
    dict(id="diprotodon-optatum", pbdb="Diprotodon optatum", pack="ice", slice="ice", reveal="ice",
         common="Diprotodon", binomial="Diprotodon optatum", group="Giant marsupial", size="About 3 m long",
         timeChip="Ice Age · Pleistocene", ageMa=0.02, yearsBackLabel="Ice Age",
         guessHint="Drop a pin where you think Diprotodon lived.",
         lived="Diprotodon optatum lived in Australia. Lower Ice Age sea level joined Australia to New Guinea, but Diprotodon records used here are Australian finds.",
         whyTitle="Why no drifting plates?",
         why="Australia has drifted north for millions of years, but over the last 20,000 years the change is tiny. Diprotodon's story is isolation, climate, and later human arrival.",
         thenCaption="Ice Age Australia", nowCaption="Australia",
         image="File:Diprotodon australis skeleton 1.JPG"),
    dict(id="mammuthus-columbi", pbdb="Mammuthus columbi", pack="ice", slice="ice", reveal="ice",
         common="Columbian mammoth", binomial="Mammuthus columbi", group="Elephant relative", size="About 4 m tall",
         timeChip="Ice Age · Pleistocene", ageMa=0.02, yearsBackLabel="Ice Age",
         guessHint="Drop a pin where you think the Columbian mammoth lived.",
         lived="Columbian mammoths lived farther south than woolly mammoths, across the southern United States, Mexico, and Central America, in grasslands and savannas.",
         whyTitle="Why no drifting plates?",
         why="The Americas were already joined. Columbian mammoth sites follow Ice Age grasslands south of the great northern ice sheets.",
         thenCaption="Southern Ice Age grasslands", nowCaption="Southern USA, Mexico, and Central America",
         image="File:Mammuthus columbi Page.jpg"),
    dict(id="arctodus-simus", pbdb="Arctodus simus", pack="ice", slice="ice", reveal="ice",
         common="Short-faced bear", binomial="Arctodus simus", group="Bear", size="About 3.5 m standing",
         timeChip="Ice Age · Pleistocene", ageMa=0.02, yearsBackLabel="Ice Age",
         guessHint="Drop a pin where you think the short-faced bear lived.",
         lived="Arctodus simus is recorded from North America, from Alaska and the Yukon south through the United States into Mexico.",
         whyTitle="Why no drifting plates?",
         why="North America was already in place. The short-faced bear followed Ice Age habitats across the continent, including land exposed by lower sea level.",
         thenCaption="Ice Age North America", nowCaption="Alaska to Mexico",
         image="File:Arctodus simus Page.jpg"),
    # Recently lost
    dict(id="raphus-cucullatus", pbdb="Raphus cucullatus", pack="recent", slice="now", reveal="islands",
         common="Dodo", binomial="Raphus cucullatus", group="Flightless pigeon", size="About 1 m tall",
         timeChip="Mauritius · lost in the 1600s", ageMa=0.0003, yearsBackLabel="1600s",
         guessHint="This bird lived on one island. Drop a pin where you think the dodo lived.",
         lived="The dodo is known only from Mauritius in the Indian Ocean. It was a flightless pigeon of that island, lost in the 1600s after people and introduced animals arrived.",
         whyTitle="Islands and people",
         why="Mauritius is a volcanic island that never joined a continent in the dodo's time. Isolation let a pigeon become flightless; ships, hunting, and introduced mammals ended the species within a century of European arrival.",
         thenCaption="Mauritius, Indian Ocean", nowCaption="Mauritius only",
         image="File:Oxford Dodo display.jpg"),
    dict(id="thylacinus-cynocephalus", pbdb="Thylacinus cynocephalus", pack="recent", slice="now", reveal="islands",
         common="Thylacine", binomial="Thylacinus cynocephalus", group="Marsupial predator", size="About 1.5 m long",
         timeChip="Tasmania · lost in the 1900s", ageMa=0.0001, yearsBackLabel="1900s",
         guessHint="Drop a pin where you think the thylacine lived.",
         lived="Thylacines once lived in Australia and New Guinea, and survived longest in Tasmania. The last captive animal died in 1936.",
         whyTitle="Islands and people",
         why="After the Ice Age, rising seas isolated Tasmania. The thylacine vanished from the mainland earlier, then from Tasmania after hunting, habitat change, and disease.",
         thenCaption="Australia, New Guinea, Tasmania", nowCaption="Last on Tasmania",
         image="File:Thylacinus cynocephalus.jpg"),
    dict(id="hydrodamalis-gigas", pbdb="Hydrodamalis gigas", pack="recent", slice="now", reveal="islands",
         common="Steller's sea cow", binomial="Hydrodamalis gigas", group="Giant sirenian", size="About 8 m long",
         timeChip="Commander Islands · lost in 1768", ageMa=0.00026, yearsBackLabel="1768",
         guessHint="Drop a pin where you think Steller's sea cow lived.",
         lived="When Europeans first recorded it, Steller's sea cow survived only around the Commander Islands in the Bering Sea. Older bones show a wider Ice Age range along the North Pacific rim.",
         whyTitle="Islands and people",
         why="By the 1700s the species was already reduced to a remote island group. Hunting after Bering's 1741 voyage wiped it out within about 27 years.",
         thenCaption="Commander Islands, Bering Sea", nowCaption="Known historically from the Commander Islands",
         image="File:Hydrodamalis gigas skeleton - Finnish Museum of Natural History - DSC04529.JPG"),
    dict(id="ectopistes-migratorius", pbdb="Ectopistes migratorius", pack="recent", slice="now", reveal="islands",
         common="Passenger pigeon", binomial="Ectopistes migratorius", group="Pigeon", size="About 40 cm long",
         timeChip="Eastern North America · lost in 1914", ageMa=0.00011, yearsBackLabel="1914",
         guessHint="Drop a pin where you think the passenger pigeon lived.",
         lived="Passenger pigeons lived in eastern North America, nesting in huge colonies in deciduous forests. The last known bird died in 1914.",
         whyTitle="Forests and people",
         why="This was not an island species. Forest clearing and commercial hunting collapsed a bird that depended on enormous flocks. The map is modern because the loss is recent.",
         thenCaption="Eastern North American forests", nowCaption="Eastern North America",
         image="File:Ectopistes migratorius (passenger pigeon).jpg"),
    dict(id="pinguinus-impennis", pbdb="Pinguinus impennis", pack="recent", slice="now", reveal="islands",
         common="Great auk", binomial="Pinguinus impennis", group="Flightless seabird", size="About 75 cm tall",
         timeChip="North Atlantic · lost in the 1800s", ageMa=0.00017, yearsBackLabel="1800s",
         guessHint="Drop a pin where you think the great auk lived.",
         lived="Great auks bred on rocky islands of the North Atlantic, including Funk Island, the British Isles, and Iceland. The last known birds were killed in 1844.",
         whyTitle="Islands and people",
         why="Flightless auks nested on predator-free islands. Sailors harvested eggs, meat, and feathers until the colonies were gone.",
         thenCaption="North Atlantic breeding islands", nowCaption="North Atlantic islands",
         image="File:Great Auk (Pinguinis impennis) specimen, Kelvingrove, Glasgow - geograph.org.uk - 1108249.jpg"),
    dict(id="dinornis", pbdb="Dinornis", pack="recent", slice="now", reveal="islands",
         common="Giant moa", binomial="Dinornis", group="Flightless bird", size="Up to 3.6 m tall",
         timeChip="New Zealand · lost by the 1400s", ageMa=0.0006, yearsBackLabel="1400s",
         guessHint="Drop a pin where you think the giant moa lived.",
         lived="Giant moa of the genus Dinornis lived only in New Zealand. They were hunted to extinction within about two centuries of Polynesian arrival.",
         whyTitle="Islands and people",
         why="New Zealand's long isolation produced giant flightless birds with few mammal predators. Human arrival, hunting, and habitat burning ended the moa.",
         thenCaption="New Zealand islands", nowCaption="New Zealand only",
         image="File:Dinornis maximus, Natural History Museum (PV A 608).jpg"),
    dict(id="aepyornis", pbdb="Aepyornis", pack="recent", slice="now", reveal="islands",
         common="Elephant bird", binomial="Aepyornis", group="Flightless bird", size="About 3 m tall",
         timeChip="Madagascar · lost by about 1000 CE", ageMa=0.001, yearsBackLabel="about 1,000 years ago",
         guessHint="Drop a pin where you think the elephant bird lived.",
         lived="Elephant birds of the genus Aepyornis lived only on Madagascar. They disappeared after people settled the island, with the last records around the first millennium CE.",
         whyTitle="Islands and people",
         why="Madagascar split from other continents tens of millions of years ago. Elephant birds evolved in isolation; hunting and habitat change after human arrival ended them.",
         thenCaption="Madagascar", nowCaption="Madagascar only",
         image="File:Aepyornis maximus.jpg"),
]

DROPPED = [
    {"name": "Coelophysis bauri", "reason": "Only 2 curated PBDB sites after filtering; too thin for a 150 km scoring target."},
    {"name": "Parasaurolophus walkeri", "reason": "Only 2 PBDB records with coordinates; too thin for a 150 km scoring target."},
    {"name": "Carnotaurus sastrei", "reason": "Only 1 PBDB record."},
    {"name": "Therizinosaurus", "reason": "Only 2 PBDB records."},
    {"name": "Brachiosaurus altithorax", "reason": "Only 2 PBDB records."},
    {"name": "Titanoboa cerrejonensis", "reason": "Only 1 PBDB record."},
    {"name": "Andrewsarchus mongoliensis", "reason": "Only 1 PBDB record."},
    {"name": "Livyatan melvillei", "reason": "Only 1 PBDB record."},
    {"name": "Pezophaps solitaria", "reason": "Only 2 PBDB records."},
    {"name": "Equus quagga quagga", "reason": "No PBDB occurrence records under that name."},
    {"name": "Doedicurus clavicaudatus", "reason": "Held back to keep the Ice Age pack at the planned 11; records exist but add little geographic spread beyond Glyptodon."},
    {"name": "Aepyornis maximus", "reason": "Species name returned 0 PBDB records; used genus Aepyornis instead."},
    {"name": "Smilodon populator image", "reason": "Lead Wikipedia image was S. populator; gameplay species is S. fatalis."},
]


def fetch_json(url: str) -> dict:
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=60) as resp:
        return json.load(resp)


def pbdb_records(name: str) -> list[dict]:
    recs: list[dict] = []
    offset = 0
    while True:
        q = urllib.parse.urlencode({
            "base_name": name,
            "show": "coords,paleoloc,attr,ident",
            "limit": 200,
            "offset": offset,
        })
        data = fetch_json(f"https://paleobiodb.org/data1.2/occs/list.json?{q}")
        batch = data.get("records") or []
        recs.extend(batch)
        if len(batch) < 200:
            break
        offset += 200
        time.sleep(0.2)
    return recs


def bad_ident(rec: dict) -> bool:
    ident = str(rec.get("idn") or rec.get("tna") or "")
    low = ident.lower()
    return low.startswith("cf.") or low.startswith("aff.") or "?" in ident or "indet" in low


def cluster(sites: list[dict], km: float = 20.0) -> list[dict]:
    kept: list[dict] = []
    for site in sites:
        if any(haversine(site, other) < km for other in kept):
            continue
        kept.append(site)
    return kept


def haversine(a: dict, b: dict) -> float:
    r = 6371.0088
    lat1, lat2 = math.radians(a["lat"]), math.radians(b["lat"])
    dlat = lat2 - lat1
    dlng = math.radians(b["lng"] - a["lng"])
    h = math.sin(dlat / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlng / 2) ** 2
    return 2 * r * math.asin(min(1, math.sqrt(h)))


def spread(sites: list[dict], cap: int = 60) -> list[dict]:
    if len(sites) <= cap:
        return sites
    # Keep a geographic spread: greedy farthest-point sample.
    chosen = [sites[0]]
    rest = sites[1:]
    while rest and len(chosen) < cap:
        best_i = 0
        best_d = -1.0
        for i, site in enumerate(rest):
            d = min(haversine(site, c) for c in chosen)
            if d > best_d:
                best_d = d
                best_i = i
        chosen.append(rest.pop(best_i))
    return chosen


def commons_info(title: str) -> dict:
    q = urllib.parse.urlencode({
        "action": "query",
        "format": "json",
        "titles": title,
        "prop": "imageinfo",
        "iiprop": "url|mime|extmetadata",
    })
    data = fetch_json("https://commons.wikimedia.org/w/api.php?" + q)
    page = next(iter(data["query"]["pages"].values()))
    if "missing" in page:
        raise RuntimeError(f"missing {title}")
    info = page["imageinfo"][0]
    meta = info.get("extmetadata") or {}
    license_name = (meta.get("LicenseShortName") or {}).get("value") or ""
    artist = (meta.get("Artist") or {}).get("value") or ""
    return {
        "title": title,
        "url": info["url"].split("?")[0],
        "license": license_name,
        "artist": artist,
        "page": f"https://commons.wikimedia.org/wiki/{urllib.parse.quote(title.replace(' ', '_'))}",
    }


def download_image(url: str, dest: Path) -> None:
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=60) as resp:
        dest.write_bytes(resp.read())


def allowed_license(name: str) -> bool:
    low = name.lower()
    return any(tok in low for tok in ["cc0", "public domain", "cc by", "cc-by", "pd"])


def main() -> None:
    IMG_DIR.mkdir(parents=True, exist_ok=True)
    OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    catalog = []
    dropped = list(DROPPED)
    for spec in SPECIES:
        print("species", spec["id"], flush=True)
        recs = pbdb_records(spec["pbdb"])
        sites = []
        for rec in recs:
            if bad_ident(rec):
                continue
            try:
                lng = float(rec["lng"])
                lat = float(rec["lat"])
            except (KeyError, TypeError, ValueError):
                continue
            paleo_lng = rec.get("pln")
            paleo_lat = rec.get("pla")
            if spec["ageMa"] >= 2.6:
                if paleo_lng is None or paleo_lat is None:
                    continue
                plng, plat = float(paleo_lng), float(paleo_lat)
            else:
                # Continents barely moved in the Ice Age and after; use paleocoords when present.
                plng = float(paleo_lng) if paleo_lng is not None else lng
                plat = float(paleo_lat) if paleo_lat is not None else lat
            sites.append({
                "lng": round(lng, 4),
                "lat": round(lat, 4),
                "paleoLng": round(plng, 4),
                "paleoLat": round(plat, 4),
                "oid": rec.get("oid"),
            })
        sites = spread(cluster(sites))
        if len(sites) < 3 and spec["id"] not in {"raphus-cucullatus"}:
            dropped.append({"name": spec["common"], "reason": f"Only {len(sites)} curated PBDB sites after filtering."})
            print("  DROP", spec["id"], "sites", len(sites))
            continue
        if spec["id"] == "raphus-cucullatus" and len(sites) < 1:
            dropped.append({"name": "Dodo", "reason": "No usable PBDB coordinates."})
            continue
        info = commons_info(spec["image"])
        if not allowed_license(info["license"]):
            dropped.append({"name": spec["common"], "reason": f"Image license not allowed: {info['license']}"})
            print("  DROP license", spec["id"], info["license"])
            continue
        ext = ".jpg" if "png" not in info["url"].lower() else ".png"
        raw = IMG_DIR / f"{spec['id']}{ext}"
        download_image(info["url"], raw)
        catalog.append({
            **{k: spec[k] for k in spec if k not in {"pbdb", "image"}},
            "sites": sites,
            "siteCount": len(sites),
            "image": f"/deep-time/specimens/{spec['id']}{ext}",
            "imageCredit": {
                "title": info["title"],
                "artist": info["artist"],
                "license": info["license"],
                "page": info["page"],
            },
            "sources": sources_for_pack(spec["pack"]),
        })
        time.sleep(0.25)
    payload = {
        "generatedFrom": "PBDB + Wikimedia Commons + EarthByte Cao 2017",
        "species": catalog,
        "dropped": dropped,
        "count": len(catalog),
    }
    OUT_JSON.write_text(json.dumps(payload, indent=2) + "\n")
    print("wrote", OUT_JSON, "count", len(catalog))


if __name__ == "__main__":
    main()
