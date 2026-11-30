#!/usr/bin/env python3
"""
Этажность домов Харькова из OSM -> data/house_floors.json
Строгое сопоставление БЕЗ угадывания по соседним зданиям:
  1) Если в OSM указаны И улица (addr:street, включая старые названия улицы из streets.json),
     И точный номер дома (addr:housenumber) в пределах 450 м от точки реестра (покрывает длинные
     многоподъездные дома на 10–18 подъездов, чей геометрический центр дальше 80 м от края дома).
  2) Если addr:street в OSM не заполнен — точное совпадение addr:housenumber в радиусе 80 м
     (при условии однозначной этажности).
"""
import json
import math
import os
import re
from collections import Counter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LAT = str.maketrans("ABCEHKMOPTXabcehkmoptxIi", "АВСЕНКМОРТХавсенкмортхІі")

STOP_STREET_WORDS = {
    "вулиця", "вул", "улица", "ул", "проспект", "просп", "прт", "пр",
    "провулок", "пров", "переулок", "пер", "бульвар", "бр", "бул",
    "шосе", "шоссе", "набережна", "набережная", "наб", "майдан",
    "площа", "площадь", "пл", "узвіз", "спуск", "вїзд", "въезд", "вд",
    "проїзд", "проезд", "прд", "тупик", "туп", "алея", "аллея",
}


def norm_house(s: str) -> str:
    s = str(s or "").upper().translate(LAT)
    s = re.sub(r"КОРП(?:УС|\.)?\s*№?\s*", "К", s)
    return re.sub(r"[\s\-/,.№\"'«»]", "", s)


def norm_street_name(s: str) -> str:
    s = str(s or "").lower().translate(LAT)
    s = re.sub(r"['’ʼ`\"«».,()\-]", " ", s)
    tokens = [w for w in s.split() if w and w not in STOP_STREET_WORDS]
    return " ".join(tokens)


def parse_levels(tags: dict):
    raw = str(tags.get("building:levels", "")).strip()
    if not raw:
        return None
    try:
        v = int(float(raw.replace(",", ".").split(";")[0]))
        return v if 1 <= v <= 50 else None
    except Exception:
        return None


def main():
    blds = json.load(open(os.path.join(ROOT, "data", "_osm_buildings_raw.json"), encoding="utf-8"))
    streets = json.load(open(os.path.join(ROOT, "data", "streets.json"), encoding="utf-8"))
    houses = json.load(open(os.path.join(ROOT, "data", "houses.json"), encoding="utf-8"))

    # Map street_id -> set of normalized street names (current + historical)
    street_names_by_id = {}
    for st in streets:
        sid = str(st["street_id"])
        names = {norm_street_name(st.get("current_name", ""))}
        for old in st.get("old_names") or []:
            old_clean = re.sub(r"\(.*?\)", "", old)
            if norm_street_name(old_clean):
                names.add(norm_street_name(old_clean))
        names.discard("")
        street_names_by_id[sid] = names

    by_num = {}
    for b in blds:
        t = b.get("t") or {}
        num = t.get("addr:housenumber")
        lv = parse_levels(t)
        if not num or not lv:
            continue
        nh = norm_house(num)
        if not nh:
            continue
        osm_st = norm_street_name(t.get("addr:street") or t.get("addr:street:uk") or t.get("addr:street:ru") or "")
        by_num.setdefault(nh, []).append((b["lat"], b["lon"], lv, osm_st))

    kc = math.cos(math.radians(50.0)) * 111320.0
    out = {}
    stats = Counter()

    for sid, hs in houses.items():
        valid_st_names = street_names_by_id.get(sid, set())
        for label, info in hs.items():
            stats["total"] += 1
            nh = norm_house(label)
            cands = by_num.get(nh)
            if not cands:
                continue

            lat0, lon0 = info[0], info[1]
            exact_street_hits = []
            no_street_hits = []

            for lat, lon, lv, osm_st in cands:
                d = math.hypot((lat - lat0) * 111320.0, (lon - lon0) * kc)
                if osm_st:
                    # Street is specified in OSM -> MUST match this street's current or historical name!
                    if osm_st in valid_st_names and d <= 450.0:
                        exact_street_hits.append((d, lv))
                else:
                    # Street omitted in OSM -> only accept tight 80m radius
                    if d <= 80.0:
                        no_street_hits.append((d, lv))

            chosen_pool = exact_street_hits if exact_street_hits else no_street_hits
            if not chosen_pool:
                continue

            lvls = {lv for _, lv in chosen_pool}
            if len(lvls) > 1:
                stats["ambiguous"] += 1
                continue

            out.setdefault(sid, {})[label] = lvls.pop()
            stats["matched"] += 1
            if exact_street_hits:
                stats["matched_by_street_and_num"] += 1
            else:
                stats["matched_by_num_80m"] += 1

    out_path = os.path.join(ROOT, "data", "house_floors.json")
    json.dump(out, open(out_path, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print("Stats:", dict(stats))
    print("Амосова 1 ->", out.get("2971", {}).get("1"))
    print("Амосова sample ->", {k: out.get("2971", {}).get(k) for k in ["1", "3", "5", "7", "9", "11", "13", "38", "42"]})
    print("Велозаводська 37 ->", out.get("2297", {}).get("37"))
    print("Аерокосмічний 211 ->", out.get("200631", {}).get("211"))


if __name__ == "__main__":
    main()
