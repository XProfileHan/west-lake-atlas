import {BufferGeometry,Float32BufferAttribute,Vector3} from 'three';
import roads,{islandWalks,lotusWalks,yudaiSpan} from './scenicRoads.js';
import {streetDistance} from './GushanRoad.js';
import {duanqiao,moonCourt,willowSite,fishSite,templeLocal} from './data.js';

export function randomStream(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}

// Fan blades, lobed leaves and long paired needles share one cluster per species.
export function cluster(kind){
  const vertices=[],rng=randomStream(1907);
  const tri=(a,b,c)=>vertices.push(...a.toArray(),...b.toArray(),...c.toArray());
  const pine=kind==='pine';
  for(let i=0;i<(pine?72:kind==='maple'?24:35);i++){
    const a=2.4*i,r=Math.sqrt(rng())*.49;
    const o=new Vector3(Math.cos(a)*r,(rng()-.4)*Math.sqrt(.26-r*r),Math.sin(a)*r);
    const blade=(t,size)=>o.clone().add(new Vector3(Math.cos(a+t)*size,
      size*(Math.sin(a*6+t)*.54+(pine?.62:-.25)),Math.sin(a+t)*size));
    if(pine){
      for(const t of [-.3,.3])tri(o,blade(t,.16),blade(t+.34,.108));
    }else if(kind==='maple'){
      for(let k=-2;k<=2;k++){
        const t=k*.79,tip=blade(t,.147-Math.abs(k)*.018);
        tri(o,blade(t-.39,.054),tip);
        tri(o,tip,blade(t+.39,.054));
      }
    }else{
      for(let k=-3;k<3;k++){
        const fan=j=>blade(j*.33,j===0?.102:.134);
        tri(o,fan(k),fan(k+1));
      }
    }
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(vertices,3));
  g.computeVertexNormals();
  return g;
}

// Landscape compositions, not a survey of individual trees.
const plots=[
  [512,357,5.4,5.1,12,'pine'],[549,361,5.7,4.4,9,'maple'],
  [557,475,23,25,105,'maple'],
  // x, z, radii, target count, dominant species
  [613,590,21,16,60,'pine'],[593,130,15,11,25,'pine'],
  [517,270,31,19,58,'ginkgo'],[543,254,15,12,16,'maple'],
  [426,289,26,33,48,'maple'],[398,328,19,25,28,'maple'],
  [472,559,32,27,46,'maple'],[451,526,19,19,18,'pine'],
  [614,149,56,14,44,'pine'],[541,178,44,20,34,'pine'],
  [299,308,65,27,55,'pine'],[571,619,26,16,24,'pine'],
  [695,493,14,44,38,'ginkgo']
];

// Sample the actual graded terrain triangles, including the garden mound.
export function terrainSampler(terrain){
  const vertices=terrain.attributes.position;
  const {widthSegments}=terrain.parameters;
  const stride=widthSegments+1,step=terrain.parameters.width/widthSegments;
  return (x,z)=>{
    const u=x/step,v=z/step,i=Math.floor(u),j=Math.floor(v);
    const a=u-i,b=v-j,id=j*stride+i;
    const h=offset=>vertices.getY(id+offset);
    return a+b<=1?h(0)*(1-a-b)+h(1)*a+h(stride)*b:
      h(stride+1)*(a+b-1)+h(1)*(1-b)+h(stride)*(1-a);
  };
}

