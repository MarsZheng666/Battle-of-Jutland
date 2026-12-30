// Shared displacement for the water and both ship and torpedo wakes.
// Positions are relative to the same floating origin. The broadest
// cascade has a separate directional spread from the wind waves.
export const surfaceVertex=/*glsl*/`
 uniform float uWaveStep,uSpectrum;
 uniform sampler2D uSea0,uSea1,uSea3,uNoise;
 uniform vec2 uWaterUV[12];
 uniform vec4 uWave[7];
 vec3 displacement(vec2 base,float d,out vec2 slope,out float crest){
   vec2 horizontal=vec2(0.);
   slope=vec2(0.);
   crest=0.;
   float h=0.;
   for(int i=0;i<7;i++){
      vec4 wave=uWave[i];
      float phase=dot(base,wave.xy)+wave.w;
      float si=sin(phase);
      float k=length(wave.xy);
      float weight=1.-smoothstep(.55,2.55,(d+9.)*k*uWaveStep);
      float amp=wave.z*weight;
      vec2 dir=wave.xy/k;
      float dx=cos(phase)*amp;
      h+=amp*si;
      slope+=wave.xy*dx;
      crest+=si*k*amp*1.59;
      horizontal+=.37*dir*dx;
   }
   if(uSpectrum>.5){
      float lod=log2(max(.01,(d+11.)*uWaveStep));
      vec2 u=base+horizontal;
      vec3 basin=textureLod(uNoise,u/638.277+uWaterUV[0],max(0.,lod-.3)).rgb-.5;
      vec3 eddy=textureLod(uNoise,(u+basin.xy*16.)/151.992+uWaterUV[1],max(0.,lod+1.78)).rgb-.5;
      vec4 swell=textureLod(uSea3,(u+basin.xy*24.)/959.73+uWaterUV[11],max(0.,lod-1.88));
      vec4 l=textureLod(uSea0,(u+basin.xy*31.+eddy.zx*6.)/311.31+uWaterUV[8],max(0.,lod-.28));
      vec4 m=textureLod(uSea1,(u+basin.zy*22.+eddy.xy*6.)/76.37+uWaterUV[9]+l.rg*.24,max(0.,lod+1.81));
      h+=(swell.z*.728+l.z*.846+m.z*.75)*(1.-smoothstep(452.,1730.,d));
   }
   return vec3(horizontal.x,h,horizontal.y);
 }
`