"""Explicit confirmations; station changes invalidate every derived result."""
import re
import secrets
from dataclasses import dataclass, field
from .network import STATIONS, mentions, normalize, route, suggestions
from .messages import MESSAGES

YES = {'yes','yes please','yes correct','that s correct','confirm','correct','okay','ok','haan','ha','ho','barobar','हाँ','हां','हो','बरोबर','सही','सही है','हाँ सही है','हो बरोबर आहे','कन्फर्म','पुष्टि','पुष्टी'}
NO = {'no','cancel','stop','nahi','nahin','नहीं','नाही','रद्द','रद्द करा','रद्द करो','cancel booking','cancel ticket','do not book','don t book','मत करो','बुक मत करो'}
BOOK = {'book','book ticket','book a ticket','book demo','book demo ticket','ticket','बुक','बुक करो','बुक करा','टिकट बुक करो','तिकीट','तिकीट बुक करा'}
BOOK |= {'please book a ticket', 'please book my ticket', 'book my ticket', 'book ticket please',
         'ticket book karo', 'ticket book kara', 'mujhe ticket book karna hai',
         'टिकट बुक करें', 'मेरा टिकट बुक करो', 'मुझे टिकट बुक करना है', 'टिकट बुक कर दो',
         'कृपया टिकट बुक करें', 'कृपया तिकीट बुक करा', 'माझे तिकीट बुक करा', 'मला तिकीट बुक करायचे आहे'}
def booking_command(text):
    words=set(text.split())
    # Whisper often renders English commands in the selected language's script.
    ticket=bool(words & {'ticket','tickets','टिकट','टिकिट','तिकीट','तिकिट','टिकीट'})
    book=bool(words & {'book','बुक','बुकिंग','booking','बुक्'})
    negated=bool(words & {'not','no','never','nahi','nahin','नहीं','नही','नको','नाही','मत'})
    return not negated and (text in BOOK or (ticket and book))

# Native-script confirmations and route markers. These complement the legacy
# transliterated values and keep Hindi/Marathi speech-to-text usable.
YES |= {'हाँ', 'हां', 'हो', 'होय', 'बरोबर', 'सही', 'पुष्टि', 'हो बरोबर आहे'}
NO |= {'नहीं', 'नाही', 'रद्द', 'रद्द करा', 'मत करो'}
YES_PATTERN = re.compile(r'(?:yes(?: please| correct)?|okay|ok|haan(?: ji)?|ha(?: ji)?|ho(?:y)?|barobar|हो(?:य| ना| बरोबर आहे)?|हाँ(?: जी| सही है)?|हां(?: जी| सही है)?|बरोबर|सही(?: है)?|पुष्टि(?: करें)?)')

# Keep native-script confirmations as Unicode escapes. This avoids editor/code-page
# corruption when the service is built on Windows and lets Marathi “हो” confirm.
YES.update({
    # Faster-Whisper can transliterate Hindi and Marathi confirmations to Latin
    # text even when the selected language is Hindi or Marathi.
    'yes yes', 'sahi', 'sahi hai', 'haan sahi hai',
    'barobar ahe', 'barobar aahe', 'ho barobar ahe', 'ho barobar aahe',
    '\u0939\u094b', '\u0939\u094b\u092f', '\u0939\u094b \u0928\u093e',
    '\u0939\u094b \u092c\u0930\u094b\u092c\u0930 \u0906\u0939\u0947',
    '\u092c\u0930\u094b\u092c\u0930',
    '\u0939\u093e\u0901', '\u0939\u093e\u0902', '\u0939\u093e\u0901 \u091c\u0940',
    '\u0939\u093e\u0901 \u0938\u0939\u0940 \u0939\u0948', '\u0938\u0939\u0940',
    '\u0938\u0939\u0940 \u0939\u0948',
})
YES_PATTERN = re.compile(
    r'(?:yes(?:\s+yes)+(?: please)?|yes(?: please| correct)?|okay|ok|haan(?: ji)?|ha(?: ji)?|'
    r'ho(?:y)?|sahi(?: hai)?|barobar(?: a(?:a)?he)?|ho barobar a(?:a)?he|'
    r'\u0939\u094b(?:\u092f|\s+\u0928\u093e|\s+\u092c\u0930\u094b\u092c\u0930\s+\u0906\u0939\u0947)?|'
    r'\u0939\u093e(?:\u0901|\u0902)(?:\s+\u091c\u0940|\s+\u0938\u0939\u0940\s+\u0939\u0948)?|'
    r'\u092c\u0930\u094b\u092c\u0930|\u0938\u0939\u0940(?:\s+\u0939\u0948)?)'
)