export function planting(terrain,mask){
  const sites=[];
  const canvas=document.createElement('canvas');
  const {width,height}=mask;
  canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d');
  ctx.drawImage(mask,0,0);
  const shore=ctx.getImageData(0,0,width,height).data;
  ctx.scale(2,2);
  ctx.lineCap='round';
  ctx.strokeStyle='white';
  for(const [kind,,,line] of roads){
    ctx.beginPath();
    ctx.lineWidth=['main','yang','split','local','arterial'].includes(kind)?4.7:2.1;
    for(const [x,z] of line)ctx.lineTo(x,z);
    if(line[0][0]>500&&line[0][0]<581&&line[0][1]>346&&line[0][1]<500)ctx.lineWidth=1.25;
    ctx.stroke();
  }
  for(const line of [...islandWalks,...lotusWalks,yudaiSpan]){
    ctx.beginPath();
    ctx.lineWidth=1.55;
    for(const [x,z] of line)ctx.lineTo(x,z);
    ctx.stroke();
  }
  const pixels=ctx.getImageData(0,0,width,height).data;
  const ground=terrainSampler(terrain);
  for(const [cx,cz,rx,rz,count,kind] of plots){
    const rng=randomStream(1839+cx*1201+cz*983);
    const island=cz===357||cz===361||cz===475;
    let planted=0;
    for(let i=0;i<count*14&&planted<count;i++){
      const angle=rng()*Math.PI*2,r=Math.sqrt(rng());
      const x=cx+Math.cos(angle)*rx*r,z=cz+Math.sin(angle)*rz*r;
      const pixel=4*(Math.round(z*2)*width+Math.round(x*2))+1;
      if(island?shore[pixel]>125||pixels[pixel]>200: pixels[pixel]>119)continue;
      if(x>500&&x<582&&z>346&&z<502){
        if([[548.8,360.9],[509.9,355.4],[515,358.6],[560.7,477.7],[564.8,468.5],
          [542.7,468.7],[566.7,495.2],[570.8,461.3]].some(([a,b])=>Math.hypot(x-a,z-b)<2.7))continue;
      }
      if(cz===361 && ((Math.abs(x-549.5)<2.55&&z>360)||(x>549&&Math.abs(z-361)<1.1)))continue;
      if(cz===357 && ((x>508&&x<516&&z>353&&z<360.6)||(x>511&&x<515&&z>=360)))continue;
      if(cz===475 && (x>575&&Math.abs(z-479)<1.4||z>492&&Math.abs(x-566.7)<3))continue;
      if(sites.some(p=>(x-p.x)**2+(z-p.z)**2<(island?2.7:9)))continue;
      if(z<590&&z>573&&Math.abs(x-613-(590-z)*.515)<2.35)continue;
      if(Math.hypot(x-593,z-130)<6||Math.hypot(x-613,z-590)<9||Math.hypot(x-638,z-168)<12)continue;
      const y=ground(x,z);
      sites.push({x,y,z,island,kind:rng()<.82?kind:kind==='pine'?'maple':'pine',seed:Math.floor(rng()*1e8)});
      planted++;
    }
  }
  // Plant on the same graded surface as the roads. Masking the final
  // position (after jitter) keeps roots on land and out of the carriageway.
  const forest=[],rng=randomStream(2087);
  function plant(x,z,shrub){
    const pixel=4*(Math.round(z*2)*width+Math.round(x*2))+1;
    const coast=shore[pixel];
    if(coast>(shrub?125:121)||pixels[pixel]>(shrub?126:122))return;
    if(x>500&&x<582&&z>346&&z<502)return; // individually landscaped islands
    const tower=Math.hypot(x-613,z-590);
    if(tower<7.1||Math.hypot(x-593,z-130)<4.9||Math.hypot(x-638,z-168)<12)return;
    const y=ground(x,z);
    const edge=Math.min(1,(x-57)/84,(z-37)/65,(761-z)/58,(807-x)/69);
    const stand=Math.sin(x*.089+Math.cos(z*.174))+Math.cos(z*.094+x*.035);
    const hill=y>4.2 && (x<714||z>590);
    const grove=tower<34||Math.hypot(x-593,z-130)<21;
    const bank=coast>48;
    const probability=shrub?(coast>101?.93:grove?.56:bank?.37:.042):
      hill||grove?.99:bank?.71:Math.max(.045,.36+stand*.24)*(x>705?.24:1);
    if(rng()>edge*probability||edge<.03)return;
    const size=(.75+rng()*.47+stand*.068);
    const height=shrub?(.59+rng()*1.14):size*(hill||grove?4.62:4.33);
    const breadth=shrub?1.2+height*.9:height*(.93+rng()*.53);
    const species=Math.max(0,Math.min(.999,rng()*.83+.08+stand*.105));
    forest.push({x,y,z,height,width:breadth,species,seed:rng(),shrub});
  }
  for(const [step,shrub] of [[2.78,false],[1.59,true]]){
    for(let z=14;z<790;z+=step)for(let x=19;x<806;x+=step){
      plant(x+step*rng(),z+step*rng(),shrub);
    }
  }
  // Lower mid-storey at the edge of the Leifeng terrace.
  for(let i=0;i<75;i++){
    const a=-Math.PI+rng()*Math.PI,r=9.4+rng()*4.8;
    const x=613+Math.cos(a)*r,z=590+Math.sin(a)*r,y=ground(x,z);
    if(pixels[4*(Math.round(z*2)*width+Math.round(x*2))+1]>122)continue;
    forest.push({x,y,z,height:Math.max(2.4,11.8+rng()*1.76-y),width:3.2+rng()*2.3,
      species:rng()*.75,seed:rng(),shrub:false});
  }
  // Keep the widened court entrance clear without reseeding the surrounding trees.
  const c=Math.cos(moonCourt.yaw),s=Math.sin(moonCourt.yaw);
  const cos=Math.cos(duanqiao.yaw),sin=Math.sin(duanqiao.yaw);
  const wc=Math.cos(willowSite.yaw),ws=Math.sin(willowSite.yaw);
  const outsideCourt=({x,z})=>{
    // The willow-framed arch, plane tree avenue and west terrace have their
    // own trees. Keep the camera on the road clear of random trunks.
    if(x>754&&x<766&&z>284&&z<296)return false;
    if(x>518.8&&x<524&&z>285&&z<294&&Math.abs(x-522-(z-293)*.22)<1.93)return false;
    if(x>490&&x<561&&z>267&&z<309&&streetDistance(x,z)<(x>494&&x<551?7.3:3.6))return false;
    if(x>475&&x<508&&z>280&&z<307&&(x<481.5||z>296||Math.hypot(x-479,z-295)<5))return false;
    if(x>589&&x<622&&z>621&&z<652){
      const [u,v]=templeLocal(x,z);
      if(Math.abs(u)<11.6&&v> -7.6&&v<14.3)return false;
    }
    const uFish=x-fishSite.x,vFish=z-fishSite.z;
    if(uFish> -14&&uFish<8&&vFish> -6.7&&vFish<20.4 ||
      Math.hypot(uFish+18,vFish-10.8)<7.7)return false;
    if(x>660&&x<693&&z>426&&z<471){
      const dx=x-willowSite.x,dz=z-willowSite.z;
      const u=dx*wc-dz*ws,v=dx*ws+dz*wc;
      if(u> -12.3&&u<23.8&&v> -8.4&&v<4.4)return false;
    }
    // The enlarged east abutment, path and pavilions have their own planting.
    if(x>626&&x<656&&z>141&&z<168){
      const dx=x-duanqiao.x,dz=z-duanqiao.z;
      const u=dx*cos-dz*sin,v=dx*sin+dz*cos;
      if(u>7.2&&u<18.9&&v> -13.86&&v<3.85)return false;
    }
    if(Math.abs(z-281)<7&&Math.abs(x-438.62-(z-276.08)*.286)<2.3)return false;
    if(Math.abs(z-632)<5&&Math.abs(x-547.59-(z-635.75)*.372)<2.55)return false;
    if(x<554||x>581||z<250||z>281)return true;
    const along=(x-duanqiao.x)*cos-(z-duanqiao.z)*sin;
    const across=(x-duanqiao.x)*sin+(z-duanqiao.z)*cos;
    if(along> -129&&along< -110&&Math.abs(across-Math.min(3.13,(-along-112)*.31))<2.96)return false;
    const u=(x-moonCourt.x)*c-(z-moonCourt.z)*s;
    const v=(x-moonCourt.x)*s+(z-moonCourt.z)*c;
    if(u< -5.8&&u> -14.5&&v> -8.2&&v<1)return false;
    return Math.abs(u)>7.1||v< -7.22&&!(Math.abs(u)<1.72&&v> -9.03);
  };
  const surrounding=forest.filter(outsideCourt);
  // Keep the terrace pines below the lower eaves. At the water's edge the
  // canopy gives way to groups of smaller, unevenly spaced shrubs.
  const bankSeed=randomStream(613590);
  surrounding.forEach(tree=>{
    const {x,y,z,seed}=tree;
    if(x<584||x>662||z<536||z>618||tree.shrub)return;
    const d=Math.hypot(x-613,z-590);
    if(d<28){
      const rise=Math.max(0,613-x,z-590)*.43;
      const limit=12.5+.96*seed-.16*d+rise;
      tree.height=Math.min(tree.height,Math.max(1.14+seed*.55,limit-y));
      tree.width=Math.min(tree.width,tree.height*1.86);
    }
    if(x<624||z>590||y>1.1||seed<.31)return;
    for(let j=0;j<4;j++){
      const u=x+(bankSeed()-.42)*2.65,v=z+(bankSeed()-.6)*2.65;
      const pixel=4*(Math.round(v*2)*width+Math.round(u*2))+1;
      if(shore[pixel]>=128||pixels[pixel]>122)continue;
      const h=.73+bankSeed()*1.87;
      surrounding.push({x:u,y:ground(u,v),z:v,height:h,width:1.1+h*.59,
        species:bankSeed()*.74,seed:bankSeed(),shrub:true});
    }
  });
  // Small crowns follow the steep slope behind the temple retaining wall.
  const templeSeed=randomStream(8605);
  for(let i=0;i<142;i++){
    const x=591+templeSeed()*27,z=645+templeSeed()*10;
    const [u,v]=templeLocal(x,z);
    const pixel=4*(Math.round(z*2)*width+Math.round(x*2))+1;
    if(v<14.3||Math.abs(u)>14||pixels[pixel]>120)continue;
    surrounding.push({x,y:ground(x,z),z,height:1.6+templeSeed()*3.7,width:2.6+templeSeed()*2.21,
      species:templeSeed()*.78,seed:templeSeed(),shrub:true});
  }
  // Camphors and a lower hedge frame the far side of the north walk.
  for(const [dx,dz,h] of [[-8,-5.77,4.6],[-5.2,-6.08,3.75],[-1.42,-7.66,5.21],[3.28,-6.06,4.36],
    [6.51,-4.22,4.81],[7.91,.83,4.07],[-5.71,-5.42,1.16],[-4.27,-5.59,1.2],[-2.78,-5.27,.85],
    [-1.78,-5.12,1.18],[1.21,-5.03,.97],[2.41,-5.34,1.16],[3.71,-5.01,1.32],[6.29,7.85,4.66],
    [-21.3,5.13,3.82],[-24.05,7.57,4.42],[-23.12,13.27,5.84],[-21.27,15.31,4.97]]){
    const x=fishSite.x+dx,z=fishSite.z+dz;
    surrounding.push({x,y:ground(x,z),z,height:h,width:h<2?1.8:h*.96,species:rng()*.85,seed:rng(),shrub:h<2});
  }
  return {sites:sites.filter(outsideCourt),forest:surrounding};
}


