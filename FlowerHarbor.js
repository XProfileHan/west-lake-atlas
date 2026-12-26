import {BufferGeometry,Color,Float32BufferAttribute,Vector3} from 'three';
import {fishSite,peonyHill} from './data.js';
import {fishBridges} from './scenicRoads.js';
import {banks} from './FishPond.js';
import {randomStream} from './Groves.js';

export const hillX=peonyHill.x-fishSite.x,hillZ=peonyHill.z-fishSite.z;
const pi=Math.PI;

export function harborModel(snow){
  const boxes=[],round=[],lamps=[],stones=[],vertices=[],colors=[];
  const rng=randomStream(471);
  const pale=snow?'#eef3f4':'#b8ad98',grey='#9c9585',ash='#807c70';
  const wood='#633722',trim='#462d21',tile=snow?'#dee6ec':'#4a4b44';
  const bar=(x,y,z,w,h,d,t,yaw=0)=>boxes.push([x,y,z,w,h,d,t,0,yaw]);
  const pole=(x,y,z,r,h,t,items=round)=>items.push([x,y,z,r,h,r,t]);
  function beam(a,b,w,h,t){
    const e=new Vector3(...b).sub(new Vector3(...a));
    boxes.push([a[0]+e.x/2,a[1]+e.y/2,a[2]+e.z/2,w,e.length()+.004,h,t,
      -Math.atan2(Math.hypot(e.x,e.z),e.y),Math.atan2(-e.z,e.x)]);
  }
  function quad(a,b,c,d,tint){
    const col=new Color(tint);
    vertices.push(...a,...b,...c,...a,...c,...d);
    for(let i=0;i<6;i++)colors.push(...col);
  }
  // Irregular shoreline blocks straddle the waterline.
  for(const contour of banks){
    for(let i=1;i<contour.length;i++){
      const [x,z]=contour[i];
      const landing=fishBridges.some(line=>line.some(([u,v])=>Math.hypot(u-x-fishSite.x,v-z-fishSite.z)<.54));
      if(landing)continue;
      const w=.062+.092*rng(),h=w*(.46+rng()*.6);
      stones.push([x,.008,z,w*1.46,h,w,'#797664',rng()-.5,6.28*rng()]);
      if(rng()<.35){
        const r=.106+.173*rng();
        stones.push([x,.03,z,r,.59*r,r*.73,snow?'#deded9':['#706955','#aaa48e','#999785','#686a58'][i%4],rng()*.76-.38,6.28*rng()]);
      }
    }
  }

  // Offset both parapets at the bisector of each bend, keeping the inside
  // corners joined even where the northern bridge makes a short right turn.
  function bridge(line){
    const northern=line[0][1]<601,short=line.length===2;
    const points=line.map(([x,z])=>[x-fishSite.x,z-fishSite.z]);
    const n=points.length-1,w=short?.275:.355;
    const normals=points.slice(1).map(([x,z],i)=>{
      const [u,v]=points[i],length=Math.hypot(x-u,z-v);
      return [(v-z)/length,(x-u)/length];
    });
    const joint=points.map(([x,z],i)=>{
      const [a,b]=normals[Math.max(0,i-1)],[c,d]=normals[Math.min(n-1,i)];
      const k=1/(1+a*c+b*d);
      return (l,y)=>[x+(a+c)*k*l,y,z+(b+d)*k*l];
    });
    const deck=short?.193:.354;
    for(let i=0;i<n;i++){
      const p=joint[i],q=joint[i+1];
      quad(p(-w,deck),p(w,deck),q(w,deck),q(-w,deck),pale);
      quad(p(-w,deck-.14),p(w,deck-.14),q(w,deck-.14),q(-w,deck-.14),ash);
      for(const sign of [-1,1]){
        quad(p(sign*w,deck),p(sign*w,deck-.14),q(sign*w,deck-.14),q(sign*w,deck),grey);
        beam(p(sign*w,deck-.029),q(sign*w,deck-.029),.053,.058,pale);
        const a=new Vector3(...p(sign*(w-.035),deck)),b=new Vector3(...q(sign*(w-.035),deck));
        const sections=Math.ceil(a.distanceTo(b)/.69);
        const at=(t,y)=>[a.x+(b.x-a.x)*t,deck+y,a.z+(b.z-a.z)*t];
        for(const y of [.051,.263,.309])beam(at(0,y),at(1,y),y===.309?.085:.063,y===.309?.045:.069,y===.309?pale:grey);
        for(let j=0;j<=sections;j++){
          if(i&&j===0)continue;
          const t=j/sections;
          bar(...at(t,.18),.082,.361,.082,grey);
          bar(...at(t,.365),.098,.036,.098,pale);
          bar(...at(t,.397),.069,.033,.069,grey);
        }
      }
    }
    for(const i of [0,n]){
      const [x,z]=points[i],sign=i?-1:1,[a,b]=normals[i===0?0:n-1];
      const out=(s,y,d)=>[x+a*s-b*d*sign,y,z+b*s+a*d*sign];
      for(let j=0;j<4;j++){
        const h=deck*(1-j/4),t=j*.122;
        beam(out(-w,h*.5,t),out(w,h*.5,t),h,.136,j%2?pale:grey);
      }
    }
    const supports=northern?[[.015,-.626],[.34,-2.93],[-.21,-2.93]]:short?[]:points.slice(1,-1);
    for(const [x,z] of supports){
      bar(x,-.17,z,.163,.9,.174,ash);
      bar(x,.173,z,.23,.106,.238,grey);
      bar(x,.01,z,.189,.091,.199,'#66624d');
    }
  }
  fishBridges.forEach(bridge);

  // Waterside viewing gallery with a raised central bay and two lower wings.
  function gallery(){
    const x=2.863,z=6.62;
    bar(x,.142,z,1.824,.296,5.61,grey);
    bar(x,.314,z,1.94,.066,5.68,pale);
    for(let j=-3;j<=3;j++){
      const v=z+j*.913;
      for(const s of [-1,1]){
        const u=x+s*.795;
        pole(u,1.126,v,.062,1.656,wood);
        pole(u,.405,v,.081,.124,ash);
        bar(u,1.895,v,.175,.16,.19,trim);
        if(j===3)continue;
        const entrance=s>0&&(j===0||j===-1);
        for(const y of entrance?[1.7,1.87]:[.44,.74,1.7,1.87])bar(u,y,v+.456,.073,.073,.922,wood);
        for(let i=1;i<7;i++){
          if(!entrance)bar(u,.59,v+i*.13,.029,.302,.035,trim);
          bar(u,1.77,v+i*.13,.023,.128,.026,wood);
        }
        beam([u,1.42,v],[u,1.716,v+.247],.048,.046,wood);
        beam([u,1.42,v+.913],[u,1.716,v+.666],.048,.046,wood);
      }
      if(j%2===0)pole(x,1.605,v,.071,.189,'#ffffff',lamps);
    }
    for(const [a,b,h] of [[-3.04,-.98,1.952],[-1.16,1.16,2.202],[.98,3.04,1.952]]){
      bar(x,h-.087,z+(a+b)/2,1.81,.169,b-a,trim);
      bar(x,h+.57,z+(a+b)/2,.136,.105,b-a+.103,tile);
      const eave=(s,u,v)=>[x+s*1.238*v,h+.53*(1-v)**1.68+.21*(u*2-1)**6*v**3,z+a+(b-a)*u];
      for(const s of [-1,1])for(let j=0;j<18;j++){
        const u=j/18,f=(j+1)/18;
        for(let k=0;k<6;k++){
          const l=k/6,r=(k+1)/6;
          quad(eave(s,u,l),eave(s,f,l),eave(s,f,r),eave(s,u,r),tile);
          beam(eave(s,u,l),eave(s,u,r),.038,.048,snow?pale:'#656358');
        }
        beam(eave(s,u,1),eave(s,f,1),.086,.074,trim);
      }
    }
    for(let j=0;j<3;j++)bar(x+1.024+j*.13,.145-j*.048,z, .143,.289-j*.096,1.14,pale);
  }
  gallery();

  // Octagonal double-eaved Peony Pavilion. The raised roof corners are shared
  // between adjacent faces, with individual rafters and a darker fascia.
  const base=peonyHill.height+.205;
  const at=(a,r,y)=>[hillX+Math.cos(a)*r,base+y,hillZ+Math.sin(a)*r];
  pole(hillX,base-.435,hillZ,1.66,.82,grey);
  pole(hillX,base-.052,hillZ,1.715,.105,pale);
  for(let j=0;j<5;j++)bar(hillX+1.64+j*.16,base-.253-.08*j,hillZ,.257,.45,1.14,pale);
  for(let j=0;j<8;j++){
    const a=(j-.5)*pi/4,b=a+pi/4;
    pole(...at(a,1.294,1.089),.078,2.145,wood);
    pole(...at(a,1.294,.092),.123,.184,grey);
    bar(...at(a,1.294,2.062),.261,.188,.223,trim,-a);
    for(const y of [1.777,1.966,2.138,2.583,2.806]){
      const r=y<2.2?1.31:.837;
      beam(at(a,r,y),at(b,r,y),.094,.097,wood);
    }
    for(let k=0;k<7;k++)pole(...at(a+(b-a)*k/7,.772,2.691),.018,.226,wood);
    if(j%4!==0){
      for(const y of [.379,.807])beam(at(a,1.299,y),at(b,1.299,y),.107,y<.4?.29:.061,wood);
      for(let k=0;k<=8;k++)pole(...at(a+(b-a)*k/8,1.21,.571),.023,.431,trim);
    }
    for(const [r1,r2,h,rise] of [[.742,2.156,2.188,.421],[.021,1.701,2.913,.914]]){
      const pt=(u,v,dy=0)=>{
        const radius=r1+(r2-r1)*v,y=h+rise*Math.max(0,1-v)**1.73+.384*(2*u-1)**4*v**3+dy;
        return new Vector3(...at(a,radius,y)).lerp(new Vector3(...at(b,radius,y)),u).toArray();
      };
      for(let i=0;i<12;i++){
        const u=i/12,next=(i+1)/12;
        for(let k=0;k<6;k++){
          const v=k/6,t=(k+1)/6;
          quad(pt(u,v),pt(next,v),pt(next,t),pt(u,t),tile);
          if(!snow||i===0)beam(pt(u,v,.018),pt(u,t,.018),i?.037:.078,i?.036:.091,i?'#60635d':tile);
        }
        beam(pt(u,1,-.061),pt(next,1,-.061),.085,.094,trim);
        beam(pt(u,.67,-.104),pt(u,1,-.109),.051,.037,wood);
      }
      beam(pt(0,1),pt(0,1.057,.042),.066,.084,tile);
    }
  }
  for(const [y,r,h] of [[3.81,.149,.128],[3.931,.094,.152],[4.097,.054,.223]])pole(...at(0,0,y),r,h,tile);
  pole(...at(0,0,1.786),.135,.37,'#ffffff',lamps);
  bar(...at(0,1.287,1.866),.056,.315,1.039,trim);
  const plaque=at(0,1.32,1.866);

  const surface=new BufferGeometry();
  surface.setAttribute('position',new Float32BufferAttribute(vertices,3));
  surface.setAttribute('color',new Float32BufferAttribute(colors,3));
  surface.computeVertexNormals();
  return {boxes,round,lamps,stones,surface,plaque};
}
