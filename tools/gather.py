"""Fetch research copies outside the web root. No HTML is redistributed with the site."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import urllib.request as req, time
from lxml import html
base=Path(__file__).resolve().parents[1]/'output'/'research'
base.mkdir(exist_ok=True,parents=True)
def fetch(item):
    name,url=item
    path=base/name
    if path.exists(): return
    for i in range(2):
        try:
            r=req.urlopen(req.Request(url,headers={'User-Agent':'JutlandExhibitResearch/1.0 (historical educational research; contact via local project)' }), timeout=28)
            data=r.read()
            if not data: raise ValueError('empty')
            path.write_bytes(data)
            print(name,len(data),flush=True)
            return
        except Exception as e:
            print(name,str(e)[:100],flush=True)
            if any(code in str(e) for code in ['403','404','429']): break
            time.sleep(3)
def batch(items,n=4):
    with ThreadPoolExecutor(n) as pool: list(pool.map(fetch,items.items()))
def page(name):
    data=(base/name).read_bytes()
    try: return html.fromstring(data.decode('utf8'))
    except UnicodeError: return html.fromstring(data.decode('windows-1252',errors='replace'))
if __name__=='__main__':
    batch({
    'order':'https://www.gwpda.org/naval/jutob.htm',
    'order2':'https://en.wikipedia.org/wiki/Order_of_battle_at_Jutland',
    'battle':'https://en.wikipedia.org/wiki/Battle_of_Jutland',
    'navy':'https://www.naval-history.net/WW1Book-RN3b.htm',
    'maps':'https://www.jutland1916.com/maps/',
    'ships-table':'https://www.jutland1916.com/ships-table/',
    'tnauk.pdf':'https://cdn.nationalarchives.gov.uk/documents/education/jutland.pdf',
    'dispatches':'https://www.gutenberg.org/files/43787/43787-h/43787-h.htm',
    'iron':'https://en.wikipedia.org/wiki/HMS_Iron_Duke_(1912)',
    'charts':'https://www.loc.gov/item/2015588079/?fo=json',
    'german':'https://en.wikisource.org/wiki/Germany%27s_High_Sea_Fleet_in_the_World_War/Chapter_10',
    'times':'https://www.battle-of-jutland.com/jutland-timeline.htm',
    'derfflinger':'https://en.wikipedia.org/wiki/SMS_Derfflinger',
    })