# With English auto-detection, very short Hindi/Marathi acknowledgements can
# be rendered phonetically (for example, "who" for "ho"). These variants
# are accepted only when the app is explicitly waiting for confirmation.
ASR_CONFIRM_PATTERN = re.compile(
    r'(?:who|oh|hoe|hoh|hoy|'
    r'sahi(?: hai| hey| he| hi)?|'
    r'baro?bar(?: a(?:a)?h(?:e|i|ey)| hai| hey)?)'
)

# Route requests only confirm the station pair. They must not accidentally
# confirm a ticket booking when the user asks to see the route again.
ROUTE_CONFIRM_PATTERN = re.compile(
    r'(?:marg(?:e)? dikh(?:aye|aiye|ao)|r(?:aa|a)st(?:a)? dikh(?:aye|aiye|ao)|'
    r'marg dakhav(?:a|aa)?|\u092e\u093e\u0930\u094d\u0917\s+'
    r'(?:\u0926\u093f\u0916\u093e(?:\u090f|\u0907\u090f)|\u0926\u093e\u0916\u0935\u093e))'
)

@dataclass
class Session:
    language: str = 'en'
    state: str = 'collecting'
    origin: str | None = None
    destination: str | None = None
    journey: dict | None = None
    booking: dict | None = None
    candidates: list = field(default_factory=list)
    pending_slot: str | None = None
    message: str = ''

    def say(self, key, **kwargs):
        self.message = MESSAGES[self.language][key].format(**kwargs)

    def name(self, sid): return STATIONS[sid]['names'][self.language]

    def invalidate(self):
        self.journey = None
        self.booking = None
        self.state = 'collecting'
        self.candidates = []

    def prompt(self):
        if not self.origin: self.say('origin')
        elif not self.destination: self.say('destination')
        elif self.origin == self.destination:
            self.destination = None; self.say('same')
        else:
            self.state = 'confirm_stations'
            self.say('confirm',origin=self.name(self.origin),destination=self.name(self.destination))

    def update(self, payload):
        if payload.language:
            self.language = payload.language
        action, text = payload.action, normalize(payload.text or '')
        if action == 'language':
            if self.state=='confirm_booking': self.say('book_confirm')
            elif self.state=='booked': self.say('booked')
            elif self.state=='ambiguous': self.say('ambiguous')
            elif self.state=='cancelled': self.say('cancelled')
            elif self.journey: self.describe()
            else: self.prompt()
            return self.snapshot()
        # Exact commands and negation precedence avoid substring confirmations.
        if action == 'cancel' or text in NO or re.search(r'\b(cancel|रद्द)\b|\b(don t|do not|not)\s+(book|confirm)\b',text):
            if self.booking: self.booking['status'] = 'cancelled'
            self.origin = self.destination = None; self.journey = None
            self.state='cancelled'; self.candidates=[]; self.pending_slot=None
            self.say('cancelled'); return self.snapshot()
        if action == 'select':
            if payload.origin and payload.origin not in STATIONS: raise ValueError('unknown_station')
            if payload.destination and payload.destination not in STATIONS: raise ValueError('unknown_station')
            self.invalidate(); self.pending_slot=None
            self.origin=payload.origin; self.destination=payload.destination
            self.prompt(); return self.snapshot()
        if action == 'choose':
            if payload.station not in self.candidates or not self.pending_slot: raise ValueError('invalid_choice')
            slot=self.pending_slot
            self.invalidate(); setattr(self,slot,payload.station); self.pending_slot=None
            self.prompt(); return self.snapshot()
        awaiting_confirmation = self.state in ('confirm_stations', 'confirm_booking')
        route_requested = self.state == 'confirm_stations' and bool(ROUTE_CONFIRM_PATTERN.fullmatch(text))
        asr_confirmation = awaiting_confirmation and bool(ASR_CONFIRM_PATTERN.fullmatch(text))
        if action in ('confirm','confirm_booking') or text in YES or YES_PATTERN.fullmatch(text) or route_requested or asr_confirmation:
            if self.state == 'confirm_stations' and action != 'confirm_booking':
                self.journey=route(self.origin,self.destination); self.state='route_ready'; self.describe()
            elif self.state == 'confirm_booking':
                self.booking={'id':'TKT-'+secrets.token_hex(4).upper(),'origin':self.origin,
                              'destination':self.destination,'status':'booked','payment_taken':False,'demo':True}
                self.state='booked'; self.say('booked')
            elif self.state == 'booked': self.say('booked')
            else: self.say('not_ready')
            return self.snapshot()
        if action == 'book' or booking_command(text):
            if self.state == 'booked': self.say('booked')
            elif self.journey:
                self.state='confirm_booking'; self.say('book_confirm')
            else: self.say('not_ready')
            return self.snapshot()
        if re.search(r'\b(fare|platform|time|timetable|next train)\b|किराया|प्लॅटफॉर्म|प्लेटफॉर्म|वेळ|समय', text):
            self.say('unavailable'); return self.snapshot()
        found=mentions(text)
        unique=list(dict.fromkeys(m[2] for m in found))
        # An unclear reply during route confirmation is not a new journey.
        # Preserve the selected stations and ask the same question again.
        if self.state == 'confirm_stations' and not unique:
            self.say('confirm', origin=self.name(self.origin), destination=self.name(self.destination))
            return self.snapshot()
        if self.journey and not unique:
            self.say('book_confirm' if self.state=='confirm_booking' else 'booking_help')
            return self.snapshot()
        if len(unique)>2:
            self.invalidate(); self.say('unclear'); return self.snapshot()
        if len(unique)==2:
            self.invalidate(); self.pending_slot=None
            self.origin,self.destination=unique
            # English "to X from Y" and Hindi/Marathi suffix markers.
            prefix=text[:found[0][0]]
            between=text[found[0][1]:found[1][0]]
            after=text[found[1][1]:]
            reverse = bool(re.search(r'\bto\b',prefix) and re.search(r'\bfrom\b',between))
            source_marker = r'(?:^|\s)(?:se|pasun|varun|वरून|पासून|से)(?=\s|$)'
            reverse |= bool(re.search(source_marker,after) and not re.search(source_marker,between))
            if reverse: self.origin,self.destination=self.destination,self.origin
            self.prompt(); return self.snapshot()
        if len(unique)==1:
            sid=unique[0]
            explicit_origin=bool(re.search(r'(?:^|\s)(?:from|se|pasun|varun|से|वरून|पासून)(?=\s|$)',text) or re.match(r'(?:वरून|पासून)(?=\s|$)',text[found[0][1]:]))
            explicit_destination=bool(re.search(r'\b(to|destination|गंतव्य)\b|ला जाय|तक|जाना',text))
            slot='origin' if explicit_origin else 'destination' if explicit_destination else self.pending_slot
            if not slot: slot='origin' if self.destination and not self.origin else 'destination'
            self.invalidate(); self.pending_slot=None
            if sid=='airport':
                self.pending_slot=slot; self.state='ambiguous'
                self.candidates=['airport','airport-south','new-airport']; self.say('ambiguous')
            else:
                setattr(self,slot,sid); self.prompt()
            return self.snapshot()
        # Similar names are suggestions only, never automatically selected.
        self.candidates=suggestions(text)
        self.pending_slot='origin' if self.destination and not self.origin else 'destination'
        self.state='ambiguous' if self.candidates else 'collecting'
        self.journey=None; self.booking=None
        self.say('ambiguous' if self.candidates else 'unclear')
        return self.snapshot()

    def describe(self):
        m=MESSAGES[self.language]; parts=[]
        for i,leg in enumerate(self.journey['legs']):
            if i: parts.append(m['change'].format(station=self.name(leg['stations'][0])))
            parts.append(m['leg'].format(line=m[leg['line']],terminal=self.name(leg['towards']),end=self.name(leg['stations'][-1])))
        if len(self.journey['legs'])==1: parts.append(m['direct'])
        self.say('route',stops=self.journey['stops'],guidance=' '.join(parts),fare=self.journey['fare']['value'])

    def snapshot(self):
        return {'language':self.language,'state':self.state,'origin':self.origin,'destination':self.destination,
                'route':self.journey,'booking':self.booking,'candidates':self.candidates,'message':self.message}
