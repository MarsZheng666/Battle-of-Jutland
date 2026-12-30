"""Download public domain SVG originals for the texture atlas. One file at a time."""
from pathlib import Path
from urllib.request import Request,urlopen
from lxml import html,etree
import time
urls={'de':'War_Ensign_of_Germany_(1903%E2%80%931919).svg',
      'gb':'Naval_ensign_of_the_United_Kingdom.svg',
      'ms':'Naval_Ensign_of_the_Federated_Malay_States.svg'}
out=Path('assets/ensigns')
out.mkdir(exist_ok=True,parents=True)
def fetch(url):
    request=Request(url,headers={'User-Agent':'JutlandExhibitResearch/1.0 (offline history exhibit; educational research)'})
    with urlopen(request,timeout=45) as r:return r.read()
i=0
for code,f in urls.items():
    path=out/(code+'.svg')
    if path.exists():continue
    if i:time.sleep(180)
    i+=1
    page=html.fromstring(fetch('https://commons.wikimedia.org/wiki/File:'+f))
    link=page.xpath('//*[@id="file"]/a/@href')[0]
    if link.startswith('//'):link='https:'+link
    assert link.startswith('https://upload.wikimedia.org/')
    data=fetch(link)
    root=etree.fromstring(data,etree.XMLParser(no_network=True,resolve_entities=False))
    assert etree.QName(root).localname=='svg'
    assert not root.xpath('//*[local-name()="script"]')
    print(link,len(data),flush=True)
    path.write_bytes(data)
