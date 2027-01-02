#!/usr/bin/env python3
"""Ingest staged Deep Time plates, facts, and 64 new PBDB species."""

from __future__ import annotations

import json
import math
import re
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
STAGING = Path("/cursor/stores/bot/biotap-staging/deep-time-plates")
CATALOG = ROOT / "src" / "data" / "deepTime" / "catalog.json"
PLATE_DIR = ROOT / "public" / "deep-time" / "plates"
PHOTO_DIR = ROOT / "public" / "deep-time" / "specimens"
UA = {"User-Agent": "WallaceaDeepTime/1.0 (https://github.com/bytesofconnor/biotap; educational)"}
PATH_STEPS = 8

HEDGE = re.compile(
    r"not specified|not given|not stated|does not (give|list|state|expand)|"
    r"currently unclear|are unknown|is unknown|cited (article|introduction|wikipedia)|"
    r"extract used here|sources used here|passages used here|rather than naming|"
    r"the cited",
    re.I,
)
DIET_OK = re.compile(
    r"herbivor|carnivor|omnivor|browser|grazer|feeder|diet|ate |fed |prey|"
    r"kelp|fish|fruit|plant|leaves|grass|mast|insect|invertebrate|mollusc|"
    r"predator|scaveng",
    re.I,
)

# Gameplay metadata for the 64 new species. Ages follow the sourced lived fields.
NEW_META: dict[str, dict] = {
    "bos-primigenius": dict(common="Aurochs", group="Wild cattle", size="Up to 1.8 m at the shoulder", slice="now", reveal="islands", ageMa=0.0004, yearsBackLabel="lost in 1627", timeChip="Recently lost · 1627", era="Holocene"),
    "camelops-hesternus": dict(common="Yesterday's camel", group="Camel", size="About 2.3 m at the shoulder", slice="ice", reveal="ice", ageMa=0.02, yearsBackLabel="Ice Age", timeChip="Ice Age · Pleistocene", era="Pleistocene"),
    "castoroides-ohioensis": dict(common="Giant beaver", group="Beaver", size="About 2 m long", slice="ice", reveal="ice", ageMa=0.02, yearsBackLabel="Ice Age", timeChip="Ice Age · Pleistocene", era="Pleistocene"),
    "daeodon": dict(common="Daeodon", group="Entelodont", size="About 3.7 m long", slice="33ma", reveal="plates", ageMa=25, yearsBackLabel="25 Ma", timeChip="Oligocene–Miocene · 25 million years ago", era="Oligocene"),
    "deinotherium-giganteum": dict(common="Deinotherium", group="Proboscidean", size="About 4 m at the shoulder", slice="6ma", reveal="plates", ageMa=6, yearsBackLabel="6 Ma", timeChip="Miocene–Pleistocene · 6 million years ago", era="late Neogene"),
    "gomphotherium": dict(common="Gomphotherium", group="Proboscidean", size="About 2.5 m at the shoulder", slice="14ma", reveal="plates", ageMa=14, yearsBackLabel="14 Ma", timeChip="Miocene · 14 million years ago", era="Miocene"),
    "homotherium-serum": dict(common="Scimitar-toothed cat", group="Saber-toothed cat", size="About 1.1 m at the shoulder", slice="ice", reveal="ice", ageMa=0.02, yearsBackLabel="Ice Age", timeChip="Ice Age · Pleistocene", era="Pleistocene"),
    "macrauchenia-patachonica": dict(common="Macrauchenia", group="Litoptern", size="About 1 tonne", slice="ice", reveal="ice", ageMa=0.02, yearsBackLabel="Ice Age", timeChip="Ice Age · Pleistocene", era="Pleistocene"),
    "megacerops": dict(common="Megacerops", group="Brontothere", size="About 2.5 m at the shoulder", slice="33ma", reveal="plates", ageMa=35, yearsBackLabel="35 Ma", timeChip="Late Eocene · 35 million years ago", era="Late Eocene"),
    "moeritherium": dict(common="Moeritherium", group="Early proboscidean", size="About 75 cm at the shoulder", slice="53ma", reveal="plates", ageMa=37, yearsBackLabel="37 Ma", timeChip="Eocene · 37 million years ago", era="Eocene"),
    "moropus": dict(common="Moropus", group="Chalicothere", size="About 2.4 m at the shoulder", slice="14ma", reveal="plates", ageMa=17, yearsBackLabel="17 Ma", timeChip="Miocene · 17 million years ago", era="Miocene"),
    "palaeoloxodon-antiquus": dict(common="Straight-tusked elephant", group="Elephant", size="About 4 m at the shoulder", slice="ice", reveal="ice", ageMa=0.1, yearsBackLabel="Ice Age", timeChip="Ice Age · Pleistocene", era="Pleistocene"),
    "platygonus-compressus": dict(common="Flat-headed peccary", group="Peccary", size="About 75 cm at the shoulder", slice="ice", reveal="ice", ageMa=0.02, yearsBackLabel="Ice Age", timeChip="Ice Age · Pleistocene", era="Pleistocene"),
    "smilodon-populator": dict(common="South American sabertooth", group="Saber-toothed cat", size="Larger than Smilodon fatalis", slice="ice", reveal="ice", ageMa=0.02, yearsBackLabel="Ice Age", timeChip="Ice Age · Pleistocene", era="Pleistocene"),
    "stephanorhinus-kirchbergensis": dict(common="Merck's rhinoceros", group="Rhinoceros", size="About 1.8 m at the shoulder", slice="ice", reveal="ice", ageMa=0.1, yearsBackLabel="Ice Age", timeChip="Ice Age · Pleistocene", era="Pleistocene"),
    "thylacoleo-carnifex": dict(common="Marsupial lion", group="Marsupial", size="About 100–130 kg", slice="ice", reveal="ice", ageMa=0.04, yearsBackLabel="Ice Age", timeChip="Ice Age · Pleistocene", era="Pleistocene"),
    "titanis-walleri": dict(common="Titanis", group="Terror bird", size="About 1.4–2 m tall", slice="6ma", reveal="plates", ageMa=3, yearsBackLabel="3 Ma", timeChip="Pliocene · 3 million years ago", era="Pliocene"),
    "toxodon-platensis": dict(common="Toxodon", group="Notoungulate", size="About 2.7 m long", slice="ice", reveal="ice", ageMa=0.02, yearsBackLabel="Ice Age", timeChip="Ice Age · Pleistocene", era="Pleistocene"),
    "emeus-crassus": dict(common="Eastern moa", group="Moa", size="About 1.5–1.8 m tall", slice="now", reveal="islands", ageMa=0.0006, yearsBackLabel="about 600 years ago", timeChip="Recently lost · about 1400", era="late Holocene"),
    "pachyornis-elephantopus": dict(common="Heavy-footed moa", group="Moa", size="About 1.8 m tall", slice="now", reveal="islands", ageMa=0.0006, yearsBackLabel="about 600 years ago", timeChip="Recently lost · late Holocene", era="late Holocene"),
    "megalapteryx-didinus": dict(common="Upland moa", group="Moa", size="A small upland moa", slice="now", reveal="islands", ageMa=0.0005, yearsBackLabel="about 500 years ago", timeChip="Recently lost · late Holocene", era="late Holocene"),
    "megalocnus": dict(common="Cuban ground sloth", group="Ground sloth", size="Up to about 270 kg", slice="now", reveal="islands", ageMa=0.004, yearsBackLabel="about 4,000 years ago", timeChip="Recently lost · Holocene", era="Holocene"),
    "zygorhiza-kochii": dict(common="Zygorhiza", group="Early whale", size="About 5 m long", slice="33ma", reveal="plates", ageMa=36, yearsBackLabel="36 Ma", timeChip="Late Eocene · 36 million years ago", era="Late Eocene"),
    "mesohippus": dict(common="Mesohippus", group="Early horse", size="About 60 cm at the shoulder", slice="33ma", reveal="plates", ageMa=34, yearsBackLabel="34 Ma", timeChip="Early Oligocene · 34 million years ago", era="Early Oligocene"),
    "dilophosaurus-wetherilli": dict(common="Dilophosaurus", group="Theropod dinosaur", size="About 7 m long", slice="152ma", reveal="plates", ageMa=186, yearsBackLabel="186 Ma", timeChip="Early Jurassic · 186 million years ago", era="Early Jurassic"),
    "ceratosaurus-nasicornis": dict(common="Ceratosaurus", group="Theropod dinosaur", size="About 6 m long", slice="152ma", reveal="plates", ageMa=150, yearsBackLabel="150 Ma", timeChip="Late Jurassic · 150 million years ago", era="Late Jurassic"),
    "kentrosaurus-aethiopicus": dict(common="Kentrosaurus", group="Stegosaur", size="About 4.5 m long", slice="152ma", reveal="plates", ageMa=152, yearsBackLabel="152 Ma", timeChip="Late Jurassic · 152 million years ago", era="Late Jurassic"),
    "styracosaurus-albertensis": dict(common="Styracosaurus", group="Horned dinosaur", size="About 5.5 m long", slice="76ma", reveal="plates", ageMa=75, yearsBackLabel="75 Ma", timeChip="Late Cretaceous · 75 million years ago", era="Late Cretaceous"),
    "centrosaurus-apertus": dict(common="Centrosaurus", group="Horned dinosaur", size="About 5.5 m long", slice="76ma", reveal="plates", ageMa=76, yearsBackLabel="76 Ma", timeChip="Late Cretaceous · 76 million years ago", era="Late Cretaceous"),
    "protoceratops-andrewsi": dict(common="Protoceratops", group="Horned dinosaur", size="About 2.5 m long", slice="76ma", reveal="plates", ageMa=74, yearsBackLabel="74 Ma", timeChip="Late Cretaceous · 74 million years ago", era="Late Cretaceous"),
    "lambeosaurus-lambei": dict(common="Lambeosaurus", group="Duck-billed dinosaur", size="About 7.5 m long", slice="76ma", reveal="plates", ageMa=76, yearsBackLabel="76 Ma", timeChip="Late Cretaceous · 76 million years ago", era="Late Cretaceous"),
    "albertosaurus-sarcophagus": dict(common="Albertosaurus", group="Tyrannosaur", size="About 9 m long", slice="76ma", reveal="plates", ageMa=71, yearsBackLabel="71 Ma", timeChip="Late Cretaceous · 71 million years ago", era="Late Cretaceous"),
    "gallimimus-bullatus": dict(common="Gallimimus", group="Ornithomimid dinosaur", size="About 6 m long", slice="76ma", reveal="plates", ageMa=70, yearsBackLabel="70 Ma", timeChip="Late Cretaceous · 70 million years ago", era="Late Cretaceous"),
    "mosasaurus-hoffmannii": dict(common="Mosasaurus", group="Marine lizard", size="Up to about 12 m long", slice="76ma", reveal="plates", ageMa=70, yearsBackLabel="70 Ma", timeChip="Late Cretaceous · 70 million years ago", era="Late Cretaceous"),
    "tylosaurus-proriger": dict(common="Tylosaurus", group="Marine lizard", size="A large mosasaur", slice="76ma", reveal="plates", ageMa=80, yearsBackLabel="80 Ma", timeChip="Late Cretaceous · 80 million years ago", era="Late Cretaceous"),
    "rhamphorhynchus": dict(common="Rhamphorhynchus", group="Pterosaur", size="Wingspan up to about 1.8 m", slice="152ma", reveal="plates", ageMa=150, yearsBackLabel="150 Ma", timeChip="Late Jurassic · 150 million years ago", era="Late Jurassic"),
    "nothosaurus": dict(common="Nothosaurus", group="Marine reptile", size="About 4 m long", slice="218ma", reveal="plates", ageMa=230, yearsBackLabel="230 Ma", timeChip="Triassic · about 230 million years ago", era="Triassic"),
    "camarasaurus": dict(common="Camarasaurus", group="Sauropod dinosaur", size="A large Late Jurassic sauropod", slice="152ma", reveal="plates", ageMa=152, yearsBackLabel="152 Ma", timeChip="Late Jurassic · 152 million years ago", era="Late Jurassic"),
    "pachycephalosaurus-wyomingensis": dict(common="Pachycephalosaurus", group="Pachycephalosaur", size="About 4.5 m long", slice="76ma", reveal="plates", ageMa=68, yearsBackLabel="68 Ma", timeChip="Late Cretaceous · 68 million years ago", era="Late Cretaceous"),
    "tarbosaurus-bataar": dict(common="Tarbosaurus", group="Tyrannosaur", size="About 10–12 m long", slice="76ma", reveal="plates", ageMa=70, yearsBackLabel="70 Ma", timeChip="Late Cretaceous · 70 million years ago", era="Late Cretaceous"),
    "liopleurodon": dict(common="Liopleurodon", group="Pliosaur", size="A large marine reptile", slice="152ma", reveal="plates", ageMa=160, yearsBackLabel="160 Ma", timeChip="Middle to Late Jurassic · 160 million years ago", era="Jurassic"),
    "coryphodon": dict(common="Coryphodon", group="Pantodont", size="About 2.5 m long", slice="53ma", reveal="plates", ageMa=55, yearsBackLabel="55 Ma", timeChip="Paleocene–Eocene · 55 million years ago", era="early Paleogene"),
    "pelagornis": dict(common="Pelagornis", group="Bony-toothed bird", size="Among the largest flying birds", slice="14ma", reveal="plates", ageMa=20, yearsBackLabel="20 Ma", timeChip="Miocene · about 20 million years ago", era="Miocene"),
    "hyaenodon": dict(common="Hyaenodon", group="Hyaenodont", size="Wolf- to bear-sized, by species", slice="33ma", reveal="plates", ageMa=30, yearsBackLabel="30 Ma", timeChip="Eocene–Miocene · 30 million years ago", era="Paleogene"),
    "cnemiornis-calcitrans": dict(common="South Island goose", group="Flightless goose", size="About 18 kg", slice="now", reveal="islands", ageMa=0.0006, yearsBackLabel="late Holocene", timeChip="Recently lost · late Holocene", era="late Holocene"),
    "glyptotherium": dict(common="Glyptotherium", group="Glyptodont", size="About 2 m long", slice="ice", reveal="ice", ageMa=0.02, yearsBackLabel="Ice Age", timeChip="Ice Age · Pleistocene", era="Pleistocene"),
    "apatosaurus": dict(common="Apatosaurus", group="Sauropod dinosaur", size="About 22 m long", slice="152ma", reveal="plates", ageMa=152, yearsBackLabel="152 Ma", timeChip="Late Jurassic · 152 million years ago", era="Late Jurassic"),
    "canis-dirus": dict(common="Dire wolf", group="Wolf", size="About the size of the largest gray wolves", slice="ice", reveal="ice", ageMa=0.02, yearsBackLabel="Ice Age", timeChip="Ice Age · late Pleistocene", era="late Pleistocene"),
    "arctotherium": dict(common="South American short-faced bear", group="Short-faced bear", size="The largest species exceeded 1 tonne", slice="ice", reveal="ice", ageMa=0.02, yearsBackLabel="Ice Age", timeChip="Ice Age · Pleistocene", era="Pleistocene"),
    "eremotherium-laurillardi": dict(common="Eremotherium", group="Giant ground sloth", size="About 6 m long", slice="ice", reveal="ice", ageMa=0.02, yearsBackLabel="Ice Age", timeChip="Ice Age · Pleistocene", era="Pleistocene"),
    "nothrotheriops-shastensis": dict(common="Shasta ground sloth", group="Ground sloth", size="A medium-sized ground sloth", slice="ice", reveal="ice", ageMa=0.02, yearsBackLabel="Ice Age", timeChip="Ice Age · Pleistocene", era="Pleistocene"),
    "megalonyx-jeffersonii": dict(common="Jefferson's ground sloth", group="Ground sloth", size="About 3 m long", slice="ice", reveal="ice", ageMa=0.02, yearsBackLabel="Ice Age", timeChip="Ice Age · Pleistocene", era="Pleistocene"),
    "sylviornis-neocaledoniae": dict(common="Sylviornis", group="Flightless bird", size="A large flightless bird", slice="now", reveal="islands", ageMa=0.001, yearsBackLabel="late Holocene", timeChip="Recently lost · late Holocene", era="late Holocene"),
    "arsinoitherium": dict(common="Arsinoitherium", group="Embrithopod", size="About 1.75 m at the shoulder", slice="33ma", reveal="plates", ageMa=32, yearsBackLabel="32 Ma", timeChip="Early Oligocene · 32 million years ago", era="Early Oligocene"),
    "simosthenurus": dict(common="Short-faced kangaroo", group="Sthenurine kangaroo", size="About 118 kg", slice="now", reveal="islands", ageMa=0.04, yearsBackLabel="late Pleistocene", timeChip="Recently lost · late Pleistocene", era="late Pleistocene"),
    "meiolania": dict(common="Horned turtle", group="Meiolaniid turtle", size="Shell about 0.7–2 m long", slice="now", reveal="islands", ageMa=0.002, yearsBackLabel="Holocene", timeChip="Recently lost · Holocene", era="Holocene"),
    "turnagra-capensis": dict(common="South Island piopio", group="Oriole", size="A medium-sized songbird", slice="now", reveal="islands", ageMa=0.00012, yearsBackLabel="lost by 1905", timeChip="Recently lost · early 1900s", era="historic"),
    "anomalopteryx-didiformis": dict(common="Little bush moa", group="Moa", size="About 1.3 m tall", slice="now", reveal="islands", ageMa=0.00055, yearsBackLabel="about 550 years ago", timeChip="Recently lost · late Holocene", era="late Holocene"),
    "aptornis-defossor": dict(common="South Island adzebill", group="Adzebill", size="About 80 cm long", slice="now", reveal="islands", ageMa=0.0005, yearsBackLabel="late Holocene", timeChip="Recently lost · late Holocene", era="late Holocene"),
    "sceloglaux-albifacies": dict(common="Laughing owl", group="Owl", size="A large owl", slice="now", reveal="islands", ageMa=0.00011, yearsBackLabel="lost by 1914", timeChip="Recently lost · early 1900s", era="historic"),
    "diaphorapteryx-hawkinsi": dict(common="Hawkins's rail", group="Flightless rail", size="About 40 cm tall", slice="now", reveal="islands", ageMa=0.0004, yearsBackLabel="late Holocene", timeChip="Recently lost · late Holocene", era="late Holocene"),
    "alectroenas-nitidissima": dict(common="Mauritius blue pigeon", group="Pigeon", size="About 30 cm long", slice="now", reveal="islands", ageMa=0.00019, yearsBackLabel="lost in the 1830s", timeChip="Recently lost · 1830s", era="historic"),
    "coturnix-novaezelandiae": dict(common="New Zealand quail", group="Quail", size="About 22 cm long", slice="now", reveal="islands", ageMa=0.00015, yearsBackLabel="lost by 1876", timeChip="Recently lost · 1870s", era="historic"),
    "euryapteryx-curtus": dict(common="Broad-billed moa", group="Moa", size="A stout moa", slice="now", reveal="islands", ageMa=0.0006, yearsBackLabel="late Holocene", timeChip="Recently lost · late Holocene", era="late Holocene"),
}

