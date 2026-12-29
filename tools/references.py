"""Build a candidate list of contemporary images. Review date, identity and licence by hand."""
from gather import *
import re,json,urllib.parse as url,sys
def slug(x):
    return re.sub('[^a-z0-9]','',x.lower().replace('ö','o').replace('ü','u').replace('ä','a').replace('ß','ss'))
idx={}
def index():
    el=page('order2').xpath('//*[@id="mw-content-text"]')[0]
    for x in el.xpath('.//a[starts-with(@title,"HMS ") or starts-with(@title,"SMS ")]'):
        key=slug(x.text_content().replace('\xa0',' ').replace('HMS ','').replace('SMS ',''))
        if not key or key in idx and '(' not in x.get('href'):continue
        idx[key]=url.quote(url.urljoin('https://en.wikipedia.org',x.get('href')), safe=':/%,()_-')
    idx['canada']='https://en.wikipedia.org/wiki/Chilean_battleship_Almirante_Latorre'
    for k in list(idx)[249:-1]:
        del idx[k]
    (base/'ship-index.json').write_text(json.dumps(idx,ensure_ascii=False,indent=2),'utf8')
index()
lead='ironduke lion queenmary invincible indefatigable warspite lutzow derfflinger seydlitz friedrichdergrosse tiger barham princessroyal newzealand kaiser koning konig moltke vondertann southampton galatea defence pommern blackprince marlborough elbing nestroy nomad nestor shark chester tipperary warrior wiesbaden frauenlob rostock malaya agincourt'.split()
def facts(k):
    p=page('wiki-'+k)
    inf=p.xpath('//table[contains(@class,"infobox")]')
    if not inf:return {}
    rows={}
    for r in inf[0].xpath('.//tr'):
        t=[' '.join(a.text_content().split()) for a in r.xpath('./td|./th')]
        if len(t)>1:rows.setdefault(t[0].rstrip(':'),t[1])
    return rows
def pics(k):
    p=page('wiki-'+k)
    for x in p.xpath('//img[contains(@src,"commons")]'):
        src=x.get('src').split('?')[0]
        if not re.search(r'(jpg|png|jpeg|webp)$',src,re.I) or '.svg' in src or int(x.get('width','0'))<90: continue
        raw=url.unquote(src.split('/')[-2])
        yield (raw,'https://commons.wikimedia.org/wiki/File:'+url.quote(raw),'https://upload.wikimedia.org/wikipedia/commons/'+src.split('/commons/thumb/')[-1].rsplit('/',1)[0])
if __name__=='__main__':
    flag=sys.argv[1]
    keys=[k for k in lead if k in idx]
    if 'all' in flag:keys=list(idx)
    if flag.startswith('wiki'):
        batch({'wiki-'+k:idx[k] for k in keys if 'redlink' not in idx[k]},2)
    elif flag.startswith('info'):
        d={}
        for k in keys:
            if (base/('wiki-'+k)).exists():
                ps=list(pics(k))
                if ps:
                    p=ps[0]
                    d['commons-'+k]=p[1]
        batch(d,3)
    elif flag=='list':
        for k in idx:
            if not (base/('wiki-'+k)).exists():continue
            rows=facts(k)
            print(k,rows.get('Class and type'),rows.get('Commissioned',rows.get('Completed','–')),'; '.join(p[0] for p in list(pics(k))[:2]))
