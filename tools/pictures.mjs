import fs from 'node:fs'
import sharp from 'sharp'
const inDir='output/research/',outDir='public/history/'
const licences=JSON.parse(fs.readFileSync(inDir+'licenses.json','utf8'))
const db=JSON.parse(fs.readFileSync('public/data/battle.json','utf8'))
const selected=new Set(('abdiel acasta achates acheron active agincourt ajax ambuscade ardent ariel attack b97 b98 badger barham bellerophon bellona benbow birkenhead birmingham blackprince blanche boadicea broke calliope canada canterbury caroline castor centurion champion chester cochrane collingwood colossus comus conqueror constance contest cordelia defence defender derfflinger deutschland dublin dukeofedinburgh engadine erin falmouth fearless fortune frankfurt frauenlob friedrichdergrosse g102 g7 galatea gloucester goshawk hamburg hampshire helgoland hercules hessen hydra inconstant indefatigable indomitable inflexible invincible ironduke kaiser kempenfelt kinggeorgev konig kronprinz landrail lapwing laurel liberty lion lizard lutzow lydiard malaya marksman marlborough midge minion minotaur moltke monarch mounsey munchen neptune newzealand oak opal orion ostfriesland phaeton pillau pommern porpoise posen princessroyal prinzregentluitpold queenmary regensburg revenge rheinland rostock royalist royaloak s17 s18 s19 schlesien schleswigholstein seydlitz shannon shark southampton sparrowhawk spitfire stettin stvincent superb temeraire thunderer thuringen tiger tipperary turbulent unity v189 v2 v3 v5 v6 valiant vanguard vondertann warrior warspite westfalen wiesbaden yarmouth').split(' '))
const notes={
 wiesbaden:'登记年份 1915，彩色明信片的题字提到日德兰战损。着色不能作为涂装依据。',
 pillau:'移交意大利后改名巴里，泊于威尼斯。已改装的舾装不能代表 1916 年。',
 mounsey:'美国海军博物馆藏。原图标为第一次世界大战时期，登记页所列 2015 年为数字条目时间。',
 g102:'一战后由美方接管，照片左数第二艘为 G102。舰艏号码不据此反推到 1916 年。',
 broke:'1916 年 6 月在泰恩河畔船坞里，从右舷看日德兰碰撞造成的舰艏损伤。',
 b98:'德国联邦档案馆藏，摄影于 1917 年 10 月 17 日。档案说明与后人考证对艇号有不同标注，按地点及下水日期暂归 B98。此为利鲍触雷后的损伤，与日德兰无关。',
 canada:'1921 年移交智利后，已恢复阿尔米兰特·拉托雷之名。不能据此推定 1916 年的舾装。',
 frankfurt:'第一次世界大战结束后移交美国的法兰克福号，时间约为 1920 至 1921 年。',
 v5:'1920 年代改装后的状态，不能据此复原本役时的装备。',
 s18:'登记注明经 1916 至 1917 年改装，不能据此反推参战时的外观。',
 g7:'基尔的明信片，原始拍摄时间未定，可能经过修版。',
 attack:'1915 年多格尔沙洲海战，贝蒂将将旗移至本舰。此为另一战役。',
 munchen:'一战以前的慕尼黑号。供舰影对照。',
 gloucester:'1918 年摄于布林迪西。涂装可能已改。',
 valiant:'20 世纪 30 年代舰影，双烟囱已经合并。参战时为双烟囱。',
 warspite:'1916 年 5 月 31 日，摄自勇士号。图中为厌战号和马来亚号。',
 lion:'1915 年照片，可见舷侧防雷网杆。照片早于本役。',
 derfflinger:'1918 至 1919 年照片，前桅已经改建。1916 年复原保留单杆桅。',
 konig:'英国海军情报部门在 1918 年制作的识别画，不能用作现场照片。',
 lutzow:'约 1916 年的德国明信片，烟云和轮廓有印刷处理。',
 seydlitz:'1913 到 1914 年间，服役早期的塞德利茨号。',
 queenmary:'《大战史》第五卷所收图像，拍摄日期未详。',
 dublin:'来自欧洲一战史料项目的明信片，可能摄于战前。',
 spitfire:'1916 年 6 月 2 日，碰撞及炮击造成的战损。',
 phaeton:'1916 年 5 月 4 日，第 1 轻巡洋舰分队和水上飞机母舰。',
 barham:'1917 年照片，不能逐项反推日德兰的舾装。',
 kronprinz:'1919 年摄于斯卡帕湾。当时已改名为威廉皇储号。',
 active:'战时迷彩涂装，不据此推定 1916 年的涂色。',
 schleswigholstein:'战间期照片，烟囱、桅杆及上层建筑已有变化。'
}
const credits={dublin:'David Pounder / Europeana 1914–1918',opal:'Tyne & Wear Archives & Museums · DS.DOX/6/8',queenmary:'The Story of the Great War, Vol. V',lutzow:'佚名 · 德国明信片',seydlitz:'U.S. Naval History and Heritage Command / Office of Naval Intelligence'}
const photos={}
fs.mkdirSync(outDir,{recursive:true})
for(const k of [...selected].sort()){
 const v=licences[k],src=inDir+'photo-'+k
 if(!v?.licence||!fs.existsSync(src))throw Error('Unlicensed or missing '+k)
 const {format,width,height}=await sharp(src).metadata()
 const path=k+'.'+(format==='jpeg'?'jpg':format)
 const type=k==='konig'?'识别画':['lutzow','dublin','g7','wiesbaden'].includes(k)?'明信片':'历史照片'
 const date=k==='mounsey'?'1914–1918':v.date.replace(/Unknown date.*/,'').slice(0,60)
 const post=/^(192|193|194|World War II|early 193|May 1919|March 1919)/.test(date)
 let note=notes[k]||(post?'战后形态，不能据此推定 1916 年的配置。':'仅作舰体识别参考，拍摄状态可能与参战时不同。')
 let author=credits[k]||v.author.replaceAll('Unknown authorUnknown author','佚名').replace('UnknownUnknown','Unknown').split(/ Alternative names | Description |institution QS|artist QS|author QS|—IWM shows/)[0].slice(0,118)||'佚名'
 // A creator-template label is not proof of individual authorship.
 const launch=db.ships.find(s=>s.id===k)?.build?.launched
 if(/^Ernest Hopkins/.test(author)&&Number(launch?.slice(0,4))>1911){
    author='原图录署名 Ernest Hopkins，摄影者待考'
    note+=' 图录给出的生卒年止于 1911 年，早于本舰下水，不能据此确定摄影者。'
 }
 const href=v.link?.startsWith('//')?'https:'+v.link:v.link
 if(!fs.existsSync(outDir+path))fs.copyFileSync(src,outDir+path)
 photos[k]={path,width,height,type,author,date,src:v.source,licence:v.licence,url:href||v.source,title:v.title.replace(/^File:/,''),note}
}
fs.writeFileSync('public/data/photos.json',JSON.stringify(photos))
const others=db.ships.filter(s=>!photos[s.id]&&db.ships.some(f=>s.class===f.class&&photos[f.id]))
const md=['# 影像出处和许可','','影像按原始下载字节保留。馆藏参考图不改变、重绘或嵌入三维舰体。点击网页图注可访问登记页和单项许可，馆藏名称与编号按登记信息列出。拍摄年代和参战年代分别处理。','',...Object.values(photos).map(q=>`- [${q.title}](${q.src}) · ${q.author} · [${q.licence}](${q.url})　${q.note}`)]
fs.writeFileSync('docs/影像许可.md',md.join('\n')+'\n')
console.log(Object.keys(photos).length,'specific images;',others.length,'sister references;',250-others.length-Object.keys(photos).length,'awaiting images.')
