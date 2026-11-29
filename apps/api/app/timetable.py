"""Published PDF schedules. No live-service or connection guarantees."""
import json
from .network import DATA_DIR

SCHEDULES = json.loads((DATA_DIR/'schedules.json').read_text(encoding='utf-8'))

def for_leg(leg):
    stations=leg['stations']
    trips=[]
    for trip in SCHEDULES['trips']:
        if trip['line']!=leg['line'] or trip['towards']!=leg['towards']:
            continue
        # A partial service must explicitly cover every station in this leg.
        if not all(s in trip['times'] for s in stations):
            continue
        times=[trip['times'][s] for s in stations]
        if times!=sorted(times) or times[0]>=times[-1]:
            continue
        trips.append({'id':trip['id'],'departure':times[0],'arrival':times[-1],
                      'source_page':trip['source_page']})
    trips.sort(key=lambda t:t['departure'])
    return {'status':'published_schedule','timezone':'Asia/Kolkata',
            'first_departure':trips[0]['departure'] if trips else None,
            'last_departure':trips[-1]['departure'] if trips else None,'trips':trips}
