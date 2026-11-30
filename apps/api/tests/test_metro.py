import itertools
import pytest
from fastapi.testclient import TestClient
from app.main import app, Turn
from app.network import STATIONS, NETWORK, mentions, route
from app.conversation import Session

def run(s, **kw): return s.update(Turn(**kw))

def test_network_all_pairs_are_connected_and_use_real_edges():
    edges=set()
    for line in NETWORK['lines'].values():
        for a,b in zip(line['stations'],line['stations'][1:]): edges.add(frozenset((a,b)))
    assert len(STATIONS)==37 and len(edges)==36
    for a,b in itertools.permutations(STATIONS,2):
        result=route(a,b)
        assert result['path'][0]==a and result['path'][-1]==b
        assert result['stops']==len(result['path'])-1
        assert all(frozenset(pair) in edges for pair in zip(result['path'],result['path'][1:]))
        assert result['fare']['status']=='verified' and result['fare']['value'] in {10,15,20,25,30,35,40}
        assert result['fare']['currency']=='INR' and result['next_departure'] is None
        assert all('platform' not in leg and leg['schedule']['status']=='published_schedule' for leg in result['legs'])

def test_interchange_and_terminal_direction():
    r=route('airport','prajapati-nagar')
    assert r['interchanges']==['sitabuldi']
    assert [l['towards'] for l in r['legs']]==['automotive-square','prajapati-nagar']
    assert route('sitabuldi','airport')['interchanges']==[]

def test_supplied_fare_matrix_is_used_for_real_routes():
    assert route('khapri','new-airport')['fare']['value']==10
    assert route('khapri','prajapati-nagar')['fare']['value']==40
    assert route('airport','prajapati-nagar')['fare']['value']==30

@pytest.mark.parametrize('text,expected',[
 ('Sitabuldi se Airport South jaana hai',['sitabuldi','airport-south']),
 ('सीताबर्डी से एयरपोर्ट साउथ जाना है',['sitabuldi','airport-south']),
 ('सीताबर्डी वरून विमानतळ साऊथ ला जायचे आहे',['sitabuldi','airport-south']),
 ('Nagpur Railway Station to New Airport',['nagpur-railway-station','new-airport']),
])
def test_longest_mentions(text,expected): assert [m[2] for m in mentions(text)]==expected

@pytest.mark.parametrize('text,expected',[
    ('ujjawl',['ujjwal-nagar']),
    ('Sitaburdi se Ujjawl jaana hai',['sitabuldi','ujjwal-nagar']),
    ('सीताबर्डी से एयरपोर्ट साउथ जाना है',['sitabuldi','airport-south']),
    ('सीताबर्डी वरून विमानतळ साऊथला जायचे आहे',['sitabuldi','airport-south']),
])
def test_fuzzy_and_mixed_language_station_mentions(text,expected):
    assert [m[2] for m in mentions(text)] == expected

@pytest.mark.parametrize('text',[
    'सीताबर्डी से एयरपोर्ट साउथ जाना है',
    'सीताबर्डी वरून विमानतळ साऊथला जायचे आहे',
])
def test_english_interface_accepts_hindi_and_marathi_station_speech(text):
    result=run(Session(language='en'),text=text)
    assert result['state'] == 'confirm_stations'
    assert (result['origin'], result['destination']) == ('sitabuldi','airport-south')

@pytest.mark.parametrize('lang',['en','hi','mr'])
def test_confirmation_booking_and_cancel(lang):
    s=Session(language=lang)
    out=run(s,text='Sitabuldi se Airport South jaana hai')
    assert out['state']=='confirm_stations' and out['route'] is None
    out=run(s,action='confirm'); assert out['state']=='route_ready'
    if lang!='en': assert 'Your route' not in out['message']
    out=run(s,action='book'); assert out['booking'] is None
    out=run(s,action='confirm_booking'); assert out['booking']['status']=='booked' and out['booking']['id'].startswith('TKT-')
    assert out['booking']['demo'] is True and out['booking']['payment_taken'] is False
    booking=out['booking']['id']
    assert run(s,action='confirm_booking')['booking']['id']==booking
    assert run(s,text='cancel')['booking']['status']=='cancelled'

@pytest.mark.parametrize('lang,command,confirmation',[
    ('en','please book my ticket','yes'),
    ('hi','कृपया टिकट बुक करें','हाँ'),
    ('mr','मला तिकीट बुक करायचे आहे','हो'),
])
def test_voice_ticket_booking(lang,command,confirmation):
    s=Session(language=lang)
    run(s,action='select',origin='sitabuldi',destination='airport-south')
    run(s,action='confirm')
    assert run(s,text=command)['state']=='confirm_booking'
    out=run(s,text=confirmation)
    assert out['state']=='booked' and out['booking']['demo']
    assert not out['booking']['payment_taken']
    assert 'demo' not in out['message'].lower() and 'डेमो' not in out['message']
    assert run(s,text=command)['booking']['id']==out['booking']['id']

def test_change_invalidates_route_and_booking_confirmation():
    s=Session();run(s,action='select',origin='sitabuldi',destination='airport');run(s,action='confirm');run(s,action='book')
    out=run(s,text='destination Khapri')
    assert out['state']=='confirm_stations' and out['route'] is None and out['destination']=='khapri'
    assert run(s,action='confirm_booking')['booking'] is None

@pytest.mark.parametrize('command',['book ticket please','बुक टिकट।','बुक टिकीट','तिकीट बुक करा।','टिकट बुक कर दीजिए','please book the ticket'])
def test_booking_transcription_variants(command):
    s=Session()
    run(s,action='select',origin='sitabuldi',destination='airport-south')
    run(s,action='confirm')
    assert run(s,text=command)['state']=='confirm_booking'

