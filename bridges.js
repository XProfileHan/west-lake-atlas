import { CanvasTexture, RepeatWrapping, SRGBColorSpace, Shape, ExtrudeGeometry } from 'three';
import { suBridges } from './data.js';
import { plantShoreTree } from './SuTrees.js';

// OpenFreeMap/OSM deck endpoints, north to south. Widen the approaches
// for the scene's exaggerated deck heights without moving the arch centers.
const geometry=[
  [[534.42,602.36],[535.74,606.20],1.79,3.46],
  [[505.44,539.79],[507.36,544.86],1.54,3.36],
  [[486.59,469.77],[487.84,474.91],1.28,3.56],
  [[468.99,392.94],[469.78,396.20],1.62,3.18],
  [[451.06,326.11],[452.18,330.74],1.48,3.32],
  [[443.25,292.73],[444.11,296.35],1.68,3.44]
];
export const spans=suBridges.map(([id,name],i)=>{
  const [[a,b],[c,d],radius,width]=geometry[i];
  const x=(a+c)/2,z=(b+d)/2,yaw=Math.atan2(d-b,a-c);
  const length=Math.hypot(c-a,d-b)+5.6;
  const end=s=>[x+s*Math.cos(yaw)*length/2,z-s*Math.sin(yaw)*length/2];
  return {id,name,x,z,yaw,length,radius,width,north:end(1),south:end(-1)};
});

const stone=['#89877e','#aaa69a','#99988d','#aaa89d','#8e8e84'];
const height=.98;
export function bridgeModel({radius:r,width:w,length,name},snow){
  const blocks=[],half=length/2;
  const top=x=>height+(r+.59-height)*(.5+.5*Math.cos(x/half*Math.PI));
  const arch=new Shape();
  arch.moveTo(-half,-.55);
  arch.lineTo(-r,-.55);
  for(let i=0;i<=64;i++){
    const a=i*Math.PI/64;
    arch.lineTo(-r*Math.cos(a),.045+r*Math.sin(a));
  }
  arch.lineTo(r,-.55);
  arch.lineTo(half,-.55);
  for(let i=0;i<=64;i++){
    const x=half-length*i/64;
    arch.lineTo(x,top(x)-.083);
  }
  arch.closePath();
  const body=new ExtrudeGeometry(arch,{depth:w,bevelEnabled:false}).translate(0,0,-w/2);
  const count=2*Math.ceil(length/.97),step=length/count;
  const cap=snow?'#e4ecef':'#bab8ab';
  for(let i=0;i<count;i++){
    const x=-half+(i+.5)*step,y=top(x);
    const angle=Math.atan((top(x+step/2)-top(x-step/2))/step);
    const size=step/Math.cos(angle);
    for(let j=-1;j<=1;j++)blocks.push([x,y-.052,j*w/3,size-.004,.105,w/3-.005,
      snow?cap:['#a4a299','#a9a79e','#aca99e'][(i+j+1)%3],angle]);
    for(const sign of [-1,1]){
      const z=sign*(w/2-.085);
      blocks.push([x,y+.035,z,size+.008,.12,.225,stone[i%5],angle],
        [x,y+.41,z,size+.014,.085,.135,cap,angle],
        [x,y+.2,z,size+.01,.065,.083,'#aaa99c',angle]);
      if(i%2===0&&Math.abs(x-step/2)>.4){
        const px=x-step/2,py=top(px);
        for(const [level,width,h] of [[.25,.135,.53],[.51,.182,.058],[.57,.124,.072]])
          blocks.push([px,py+level,z,width,h,width,level>.5?cap:'#97968b']);
      }
    }
  }
  for(const s of [-1,1]){
    const z=s*(w/2-.085);
    blocks.push([half,height+.25,z,.135,.53,.135,stone[2]],[half,height+.51,z,.182,.058,.182,cap],
      [half,height+.57,z,.124,.072,.124,cap]);
    const n=31;
    for(let j=0;j<n;j++){
      const a=Math.PI*(j+.5)/n;
      blocks.push([(r+.103)*Math.cos(a),.045+(r+.103)*Math.sin(a),s*(w/2+.025),
        (r+.105)*Math.PI/n,.218,.09,stone[(j*3+1)%5],a-Math.PI/2]);
    }
    blocks.push([0,top(0)+.25,z,.91,.43,.16,'#b2afa3']);
  }
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=192;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#b2afa3';
  ctx.fillRect(0,0,512,192);
  ctx.font='bold 130px KaiTi,STKaiti,serif';
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillStyle='#45423c';ctx.fillText(name,256,100);
  const plaque=new CanvasTexture(canvas);
  plaque.colorSpace=SRGBColorSpace;
  return {blocks,body,plaque,y:top(0)+.25};
}

