#!/usr/bin/env python3
"""Precompute Deep Time paleogeography rasters, XYZ tiles, and globe thumbnails.

Sources (all CC BY):
- Cao et al. 2017 reconstructed paleogeography GeoTIFFs, EarthByte / Matthews 2016
- Natural Earth 50m land (public domain) for Ice Age and today
- Batchelor et al. 2019 LGM ice outlines, CC BY 4.0

No plate model runs in the browser. Output is static files under public/deep-time/.
"""

from __future__ import annotations

import json
import math
import os
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
import shapefile

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "deep-time"
CAO_DIR = Path("/tmp/deeptime-src/cao/bg-2017-94-supplement/Reconstructed_Paleogeog_Matthews2016_Revised_402_2Ma_GeoTiffs")
NE_LAND = Path("/tmp/deeptime-src/ne/ne_50m_land.shp")
ICE_GEOJSON = Path("/tmp/deeptime-src/ice/ice_outlines.geojson")

EQ_W, EQ_H = 4096, 2048
THUMB = 512

OCEAN = np.array([7, 24, 46], dtype=np.uint8)
SHELF = np.array([16, 48, 74], dtype=np.uint8)
LAND = np.array([196, 164, 106], dtype=np.uint8)
MOUNT = np.array([158, 122, 72], dtype=np.uint8)
ICE = np.array([232, 238, 242], dtype=np.uint8)
SPACE = np.array([0, 0, 15], dtype=np.uint8)

# Cao colours in the published GeoTIFFs
CAO_OCEAN = (0, 104, 139)
CAO_SHELF = (173, 216, 230)
CAO_LAND = (255, 255, 0)
CAO_MOUNT = (255, 165, 0)
CAO_ICE = (223, 223, 255)
CAO_LINE = (153, 153, 153)

SLICES = {
    "218ma": {"kind": "cao", "file": "PaleogeogRecon_Matthews2016_218Ma.tiff", "label": "218 million years ago"},
    "152ma": {"kind": "cao", "file": "PaleogeogRecon_Matthews2016_152Ma.tiff", "label": "152 million years ago"},
    "126ma": {"kind": "cao", "file": "PaleogeogRecon_Matthews2016_126Ma.tiff", "label": "126 million years ago"},
    "90ma": {"kind": "cao", "file": "PaleogeogRecon_Matthews2016_90Ma.tiff", "label": "90 million years ago"},
    "76ma": {"kind": "cao", "file": "PaleogeogRecon_Matthews2016_76Ma.tiff", "label": "66 million years ago"},
    "53ma": {"kind": "cao", "file": "PaleogeogRecon_Matthews2016_53Ma.tiff", "label": "53 million years ago"},
    "33ma": {"kind": "cao", "file": "PaleogeogRecon_Matthews2016_33Ma.tiff", "label": "34 million years ago"},
    "14ma": {"kind": "cao", "file": "PaleogeogRecon_Matthews2016_14Ma.tiff", "label": "14 million years ago"},
    "6ma": {"kind": "cao", "file": "PaleogeogRecon_Matthews2016_6Ma.tiff", "label": "6 million years ago"},
    "ice": {"kind": "ice", "label": "about 20,000 years ago"},
    "now": {"kind": "now", "label": "today"},
}


def restyle_cao(path: Path) -> Image.Image:
    src = Image.open(path).convert("RGB")
    arr = np.asarray(src)
    out = np.zeros_like(arr)
    rgb = arr.astype(np.int16)

    def mask_for(color: tuple[int, int, int], tol: int = 18) -> np.ndarray:
        delta = np.abs(rgb - np.array(color, dtype=np.int16))
        return np.all(delta <= tol, axis=2)

    ocean = mask_for(CAO_OCEAN, 22)
    shelf = mask_for(CAO_SHELF, 22)
    land = mask_for(CAO_LAND, 22)
    mount = mask_for(CAO_MOUNT, 22)
    ice = mask_for(CAO_ICE, 22)
    line = mask_for(CAO_LINE, 18)
    known = ocean | shelf | land | mount | ice | line

    out[ocean] = OCEAN
    out[shelf] = SHELF
    out[land] = LAND
    out[mount] = MOUNT
    out[ice] = ICE

    # Reconstructed present-day coastline hairlines: paint with nearby land/shelf
    # so the globe reads as paleogeography rather than a GIS overlay.
    if line.any():
        landish = land | mount | ice
        # Dilate land mask cheaply via max filter on a binary image.
        land_img = Image.fromarray((landish.astype(np.uint8) * 255), mode="L")
        near_land = np.asarray(land_img.filter(ImageFilter.MaxFilter(5))) > 0
        out[line & near_land] = LAND
        out[line & ~near_land] = SHELF

    leftover = ~known
    if leftover.any():
        # Any unclassified pixel falls back to ocean so the raster stays clean.
        out[leftover] = OCEAN

    img = Image.fromarray(out, mode="RGB")
    img = img.resize((EQ_W, EQ_H), Image.Resampling.LANCZOS)
    return img.filter(ImageFilter.SMOOTH_MORE)


