#!/usr/bin/env python3
"""Render then/now globe cards framed on each species' fossil centroid."""

from __future__ import annotations

import json
import math
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
CATALOG = ROOT / "src" / "data" / "deepTime" / "catalog.json"
TILES = ROOT / "public" / "deep-time" / "tiles"
OUT = ROOT / "public" / "deep-time" / "globes" / "species"
THUMB = 320
SPACE = np.array([0, 0, 15], dtype=np.uint8)


def mercator_lat(y_norm: float) -> float:
    return math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * y_norm))))


def stitch_slice(slice_id: str, zoom: int = 3) -> np.ndarray:
    n = 2**zoom
    canvas = np.zeros((n * 256, n * 256, 3), dtype=np.uint8)
    for x in range(n):
        for y in range(n):
            tile = Image.open(TILES / slice_id / str(zoom) / str(x) / f"{y}.webp").convert("RGB")
            canvas[y * 256 : (y + 1) * 256, x * 256 : (x + 1) * 256] = np.asarray(tile)
    return canvas


def sample_mercator(src: np.ndarray, lng: np.ndarray, lat: np.ndarray) -> np.ndarray:
    h, w = src.shape[:2]
    sx = np.clip(((lng + 180) / 360 * (w - 1)).astype(np.int32), 0, w - 1)
    lat_c = np.clip(lat, -85.05112878, 85.05112878)
    merc = (1 - np.log(np.tan(np.radians(lat_c)) + 1 / np.cos(np.radians(lat_c))) / math.pi) / 2
    sy = np.clip((merc * (h - 1)).astype(np.int32), 0, h - 1)
    return src[sy, sx]


def globe_thumbnail(src: np.ndarray, dest: Path, center_lng: float, center_lat: float) -> None:
    yy, xx = np.mgrid[0:THUMB, 0:THUMB]
    cx = cy = (THUMB - 1) / 2
    radius = THUMB * 0.46
    nx = (xx - cx) / radius
    ny = (cy - yy) / radius
    rr = nx * nx + ny * ny
    mask = rr <= 1
    nz = np.sqrt(np.clip(1 - rr, 0, 1))
    lat0 = math.radians(center_lat)
    lng0 = math.radians(center_lng)
    # Rotate the view so the fossil centroid faces the camera.
    x = nx
    y = ny * math.cos(lat0) + nz * math.sin(lat0)
    z = -ny * math.sin(lat0) + nz * math.cos(lat0)
    lat = np.degrees(np.arcsin(np.clip(y, -1, 1)))
    lng = np.degrees(np.arctan2(x, z) + lng0)
    lng = (lng + 540) % 360 - 180
    rgb = sample_mercator(src, lng, lat)
    shade = (0.55 + 0.45 * nz)[..., None]
    shaded = np.clip(rgb.astype(np.float32) * shade, 0, 255).astype(np.uint8)
    out = np.zeros((THUMB, THUMB, 4), dtype=np.uint8)
    out[mask, :3] = shaded[mask]
    out[mask, 3] = 255
    dest.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(out, mode="RGBA").save(dest, "PNG")


def centroid(points: list[tuple[float, float]]) -> tuple[float, float]:
    x = y = z = 0.0
    for lng, lat in points:
        la = math.radians(lat)
        lo = math.radians(lng)
        x += math.cos(la) * math.cos(lo)
        y += math.cos(la) * math.sin(lo)
        z += math.sin(la)
    return math.degrees(math.atan2(y, x)), math.degrees(math.atan2(z, math.hypot(x, y)))


def main() -> None:
    catalog = json.loads(CATALOG.read_text())
    cache: dict[str, np.ndarray] = {}
    needed = {species["slice"] for species in catalog["species"]} | {"now"}
    for slice_id in sorted(needed):
        print("stitch", slice_id, flush=True)
        cache[slice_id] = stitch_slice(slice_id)
    for species in catalog["species"]:
        paleo = [(site["paleoLng"], site["paleoLat"]) for site in species["sites"]]
        modern = [(site["lng"], site["lat"]) for site in species["sites"]]
        then_lng, then_lat = centroid(paleo)
        now_lng, now_lat = centroid(modern)
        globe_thumbnail(cache[species["slice"]], OUT / f"{species['id']}-then.png", then_lng, then_lat)
        globe_thumbnail(cache["now"], OUT / f"{species['id']}-now.png", now_lng, now_lat)
        print(species["id"], flush=True)
    print("done", OUT)


if __name__ == "__main__":
    main()
