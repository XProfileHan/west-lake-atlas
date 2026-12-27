import {BufferGeometry,CanvasTexture,Color,ExtrudeGeometry,Float32BufferAttribute,Path,Shape,SRGBColorSpace,Vector3} from 'three';
import {moonCourt} from './data.js';
import {plantShoreTree} from './SuTrees.js';
import {randomStream} from './Groves.js';

const {x:cx,z:cz,yaw}=moonCourt;
const cos=Math.cos(yaw),sin=Math.sin(yaw);
export function autumnView(aspect){
  // On narrow screens pan toward the moon as the camera backs away.
  const target=Math.min(2.65,aspect*2.59);
  const bearing=.199-Math.min(.264,aspect*.133);
  return [cx+target*cos,2.75,cz-target*sin,-21.4*Math.sin(bearing),-.26,21.4*Math.cos(bearing),1.34];
}

export function courtTexture(stele=false,title='平湖秋月'){
  const canvas=document.createElement('canvas');
  canvas.width=stele?318:820;canvas.height=stele?808:204;
  const {width:w,height:h}=canvas,ctx=canvas.getContext('2d');
  const wash=ctx.createLinearGradient(0,0,0,h);
  wash.addColorStop(0,stele?'#737873':'#281e18');
  wash.addColorStop(.6,stele?'#444846':'#4d2f20');
  wash.addColorStop(1,stele?'#363c39':'#241715');
  ctx.fillStyle=wash;ctx.fillRect(0,0,w,h);
  ctx.strokeStyle=stele?'#838981':'#c59452';
  ctx.lineWidth=6;ctx.strokeRect(7,7,w-14,h-14);
  ctx.lineWidth=2;ctx.strokeRect(16,16,w-32,h-32);
  ctx.textBaseline='middle';ctx.textAlign='center';
  ctx.shadowColor='#27160d';ctx.shadowOffsetY=4;
  ctx.font='bold 146px KaiTi,STKaiti,"Kaiti SC",serif';
  ctx.fillStyle=stele?'#ded8c3':'#f5d288';
  for(const [i,letter] of [...title].entries()){
    ctx.fillText(letter,stele?w/2:w/2+191*((title.length-1)/2-i),stele?137+i*179:h/2+5);
  }
  const map=new CanvasTexture(canvas);
  map.colorSpace=SRGBColorSpace;
  map.anisotropy=4;
  return map;
}

// White rear wall with a passage cut all the way through to the lakeside.
export function moonGate(){
  const wall=new Shape();
  wall.moveTo(-2.69,0);wall.lineTo(2.69,0);wall.lineTo(2.69,2.09);
  wall.lineTo(-2.69,2.09);wall.closePath();
  const opening=new Path();
  opening.absarc(0,.884,.875,0,Math.PI*2,true);
  wall.holes.push(opening);
  for(const s of [-1,1]){
    const window=new Path();
    window.absarc(1.785*s,1.062,.407,0,Math.PI*2,true);
    wall.holes.push(window);
  }
  return new ExtrudeGeometry(wall,{depth:.108,curveSegments:40,bevelEnabled:false});
}