// Local positive X runs towards the north end, negative Z faces west.
const bends=[
  [[547.59,635.75],[544.28,626.84]],
  [[525.22,581.51],[518.81,569.48]],
  [[496.11,508.73]],[],[[461.38,363.62]],[],[[438.62,276.08]]
];
export const suSections=bends.map((points,i)=>{
  const line=[...points];
  if(i>0)line.unshift(spans[i-1].north);
  if(i<spans.length)line.push(spans[i].south);
  return line;
});

// Measured along the bank from the south abutment of Yadi Bridge.
const [wangshan,yadi]=suSections[3];
export const springSite={
  yaw:Math.atan2(wangshan[1]-yadi[1],yadi[0]-wangshan[0]),
  setback:6.3,halfWidth:2.55
};

export function embankments(season){
  const blocks=[],lights=[],trees={limbs:[],veil:[],lance:[],broad:[],blossom:[]},snow=season.name==='冬';
  let seed=41;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const pick=list=>list[Math.floor(random()*list.length)];
  const plank=['#865b3b','#926849','#80563b','#785236'];
  for(const [i,line] of suSections.entries()){
    const total=line.slice(1).reduce((len,p,j)=>len+Math.hypot(p[0]-line[j][0],p[1]-line[j][1]),0);
    const walkSide=i===0?1:-1;
    const ranges=[[[10,total-1]],[[8,total-1]],[[1,27],[31,total-1]],[[4,total-1]],[[1,total-12]],[],[]][i];
    if(i===3){
      const center=total-springSite.setback;
      ranges.splice(0,1,[4,center-springSite.halfWidth],[center+springSite.halfWidth,total-1]);
    }
    const entry=t=>ranges.some(([a,b])=>Math.abs(t-a)<.65||Math.abs(t-b)<.65);
    let start=0;
    for(let j=1;j<line.length;j++){
      const [x,z]=line[j-1],dx=line[j][0]-x,dz=line[j][1]-z;
      const length=Math.hypot(dx,dz),yaw=Math.atan2(-dz,dx);
      const project=(t,v)=>[x+(dx*t-dz*v)/length,z+(dz*t+dx*v)/length];
      const south=i===0&&j===1,north=i===6&&j===line.length-1;
      const slope=(south?.91:north?-.91:0)/length;
      function put(t,v,y,w,h,d,c,items=blocks){
        const [px,pz]=project(t,v);
        items.push([px,y+slope*t-(south?.91:0),pz,w*Math.hypot(1,slope),h,d,c,Math.atan(slope),yaw]);
      }
      put(length/2,0,.24,length+.16,1.32,3.62,'#57564b');
      put(length/2,0,.917,length+.1,.085,3.59,snow?'#dde3e3':'#657540');
      put(length/2,0,.949,length+.06,.062,1.93,snow?'#cdd3d1':'#5e605c');
      for(const s of [-1,1]){
        put(length/2,s*.985,.968,length+.03,.085,.064,'#98968a');
        for(let row=0;row<5;row++){
          for(let t=0;t<length;){
            const w=Math.min(length-t,.36+random()*.42);
            put(t+w/2,s*1.81,.16+row*.18,w*.992,.175,.086,row<2?'#555a4d':pick(stone));
            t+=w;
          }
        }
        const count=Math.ceil(length/.55),step=length/count;
        for(let k=0;k<count;k++){
          const t=step*(k+.5);
          put(t,s*1.74,.949,step-.004,.108,.23,snow?'#eef1ec':pick(stone));
        }
        if(south||north)continue;
        for(let t=1.3+random(),k=0;t<length-1.2;t+=2.95+.91*random(),k++){
          if(i===3 && length-t<11.5)continue; // Hand-placed peach and willow trees at the stele
          if(s===walkSide&&entry(start+t))continue;
          const [px,pz]=project(t,s*(1.22+.24*random()));
          plantShoreTree(trees,season,px,pz,-s*dz/length,s*dx/length,k+(s===1?1:0));
          if(k%4===1&&t+1.8<length&&(s!==walkSide||(!entry(start+t+1.5)&&!entry(start+t-1.55)))){
            put(t+1.5,s*1.32,1.64,.055,1.4,.055,'#3f4239');
            put(t+1.5,s*1.32,2.43,.19,.26,.19,'#ffffff',lights);
            put(t+1.5,s*1.32,2.59,.28,.055,.28,'#373a30');
            for(let q=-2;q<=2;q++)put(t-1.55,s*1.31+q*.055,1.12,.91,.04,.05,pick(plank));
            for(const q of [-1,1])put(t-1.55+q*.33,s*1.31,1.04,.07,.17,.26,'#403e37');
          }
        }
      }
      // Short pile-supported galleries along the mapped side paths.
      for(const [lo,hi] of ranges){
        const a=Math.max(0,lo-start),b=Math.min(length,hi-start);
        if(b<=a)continue;
        const count=Math.ceil((b-a)/.128),spacing=(b-a)/count;
        for(let k=0;k<count;k++){
          const t=a+(k+.5)*spacing;
          put(t,walkSide*2.207,.925,spacing-.004,.086,.82,snow?'#dbded8':pick(plank));
          if(k%8===0){
            put(t,walkSide*2.54,.37,.105,1.67,.105,'#45392b');
            put(t,walkSide*2.19,.793,.14,.105,1,'#533e2d');
            put(t,walkSide*2.54,1.226,.134,.05,.134,'#9f805a');
          }
        }
        for(const v of [walkSide*2.52,walkSide*1.95])put((a+b)/2,v,.856,b-a+.056,.12,.084,'#66442e');
        put((a+b)/2,walkSide*2.54,1.2,b-a+.05,.051,.069,'#795638');
        put(b,walkSide*2.54,.37,.105,1.67,.105,'#45392b');
        put(b,walkSide*2.54,1.226,.134,.05,.134,'#9f805a');
        for(const t of [lo,hi]){
          if(t<start||t>start+length)continue;
          if(i===3 && Math.abs(t-total+springSite.setback)<springSite.halfWidth+.1)continue;
          for(let k=0;k<6;k++)put(t-start+(k-2.5)*.135,walkSide*1.38,1.012,.132,.048,.93,pick(plank));
        }
      }
      start+=length;
    }
  }
  return {blocks,lights,trees};
}
export function stonework(){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=512;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#695f51';
  ctx.fillRect(0,0,512,512);
  for(let row=0;row<8;row++){
    for(let col=-1;col<4;col++){
      const value=Math.round(152+16*Math.sin(row*23+col*9));
      ctx.fillStyle='rgb('+value+','+(value-6)+','+(value-17)+')';
      ctx.fillRect(col*128+(row%2)*64+1,row*64+1,126,62);
    }
  }
  const pixels=ctx.getImageData(0,0,512,512);
  for(let i=0;i<pixels.data.length;i+=4){
    const fleck=13*Math.sin(i*87.19)*Math.cos(i*.8721);
    for(let c=0;c<3;c++) pixels.data[i+c]+=fleck;
  }
  ctx.putImageData(pixels,0,0);
  const map=new CanvasTexture(canvas);
  map.wrapS=map.wrapT=RepeatWrapping;
  map.repeat.set(.34,.34);
  map.anisotropy=4;
  map.colorSpace=SRGBColorSpace;
  return map;
}

