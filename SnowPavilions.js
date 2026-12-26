import {BufferGeometry,CanvasTexture,Color,Float32BufferAttribute,SRGBColorSpace} from 'three';
import { randomStream } from './Groves.js';

// The six-sided stele pavilion is the origin. +Z looks across Beili Lake,
// -X follows the shore past the open gallery to the waterside hall.
export const inscription={width:.586,height:1.408,depth:.233,bottom:.708};
export const hall={x:-5.93,z:.726};
const planters=[[-6.98,.2,-1.65,3.72,-.37],[.976,.2,-2.57,3.21,.34]];

export function hallBoard(){
  const canvas=document.createElement('canvas');
  canvas.width=640;canvas.height=150;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#202620';ctx.fillRect(0,0,640,150);
  ctx.strokeStyle='#b08b51';ctx.lineWidth=5;ctx.strokeRect(5,5,630,140);
  ctx.fillStyle='#f1ce86';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='bold 119px KaiTi,STKaiti,"Kaiti SC",serif';
  for(const [i,c] of [...'雲水光中'].entries())ctx.fillText(c,538-i*146,79);
  const map=new CanvasTexture(canvas);
  map.colorSpace=SRGBColorSpace;map.anisotropy=4;
  return map;
}

export function snowPavilions(snow){
  const boxes=[],round=[],lights=[],vertices=[],colors=[];
  const wood='#59372c',deep='#392a26',trim='#85573c',gold='#bd9353';
  const tile='#3b4241',hip='#555855',frost=snow?'#e0e8ee':'#a6a597';
  const stones=['#8d8a81','#9a988d','#a6a496','#8f9086','#aeaa9b'];
  const box=(x,y,z,w,h,d,c,items=boxes)=>items.push([x,y,z,w,h,d,c]);
  const post=(x,y,z,r,h,c)=>round.push([x,y,z,r,h,r,c]);
  function beam([x,y,z],[u,v,t],w,d,c,items=boxes){
    const dx=u-x,dy=v-y,dz=t-z;
    items.push([(x+u)/2,(y+v)/2,(z+t)/2,w,Math.hypot(dx,dy,dz)+.003,d,c,
      -Math.atan2(Math.hypot(dx,dz),dy),Math.atan2(-dz,dx)]);
  }
  function triangle(a,b,c,tint){
    vertices.push(...a,...b,...c);
    const col=new Color(tint);
    for(let j=0;j<3;j++)colors.push(col.r,col.g,col.b);
  }
  // Tiled facets with a raised hip at every outside corner. The circular
  // ends of the tile rolls project beyond the dark timber fascia.
  function facet(eave,ridge,runs,kick){
    function at(u,v,dy=0){
      const [x,y,z]=eave(u),[a,h,b]=ridge(u);
      // Tile noses extend past v=1. Continue the upturn beyond the eave,
      // but stop the fractional falloff where the slope levels out.
      const slope=Math.max(0,1-v)**1.74;
      return [a+(x-a)*v,y+(h-y)*slope+kick*(2*u-1)**6*v**3+dy,b+(z-b)*v];
    }
    for(let i=0;i<runs;i++){
      const u=i/runs,f=(i+1)/runs;
      for(let j=0;j<8;j++){
        const v=j/8,t=(j+1)/8,p=at(u,v),q=at(f,v),r=at(f,t),s=at(u,t);
        const tint=snow?['#e4edf3','#e8eff4','#e2ecf2'][i%3]:[tile,'#464b49','#4d5150'][i%3];
        if(j||p[0]!==q[0]||p[2]!==q[2])triangle(p,q,r,tint);
        triangle(p,r,s,tint);
        const w=.016+v*.01;
        if(!snow)beam(p,s,w,w,hip,round);
        if(i===0){
          beam(at(0,v,.042),at(0,t,.042),.091,.088,hip);
          beam(at(0,v,.094),at(0,t,.094),.046,.054,snow?frost:'#747566');
        }
      }
      beam(at(u,1,-.07),at(f,1,-.07),.104,.103,deep);
      beam(at(u,1,-.018),at(f,1,-.018),.06,.054,tile);
      beam(at(u,.69,-.115),at(u,1,-.105),.047,.06,trim);
      beam(at(u,.985),at(u,1.019),.033,.033,tile,round);
    }
    beam(at(0,.925,.075),at(0,1.048,.16),.078,.073,hip);
  }

  function terrace(x,z,w,d,y){
    box(x,y/2-.145,z,w-.066,y+.23,d-.062,'#514f48');
    const n=Math.ceil(w/.55),m=Math.ceil(d/.47);
    for(let i=0;i<n;i++){
      const a=x+w*((i+.5)/n-.5);
      for(let j=0;j<m;j++){
        const b=z+d*((j+.5)/m-.5);
        const covered=Math.abs(a-hall.x)<1.9&&Math.abs(b-hall.z)<1.28||Math.hypot(a,b)<1;
        box(a,y-.032,b,w/n-.006,.064,d/m-.006,snow&&!covered?frost:stones[(i+2*j)%5]);
      }
      for(let j=0;j<3;j++)box(a,y-.133-j*.14,z+d/2-.018,w/n-.005,.133,.083,stones[(i+j)%5]);
    }
  }
  terrace(-.975,.24,4.97,2.44,.445);
  terrace(hall.x,.6,4.94,3.16,.536);
  // Paved verge between the water court and the curved street. Taper its
  // landward edge at the bend instead of projecting the path into the lake.
  for(let i=0;i<20;i++){
    const x=1.25-i*.497;
    const depth=2.76-.108*i;
    for(let j=0;j<3;j++)box(x,.014,-.974-depth*(j+.5)/3,.493,.116,depth/3-.005,
      snow?frost:stones[(i+j)%5]);
  }
  // Wrap the tree bed and stone revetment around the bend west of the hall.
  const bank=[[-8.37,-.96,2.17],[-9.38,.13,2.33],[-10.1,.94,2.85],
    [-10.82,2.19,3.72],[-11.51,3.31,4.65],[-14.2,6.57,7.74],[-15.66,8.36,9.27]];
  for(let i=1;i<bank.length;i++){
    const [x0,b0,e0]=bank[i-1],[x1,b1,e1]=bank[i];
    const near=[x0,.185,b0],far=[x1,.185,b1],end=[x1,.185,e1],start=[x0,.185,e0];
    const turf=snow?'#e4edf3':'#747c46';
    triangle(near,start,end,turf);
    triangle(near,end,far,turf);
    for(const [a,b] of [[start,end],[near,far],[far,end]]){
      const low=([x,,z])=>[x,-.086,z];
      triangle(a,b,low(a),stones[0]);
      triangle(low(a),b,low(b),stones[3]);
    }
    const n=Math.ceil(Math.hypot(e1-e0,x1-x0)/.58);
    const at=(j,y)=>[x0+(x1-x0)*j/n,y,e0+(e1-e0)*j/n];
    for(let k=0;k<n;k++){
      beam(at(k,.06),at(k+1,.06),.22,.137,stones[k%5]);
      beam(at(k,.173),at(k+1,.173),.084,.175,frost);
    }
  }
  for(const [x,,z] of planters){
    box(x,.129,z,1.04,.146,1.035,stones[0]);
    box(x,.2,z,.96,.037,.95,snow?frost:'#707640');
  }
  // Steps to the pavement on Beishan Street, and to the gallery.
  for(let i=0;i<3;i++)box(-2.21,.282-.093*i,-1.066-i*.163,1.92,.144,.167,frost);
  for(let i=0;i<4;i++)box(hall.x,.357-.092*i,-1.066-i*.163,1.36,.155,.167,frost);
  box(-3.375,.442,.31,.186,.101,1.89,frost);
  function pillar(x,z,y,top,r){
    box(x,y+.044,z,r*2.75,.088,r*2.75,stones[2]);
    post(x,y+.122,z,r*1.24,.072,'#797468');
    post(x,(top+y+.14)*.5,z,r,top-y-.14,wood);
    post(x,top-.144,z,r*1.1,.037,trim);
    box(x,top-.02,z,r*2.72,.108,r*2.72,deep);
    box(x,top+.065,z,r*3.56,.075,r*3.56,trim);
  }
  function screen(a,b,h,bays){
    const point=(t,y)=>[a[0]+t*(b[0]-a[0]),y,a[1]+t*(b[1]-a[1])];
    for(const dy of [0,-.105,-.42])beam(point(0,h+dy),point(1,h+dy),.043,.041,wood);
    for(let j=0;j<bays;j++){
      beam(point((j+.5)/bays,h-.41),point((j+.5)/bays,h-.102),.026,.026,wood);
      beam(point(j/bays,h-.1),point(j/bays,h),.022,.023,trim);
    }
  }

  // Hexagonal pavilion with a double-sided carved stele and a low open fence.
  const corner=(k,r)=>[Math.sin((k+.5)*Math.PI/3)*r,Math.cos((k+.5)*Math.PI/3)*r];
  const {width,height,depth,bottom}=inscription;
  box(0,.559,0,.856,.218,.48,stones[1]);
  box(0,.683,0,.741,.077,.395,stones[3]);
  box(0,bottom+height/2,0,width,height,depth,'#a5a193');
  for(let k=0;k<6;k++){
    const [x,z]=corner(k,.926),[u,v]=corner(k+1,.926);
    const p=(t,y,r=1)=>[(x+(u-x)*t)*r,y,(z+(v-z)*t)*r];
    pillar(x,z,.522,2.265,.075);
    screen([x,z],[u,v],1.07,4);
    beam(p(0,.473),p(1,.473),.104,.188,stones[2]);
    triangle([0,.519,0],p(0,.519),p(1,.519),stones[2]);
    for(const [h,w,d,c] of [[2.244,.136,.138,wood],[2.34,.063,.153,trim],[2.105,.031,.048,wood]])
      beam(p(0,h),p(1,h),w,d,c);
    for(let i=1;i<6;i++)beam(p(i/6,2.105),p(i/6,2.206),.022,.025,wood);
    beam(p(0,2.22),p(0,2.62,1.46),.084,.091,wood);
    facet(t=>p(t,2.447,1.51),()=>[0,3.414,0],12,.42);
  }
  for(const [y,r,h] of [[3.449,.152,.104],[3.54,.1,.107],[3.635,.127,.057],[3.727,.067,.137],[3.817,.046,.064]])
    post(0,y,0,r,h,snow&&y>3.8?frost:hip);

  // Open waterside hall, a short covered passage and benches along the rail.
  function roof(x,z,a,b,y,rise,half,kick){
    const p=(face,t,w,d)=>[[w*t,d],[w,-d*t],[-w*t,-d],[-w,d*t]][face];
    for(let face=0;face<4;face++){
      const point=(u,w,d,h)=>{
        const [dx,dz]=p(face,2*u-1,w,d);
        return [x+dx,h,z+dz];
      };
      facet(u=>point(u,a,b,y),u=>point(u,half,0,y+rise),Math.ceil((face%2?b:a)*12),kick);
    }
    const top=y+rise;
    box(x,top+.045,z,half*2+.16,.12,.123,hip);
    box(x,top+.119,z,half*2+.22,.041,.154,snow?frost:'#76776d');
    for(const s of [-1,1])beam([x+s*(half-.085),top+.079,z],[x+s*(half+.124),top+.22,z],.078,.101,hip);
  }
  const {x,z}=hall;
  const cols=[-1.915,-.675,.675,1.915];
  for(const s of [-1,1]){
    const p=z+s*1.173;
    box(x,2.673,p,4.203,.173,.142,wood);
    box(x,2.577,p,4.123,.033,.154,trim);
    box(x,2.399,p,3.887,.038,.062,wood);
    for(let i=-14;i<=14;i++)box(x+i*.134,2.49,p,.032,.162,.052,wood);
    for(const dx of cols){
      pillar(x+dx,p,.536,2.727,.089);
      for(const side of [-1,1])
        beam([x+dx,2.166,p],[x+dx+side*.33,2.555,p],.065,.076,wood);
    }
    for(let j=0;j<3;j++){
      if(s<0&&j===1)continue;
      const a=x+cols[j],b=x+cols[j+1];
      screen([a,p],[b,p],1.202,7);
      box((a+b)/2,.804,p-s*.081,b-a,.083,.262,trim);
    }
    box(x+s*1.915,2.707,z,.162,.147,2.611,deep);
    if(s<0)screen([x-1.915,z-1.173],[x-1.915,z+1.173],1.21,11);
    for(const pos of [2.031,2.386])post(x+s*1.573,pos,z+1.07,.128,.041,gold);
    post(x+s*1.573,2.503,z+1.07,.013,.25,wood);
    box(x+s*1.573,2.21,z+1.07,.208,.332,.208,'#ffffff',lights);
  }
  roof(x,z,2.44,1.644,2.884,1.057,1.184,.307);
  box(x,2.488,z+1.27,1.27,.328,.069,deep);
  for(const side of [-1,1]){
    const p=.284+side*.773;
    for(const dx of [-3.466,-1.87])pillar(dx,p,.445,2.085,.064);
    box(-2.712,2.062,p,2.049,.134,.113,wood);
    if(side===1)screen([-3.466,p],[-1.87,p],1.04,8);
  }
  roof(-2.644,.284,1.255,1.047,2.211,.588,.391,.201);
  const surfaces=new BufferGeometry();
  surfaces.setAttribute('position',new Float32BufferAttribute(vertices,3));
  surfaces.setAttribute('color',new Float32BufferAttribute(colors,3));
  surfaces.computeVertexNormals();
  return {boxes,round,lights,surfaces};
}

