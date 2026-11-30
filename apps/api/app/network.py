"""Pure deterministic metro domain. No generative model participates in routing."""
import json
import os
import re
import unicodedata
from collections import deque
from difflib import SequenceMatcher
from pathlib import Path

_configured_data_dir = os.getenv('DATA_DIR')
if _configured_data_dir:
    DATA_DIR = Path(_configured_data_dir)
else:
    # Local source tree: apps/api/app/network.py -> project-root/data.
    # Docker sets DATA_DIR=/app/data because the container has a shorter path.
    DATA_DIR = Path(__file__).resolve().parents[3] / 'data'
NETWORK = json.loads((DATA_DIR / 'network.json').read_text(encoding='utf-8'))
TIMETABLES = json.loads((DATA_DIR / 'timetables.json').read_text(encoding='utf-8'))
FARES = json.loads((DATA_DIR / 'fares.json').read_text(encoding='utf-8'))
STATIONS = {s['id']:s for s in NETWORK['stations']}

def normalize(text):
    text = unicodedata.normalize('NFKC', text).casefold()
    text = text.replace('।', ' ').replace('॥', ' ')
    return re.sub(r'\s+', ' ', re.sub(r'[^\w\s\u0900-\u097f]', ' ', text)).strip()

def mentions(text):
    """Longest non-overlapping mention wins; a longer Airport name masks Airport."""
    text = normalize(text)
    found = []
    for s in STATIONS.values():
        for alias in s['aliases']:
            term = normalize(alias)
            for m in re.finditer(r'(?<!\w)' + re.escape(term) + r'(?:(?!\w)|(?=ला(?:\s|$)|वरून(?:\s|$)|पासून(?:\s|$)))', text):
                found.append((m.start(),m.end(),s['id']))
    selected = []
    for candidate in sorted(found,key=lambda x:-(x[1]-x[0])):
        if not any(candidate[0]<old[1] and old[0]<candidate[1] for old in selected): selected.append(candidate)
    # Speech recognition commonly makes a one-character error in a station
    # name (for example, "ujjawl"). Resolve only a clearly better station;
    # close matches stay as suggestions instead of silently choosing a route.
    words = list(re.finditer(r'\S+', text))
    fuzzy = []
    for start_index in range(len(words)):
        for width in range(1, min(3, len(words) - start_index) + 1):
            first, last = words[start_index], words[start_index + width - 1]
            if any(first.start() < old[1] and old[0] < last.end() for old in selected):
                continue
            phrase = text[first.start():last.end()]
            if len(phrase.replace(' ', '')) < 4:
                continue
            scores = {}
            for station in STATIONS.values():
                scores[station['id']] = max(
                    SequenceMatcher(None, phrase, normalize(alias)).ratio()
                    for alias in station['aliases']
                    if len(normalize(alias).replace(' ', '')) >= 4
                )
            ranked = sorted(scores.items(), key=lambda item: item[1], reverse=True)
            best_id, best_score = ranked[0]
            runner_up_score = ranked[1][1]
            if best_score >= .80 and best_score - runner_up_score >= .08:
                fuzzy.append((best_score, first.start(), last.end(), best_id))
    for _, start, end, sid in sorted(fuzzy, reverse=True):
        candidate = (start, end, sid)
        if not any(start < old[1] and old[0] < end for old in selected):
            selected.append(candidate)
    return sorted(selected)

def suggestions(text):
    text = normalize(text)
    scored = []
    for s in STATIONS.values():
        score = max(SequenceMatcher(None,text,normalize(a)).ratio() for a in s['aliases'])
        if score >= .58: scored.append((score,s['id']))
    return [sid for _,sid in sorted(scored,reverse=True)[:4]]

def route(origin, destination):
    from .timetable import for_leg
    if origin not in STATIONS or destination not in STATIONS: raise ValueError('unknown_station')
    if origin == destination: raise ValueError('same_station')
    graph = {sid:[] for sid in STATIONS}
    for lid,line in NETWORK['lines'].items():
        for a,b in zip(line['stations'],line['stations'][1:]):
            graph[a].append((b,lid)); graph[b].append((a,lid))
    queue, previous = deque([origin]), {origin:None}
    while queue:
        cur = queue.popleft()
        if cur == destination: break
        for nxt,lid in graph[cur]:
            if nxt not in previous:
                previous[nxt]=(cur,lid); queue.append(nxt)
    if destination not in previous: raise ValueError('disconnected')
    edges=[]; current=destination
    while previous[current]:
        parent,lid=previous[current]; edges.append((parent,current,lid)); current=parent
    edges.reverse(); legs=[]
    for a,b,lid in edges:
        if not legs or legs[-1]['line']!=lid: legs.append({'line':lid,'stations':[a]})
        legs[-1]['stations'].append(b)
    for leg in legs:
        order=NETWORK['lines'][leg['line']]['stations']
        leg['towards']=order[-1] if order.index(leg['stations'][-1])>order.index(leg['stations'][0]) else order[0]
        leg['schedule']=for_leg(leg)
    fare = FARES['fares'].get(origin, {}).get(destination)
    if fare is None:
        raise ValueError('fare_unavailable')
    return {'origin':origin,'destination':destination,'path':[origin]+[e[1] for e in edges],
            'stops':len(edges),'legs':legs,'interchanges':[l['stations'][0] for l in legs[1:]],
            'fare':{'status':'verified','value':fare,'currency':FARES['currency'],'type':FARES['fare_type'],
                    'source_file':FARES['source_file'],'source_sheet':FARES['source_sheet']},'duration_minutes':None,
            'next_departure':None,'timetable_status':TIMETABLES['status'],'source':NETWORK['source']}
