from references import *
from PIL import Image
override={'seydlitz':'Seydlitz_underway.jpg','lutzow':'SMS_Luetzow.jpg','warspite':'HMS_Warspite_and_HMS_Malaya_during_the_battle_of_Jutland.jpg','marlborough':'','wiesbaden':'','nomad':'','barham':'NH_50155.jpeg','konig':'SMS_Konig.jpg','lion':'HMS_Lion_(Lion-class_battlecruiser).jpg'}
def metadata(k):
    f=base/('meta-'+k)
    if not f.exists(): f=base/('commons-'+k)
    if not f.exists():return
    x=page(f.name)
    for el in x.xpath('//style|//script'):el.drop_tree()
    def col(n):
        return ' / '.join(' '.join(a.text_content().split()).split('date QS')[0].strip()[:200] for a in x.xpath('//td[@id="fileinfotpl_'+n+'"]/following-sibling::td[1]'))[:320]
    def field(n):return next((' '.join(a.text_content().split()) for a in x.xpath('//*[contains(concat(" ",@class," ")," licensetpl_'+n+' ")]')),None)
    url0=x.xpath('//*[@id="file"]//img/@src')
    if not url0:return
    pic=url0[0].split('?')[0]
    if pic.startswith('//'):pic='https:'+pic
    src=x.xpath('//link[@rel="canonical"]/@href')
    return dict(title=x.xpath('//h1')[0].text_content().strip(),date=col('date'),author=field('attr') or col('aut'),desc=col('desc'),licence=field('short'),link=field('link'),source=src[0] if src else 'https://commons.wikimedia.org/wiki/'+url.quote(x.xpath('//h1')[0].text_content().replace(' ','_')),image=pic)
def index_all():
    d={k:metadata(k) for k in idx}
    (base/'licenses.json').write_text(json.dumps({k:v for k,v in d.items() if v},ensure_ascii=False,indent=2),'utf8')
    return d
if __name__=='__main__':
    flag=sys.argv[1]
    if flag=='more':
        d={}
        for k in list(override)+list(idx):
            if k in override:
                if not override[k]:continue
                d['meta-'+k]='https://commons.wikimedia.org/wiki/File:'+url.quote(override[k])
            elif (base/('wiki-'+k)).exists() and not (base/('commons-'+k)).exists():
                ps=list(pics(k))
                if ps:d['commons-'+k]=ps[0][1]
        batch(d,2)
    if flag=='fetch':
        d=index_all()
        keys=sys.argv[2:] or list(idx)
        batch({'photo-'+k:v['image'] for k in keys if (v:=d.get(k)) and v['licence'] and not (k in override and not (base/('meta-'+k)).exists())},3)
    if flag=='list':
        for k,v in index_all().items():
            if v:print(k,v['licence'],v['date'][:36],v['title'][:68])
