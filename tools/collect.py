"""Semi-automated research check. Run only with local copies in output/research.
The public site consumes the reviewed JSON and needs neither Python nor network access.
"""
from references import *
from collections import Counter
root=Path(__file__).resolve().parents[1]; data=root/'data'
def lines(key):
    return [s for s in (data/(key+'.txt')).read_text('utf8').splitlines() if s and not s.startswith('#')]
oob=(base/'oob.txt').read_text('utf8')
official=(base/'corbett-body.txt').read_text('utf8')
officers={'engadine':['Engadine','Charles Gwillim Robinson'],'castor':['Castor','J. R. P. Hawksley']}
for row in oob.splitlines():
    if row.startswith(('HMS ','SMS ','S53 ')):
        name=re.split(r' \(|:| Capt | Cdre ',row[4:] if not row.startswith('S53') else row)[0].strip()
        key=slug(name)
        captain=re.split(':',row)[-1] if ':' in row else row[4+len(name):]
        captain=re.sub(r'\(.*?\)|†|\[de\]|, D.S.C.|\b(flagship|Capt|Captain|Cdre|Cdr|Lt|Commodore|KptzS|KFpt|FKpt|KKpt|KptLt|OLtzS)\b|^\W+','',captain).strip('.,\' ')
        name=name.replace('Grosser','Großer').replace('Grosse','Große')
        officers[key]=[name,captain]
for k,v in dict(hannover='Wilhelm Heine',faulknor='Anselan John Buchanan Stirling',tipperary='Charles John Wintour',galatea='Edwyn Alexander-Sinclair',southampton='William Goodenough',calliope='Charles Edward Le Mesurier',lydiard='Malcolm Lennon Goldsmith',champion='James Uchtred Farie',lion='Alfred Ernle Montacute Chatfield',friedrichdergrosse='Theodor Fuchs',ironduke='Frederic Charles Dreyer').items():
    officers[k][1]=v
assert set(officers)==set(idx),set(officers)^set(idx)
def getint(s):
    x=re.search(r'\b(18\d\d|19[01]\d)\b',s)
    return int(x[1]) if x and int(x[1])<=1916 else None
dates={'lion':1912,'queenmary':1913,'valiant':1916,'lutzow':1916,'ironduke':1914,'canada':1915,'friedrichdergrosse':1912,'warspite':1915,'derfflinger':1914,'tiger':1914,'invincible':1909,'indefatigable':1911,'seydlitz':1913,'barham':1915,'malaya':1916,'superb':1909,'engadine':1914,'princessroyal':1912,'moltke':1911}
dates.update(erin=1914,hessen=1905,regensburg=1915,broke=1914,galatea=1914)
completion={}
for k in idx:
    if not (base/('wiki-'+k)).exists():continue
    r=facts(k)
    year=getint(r.get('Commissioned',''))
    if year and k not in dates:dates[k]=year
    done=getint(r.get('Completed',''))
    if done:completion[k]=done
ids={'Koenig':'konig','Grosser Kuerfurst':'grosserkurfurst','Ostfriestand':'ostfriesland','Luetzow':'lutzow','Muenchen':'munchen','Schleswig‑Holstein':'schleswigholstein'}
damage={}
for t in page('navy').xpath('//table')[12:14]:
    for row in t.xpath('.//tr'):
        cells=[' '.join(e.text_content().split()) for e in row.xpath('./td|./th')]
        if len(cells)<3:continue
        key=ids.get(cells[0],slug(cells[0]))
        if key not in idx:continue
        heavy,light=(int(x) if x.isnumeric() else None for x in cells[1:3])
        if heavy or light:damage[key]=[heavy,light]
def dump(f,d): (data/(f+'.json')).write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n','utf8')
dump('roster',{k:dict(name=officers[k][0],captain=officers[k][1],commission=dates.get(k),completed=completion.get(k),reference=None if 'redlink' in idx[k] else idx[k],hits=damage.get(k)) for k in officers})
print('Hulls:',len(officers),'Dated:',len(dates),'Damage totals:',len(damage))
print('Missing:',', '.join(k for k in officers if k not in dates))
print('Check:',[(k,v[1]) for k,v in officers.items() if not v[1] or len(v[1])<7 or ':' in v[1]])
print({k:damage.get(k)for k in ['lion','warspite','lutzow','konig','seydlitz','derfflinger']})