const floor=.63,wood='#53362a',lacquer='#774330',dark='#36231f',trim='#967248';
export function buildCourt(snow){
  const boxes=[],round=[],windows=[],bulbs=[],vertices=[],colors=[];
  const tile=snow?'#d1dce0':'#303639',crest=snow?'#edf2ef':'#606463';
  const stone=['#a8a495','#aaa99e','#bcb8a9','#b1ac9f','#a09e90'];
  const cap=snow?'#f0f1ed':'#c9c4b4';
  const box=(x,y,z,w,h,d,c,angle=0,items=boxes)=>items.push([x,y,z,w,h,d,c,0,angle]);
  const column=(x,y,z,r,h,c)=>round.push([x,y,z,r,h,r,c]);
  function beam(a,b,w,h,c,items=boxes){
    const [x,y,z]=a,[u,v,t]=b,dx=u-x,dy=v-y,dz=t-z;
    items.push([(x+u)/2,(y+v)/2,(z+t)/2,w,Math.hypot(dx,dy,dz)+.006,h,c,
      -Math.atan2(Math.hypot(dx,dz),dy),Math.atan2(-dz,dx)]);
  }
  // Paved surfaces share the same elevation at every walkway junction.
  function terrace(x,z,w,d,solid=false){
    box(x,floor-.137,z,w,.173,d,'#797766');
    const nx=Math.ceil(w/.69),nz=Math.ceil(d/.57);
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
      box(x+w*((i+.5)/nx-.5),floor-.034,z+d*((j+.5)/nz-.5),w/nx-.006,.067,d/nz-.006,
        snow?cap:stone[(i*7+j*3)%5]);
    }
    if(solid)box(x,.046,z,w-.127,.874,d-.122,'#68685b');
    else for(let j=0;j<=Math.ceil(w/1.3);j++)for(const s of [-1,1])
      box(x+(w-.42)*(j/Math.ceil(w/1.3)-.5),.126,z+s*(d/2-.197),.246,.77,.25,'#727062');
  }
  function stoneRail(x,z,u,v){
    const n=Math.ceil(Math.hypot(u-x,v-z)/.91);
    const at=(t,y)=>[x+t*(u-x),floor+y,z+t*(v-z)];
    for(const y of [.057,.32])beam(at(0,y),at(1,y),.098,.088,y>.2?cap:stone[0]);
    for(let i=0;i<=n;i++){
      const [px,,pz]=at(i/n,0);
      box(px,floor+.207,pz,.103,.414,.103,stone[i%5]);
      box(px,floor+.411,pz,.126,.048,.126,cap);
      if(i)beam(at((i-.5)/n,.083),at((i-.5)/n,.3),.061,.068,stone[1]);
    }
  }
  terrace(0,0,7.36,3.76,true);
  terrace(0,3.316,10.72,2.874);
  terrace(0,-5.932,13.81,1.19,true);
  terrace(0,-3.61,1.54,3.46);
  terrace(-2.01,-4.946,1.47,.788,true);
  terrace(2.31,-4.946,1.47,.788,true);
  stoneRail(-5.296,4.676,5.296,4.676);
  for(let i=-8;i<=8;i++){
    box(i*.63,.422,4.737,.623,.176,.106,stone[(i+8)%5]);
  }
  box(0,.548,4.764,10.739,.04,.074,trim);
  box(-5.81,.183,1.32,1.34,1.012,1.095,stone[1]);
  box(-5.81,.698,1.32,1.29,.046,1.06,snow?cap:'#474826');
  // The north entrance, bridge and moon gate share one uninterrupted axis.
  const rise=(floor-.069)/5;
  for(let j=0;j<4;j++){
    const top=floor-(j+1)*rise,z=-6.664-j*.289;
    box(0,(top-.08)/2,z,2.36,top-.056,.293,stone[j]);
    box(0,top-.024,z,2.392,.048,.306,cap);
  }
  for(const s of [-1,1]){
    stoneRail(s*.707,-5.29,s*.707,-1.98);
    stoneRail(s*5.296,1.94,s*5.296,4.676);
    // Bent side galleries meet the east stele pavilion and the west open hall.
    terrace(s*5.16,-.705,2.96,5.17);
    terrace(s*5.16,-4.313,2.96,2.044);
    stoneRail(s*6.564,s<0?-3.28:-5.277,s*6.564,1.78);
    stoneRail(s*3.758,-5.277,s*3.758,-2.015);
    stoneRail(s*6.56,1.80,s*5.38,1.80);
    // Limewashed garden wall, pierced windows and grey coping behind the court.
    for(let j=0;j<3;j++){
      const x=s*(2.093+j*1.91);
      box(x,1.371,-6.351,1.911,1.489,.12,'#ddd9c8');
      box(x,2.144,-6.351,1.92,.112,.256,tile);
      for(const face of [-1,1]){
        for(let k=-2;k<=2;k++)
          box(x+k*.144,1.53,-6.351+.071*face,.136,.56,.045,'#504539');
        for(let k=-3;k<=3;k++)
          box(x,1.53+k*.086,-6.351+.099*face,.72,.012,.014,trim);
      }
    }
    post(s*1.121,-6.348,floor,1.646,.074);
  }

  // A broad ridged roof over the hall, a shallow skirt over its gallery,
  // and two smaller roofs with distinct ridge lengths and curvature.
  function roof(x,y,z,w,d,iw,id,rise,upturn,rotation=0){
    const c=Math.cos(rotation),s=Math.sin(rotation);
    const point=(face,u,t)=>{
      const a=iw+(w-iw)*t,b=id+(d-id)*t;
      const [lx,lz]=[[u*a,b],[a,-u*b],[-u*a,-b],[-a,u*b]][face];
      return [x+lx*c+lz*s,y+rise*(1-t)**1.72+upturn*u**6*t*t,z+lz*c-lx*s];
    };
    const col=new Color();
    function triangle(a,b,c,tint){
      vertices.push(...a,...b,...c);
      col.set(tint);
      for(let k=0;k<3;k++)colors.push(col.r,col.g,col.b);
    }
    for(let face=0;face<4;face++){
      const runs=Math.ceil((face%2?d:w)*13.7);
      for(let i=0;i<runs;i++){
        const u=i*2/runs-1,f=u+2/runs;
        for(let j=0;j<7;j++){
          const t=j/7,v=(j+1)/7;
          const a=point(face,u,t),b=point(face,f,t),e=point(face,u,v),q=point(face,f,v);
          const tint=snow?tile:['#303739','#424444','#383c3c'][(i+j*2)%3];
          triangle(a,e,q,tint);triangle(a,q,b,tint);
          const r=i?.024:.049;
          beam(a,e,r,r,crest,round);
          if(!i){a[1]+=.066;e[1]+=.066;beam(a,e,.078,.083,crest);}
        }
        const a=point(face,u,1),b=point(face,f,1);
        beam(a,b,.068,.078,tile);
        a[1]-=.087;b[1]-=.087;
        beam(a,b,.089,.126,wood);
        const tail=point(face,u,.56);tail[1]-=.154;
        beam(tail,a,.061,.071,lacquer);
        a[1]-=.059;b[1]-=.059;
        beam(a,b,.018,.018,'#ffe199',bulbs);
      }
      const tip=point(face,1,1);
      for(let i=0;i<4;i++){
        const next=[tip[0]+.022*Math.sign(tip[0]-x),tip[1]+.03+.019*i,tip[2]+.022*Math.sign(tip[2]-z)];
        beam(tip,next,.115-i*.019,.097-i*.014,crest);
        tip.splice(0,3,...next);
      }
    }
    if(!id&&iw){
      box(x,y+rise+.07,z,iw*2+.18,.173,.158,crest,rotation);
      const n=Math.ceil(iw*2/.44);
      for(let i=0;i<n;i++){
        const t=(2*(i+.5)/n-1)*iw;
        box(x+c*t,y+rise+.065,z-s*t,iw*2/n-.046,.086,.162,i%3?tile:'#b9b49f',rotation);
      }
    }
  }
  function post(x,z,y,h,r=.079){
    column(x,y+h/2,z,r,h,lacquer);
    column(x,y+.081,z,r*1.46,.162,'#918e83');
    for(let j=0;j<3;j++)box(x,y+h-.223+j*.084,z,r*2.5+j*.097,.077,r*2.5+j*.098,j===1?trim:wood);
  }
  function windowBay(x,y,z,w,h,angle){
    const c=Math.cos(angle),s=Math.sin(angle);
    const panel=(u,v,f,width,height,depth,tint,items)=>
      box(x+u*c+f*s,y+v,z-u*s+f*c,width,height,depth,tint,angle,items);
    const n=Math.round(w/.39);
    for(let i=0;i<n;i++){
      const u=w*((i+.5)/n-.5),span=w/n;
      panel(u,0,0,span,h,.069,wood);
      panel(u,h*.104,.041,span-.043,h*.705,.018,i%3?'#ffd695':'#ffe5b6',windows);
      for(let j=-1;j<=1;j++)panel(u+j*span*.224,h*.104,.059,.012,h*.741,.018,dark);
      for(let j=-2;j<=2;j++)panel(u,h*(.104+j*.131),.058,span,.016,.02,lacquer);
      panel(u,-h*.382,.04,span-.078,h*.144,.028,lacquer);
    }
    for(const k of [-1,1])panel(0,k*h*.51,.039,w+.02,.052,.096,wood);
  }

  // Three bays, a continuous eaves gallery and a passable centre doorway.
  for(const s of [-1,1]){
    for(const x of [-2.873,-.95,.95,2.873])post(x,1.51*s,floor,2.076);
    for(const y of [2.522,2.673]){
      box(0,y,s*1.511,6.62,.128,.162,wood);
      box(s*2.872,y,0,.183,.128,3.47,wood);
    }
    windowBay(s*1.72,1.59,1.15,1.57,1.76,0);
    windowBay(s*2.61,1.59,0,2.34,1.76,s*Math.PI/2);
    for(const t of [-1,0,1])windowBay(t*1.73,3.255,1.11*s,1.705,.917,s>0?0:Math.PI);
    windowBay(s*2.593,3.255,0,2.23,.92,s*Math.PI/2);
    for(let i=-2;i<=2;i++)beam([s*.91,1.39+i*.18,1.161],[s*.91,1.39+i*.18,1.53],.032,.034,trim);
    box(s*.886,1.528,1.189,.107,1.814,.126,wood);
    box(s*1.793,.706,-1.321,1.765,.146,.052,'#5b584e');
    box(s*1.793,2.541,-1.371,1.81,.089,.072,wood);
    box(s*2.602,1.659,-1.312,.094,2.06,.134,lacquer);
    for(let j=0;j<40;j++){
      const band=(k,r)=>[1.785*s+r*Math.cos(k*Math.PI/20),1.692+r*Math.sin(k*Math.PI/20),-1.337];
      beam(band(j,.41),band(j+1,.41),.034,.062,dark);
      if(j<20)beam(band(j,.37),band(j+1,.37),.023,.034,wood);
    }
    for(let i=-3;i<=3;i++){
      const h=Math.sqrt(.145-(i*.097)**2);
      box(1.785*s+i*.097,1.692,-1.333,.029,h*2,.043,wood);
      box(1.785*s,1.692+i*.097,-1.334,h*2,.021,.043,wood);
    }
    for(const x of [-2.69,-1.08,1.08,2.69]){
      column(x,2.268,1.68*s,.097,.249,'#ad4323');
      box(x,2.274,1.68*s,.156,.207,.156,'#ffc267',0,bulbs);
      for(const y of [2.12,2.419])column(x,y,1.68*s,.106,.042,trim);
    }
  }
  for(let i=0;i<64;i++){
    const p=k=>[Math.cos(k*Math.PI/32)*.9,floor+.884+Math.sin(k*Math.PI/32)*.9,-1.343];
    beam(p(i),p(i+1),.081,.09,wood);
  }
  box(0,2.703,0,5.51,.157,2.76,dark);
  for(const s of [-1,1]){
    for(const x of [-2.74,-1.0,1.0,2.74]){
      beam([x,2.246,s*1.509],[x,2.578,s*1.89],.064,.073,wood);
    }
    for(const z of [-1.35,1.35]){
      beam([2.837*s,2.27,z],[3.345*s,2.586,z],.071,.084,wood);
    }
    // Frame the balcony windows and step the roof ridge up at both ends.
    for(let j=-3;j<=3;j++)box(j*.855,3.247,s*1.183,.073,.974,.087,wood);
    box(2.122*s,4.822,0,.106,.237,.213,crest);
    beam([s*1.782,4.892,0],[s*2.241,4.998,0],.083,.099,crest);
  }
  box(0,3.721,0,5.37,.112,2.53,wood);
  roof(0,2.688,0,3.656,2.104,2.57,1.076,.255,.239);
  roof(0,3.783,0,3.48,1.953,2.04,0,.904,.346);

  // A shore landing links the west gallery to Gushan Road, passing behind
  // the roots. The timber bench faces out across the water.
  terrace(-9.965,-4.982,6.65,3.09,true);
  for(let j=0;j<4;j++){
    const top=floor-(j+1)*rise;
    // Leave the full lane and a landing between the last tread and kerb.
    box(-8.11,top/2-.04,-6.636-.225*j,2.25,top+.08,.231,stone[j]);
  }
  box(-10.34,floor+.006,-4.85,1.59,.026,1.22,'#524935');
  for(const s of [-1,1]){
    box(-10.34,floor+.063,-4.85+s*.64,1.765,.137,.094,stone[0]);
    box(-10.34+s*.832,floor+.063,-4.85,.096,.137,1.24,stone[3]);
  }
  const slats=['#75412a','#835137','#925e3f','#78462e'];
  for(let j=0;j<6;j++){
    box(-8.32,floor+.263,-4.278+.072*j,1.99,.043,.065,snow?cap:slats[j%4]);
    box(-8.32,floor+.352+.068*j,-4.295-.014*j,1.99,.061,.042,slats[(j+2)%4]);
  }
  const iron='#373a33';
  for(const x of [-9.149,-7.491]){
    box(x,floor+.22,-4.098,.071,.064,.491,iron);
    for(const s of [-1,1]){
      beam([x,floor,-4.09+s*.205],[x,floor+.224,-4.096+s*.118],.064,.057,iron);
      box(x,floor+.018,-4.09+s*.205,.101,.038,.107,iron);
    }
    beam([x,floor+.209,-4.31],[x,floor+.723,-4.424],.047,.056,iron);
    beam([x,floor+.287,-3.945],[x,floor+.453,-4.012],.039,.044,iron);
    box(x,floor+.461,-4.16,.072,.047,.341,iron);
  }
  // Yuebo Pavilion. Repeated fretwork under the eaves and around the
  // seated bays leaves a full opening to the west terrace.
  for(const x of [-6.057,-4.265]){
    for(const z of [-4.324,-3.023,-1.722,-.421])post(x,z,floor,1.763,.065);
    box(x,2.297,-2.373,.115,.15,4.46,wood);
    for(let bay=0;bay<3;bay++){
      const z=-3.6735+bay*1.301;
      for(const y of [2.068,2.195])box(x,y,z,.055,.039,1.3,wood);
      for(let i=-4;i<=4;i++){
        box(x,2.137,z+i*.137,.036,.148,.024,lacquer);
        box(x,2.146,z+i*.137+.037,.033,.024,.081,wood);
      }
      if(x> -5||bay===0)continue;
      box(x,.934,z,.276,.071,1.303,wood);
      for(const y of [.728,.876,1.02,1.178,1.279])box(x,y,z,.058,.048,1.3,lacquer);
      for(const y of [.8,1.096])for(let i=-3;i<=3;i++){
        box(x,y,z+i*.161,.036,.172,.03,wood);
        box(x,y,z+i*.161+.049,.041,.027,.104,wood);
      }
    }
  }
  for(const z of [-4.324,-.421]){
    box(-5.16,2.3,z,2.19,.129,.147,wood);
    box(-5.16,2.104,z,1.82,.046,.051,lacquer);
    for(let i=-6;i<=6;i++)box(-5.16+i*.132,2.177,z,.024,.139,.034,wood);
    for(const s of [-1,1])beam([-5.16+s*.89,1.846,z],[-5.16+s*.617,2.152,z],.059,.068,wood);
  }
  box(-6.16,2.153,-2.37,.079,.349,1.046,dark);
  roof(-5.16,2.398,-2.37,2.578,1.366,1.445,0,.683,.255,Math.PI/2);
  for(const x of [4.355,5.965])for(const z of [-4.61,-3.0])post(x,z,floor,1.972,.06);
  for(const s of [-1,1]){
    box(5.16,2.511,-3.805+s*.805,1.98,.156,.123,wood);
    box(5.16+s*.805,2.511,-3.805,.123,.156,1.98,wood);
  }
  box(5.16,.724,-3.805,.909,.172,.491,stone[1]);
  box(5.16,1.566,-3.805,.619,1.536,.217,'#454845');
  box(5.16,2.259,-3.805,.637,.191,.235,'#a7a69b');
  roof(5.16,2.583,-3.805,1.23,1.23,0,0,.785,.254);
  column(5.16,3.476,-3.805,.107,.225,crest);

  const roofs=new BufferGeometry();
  roofs.setAttribute('position',new Float32BufferAttribute(vertices,3));
  roofs.setAttribute('color',new Float32BufferAttribute(colors,3));
  roofs.computeVertexNormals();
  return {boxes,round,windows,bulbs,roofs};
}