// Older camphors at the bridge approaches have exposed forks and spreading
// lateral branches. Follow the same embankment centreline as the pavements.
export function bridgeGroves(sections){
  const limbs=[],sprays=[],rng=randomStream(1946),detail=randomStream(2418);
  function limb(a,b,r){
    const [x,y,z]=a,dx=b[0]-x,dy=b[1]-y,dz=b[2]-z;
    limbs.push([x+dx*.5,y+dy*.5,z+dz*.5,r,Math.hypot(dx,dy,dz)+r*.52,r,
      '#463f38',-Math.atan2(Math.hypot(dx,dz),dy),Math.atan2(-dz,dx)]);
  }
  function canopy([x,y,z],w,h,species){
    const seed=rng();
    // Break up the rim of the crown with smaller, uneven tufts.
    const add=(x,y,z,w,h,s)=>sprays.push({x,y:y-h*.46,z,height:h,width:w,
      species:Math.min(.99,species+.16*(s-.5)),seed:s,shrub:true,spray:true});
    add(x,y,z,w,h,seed);
    if(h<.49)return;
    for(let i=0;i<5;i++){
      const a=seed*6.28+i*2.4;
      add(x+Math.cos(a)*w*.38,y+(detail()-.44)*h*.91,z+Math.sin(a)*w*.38,
        w*(.29+.37*detail()),h*(.25+.35*detail()),detail());
    }
  }
  function camphor(root,size,angle){
    const grow=([x,y,z],a,d,rise)=>[x+d*Math.cos(a)*size,y+rise*size,z+d*Math.sin(a)*size];
    const base=grow(root,angle,.1+rng()*.25,.54+rng()*.28);
    const fork=grow(base,angle+.74,.35*rng(),.44+rng()*.62);
    limb(root,base,.158*size);
    limb(base,fork,.113*size);
    const species=.16+rng()*.43;
    for(let j=0;j<6;j++){
      const a=j*2.4+angle+rng()*.66;
      const start=j===1?base:fork;
      const bend=grow(start,a,.33+rng()*.89,.19+rng()*.87);
      const stem=grow(bend,a+rng()-.5,.43+rng()*.66,.35+rng());
      limb(start,bend,.064*size);
      limb(bend,stem,.042*size);
      if(j%2===1)canopy(bend,1.37*size,1.02*size,species);
      if(j%2===0){
        const low=grow(bend,a+.93,.69+detail(),.18+detail()*.32);
        limb(bend,low,.025*size);
        const end=grow(low,a+.44,.53,.24);
        limb(low,end,.017*size);
        sprays.push({x:end[0],y:end[1]-.84,z:end[2],height:1.8*size,width:2.54*size,
          species,seed:detail(),shrub:true,spray:true});
      }
      for(let k=-1;k<=1;k++){
        const b=a+k*1.07;
        const tip=grow(stem,b,.5+rng()*.55,.16+rng()*.78);
        limb(stem,tip,.036*size);
        for(let t=-1;t<=1;t+=2){
          const end=grow(tip,b+t,.32+rng()*.41,rng()*.54);
          limb(tip,end,.017*size);
          canopy(end,(.89+rng()*.84)*size,(.46+rng()*.56)*size,species+.15*rng());
          const twig=grow(end,b+t*.6,.25+rng()*.49,.18+rng()*.45);
          limb(end,twig,.009*size);
          canopy(twig,.36+rng()*.56,.27+rng()*.45,species+.28*rng());
        }
      }
    }
  }
  sections.forEach((line,i)=>{
    for(let j=1;j<line.length;j++){
      if((i===0&&j===1)||(i===sections.length-1&&j===line.length-1))continue;
      const [x,z]=line[j-1],u=line[j][0]-x,v=line[j][1]-z;
      const length=Math.hypot(u,v),angle=Math.atan2(v,u);
      const position=(s,t,r,h)=>[x+(u*t-v*r*s)/length,h,z+(v*t+u*r*s)/length];
      for(const s of [-1,1]){
        const start=j===1,end=j===line.length-1;
        const mature=t=>camphor(position(s,t,1.35,.93),.78+rng()*.63,angle+s*1.57);
        if(start)mature(2.96+rng()*1.25);
        if(end&&i!==3)mature(length-2.96-rng()*1.25);
        for(const distance of [3.3,4.5]){
          if(start)canopy(position(s,distance,1.35,1.79),3.05,2.24,.12+rng()*.4);
          if(end&&i!==3)canopy(position(s,length-distance,1.35,1.79),3.05,2.24,.12+rng()*.4);
        }
        for(let t=6+rng()*5;t<length-(i===3?12:5);t+=8+rng()*8)mature(t);
        for(let t=.18;t<length;t+=.34+rng()*.68){
          if(i===3&&length-t<11.5)continue;
          const approach=Math.min(start?t:99,end?length-t:99);
          if(approach<2.65)continue;
          if(approach>4&&rng()<.62)continue;
          const h=.39+rng()*(approach<4?1.53:.56);
          if(approach<4&&s!==(i===0?1:-1)){
            canopy(position(s,t,1.79,1.02),1.81,1.18+rng()*.48,.21+rng()*.48);
            canopy(position(s,t,2.02,.69),1.36,.81+rng()*.39,.33+rng()*.42);
          }
          canopy(position(s,t,1.45,.93+h*.35),.83+rng()*.88,h,rng()*.67);
        }
      }
    }
  });
  return {limbs,sprays};
}

