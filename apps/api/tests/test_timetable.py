from app.network import route, NETWORK
from app.timetable import SCHEDULES


def test_pdf_trip_values_and_direction():
    trips=route('sitabuldi','airport-south')['legs'][0]['schedule']['trips']
    # Orange PDF p1: Automotive -> Khapri, second numbered trip.
    assert any(t['departure']=='06:35:17' and t['arrival']=='06:52:06' and t['source_page']==1 for t in trips)
    reverse=route('airport-south','sitabuldi')['legs'][0]['schedule']['trips']
    assert any(t['departure']=='06:25:26' and t['arrival']=='06:42:15' for t in reverse)


def test_partial_service_is_not_extended_across_missing_stops():
    partial=route('prajapati-nagar','sitabuldi')['legs'][0]['schedule']
    full=route('prajapati-nagar','lokmanya-nagar')['legs'][0]['schedule']
    assert partial['last_departure']=='22:20:00'
    assert full['last_departure']=='22:00:00'
    assert not any(t['departure']=='22:20:00' for t in full['trips'])


def test_aqua_legacy_station_maps_to_network():
    leg=route('subhash-nagar','dharampeth-college')['legs'][0]
    assert any(t['departure']=='19:08:19' and t['arrival']=='19:10:13' for t in leg['schedule']['trips'])


def test_every_imported_trip_has_provenance_and_ordered_times():
    assert len(SCHEDULES['trips'])==346
    for trip in SCHEDULES['trips']:
        assert 1<=trip['source_page']<=5
        order=NETWORK['lines'][trip['line']]['stations']
        if trip['direction']=='DN': order=list(reversed(order))
        times=[trip['times'][s] for s in order if s in trip['times']]
        assert len(times)>=2 and times==sorted(times)


def test_interchange_has_independent_leg_schedules():
    journey=route('prajapati-nagar','khapri')
    assert len(journey['legs'])==2
    assert all(leg['schedule']['trips'] for leg in journey['legs'])
    assert journey['next_departure'] is None