# Existing guess hints that named a place. Pre-guess copy must stay spoiler-safe.
SAFE_HINTS = {
    "triceratops-horridus": "Earth still had a shallow inland sea through the middle of a northern continent. Drop a pin where you think Triceratops lived.",
    "velociraptor-mongoliensis": "The land looked different, with shallow seas and desert basins. Drop a pin where you think Velociraptor lived.",
    "spinosaurus-aegyptiacus": "Two southern continents were closer together, and shallow seas crossed the north. Drop a pin where you think Spinosaurus lived.",
    "iguanodon-bernissartensis": "One region was a chain of islands. Drop a pin where you think Iguanodon lived.",
    "basilosaurus-cetoides": "A shallow sea covered part of a southern coastal plain. Drop a pin where you think Basilosaurus lived.",
    "pakicetus": "An island continent was still approaching a larger landmass. Drop a pin where you think Pakicetus lived.",
}

SAFE_TIME_CHIPS = {
    "raphus-cucullatus": "Recently lost · 1600s",
    "thylacinus-cynocephalus": "Recently lost · 1900s",
    "hydrodamalis-gigas": "Recently lost · 1768",
    "ectopistes-migratorius": "Recently lost · 1914",
    "pinguinus-impennis": "Recently lost · 1800s",
    "dinornis": "Recently lost · 1400s",
    "aepyornis": "Recently lost · about 1000 CE",
}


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


