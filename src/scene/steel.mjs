import * as T from 'three'
import {uniform,baseGLSL,tone} from './atmosphere.mjs'
import {shadowGLSL}from './ocean.mjs'
/** The same fracture transform is applied to the hull, turrets, rails and shadow pass. */
const vertex=/*glsl*/`
 attribute float surface,attachment;
 varying float kind;
 varying vec3 vLocal,vWorld,vColor,wNormal,localN;
 varying vec2 vUV;
 uniform vec3 centre;
 uniform vec2 fore;
 uniform vec4 fracture,damageMask,sectionMotion;
 uniform mat4 hullInverse;
 varying vec4 vStation;
 uniform float uTime,uShowroom,shaftTurn;
 uniform vec2 uWind,flagState;
 uniform float longHalf;
 uniform float gunGrade[8];
 uniform vec2 gunKick[8];
 void main(){
   mat4 model=modelMatrix;
   #ifdef USE_INSTANCING
     model=modelMatrix*instanceMatrix;
   #endif
   vec3 point=position,N=normal;
   if(surface>=19.99){
      float a=surface<20.5?shaftTurn:-shaftTurn;
      mat2 wheel=mat2(cos(a),sin(a),-sin(a),cos(a));
      point.yz=uv+wheel*(position.yz-uv);
      N.yz=wheel*N.yz;
   }
   vec3 p=(model*vec4(point,1.)).xyz;
   vec3 n=normalize(mat3(model)*N);
   kind=surface>=19.99?0.:surface;
   if(surface>9.99&&surface<17.1){
      vec2 kick=gunKick[int(surface)-10];
      p-=mat3(model)*vec3(position.z>0.?kick.y:kick.x,0.,0.);
      kind=0.;
   }
   vColor=color;
   vLocal=point;
   localN=N;
   vUV=uv;
   // The steel rim of a gun port stays fixed. The gathered canvas at
   // the far end rides the gun as it elevates, with the tube sliding
   // through the flexible sleeve on recoil. uv.y carries lever length.
   if(abs(kind-7.)<.1){
     float d=gunGrade[int(uv.x)]-.0524077793;
     p+=mat3(model)*vec3(0.,uv.y*d,0.);
     n=normalize(n-mat3(model)*vec3(normal.y*d*1.52,0.,0.));
   }
   if(abs(kind-3.)<.1||abs(kind-8.)<.1){
     vec2 relWind=uWind-fore*flagState.x;
     float motion=length(relWind);
     float u=clamp((uv.x-.003)/.994,0.,1.);
     float w=kind>7.9||uv.y<.333?min(5.72,longHalf*.064):3.71;
     if(kind<4.&&uv.y>.222&&uv.y<.333)w=4.572;
     // Apparent wind deflects the loose end of the ensign. A slack flag
     // hangs down when steerageway and wind both fail.
     vec2 away=relWind/max(.05,motion);
     vec2 off=vec2(-fore.y,fore.x);
     float phi=uShowroom>.1?0.:atan(dot(away,off),-dot(away,fore)+.001);
     float pull=uShowroom>.1?1.:smoothstep(.15,5.,motion)*.741+.259;
     float f=uTime*(3.31+min(1.,motion/14.)*2.87)+u*9.4+uv.y*11.;
     vec3 sway=vec3(w*(1.-cos(phi)*pull),-w*(1.-pull)*.849,w*sin(phi)*pull);
     sway+=vec3(.049*w*cos(f+.88),.032*w*sin(f*.77),.065*w*sin(f));
     p+=mat3(model)*sway*u;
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
     float station=attachment==0.?x:attachment-fracture.y;
     vStation.w=step(.0,station);
     float h=p.y-centre.y;
     float k=station<0.?-1.:1.;
     bool aftOnly=fracture.w>.5;
     float angle=aftOnly?(k<0.?fracture.x:0.):k*fracture.x;
     float plunge=0.;
     if(sectionMotion.w<0.){
       // Roll the stern rigidly about its own axis, independently of
       // the pitch of the bow. Both sections keep their deck details.
       plunge=k<0.?sectionMotion.z:sectionMotion.w;
       if(k<0.){
          angle=sectionMotion.y;
          vec2 side=vec2(-fore.y,fore.x);
          float b=dot(p.xz-centre.xz,side),nb=dot(n.xz,side);
          float cr=cos(sectionMotion.x),sr=sin(sectionMotion.x);
          p.xz+=side*(b*(cr-1.)+h*sr);
          p.y+=h*(cr-1.)-b*sr;
          h=h*cr-b*sr;
          n.xz+=side*(nb*(cr-1.)+n.y*sr);
          n.y=n.y*cr-nb*sr;
       }
     }
     float c=cos(angle),s=sin(angle);
     float fold=x*c-h*s+k*fracture.z;
     p.xz+=fore*(fold-x);
     p.y+=x*s+h*(c-1.)+plunge;
     if(aftOnly&&k<0.){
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
 uniform sampler2D wood,steel,grain,ironN,flags;
 uniform vec2 flagState;
 uniform vec3 centre;
 uniform vec2 fore;
 uniform vec4 fracture,scar,scar2,damageMask;
 varying vec4 vStation;
 uniform float country,longHalf,beam;
 uniform sampler2D uRoof;
 uniform vec4 uRoofSpan;
 float cavity(vec3 p,vec3 n){
   if(n.y<-.1||p.y<1.)return 1.;
   vec2 uv=vec2(p.x,-p.z)/uRoofSpan.xy+.5;
   vec2 v=vec2(1.,0.);
   vec2 nn=vec2(n.x,-n.z);
   float count=0.;
   for(int i=0;i<16;i++){
      float d=.226+float(i)*.19;
      vec2 u=uv+(v*d+nn*.227)/uRoofSpan.xy;
      float top=uRoofSpan.z-uRoofSpan.w*textureLod(uRoof,u,0.).r;
      float reach=max(0.,top-p.y-.067);
      float facing=clamp(n.y+.19+dot(nn,v),0.,1.);
      count+=facing*reach/(reach+d);
      v=mat2(-.73737,-.67549,.67549,-.73737)*v;
   }
   return 1.-.965*min(.68,count*.0625);
 }
 float defect(vec3 p,vec4 impact){
   vec3 v=(p-impact.xyz)/vec3(1.3,1.,1.);
   float irregular=.74+texture2D(uNoise,vec2(p.x*.121,p.y*.161)).b*.64;
   return (1.-smoothstep(.14,1.,length(v)*irregular/max(.1,impact.w)))*step(.02,impact.w);
 }
 void main(){
   if(abs(kind-3.)<.1&&vUV.y>.333333&&flagState.y<.5)discard;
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
   bool lino=abs(kind-9.)<.1;
   bool deck=kind>.78&&kind<1.2;
   bool plate=kind>3.79&&kind<4.25;
   bool glazing=kind>1.79&&kind<2.27;
   bool ensign=(kind>2.76&&kind<3.24)||abs(kind-8.)<.1;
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

      if(lino){
         float seam=1.-smoothstep(.0017,.005+fwidth(pos.x)*.16,abs(fract(pos.x*.314)-.5));
         float joint=seam*(1.-smoothstep(11.,126.,dist));
         paint=mix(paint,vec3(.24,.158,.072),joint*.69);
         N=normalize(N+.083*(texture2D(grain,mainUV*.414).xzy-.5));
      }
      if(!lino&&!deck&&!ensign&&uDetail>1.5){
        vec2 dt=texture2D(ironN,uv).rg-.5;
        N=normalize(N+vec3(dt.x,dt.y,dt.x)*.186);
      }
   }
   if(ensign){
      paint=pow(texture2D(flags,vUV).rgb,vec3(2.18))*.865+.005;
      if(kind>7.9){
         float field=smoothstep(.041,.059,abs(vUV.x-.378))*smoothstep(.059,.078,abs(vUV.y-.5));
         paint=mix(vec3(.83,.786,.717),vec3(.49,.012,.038),field);
      }
      ao=1.;
      N=normalize(cross(dFdx(vWorld),dFdy(vWorld)));
      N=faceforward(N,-V,N);
   }
   float incidence=max(0.,dot(N,uDirection));
   vec3 H=normalize(uDirection+V);
   float shadow=occlusion(vWorld,.00039+.00066*(1.-incidence));
   float fresnel=.033+.141*pow(1.-facing,3.);
   float lobe=pow(sat(dot(N,H)),glazing?106.:lino?16.:deck?9.:34.);
   vec3 indirect=uAmbient*(.37+.71*vert);
   float front=sat(.55+.44*dot(N,normalize(vec3(-.32,.21,.61))));
   indirect*=.827+front*.27;
   // Broad horizon fill keeps silhouettes legible in dark-adapted views.
   float night=(1.-smoothstep(-.139,.043,uDirection.y));
   indirect+=vec3(.026,.037,.054)*night*(.38+.79*vert+.54*(1.-facing));
   incidence*=1.-night;
   vec3 col=paint*ao*(indirect+uDaylight*(.21+incidence*1.23)*(.54+.46*shadow));
   float glow=glazing?.32:lino?.16:deck?.065:.72;
   col+=uDaylight*fresnel*lobe*glow*shadow;
   if(glazing)col+=uDome*(.13+.61*pow(1.-facing,3.));
   if(uShowroom>.1){
      float sky=cavity(vWorld,N);
      vec3 topLight=mix(vec3(.154,.18,.217),vec3(.54,.66,.748),vert);
      vec3 floorLight=vec3(.09,.081,.076)*(1.-vert);
      vec3 rim=vec3(.67,.82,.91)*max(0.,dot(N,normalize(vec3(-.44,.56,.7))));
      float edge=pow(1.-facing,3.);
      float key=shadow*(ensign?abs(dot(N,uDirection)):incidence);
      col=paint*(sky*(topLight+floorLight+rim*.492)+vec3(1.161,1.097,.96)*key);
      col+=vec3(.11)*lobe*key+(.69*rim+vec3(.073,.085,.096))*edge*sky;
      if(glazing)col+=vec3(.061,.108,.154)*(.2+fresnel)*sky;
      if(ensign)col+=paint*.187;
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
   if(uShowroom<.1&&uLampCount>0){
     float exposure=illumination(vWorld,N,reflect(-V,N));
     bounce+=(paint*vec3(1.63,1.79,1.87)+vec3(.024,.033,.042))*ao*exposure;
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
 const U={...shared,shaftTurn:uniform(0),uRoof:uniform(null),uRoofSpan:uniform(new T.Vector4(1,1,0,0)),gunGrade:uniform(new Float32Array(8)),gunKick:uniform(new Float32Array(16)),flags:uniform(maps.flags),flagState:uniform(new T.Vector2(0,1)),wood:uniform(maps.deck),steel:uniform(maps.hull),grain:uniform(maps.deckN),ironN:uniform(maps.ironN),
    centre:uniform(new T.Vector3()),fore:uniform(new T.Vector2()),fracture:uniform(new T.Vector4()),sectionMotion:uniform(new T.Vector4()),
    damageMask:uniform(new T.Vector4(0,0,0,0)),hullInverse:uniform(new T.Matrix4()),
    scar:uniform(new T.Vector4(0,0,0,0)),scar2:uniform(new T.Vector4(0,0,0,0)),country:uniform(0),longHalf:uniform(0),beam:uniform(0)}
 return new T.ShaderMaterial({uniforms:U,vertexColors:true,vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide})
}