export function courtTrees(season){
  const trees={limbs:[],broad:[],lance:[],veil:[],blossom:[],maple:[]};
  for(const [x,z,index] of [[-5.29,-5.838,0],[5.793,-5.89,0]]){
    plantShoreTree(trees,season,x,z,0,1,index,floor-.02);
  }
  maple(trees,season.name,-5.81,1.32,.68,771);
  maple(trees,season.name,-2.01,-4.962,.68,738);
  maple(trees,season.name,2.31,-4.97,.77,919);
  return trees;
}

// Low, spreading maples frame the stone bridge and the west terrace.
// The leaf stream is independent so bare branches keep their winter positions.
export function maple(trees,season,x,z,scale,seed,y=.61){
  const random=randomStream(seed),leaves=randomStream(seed+57);
  const tints={春:['#91b448','#acf073','#82b245'],夏:['#336c37','#709246','#567839'],
    秋:['#bd3a14','#e14b12','#c15b1a','#f79425','#ac2618']}[season];
  const step=(p,a,r,h)=>p.clone().add(new Vector3(Math.cos(a)*r,h,Math.sin(a)*r).multiplyScalar(scale));
  function limb(p,q,r){
    const diff=q.clone().sub(p),mid=p.clone().lerp(q,.5),w=scale*r;
    trees.limbs.push([mid.x,mid.y,mid.z,w,diff.length()+w*.56,w,'#49362a',
      -Math.atan2(Math.hypot(diff.x,diff.z),diff.y),Math.atan2(-diff.z,diff.x)]);
  }
  const root=new Vector3(x,y,z),base=step(root,1.71,.124,.74),fork=step(base,.51,.24,.596);
  limb(root,base,.145);limb(base,fork,.117);
  for(let i=0;i<8;i++){
    const a=i*2.4+random()*.4;
    const from=base.clone().lerp(fork,.38+random()*.62);
    const elbow=step(from,a,.27+random()*.52,.42+random()*.76);
    const tip=step(elbow,a+.17,.44+random()*.52,.24+random()*.76);
    limb(from,elbow,.067);limb(elbow,tip,.047);
    for(let j=0;j<7;j++){
      const origin=elbow.clone().lerp(tip,j/6),angle=a+(j%2?1:-1)*random()*1.57;
      const bud=step(origin,angle,.33+random()*.37,.18+random()*.41);
      limb(origin,bud,.023);
      for(const k of [-1,0,1]){
        const end=step(bud,angle+k,.21+random()*.27,random()*.37-.21);
        limb(bud,end,.011);
        if(!tints)continue;
        const size=scale*(.52+.49*leaves()),tint=tints[Math.floor(leaves()*tints.length)];
        trees.maple.push([end.x,end.y,end.z,size,size*.72,size,tint,0,angle+k]);
      }
    }
  }
}

