"""Import the supplied Nagpur Metro fare workbook into API-ready JSON.

The workbook intentionally contains a duplicate Sitabuldi column for the
Orange/Aqua reaches.  The public network model represents Sitabuldi as one
physical interchange, so this importer folds both labels into that station
and fails if the source contains conflicting values.
"""
from __future__ import annotations

import json
import sys
import zipfile
from pathlib import Path
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "nagpur_metro_fare_matrix.xlsx"
OUTPUT = ROOT / "data" / "fares.json"
NS = {"main": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}

NAME_TO_ID = {
    "KHAPRI": "khapri",
    "NEW AIRPORT": "new-airport",
    "SOUTH AIRPORT": "airport-south",
    "AIRPORT": "airport",
    "UJJWAL NAGAR": "ujjwal-nagar",
    "JAI PRAKASH NAGAR": "jaiprakash-nagar",
    "CHHATRAPATI SQ": "chhatrapati-square",
    "CHHATRAPATI SQUARE": "chhatrapati-square",
    "AJNI SQUARE": "ajni-square",
    "RAHATE COLONY": "rahate-colony",
    "CONGRESS NGR": "congress-nagar",
    "CONGRESS NAGAR": "congress-nagar",
    "SITABULDI": "sitabuldi",
    "SITABURDI (E-W)": "sitabuldi",
    "SITABULDI (E-W)": "sitabuldi",
    "SITABULDI (N-S)": "sitabuldi",
    "ZEROMILE": "zero-mile-freedom-park",
    "KASTURCHAND PARK": "kasturchand-park",
    "GADDI GODAM": "gaddi-godam-square",
    "KADVI CHOWK": "kadbi-square",
    "INDORA SQUARE": "indora-square",
    "NARI ROAD": "nari-road",
    "AUTOMATIVE SQUARE": "automotive-square",
    "LOKMANYA NAGAR": "lokmanya-nagar",
    "BANSI NAGAR": "bansi-nagar",
    "VASUDEV NAGAR": "vasudev-nagar",
    "RACHNA RING ROAD": "rachana-ring-road-junction",
    "SUBHASH NAGAR": "subhash-nagar",
    "DHARAMPETH COLLEGE": "dharampeth-college",
    "LAD CHOWK": "lad-square",
    "SHANKAR NAGAR SQUARE": "shankar-nagar-square",
    "INSTITUTE OF ENGINEERS": "institute-of-engineers",
    "JHANSI RANI SQUARE": "jhansi-rani-square",
    "COTTON MARKET": "cotton-market",
    "NAGPUR RAILWAY STATION": "nagpur-railway-station",
    "DOSAR": "dosar-vaisya-square",
    "AGARSEN": "agrasen-square",
    "AGRASEN CHOWK": "agrasen-square",
    "CHITAROLI": "chitar-oli-square",
    "CHITAROLI CHOWK": "chitar-oli-square",
    "TELEPHONE EXCHANGE": "telephone-exchange",
    "AMBEDKAR CHK": "ambedkar-square",
    "AMBEDKAR CHOWK": "ambedkar-square",
    "VAISHNO DEVI": "vaishno-devi-square",
    "VAISHNO DEVI CHOWK": "vaishno-devi-square",
    "PRAJAPATI NGR": "prajapati-nagar",
    "PRAJAPATI NAGAR": "prajapati-nagar",
    "DOSAR VAISHYA CHOWK": "dosar-vaisya-square",
}


def strings(z: zipfile.ZipFile) -> list[str]:
    root = ET.fromstring(z.read("xl/sharedStrings.xml"))
    return ["".join(node.itertext()) for node in root.findall("main:si", NS)]


def rows(z: zipfile.ZipFile, name: str, shared: list[str]):
    root = ET.fromstring(z.read(name))
    for row in root.findall(".//main:sheetData/main:row", NS):
        values = []
        for cell in row.findall("main:c", NS):
            value = cell.find("main:v", NS)
            text = value.text if value is not None else ""
            if cell.get("t") == "s" and text:
                text = shared[int(text)]
            values.append(text)
        yield values


def main() -> int:
    with zipfile.ZipFile(SOURCE) as workbook:
        shared = strings(workbook)
        table = list(rows(workbook, "xl/worksheets/sheet2.xml", shared))

    header = table[1]
    expected = ["From Reach", "From Line", "From Station", "To Reach", "To Line", "To Station", "Interchange Required", "Token Fare (INR)"]
    if header[1:] != expected:
        raise SystemExit(f"Unexpected fare header: {header}")

    fares: dict[str, dict[str, int]] = {}
    source_pairs = 0
    for row in table[2:]:
        if len(row) < 9 or not row[3] or not row[6]:
            continue
        origin_name, destination_name = row[3].strip().upper(), row[6].strip().upper()
        try:
            origin, destination = NAME_TO_ID[origin_name], NAME_TO_ID[destination_name]
        except KeyError as exc:
            raise SystemExit(f"Unmapped source station: {exc.args[0]}") from exc
        fare = int(float(row[8]))
        source_pairs += 1
        previous = fares.setdefault(origin, {}).get(destination)
        if previous is not None and previous != fare:
            raise SystemExit(f"Conflicting fares for {origin}->{destination}: {previous} vs {fare}")
        fares[origin][destination] = fare

    station_ids = sorted(NAME_TO_ID.values())
    if len(set(station_ids)) != 37:
        raise SystemExit(f"Expected 37 normalized stations, got {len(set(station_ids))}")
    missing = [(a, b) for a in station_ids for b in station_ids if b not in fares.get(a, {})]
    if missing:
        raise SystemExit(f"Missing normalized fare pairs, first: {missing[:5]}")

    payload = {
        "source_file": SOURCE.name,
        "source_sheet": "Route Fare Lookup",
        "source_pair_count": source_pairs,
        "normalized_station_count": len(station_ids),
        "currency": "INR",
        "fare_type": "token",
        "stations": station_ids,
        "fares": fares,
    }
    OUTPUT.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Imported {source_pairs} source pairs into {len(station_ids)} stations: {OUTPUT}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
