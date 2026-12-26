import React,{useMemo,useLayoutEffect,useRef} from 'react';
import {BoxGeometry,BufferGeometry,Color,CylinderGeometry,DoubleSide,Float32BufferAttribute,Object3D,SphereGeometry,Vector3} from 'three';
import {mountainHeight} from './Mountains.jsx';
import {places,peonyHill} from './data.js';
import {islandWalks} from './scenicRoads.js';

const pi=Math.PI,stone='#bcb7a5',base='#777970',wood='#443632',red='#67463a',gold='#b49159';
const ring=(n,fn)=>{for(let i=0;i<n;i++)fn(2*pi*i/n,i)};
const offset=([x,y,z],a,d,h=0)=>[x+Math.cos(a)*d,y+h,z+Math.sin(a)*d];
const glass='light',fascia='#584a40';
// Recessed openings sit below the eaves. Keep the upper panels in shade.
function windowFinish(shader){
  shader.vertexShader='varying vec2 panel;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    panel=position.xy;
  `);
  shader.fragmentShader='varying vec2 panel;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    float frame=smoothstep(.32,.48,abs(panel.x));
    float shadow=smoothstep(.07,.46,panel.y+.38*abs(panel.x));
    diffuseColor.rgb*=(1.-.49*shadow)*(1.-.31*frame);
  `);
}
// Subtle surface variation on the masonry and timber, stable in the mirror pass.
function finish(shader){
  shader.vertexShader='varying vec3 sitePos;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    sitePos=(instanceMatrix*vec4(position,1.)).xyz;
  `);
  shader.fragmentShader='varying vec3 sitePos;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 st=sitePos.xz+sitePos.y*vec2(.52,.78);
    float speckle=fract(52.982*fract(dot(floor(st*87.),vec2(.06711,.00584))));
    diffuseColor.rgb*=.91+.17*speckle;
    diffuseColor.rgb*=mix(.54,1.,smoothstep(.02,.26,sitePos.y));
  `);
}

function towerSite(id){
  const [,,,x,z]=places.find(p=>p[0]===id);
  return [x,mountainHeight(x,z)+.1,z];
}
// Frame the spire and the sun from the lake beside Changqiao. Widen the
// lens on narrow screens rather than backing up through the bank.
export function sunsetView(aspect){
  const [x,y,z]=towerSite('leifeng');
  const aim=y-(aspect<.7?3:3.72);
  return [x-3.8,aim,z-6.6,62.8,1.35-aim,-27.4,Math.min(1,aspect*1.67)];
}
export function landmarkViews(){
  return {
    leifeng:[...offset(towerSite('leifeng'),0,0,9.1),23,-2.1,-45,1.86],
    bao:[...offset(towerSite('bao'),0,0,7),16,8,25],
    peony:[peonyHill.x+.51,peonyHill.height+.84,peonyHill.z+.08,8.15,.01,-.8,.7],
    huxin:[549,1.8,361,5,6,16],ruan:[512,1,357,4,8,15],
    xiaoying:[557,0,475,17,58,51]
  };
}