// Keep staining and dappled shade fixed to the causeway, including its reflection.
export function suFinish(shader){
  shader.vertexShader='varying vec3 suPos;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vec4 localSu=vec4(position,1.);
    #ifdef USE_INSTANCING
      localSu=instanceMatrix*localSu;
    #endif
    suPos=localSu.xyz;
  `);
  shader.fragmentShader='varying vec3 suPos;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 uvSu=suPos.xz+suPos.y*vec2(.41,.76);
    float fleck=fract(52.982*fract(dot(floor(uvSu*89.),vec2(.06711,.00584))));
    float stain=sin(uvSu.x*9.+sin(uvSu.y*13.))*cos(uvSu.y*6.);
    float wet=1.-smoothstep(.08,.56,suPos.y+.064*stain+.07*fleck);
    diffuseColor.rgb*=mix(vec3(.82,.88,.96),vec3(.24,.30,.27),wet)*(.84+.21*fleck+.057*stain);
    float shadow=smoothstep(1.34,4.5,abs(suPos.x)+.33*stain);
    if(suPos.x<400.)diffuseColor.rgb*=.9-.47*shadow;
    else if(suPos.y<.9)diffuseColor.rgb*=.67+.12*stain;
    if(suPos.x>400. && suPos.y>.8 && suPos.y<1.08){
      vec2 p=suPos.xz;
      float cover=sin(2.1*p.y+sin(1.7*p.x))+.63*sin(3.4*p.x-p.y)+
        .44*sin(10.*p.x+sin(12.*p.y))+.26*sin(19.*p.y+sin(31.*p.x));
      diffuseColor.rgb*=.98-.41*smoothstep(-.7,1.2,cover+.4*stain);
    }
  `);
}
