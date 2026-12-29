import * as T from 'three'
import {uniform,baseGLSL,tone} from './atmosphere.mjs'
import {shadowGLSL}from './ocean.mjs'
/** The same fracture transform is applied to the hull, turrets, rails and shadow pass. */
const vertex=/*glsl*/`
 attribute float surface;
 varying float kind;
 varying vec3 vLocal,vWorld,vColor,wNormal,localN;
 varying vec2 vUV;
 uniform vec3 centre;
 uniform vec2 fore;
 uniform vec4 fracture,damageMask;
 uniform mat4 hullInverse;
 varying vec4 vStation;
 uniform float uTime;
 uniform float longHalf;
 void main(){
   mat4 model=modelMatrix;
   #ifdef USE_INSTANCING
     model=modelMatrix*instanceMatrix;
   #endif
   vec3 p=(model*vec4(position,1.)).xyz;
   vec3 n=normalize(mat3(model)*normal);
   kind=surface;
   vColor=color;
   vLocal=position;
   localN=normal;
   vUV=uv;
   if(abs(kind-3.)<.1){
     vec3 sway=vec3(.12*cos(uTime*3.4+uv.x*10.),.19*sin(uTime*3.8+uv.x*7.),.51*cos(uTime*4.5+uv.x*8.));
     p+=mat3(model)*sway*uv.x;
   }
   vStation=vec4(0.);
   if(dot(damageMask.xyz,damageMask.xyz)>0.||abs(fracture.x)>.0001){
      vStation.xyz=(hullInverse*vec4(p,1.)).xyz;
   }
   // Spitfire's bridge and forward funnel hit by the blast of Nassau's
   // heavy guns. Bend the remaining stanchions and distort the forecastle.
   if(damageMask.x>0.){
      float dx=vStation.x/longHalf;
      float blast=damageMask.x*smoothstep(.17,.25,dx)*(1.-smoothstep(.545,.62,dx));
      float h=max(0.,vStation.y-3.4);
      p.y-=.67*blast*h;
      p.xz+=(fore*-.392+vec2(-fore.y,fore.x)*.51)*blast*h;
      p.xz+=vec2(-fore.y,fore.x)*damageMask.x*smoothstep(.42,.94,dx)*.69;
   }
   // The broken bow falls clear. Do not scale the rest of the hull.
   if(damageMask.y>0.){
      float x=vStation.x-.51*longHalf;
      if(x>0.){
         vStation.w=1.;
         float a=damageMask.y*1.43;
         float c=cos(a),s=sin(a);
         p.xz+=fore*(x*(c-1.)+vStation.y*s+damageMask.y*11.);
         p.y+=vStation.y*(c-1.)-x*s-27.*damageMask.y*damageMask.y;
      }
   }
   if(abs(fracture.x)>.0001){
     float x=vStation.x-fracture.y;
     vStation.w=step(.0,x);
     float h=p.y-centre.y;
     float k=sign(x);
     bool aftOnly=fracture.w>.5;
     float angle=aftOnly?(x<0.?fracture.x:0.):k*fracture.x;
     float c=cos(angle),s=sin(angle);
     float fold=x*c-h*s+k*fracture.z;
     p.xz+=fore*(fold-x);
     p.y+=x*s+h*(c-1.);
     if(aftOnly&&x<0.){
       p.y-=fracture.x*27.;
       p.xz-=fore*(fracture.x*42.);
     }
     float nx=dot(n.xz,fore);
     n.xz+=fore*(nx*(c-1.)-n.y*s);
     n.y=nx*s+n.y*c;
   }
   vWorld=p;
   wNormal=n;
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`
const fragment=baseGLSL+shadowGLSL+/*glsl*/`
 varying float kind;
 varying vec3 vLocal,vWorld,vColor,wNormal,localN;
 varying vec2 vUV;
 uniform sampler2D wood,steel,grain,ironN;
 uniform vec3 centre;
 uniform vec2 fore;
 uniform vec4 fracture,scar,scar2,damageMask;
 varying vec4 vStation;
 uniform float country,longHalf,beam;
 // Ensigns are redrawn in normalized fabric coordinates.
 vec3 colours(vec2 uv){
   vec3 white=vec3(.79,.799,.723),blue=vec3(.016,.04,.107),red=vec3(.52,.029,.019),black=vec3(.017,.026,.028);
   vec2 r=uv-vec2(.336,.5);
   vec3 result=white;
   if(country<.5){
     if(uv.x<.49&&uv.y<.46){
       vec2 canton=uv/vec2(.49,.46)-.5;
       float d=abs(abs(canton.x)-abs(canton.y));
       vec3 v=d<.151?white:blue;
       if(d<.058)v=red;
       if(abs(canton.x)<.134||abs(canton.y)<.21)v=white;
       if(abs(canton.x)<.076||abs(canton.y)<.12)v=red;
       result=v;
     }else result=abs(uv.x-.519)<.043||abs(uv.y-.5)<.078?red:white;
   }else{
   vec3 outc=white;
   if(uv.x<.315&&uv.y<.427){
     outc=uv.y<.142?black:uv.y<.285?white:red;
     vec2 q=(uv-vec2(.157,.207))*vec2(1.,.56);
     if(length(q)<.089&&min(abs(q.x),abs(q.y))<.021+.206*length(q))outc=black;
   }
   vec2 p=abs(r*vec2(1.,.56));
   float k=min(p.x,p.y);
   if(k<.034||abs(k-.052)<.006)outc=black;
   if(length(p)<.123)outc=white;
   if(abs(length(p)-.121)<.009)outc=black;
   if(length(p)<.091&&(p.y<.016+.34*p.x||p.x<.027&&p.y<.077))outc=black;
   result=outc;}
   return result;
 }
 float defect(vec3 p,vec4 impact){
   vec3 v=(p-impact.xyz)/vec3(1.3,1.,1.);
   float irregular=.74+texture2D(uNoise,vec2(p.x*.121,p.y*.161)).b*.64;
   return (1.-smoothstep(.14,1.,length(v)*irregular/max(.1,impact.w)))*step(.02,impact.w);
 }
 void main(){
   if(damageMask.x>0.&&vStation.x>longHalf*.176&&vStation.x<longHalf*.604&&
      vStation.y>5.+(1.-damageMask.x)*27.+.61*sin(vStation.z*11.+vStation.x*7.))discard;
   if(damageMask.z>.0&&vStation.x<-longHalf+1.524*damageMask.z+.22*sin(vStation.y*20.+vStation.z*4.))discard;
   if((damageMask.y>.0001||abs(fracture.x)>.001)&&vStation.w>.1&&vStation.w<.9)discard;
   if(uMode>1.5){
     gl_FragColor=vec4(vec3(gl_FragCoord.z),1.);
     return;
   }
   if(uMode>.5&&vWorld.y<.19)discard;
   vec3 N=normalize(wNormal);
   if(!gl_FrontFacing)N*=-1.;
   vec3 V=cameraPosition-vWorld;
   float dist=length(V);
   V=normalize(V);
   bool deck=kind>.78&&kind<1.2;
   bool plate=kind>3.79&&kind<4.25;
   bool glazing=kind>1.79&&kind<2.27;
   bool ensign=kind>2.76&&kind<3.24;
   vec3 pos=vLocal;
   vec3 paint=vColor;
   float facing=abs(dot(N,V));
   float vert=sat(N.y*.5+.5);
   float ao=.55+.45*vert;
   if(uDetail>-.5&&dist<1600.){
      vec2 mainUV=abs(localN.y)>.62?vLocal.xz:abs(localN.z)>.47?vLocal.xy:vLocal.zy;
      vec2 uv=mainUV*vec2(.098,.136);
      vec3 oxidation=texture2D(steel,uv).rgb;
      float matt=dot(oxidation,vec3(.38,.42,.20));
      float dirt=texture2D(uNoise,vLocal.xy*vec2(.043,.009)).b;
      float dust=(matt-.432)*.39;
      paint*=.938+dust*1.63+.53*(dirt-.485);
      if(plate){
         float seams=1.-smoothstep(.006,.021+fwidth(pos.y)*.5,abs(fract(pos.y*.735)-.5));
         float vertical=1.-smoothstep(.0016,.004+fwidth(pos.x)*.252,abs(fract((pos.x+floor(pos.y*.735+.5)*3.2)*.126)-.5));
         float fade=1.-smoothstep(85.,550.,dist);
         paint*=1.-(.239*seams+.163*vertical)*fade;
         float spray=smoothstep(.02,2.65,pos.y+1.13*(dirt-.5));
         paint=mix(paint*vec3(.667,.667,.648),paint,spray);
         paint*=.869+.18*smoothstep(0.,11.,pos.y);
         float rust=texture2D(uNoise,vec2(.075*pos.x,.019*pos.y)).r;
         paint=mix(paint,vec3(.151,.073,.036),smoothstep(.64,.91,rust)*.346*(1.-smoothstep(.0,9.,pos.y)));
      }
      if(deck){
        vec2 planks=vec2(pos.x*.068,pos.z*.125);
        vec3 timber=texture2D(wood,planks.yx).rgb;
        float joints=smoothstep(.379,.494,abs(fract(pos.z*3.97)-.5))*(1.-smoothstep(.1,.33,fwidth(pos.z)));
        vec3 fibres=texture2D(grain,planks.yx).xyz-.5;
        N=normalize(N+.183*fibres.yzx);
        paint*=vec3(.62+timber.r*.77,.59+timber.g*.813,.55+timber.b*.93)*(1.-.3*joints);
        ao*=1.-.29*exp(-abs(pos.z)/3.44)*exp(-abs(pos.x)/48.);
      }
      if(ensign){paint=colours(vUV);ao=1.;}
      if(!deck&&!ensign&&uDetail>1.5){
        vec2 dt=texture2D(ironN,uv).rg-.5;
        N=normalize(N+vec3(dt.x,dt.y,dt.x)*.186);
      }
   }
   float incidence=max(0.,dot(N,uDirection));
   vec3 H=normalize(uDirection+V);
   float shadow=occlusion(vWorld,.00039+.00066*(1.-incidence));
   float fresnel=.033+.141*pow(1.-facing,3.);
   float lobe=pow(sat(dot(N,H)),glazing?106.:deck?9.:34.);
   vec3 indirect=uAmbient*(.37+.71*vert);
   float front=sat(.55+.44*dot(N,normalize(vec3(-.32,.21,.61))));
   indirect*=.827+front*.27;
   vec3 col=paint*ao*(indirect+uDaylight*(.21+incidence*1.23)*(.54+.46*shadow));
   float glow=glazing?.32:deck?.065:.72;
   col+=uDaylight*fresnel*lobe*glow*shadow;
   if(glazing)col+=uDome*(.13+.61*pow(1.-facing,3.));
   if(uShowroom>.1){
      col=paint*(.64+max(dot(N,normalize(vec3(.62,.74,.25))),0.)*.79+max(0.,N.y)*.31)+vec3(.11)*lobe;
      col+=vec3(.045,.059,.064)*pow(1.-facing,3.);
   }
   float wound=max(defect(vWorld,scar),defect(vWorld,scar2));
   col=mix(col,vec3(.011,.009,.007),wound);
   vec3 bounce=vec3(.0);
   for(int k=0;k<4;k++){
     vec4 src=uShock[k];
     vec3 f=src.xyz-vWorld;
     float facingLight=max(0.,dot(N,normalize(f+vec3(.001))));
     bounce+=vec3(1.,.301,.042)*src.w*(.010+.208*facingLight)/(.84+dot(f,f)*.00463);
   }
   if(uShowroom<.1)col+=bounce;
   if(uShowroom<.1){
      float d=air(dist,vWorld.y);
      col=mix(col,fogTone(-V),d);
   }
   // The split plane is jagged and absent from each separated section.
   if(abs(fracture.x)>.0001){
     float along=abs(dot(vWorld.xz-centre.xz,fore)-fracture.y);
     if(along<fracture.z*.841*sat(abs(fracture.x)*9.)&&vWorld.y-centre.y<.65*longHalf)discard;
   }
   gl_FragColor=vec4(shoulder(col),1.);
   ${tone}
 }
`
export function hullMaterial(shared,maps){
 const U={...shared,wood:uniform(maps.deck),steel:uniform(maps.hull),grain:uniform(maps.deckN),ironN:uniform(maps.ironN),
    centre:uniform(new T.Vector3()),fore:uniform(new T.Vector2()),fracture:uniform(new T.Vector4()),
    damageMask:uniform(new T.Vector4(0,0,0,0)),hullInverse:uniform(new T.Matrix4()),
    scar:uniform(new T.Vector4(0,0,0,0)),scar2:uniform(new T.Vector4(0,0,0,0)),country:uniform(0),longHalf:uniform(0),beam:uniform(0)}
 return new T.ShaderMaterial({uniforms:U,vertexColors:true,vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide})
}