function construct(snow){
  const items={brick:[],trim:[],box:[],oct:[],round:[],ball:[],lamp:[],cone:[],hex:[]};
  const vertices=[],colors=[];
  function piece(type,p,size,tint,ry=0,rz=0){
    items[tint===glass?'lamp':type==='box'&&(tint===gold||tint===fascia)?'trim':type].push([p,size,tint,ry,rz]);
  }
  const box=(p,w,h,d,c,a=0)=>piece('box',p,[w,h,d],c,-a);
  const drum=(p,r,h,c,type='oct')=>piece(type,p,[r,h,r],c);
  function beam(p,q,w,h,c){
    const delta=new Vector3(...q).sub(new Vector3(...p));
    piece('box',p.map((v,i)=>(v+q[i])/2),[delta.length()+.006,h,w],c,
      Math.atan2(-delta.z,delta.x),Math.atan2(delta.y,Math.hypot(delta.x,delta.z)));
  }
  function tri(a,b,c,tint){
    vertices.push(...a,...b,...c);
    const col=new Color(tint);
    for(let k=0;k<3;k++)colors.push(col.r,col.g,col.b);
  }
  // Swept eaves rise near the hips. Each tile run follows the roof slope.
  function roof(p,r,h,inner,n,copper=false){
    const tile=snow?'#e0e4df':copper?'#364058':'#313e41';
    const ridge=snow?'#f4f5f1':copper?'#535757':'#566263';
    const rise=copper?(inner<1?.35:.235):.29*h;
    ring(n,a=>{
      const point=(u,v)=>{
        const radius=inner+(r-inner)*v;
        const left=offset(p,a,radius),right=offset(p,a+2*pi/n,radius);
        return [left[0]*(1-u)+right[0]*u,p[1]+h*(1-v)**2+rise*v*v*(2*u-1)**6,left[2]*(1-u)+right[2]*u];
      };
      const count=Math.max(6,Math.round(r*5));
      for(let i=0;i<count;i++){
        const u=i/count,t=(i+1)/count;
        for(let j=0;j<6;j++){
          const v=j/6,w=(j+1)/6,A=point(u,v),B=point(t,v),C=point(t,w),D=point(u,w);
          tri(A,B,C,tile);tri(A,C,D,tile);
          beam(A,D,i===0?.068:.018,i===0?.075:.026,ridge);
        }
        beam(point(u,1),point(t,1),.047,.086,wood);
        beam(point(u,.992),point(t,.992),.058,.024,copper?fascia:gold);
        if(copper){
          // Rafter ends follow the curve under each row of copper tiles.
          const under=(s,v)=>offset(point(s,v),0,0,-.069);
          beam(under(u,.77),under(u,1),.042,.058,red);
          beam(under(u,.935),under(t,.935),.074,.082,wood);
        }
      }
      const corner=point(0,1);
      beam(corner,offset(corner,a,.13,.15),.054,.06,ridge);
      if(copper){
        const pendant=y=>offset(corner,a,-.053,-y);
        drum(pendant(.135),.016,.26,wood,'round');
        drum(pendant(.298),.081,.153,gold,'cone');
        drum(pendant(.374),.087,.024,gold,'round');
        drum(pendant(.43),.013,.11,wood,'round');
        drum(pendant(.49),.028,.053,gold,'ball');
      }else drum(offset(corner,a,0,-.12),.055,.12,gold,'cone');
    });
  }
  function railing(a,b,h=.4,c=stone){
    const d=Math.hypot(a[0]-b[0],a[2]-b[2]),count=Math.ceil(d/.63);
    for(let i=0;i<=count;i++){
      const p=a.map((v,j)=>v+(b[j]-v)*i/count);
      box(offset(p,0,0,h*.52),.066,h*1.04,.066,c);
      box(offset(p,0,0,h*1.08),.092,.056,.092,c);
    }
    for(const level of [.35,.88])beam(offset(a,0,0,h*level),offset(b,0,0,h*level),.043,.045,c);
  }
  function finial(p,h){
    drum(offset(p,0,0,h*.47),.105,h*.98,gold,'cone');
    for(let i=0;i<7;i++)drum(offset(p,0,0,h*(.13+i*.083)),(.32-i*.032)*h/2,.066,gold,'round');
    drum(offset(p,0,0,h),.087,.1,gold,'ball');
  }
  function hall(p,r,h,n,open=false){
    ring(n,a=>{
      const b=a+2*pi/n,L=offset(p,a,r),R=offset(p,b,r);
      const edge=(t,y)=>[L[0]+(R[0]-L[0])*t,p[1]+y,L[2]+(R[2]-L[2])*t];
      drum(edge(0,h*.5),.072,h,red,'round');
      drum(edge(0,.054),.117,.11,stone);
      if(open && (n===8 ? Math.sin(a*2)>.25 : Math.cos(a)>.45)){
        beam(edge(0,.26),edge(1,.26),.19,.069,wood);
        beam(edge(0,.51),edge(1,.51),.08,.056,red);
        for(let i=1;i<5;i++)beam(edge(i/5,.26),edge(i/5,.51),.024,.03,red);
      }
      if(!open){
        beam(edge(0,h*.48),edge(1,h*.48),.057,h*.95,wood);
        for(let i=0;i<5;i++){
          const low=(i+.09)/5,high=(i+.91)/5;
          const u=edge(low,h*.52),v=edge(high,h*.52);
          const mid=offset(u.map((x,j)=>(x+v[j])/2),a+pi/n,.038);
          box(mid,Math.hypot(v[0]-u[0],v[2]-u[2]),h*.46,.025,glass,a+pi/n+pi/2);
        }
        for(const f of [.32,.7])beam(edge(0,h*f),edge(1,h*f),.116,.036,red);
      }
      beam(edge(0,h*.91),edge(1,h*.91),.19,.13,red);
      for(let j=0;j<3;j++){
        const q=edge(0,h-.2+j*.08);
        box(q,.24+j*.17,.08,.23,wood,a);
        box(offset(q,a,.1),.15,.075,.26+j*.14,red,a);
      }
    });
  }
  function leifeng(){
    const p=towerSite('leifeng'),at=y=>offset(p,0,0,y);
    drum(at(-1.44),6,3,base);
    for(let i=0;i<2;i++){
      const r=5.95-i*1.13,y=i*.81;
      drum(at(y+.32),r-.21,.76,'#a39b87');
      drum(at(y+.73),r,.16,stone);
      ring(8,(a,j)=>{
        const A=offset(at(y+.81),a,r-.1),B=offset(at(y+.81),a+pi/4,r-.1);
        if(j!==6)railing(A,B);
        else if(i===0){
          railing(A,A.map((v,k)=>v*.81+B[k]*.19));
          railing(B,B.map((v,k)=>v*.81+A[k]*.19));
        }
      });
    }
    for(let i=0;i<5;i++){
      const y=1.64+i*1.89,r=3.09-i*.197;
      drum(at(y),r+.48,.2,wood);
      drum(at(y+.1),r+.49,.053,'#776453');
      hall(at(y+.1),r,1.53,8);
      ring(8,a=>{
        const normal=a+pi/8;
        railing(offset(at(y+.12),a,r+.39),offset(at(y+.12),a+pi/4,r+.39),.37,'#94806b');
        // Projecting bracket sets carry the deep overhang at every bay.
        const face=(u,h)=>offset(offset(at(y+h),normal,r*Math.cos(pi/8)),normal+pi/2,u*r*Math.sin(pi/8));
        for(let j=0;j<5;j++){
          const u=(j-2)*.4;
          box(face(u,1.22),.29,.146,.14,wood,normal+pi/2);
          box(offset(face(u,1.33),normal,.126),.47,.086,.36,red,normal+pi/2);
          beam(face(u,1.32),offset(face(u,1.53),normal,.64),.098,.088,wood);
          // Recessed lattice above the balcony.
          const bar=offset(face(u,.87),normal,.066);
          box(bar,.024,.68,.026,wood,normal+pi/2);
        }
        beam(offset(face(-1,1.466),normal,.41),offset(face(1,1.466),normal,.41),.099,.096,red);
        beam(offset(at(y+1.4),a,r),offset(at(y+1.755),a,r+.86),.135,.12,wood);
      });
      roof(at(y+1.61),r+.91,i===4?1.42:.43,i===4?.13:r-.26,8,true);
    }
    // Octagonal lotus seat, tapered gilt mast and graduated bronze discs.
    drum(at(12.21),.43,.19,gold);
    drum(at(12.41),.39,.36,gold,'cone');
    drum(at(13.42),.078,2.36,gold,'round');
    for(let j=0;j<9;j++){
      const radius=.37-j*.023;
      drum(at(12.59+j*.126),radius,.045,gold,'round');
      drum(at(12.64+j*.126),radius*.66,.098,'#966937','round');
    }
    drum(at(13.77),.123,.21,gold,'ball');
    drum(at(14.08),.079,.102,gold,'ball');
    drum(at(14.48),.105,.135,gold,'ball');
  }
  function baochu(){
    const p=towerSite('bao'),at=y=>offset(p,0,0,y);
    drum(at(-.94),2.46,2.2,base);
    drum(at(.22),2.58,.17,stone);
    ring(8,(a,i)=>i!==1&&railing(offset(at(.3),a,2.36),offset(at(.3),a+pi/4,2.36),.42,'#494541'));
    let y=.3;
    for(let i=0;i<7;i++){
      const r=1.32-.131*i,h=2.12-.124*i;
      for(let j=0;j<15;j++)drum(at(y+h*(j+.5)/15),r-.068*j/15,h/15+.002,['#a1856f','#9b7e69','#967e6e'][j%3],'brick');
      ring(8,a=>{
        const q=offset(at(y+h*.52),a+pi/8,r*.911);
        box(q,r*.22,h*.38,.028,'#402f26',a+pi/8+pi/2);
        drum(offset(at(y+h*.5),a,r-.032),.051,h,'#836957');
      });
      y+=h;
      for(let j=0;j<4;j++)drum(at(y-.19+j*.06),r+.045*j,.06,j===3?'#594e43':'#866956');
    }
    drum(at(y+.29),.53,.63,base,'cone');
    finial(at(y+.56),1.53);
  }
  leifeng();
  baochu();

  function pavilion(x,z,r,n,double=false,y=.21){
    const at=h=>[x,y+h,z];
    const type=n===6?'hex':'oct';
    drum(at(-.28),r+.35,.55,base,type);
    drum(at(0),r+.37,.115,stone,type);
    hall(at(.05),r,r*1.14,n,true);
    roof(at(r*1.14),r*1.47,r*.58,double?r*.7:.065,n);
    if(double){
      drum(at(r*1.53),r*.93,.17,wood,type);
      hall(at(r*1.56),r*.69,r*.76,n);
      roof(at(r*2.3),r*1.12,r*.79,.06,n);
      ring(n,a=>railing(offset(at(r*1.6),a,r*.9),offset(at(r*1.6),a+2*pi/n,r*.9),.32,red));
    }
    finial(at(r*(double?3.09:1.72)),r*.37);
  }
  // Huxin, Ruan and Xiaoying: centres selected on the existing island polygons.
  pavilion(548.8,360.9,1.54,8,true);
  pavilion(515,358.6,.92,6);

  pavilion(560.7,477.7,1.13,8);
  pavilion(564.8,468.5,.79,6);
  pavilion(542.7,468.7,1.02,6);
  pavilion(566.7,495.2,1.16,8);
  pavilion(570.8,461.3,.94,6);
  // A low thatched garden house and bamboo enclosure on Ruan Islet.
  function gardenHouse(x,z){
    box([x,.09,z],3.26,.29,2.19,base);
    box([x,.88,z],2.85,1.32,1.56,'#e1d6b9');
    const bamboo='#8e6333';
    for(const s of [-1,1]){
      for(let i=-2;i<=2;i++){
        const xx=x+i*.72;
        drum([xx,.94,z+s*.86],.059,1.44,'#64402a','round');
        if(i===2)continue;
        box([xx+.36,.91,z+s*.79],.59,.99,.052,wood);
        box([xx+.36,1.03,z+s*.82],.47,.61,.025,glass);
        for(let j=0;j<4;j++)box([xx+.19+j*.111,1.03,z+s*.84],.019,.63,.023,bamboo);
        for(const h of [.78,1.16])box([xx+.36,h,z+s*.84],.5,.022,.021,bamboo);
      }
      box([x,1.56,z+s*1.06],3.46,.135,.11,wood);
      for(let i=-2;i<=2;i++)drum([x+i*.74,.91,z+s*1.05],.044,1.42,bamboo,'round');
      const straw=['#ae8247','#937448','#b39561','#886339'];
      for(let i=-40;i<=40;i++){
        const end=[x+i*.046,1.51+.13*(i/40)**6,z+s*(1.27+.047*Math.sin(i*13))];
        const start=[x+i*.039,2.41,z];
        beam(start,end,.069,.157,snow?'#e3e0d8':straw[(i+40)%4]);
      }
      for(let i=0;i<13;i++){
        const xx=x+1.86*s,zz=z-.91+i*.175;
        drum([xx,.31,zz],.031,.64+.068*Math.sin(i),bamboo,'round');
        if(i%4===0)drum([xx,.39,zz],.052,.78,wood);
      }
      for(const y of [.21,.47])box([x+1.86*s,y,z+.14],.048,.043,2.2,bamboo);
      for(let i=0;i<13;i++){
        const half=1-i/13;
        box([x+s*1.42,1.55+.064*i,z],.12,.068,1.65*half,'#bda16f');
      }
    }
    box([x,2.44,z],3.42,.16,.19,'#695235');
    for(let i=0;i<3;i++)box([x,.2-i*.06,z+1.15+i*.15],1.12,.095,.16,stone);
    walkway([[x,z+1.6],[x+.16,z+2.08],[512,357.3],[513,356]],.08,.67,false);
  }
  gardenHouse(510.17,355.35);

  // Stone gateway by the east landing of Huxin.
  function islandGate(x,z){
    for(const s of [-1,1]){
      const zz=z+s*.74;
      box([x,.18,zz],.52,.39,.4,base);
      box([x,1.19,zz],.16,2.16,.172,stone);
      box([x,2.31,zz],.275,.12,.276,stone);
      drum([x,2.46,zz],.119,.14,'#898474','ball');
      beam([x,1.21,zz],[x,1.63,z+s*.31],.09,.12,stone);
      for(const side of [-1,1])beam([x,.36,zz],[x+side*.28,.16,zz],.162,.15,stone);
    }
    box([x,1.67,z],.19,.125,2.02,stone);
    box([x,1.89,z],.123,.35,1.46,'#9b988b');
    box([x,2.12,z],.24,.128,2.18,stone);
    box([x,2.217,z],.33,.085,2.3,base);
  }
  islandGate(551.3,361);
  walkway([[549,361],[552.66,361],[554.66,360.55]],.19,1.13,false);
  for(const side of [-1,1])lantern([554.41,.19,360.58+side*.49]);

  function lantern([x,y,z]){
    drum([x,y+.51,z],.038,1.02,'#332f26');
    drum([x,y+.1,z],.094,.21,base);
    box([x,y+1.14,z],.153,.25,.153,glass);
    drum([x,y+1.31,z],.169,.108,'#303737','cone');
    for(const side of [-1,1])box([x+side*.08,y+1.14,z],.018,.26,.171,wood);
  }
  function walkway(line,level,width,rails=true){
    for(let i=1;i<line.length;i++){
      const [x,z]=line[i-1],[u,v]=line[i],a=Math.atan2(v-z,u-x),len=Math.hypot(u-x,v-z);
      const point=(t,s=0,y=level)=>offset(offset([x,y,z],a,t),a+pi/2,s);
      const count=Math.ceil(len/.23);
      for(let j=0;j<count;j++)box(point((j+.5)*len/count,0,level-.044),len/count-.003,.088,width,j%2?'#afa894':stone,a);
      box(point(len/2,0,level-.15),len+.08,.16,width-.036,base,a);
      for(const s of [-1,1]){
        const side=s*(width/2-.046);
        if(rails)railing(point(0,side),point(len,side),.25,'#968e7a');
        for(let j=0;j<len;j+=1.42)drum(point(j,side*.76,level*.5-.19),.047,level+.24,base);
      }
    }
  }
  for(const line of islandWalks)walkway(line,.21,.49);
  walkway([[571.74,481.57],[573.99,481.28]],.21,.49);
  walkway([[548,361],[549,365],[550,367.6]],.23,1.09,false);
  walkway([[513,356],[515,358.6],[517.8,359]],.2,.72,false);
  walkway([[575.8,479],[579.6,479]],.24,1.43,false);
  walkway([[552.7,454.3],[554.3,451.8]],.22,1.15,false);
  walkway([[541,481.5],[537.8,478.1]],.2,.94,false);
  for(const [x,z] of [[549.5,367],[550.5,367],[517.7,358.7],[579,478.36],[579,479.64],
    [560.2,476.62],[563.8,470.4],[561.55,459.1],[557,486.2],[538,478.8],[554.6,452.2]])lantern([x,.23,z]);

  function stairs([x,ground,z],r,h,angle,width,count){
    const along=(d,y)=>offset([x,ground+y,z],angle,d);
    for(let i=0;i<count;i++){
      const top=h*(count-i)/count;
      box(along(r+i*.235,top/2-.1),.249,top+.2,width,stone,angle);
    }
    for(const s of [-1,1]){
      const edge=(d,y)=>offset(along(d,y),angle+pi/2,s*width*.5);
      railing(edge(r,h),edge(r+.235*count,0),.46);
      lantern(edge(r+.235*count,0));
    }
  }
  stairs(towerSite('leifeng'),4.21,1.64,-pi*3/8,2.1,14);
  stairs(towerSite('bao'),2.32,.31,pi*3/8,1.14,4);
  const roofs=new BufferGeometry();
  roofs.setAttribute('position',new Float32BufferAttribute(vertices,3));
  roofs.setAttribute('color',new Float32BufferAttribute(colors,3));
  roofs.computeVertexNormals();
  return {roofs,items};
}

