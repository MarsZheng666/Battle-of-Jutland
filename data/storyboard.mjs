// Each cue describes starting camera height and standoff in ship lengths.
// Port angles are negative, 0 is dead ahead. A film cut never changes a ship's position.
export const shots={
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
 loss:[-61,2.57,.369,36,.273,.037,-8,.18],
 wideLoss:[-81,3.76,.39,33,.392,.034,4,.12],
 overhead:[138,2.79,3.79,38,.091,.031,8,.32],
 escape:[-145,2.67,.48,32,.098,.04,-13,.37],
 twilight:[26,1.51,.062,33,.09,.095,12,-.075],
 light:[-129,1.79,.117,38,.084,.07,12,.15],
 closing:[127,2.46,.214,29,.11,.069,7,.33]
}
export const direction={
 chart:['chart','column','rise'],line:['column','passage','profile','rise'],scout:['van','surface','recon'],
 sea:['surface','reverse','horizon','chase'],bridge:['bridge','passage','van'],salvo:['gunnery','salvo','surface','column'],
 attack:['attack','rise','surface'],hit:['hit','gunnery','chase'],loss:['loss','wideLoss','escape'],
 turn:['rise','overhead','chase','column'],night:['light','passage','horizon'],end:['closing']
}
export const cues={
 0:['chart'],1:['chart','horizon'],2:['column','chart','light'],3:['light','surface','chart'],4:['chart','column','chase'],
 7:['chart','recon'],8:['van','passage','chart'],9:['opening2','rise'],12:['passage','profile'],
 15:['column','profile'],16:['opening','salvo','column','passage'],17:['reverse','profile','van'],
 19:['gunnery','profile'],22:['attack','recon'],23:['reverse','column'],25:['recon','chase'],27:['rise','overhead','chase'],
 30:['overhead','reverse'],31:['passage','profile'],33:['reverse','horizon'],
 36:['chart','column','rise'],38:['column','chart','rise'],39:['recon','rise'],41:['opening2','profile'],
 42:['gunnery','column'],44:['rise','chart','column'],47:['reverse','hit'],48:['overhead','column','chart'],
 52:['rise','chart','overhead'],53:['attack','surface'],54:['column','chart'],55:['profile','horizon'],
 56:['twilight','column'],57:['twilight','surface','escape'],58:['light','twilight','salvo'],59:['twilight','escape'],
 60:['chart','light'],64:['loss','wideLoss','light'],68:['horizon','light','reverse'],70:['profile','horizon'],
 72:['wideLoss','loss'],74:['rise','chart','profile'],75:['chart','horizon'],79:['closing','escape'],80:['closing']
}
export const opening=56884.245
export const viewOptions=[
 ['director','电影导演','Clapperboard','按事件自动取景'],
 ['strategy','战略全局','Globe2','北海水域与两军部署'],
 ['tactical','战术海图','Map','编队、射线及历史航迹'],
 ['aerial','战术俯瞰','Scan','俯视三维舰队'],
 ['follow','单舰跟随','Ship','绕当前舰艇观察'],
 ['bridge','舰桥视角','Binoculars','站在舰桥向外观察'],
 ['sea','海面低机位','Waves','贴近水面跟拍'],
 ['free','自由观察','Move3d','拖动、滚轮及 WASD'],
 ['command','指挥官视角','Compass','按当时情报限制敌情']
]