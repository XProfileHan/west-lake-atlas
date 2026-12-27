import {BufferGeometry,Color,Float32BufferAttribute} from 'three';
import {gushanRoad} from './scenicRoads.js';
import {roadSections} from './roadGeometry.js';

// Station distances start at Xiling Bridge and increase towards Bai Causeway.
// Always interpolate the actual kerbs, including the asymmetric park frontage.
const sections=roadSections('lane',gushanRoad);
const smooth=(a,b,x)=>{
  const t=Math.min(1,Math.max(0,(x-a)/(b-a)));
  return t*t*(3-2*t);
};
export function street(s){
  let i=1;
  while(i<sections.length-1&&sections[i][0][4]<s)i++;
  const a=sections[i-1],b=sections[i],t=(s-a[0][4])/(b[0][4]-a[0][4]);
  const at=(k,j)=>a[k][j]+t*(b[k][j]-a[k][j]);
  const x=at(0,0),z=at(0,1),u=at(1,0)-x,v=at(1,1)-z;
  const w=Math.hypot(u,v),nx=u/w,nz=v/w;
  const fade=smooth(0,6,s);
  const outer=fade*(1-smooth(115.1,117.17,s))*(.648+.34*smooth(36,48,s)+.52*smooth(52,59,s)
    -.53*smooth(71,82,s)+.42*smooth(84,92,s)-.4*smooth(99,104,s)+.49*smooth(108,115,s));
  const inner=fade*(1-smooth(109,115,s))*(.73+.19*smooth(34,39,s)+.52*smooth(39,45,s)
    -.58*smooth(53,58,s)+.3*smooth(77,86,s));
  // Offset measured outwards from the respective kerb.
  const point=(side,d=0)=>[x+nx*(side>0?w+d:-d),z+nz*(side>0?w+d:-d)];
  return {x,z,nx,nz,w,yaw:Math.atan2(nx,nz),outer,inner,point};
}

// Flatten only the narrow terrace used by the road, the planted verge and
// the fronts of buildings. Retain the rise behind them and at either end.
export function streetDistance(x,z){
  if(x<480||x>570||z<259||z>315)return Infinity;
  let best=Infinity;
  for(let i=5;i<gushanRoad.length;i++){
    const [a,b]=gushanRoad[i-1],[c,d]=gushanRoad[i];
    const dx=c-a,dz=d-b;
    const t=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));
    best=Math.min(best,(x-a-t*dx)**2+(z-b-t*dz)**2);
  }
  return Math.sqrt(best);
}

export function traceLakefront(ctx){
  // Bring open water underneath the cap stones. The island outline on the
  // atlas is coarser here than the pavement and would leave a strip of sand.
  for(const lake of [false,true]){
    ctx.beginPath();
    for(let i=0;i<=181;i++){
      const s=17+i*.5,{point,outer}=street(s);
      const [x,z]=point(1,outer-.34);
      ctx.lineTo(x,z);
    }
    for(let i=181;i>=0;i--){
      const s=17+i*.5,{point,outer}=street(s);
      const [x,z]=point(1,lake?outer+4:-1.6);
      ctx.lineTo(x,z);
    }
    ctx.fillStyle=lake?'white':'black';
    ctx.fill();
  }
}

export const planeTrees=[
  [43,-1],[46.7,-1],[51.1,-1],[54.5,-1],[57.9,-1],[70.1,-1],[73.9,-1],[77.45,-1],
  [81.48,-1],[85.07,-1],[88.63,-1],[92.36,-1],[95.74,-1],[98.34,-1],
  [102.51,-1],[105.76,-1],[109.29,-1],
  [45.15,1],[51.33,1],[84.91,1],[89.28,1],[96.22,1],[102.26,1]
];
export const lakeWillows=[48.4,54.6,72.6,78.75,82.03,92.79,99.2];
export function treeFoot(s,side){
  const {point,outer,inner,nx,nz}=street(s);
  const offset=side<0?Math.min(inner*.49,.51):outer*.65;
  return [...point(side,offset),Math.atan2(-nz*side,-nx*side)];
}

const lampSites=[[32,-1],[41.97,1],[49.41,-1],[56.24,-1],[74.21,1],[83.78,-1],[90.85,1],[97,-1],[104.88,-1]];
// Keep light pools centred on the lamp posts, including where the two
// materials meet. This avoids nine additional real-time point lights.
export const streetLighting=`
  vec3 streetLight(vec2 p, float amount){
    if(amount<=0.)return vec3(0.);
    vec2 r;
    float d=9.;
    ${lampSites.map(([s,side])=>{
      const [x,z]=street(s).point(side,.218);
      return `r=p-vec2(${x.toFixed(3)},${z.toFixed(3)}); d=min(d,dot(r,r));`;
    }).join('\n')}
    return vec3(.36,.198,.078)*amount*exp(-d*.72);
  }
`;

