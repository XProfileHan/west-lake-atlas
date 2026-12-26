import { BufferGeometry, CanvasTexture, CatmullRomCurve3, Color, Float32BufferAttribute, SRGBColorSpace, Vector3 } from 'three';
import { springSite } from './bridges.js';
import { plantShoreTree } from './SuTrees.js';

// Front faces the causeway (+Z), the lake lies beyond the pavilion.
// All dimensions use the same units as the neighbouring stone bridges.
const deck=1.145;
export const tablet={width:.94,height:2.24,depth:.32,bottom:deck+.18};

export function steleFace(inscription='蘓隄春晓'){
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=1220;
  const ctx=canvas.getContext('2d');
  const wash=ctx.createLinearGradient(0,0,0,1220);
  for(const [p,c] of [[0,'#756f63'],[.23,'#aaa99d'],[.47,'#c4c1b6'],[.9,'#b9b9ae'],[1,'#7f8174']])wash.addColorStop(p,c);
  ctx.fillStyle=wash;
  ctx.fillRect(0,0,512,1220);
  // Shallow relief on the stone crown, with a recessed cartouche underneath.
  function incise(path){
    ctx.lineWidth=5;
    ctx.strokeStyle='#534e43aa';ctx.stroke(path);
    ctx.save();ctx.translate(1,4);ctx.strokeStyle='#e9dfc28c';ctx.stroke(path);ctx.restore();
  }
  for(const s of [-1,1]){
    ctx.save();
    ctx.translate(256,0);ctx.scale(s,1);
    for(const [x,y,r] of [[49,61,49],[146,71,66],[208,128,39],[117,164,46],[36,157,27]]){
      const curl=new Path2D();
      for(let j=0;j<=48;j++){
        const a=j*.21,d=r*(1-j/55);
        curl.lineTo(x+d*Math.cos(a),y+d*Math.sin(a));
      }
      incise(curl);
    }
    ctx.restore();
  }
  const border=new Path2D();
  border.roundRect(15,12,482,201,20);
  border.rect(15,228,482,978);
  incise(border);
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.strokeStyle='#8b362b';ctx.lineWidth=5;ctx.strokeRect(233,259,46,46);
  ctx.fillStyle='#8b362b';ctx.font='36px serif';ctx.fillText('御',256,283);
  ctx.font='bold 182px KaiTi,STKaiti,"Kaiti SC",FangSong,serif';
  // The Su inscription uses the variant 蘓 and the left-ear radical in 隄.
  for(const [i,char] of [...inscription].entries()){
    ctx.save();ctx.translate(254+[4,-7,3,-1][i],402+193*i);ctx.rotate([-.06,.035,-.05,.025][i]);
    ctx.fillStyle='#efe3bf';ctx.fillText(char,2,3);
    ctx.fillStyle='#752e23';ctx.fillText(char,0,0);
    ctx.fillStyle='#a33822';ctx.fillText(char,0,-3);
    ctx.restore();
  }
  const img=ctx.getImageData(0,0,512,1220);
  let seed=335;
  for(let i=0;i<img.data.length;i+=4){
    const x=i/4%512,y=Math.floor(i/2048);
    seed=Math.imul(seed,1664525)+1013904223>>>0;
    const patina=22*(seed/4294967296-.5)+5*Math.sin(x*.036+Math.sin(y*.013)*3)*Math.cos(y*.07+x*.023);
    for(let k=0;k<3;k++)img.data[i+k]+=patina;
  }
  ctx.putImageData(img,0,0);
  const map=new CanvasTexture(canvas);
  map.anisotropy=4;
  map.colorSpace=SRGBColorSpace;
  return map;
}

