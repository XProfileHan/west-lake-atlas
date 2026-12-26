import {BufferGeometry,Color,Float32BufferAttribute} from 'three';
import {willowSite} from './data.js';
import {willowPath} from './scenicRoads.js';

const {x,z,yaw}=willowSite,c=Math.cos(yaw),s=Math.sin(yaw);
export const perch=[1.21,1.81,1.95];
export const kiosk=[6.54,.11,-3.68];
export function willowView(aspect){
  const narrow=1-Math.min(1,aspect/1.46);
  const u=1.62-.56*narrow,v=1.799+.185*narrow;
  const dx=-1.31-u,dz=-.48-v;
  return [x+u*c+v*s,1.984,z-u*s+v*c,dx*c+dz*s,-.103,-dx*s+dz*c,.986-.316*narrow];
}

// The same mapped centreline is used to build the stone coping, verge,
// footpath and both rows of willow trunks in the local shore frame.
const trail=willowPath.map(([px,pz])=>[(px-x)*c-(pz-z)*s,(px-x)*s+(pz-z)*c]);
export function bank(u){
  const i=trail.findIndex(([a])=>a>u);
  if(i===0)return trail[0][1];
  if(i<0)return trail.at(-1)[1];
  const [a,p]=trail[i-1],[b,q]=trail[i];
  return p+(q-p)*(u-a)/(b-a);
}

export function shoreModel(snow){
  const boxes=[],round=[],lamps=[],vertices=[],colors=[];
  const paving=snow?'#dce5eb':'#b9b39f',coping=snow?'#e5ecef':'#98978c';
  const lawn=snow?'#e2eaef':'#779347',dark='#343730',stone='#797a6e';
  const box=(x,y,z,w,h,d,tint,turn=0)=>boxes.push([x,y,z,w,h,d,tint,0,turn]);
  const pole=(x,y,z,r,h,tint,items=round)=>items.push([x,y,z,r,h,r,tint]);
  function beam([x,y,z],[a,b,d],w,h,tint){
    const dx=a-x,dy=b-y,dz=d-z;
    boxes.push([x+dx/2,y+dy/2,z+dz/2,w,Math.hypot(dx,dy,dz)+.004,h,tint,
      -Math.atan2(Math.hypot(dx,dz),dy),Math.atan2(-dz,dx)]);
  }
  function quad(a,b,d,e,tint){
    const color=new Color(tint);
    vertices.push(...a,...b,...d,...a,...d,...e);
    for(let i=0;i<6;i++)colors.push(color.r,color.g,color.b);
  }
  function geometry(){
    const g=new BufferGeometry();
    g.setAttribute('position',new Float32BufferAttribute(vertices,3));
    g.setAttribute('color',new Float32BufferAttribute(colors,3));
    g.computeVertexNormals();
    vertices.length=colors.length=0;
    return g;
  }
  const start=trail[0][0],end=trail.at(-1)[0];
  const edge=(u,v,y)=>{
    const taper=Math.min(1,(u-start)*.48,(end-u)*.52);
    return [u,.033+(y-.033)*taper,bank(u)+v*(.27+.73*taper)];
  };
  for(let i=1;i<trail.length;i++){
    const a=trail[i-1][0],b=trail[i][0],n=Math.ceil((b-a)/.52);
    for(let k=0;k<n;k++){
      const u=a+(b-a)*k/n,v=a+(b-a)*(k+1)/n;
      for(const [l,r,h,tint] of [[-2.83,-.81,.089,lawn],[-.81,-.67,.098,coping],[-.67,.67,.101,paving],
          [.67,.81,.098,coping],[.81,1.53,.091,lawn],[1.53,1.8,.127,coping]]){
        quad(edge(u,l,h),edge(u,r,h),edge(v,r,h),edge(v,l,h),tint);
      }
      for(const [t,h] of [[-2.83,.089],[1.8,.127],[1.53,.127],[.81,.098],[-.81,.098]])
        quad(edge(u,t,h),edge(v,t,h),edge(v,t,-.18),edge(u,t,-.18),stone);
      if(u>start+1.4&&v<end-1.2&&(v<3.1||u>5.48)){
        for(const d of [.165,.303])beam(edge(u,-.9,d),edge(v,-.9,d),.021,.022,dark);
        pole(...edge(u,-.9,.208),.016,.256,dark);
        for(let j=1;j<=3;j++)pole(...edge(u+(v-u)*j/4,-.9,.234),.008,.145,dark);
      }
    }
  }
  const walk=geometry();
  // Slatted seats and lamps sit behind the lake-facing walk.
  for(const u of [-6.9,2.24,10.36,17.3]){
    const v=bank(u)-1.35;
    for(let j=0;j<5;j++)box(u,.37,v+j*.068,1.33,.035,.061,'#805338');
    for(let j=0;j<4;j++)box(u,.455+.067*j,v-.034-.021*j,1.33,.056,.03,'#775237');
    for(const sign of [-1,1]){
      box(u+.49*sign,.219,v+.13,.063,.254,.282,dark);
      beam([u+.49*sign,.335,v],[u+.49*sign,.691,v-.116],.038,.044,dark);
    }
    const a=u-.92,b=bank(a)-1.12;
    pole(a,.231,b,.082,.273,dark);pole(a,1.094,b,.03,1.693,dark);
    pole(a,1.964,b,.131,.071,dark);
    pole(a,2.16,b,.106,.33,'#ffffff',lamps);
    for(const p of [-1,1])for(const q of [-1,1])pole(a+p*.08,2.16,b+q*.08,.012,.331,dark);
    pole(a,2.343,b,.16,.039,dark);pole(a,2.402,b,.089,.085,dark);
  }

  // Four columns and a hip-and-gable roof shelter the double-sided stele.
  const [cx,,cz]=kiosk,angle=-1.04,co=Math.cos(angle),si=Math.sin(angle);
  const pt=(x,y,z)=>[cx+x*co+z*si,y,cz+z*co-x*si];
  const bar=(x,y,z,w,h,d,tint)=>box(...pt(x,y,z),w,h,d,tint,angle);
  const wood='#6c3626',rim='#472c20',roof=snow?'#e1eaec':'#444845';
  bar(0,.055,0,3.54,.228,3.18,stone);
  for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++)bar(j*.68,.187,i*.615,.676,.044,.612,paving);
  bar(0,.129,1.71,2.63,.195,.42,coping);
  bar(0,.059,2.123,1.99,.116,.445,coping);
  bar(0,.065,2.83,1.823,.094,1.022,paving);
  const slab=-.126;
  bar(0,.288,slab,.827,.159,.472,'#978f7f');
  bar(0,1.064,slab,.623,1.423,.255,'#aea99d');
  // The rear inscription can be seen through a trimmed opening in the white wall.
  const wall=-.475;
  bar(0,.319,wall,.848,.222,.094,'#e8e1d4');
  bar(0,2.111,wall,.848,.52,.094,'#e8e1d4');
  for(const sign of [-1,1]){
    bar(sign*.858,1.285,wall,.868,2.173,.094,'#e8e1d4');
    bar(sign*.42,1.14,wall,.036,1.46,.13,rim);
    bar(0,1.14+sign*.709,wall,.846,.038,.13,rim);
    const side=sign*1.275;
    bar(side,.397,0,.406,.372,2.31,'#bab3a0');
    bar(side,.609,0,.467,.066,2.278,rim);
    for(const y of [.77,.976])bar(side,y,0,.061,.069,2.31,wood);
    for(let j=-6;j<=6;j++)bar(side,.777,j*.164,.034,.379,.034,wood);
    for(const h of [.294,.845])bar(.852*sign,h,1.114,.749,.062,.071,wood);
    for(let j=0;j<5;j++)bar((.495+j*.147)*sign,.556,1.114,.054,.666,.058,wood);
    bar(side,2.288,0,.18,.151,2.704,wood);
    bar(0,2.255,sign*1.114,2.967,.181,.161,wood);
    bar(0,2.038,sign*1.114,2.59,.041,.052,rim);
    for(let j=-7;j<=7;j++)bar(j*.149,2.132,sign*1.114,.023,.165,.047,wood);
    for(const q of [-1,1]){
      const f=q*1.114;
      for(const [h,r,d,t] of [[.29,.15,.168,coping],[1.347,.094,1.977,wood],[2.215,.124,.105,rim]])
        pole(...pt(side,h,f),r,d,t);
      bar(side,2.365,f,.338,.158,.3,rim);
      beam(pt(side,1.856,f),pt(side*.68,2.225,f),.063,.066,wood);
    }
  }
  for(let face=0;face<4;face++){
    const point=(u,v,offset=0)=>{
      const a=1.025+.913*v,b=1.672*v;
      const [dx,dz]=[[u*a,b],[a,-u*b],[-u*a,-b],[-a,u*b]][face];
      return pt(dx,2.488+.949*(1-v)**1.72+.342*u**6*v**3+offset,dz);
    };
    for(let i=0;i<24;i++){
      const u=i/12-1,f=(i+1)/12-1;
      for(let j=0;j<7;j++){
        const v=j/7,t=(j+1)/7;
        quad(point(u,v),point(f,v),point(f,t),point(u,t),roof);
        if(!snow||!i)beam(point(u,v,.018),point(u,t,.018),i?.032:.095,i?.036:.099,i?'#575b55':'#292f2b');
      }
      beam(point(u,1,-.058),point(f,1,-.058),.113,.092,rim);
      beam(point(u,.72,-.132),point(u,1,-.12),.064,.054,wood);
    }
  }
  bar(0,3.46,0,2.254,.128,.133,roof);
  bar(0,3.536,0,2.36,.045,.162,snow?coping:'#696c62');

  const tablets=[1,-1].map(side=>({position:pt(0,1.064,slab+.131*side),yaw:side===1?angle:angle+Math.PI}));
  return {walk,roof:geometry(),boxes,round,lamps,tablets};
}