const colors={
  pine:['#48634a','#3c5947','#445843','#344e47'],
  maple:['#829256','#507346','#b45635'],
  ginkgo:['#99ae63','#648343','#dbac44']
};
export function growGroves(sites,season){
  const groups={limbs:[],pine:[],maple:[],ginkgo:[]};
  const time='春夏秋冬'.indexOf(season.name);
  for(const {x,y,z,kind,seed,island} of sites){
    const rand=randomStream(seed),pine=kind==='pine',maple=kind==='maple';
    const terrace=Math.hypot(x-613,z-590)<22&&x>610&&z<594;
    const height=(island?.64:terrace?.45:1)*(pine?4.9:maple?2.85:5.6)*(.73+.53*rand());
    const breadth=(island?.61:1)*(maple?1.8:pine?1.65:1.34)*(.68+.64*rand());
    const phase=rand()*6.28;
    const bark=pine?'#543f30':maple?'#483731':'#655640';
    const tint=time===2&&!pine&&rand()<.36?(maple?'#e87021':'#ffdb41'):colors[kind][time];
    const move=(v,a,d,h)=>new Vector3(v.x+d*Math.cos(a),v.y+h,v.z+d*Math.sin(a));
    function branch(a,b,w){
      const v=b.clone().sub(a),p=a.clone().lerp(b,.5);
      groups.limbs.push([p.x,p.y,p.z,w,v.length()+w*.6,w,bark,
        -Math.atan2(Math.hypot(v.x,v.z),v.y),Math.atan2(-v.z,v.x)]);
    }
    const root=new Vector3(x,y-.14,z);
    const fork=move(root,phase,pine?.36:.14,height*(maple?.29:.38));
    branch(root,fork,.157);
    for(let k=0;k<5;k++){
      const foot=move(root,k*1.257+phase,.32,.09);
      branch(foot,root.clone().lerp(fork,.23),.068);
    }
    let stem=fork;
    const tiers=maple?6:10;
    for(let i=0;i<tiers;i++){
      const t=i/tiers,a=phase+i*2.4+rand()*.66;
      if(!maple){
        const next=move(stem,a,pine?rand()*.24:.038,height*(.032+rand()*.056));
        branch(stem,next,.125*(1-.8*t));
        stem=next;
      }
      const origin=maple?fork:stem;
      const reach=breadth*(.73+rand()*.32)*(maple?1:1-.72*t);
      const elbow=move(origin,a,reach*.56,maple?height*(.21+rand()*.26):pine?rand()*.53-.23:.47);
      branch(origin,elbow,maple?.091:.057);
      for(const sign of [-1,1]){
        const end=move(elbow,a+sign*.55,reach*.56,maple?rand()*.94:pine?rand()*.47:.42+rand()*.45);
        branch(elbow,end,.034);
        const size=(island?.78:1)*(maple?1.74:pine?1.8:1.45)*(.79+rand()*.36)*(maple?1:1-.32*t);
        if(!pine&&time===3){
          branch(end,move(end,a+sign,.24,.35),.014);
          continue;
        }
        groups[kind].push([end.x,end.y,end.z,size,size*(pine?.5:maple?.68:1.13),size,tint,0,a]);
        if(pine&&time===3)groups.pine.push([end.x,end.y+.15,end.z,size*.83,.18,size*.83,'#dbe4df',0,a]);
      }
    }
  }
  return groups;
}