// Warm bounced light is confined to the galleries, so the surrounding
// water stays cool and all the lit surfaces also appear in the mirror.
export function courtFinish(lights,glazing=false){
  return shader=>{
    shader.uniforms.courtLights=lights;
    shader.vertexShader='varying vec3 courtPosition;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      #ifdef USE_INSTANCING
        courtPosition=(instanceMatrix*vec4(position,1.)).xyz;
      #else
        courtPosition=position;
      #endif
    `);
    shader.fragmentShader='varying vec3 courtPosition;\nuniform float courtLights;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 courtP=courtPosition;
        vec2 s=courtP.xz+vec2(.71,.23)*courtP.y;
        float grit=fract(52.982*fract(dot(floor(s*132.),vec2(.06711,.00584))));
        diffuseColor.rgb*=mix(.28,1.,smoothstep(.02,.57,courtP.y))*(.854+.243*grit);
        if(courtP.x< -6.65){
          float shade=sin(s.x*4.7+cos(s.y*7.2))+cos(s.y*5.2+sin(s.x*21.5))+sin(27.*s.y)*.55;
          diffuseColor.rgb*=.56+.36*smoothstep(-.56,1.26,shade);
        }
      `).replace('#include <opaque_fragment>',`
        vec3 a=abs(courtP);
        vec3 lamp=vec3(min(abs(a.x-1.08),abs(a.x-2.69)),a.y-2.283,a.z-1.68);
        float pool=.206/(.054+dot(lamp,lamp));
        float edge=exp(-abs(a.z-4.67)*2.5)*smoothstep(.27,.65,a.y)*.29;
        float glow=(.245+pool+edge)*smoothstep(.19,.65,a.y);
        float panes=.89+.24*sin(5.3*courtP.x+1.73*courtP.z)+.107*cos(11.1*courtP.x);
        float underEaves=1.-.64*smoothstep(.2,.55,abs(a.y-3.18));
        outgoingLight+=courtLights*diffuseColor.rgb*vec3(1.,.545,.223)*${glazing?'(panes*1.68*underEaves)':'glow'};
        #include <opaque_fragment>
      `);
  };
}

export function leafFinish(lights){
  return shader=>{
    shader.uniforms.courtLights=lights;
    shader.fragmentShader='uniform float courtLights;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight+=courtLights*vec3(.43,.246,.13)*diffuseColor.rgb*(.7+.3*normal.y);
      #include <opaque_fragment>
    `);
  };
}