export function pavilion(snow){
  const box=[],round=[],vertices=[],colors=[];
  const timber='#493732',dark='#382c25',trim='#7d5945',brass='#ae935b';
  const rock=['#ada898','#afa89e','#b7b2a3','#ada897','#a7a595'];
  const tile=snow?'#e2e8e9':'#4b5354',cap=snow?'#eff4f3':'#737877';
  const paving=snow?'#dce1e1':'#b9b4a6';
  const block=(x,y,z,w,h,d,c)=>box.push([x,y,z,w,h,d,c]);
  const column=(x,y,z,r,h,c)=>round.push([x,y,z,r,h,r,c]);
  function beam(a,b,w,h,c,items=box){
    const [x,y,z]=a,[u,v,t]=b,dx=u-x,dy=v-y,dz=t-z;
    items.push([(u+x)/2,(v+y)/2,(t+z)/2,w,Math.hypot(dx,dy,dz)+.009,h,c,
      -Math.atan2(Math.hypot(dx,dz),dy),Math.atan2(-dz,dx)]);
  }

  // Masonry continues down to the same waterline as the Su embankment.
  const half=springSite.halfWidth;
  block(0,.28,-.26,half*2-.05,1.23,3.59,'#555446');
  for(let i=0;i<5;i++){
    const y=.11+.173*i;
    for(let j=0;j<9;j++){
      const w=2*half/9;
      block((j-4)*w,y,-2.06,w-.007,.17,.11,rock[(j*3+i)%5]);
    }
    for(const s of [-1,1])for(let j=0;j<5;j++)
      block(s*(half-.03),y,-1.77+j*.61,.11,.17,.605,rock[(i*2+j)%5]);
  }
  for(let i=0;i<9;i++)for(let j=0;j<7;j++){
    block((i-4)*half*2/9,.929,-1.84+j*.55,half*2/9-.005,.091,.546,
      snow?paving:rock[(i+3*j)%5]);
  }
  block(0,1.015,0,3.12,.083,2.97,'#7e7a70');
  block(0,1.026,1.61,1.4,.108,.34,paving);
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)
    block(i*.64,deck-.048,j*.61,.636,.096,.607,Math.abs(i)+Math.abs(j)>2?paving:'#a39e90');

  block(0,deck+.04,0,1.29,.08,.68,'#787568');
  block(0,deck+.12,0,1.17,.08,.54,'#999687');
  block(0,deck+.17,0,1.14,.05,.56,'#b6b1a0');
  const {width,height,depth,bottom}=tablet;
  block(0,bottom+height/2,0,width,height,depth,'#98968c');
  block(0,bottom+height+.019,0,width+.02,.038,depth+.02,'#75756c');
  // The low octagonal brass fence is independent of the outer columns.
  for(let j=0;j<8;j++){
    const corner=(k,h)=>[1.08*Math.sin((k+.5)*Math.PI/4),deck+h,.81*Math.cos((k+.5)*Math.PI/4)];
    const [x,,z]=corner(j,0);
    column(x,deck+.28,z,.02,.56,brass);
    column(x,deck+.57,z,.027,.041,brass);
    for(const h of [.085,.41,.49])beam(corner(j,h),corner(j+1,h),.022,.024,brass);
    const [u,,v]=corner(j+1,0);
    block((x+u)/2,deck+.25,(z+v)/2,.02,.33,.02,brass);
  }
  for(const x of [-1.2,1.2])for(const z of [-1.2,1.2]){
    block(x,deck+.048,z,.34,.096,.34,'#8b867a');
    column(x,deck+.143,z,.16,.094,'#aaa696');
    column(x,deck+.209,z,.139,.054,'#6a5c4e');
    block(x,2.565,z,.181,2.46,.181,timber);
    for(const [y,w,h,c] of [[1.432,.196,.042,trim],[3.61,.223,.076,dark],[3.77,.31,.1,trim],[3.88,.39,.128,timber]])
      block(x,y,z,w,h,w,c);
  }
  for(let face=0;face<4;face++){
    const a=face*Math.PI/2,c=Math.cos(a),s=Math.sin(a);
    const pt=(x,y,z)=>[x*c+z*s,y,z*c-x*s];
    const bar=(x,y,w,h,d,tint,z=1.2)=>box.push([...pt(x,y,z),w,h,d,tint,0,a]);
    bar(0,3.74,2.98,.179,.207,timber);
    bar(0,3.85,3.1,.033,.225,trim);
    bar(0,3.94,3.34,.131,.173,dark,1.48);
    // Open fretwork under each lintel; keep the sightline to the stone clear.
    bar(0,3.52,2.34,.031,.049,timber);
    for(let j=-5;j<=5;j++)bar(j*.2,3.586,.024,.137,.044,timber);
    for(const side of [-1,1]){
      bar(side*.894,3.345,.51,.029,.047,timber);
      for(let k=0;k<3;k++){
        const x=side*(.66+.155*k);
        bar(x,3.43,.028,.176,.045,timber);
        bar(x+side*.079,3.421,.14,.023,.04,timber);
      }
      beam(pt(side*1.2,3.68,1.2),pt(side*1.75,4.04,1.2),.088,.11,timber);
    }

    // Concave slopes, upswept hips, separate courses of roll tiles and rafter tails.
    const roof=(u,v)=>pt(2*u*v,5.48-2.18*v+.79*v*v+.37*u**4*v**3,2*v);
    const tri=(p,q,r,tint)=>{
      vertices.push(...p,...q,...r);
      const col=new Color(tint);
      for(let k=0;k<3;k++)colors.push(col.r,col.g,col.b);
    };
    const runs=24;
    for(let i=0;i<runs;i++){
      const u=2*i/runs-1,d=2/runs;
      for(let j=0;j<10;j++){
        const v=j*.1;
        const p=roof(u,v),q=roof(u+d,v),r=roof(u+d,v+.1),t=roof(u,v+.1);
        const tint=snow?tile:['#454948','#545652','#404649','#51595a'][(i+3*j)%4];
        tri(p,r,q,tint);tri(p,t,r,tint);
        const radius=.016+.025*v;
        beam(p,t,radius,radius,cap,round);
        if(i===0)for(const [dy,w,color] of [[.065,.112,tile],[.146,.048,cap]]){
          beam([p[0],p[1]+dy,p[2]],[t[0],t[1]+dy,t[2]],w,w,color);
        }
      }
      const edge=roof(u,1),next=roof(u+d,1);
      const lower=(p,h)=>[p[0],p[1]-h,p[2]];
      beam(lower(edge,.079),lower(next,.079),.088,.123,timber);
      beam(lower(edge,.012),lower(next,.012),.103,.045,tile);
      beam(lower(roof(u,.57),.16),lower(roof(u,.99),.128),.061,.085,trim);
      beam(lower(edge,.015),lower(roof(u,1.019),.015),.05,.05,cap,round);
    }
    for(let j=0;j<6;j++){
      const tail=t=>pt(-1.87-.23*t,4.5+.12*t+.23*t*t,1.87+.23*t);
      beam(tail(j/6),tail((j+1)/6),.119-.01*j,.12-.008*j,tile);
    }
  }
  for(const [y,r,h,c] of [[5.535,.25,.13,tile],[5.635,.19,.095,cap],[5.74,.127,.13,tile],
    [5.832,.16,.07,cap],[5.93,.102,.13,tile],[6.032,.056,.087,cap]])column(0,y,0,r,h,c);
  const roof=new BufferGeometry();
  roof.setAttribute('position',new Float32BufferAttribute(vertices,3));
  roof.setAttribute('color',new Float32BufferAttribute(colors,3));
  roof.computeVertexNormals();
  return {box,round,roof};
}

