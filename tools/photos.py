"""Serial cache of approved Commons files. Honour server backoff, ignore repeated depictions of sister ships."""
from photo_index import *
exact='''inflexible indomitable valiant spitfire westfalen stettin ostfriesland helgoland deutschland prinzregentluitpold engadine turbulent ardent sparrowhawk castor dublin champion posen rheinland schlesien kronprinz thuringen schleswigholstein shannon minotaur cochrane calliope constance comus caroline royalist active blanche bellona abdiel oak ambuscade contest porpoise unity achates fortune minion kempenfelt marksman opal hardy midge canterbury acasta phaeton inconstant cordelia birmingham falmouth yarmouth birkenhead gloucester lydiard liberty landrail fearless defender acheron ariel attack hydra badger lizard goshawk lapwing munchen hamburg v2 v6 v3 v5 g7 s17 s18 canada v189 s19 regensburg frankfurt'''.split()
if __name__=='__main__':
    for k in sys.argv[1:] or exact:
        v=metadata(k)
        p=base/('photo-'+k)
        if not v or not v['licence'] or p.exists():continue
        try:
            req0=req.Request(v['image'],headers={'User-Agent':'JutlandExhibitResearch/1.0 (offline history exhibit; educational research)'})
            r=req.urlopen(req0,timeout=70)
            b=r.read()
            import io
            img=Image.open(io.BytesIO(b))
            img.verify()
            p.write_bytes(b)
            print(k,len(b),flush=True)
        except Exception as e:
            print(k,str(e)[:100],flush=True)
            if hasattr(e,'code') and e.code==429:
                print('Requested pause',e.headers.get('Retry-After'),flush=True)
                break
        time.sleep(135)