def draw_natural_earth(ice: bool) -> Image.Image:
    img = Image.new("RGB", (EQ_W, EQ_H), tuple(OCEAN.tolist()))
    draw = ImageDraw.Draw(img)
    reader = shapefile.Reader(str(NE_LAND))
    for shape in reader.shapes():
        parts = list(shape.parts) + [len(shape.points)]
        for i in range(len(parts) - 1):
            ring = shape.points[parts[i] : parts[i + 1]]
            if len(ring) < 3:
                continue
            pix = [((lng + 180.0) / 360.0 * EQ_W, (90.0 - lat) / 180.0 * EQ_H) for lng, lat in ring]
            draw.polygon(pix, fill=tuple(LAND.tolist()))
    if ice:
        data = json.loads(ICE_GEOJSON.read_text())
        feature = next(f for f in data["features"] if f["properties"].get("key") == "lgm")
        geom = feature["geometry"]
        polys = geom["coordinates"] if geom["type"] == "MultiPolygon" else [geom["coordinates"]]
        overlay = Image.new("RGBA", (EQ_W, EQ_H), (0, 0, 0, 0))
        odraw = ImageDraw.Draw(overlay)
        for poly in polys:
            if not poly:
                continue
            ring = poly[0]
            pix = [((lng + 180.0) / 360.0 * EQ_W, (90.0 - lat) / 180.0 * EQ_H) for lng, lat in ring]
            if len(pix) >= 3:
                odraw.polygon(pix, fill=(232, 238, 242, 235))
        img = Image.alpha_composite(img.convert("RGBA"), overlay).convert("RGB")
    return img.filter(ImageFilter.SMOOTH)


def lonlat_to_pixel(lng: float, lat: float, w: int, h: int) -> tuple[float, float]:
    x = (lng + 180.0) / 360.0 * w
    y = (90.0 - lat) / 180.0 * h
    return x, y


def mercator_lat(y_norm: float) -> float:
    # y_norm in 0..1 from north
    n = math.pi * (1 - 2 * y_norm)
    return math.degrees(math.atan(math.sinh(n)))


def write_tiles(eq: Image.Image, slice_id: str) -> None:
    src = np.asarray(eq)
    h, w = src.shape[:2]
    max_z = 4
    px = (np.arange(256) + 0.5) / 256.0
    for z in range(max_z + 1):
        n = 2**z
        for x in range(n):
            lngs = ((x + px) / n) * 360.0 - 180.0
            sx = np.clip(((lngs + 180.0) / 360.0 * (w - 1)).astype(np.int32), 0, w - 1)
            for y in range(n):
                y_norm = (y + px) / n
                lats = np.array([mercator_lat(v) for v in y_norm])
                tile = np.zeros((256, 256, 3), dtype=np.uint8)
                valid = (lats <= 85.05112878) & (lats >= -85.05112878)
                sy = np.clip(((90.0 - lats) / 180.0 * (h - 1)).astype(np.int32), 0, h - 1)
                sampled = src[sy][:, sx]
                tile[valid] = sampled[valid]
                tile[~valid] = SPACE
                dest = OUT / "tiles" / slice_id / str(z) / str(x)
                dest.mkdir(parents=True, exist_ok=True)
                Image.fromarray(tile, mode="RGB").save(dest / f"{y}.webp", "WEBP", quality=74, method=4)


def globe_thumbnail(eq: Image.Image, dest: Path, center_lng: float = -40.0) -> None:
    src = np.asarray(eq)
    h, w = src.shape[:2]
    yy, xx = np.mgrid[0:THUMB, 0:THUMB]
    cx = cy = (THUMB - 1) / 2
    radius = THUMB * 0.46
    nx = (xx - cx) / radius
    ny = (cy - yy) / radius
    rr = nx * nx + ny * ny
    mask = rr <= 1
    nz = np.sqrt(np.clip(1 - rr, 0, 1))
    lat = np.degrees(np.arcsin(np.clip(ny, -1, 1)))
    lng = np.degrees(np.arctan2(nx, nz) + math.radians(center_lng))
    lng = (lng + 540) % 360 - 180
    sx = np.clip(((lng + 180) / 360 * (w - 1)).astype(np.int32), 0, w - 1)
    sy = np.clip(((90 - lat) / 180 * (h - 1)).astype(np.int32), 0, h - 1)
    shade = (0.55 + 0.45 * nz)[..., None]
    rgb = np.clip(src[sy, sx].astype(np.float32) * shade, 0, 255).astype(np.uint8)
    out = np.zeros((THUMB, THUMB, 4), dtype=np.uint8)
    out[mask, :3] = rgb[mask]
    out[mask, 3] = 255
    dest.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(out, mode="RGBA").save(dest, "PNG")


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "eq").mkdir(exist_ok=True)
    meta = {}
    for slice_id, spec in SLICES.items():
        print("building", slice_id, flush=True)
        if spec["kind"] == "cao":
            img = restyle_cao(CAO_DIR / spec["file"])
        elif spec["kind"] == "ice":
            img = draw_natural_earth(True)
        else:
            img = draw_natural_earth(False)
        eq_path = OUT / "eq" / f"{slice_id}.webp"
        img.save(eq_path, "WEBP", quality=78, method=4)
        write_tiles(img, slice_id)
        globe_thumbnail(img, OUT / "globes" / f"{slice_id}.png")
        meta[slice_id] = {"label": spec["label"], "kind": spec["kind"]}
    (OUT / "slices.json").write_text(json.dumps(meta, indent=2) + "\n")
    print("done", OUT)


if __name__ == "__main__":
    main()
