"""Private comparison for historical ship data.
This produces a checking file under output/research only. Values are not
published automatically. Turn-of-century misprints in the centenary index
are compared as possible clerical errors, not accepted as date evidence.
The naval history tables, the source links in the cards and the second
indexes should be checked independently before accepting any field.
Run from the project root after obtaining references in gather.py.
"""
import json,re,sys
from pathlib import Path
from gather import page,base
from collections import Counter
data=json.loads(Path('public/data/battle.json').read_text(encoding='utf8'))
gb=[a for a in data['ships'] if a['fleet']=='GB']
de=[a for a in data['ships'] if a['fleet']=='DE']
if '--fetch' in sys.argv:
 from gather import batch
 batch(dict(navdcA=data['sources']['YD'][2]))
rn=[' '.join(x.text_content().split()).replace(' ,',',') for x in page('navdcA').xpath('//p')]
entries={a['id']:[x for x in rn if x.startswith((a['name'].upper()+',',a['name'].upper()+' (')) and 'launch' in x[:240].lower()]for a in gb}

entries['narborough']=[s for s in rn if s.startswith('NARBROUGH,')]
entries={k:v[1] if k=='revenge' else v[0] for k,v in entries.items()}
yard=r'launched\s+(\d{1,2}\.\d{1,2}\.\d{2})\s+(.*?)\.\s'
yard1={k:m.groups() if (m:=re.search(yard,t,re.I)) else None for k,t in entries.items()}
powr=r'(TE|Turbine[s]?|GT|Turbines?)\s+([\d,-]+)\s*(shp|ship|ihp)'
pow1={k:m.groups() if (m:=re.search(powr,t,re.I)) else None for k,t in entries.items()}

gmap=json.loads(Path('data/shipyard-research.json').read_text(encoding='utf8'))
if '--fetch' in sys.argv:
 from gather import batch
 batch(gmap,2)
ginfo={}
for pg in gmap:
 p=page(pg)
 d={t.text_content().strip():t.getnext().text_content().strip()for t in p.xpath('//dl//dt')}
 if 'gtb' in pg or 'torpedo' in pg:
  for tr in p.xpath('//tr[td]'):
   q=[' '.join(t.text_content().split())for t in tr.xpath('th|td')]
   if len(q)<5:continue
   ginfo[q[0].lower()]={**d,'page':pg,'Laid down':q[1],'Launched':q[2],'Commissioned':q[3]}
 else:ginfo[pg[3:]]={**d,'page':pg}
gs=[a['id'] for a in de]
gn={i:q for i,q in ginfo.items() if i in gs}

from datetime import datetime
import calendar
def date(s):
 if not s:return None
 s=re.split(r'\s*[\[\(]|(?<=[A-Za-z])[^\w ,\.\-]',s)[0].strip().replace('\u00a0',' ').replace(',','')
 for fmt in ('%d.%m.%Y','%d.%m.%y','%d %B %Y','%B %d %Y','%m/%d/%Y','%d %b %Y'):
  try:
   a=datetime.strptime(s,fmt)
   if 1900<a.year<=1916:return a.date().isoformat()
   if 2000<a.year<=2016:return a.replace(year=a.year-100).date().isoformat()
  except ValueError:pass
 return None
yard1.update(canada=('27.11.13','Armstrong'),revenge=('29.5.15','Vickers'),unity=('18.9.13','Thornycroft'),ardent=('8.9.13','Denny'))
def card(k):
 if not (base/('card-'+k)).is_file():return {}
 return {x.text_content().strip():x.getnext().text_content().strip()for x in page('card-'+k).xpath('//h3') if x.getnext()is not None}
def index(k):
 if not (base/('wiki-'+k)).is_file():return {}
 return {x.find('th').text_content().strip():x.find('td').text_content().strip() for x in page('wiki-'+k).xpath('//table[contains(@class,"infobox")]//tr[th and td]')}
cards={};wiki={}
for ship in data['ships']:
 id=ship['id']
 cards[id]=card(id);wiki[id]=index(id)
g101={'g101':'12.08.1914','g102':'16.09.1914','g103':'14.11.1914','g104':'28.11.1914'}
launch={k:date(v[0])for k,v in yard1.items()}|{k:date(q.get('Launched'))for k,q in gn.items()}|{k:date(v)for k,v in g101.items()}
dates={k:(v,date(wiki[k].get('Launched')),date(cards[k].get('Launch Date')))for k,v in launch.items()}

construction={}
for ship in data['ships']:
 k=ship['id']; gb=ship['fleet']=='GB'
 a={} if gb else gn.get(k,{})
 yard=yard1[k][1] if gb else a.get('Laid down','Germaniawerft Kiel').rsplit(',',1)[0]
 metric=pow1[k] if gb else a.get('Total Performance')
 kind=metric[0]if gb and metric else a.get('Type')
 construction[k]=dict(launch=launch[k],yard=yard,engine=kind,rating=metric,wiki={name:wiki[k].get(name) for name in ['Builder','Launched','Laid down','Commissioned','Completed','Installed power']},card={name:cards[k].get(name)for name in ["Builder's Yard","Launch Date","Date Laid Down","Commission date","Crew complement"]},info={name:a.get(name)for name in ['Laid down','Commissioned','page','Shafts','Crew','Range']},number=ship.get('commission'))
(base/'construction-candidates.json').write_text(json.dumps(construction,ensure_ascii=False,indent=1),encoding='utf8')
print('launches',len(dates),'JCI cards',sum(bool(a)for a in cards.values()))
print('for review',[k for k,v in dates.items() if len(set(y for y in v if y))>1])
