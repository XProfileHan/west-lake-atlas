import {BufferGeometry,CanvasTexture,Color,Float32BufferAttribute,SRGBColorSpace} from 'three';
import {plantShoreTree} from './SuTrees.js';
import {parkEdge} from './data.js';

const pi=Math.PI,oak='#583329',red='#783d30',dark='#392521',gold='#b48a49';
const stone=['#a5a194','#99998e','#aead9e','#b8b3a7','#b5b1a3'];

export function inscriptionMap(title,blue=false,vertical=false,modern=false){
  const canvas=document.createElement('canvas');
  const glyph=120;
  canvas.width=vertical?142:56+glyph*title.length;
  canvas.height=vertical?title.length*glyph+44:174;
  const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
  const ground=ctx.createLinearGradient(0,0,0,h);
  ground.addColorStop(0,blue?'#132f5e':'#231714');
  ground.addColorStop(.65,blue?'#185796':'#543124');
  ground.addColorStop(1,blue?'#123569':'#291b17');
  ctx.fillStyle=ground;
  ctx.fillRect(0,0,w,h);
  ctx.strokeStyle=blue?'#ecbc58':'#af803f';
  for(const margin of [5,13]){
    ctx.lineWidth=margin===5?8:2;
    ctx.strokeRect(margin,margin,w-2*margin,h-2*margin);
  }
  ctx.font='bold 103px KaiTi,STKaiti,"Kaiti SC",serif';
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.shadowColor='#1a0d05';ctx.shadowOffsetY=4;ctx.shadowBlur=3;
  ctx.fillStyle=blue?'#ffdb77':'#f3d192';
  [...title].forEach((letter,i)=>ctx.fillText(letter,vertical?w/2:w/2+((title.length-1)/2-i)*glyph*(modern?-1:1),
    vertical?82+i*glyph:h/2+4));
  const map=new CanvasTexture(canvas);
  map.colorSpace=SRGBColorSpace;
  map.anisotropy=4;
  return map;
}

