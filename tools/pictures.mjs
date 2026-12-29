import fs from 'node:fs'
import sharp from 'sharp'
const inDir='output/research/',outDir='public/history/'
const licences=JSON.parse(fs.readFileSync(inDir+'licenses.json','utf8'))
const db=JSON.parse(fs.readFileSync('public/data/battle.json','utf8'))
const selected=new Set(('abdiel acasta achates active agincourt ajax ambuscade ardent barham bellerophon bellona benbow blackprince blanche boadicea calliope canterbury caroline castor centurion champion chester cochrane collingwood colossus comus conqueror constance contest cordelia defence derfflinger deutschland dublin dukeofedinburgh engadine erin fortune frauenlob friedrichdergrosse galatea hampshire helgoland hercules hessen inconstant indefatigable indomitable inflexible invincible ironduke kaiser kempenfelt kinggeorgev konig kronprinz lion lutzow malaya marksman midge minion minotaur moltke monarch neptune newzealand oak opal orion ostfriesland phaeton pommern porpoise posen princessroyal prinzregentluitpold queenmary revenge rheinland rostock royalist royaloak schlesien schleswigholstein seydlitz shannon shark southampton sparrowhawk spitfire stettin stvincent superb temeraire thunderer thuringen tiger tipperary turbulent unity valiant vanguard vondertann warrior warspite westfalen').split(' '))
const notes={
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
 const type=k==='konig'?'识别画':['lutzow','dublin'].includes(k)?'明信片':'历史照片'
 const date=v.date.replace(/Unknown date.*/,'').slice(0,60)
 const post=/^(192|193|194|World War II|early 193|May 1919|March 1919)/.test(date)
 const note=notes[k]||(post?'战后形态，不能据此推定 1916 年的配置。':'仅作舰体识别参考，拍摄状态可能与参战时不同。')
 const author=credits[k]||v.author.replaceAll('Unknown authorUnknown author','佚名').replace('UnknownUnknown','Unknown').split(/ Alternative names | Description |institution QS|artist QS|author QS|—IWM shows/)[0].slice(0,118)||'佚名'
 const href=v.link?.startsWith('//')?'https:'+v.link:v.link
 if(!fs.existsSync(outDir+path))fs.copyFileSync(src,outDir+path)
 photos[k]={path,width,height,type,author,date,src:v.source,licence:v.licence,url:href||v.source,title:v.title.replace(/^File:/,''),note}
}
fs.writeFileSync('public/data/photos.json',JSON.stringify(photos))
const others=db.ships.filter(s=>!photos[s.id]&&db.ships.some(f=>s.class===f.class&&photos[f.id]))
const md=['# 影像出处和许可','','影像按原始下载字节保留。馆藏参考图不改变、重绘或嵌入三维舰体。点击网页图注可访问登记页和单项许可，馆藏名称与编号按登记信息列出。拍摄年代和参战年代分别处理。','',...Object.values(photos).map(q=>`- [${q.title}](${q.src}) · ${q.author} · [${q.licence}](${q.url})　${q.note}`)]
fs.writeFileSync('docs/影像许可.md',md.join('\n')+'\n')
console.log(Object.keys(photos).length,'specific images;',others.length,'sister references;',250-others.length-Object.keys(photos).length,'awaiting images.')