// The trees that frame the stele have fixed trunks. Grow the crown on a
// separate random stream so that switching seasons preserves each branch.
export function springGarden(season){
  const trees={limbs:[],veil:[],lance:[],broad:[],blossom:[]};
  const winter=season.name==='冬',spring=season.name==='春',fall=season.name==='秋';
  let seed=326,leafSeed=219;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const leaves=()=>((leafSeed=Math.imul(leafSeed,1664525)+1013904223>>>0)/4294967296);
  const tint=colors=>colors[Math.floor(colors.length*leaves())];
  const peach=spring?['#f895aa','#ffb9c0','#f8d5cf','#f7889b','#ffe2db']:
    fall?['#c0542c','#ea923b','#c46f35']:['#527835','#487039','#729234'];
  const willow=spring?['#bad65b','#9cca54','#91b44c','#a0c345']:
    fall?['#c59740','#ceab54','#9b993d']:['#698c39','#478241','#5b8d3c'];
  const grow=(p,a,r,h)=>p.clone().add(new Vector3(Math.cos(a)*r,h,Math.sin(a)*r));
  function limb(p,q,r){
    const v=q.clone().sub(p),m=p.clone().lerp(q,.5);
    trees.limbs.push([m.x,m.y,m.z,r,v.length()+r*.48,r,r>.048?'#493b30':'#59422e',
      -Math.atan2(Math.hypot(v.x,v.z),v.y),Math.atan2(-v.z,v.x)]);
  }
  function trunk(points){
    const curve=new CatmullRomCurve3(points.map(p=>new Vector3(...p)));
    const path=curve.getPoints((points.length-1)*6);
    for(let i=1;i<path.length;i++){
      const j=Math.floor((i-1)/6),f=(i-1)/6-j;
      const radius=points[j][3]*(1-f)+(points[j+1][3]??.066)*f;
      limb(path[i-1],path[i],radius*(.86+.38*Math.exp(-i*.68)));
    }
    return curve;
  }
  function cluster(kind,p,d,h,c){
    trees[kind].push([p.x,p.y,p.z,d,h,d,c,0,leaves()*6.28]);
  }
  function crown(points,weeping){
    const curve=trunk(points);
    for(let j=0;j<8;j++){
      const dir=j*2.4+random()*.35;
      const base=curve.getPoint(.75+j/28);
      const knee=grow(base,dir,.42+random()*.45,random()*.56);
      const tip=grow(knee,dir+random()-.5,.34+random()*.47,.13+random()*.61);
      limb(base,knee,weeping?.071:.052);
      limb(knee,tip,weeping?.048:.032);
      for(let k=0;k<7;k++){
        const from=knee.clone().lerp(tip,k/6);
        const a=dir+(random()-.5)*3.8;
        const bud=grow(from,a,.17+random()*.43,.09+random()*.42);
        const top=grow(bud,a+random()-.5,.15+random()*.27,(weeping?-.16:.05)+random()*.43);
        limb(from,bud,.018);
        limb(bud,top,.009);
        if(winter)continue;
        if(weeping){
          const color=tint(willow);
          cluster('lance',bud,.54,.48,color);
          const depth=Math.min(top.y-1.16,.65+leaves()*2.4);
          cluster('veil',top,.75+leaves()*.46,depth,color);
          if(leaves()<.53)cluster('veil',bud,.87,depth*.79,tint(willow));
        }else{
          const size=spring?.42:.74;
          for(const origin of [bud,top]){
            const d=size*(.64+leaves()*.71);
            cluster(spring?'blossom':'broad',origin,d,d*.79,tint(peach));
          }
          if(spring&&leaves()<.4)cluster('lance',from,.33,.31,tint(willow));
        }
      }
    }
  }
  // Crooked low peach boughs, then taller willow crowns turning towards the water.
  crown([[-3.33,.92,1.97,.18],[-3.48,1.61,1.88,.14],[-3.16,2.05,1.8,.12],
    [-3.28,2.48,1.55,.09],[-3.05,2.92,1.28]],false);
  crown([[3.74,.92,1.89,.21],[3.5,1.71,1.85,.17],[3.75,2.3,1.8,.14],
    [3.51,3.36,1.52,.12],[3.19,3.87,1.09]],true);
  crown([[-4.55,.92,4.72,.16],[-4.72,1.71,4.83,.14],[-4.46,2.12,4.89,.12],
    [-4.91,3.66,4.72,.094],[-4.98,4.47,4.8]],true);
  crown([[1.82,.93,4.58,.15],[1.99,1.42,4.61,.14],[1.78,2.07,4.78,.106],
    [2.09,2.61,4.69,.079],[1.75,2.92,4.47]],false);
  plantShoreTree(trees,season,5.49,4.68,0,1,0);
  return trees;
}