def fetch_json(url: str) -> dict:
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=90) as resp:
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
        time.sleep(0.15)
    return recs


def bad_ident(rec: dict) -> bool:
    ident = str(rec.get("idn") or rec.get("tna") or "")
    low = ident.lower()
    return low.startswith("cf.") or low.startswith("aff.") or "?" in ident or "indet" in low


def haversine(a: dict, b: dict) -> float:
    r = 6371.0088
    lat1, lat2 = math.radians(a["lat"]), math.radians(b["lat"])
    dlat = lat2 - lat1
    dlng = math.radians(b["lng"] - a["lng"])
    h = math.sin(dlat / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlng / 2) ** 2
    return 2 * r * math.asin(min(1, math.sqrt(h)))


def cluster(sites: list[dict], km: float = 20.0) -> list[dict]:
    kept: list[dict] = []
    for site in sites:
        if any(haversine(site, other) < km for other in kept):
            continue
        kept.append(site)
    return kept


def spread(sites: list[dict], cap: int = 60) -> list[dict]:
    if len(sites) <= cap:
        return sites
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


def slerp(a: tuple[float, float], b: tuple[float, float], t: float) -> tuple[float, float]:
    def to_vec(lng: float, lat: float) -> tuple[float, float, float]:
        lon = math.radians(lng)
        la = math.radians(lat)
        cl = math.cos(la)
        return (cl * math.cos(lon), cl * math.sin(lon), math.sin(la))

    va = to_vec(*a)
    vb = to_vec(*b)
    dot = max(-1.0, min(1.0, va[0] * vb[0] + va[1] * vb[1] + va[2] * vb[2]))
    omega = math.acos(dot)
    if omega < 1e-6:
        lng = a[0] + (b[0] - a[0]) * t
        lat = a[1] + (b[1] - a[1]) * t
        return (round(lng, 4), round(lat, 4))
    so = math.sin(omega)
    s0 = math.sin((1 - t) * omega) / so
    s1 = math.sin(t * omega) / so
    x = s0 * va[0] + s1 * vb[0]
    y = s0 * va[1] + s1 * vb[1]
    z = s0 * va[2] + s1 * vb[2]
    lat = math.degrees(math.atan2(z, math.sqrt(x * x + y * y)))
    lng = math.degrees(math.atan2(y, x))
    return (round(lng, 4), round(lat, 4))


