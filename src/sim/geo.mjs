export const DEG=Math.PI/180, TAU=Math.PI*2, NM=1852, KNOT=NM/3600
export const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n))
export const mix=(a,b,k)=>a+(b-a)*k
export const smooth=(a,b,n)=>{const t=clamp((n-a)/(b-a));return t*t*(3-2*t)}
export const arc=a=>Math.atan2(Math.sin(a),Math.cos(a))
export const compass=a=>(Math.round(a/DEG)%360+360)%360
export const range=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const bearing=(a,b)=>Math.atan2(b.x-a.x,a.z-b.z)
export const project=(lon,lat)=>[(lon-6)*(NM*60*Math.cos((lat+57)*.5*DEG)),(57-lat)*NM*60]
export const unproject=(x,z)=>{const lat=57-z/(60*NM);return [6+x/(60*NM*Math.cos((lat+57)*.5*DEG)),lat]}
export const pad=(v,n=2)=>String(v).padStart(n,'0')
export function positionText(x,z,precision=1){
 const [lon,lat]=unproject(x,z)
 function dm(n){
   const m=Math.round(Math.abs(n)*60*10**precision)/10**precision
   const d=Math.floor(m/60)
   return pad(d)+'°'+pad((m-d*60).toFixed(precision),precision?3+precision:2)+'′'
 }
 return dm(lat)+' N  '+dm(lon)+(lon<0?' W':' E')
}
export function gmt(t,seconds=true){
 t=Math.floor((t+86400)%86400)
 return pad(Math.floor(t/3600))+':'+pad(Math.floor(t/60)%60)+(seconds?':'+pad(t%60):'')
}
export const dateString=t=>t<0?'1916.05.30':t<86400?'1916.05.31':'1916.06.01'
export const days=t=>t<0?'5 月 30 日':t<86400?'5 月 31 日':'6 月 1 日'
export const seed=n=>{const a=Math.sin(78.233*n+12.9898)*43758.5453;return a-Math.floor(a)}
export function lastWhere(array,key,t) {
 let a=-1,b=array.length
 while(b>a+1){const m=(a+b)>>1;if(array[m][key]<=t)a=m;else b=m}
 return a
}