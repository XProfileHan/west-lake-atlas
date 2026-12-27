import React,{useEffect,useLayoutEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import {BufferGeometry,Color,CylinderGeometry,DoubleSide,Float32BufferAttribute,Object3D} from 'three';
import {randomStream} from './Groves.js';
import {lakePoint} from './Yudai.js';
import {lotusWalks} from './scenicRoads.js';
import {bridgePoint,duanqiao,jixian,sitePoint} from './data.js';

const tau=Math.PI*2;

// A single indexed mesh per growth form. The petal colour and curvature
// change from the translucent root to the saturated outer lip.
function surface(){
  const positions=[],indices=[],colors=[],uv=[];
  function patch(n,m,sample){
    const start=positions.length/3;
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      const u=i/n,v=j/m;
      const [x,y,z,c]=sample(u,v);
      positions.push(x,y,z);
      colors.push(c.r,c.g,c.b);
      uv.push(u,v);
      if(i<n&&j<m){
        const p=start+j*(n+1)+i;
        indices.push(p,p+1,p+n+2,p,p+n+2,p+n+1);
      }
    }
  }
  function finish(){
    const geometry=new BufferGeometry();
    geometry.setAttribute('position',new Float32BufferAttribute(positions,3));
    geometry.setAttribute('color',new Float32BufferAttribute(colors,3));
    geometry.setAttribute('uv',new Float32BufferAttribute(uv,2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  }
  return {patch,finish};
}

function leafMesh(floating,coarse=false){
  const mesh=surface();
  mesh.patch(coarse?16:floating?28:48,coarse?3:floating?4:7,(u,v)=>{
    const a=tau*u,r=v*(1+.056*Math.sin(a*3)+.038*Math.cos(a*7)+.017*Math.sin(a*13));
    const folds=.156*Math.cos(3*a+.42)+.105*Math.sin(6*a)+.064*Math.cos(11*a);
    const h=floating?.036*v*v+.018*folds*v:.263*v**1.5+folds*v**2+.119*Math.cos(2*a)*v-.074*v**8;
    const tone=.68+.33*v+.094*Math.sin(a*7+v)+.072*Math.cos(a*19);
    return [Math.cos(a)*r,h,Math.sin(a)*r,new Color(tone,tone,tone)];
  });
  return mesh.finish();
}

function seedHead(mesh,dry){
  const shell=new Color(dry?'#866231':'#e7b936'),top=new Color(dry?'#624221':'#fff18a');
  mesh.patch(16,2,(u,v)=>{
    const r=v===1?.002:.083+v*.195;
    return [Math.cos(tau*u)*r,.054+Math.min(v*2,1)*.222,Math.sin(tau*u)*r,v===1?top:shell];
  });
  for(let i=0;i<10;i++){
    const a=i*2.4,r=.145*Math.sqrt(i/10);
    mesh.patch(5,1,(u,v)=>[Math.cos(a)*r+Math.sin(u*tau)*.023*(1-v),.278+v*.011,
      Math.sin(a)*r+Math.cos(u*tau)*.023*(1-v),new Color(dry?'#312820':'#bba739')]);
  }
  if(dry)return;
  for(let i=0;i<38;i++){
    const a=i*2.4,h=.2+.076*Math.sin(i*19.71);
    mesh.patch(3,2,(u,v)=>{
      const r=.085+v*.214,w=v===.5?.013:.028;
      return [Math.cos(a)*r+Math.sin(u*tau)*w,.04+v*h,Math.sin(a)*r+Math.cos(u*tau)*w,
        new Color(v<1?'#ef9e1b':'#ffda47')];
    });
  }
}

function flowerMesh(stage,coarse=false){
  const mesh=surface();
  if(stage==='pod'){seedHead(mesh,true);return mesh.finish()}
  const bud=stage==='bud',open=stage==='open';
  if(!bud&&!coarse)seedHead(mesh,false);
  const rings=coarse?bud?[5,5]:[7,6]:bud?[5,6,5]:[9,8,6];
  for(const [tier,count] of rings.entries()){
    for(let i=0;i<count;i++){
      const angle=tau*i/count+tier*2.39;
      const variation=Math.sin(i*72+tier*7);
      const reach=(open?1.03-tier*.235:.583-tier*.117)+variation*.068;
      const height=(open?.26+tier*.15:.88+tier*.059)+.12*Math.cos(i*3.8);
      const sepal=bud&&tier===0;
      const base=new Color(sepal?'#578239':bud?'#fff9b3':'#fff6ce');
      const tip=new Color(sepal?'#b0be67':bud?'#d6366a':tier===0?'#fb669e':'#ff87af');
      mesh.patch(coarse?3:6,coarse?4:10,(u,v)=>{
        const w=u*2-1;
        const fullness=Math.sin(Math.PI*v)**.7;
        if(bud){
          const t=v*(sepal?.56+.08*variation:1);
          const a=angle+w*.84*fullness+.27*t;
          const r=.058*(1-t)+Math.sin(Math.PI*t)**.89*(.421-.24*t-.035*tier)
            +.021*w*fullness+.015*variation*t;
          const tint=base.clone().lerp(tip,Math.min(1,t*1.25+.14*w*w));
          return [Math.cos(a)*r,t*(1.14+tier*.043+variation*.05),Math.sin(a)*r,tint];
        }
        const side=w*fullness*(.356-.026*tier);
        const r=.073+reach*v+.096*fullness-.113*w*w*fullness;
        const y=height*v**1.48+fullness*(.032+.097*w*w)+.01*Math.cos(u*19)*v;
        const tint=base.clone().lerp(tip,Math.min(1,.05+v*v*.94+.036*Math.sin(u*26)+.076*w*w));
        return [Math.cos(angle)*r-Math.sin(angle)*side,y,Math.sin(angle)*r+Math.cos(angle)*side,tint];
      });
    }
  }
  return mesh.finish();
}

// Sample the same signed shoreline mask as the water shader. Keep a channel
// beside the raised walks and leave an opening in front of the bridge piers.
function beds(mask){
  const x0=398,z0=281,w=110,h=114;
  const field=mask.getContext('2d').getImageData(x0*2,z0*2,w,h).data;
  const walks=lotusWalks.flatMap(line=>line.slice(1).map(([x,z],i)=>{
    const [a,b]=line[i],dx=x-a,dz=z-b;
    return (px,pz)=>{
      const t=Math.max(0,Math.min(1,((px-a)*dx+(pz-b)*dz)/(dx*dx+dz*dz)));
      return Math.hypot(px-a-t*dx,pz-b-t*dz);
    };
  }));
  const points=[],rng=randomStream(8257);
  const rows=[
    // centre, radii, and spacing in local bridge coordinates
    [-4.6,-9.9,5.9,7.1,.54],[4.85,-9.8,5.8,7.43,.56],
    [.3,-18.7,7.64,5.69,.64],[-4.9,-28,6.55,5.7,.65],
    [-12,-38,7.2,6.2,.65],[1.7,-36,7.5,7.3,.69]
  ];
  for(const [cx,cz,rx,rz,step] of rows){
    for(let i=-rx;i<rx;i+=step)for(let j=-rz;j<rz;j+=step){
      const u=cx+i+rng()*step*.9,v=cz+j+rng()*step*.9;
      const d=(i/rx)**2+(j/rz)**2;
      if(d>1+.13*Math.sin(u*2.2)+.075*Math.cos(v*3)||rng()<.06+.21*d)continue;
      if(v>-18&&Math.abs(u-.53*Math.sin(v*.54))<.6+.52*Math.cos(v*.86))continue;
      const [x,z]=lakePoint(u,v),ix=Math.floor((x-x0)*2),iz=Math.floor((z-z0)*2);
      if(ix<0||iz<0||ix>=w||iz>=h||field[(iz*w+ix)*4+1]<131)continue;
      if(z<308&&walks.some(distance=>distance(x,z)<.87))continue;
      points.push({x,z,near:v< -8&&v> -15&&Math.abs(u)<5,seed:Math.floor(rng()*1e8)});
    }
  }
  return points;
}

// Two broken stands of old lotus against the north parapet. Keep the arch
// and the water in front of the stele clear, even at the summer leaf radius.
function bridgeBeds(){
  const rng=randomStream(311),sites=[];
  for(const [u,v,w,d,count] of [[-11,-5.67,7.56,2.58,272],[-9,-8.92,4.8,1.42,105],
    [5.34,-5.95,2.28,2.47,74],[4.85,-9.43,2.07,1.42,42]]){
    for(let j=0;j<count;j++){
      const a=rng()*tau,r=Math.sqrt(rng());
      const [x,z]=bridgePoint(u+w*r*Math.cos(a),v+d*r*Math.sin(a));
      sites.push({x,z,seed:Math.floor(rng()*1e8)});
    }
  }
  return sites;
}

// Frame the low approach on both sides, leaving the reflection of the
// pavilion in open water. Test the actual shore mask before rooting stems.
function jixianBeds(mask){
  const rng=randomStream(5127),result=[];
  const field=mask.getContext('2d').getImageData(1480,550,70,52);
  for(let i=-12;i<9;i+=.49)for(let j=-7;j<9;j+=.49){
    const u=i+rng()*.45,v=j+rng()*.45;
    const d=Math.min(((u+6.1)/5.2)**2+((v-2.1)/5.6)**2,((u-5.4)/4.25)**2+((v-.7)/4)**2);
    if(d>1+.12*Math.sin(u*1.8+v*.51)||rng()<.06+.15*d||Math.hypot(u,v)<2.15||Math.abs(u)<1.25)continue;
    const [x,z]=sitePoint(jixian,u,v);
    const col=Math.floor(x*2)-1480,row=Math.floor(z*2)-550;
    if(col<0||row<0||col>=field.width||row>=field.height||field.data[(row*field.width+col)*4+1]<130)continue;
    result.push({x,z,seed:Math.floor(rng()*1e8)});
  }
  return result;
}

function plants(sites,season,byBridge=false){
  const groups={stem:[],leaf:[],pad:[],open:[],half:[],bud:[],pod:[]};
  const spring=season==='春',fall=season==='秋',winter=season==='冬';
  const colors=fall?['#9c8634','#918844','#785633','#a76c28','#648244']:
    ['#458546','#6aa344','#437e46','#70a946','#529c4a','#87b850','#398052'];
  function grow(kind,x,z,y,r,color,spin,tilt){
    const faded=fall||winter;
    groups.stem.push([x,-.016,z,.007,y+.016,.007,faded?'#725136':'#517135',0,0]);
    groups[kind].push([x,y,z,r,r,r,color,spin,tilt]);
  }
  function flower(x,z,y,r,kind,turn,tilt){
    grow(fall||winter?'pod':kind,x,z,y,fall||winter?r*1.6:r,
      fall||winter?'#ffffff':turn<.35?'#fffdf2':'#ffdaec',turn*tau,tilt??(.09+turn*.29));
  }
  for(const {x,z,seed,near} of sites){
    const rng=randomStream(seed),age=rng(),spin=rng()*tau;
    if(winter||fall&&age<.24){
      if(byBridge&&winter){
        const h=.135+rng()*.475,tilt=.12+rng()*.67;
        groups.stem.push([x,-.016,z,.009,h,.009,'#76583d',spin,tilt]);
        const dx=Math.sin(spin)*h*Math.sin(tilt),dz=Math.cos(spin)*h*Math.sin(tilt);
        if(age<.156)groups.pod.push([x+dx,h*Math.cos(tilt)-.021,z+dz,.23,.23,.23,'#cec5b3',spin,tilt+.31]);
        else if(age<.52)groups.stem.push([x+dx,h*Math.cos(tilt)-.019,z+dz,.008,.17,.008,'#b09d7d',spin,1.75+rng()*.76]);
      }else if(age<.045)flower(x,z,.41+.34*rng(),.194,'pod',rng());
      else if(age<.171)groups.stem.push([x,-.018,z,.008,.16+.51*rng(),.008,'#785c3c',spin,.21]);
      continue;
    }
    if(spring&&age>.56)continue;
    const pad=age<.23||spring&&age<.46;
    const y=pad?.022:(spring?.19:.31)+rng()*(spring?.14:.47);
    const r=(.234+rng()*.238)*(spring?.66:1);
    const tint=colors[Math.floor(rng()*colors.length)];
    grow(pad?'pad':'leaf',x,z,y,r,tint,spin,pad?0:(rng()-.47)*(fall?1.37:1.09));
    if(!spring&&!near&&rng()<.124){
      const stage=rng();
      flower(x+.126,z+.081,Math.max(.64,y+.119)+rng()*.237,.12+rng()*.084,
        stage<.32?'bud':stage<.56?'half':'open',rng());
    }
  }
  if(!spring&&!byBridge)for(const [u,v,y,r,kind,turn,tilt] of [
    [-2.14,-11.48,1.036,.238,'open',.515,.438],[1.47,-9.66,.93,.207,'half',.76,.27],
    [-3.42,-9.78,.92,.176,'bud',.53,.18],[.44,-10.83,.797,.171,'bud',.18,-.13],
    [2.06,-11.12,.875,.219,'open',.08,-.33],[-1.15,-7.95,.91,.19,'half',.31,.19],
    [1.74,-12.96,1.08,.15,'bud',.99,-.24],[-.694,-10.1,.813,.142,'open',.4,.21],
    [-.79,-18.15,1.025,.198,'open',.56,.43],[-1.86,-17.28,.96,.16,'bud',.42,.21],
    [-4.41,-10.53,1.058,.176,'half',.11,-.19],[3.41,-9.24,.853,.185,'open',.5,.42]
  ]){
    const [x,z]=lakePoint(u,v);flower(x,z,y,r,kind,turn,tilt);
  }
  // Split on the two gaps between beds so a low camera can cull the
  // entire garden behind it, even during the mirrored pass.
  return Object.entries(groups).flatMap(([kind,items])=>{
    const bands=[[],[],[]];
    for(const item of items)bands[item[2]<305?0:item[2]<315?1:2].push(item);
    return bands.map((batch,i)=>({kind,items:batch,key:kind+i})).filter(b=>b.items.length);
  });
}

function pondShader(time){
  return shader=>{
    shader.uniforms.windTime=time;
    shader.vertexShader='uniform float windTime;\nvarying vec2 petalUv;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      petalUv=uv;
      vec4 plant=instanceMatrix*vec4(transformed,1.);
      vec2 root=instanceMatrix[3].xz;
      float phase=dot(root,vec2(.96,.63));
      float gust=sin(phase+windTime*1.57)+.34*sin(phase*2.43+windTime*2.33);
      float bend=pow(max(0.,plant.y),1.65)*gust;
      plant.xz+=vec2(.043,.021)*bend;
      #ifdef POND_LEAF
        plant.y+=.016*uv.y*uv.y*sin(windTime*2.13+phase+uv.x*6.283);
      #endif
      #ifdef POND_STEM
        plant.xz+=vec2(cos(phase),sin(phase))*.051*sin(3.14159*position.y);
      #endif
      vColor.rgb*=mix(.46,1.07,smoothstep(.01,.69,plant.y));
      vec4 mvPosition=modelViewMatrix*plant;
      gl_Position=projectionMatrix*mvPosition;
    `);
    shader.fragmentShader='varying vec2 petalUv;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      #ifdef POND_LEAF
        float a=petalUv.x*19.,r=petalUv.y;
        float d=abs(fract(a+.5)-.5);
        float vein=1.-smoothstep(.004,.031+fwidth(a),d);
        float fine=abs(fract(r*13.-d*1.36)-.5);
        float web=1.-smoothstep(.004,.039+fwidth(r)*12.,fine);
        float detail=1.-smoothstep(.07,.43,fwidth(a));
        diffuseColor.rgb*=.92+.127*sin(a*6.283+r*1.63);
        diffuseColor.rgb+=vec3(.12,.17,.046)*((vein*.84+web*.21)*detail*(1.-r*.83)+1.-smoothstep(.02,.14,r));
      #elif defined(POND_BLOOM)
        diffuseColor.rgb*=1.33+.26*petalUv.y;
      #endif
    `);
  };
}

const leafDefines={POND_LEAF:1},stemDefines={POND_STEM:1},bloomDefines={POND_BLOOM:1};
function Stands({items,geometry,coarse,finish,kind}){
  const ref=useRef();
  useLayoutEffect(()=>{
    const object=new Object3D(),tint=new Color(),mesh=ref.current;
    items.forEach(([x,y,z,w,h,d,c,spin,tilt],i)=>{
      object.position.set(x,y,z);
      object.rotation.set(tilt,spin,0,'YXZ');
      object.scale.set(w,h,d);
      object.updateMatrix();
      mesh.setMatrixAt(i,object.matrix);
      mesh.setColorAt(i,tint.set(c));
    });
    mesh.instanceMatrix.needsUpdate=true;
    mesh.instanceColor.needsUpdate=true;
    mesh.computeBoundingSphere();
  },[items]);
  useFrame(({camera})=>{
    const mesh=ref.current;
    if(!coarse||!mesh.boundingSphere)return;
    // Matrices are in world space. Keep close petals and stamens at full detail.
    const distant=mesh.boundingSphere.distanceToPoint(camera.position)>16*camera.zoom;
    mesh.geometry=distant?coarse:geometry;
  },-1);
  const leaf=kind==='leaf'||kind==='pad';
  return <instancedMesh ref={ref} args={[geometry,undefined,items.length]}>
    <meshStandardMaterial side={DoubleSide} roughness={leaf?.67:.82} vertexColors={kind!=='stem'}
      defines={leaf?leafDefines:kind==='stem'?stemDefines:kind==='pod'?undefined:bloomDefines} onBeforeCompile={finish}/>
  </instancedMesh>;
}

export function LotusGarden({mask,season}){
  const root=useRef();
  const north=useRef();
  const east=useRef();
  const time=useMemo(()=>({value:0}),[]);
  const sites=useMemo(()=>beds(mask),[mask]);
  const broken=useMemo(bridgeBeds,[]);
  const jixianSites=useMemo(()=>jixianBeds(mask),[mask]);
  const lakeside=useMemo(()=>plants(jixianSites,season.name,true),[jixianSites,season]);
  const groups=useMemo(()=>plants(sites,season.name),[sites,season]);
  const reeds=useMemo(()=>plants(broken,season.name,true),[broken,season]);
  const finish=useMemo(()=>pondShader(time),[time]);
  const geometry=useMemo(()=>({
    stem:new CylinderGeometry(.8,1,1,5,1,true).translate(0,.5,0),
    leaf:leafMesh(false),pad:leafMesh(true),pod:flowerMesh('pod'),
    bud:flowerMesh('bud'),half:flowerMesh('half'),open:flowerMesh('open'),
    leafFar:leafMesh(false,true),padFar:leafMesh(true,true),budFar:flowerMesh('bud',true),
    halfFar:flowerMesh('half',true),openFar:flowerMesh('open',true)
  }),[]);
  useEffect(()=>()=>Object.values(geometry).forEach(g=>g.dispose()),[geometry]);
  useFrame(({camera},delta)=>{
    time.value+=delta;
    const p=camera.position;
    root.current.visible=Math.hypot(p.x-430,p.y,p.z-311)<120*camera.zoom+32;
    north.current.visible=Math.hypot(p.x-duanqiao.x,p.y,p.z-duanqiao.z)<91*camera.zoom+23;
    east.current.visible=Math.hypot(p.x-jixian.x,p.y,p.z-jixian.z)<95*camera.zoom+20;
  },-1);
  const stands=({key,kind,items})=>
    <Stands key={key} kind={kind} geometry={geometry[kind]} coarse={geometry[kind+'Far']} items={items} finish={finish}/>;
  return <>
    <group ref={root} name="岳湖荷塘">{groups.map(stands)}</group>
    <group ref={north} name="北里湖断桥荷区">{reeds.map(stands)}</group>
    <group ref={east} name="集贤亭荷塘">{lakeside.map(stands)}</group>
  </>;
}