export function avenue(snow){
  const positions=[],colors=[],blocks=[],posts=[],lights=[],color=new Color();
  const box=(s,side,d,y,l,h,w,tint,angle=0)=>{
    const {point,yaw}=street(s),[x,z]=point(side,d);
    blocks.push([x,y,z,l,h,w,tint,0,yaw+angle]);
  };
  function face(a,b,c,d,tint){
    color.set(tint);
    positions.push(...a,...b,...c,...a,...c,...d);
    for(let k=0;k<6;k++)colors.push(color.r,color.g,color.b);
  }
  const stone=['#afa99e','#bdb6ab','#b4b2a7','#a7a49c','#b2aea3'];
  const granite=snow?'#e2eaec':'#b7b4aa';
  // Honour every bend vertex. Matched cross-sections keep the granite
  // kerbs and facing joined around curves even where the width varies.
  const cuts=sections.map(([p])=>p[4]);
  for(let i=1;i*.46<sections.at(-1)[0][4];i++)cuts.push(i*.46);
  cuts.push(59.49,68.39,78.89,79.99,99.32,100.5);
  cuts.sort((a,b)=>a-b);
  for(let j=1;j<cuts.length;j++){
    const start=cuts[j-1],end=cuts[j],s=(start+end)/2;
    if(end-start<.00001)continue;
    for(const side of [-1,1]){
      if(side<0&&s>=115)continue;
      const row=d=>{
        const section=street(d);
        const w=side>0?section.outer:section.inner;
        const drop=side<0?Math.min(smooth(.55,.82,Math.abs(d-79.4)),smooth(.6,.87,Math.abs(d-99.9))):1;
        const h=.034+.025*drop*smooth(0,.52,w);
        return (f,y=0)=>{
          const [x,z]=section.point(side,f*w);
          return [x,h+y,z];
        };
      };
      const a=row(start),b=row(end);
      const tone=(s<59.49||s>68.39||side<0)?0:-.022;
      const strip=(u,v,h,l,tint)=>face(a(u,h+tone),b(u,h+tone),b(v,l+tone),a(v,l+tone),tint);
      if(side<0&&((s>78.89&&s<79.99)||(s>99.32&&s<100.5))){
        // Recess the paving below the intersecting asphalt, keeping both
        // shoulders filled at the corners of each driveway.
        strip(0,1,-.003,-.003,granite);
        continue;
      }
      const tile=Math.floor(s/.46);
      strip(0,0,-.09,0,'#77776e');
      strip(0,.105,0,0,granite);
      const bands=side===1&&s<39?2:3;
      for(let k=0;k<bands;k++){
        const f=.105+k*.79/bands;
        strip(f,f+.79/bands,0,0,snow?'#dbe5ea':stone[(tile*7+k*3)%5]);
      }
      strip(.895,1,.003,.003,granite);
      strip(1,1,.003,-.069,'#858275');
      strip(1,.997,-.069,-.105,'#534f40');
      if(Math.abs(end/.46-Math.round(end/.46))<1e-4){
        const seam=row(end-.004);
        face(seam(.01,tone+.004),b(.01,tone+.004),b(.995,tone+.004),seam(.995,tone+.004),'#73736c');
      }
    }
  }
  for(let s=12.46;s<24.6;s+=.92){
    const {point,outer}=street(s);
    const [x,z]=point(1,outer-.111);
    posts.push([x,.132,z,.101,.18,.101,'#777164'],[x,.224,z,.096,.043,.096,granite]);
  }
  for(const [s,side] of [...planeTrees,...lakeWillows.map(s=>[s,1])]){
    const [x,z]=treeFoot(s,side),{yaw}=street(s);
    blocks.push([x,.063,z,.57,.014,.52,'#554937',0,yaw]);
    for(const sign of [-1,1]){
      blocks.push([x+Math.sin(yaw)*sign*.266,.075,z+Math.cos(yaw)*sign*.266,.609,.032,.037,granite,0,yaw],
        [x+Math.cos(yaw)*sign*.287,.075,z-Math.sin(yaw)*sign*.287,.036,.032,.52,granite,0,yaw]);
    }
  }
  // Slatted seats leave a clear walking strip along the kerb.
  for(const s of [40.58,50.14,56.42,70.9,76.48,86.89,94.46,97.73]){
    const d=street(s).outer-.34;
    for(let i=0;i<5;i++){
      box(s,1,d+.043*i-.09,.234,.94,.025,.038,snow?granite:'#865238');
      box(s,1,d-.112-i*.009,.289+i*.046,.94,.04,.023,'#76472e');
    }
    for(const sign of [-1,1]){
      for(const r of [-1,1])box(s+.35*sign,1,d+.069*r,.136,.046,.17,.043,'#292d2b');
      box(s+.35*sign,1,d,.217,.042,.031,.24,'#282e2e');
      box(s+.35*sign,1,d-.141,.353,.039,.243,.038,'#282e2e');
    }
  }
  for(const [s,side] of lampSites){
    const {point,yaw}=street(s),[x,z]=point(side,.218);
    for(const [h,r,y] of [[.19,.087,.15],[.32,.059,.32],[1.39,.024,1.11],[.088,.085,1.81],[.056,.158,2.092],[.061,.091,2.146],[.124,.023,2.218]])
      posts.push([x,y,z,r,h,r,'#293434']);
    lights.push([x,1.96,z,.192,.23,.184,'#fff2ca',0,yaw]);
    for(const r of [-1,1])for(const q of [-1,1])
      box(s+.096*r,side,.218+.089*q,1.94,.015,.267,.015,'#263631');
  }
  const pavement=new BufferGeometry();
  pavement.setAttribute('position',new Float32BufferAttribute(positions,3));
  pavement.setAttribute('color',new Float32BufferAttribute(colors,3));
  pavement.computeVertexNormals();
  return {pavement,blocks,posts,lights};
}
