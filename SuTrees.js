import {BufferGeometry,Float32BufferAttribute,Vector3} from 'three';

function stream(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}

// Local branch clusters are shared. Each tree has its own persistent skeleton.
export function foliageGeometry(type){
  const rng=stream(179),vertices=[];
  const point=(a,r,y)=>new Vector3(r*Math.cos(a),y,r*Math.sin(a));
  const tri=(a,b,c)=>vertices.push(...a.toArray(),...b.toArray(),...c.toArray());
  if(type==='veil'){
    for(let j=0;j<6;j++){
      const a=j*2.4,h=.58+rng()*.42,phase=rng()*6;
      let last=new Vector3();
      for(let k=1;k<=13;k++){
        const t=k/13;
        const tip=point(a,.21*(1-Math.exp(-t*6))+.044*Math.sin(phase+t*6),-t*h);
        const width=point(a+1.4,.0036,0);
        tri(last,tip,last.clone().add(width));
        tri(tip,last.clone().add(width),tip.clone().add(width));
        const side=point(a+k*2,.021,0);
        tri(last,last.clone().lerp(tip,.55).add(side),tip.clone().add(point(k*2+a,.065,-.06)));
        last=tip;
      }
    }
  }else{
    for(let i=0;i<(type==='blossom'?43:95);i++){
      const a=i*2.4,y=rng()*2-1,r=Math.sqrt(1-y*y)*Math.cbrt(rng());
      const p=point(a,r*.5,y*.37);
      if(type==='blossom'){
        const size=.058+rng()*.041;
        for(let k=0;k<5;k++){
          const petal=(t,r)=>p.clone().add(new Vector3(Math.cos(t),Math.sin(t)*Math.cos(a),Math.sin(t)*Math.sin(a)).multiplyScalar(size*r));
          const t=k*Math.PI*2/5;
          const left=petal(t-.62,.59),right=petal(t+.62,.59);
          tri(p,left,right);
          tri(left,petal(t-.24,1),right);
          tri(right,petal(t-.24,1),petal(t+.24,1));
        }
      }else{
        const slender=type==='lance';
        const end=p.clone().add(point(a,.115,slender?-.24:rng()*.23-.1));
        const mid=p.clone().lerp(end,.48),w=point(a+1.57,slender?.016:.055,.022);
        tri(p,mid.clone().add(w),end);
        tri(p,end,mid.clone().sub(w));
      }
    }
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(vertices,3));
  g.computeVertexNormals();
  return g;
}

const palette={
  春:[['#52734d','#6e904f','#90a85a'],['#d77491','#ed9fb1','#f2c1ca'],['#ffddd1','#f4bdb3','#ffe6da']],
  夏:[['#39713b','#558236','#729641'],['#315e37','#548342','#56763c'],['#306346','#457340','#697e35']],
  秋:[['#baa241','#b3a84d','#948c34'],['#b96a2f','#ce9537','#ad4830'],['#b1462d','#9b3828','#d87c38']]
};

