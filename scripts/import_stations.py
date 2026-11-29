"""Reproducible, dependency-free workbook -> canonical JSON import.

Only the two known sheets and numbered station rows are consumed. Original
files remain intact. Display names come from the supplied workbook; legacy
HTML aliases are supplementary recognition candidates, never transport facts.
"""
import hashlib
import json
import re
from pathlib import Path
from xml.etree import ElementTree as ET
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
NS = {'s': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
SOURCE_URL = 'https://www.metrorailnagpur.com/nagpur-metro-passenger-services/route-map'
IDS = {
    'Kadbi Square': 'kadbi-square', 'Jaiprakash Nagar': 'jaiprakash-nagar',
    'Ujwal Nagar': 'ujjwal-nagar', 'Chittar Oli Square': 'chitar-oli-square',
    'Dosar Vaisya Square': 'dosar-vaisya-square',
}
LEGACY = {'kadbi-square':'kadvi-chowk', 'jaiprakash-nagar':'jayprakash-nagar',
          'chitar-oli-square':'chitar-oli-chowk', 'dosar-vaisya-square':'dosar-vaishya-square',
          'institute-of-engineers':'institution-of-engineers'}

def build():
    path = ROOT / 'nagpur_metro_stations_multilingual.xlsx'
    html = (ROOT / 'nagpur_metro_planner.html').read_text(encoding='utf-8')
    legacy = json.loads(re.search(r'const STATION_DATA = (\{.*?\n  \});', html, re.S)[1])
    stations, lines = {}, {}
    with ZipFile(path) as archive:
        strings = []
        if 'xl/sharedStrings.xml' in archive.namelist():
            strings = [''.join(n.itertext()) for n in ET.fromstring(archive.read('xl/sharedStrings.xml'))]
        for sheet, line in [(1, 'orange'), (2, 'aqua')]:
            order = []
            for row in ET.fromstring(archive.read(f'xl/worksheets/sheet{sheet}.xml')).findall('.//s:row', NS):
                cells = {}
                for c in row.findall('s:c', NS):
                    value = c.find('s:v', NS)
                    text = value.text if value is not None else ''
                    if c.get('t') == 's': text = strings[int(text)]
                    if c.get('t') == 'inlineStr': text = ''.join(c.find('s:is', NS).itertext())
                    cells[re.sub(r'\d', '', c.get('r'))] = text
                if not re.fullmatch(r'\d+(\.0)?', cells.get('A', '')) or not cells.get('D'): continue
                name = cells['D'].replace(' (Interchange)', '')
                sid = IDS.get(name, re.sub(r'[^a-z0-9]+', '-', name.lower()).strip('-'))
                old = legacy.get(LEGACY.get(sid, sid), {})
                aliases = [name, cells['B'], cells['C'], *old.get('aliases', []), old.get('name', ''), old.get('mr', ''), old.get('hi', '')]
                aliases = sorted(set(a for a in aliases if a and a not in ['station', 'स्टेशन']))
                if sid not in stations:
                    stations[sid] = {'id':sid, 'names':{'en':name,'mr':cells['B'],'hi':cells['C']}, 'aliases':aliases, 'lines':[]}
                stations[sid]['lines'].append(line)
                order.append(sid)
            assert len(order) == (18 if line == 'orange' else 20), 'Unexpected workbook structure'
            lines[line] = {'id':line, 'stations':order, 'color':'#e97935' if line == 'orange' else '#099ba9'}
    assert len(stations) == 37
    data = {'schema_version':1, 'source':{'file':path.name,'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),
            'network_source':SOURCE_URL,'network_checked_on':'2026-11-29',
            'status':'source_checked','scope':'Published station order, not live operating status'},
            'stations':list(stations.values()),'lines':lines,
            'fare':{'status':'unavailable','value':None}, 'platforms':{'status':'unavailable'},
            'timetable':{'status':'historical_reference','current_departures_available':False}}
    out = ROOT / 'data' / 'network.json'
    out.parent.mkdir(parents=True,exist_ok=True)
    out.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print(f'Imported {len(stations)} unique stations and 36 track edges into {out}')

if __name__ == '__main__': build()
