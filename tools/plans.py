"""Study views only. Image copyrights remain with the named archives. Not redistributed."""
from references import *
import io
from PIL import Image
def plan(k,index=1):
    f=base/('plan-'+k)
    if f.exists():return
    if not (base/('wiki-'+k)).exists():return
    ps=list(pics(k))
    if len(ps)<=index:return
    name,page_url,imageurl=ps[index]
    imageurl=imageurl.replace('/commons/', '/commons/thumb/')+'/960px-'+imageurl.rsplit('/',1)[-1]
    print(k,name,imageurl,flush=True)
    try:
        r=req.urlopen(req.Request(imageurl,headers={'User-Agent':'JutlandExhibitResearch/1.0 (offline history exhibit, educational research)'}),timeout=35)
        b=r.read()
        if not b:return
        img=Image.open(io.BytesIO(b));img.verify()
        f.write_bytes(b)
        print(k,len(b),'ref',page_url,flush=True)
    except Exception as e:
        print('err',e)
        if hasattr(e,'code') and e.code==429:raise
    time.sleep(45)
if __name__=='__main__':
    for k,i in {'lion':1,'lutzow':0,'invincible':1,'warspite':3,'ironduke':1,'vondertann':2,'konig':0,'kaiser':1,'queenmary':3,'tiger':6,'derfflinger':5,'indefatigable':1,'seydlitz':1}.items():plan(k,i)