// Roof faces are swept from the ridge to the eave. A roof with no inner
// radius converges on the finial. A second ring makes the lower skirt.
function workshop(snow){
  const boxes=[],round=[],lamps=[],vertices=[],colors=[],color=new Color();
  const cap=snow?'#e2ebeb':'#575c5a';
  const box=(x,y,z,w,h,d,c,yaw=0)=>boxes.push([x,y,z,w,h,d,c,0,yaw]);
  const post=(x,y,z,r,h,c)=>round.push([x,y,z,r,h,r,c]);
  const beam=(a,b,w,h,c,items=boxes)=>{
    const [x,y,z]=a,dx=b[0]-x,dy=b[1]-y,dz=b[2]-z,l=Math.hypot(dx,dz);
    const rod=items===round,span=Math.hypot(l,dy)+.002;
    items.push([x+dx/2,y+dy/2,z+dz/2,rod?w:span,rod?span:h,rod?w:w,c,
      rod?-Math.atan2(l,dy):Math.atan2(dy,l),Math.atan2(-dz,dx)]);
  };
  const tri=(a,b,c,tint)=>{
    vertices.push(...a,...b,...c);
    color.set(tint);
    for(let k=0;k<3;k++)colors.push(color.r,color.g,color.b);
  };
  const shift=([x,y,z],h)=>[x,y+h,z];
  function roof(edges,y,rise,sweep){
    for(let i=0;i<edges.length;i++){
      const [x,z,u,v]=edges[i],[ex,ez,eu,ev]=edges[(i+1)%edges.length];
      const point=(f,t)=>{
        const a=x+(ex-x)*f,b=z+(ez-z)*f;
        const px=u+(eu-u)*f,pz=v+(ev-v)*f;
        const curl=sweep*(2*f-1)**6;
        return [px+(a-px)*t,y+rise*(1-t)**1.72+curl*t*t,pz+(b-pz)*t];
      };
      const n=Math.ceil(Math.hypot(ex-x,ez-z)/.098);
      for(let j=0;j<n;j++){
        const f=j/n,g=(j+1)/n;
        for(let k=0;k<6;k++){
          const a=point(f,k/6),b=point(g,k/6),c=point(g,(k+1)/6),d=point(f,(k+1)/6);
          const tint=snow?'#d3dcde':['#394042','#363d3e','#414745','#303837'][(k+j*3)%4];
          tri(a,d,c,tint);tri(a,c,b,tint);
          beam(a,d,j?.019:.043,0,cap,round);
          if(!j)beam(shift(a,.052),shift(d,.052),.066,.072,cap);
          if(k===5){
            beam(c,d,.06,.067,cap);
            beam(shift(c,-.061),shift(d,-.061),.074,.075,oak);
            beam(shift(c,-.103),shift(d,-.103),.018,.014,'#ffda90',lamps);
            beam(shift(point(f,.46),-.135),shift(d,-.084),.041,.048,j%2?oak:red);
          }
        }
      }
      const tip=point(0,1);
      const [prevX,prevZ]=edges[(i+edges.length-1)%edges.length];
      const dx=2*x-ex-prevX,dz=2*z-ez-prevZ;
      const length=Math.hypot(dx,dz);
      let prev=tip;
      for(let k=1;k<=4;k++){
        const next=[x+.036*k*dx/length,tip[1]+k*(.029+.006*k),z+.036*k*dz/length];
        beam(prev,next,.106-.018*k,.103-.015*k,cap);
        prev=next;
      }
    }
  }
  function bracket(x,y,z,a){
    for(let k=0;k<3;k++){
      const w=.166+.087*k;
      box(x,y+k*.056,z,w,.056,.12,k===1?red:oak,a);
      box(x,y+.029+k*.056,z,.104,.048,w,k===1?oak:red,a);
    }
    box(x,y-.04,z,.153,.038,.16,dark,a);
  }
  function finish(){
    const surfaces=new BufferGeometry();
    surfaces.setAttribute('position',new Float32BufferAttribute(vertices,3));
    surfaces.setAttribute('color',new Float32BufferAttribute(colors,3));
    surfaces.computeVertexNormals();
    return {boxes,round,lamps,surfaces};
  }
  return {box,beam,post,roof,tri,bracket,cap,lamps,finish};
}