// Terrain-space canopy and contact occlusion. Red stores year-round shade,
// green stores deciduous shade, attenuated when the crowns are bare.
export function treeShade(sites,forest){
  const canvas=document.createElement('canvas');
  canvas.width=2200;canvas.height=1600;
  const ctx=canvas.getContext('2d');
  ctx.scale(2,2);
  ctx.fillStyle='black';ctx.fillRect(0,0,1100,800);
  ctx.globalCompositeOperation='lighter';
  function spot(x,z,r,color){
    const grad=ctx.createRadialGradient(x,z,0,x,z,r);
    grad.addColorStop(0,color);
    grad.addColorStop(1,'transparent');
    ctx.fillStyle=grad;ctx.fillRect(x-r,z-r,2*r,2*r);
  }
  // Reuse two soft stamps instead of rasterising gradients for each tree.
  const stamps=['#a80000','#00a800'].map(color=>{
    const stamp=document.createElement('canvas');
    stamp.width=stamp.height=32;
    const brush=stamp.getContext('2d');
    const grad=brush.createRadialGradient(16,16,0,16,16,16);
    grad.addColorStop(0,color);
    grad.addColorStop(1,'transparent');
    brush.fillStyle=grad;
    brush.fillRect(0,0,32,32);
    return stamp;
  });
  for(const {x,z,width,height,species} of forest){
    const r=width*.72,offset=height*.17;
    ctx.drawImage(stamps[+(species>.59)],x-r-offset,z-r-offset,2*r,2*r);
  }
  for(const {x,z,kind,seed} of sites){
    const rand=randomStream(seed);
    spot(x,z,1,'#ec0000');
    const offset=kind==='maple'?.72:1.23;
    for(let i=0;i<9;i++){
      spot(x-offset+rand()*2.6-1.3,z-offset+rand()*2.6-1.3,1.25+rand(),
        kind==='pine'?'#480000':'#004800');
    }
  }
  return canvas;
}
// The mask's green channel stores distance to water. Sample its land edge
// for low stones and grass without adding a second, displaced shoreline.
export function islandEdges(mask,season){
  const groups={stones:[],rushes:[]},rng=randomStream(318);
  const frost=season.name==='冬',autumn=season.name==='秋';
  const stone=['#807c68','#777960','#555c49','#998d75'];
  const grass=autumn?['#b8893f','#a7904e']:['#687e36','#91a548'];
  const ctx=mask.getContext('2d');
  const landings=[[550,366],[553,361],[517,359],[578,479],[553,453],[539,479],[554,490],[562,458],[571,481]];
  for(const [x0,z0,w,h] of [[504,349,16,16],[541,354,16,14],[534,448,47,52],[624,547,34,41]]){
    const field=ctx.getImageData(x0*2,z0*2,w*2,h*2).data;
    for(let i=0;i<field.length;i+=4){
      if(field[i+1]<124||field[i+1]>=128)continue;
      const x=x0+((i/4)%(w*2)+rng())*.5,z=z0+(Math.floor(i/(w*8))+rng())*.5;
      if(landings.some(([u,v])=>Math.hypot(x-u,z-v)<1.38))continue;
      const t=rng();
      groups.stones.push([x,.02,z,.23+t*.23,.105+t*.121,.23+rng()*.24,
        frost&&t>.48?'#c6cfcb':stone[Math.floor(4*rng())],rng()*.4,rng()*6.28]);
      if(!frost&&rng()<.34){
        groups.rushes.push([x,.12,z,.44,.5+rng()*.42,.38,grass[+(rng()<.5)],0,rng()*6.28]);
      }
    }
  }
  return groups;
}