def add_paths(sites: list[dict]) -> None:
    for site in sites:
        start = (site["paleoLng"], site["paleoLat"])
        end = (site["lng"], site["lat"])
        site["path"] = [list(slerp(start, end, i / PATH_STEPS)) for i in range(PATH_STEPS + 1)]


def file_title(source_url: str) -> str:
    path = urllib.parse.unquote(source_url.split("/wiki/")[-1])
    return path.replace("_", " ")


def credit_from_manifest(row: dict) -> dict:
    title = file_title(row["sourceUrl"])
    if not title.lower().startswith("file:"):
        title = f"File:{title}"
    return {
        "title": title,
        "artist": row.get("author") or "Unknown",
        "license": row.get("license") or "Unknown",
        "page": row["sourceUrl"].replace("%3A", ":").replace("%2C", ","),
    }


def clean_text(value: str | None, limit: int = 220) -> str | None:
    if not value:
        return None
    sentences = re.split(r"(?<=[.!?])\s+", value.strip())
    kept = [s.strip() for s in sentences if s.strip() and not HEDGE.search(s)]
    text = " ".join(kept).strip()
    text = re.sub(r"\s+", " ", text)
    if len(text) < 8:
        return None
    if len(text) > limit:
        cut = text[: limit - 1].rsplit(" ", 1)[0]
        text = cut.rstrip(" ,;:") + "…"
    return text