def test_unclear_booking_does_not_erase_confirmed_journey():
    s=Session()
    run(s,action='select',origin='sitabuldi',destination='airport-south')
    run(s,action='confirm')
    assert run(s,text='please do not book the ticket')['booking'] is None
    # A new route is required after explicit cancellation.
    run(s,action='select',origin='sitabuldi',destination='airport-south')
    run(s,action='confirm')
    out=run(s,text='could you repeat that')
    assert out['route'] is not None and out['state']=='route_ready'
    assert 'book ticket' in out['message']

def test_negative_never_confirms():
    s=Session();run(s,action='select',origin='sitabuldi',destination='airport')
    assert run(s,text='do not confirm')['route'] is None
    s=Session();run(s,action='select',origin='sitabuldi',destination='airport')
    assert run(s,text='not okay')['route'] is None

def test_unclear_route_confirmation_repeats_confirmation_without_resetting_stations():
    s=Session()
    run(s,action='select',origin='sitabuldi',destination='airport-south')
    out=run(s,text='please say that again')
    assert out['state']=='confirm_stations'
    assert (out['origin'],out['destination']) == ('sitabuldi','airport-south')
    assert out['route'] is None

@pytest.mark.parametrize('language,text',[
    ('en','haan ji'), ('en','yes yes'), ('hi','हाँ जी'), ('hi','हाँ सही है'),
    ('hi','sahi hai'), ('hi','marge dikhaye'),
    ('mr','ho'), ('mr','barobar ahe'), ('mr','\u0939\u094b'), ('mr','\u0939\u094b\u092f'),
    ('mr','\u0939\u094b \u092c\u0930\u094b\u092c\u0930 \u0906\u0939\u0947'),
])
def test_spoken_confirmation_variants(language,text):
    s=Session(language=language)
    run(s,action='select',origin='sitabuldi',destination='airport-south')
    assert run(s,text=text)['state']=='route_ready'

@pytest.mark.parametrize('text',['who','oh','sahi hey','barobar ahey'])
def test_short_confirmation_asr_variants_only_confirm_pending_requests(text):
    s=Session()
    assert run(s,text=text)['state']=='collecting'
    run(s,action='select',origin='sitabuldi',destination='airport-south')
    assert run(s,text=text)['state']=='route_ready'

def test_reverse_missing_and_fuzzy():
    s=Session();out=run(s,text='to Airport South from Sitabuldi')
    assert out['origin']=='sitabuldi' and out['destination']=='airport-south'
    s=Session();out=run(s,text='Khapri');assert out['origin'] is None
    out=run(s,text='Sitabuldi');assert out['state']=='confirm_stations'
    s=Session();out=run(s,text='Sitaburdi');assert out['state']=='collecting' and out['destination']=='sitabuldi'

@pytest.mark.parametrize('text',[
    'एयरपोर्ट साउथ जाना है सीताबर्डी से',
    'विमानतळ साऊथ ला जायचे आहे सीताबर्डी वरून',
    'Airport South jana hai Sitabuldi se',
])
def test_mixed_speech_reversed_station_order(text):
    result=run(Session(),text=text)
    assert (result['origin'],result['destination'])==('sitabuldi','airport-south')
    assert result['state']=='confirm_stations'

def test_marathi_attached_origin_suffix():
    result=run(Session(language='mr'),text='सीताबर्डीवरून')
    assert result['origin']=='sitabuldi'

def test_api_sessions_isolation_and_explicit_confirmation():
    with TestClient(app) as c:
        a=c.post('/api/sessions',json={}).json()['id'];b=c.post('/api/sessions',json={}).json()['id']
        assert c.get('/api/health').json()['stations']==37
        assert c.post(f'/api/sessions/{a}/turn',json={'action':'select','origin':'sitabuldi','destination':'airport'}).json()['state']=='confirm_stations'
        assert c.post(f'/api/sessions/{b}/turn',json={'action':'confirm'}).json()['route'] is None
        assert c.post(f'/api/sessions/{a}/turn',json={'action':'select','origin':'fake','destination':'airport'}).status_code==422
        assert c.post('/api/sessions',json={},headers={'origin':'https://untrusted.test'}).status_code==403
        assert c.get('/api/timetables').json()['current_departures_available'] is False
        assert c.get('/api/timetables/orange/pdf').headers['content-type']=='application/pdf'

def test_server_transcription_without_key(monkeypatch):
    monkeypatch.delenv('OPENAI_API_KEY',raising=False);monkeypatch.delenv('OPENAI_API_KEY_FILE',raising=False)
    with TestClient(app) as c:
        sid=c.post('/api/sessions',json={}).json()['id']
        assert c.get('/api/voice/capabilities').json()['requires_api_key'] is False
        async def local_transcribe(audio, mime, language, model):
            assert mime == 'audio/webm' and language == 'en'
            assert model == 'medium'
            return 'Sitabuldi to Airport'
        monkeypatch.setattr('app.main.transcribe', local_transcribe)
        response = c.post(f'/api/sessions/{sid}/transcribe',content=b'a'*100,headers={'content-type':'audio/webm','x-whisper-model':'medium'})
        assert response.status_code == 200
        assert response.json()['text'] == 'Sitabuldi to Airport'

def test_server_speech_without_key(monkeypatch):
    monkeypatch.setattr('app.main.synthesize',lambda text, language:b'RIFF' + b'\0'*64)
    with TestClient(app) as c:
        response=c.post('/api/tts',json={'language':'mr','text':'नमस्कार'})
        assert response.status_code==200
        assert response.headers['content-type']=='audio/wav'
        assert response.content.startswith(b'RIFF')
