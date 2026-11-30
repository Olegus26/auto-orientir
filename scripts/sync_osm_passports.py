#!/usr/bin/env python3
"""
Паспорта домов Харькова из OpenStreetMap (Overpass) -> data/house_passports.json
Матч: каждый дом реестра (houses.json) -> ближайшее здание OSM (центр) в радиусе MAX_M.
Запуск: python scripts/sync_osm_passports.py [--cache scratch.json]
"""
import json, math, os, sys, time, urllib.parse, urllib.request
from collections import Counter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(ROOT, "data", "_osm_buildings_raw.json")
OUT = os.path.join(ROOT, "data", "house_passports.json")
MIRRORS = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.private.coffee/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
]
BBOX = (49.82, 36.08, 50.12, 36.46)  # S W N E
TILES = 3
MAX_M = 30

def fetch_tile(s, w, n, e):
    q = f'[out:json][timeout:120];(way["building"]({s},{w},{n},{e}););out center tags;'
    data = urllib.parse.urlencode({"data": q}).encode()
    for attempt in range(6):
        m = MIRRORS[attempt % len(MIRRORS)]
        try:
            req = urllib.request.Request(m, data=data, headers={"User-Agent": "AutoOrientir/1.0 (kharkiv housing registry)"})
            return json.loads(urllib.request.urlopen(req, timeout=150).read().decode())["elements"]
        except Exception as ex:
            print(f"  retry {attempt} {m}: {ex}")
            time.sleep(5 * (attempt + 1))
    raise RuntimeError("overpass failed")

def download():
    if os.path.exists(CACHE):
        return json.load(open(CACHE, encoding="utf-8"))
    s0, w0, n0, e0 = BBOX
    ds, dw = (n0 - s0) / TILES, (e0 - w0) / TILES
    seen, out = set(), []
    for i in range(TILES):
        for j in range(TILES):
            els = fetch_tile(s0 + i * ds, w0 + j * dw, s0 + (i + 1) * ds, w0 + (j + 1) * dw)
            for e in els:
                if e["id"] in seen: continue
                seen.add(e["id"])
                c = e.get("center")
                if c: out.append({"lat": c["lat"], "lon": c["lon"], "t": e.get("tags", {})})
            print(f"tile {i},{j}: total {len(out)}")
            time.sleep(2)
    json.dump(out, open(CACHE, "w", encoding="utf-8"), ensure_ascii=False)
    return out

WALL = {"brick": "кирпич", "panel": "панель", "concrete": "железобетон", "reinforced_concrete": "железобетон",
        "concrete_panel": "панель", "precast_concrete": "панель", "monolith": "монолит", "cinder_block": "газоблок",
        "aerated_concrete": "газоблок", "block": "газоблок", "stone": "кирпич"}
MULTI = {"apartments", "residential", "dormitory", "yes"}
KIND = {"apartments": "multi", "dormitory": "multi", "residential": "multi", "house": "private", "detached": "private",
        "semidetached_house": "private", "terrace": "private", "bungalow": "private", "farm": "private",
        "garage": "garage", "garages": "garage", "commercial": "commercial", "retail": "commercial",
        "office": "commercial", "industrial": "commercial", "warehouse": "commercial", "supermarket": "commercial"}

def levels(t):
    try: return int(float(str(t.get("building:levels", "")).replace(",", ".").split(";")[0]))
    except Exception: return None

def year(t):
    for k in ("start_date", "building:year", "construction_date"):
        v = t.get(k, "")
        if v[:4].isdigit(): return int(v[:4])
    return None

def main():
    blds = download()
    print("OSM buildings:", len(blds))
    cell = 0.002
    grid = {}
    for b in blds:
        grid.setdefault((int(b["lat"] / cell), int(b["lon"] / cell)), []).append(b)
    houses = json.load(open(os.path.join(ROOT, "data", "houses.json"), encoding="utf-8"))
    kc = math.cos(math.radians(50)) * 111320
    passports, stats = {}, Counter()
    for sid, hs in houses.items():
        for label, info in hs.items():
            lat, lon = info[0], info[1]
            best, bd = None, 1e9
            for di in (-1, 0, 1):
                for dj in (-1, 0, 1):
                    for b in grid.get((int(lat / cell) + di, int(lon / cell) + dj), ()):
                        d = math.hypot((b["lat"] - lat) * 111320, (b["lon"] - lon) * kc)
                        if d < bd: best, bd = b, d
            stats["houses"] += 1
            if not best or bd > MAX_M:
                stats["no_building"] += 1
                continue
            t = best["t"]
            kind = KIND.get(t.get("building"), "other")
            rec = {"kind": kind}
            lv, yr = levels(t), year(t)
            wm = WALL.get(t.get("building:material", "")) or WALL.get(t.get("building:facade:material", ""))
            if lv: rec["floors"] = lv
            if yr: rec["year"] = yr
            if wm: rec["walls"] = wm
            if t.get("design:ref") or t.get("building:architecture"): rec["series"] = t.get("design:ref") or t.get("building:architecture")
            stats[f"kind_{kind}"] += 1
            for k in ("floors", "year", "walls", "series"):
                if k in rec: stats[f"{kind}_{k}"] += 1
            if len(rec) > 1:
                passports.setdefault(sid, {})[label] = rec
    json.dump(passports, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    for k, v in sorted(stats.items()): print(f"{k:28} {v}")

if __name__ == "__main__":
    main()