const accent={trim:'#a66332',brick:'#754428',cone:'#83512b'};
function Parts({geometry,items,lit,period,kind}){
  const ref=useRef();
  useLayoutEffect(()=>{
    const obj=new Object3D(),color=new Color();
    items.forEach(([p,size,tint,ry,rz],i)=>{
      obj.position.set(...p);obj.rotation.set(0,ry,rz,'YXZ');obj.scale.set(...size);obj.updateMatrix();
      ref.current.setMatrixAt(i,obj.matrix);
      if(!lit)ref.current.setColorAt(i,color.set(tint));
    });
    ref.current.instanceMatrix.needsUpdate=true;
    if(!lit)ref.current.instanceColor.needsUpdate=true;
    ref.current.computeBoundingSphere();
  },[items,lit]);
  return <instancedMesh ref={ref} args={[geometry,undefined,items.length]}>
    {lit?<meshBasicMaterial color={period.windowColor} onBeforeCompile={windowFinish}/>:
      <meshStandardMaterial onBeforeCompile={finish} emissive={accent[kind]??'#120c06'} emissiveIntensity={period.lamps} roughness={.84} flatShading/>}
  </instancedMesh>;
}
export function Landmarks({period,snow}){
  const shapes=useMemo(()=>({
    brick:new CylinderGeometry(1,1,1,8),trim:new BoxGeometry(),box:new BoxGeometry(),lamp:new BoxGeometry(),oct:new CylinderGeometry(1,1,1,8),
    hex:new CylinderGeometry(1,1,1,6).rotateY(pi/6),round:new CylinderGeometry(1,1,1,16),
    cone:new CylinderGeometry(.065,1,1,16),ball:new SphereGeometry(1,24,16)
  }),[]);
  const {roofs,items}=useMemo(()=>construct(snow),[snow]);
  return <group>
    {Object.entries(items).map(([kind,parts])=><Parts key={kind} items={parts} geometry={shapes[kind]} lit={kind==='lamp'} kind={kind} period={period}/>)}
    <mesh geometry={roofs}><meshStandardMaterial emissive="#30242a" emissiveIntensity={period.lamps} side={DoubleSide} vertexColors flatShading/></mesh>
  </group>;
}