export function jixianModel(snow){
  const {box,beam,post,roof,tri,bracket,cap,lamps,finish}=workshop(snow);
  // The nearest pair of columns straddles the straight unrailed path.
  const hex=(i,r,y)=>[Math.sin((i+.5)*pi/3)*r,y,Math.cos((i+.5)*pi/3)*r];
  const floor=.159,radius=1.57;
  for(let i=0;i<6;i++){
    const a=i*pi/3,b=(i+1)*pi/3;
    const [x,,z]=hex(i,1.29,0),[nx,,nz]=hex(i+1,1.29,0);
    const span=(t,y,r=1.29)=>hex(i+t,r,y);
    const side=(f,y)=>[x+(nx-x)*f,y,z+(nz-z)*f];
    const p=span(0,floor,radius),q=span(1,floor,radius);
    tri([0,floor,0],p,q,snow?'#e3ecee':stone[i%5]);
    beam([0,floor,0],p,.009,.003,'#636257');
    beam(span(0,-.095,radius),span(1,-.095,radius),.16,.43,'#565648');
    for(let j=0;j<4;j++){
      const onEdge=t=>[p[0]+(q[0]-p[0])*t,.114,p[2]+(q[2]-p[2])*t];
      beam(onEdge(j/4+.002),onEdge((j+1)/4-.002),.19,.108,snow?'#e7eded':stone[(i+j)%5]);
    }
    post(x,1.158,z,.071,2.01,oak);
    for(const [h,r,dy] of [[.052,.129,.088],[.118,.108,.051],[.157,.086,.041]])
      post(x,floor+h,z,r,dy,'#858173');
    bracket(x,1.965,z,(i+.5)*pi/3);
    if(i!==5){
      for(const [y,w,h] of [[.483,.23,.052],[.72,.061,.049],[.78,.078,.039]]){
        beam(side(0,y),side(1,y),w,h,y>.7?red:oak);
      }
      for(let j=1;j<=7;j++){
        beam(side(j/8,.495),side(j/8,.727),.023,.034,oak);
        if(j%2)beam(side(j/8,.165),side(j/8,.46),.051,.06,oak);
      }
    }
    for(const [y,r,w,h] of [[2.071,1.29,.125,.157],[1.882,1.29,.065,.041],[2.217,1.26,.112,.102],
      [2.618,.91,.133,.092],[2.978,.91,.128,.146]])beam(span(0,y,r),span(1,y,r),w,h,oak);
    for(let j=0;j<7;j++){
      const f=(j+.5)/7;
      beam(side(f,1.89),side(f,2.04),.029,.032,red);
      beam(side(f,1.951),side(f+.062,1.951),.025,.021,red);
      const on=[Math.sin(a+pi/6)*.91,Math.cos(a+pi/6)*.91];
      const off=[Math.sin(b+pi/6)*.91,Math.cos(b+pi/6)*.91];
      post(on[0]+(off[0]-on[0])*f,2.79,on[1]+(off[1]-on[1])*f,.019,.3,oak);
    }
    const [hx,,hz]=span(0,0,.91);
    post(hx,2.72,hz,.057,.74,red);
    bracket(hx,2.909,hz,a+pi/6);
    beam(span(0,1.97,1.28),span(0,2.28,1.78),.077,.085,red);
    beam(span(0,2.027,1.3),span(1,2.027,1.3),.024,.019,'#ffcf76',lamps);
  }
  for(const [y,r,w,h,sweep] of [[2.17,1.99,.85,.494,.294],[3.076,1.553,0,.899,.318]]){
    roof(Array.from({length:6},(_,i)=>{
      const [x,,z]=hex(i,r,0);
      return [x,z,x*w/r,z*w/r];
    }),y,h,sweep);
  }
  for(const [y,r,h] of [[3.981,.143,.102],[4.059,.079,.094],[4.141,.111,.096],[4.241,.053,.137],[4.344,.07,.08],[4.412,.022,.074]])
    post(0,y,0,r,h,cap);
  box(0,1.993,1.21,.968,.372,.074,dark);
  for(const sign of [-1,1])box(sign*.645,1.18,1.198,.12,1.285,.045,dark);
  // Each slab meets the next, including the last stone at the bank.
  const start=radius*Math.cos(pi/6)+.08,end=5.115;
  for(let j=0;j<12;j++){
    const t=j/12,b=(j+1)/12;
    const edge=f=>[0,.166-.134*f*f*(3-2*f),start+f*(end-start)];
    const a=edge(t),c=edge(b);
    beam([0,a[1]-.129,a[2]],[0,c[1]-.129,c[2]],1.075,.224,'#605f51');
    for(const s of [-1,1]){
      const u=s*.277;
      beam([u,a[1]-.034,a[2]+.003],[u,c[1]-.034,c[2]-.003],.548,.068,snow?'#dce5e8':stone[(j*3+s+5)%5]);
    }
  }
  return finish();
}