def clean_diet(value: str | None) -> str | None:
    text = clean_text(value, 180)
    if not text or not DIET_OK.search(text):
        return None
    return text


def profile_from_fact(fact: dict, fallback_size: str, fallback_group: str) -> dict:
    size = clean_text(fact.get("size"), 90) or fallback_size
    group = clean_text(fact.get("group"), 60) or fallback_group
    profile = {
        "group": group,
        "size": size,
        "lived": clean_text(fact.get("lived"), 200),
        "diet": clean_diet(fact.get("diet")),
        "world": clean_text(fact.get("habitat"), 200),
        "fossilsFound": clean_text(fact.get("foundToday"), 200),
        "extinction": clean_text(fact.get("extinction"), 200),
        "closestLivingRelatives": clean_text(fact.get("closestLivingRelatives"), 180),
        "surprisingFact": clean_text(fact.get("surprisingFact"), 200),
        "intro": clean_text(fact.get("intro"), 240),
        "sources": fact.get("sources") or [],
    }
    return {k: v for k, v in profile.items() if v}


def guess_hint(common: str, pack: str) -> str:
    if pack == "ice":
        return f"Continents were almost where they are now. Ice and lower sea level changed the map. Drop a pin where you think the {common.lower()} lived."
    if pack == "recent":
        return f"Drop a pin where you think the {common.lower()} lived."
    if pack == "after":
        return f"The continents were closer to today's map, but not the same. Drop a pin where you think {common} lived."
    return f"Drop a pin where you think {common} lived."