// One patch of filtered light shared by the paving, seats and the pavilion.
export function shoreFinish(shader){
  shader.vertexShader='varying vec3 park;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    park=position;
    #ifdef USE_INSTANCING
      park=(instanceMatrix*vec4(position,1.)).xyz;
    #endif
  `);
  shader.fragmentShader='varying vec3 park;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 p=park.xz+park.y*vec2(.415,.69);
    float fleck=fract(52.982*fract(dot(floor(p*116.),vec2(.06711,.00584))));
    float sun=sin(2.09*p.x+sin(3.1*p.y))+cos(p.y*3.37+sin(p.x*4.3))*.71+
      .6*sin(13.*p.y+sin(p.x*6.))+cos(14.*p.x+sin(p.y*22.))*.36+.28*sin(28.*p.x+19.*p.y);
    float light=mix(.48,1.17,smoothstep(-.14,.83,sun+.43*fleck));
    diffuseColor.rgb*=(.94+.12*fleck)*mix(light,1.,smoothstep(.21,.69,park.y));
    if(park.y<.153){
      float slab=abs(fract(park.x*1.92)-.5);
      float joint=1.-smoothstep(.004,.012+fwidth(park.x),slab);
      diffuseColor.rgb*=1.-.31*joint*step(.095,park.y);
      diffuseColor.rgb*=mix(.31,1.,smoothstep(.02,.29,length(park.xz-vec2(-.53,1.124))));
    }
  `);
}
