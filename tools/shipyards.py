"""Compile selected facts. Compare against original tables before updating the
committed data/shipyards.json. See construction.py for the research inputs."""
from pathlib import Path
import json,re,datetime
base=Path('output/research')
read=lambda p:json.loads(Path(p).read_text(encoding='utf8'))
cards=read(base/'card-index.json')
candidate=read(base/'construction-candidates.json')
checks=read('data/launch-checks.json')
yards={
'Devonport DY':'德文波特皇家船厂','Portsmouth DY':'朴次茅斯皇家船厂','Chatham DY':'查塔姆皇家船厂','Pembroke DY':'彭布罗克皇家船厂',
'John Brown':'约翰·布朗','Fairfield':'费尔菲尔德','Beardmore':'比尔德莫尔','Cammell Laird':'卡梅尔·莱尔德','Swan Hunter':'斯旺·亨特','Denny':'丹尼',
'Thornycroft':'桑尼克罗夫特','Armstrong':'阿姆斯特朗','Yarrow':'亚罗','White':'怀特','Hawthorn Leslie':'霍索恩·莱斯利',
'Scotts':'斯科茨','Vickers':'维克斯','Palmer':'帕尔默','Thames IW':'泰晤士铁工厂','Doxford':'多克斯福德','Harland & Wolff Govan':'戈万 · 哈兰德与沃尔夫','Stephen':'斯蒂芬',
'London & Glasgow':'伦敦与格拉斯哥',
'Kaiserliche Werft Wilhelmshaven':'威廉港帝国船厂','AG Vulcan Hamburg':'汉堡 · 伏尔铿','AG Weser Bremen':'不来梅 · 威悉','Germaniawerft Kiel':'基尔 · 日耳曼尼亚',
'Kaiserliche Werft Kiel':'基尔帝国船厂','Howaldtswerke Kiel':'基尔 · 霍瓦尔特','Schichau Danzig':'但泽 · 希肖','AG Vulcan Stettin':'斯德丁 · 伏尔铿',
'Kaiserliche Werft Danzig':'但泽帝国船厂','Blohm & Voss Hamburg':'汉堡 · 布洛姆与福斯','Schichau Elbing':'埃尔宾 · 希肖'}
def yard(s):
 s=s.replace(',','').replace('A.G.','AG').replace('AG.','AG').replace('"','').replace('Voß','Voss')
 return {'Vulcan Werft Stettin':'AG Vulcan Stettin','Vulkan Stettin':'AG Vulcan Stettin','Schichtau Danzig':'Schichau Danzig','Schichau Werft Danzig':'Schichau Danzig'}.get(s,s)
def accepted_card(s):
 if not s:return None
 for fmt in ('%d.%m.%Y','%d %B %Y','%B %d %Y'):
  try:
   return datetime.datetime.strptime(s.replace(',',''),fmt).date().isoformat()
  except ValueError:pass
 return None
result={}
for id,s in candidate.items():
 af=id in ('g101','g102','g103','g104')
 page=s['info']['page']
 uk=not (page or af)
 source='YD' if uk else 'YGA' if af else 'YG'+page[3:].upper()
 plant=yard(s['yard'])
 if plant not in yards:raise ValueError(plant)
 launch=s['launch'];engine=s['engine'];rating=s['rating']
 if uk:
  mech='三胀往复式蒸汽机' if engine=='TE' else '蒸汽轮机'
  hp=[int(rating[1])] if rating else []
  unit=rating[2]if rating else ''
 elif af:
  mech='日耳曼尼亚蒸汽轮机';hp=[28000];unit='hp'
 else:
  if 'expansion' in engine:mech=engine[0]+' 缸往复式蒸汽机'
  elif engine in ('Parsons','Parson'):mech='帕森斯蒸汽轮机'
  elif engine=='AEG':mech='AEG 蒸汽轮机'
  else:mech='蒸汽轮机'
  hp=[int(t)for t in re.findall(r'\d+',rating)];unit='shp'
 record={'yard':plant,'yardCN':yards[plant],'launched':launch,'machinery':mech,'hp':hp,'unit':unit,'source':source}
 if id in checks:
  q=checks[id]
  record.update(launched=q[0],decision=q[3],compare='YC'+id.upper())
  if len(q)>4:record['finished']=q[4]
  if record['launched']!=launch:record['alternate']=launch
 raw=s['card']['Launch Date']
 if raw and raw not in ('–','-') and accepted_card(raw)==record['launched']:
  record['parallel']=cards[id]
 if af:record['reach']=[2420,20]
 if page:
  if 'expansion' in engine:record['transcription']=True
  if id not in ('lutzow','derfflinger'):
   match=re.match(r'(\d+) sm at (\d+) ?kn$',s['info']['Range']or'')
   if match:record['reach']=list(map(int,match.groups()))
 etc=dict(moorsom='YPM',morris='YPR',termagant='YPT',turbulent='YPU',engadine='YPE')
 if id in etc:
  record.update(hp=[13800 if id=='engadine' else 25000],unit='shp',powerSource=etc[id])
  if id in ('termagant','turbulent'):record.update(machinery='3 台帕森斯型蒸汽轮机')
 if id=='v189':
  record.pop('transcription',None)
  record.update(machinery='2 台 AEG–伏尔铿蒸汽轮机',hp=[18000],unit='hp',reach=[1170,17],source='YGV189')
 assert datetime.date.fromisoformat(record['launched']).year<=1916
 result[id]=record
d=Path('data')
(d/'shipyards.json').write_text(json.dumps(result,indent=1,ensure_ascii=False)+'\n',encoding='utf8')
print(len(result),'ships',sum('compare'in v for v in result.values()),'editorial comparisons',sum('parallel'in v for v in result.values()),'matching centenary dates')
