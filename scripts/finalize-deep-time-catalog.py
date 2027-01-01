#!/usr/bin/env python3
"""Compress Deep Time specimens and precompute fossil drift paths."""

from __future__ import annotations

import json
import math
import re
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
CATALOG = ROOT / "src" / "data" / "deepTime" / "catalog.json"
IMG_DIR = ROOT / "public" / "deep-time" / "specimens"
EQ_DIR = ROOT / "public" / "deep-time" / "eq"
MAX_EDGE = 1400
PATH_STEPS = 8


def strip_html(value: str) -> str:
    text = re.sub(r"<[^>]+>", " ", value or "")
    text = re.sub(r"\s+", " ", text).strip()
    return text[:240]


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


def compress_image(src: Path, dest: Path) -> None:
    image = Image.open(src).convert("RGBA")
    image.thumbnail((MAX_EDGE, MAX_EDGE), Image.Resampling.LANCZOS)
    dest.parent.mkdir(parents=True, exist_ok=True)
    image.save(dest, "WEBP", quality=78, method=6)


def main() -> None:
    payload = json.loads(CATALOG.read_text())
    for species in payload["species"]:
        current = ROOT / "public" / species["image"].lstrip("/")
        dest = IMG_DIR / f"{species['id']}.webp"
        if current.exists():
            compress_image(current, dest)
        elif not dest.exists():
            raise SystemExit(f"missing image for {species['id']}")
        species["image"] = f"/deep-time/specimens/{species['id']}.webp"
        credit = species.get("imageCredit") or {}
        credit["artist"] = strip_html(str(credit.get("artist") or "Unknown"))
        species["imageCredit"] = credit
        for site in species["sites"]:
            start = (site["paleoLng"], site["paleoLat"])
            end = (site["lng"], site["lat"])
            site["path"] = [slerp(start, end, i / PATH_STEPS) for i in range(PATH_STEPS + 1)]
    payload["count"] = len(payload["species"])
    CATALOG.write_text(json.dumps(payload, indent=2) + "\n")

    for leftover in IMG_DIR.glob("*"):
        if leftover.suffix.lower() != ".webp":
            leftover.unlink()
    if EQ_DIR.exists():
        for leftover in EQ_DIR.glob("*"):
            leftover.unlink()
        EQ_DIR.rmdir()
    print("finalized", payload["count"], "species")


if __name__ == "__main__":
    main()
