// British armoured cruisers at Jutland. Stations are in metres from
// midships, positive forward. Preserve the ram overhang in registering
// the shorter deck plans with the as-fitted profiles (see data/outfit).
const twins=(x,b)=>[[x,b],[x,-b]]
export const armourTypes={
 // Primary datum J9965: the outboard hoists curve inwards at the ends.
 Minotaur:{
   guns:[50.42,-54.05],funnels:[26.05,13.78,2.98,-7.64],diam:3.58,height:20.26,
   poles:[[30.98,49.52,1,29.52,-1],[-35.65,46.81,1,25.34,1]],
   bridge:34.13,step:39.74,side:4.69,rise:2.69,conning:38.58,
   battery:[[31.6,7.13],[17.46,8.38],[.57,8.6],[-16.12,8.38],[-30.33,7.19]],
   boats:[[16.41,9.9],[2.08,10.8],[-11.14,10.2],[-23.2,9.82]],
   refs:['CAMU','CAMF','CAMP','CAMR','CAMB','NB75V']
 },
 Warrior:{
   guns:[49.76,...twins(23.52,8.02),...twins(-24.79,8.11),-52.01],
   funnels:[22.36,11.7,1.17,-9.46],diam:3.09,height:17.29,
   poles:[[28.72,44.57,1,27.91,-1],[-36.18,42.16,1,24.64,1]],
   bridge:32.36,step:31.21,side:4.91,rise:2.66,conning:36.78,
   battery:[[5.67,8.49],[-6.64,8.49]],boats:[[12.8,8.77],[1.05,9.52],[-11.97,10.36]],
   refs:['CAWU','CAWP','CAWB','NB75V']
 },
 // Re-armament in March. The original five apertures per side survive
 // as blank covers. The later 1917 eight-gun fit is not represented.
 Edinburgh:{
   guns:[49.73,...twins(23.46,8.03),...twins(-24.62,8.12),-51.93],
   funnels:[22.34,11.73,1.02,-9.67],diam:3.22,height:18.8,
   poles:[[28.85,44.95,1,27.16,-1],[-36.07,42.41,1,24.19,1]],
   bridge:32.23,step:31.28,side:4.89,rise:2.65,conning:36.91,
   battery:[[12.74,9.13,'open'],[-.72,9.31,'open'],[-14.24,9.08,'open']],
   former:[15.34,7.5,-.54,-8.58,-16.17],
   boats:[[10.6,10.4],[-1.97,9.66],[-14.78,9.86]],
   refs:['CAEU','CAEP','CAER','CAEB','CAEH','NB6VII']
 },
 // The four low 6-inch guns moved up in Belfast. The upper guns
 // of the two-storey aft casemates stayed in their old embrasures.
 Devonshire:{
   guns:[47.31,...twins(30.83,6.31),-47.59],
   funnels:[23.71,13.52,3.19,-6.93],diam:3.11,height:17.26,
   poles:[[31.5,42.27,1,25.04,-1],[-33.53,40.66,1,23.8,1]],
   bridge:35.59,step:36.68,side:4.86,rise:2.72,conning:38.51,
   battery:[[13.71,8.76,'open'],[-10.34,8.94,'open'],[-31.03,8.01,'upper']],
   former:[1.11,-31.03],boats:[[14.92,9.66],[3.13,10.1],[-9.93,9.97],[-21.12,8.41]],
   refs:['CAHP','CAHR','NB75I','NB6VII']
 }
}
export function armouredPlan(key){
  const r=armourTypes[key]
  const stacks=r.funnels.map(x=>[x,r.diam,r.diam*.968,r.height])
  return [r.guns,stacks,r.poles,r.bridge,r.step,r.side,r.rise,r.battery.map(a=>a[0])]
}