// Old plane trees frame the north bank. The crown is rooted at each fork,
// with fine shoots and broken snow loads on the outer, flatter branches.
export function snowBank(season){
  const trees={limbs:[],broad:[]};
  const rnd=randomStream(7594),leaves=randomStream(5723),frost=randomStream(1896);
  const winter=season.name==='冬';
  const palette=season.name==='秋'?['#b7672c','#a48539','#da9942']:
    season.name==='春'?['#799447','#acc864','#a1b557']:['#456331','#547736','#355b35'];
  function branch(p,q,r,c){
    const [x,y,z]=p,dx=q[0]-x,dy=q[1]-y,dz=q[2]-z;
    trees.limbs.push([x+dx/2,y+dy/2,z+dz/2,r,Math.hypot(dx,dy,dz)+r*.31,r,c,
      -Math.atan2(Math.hypot(dx,dz),dy),Math.atan2(-dz,dx)]);
  }
  function fork(p,angle,length,radius,depth){
    const reach=length*(.37+rnd()*.58),dy=length*(.47+.46*rnd());
    const step=(start,a,r,h)=>[start[0]+r*Math.cos(a),start[1]+h,start[2]+r*Math.sin(a)];
    const joint=step(p,angle+.57*(rnd()-.5),reach*.61,dy*(.23+rnd()*.49));
    const tip=step(joint,angle+.72*(rnd()-.5),reach*.42,dy*.57);
    branch(p,joint,radius,'#54483d');
    branch(joint,tip,radius*.76,'#645343');
    if(winter&&depth>0&&joint[1]-p[1]<reach*.62){
      const lift=point=>[point[0],point[1]+radius*.9,point[2]];
      branch(lift(p),lift(joint),radius*.61,'#e7eff4');
    }
    if(depth===0){
      if(winter){
        for(let k=-1;k<=1;k++){
          const a=angle+k*.93+frost()-.5;
          const shoot=step(tip,a,.109+.286*frost(),.04+frost()*.28);
          branch(tip,shoot,.008,'#716559');
          if(frost()>.26){
            const cap=point=>[point[0],point[1]+.014,point[2]];
            branch(cap(tip),cap(shoot),.014+frost()*.012,'#e0edf7');
          }
        }
      }else{
        const size=.69+.47*leaves();
        trees.broad.push([...tip,size,size*.93,size,palette[Math.floor(leaves()*3)],0,angle]);
      }
      return;
    }
    for(let j=-1;j<=1;j++)fork(j?joint:tip,angle+j*(.54+rnd()*.83)+rnd()-.5,
      length*(.51+rnd()*.26),radius*(j?.47:.65),depth-1);
  }
  for(const [x,y,z,h,lean] of [[-9.28,.175,.713,3.25,-.71],...planters]){
    const knee=[x-lean*.18,y+.61*h,z+.096],top=[x+lean,y+h,z-.037];
    branch([x,y,z],knee,.143,'#504439');
    branch(knee,top,.119,'#54483d');
    for(let i=0;i<6;i++)fork(top,i*2.4+rnd(),1.23+rnd()*.72,.082,3);
  }
  return trees;
}

export function snowCourtFinish(shader){
  shader.vertexShader='varying vec3 courtPt;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    courtPt=(instanceMatrix*vec4(position,1.)).xyz;
  `);
  shader.fragmentShader='varying vec3 courtPt;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 p=courtPt;
    float grain=fract(52.982*fract(dot(floor((p.xz+p.y*.42)*107.),vec2(.06711,.00584))));
    float shade=max(1.-smoothstep(.67,1.45,length(p.xz)),
      1.-smoothstep(-.31,.61,max(abs(p.x+5.93)-1.99,abs(p.z-.73)-1.16)));
    diffuseColor.rgb*=(.83+.27*grain)*(.36+.64*smoothstep(.04,.48,p.y))*
      (1.-shade*.49*(1.-smoothstep(.52,1.62,p.y)));
  `);
}