export function plantShoreTree(trees,season,x,z,outX,outZ,index,baseY=.92,winterDetail=false){
  const rng=stream(4381+Math.round(x*107+z*371));
  const range=(low,high)=>low+(high-low)*rng();
  const pick=list=>list[Math.floor(rng()*list.length)];
  const kind=index%2===0?0:baseY>1||rng()<.69?1:2;
  const willow=kind===0,peach=kind===1;
  const winter=season.name==='冬',spring=season.name==='春';
  const scale=range(.8,1.34)*(willow?1.14:1),spread=range(.78,1.41);
  const bark=pick(['#44372d','#604c3a','#4b4034','#554031']);
  const lean=willow?range(-.08,.84):range(-.12,.28);
  const base=new Vector3(x,baseY,z);
  const outward=new Vector3(outX,0,outZ);
  const grow=(p,a,r,y)=>p.clone().add(new Vector3(Math.cos(a)*r*spread,y,Math.sin(a)*r*spread).multiplyScalar(scale));
  function limb(a,b,r){
    const v=b.clone().sub(a),m=a.clone().lerp(b,.5),w=r*scale;
    trees.limbs.push([m.x,m.y,m.z,w,v.length()+w*.28,w,bark,
      -Math.atan2(Math.hypot(v.x,v.z),v.y),Math.atan2(-v.z,v.x)]);
  }
  const height=willow?range(1.13,1.88):peach?range(.35,.68):range(.72,1.13);
  const knee=grow(base,rng()*6,.084,height*.48).addScaledVector(outward,lean*.26);
  const fork=grow(knee,rng()*6,.085,height*.52).addScaledVector(outward,lean*.48);
  const girth=willow?range(.117,.186):peach?.074:.118;
  // Quadratic trunk with a flared root and a gradual turn towards the water.
  let last=base;
  for(let i=1;i<=6;i++){
    const t=i/6;
    const p=base.clone().lerp(knee,t).lerp(knee.clone().lerp(fork,t),t);
    limb(last,p,girth*(1.06-.51*t));
    last=p;
  }
  const phase=rng()*6.28;
  const arms=(willow?6:peach?4:5)+Math.floor(range(-1,2));
  // Separate randomness keeps season switches from moving the wood.
  const leaves=stream(1+Math.round(z*129+x*17));
  for(let j=0;j<arms;j++){
    const a=phase+j*6.283/arms+range(-.35,.35);
    const reach=range(.29,.64)*(willow?1.24:1);
    const joint=fork.clone().lerp(knee,j===0?0:range(.08,.52));
    const elbow=grow(joint,a,reach,willow?range(.38,1.08):peach?range(.2,.49):range(.55,.91));
    const tip=grow(elbow,a+range(-.71,.71),willow?.48:peach?.32:.21,range(.18,.59));
    const bend=joint.clone().lerp(elbow,.45).addScaledVector(outward,range(-.065,.065));
    limb(joint,bend,girth*.48);
    limb(bend,elbow,girth*.39);
    limb(elbow,tip,girth*.32);
    const twigs=willow?4:peach?6:5;
    for(let k=0;k<twigs;k++){
      const dir=a+range(-1.9,1.9);
      const origin=elbow.clone().lerp(tip,k/twigs);
      const end=grow(origin,dir,range(.18,.52),willow?range(.04,.44):peach?range(.08,.53):range(.31,.68));
      limb(origin,end,willow?.031:.024);
      if(winter){
        limb(end,grow(end,dir+.4,.14,willow?-.45:.19),.011);
        // Silhouettes at the east end of Bai Causeway are seen against the lake.
        // The separate leaf stream keeps the larger branch skeleton unchanged.
        if(winterDetail){
          for(let f=-1;f<=1;f++){
            const a=dir+f*.81+leaves()*.51;
            const point=grow(end,a,.21+leaves()*.32,.071+leaves()*.19);
            limb(end,point,.012);
            if(willow){
              const drop=Math.min(point.y-baseY-.32,.57+leaves()*1.39);
              const bend=grow(point,a,.128,-.37*drop);
              limb(point,bend,.009);
              limb(bend,grow(bend,a+.41,.036,-drop*.35),.006);
            }else{
              limb(point,grow(point,a-.67,.23,.17),.008);
              limb(point,grow(point,a+.25,.19,.29),.007);
            }
          }
        }
        continue;
      }
      const colors=palette[season.name][kind];
      const color=colors[Math.floor(leaves()*colors.length)];
      const size=scale*(willow?.74:peach?.57:.76)*(.75+leaves()*.52);
      const cluster=willow?trees.lance:spring?trees.blossom:trees.broad;
      cluster.push([end.x,end.y,end.z,size,size*(peach?.77:1),size,color,0,dir]);
      if(willow){
        const exposed=end.clone().sub(base).dot(outward)>.58;
        const drop=(end.y-(exposed?.39:baseY+.88))*(.48+leaves()*.51);
        if(drop>.32)trees.veil.push([end.x,end.y,end.z,scale,drop,scale,color,0,dir]);
      }else if(peach&&spring){
        const mid=origin.clone().lerp(end,.4);
        trees.blossom.push([mid.x,mid.y,mid.z,size*.61,size*.52,size*.61,color,0,a]);
      }
    }
  }
}
