"""Build a list of possible independent checks. Do not import the results as facts.
Only run with --cards to retrieve local research copies outside the web root."""
from gather import page, base
from pathlib import Path
from urllib.request import Request,urlopen
from urllib.parse import urlparse
import json,re,unicodedata,sys,time
from concurrent.futures import ThreadPoolExecutor
from itertools import chain

root=Path(__file__).resolve().parents[1]
roster=json.loads((root/'data/roster.json').read_text(encoding='utf8'))
def clean(s):
    return re.sub('[^a-z0-9]','',unicodedata.normalize('NFKD',s.casefold()))
aliases={'lizzard':'lizard','grossekurfurst':'grosserkurfurst','termagent':'termagant','pilau':'pillau','frankfurtflagship':'frankfurt','deutschlandminelayer':'deutschland'}
ships={clean(v['name']):k for k,v in roster.items()}
refs={}
for r in page('ships-table').xpath('//tr[td]'):
    name=clean(r.xpath('td')[0].text_content())
    url=r.xpath('.//a/@href')[0]
    if name in ['v46','v48'] and not url.endswith('v-46/'): continue
    key=ships.get(aliases.get(name,name))
    if key and url.startswith('https://www.jutland1916.com/ship/'):
        refs[key]=url
(base/'card-index.json').write_text(json.dumps(refs,indent=1),encoding='utf8')
def download(item):
    id,url=item
    out=base/('card-'+id)
    if out.exists():return
    try:
        request=Request(url,headers={'User-Agent':'JutlandExhibitResearch/1.0 (naval history research)'})
        with urlopen(request,timeout=18) as response:
            data=response.read()
            if b'wpb_wrapper' in data and b'<h3>' in data:out.write_bytes(data)
            else:print(id,'no card markup')
    except Exception as e:
        print(id,str(e)[:96],flush=True)
    time.sleep(1.7)
if '--cards' in sys.argv:
    with ThreadPoolExecutor(2) as pool:
        list(pool.map(download,refs.items()))
print(len(refs),'candidate cards')
print('no candidate:',[k for k in roster if k not in refs])
print(sum((base/('card-'+k)).exists() for k in roster),'available')