export function guanghuaModel(snow){
  const {box,beam,tri,roof,bracket,cap,finish}=workshop(snow);
  const w=3.57,columns=[-2.552,-1.101,1.101,2.552];
  for(let row=0;row<6;row++){
    for(let k=0;k<21;k++){
      const h=row===5?.048:.084;
      box((k-10)*.425,h-.116,row*.37-1.04,.421,.232,.367,snow?'#e5edef':stone[(row+2*k)%5]);
    }
  }
  // Narrow the landing to the garden path, taking the last courses down
  // to its surface. Leave the street and its yellow line uninterrupted.
  const course=(i,u)=>{
    const v=2.756+i*.289;
    const w=parkEdge(v);
    return [Math.min(w,Math.max(-w,u))-.026*i/8,.057-.017*i/8,v];
  };
  for(let i=0;i<8;i++){
    for(let j=-5;j<=5;j++){
      const a=course(i,(j-.5)*.423),b=course(i,(j+.5)*.423);
      if(b[0]<=a[0])continue;
      const c=course(i+1,(j+.5)*.423),d=course(i+1,(j-.5)*.423);
      const tint=snow?'#dae5e9':stone[(i+5+j)%5];
      tri(a,d,b,tint);
      if(c[0]>d[0])tri(b,d,c,tint);
      beam(a,b,.006,.003,'#747168');
    }
    for(const side of [-1,1]){
      const a=course(i,3*side),b=course(i+1,3*side);
      beam(a,b,.083,.104,snow?cap:'#aaa89c');
    }
  }
  for(const x of columns){
    const top=Math.abs(x)<2?3.116:2.395;
    for(const [y,d,h,tint] of [[.151,.435,.138,'#575c54'],[.254,.386,.07,'#777d71'],[.594,.332,.64,'#868a79'],
       [.951,.363,.078,'#757d6d'],[1.013,.404,.058,'#a7aa93']])box(x,y,0,d,h,d,tint);
    box(x,(top+1.03)*.5,0,.218,top-1.03,.226,red);
    for(const y of [1.067,top-.38,top-.113])box(x,y,0,.236,.039,.247,oak);
    bracket(x,top-.21,0,0);
  }
  for(const [x,half,level] of [[0,2.019,3.142],[-2.236,w-2.236,2.412],[2.236,w-2.236,2.412]]){
    const ridge=half-.534,crest=level+.4;
    roof([[x-half,-.567,x-ridge,0],[x+half,-.567,x+ridge,0],
      [x+half,.567,x+ridge,0],[x-half,.567,x-ridge,0]],level,.352,.223);
    box(x,crest,0,2*ridge,.09,.145,cap);
    box(x,crest+.191,0,2*ridge+.06,.066,.133,cap);
    for(let j=-2;j<=2;j++){
      box(x+j*(ridge-.057)/2,crest+.104,0,j%2===0?.143:.069,.182,.128,cap);
    }
    for(let i=-8;i<=8;i++){
      const u=x+i*ridge/9;
      for(const s of [-1,1])beam([u-.058,crest+.104-.062*s,0],[u+.058,crest+.104+.062*s,0],.039,.018,'#646762');
    }
    const beamHalf=x===0?1.14:.724,cx=x===0?0:Math.sign(x)*1.825;
    for(const y of [level-.082,level-.381]){
      box(cx,y,0,beamHalf*2,.135,.191,red);
      box(cx,y-.066,.104,beamHalf*2,.019,.021,gold);
    }
    for(let j=-2;j<=2;j++)bracket(cx+j*beamHalf*.42,level-.24,0,0);
    for(const sign of [-1,1]){
      beam([cx+sign*beamHalf,level-.661,0],[cx+sign*(beamHalf-.283),level-.393,0],.104,.099,oak);
    }
  }
  box(0,2.514,0,2.134,.389,.118,red);
  box(0,2.508,0,1.308,.553,.265,dark);
  for(const sign of [-1,1])for(let i=0;i<4;i++)
    box(sign*(.698+i*.083),2.486,.067,.063,.063,.018,gold);
  return finish();
}

export function archWillows(season){
  const trees={limbs:[],lance:[],veil:[],broad:[],blossom:[]};
  for(const s of [-1,1])plantShoreTree(trees,season,s*4.68,.68,s*.52,-.8,0,.035,true);
  return trees;
}
