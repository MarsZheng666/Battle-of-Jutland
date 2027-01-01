// Each cue describes starting camera height and standoff in ship lengths.
// Port angles are negative, 0 is dead ahead. A film cut never changes a ship's position.
export const shots={
 dirigible:[-51,1.394,.26,33,-.029,.067,9,-.139],
 ventral:[96,1.34,-.208,35,-.038,.011,-15,.18],
 cables:[145,1.44,.341,31,-.046,.052,9,-.08],
 ferry:[-47,1.53,.588,35,.068,.014,14,-.22],
 launch:[48,1.48,.34,37,.17,.012,-16,-.154],
 lowFly:[-67,1.38,.292,37,.147,.0,19,-.118],
 bank:[-148,1.51,.481,35,.09,.017,12,-.11],
 nearAA:[-79,1.79,.402,38,.124,.018,21,.094],
 rope:[107,1.77,.65,34,.185,.041,-6,.095],
 merchant:[-81,1.45,.22,36,.135,.042,19,-.138],
 oncoming:[142,1.64,.22,37,.11,.131,-36,.263],
 glancing:[78,1.94,.426,32,.089,.011,28,-.37],
 opening:[-45,1.165,.133,36,.082,.105,9,.089],
 opening2:[-33,1.31,.102,34,.072,.06,-13,-.13],
 profile:[-76,1.7,.257,34,.092,.04,-10,-.16],
 horizon:[-22,2.43,.081,28,.063,.018,-23,-.69],
 reverse:[116,1.57,.231,31,.061,.038,13,.18],
 bridge:[-39,.78,.11,37,.066,.082,9,-.087],
 passage:[53,1.38,.107,32,.081,.033,18,-.18],
 gunnery:[-51,1.38,.186,34,.071,.097,6,-.11],
 salvo:[-118,1.56,.162,31,.101,.06,14,-.205],
 column:[-24,2.45,.82,34,.08,-.018,-23,-.33],
 rise:[38,2.6,.67,28,.1,.04,14,.137],
 recon:[-41,3.27,1.27,37,.079,.041,-9,-.44],
 van:[-13,1.41,.26,39,.085,.073,-13,-.16],
 chase:[153,1.47,.26,34,.138,.041,-13,.049],
 surface:[-59,1.27,.038,38,.052,.071,23,-.21],
 attack:[-29,1.8,.15,36,.078,.06,-23,-.25],
 hit:[112,1.63,.204,34,.12,.06,8,-.17],
 passing:[-116,2.621,.438,33,.068,.02,19,-.24],
 upturned:[143,1.367,.203,31,.052,.004,-21,-.26],
 loss:[-61,2.57,.369,36,.273,.037,-8,.18],
 debris:[123,3.27,.43,34,.21,.04,14,.34],
 wideLoss:[-81,3.76,.39,33,.392,.034,4,.12],
 overhead:[138,2.79,3.79,38,.091,.031,8,.32],
 escape:[-145,2.67,.48,32,.098,.04,-13,.37],
 twilight:[26,1.51,.062,33,.09,.095,12,-.075],
 light:[-129,1.79,.117,38,.084,.07,12,.15],
 mineRun:[172,.927,.181,31,.032,.006,-8,-.068],
 mineWake:[-163,.794,.079,29,.031,.016,-5,.039],
 closing:[127,2.46,.214,29,.11,.069,7,.33]
}
export const direction={
 profile:['ferry','profile','overhead'],
 chart:['chart','column','rise'],line:['column','passage','profile','rise'],scout:['van','surface','recon'],
 sea:['surface','reverse','horizon','chase'],bridge:['bridge','passage','van'],salvo:['gunnery','salvo','surface','column'],
 attack:['attack','rise','surface'],hit:['hit','gunnery','chase'],loss:['loss','wideLoss','escape'],
 impact:['rise','light','passage'],turn:['rise','overhead','chase','column'],night:['light','passage','horizon'],end:['closing']
}
export const cues={
 91440:['mineRun','chart','mineWake','light'],93840:['chart','chase'],96000:['profile','chart','light'],
 [-22800]:['chart'],[-18000]:['chart','horizon'],[-5400]:['column','chart','light'],3600:['light','surface','chart'],9000:['chart','column','chase'],
 50400:['chart','recon'],51600:['merchant@fjord','van@b109','chart'],52080:['opening2','rise'],52560:['reverse@galatea','profile'],
 54360:['rope@short184','passage'],54480:['launch@short184','bank@short184'],55200:['lowFly@short184','recon@frankfurt'],
 55488:['nearAA@short184','bank@short184'],55800:['lowFly@short184','column@frankfurt'],56760:['bank@short184','lowFly@short184'],
 56700:['column','profile'],56880:['opening','salvo','column','passage'],57120:['reverse','profile','van'],
 57600:['gunnery','profile'],58500:['attack','recon'],58860:['reverse','column'],59209:['passage','profile@newzealand'],59400:['recon','chase'],59580:['van','chart'],60000:['rise','overhead','chase'],
 60900:['overhead','reverse'],61020:['passage','profile'],62400:['reverse','horizon'],
 64800:['chart','column','rise'],65700:['column','chart','rise'],65940:['recon','rise'],66240:['opening2','profile'],
 66540:['gunnery','column'],66780:['rise','chart','column'],68040:['reverse','hit'],68100:['overhead','column','chart'],
 69420:['rise','chart','overhead'],69600:['attack','surface'],69780:['chart','column','salvo'],69900:['salvo','surface'],70032:['rise','attack'],70182:['loss','debris'],70500:['profile','horizon'],
 71700:['twilight','column'],72420:['twilight','surface','escape'],73140:['light','twilight','salvo'],74100:['twilight','escape'],
 75600:['chart','light'],80580:['loss','wideLoss','light'],86400:['horizon','light','reverse'],89555:['salvo@broke','light@g88'],90540:['ferry','profile','overhead'],91080:['rise','chase@s54'],91200:['ferry','overhead','reverse'],92700:['loss','wideLoss'],
 85020:['glancing','passage','reverse'],
 94860:['column','chart'],96300:['ferry@marlborough','profile@fearless','chart'],97800:['ferry','column@revenge','escape'],
 97200:['dirigible@l11','cables@l11'],98040:['chase','ventral@l11'],98220:['gunnery','dirigible@l11','chase@tiger'],
 99297:['salvo','ventral@l11'],99600:['cables@l11','chart'],99900:['gunnery','dirigible@l11'],100320:['salvo','ventral@l11'],
 100560:['salvo','dirigible@l11','chase@benbow'],101218:['salvo','ventral@l11'],101280:['passage','chart'],
 102000:['cables@l11','dirigible@l11'],102900:['dirigible@l11','chart'],
 99840:['rise','column'],100500:['chart','bridge'],106800:['chart','van'],124260:['profile','column'],
 94200:['wideLoss','loss'],95940:['rise','chart','profile'],99000:['chart','horizon'],99020:['launch','salvo@champion'],99120:['hit','horizon@champion','surface@champion'],101400:['light','ferry@rostock','chase'],117300:['rise','chase@g40'],122400:['closing','escape'],129600:['closing']
}
// Early chart cutaway, before the gunnery abreast the fleet's turn.
export const cutaways=[
 {start:59290,end:59305,id:'newzealand',name:'salvo'},
 {start:59305,end:59321,id:'newzealand',name:'passing'},
 {start:69780,end:69800,id:'ironduke',name:'chart'},
 {start:85006,end:85020,id:'spitfire',name:'oncoming'}
]
export const opening=56884.245
export const viewOptions=[
 ['director','电影导演','Clapperboard','R 恢复，环舰时自动切舰'],
 ['strategy','战略全局','Globe2','北海水域与两军部署'],
 ['tactical','战术海图','Map','编队、射线及历史航迹'],
 ['aerial','战术俯瞰','Scan','俯视三维舰队'],
 ['follow','单舰跟随','Ship','绕当前舰艇观察'],
 ['bridge','舰桥视角','Binoculars','站在舰桥向外观察'],
 ['sea','海面低机位','Waves','贴近水面跟拍'],
 ['free','自由观察','Move3d','WASD 直接进入并移动'],
 ['command','指挥官视角','Compass','按当时情报限制敌情']
]