def why_copy(pack: str, common: str) -> tuple[str, str, str, str]:
    if pack == "ice":
        return (
            "Ice and sea level",
            f"Continents had almost reached today's positions. Ice sheets and lower sea level changed coasts and land bridges while the {common.lower()} was alive. The fossils stayed in the rock as the ice later melted.",
            "Ice Age Earth",
            "Today's continents and coasts",
        )
    if pack == "recent":
        return (
            "Islands and people",
            f"By this time the map was close to today's. The {common.lower()} disappeared after people reached its range, through hunting, introduced animals, or habitat change.",
            "Recent range",
            "Today",
        )
    return (
        "The fossils rode with the plate",
        f"The bones of {common} were buried in rock on a moving plate. As the plate drifted, the rock and the fossils moved with it to the places mapped today.",
        "Then",
        "Now",
    )


def collect_sites(name: str, age_ma: float) -> list[dict]:
    sites = []
    for rec in pbdb_records(name):
        if bad_ident(rec):
            continue
        try:
            lng = float(rec["lng"])
            lat = float(rec["lat"])
        except (KeyError, TypeError, ValueError):
            continue
        paleo_lng = rec.get("pln")
        paleo_lat = rec.get("pla")
        if age_ma >= 2.6:
            if paleo_lng is None or paleo_lat is None:
                continue
            plng, plat = float(paleo_lng), float(paleo_lat)
        else:
            plng = float(paleo_lng) if paleo_lng is not None else lng
            plat = float(paleo_lat) if paleo_lat is not None else lat
        sites.append({
            "lng": round(lng, 4),
            "lat": round(lat, 4),
            "paleoLng": round(plng, 4),
            "paleoLat": round(plat, 4),
            "oid": rec.get("oid"),
        })
    clustered = spread(cluster(sites))
    if len(clustered) < 3:
        clustered = spread(cluster(sites, km=5.0))
    if len(clustered) < 3:
        clustered = spread(sites)
    return clustered