// Local coordinates keep dappled shadows and contact shade attached to the
// masonry even when the scene is inverted to draw its reflection.
export function gardenFinish(shader){
  shader.vertexShader='varying vec3 gardenPos;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    gardenPos=(instanceMatrix*vec4(position,1.)).xyz;
  `);
  shader.fragmentShader='varying vec3 gardenPos;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 p=gardenPos;
    vec2 uv=p.xz+vec2(.45,.73)*p.y;
    float grain=fract(52.982*fract(dot(floor(uv*124.),vec2(.06711,.00584))));
    float shade=sin(uv.x*5.+sin(uv.y*9.))+.7*cos(uv.y*8.-uv.x*3.)
      +.47*sin(23.*uv.x+sin(uv.y*22.))+.35*cos(uv.y*42.-uv.x*27.);
    float pattern=smoothstep(-.86,.86,shade+grain*.4);
    float exposed=smoothstep(1.32,2.73,length(p.xz));
    diffuseColor.rgb*=(.85+.25*grain)*mix(1.,.58+.47*pattern,exposed);
    if(p.y<1.16){
      float column=length(abs(p.xz)-vec2(1.2));
      float base=length(max(abs(p.xz)-vec2(.6,.28),vec2(0.)));
      float contact=smoothstep(.12,.36,column)*smoothstep(0.,.28,base);
      diffuseColor.rgb*=mix(.65,1.,exposed)*(.48+.52*contact)*(.25+.75*smoothstep(.06,.78,p.y));
    }else if(exposed<.97){
      float lintel=smoothstep(2.69,3.93,p.y)*(1.-smoothstep(3.95,4.22,p.y));
      diffuseColor.rgb*=1.-.53*lintel;
    }
  `);
}
