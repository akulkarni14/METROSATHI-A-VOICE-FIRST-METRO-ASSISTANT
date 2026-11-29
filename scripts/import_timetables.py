"""Import the supplied PDF edition using positioned text, not merged table cells.

Requires PyMuPDF 1.25.5. Fail closed if the page layout or station row count
changes. Preserve exact printed times; never synthesize intermediate stops.
"""
import hashlib
import json
import re
from pathlib import Path
import pymupdf

ROOT = Path(__file__).resolve().parents[1]
FILES = {'orange': 'Metro_orange_line.pdf', 'aqua': 'Metro_Aqua_Line.pdf'}
TIME = re.compile(r'^\d{1,2}:\d{2}:\d{2}$')

def center(word):
    return ((word[0]+word[2])/2, (word[1]+word[3])/2)

def build():
    network = json.loads((ROOT/'data/network.json').read_text(encoding='utf-8'))
    result = {'timezone':'Asia/Kolkata', 'status':'published_schedule', 'sources':[], 'trips':[]}
    for line, filename in FILES.items():
        path = ROOT/filename
        order = network['lines'][line]['stations']
        terminal = 'Automotive' if line == 'orange' else 'Prajapati'
        opposite = 'Khapri' if line == 'orange' else 'Lokmanya'
        doc = pymupdf.open(path)
        result['sources'].append({'line':line,'file':filename,'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'pages':len(doc)})
        for page_index, page in enumerate(doc):
            words = page.get_text('words')
            terminals = sorted([w for w in words if w[4] in (terminal,opposite) and w[0]<150],key=lambda w:center(w)[1])
            assert len(terminals)==4, (filename,page_index,'terminal rows')
            for direction, first, last in [('DN',terminals[0],terminals[1]),('UP',terminals[2],terminals[3])]:
                stations = list(reversed(order)) if direction=='DN' else list(order)
                y0,y1=center(first)[1],center(last)[1]
                rows = sorted([w for w in words if abs(w[0]-first[0])<1 and y0-1<=center(w)[1]<=y1+1],key=lambda w:center(w)[1])
                assert len(rows)==len(stations), (filename,page_index,direction,'station row count',len(rows))
                headers=sorted([w for w in words if re.fullmatch(r'\d{4}',w[4]) and y0-15<center(w)[1]<y0-3],key=lambda w:center(w)[0])
                assert headers, (filename,page_index,direction,'train headers')
                xs=[center(w)[0] for w in headers]
                for col, header in enumerate(headers):
                    left=(xs[col-1]+xs[col])/2 if col else first[0]+40
                    right=(xs[col]+xs[col+1])/2 if col+1<len(xs) else page.rect.width
                    cell_words=[w for w in words if left<=center(w)[0]<right and y0-2<=center(w)[1]<=y1+2]
                    annotations=' '.join(w[4] for w in cell_words).upper()
                    # Pilot and standby columns are not ordinary passenger trips.
                    if 'PILOT' in annotations or 'STANDBY' in annotations:
                        continue
                    times={}
                    for sid,row in zip(stations,rows):
                        values=[w[4] for w in cell_words if abs(center(w)[1]-center(row)[1])<2 and TIME.fullmatch(w[4])]
                        assert len(values)<=1,(filename,page_index,direction,col,sid,values)
                        if values:
                            h,m,s=map(int,values[0].split(':'))
                            assert 0<=h<24 and 0<=m<60 and 0<=s<60
                            times[sid]=f'{h:02}:{m:02}:{s:02}'
                    if len(times)<2:
                        continue
                    sequence=list(times.values())
                    assert sequence==sorted(sequence),(filename,page_index,direction,col,'non-monotonic',sequence)
                    result['trips'].append({'id':f'{line}-{direction}-{page_index+1}-{col+1}', 'line':line,
                        'direction':direction,'train':header[4],'towards':stations[-1],
                        'source_file':filename,'source_page':page_index+1,'times':times})
    assert {t['line'] for t in result['trips']}==set(FILES)
    target=ROOT/'data/schedules.json'
    target.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print('Imported',len(result['trips']),'passenger trip columns')
    for line in FILES:
        for direction in ('UP','DN'):
            print(line,direction,sum(t['line']==line and t['direction']==direction for t in result['trips']))

if __name__=='__main__':
    build()