def main() -> None:
    manifest = {row["slug"]: row for row in json.loads((STAGING / "manifest.json").read_text())}
    facts = {row["slug"]: row for row in json.loads((STAGING / "species-facts.json").read_text())["species"]}
    newcomers = json.loads((STAGING / "new-species.json").read_text())["species"]
    payload = json.loads(CATALOG.read_text())
    existing = payload["species"]
    if len(existing) != 40:
        raise SystemExit(f"expected 40 existing species, found {len(existing)}")

    PLATE_DIR.mkdir(parents=True, exist_ok=True)
    PHOTO_DIR.mkdir(parents=True, exist_ok=True)

    updated = []
    for species in existing:
        slug = species["id"]
        row = manifest[slug]
        fact = facts[slug]
        plate_src = STAGING / row["plate"]
        plate_dest = PLATE_DIR / f"{slug}.webp"
        plate_dest.write_bytes(plate_src.read_bytes())
        derived = bool(row.get("derivedFromExisting"))
        photo_path = PHOTO_DIR / f"{slug}.webp"
        species["plate"] = f"/deep-time/plates/{slug}.webp"
        species["image"] = species["plate"]
        species["derivedFromPhoto"] = derived
        species["plateCredit"] = credit_from_manifest(row)
        species["imageCredit"] = species["plateCredit"]
        if derived:
            species.pop("photo", None)
            species.pop("photoCredit", None)
        else:
            if not photo_path.exists():
                raise SystemExit(f"missing existing photo for {slug}")
            species["photo"] = f"/deep-time/specimens/{slug}.webp"
            species["photoCredit"] = species.get("photoCredit") or {
                "title": species["imageCredit"]["title"],
                "artist": species["imageCredit"]["artist"],
                "license": species["imageCredit"]["license"],
                "page": species["imageCredit"]["page"],
            }
            # imageCredit now follows the plate, the primary view.
            species["imageCredit"] = species["plateCredit"]
        if slug in SAFE_HINTS:
            species["guessHint"] = SAFE_HINTS[slug]
        if slug in SAFE_TIME_CHIPS:
            species["timeChip"] = SAFE_TIME_CHIPS[slug]
        profile = profile_from_fact(fact, species["size"], species["group"])
        species["profile"] = profile
        if profile.get("size"):
            species["size"] = profile["size"] if len(profile["size"]) <= 42 else species["size"]
        if profile.get("group"):
            species["group"] = profile["group"]
        updated.append(species)

    # Preserve photo credits captured before overwrite. Re-read original catalog credits.
    original = {s["id"]: s for s in json.loads(CATALOG.read_text())["species"]}
    for species in updated:
        if species.get("photo"):
            old = original[species["id"]]["imageCredit"]
            species["photoCredit"] = old

    new_rows = []
    dropped = list(payload.get("dropped") or [])
    for row in newcomers:
        slug = row["slug"]
        meta = NEW_META[slug]
        fact = facts[slug]
        print("pbdb", slug, row["scientificName"], flush=True)
        sites = collect_sites(row["scientificName"], meta["ageMa"])
        pbdb_name = row["scientificName"]
        if len(sites) < 3 and " " in pbdb_name:
            genus = pbdb_name.split()[0]
            print("  genus fallback", genus, flush=True)
            sites = collect_sites(genus, meta["ageMa"])
            pbdb_name = genus
        if len(sites) < 3:
            dropped.append({"name": meta["common"], "reason": f"Only {len(sites)} curated PBDB sites after filtering."})
            print("  DROP", slug, len(sites))
            continue
        print("  sites", len(sites), "from", pbdb_name, flush=True)
        add_paths(sites)
        plate_dest = PLATE_DIR / f"{slug}.webp"
        plate_dest.write_bytes((STAGING / row["plate"]).read_bytes())
        why_title, why, then_caption, now_caption = why_copy(row["pack"], meta["common"])
        profile = profile_from_fact(fact, meta["size"], meta["group"])
        new_rows.append({
            "id": slug,
            "pack": row["pack"],
            "slice": meta["slice"],
            "reveal": meta["reveal"],
            "common": meta["common"],
            "binomial": row["scientificName"],
            "group": meta["group"],
            "size": meta["size"],
            "timeChip": meta["timeChip"],
            "ageMa": meta["ageMa"],
            "yearsBackLabel": meta["yearsBackLabel"],
            "guessHint": guess_hint(meta["common"], row["pack"]),
            "lived": profile.get("lived") or fact.get("lived") or meta["timeChip"],
            "whyTitle": why_title,
            "why": why,
            "thenCaption": then_caption,
            "nowCaption": now_caption,
            "sites": sites,
            "siteCount": len(sites),
            "image": f"/deep-time/plates/{slug}.webp",
            "plate": f"/deep-time/plates/{slug}.webp",
            "derivedFromPhoto": True,
            "imageCredit": credit_from_manifest(row),
            "plateCredit": credit_from_manifest(row),
            "sources": sources_for_pack(row["pack"]),
            "profile": profile,
        })
        time.sleep(0.2)

    if len(new_rows) != 64:
        raise SystemExit(f"expected 64 new species, built {len(new_rows)}")

    species = updated + new_rows
    payload["species"] = species
    payload["count"] = len(species)
    payload["dropped"] = dropped
    payload["generatedFrom"] = (
        "PBDB + Wikimedia Commons plates + EarthByte Cao 2017 + Natural Earth + Batchelor 2019 ice"
    )
    CATALOG.write_text(json.dumps(payload, indent=2) + "\n")

    # Drop unused museum photos that are no longer a secondary view.
    keep_photos = {f"{s['id']}.webp" for s in species if s.get("photo")}
    for leftover in PHOTO_DIR.glob("*"):
        if leftover.name not in keep_photos:
            leftover.unlink()
    print("wrote", CATALOG, "count", len(species), "photos kept", len(keep_photos))


if __name__ == "__main__":
    main()
