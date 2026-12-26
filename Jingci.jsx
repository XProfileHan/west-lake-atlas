import React,{useMemo,useRef,useEffect} from 'react';
import {useFrame} from '@react-three/fiber';
import {BufferGeometry,CanvasTexture,DoubleSide,Float32BufferAttribute,SRGBColorSpace} from 'three';
import {jingci,belfry,templeWorld} from './data.js';
import {templeModel} from './JingciModel.js';
import {randomStream,cluster} from './Groves.js';

const pi=Math.PI;
export function bellView(aspect,height=window.innerHeight){
  const portrait=Math.min(1,Math.max(0,(1.35-aspect)/.61));
  const lens=Math.min(.635,aspect*1.02);
  // In a short viewport reserve the height of the controls above the ridge.
  // Its projected Y in this view is approximately 0.5 - 0.57 * zoom.
  const width=aspect*height;
  const twoRows=width<=640&&(width<560||height>490);
  const lift=Math.min(.13,Math.max(0,(twoRows?130:76)/height-(.5-.57*lens)));
  const focus=templeWorld(-5.63-.47*portrait,4.61-.34*portrait+7.4*lift,2.83-1.87*portrait);
  const eye=templeWorld(4.55,4.15,-2.34-.74*portrait);
  return [...focus,...eye.map((v,i)=>v-focus[i]),lens*(1-1.27*lift)];
}

function surface(w,h,paint){
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  paint(canvas.getContext('2d'),w,h);
  const texture=new CanvasTexture(canvas);
  texture.colorSpace=SRGBColorSpace;
  texture.anisotropy=4;
  return texture;
}

function plaque(text){
  return surface(768,228,(ctx,w,h)=>{
    ctx.fillStyle='#301c1b';ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#172a29';ctx.fillRect(9,9,w-18,h-18);
    ctx.strokeStyle='#d7a55c';
    for(const pad of [6,15,24]){
      ctx.lineWidth=pad===15?5:2;ctx.strokeRect(pad,pad,w-2*pad,h-2*pad);
    }
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='bold 156px KaiTi,STKaiti,SimSun,serif';
    ctx.fillStyle='#f8d38b';
    [...text].forEach((c,i)=>ctx.fillText(c,w-118-177*i,h*.54));
  });
}

function paving(snow){
  return surface(1536,1024,(ctx,w,h)=>{
    const rand=randomStream(104);
    ctx.fillStyle='#635e59';ctx.fillRect(0,0,w,h);
    for(let j=0;j<32;j++)for(let i=-1;i<25;i++){
      const tone=125+Math.round(23*rand());
      ctx.fillStyle='rgb('+tone+','+(tone-3)+','+(tone-7)+')';
      ctx.fillRect(i*64+(j%2)*32,j*32,63,31);
    }
    for(let j=0;j<220000;j++){
      ctx.fillStyle=rand()<.5?'#34302d21':'#efe6d623';
      ctx.fillRect(rand()*w,rand()*h,1+rand()*5,1+rand()*2);
    }
    for(const [x,z,r,d] of [[-6.1,.55,4.6,4.3],[0,1.17,1.72,1.5],[0,6,13,3.7],
      [0,-5.62,7,2.59],[8,.42,3.6,7],[-9,3.93,1.88,1.96],[-9,-3.6,2.4,2.4],[5.6,-3.59,2,2]]){
      ctx.save();ctx.translate(w*(.5+x/20.9),h*(.5+(z-.19)/13.88));ctx.scale(r*w/20.9,d*h/13.88);
      const shadow=ctx.createRadialGradient(0,0,0,0,0,1);
      shadow.addColorStop(0,'#19101ae0');shadow.addColorStop(.5,'#28161686');shadow.addColorStop(1,'#341f1800');
      ctx.fillStyle=shadow;ctx.fillRect(-1,-1,2,2);ctx.restore();
    }
    if(snow){
      ctx.fillStyle='#e4e9f2b8';
      for(let i=0;i<4200;i++){
        const x=rand()*w,y=rand()*h;
        if(Math.abs(x-w/2)<100||Math.abs(y-h/2)<250)continue;
        ctx.beginPath();ctx.ellipse(x,y,rand()*22,rand()*17,0,0,2*pi);ctx.fill();
      }
    }
  });
}

// The cast inscriptions are suggested by fine strokes, not a transcription.
function bronzeFinish(){
  return surface(2048,1024,(ctx,w,h)=>{
    const rng=randomStream(871);
    const metal=ctx.createLinearGradient(0,0,0,h);
    for(const [v,c] of [[0,'#313f3d'],[.16,'#819688'],[.37,'#64847d'],[.58,'#456964'],[.92,'#313e36'],[1,'#a68756']])metal.addColorStop(v,c);
    ctx.fillStyle=metal;ctx.fillRect(0,0,w,h);
    for(let i=0;i<148000;i++){
      ctx.fillStyle=rng()>.5?'#5cb8a321':'#27170930';
      ctx.fillRect(w*rng(),h*rng(),rng()*6,rng()*4);
    }
    for(let i=0;i<w;i+=16)for(let j=421;j<884;j+=18){
      if(j>624&&j<652)continue;
      ctx.fillStyle='#cdbe8b91';
      for(let k=0;k<6;k++)ctx.fillRect(i+rng()*7,j+rng()*9,k%2?6:1.4,k%2?1.4:6);
    }
    ctx.fillStyle='#d6ab59';
    for(const y of [192,201,397,404,633,640,896,956,997])ctx.fillRect(0,y,w,4);
    for(let i=0;i<8;i++){
      const x=(i+.5)*256;
      ctx.strokeStyle='#c3a562';ctx.lineWidth=4;ctx.strokeRect(x-69,226,138,133);
      ctx.font='bold 107px KaiTi,SimSun,serif';ctx.textAlign='center';
      ctx.fillText('淨慈禪寺'[i%4],x,329);
    }
    ctx.beginPath();
    for(let x=0;x<w;x+=64){
      ctx.moveTo(x,906);ctx.lineTo(x+51,906);ctx.lineTo(x+51,938);ctx.lineTo(x+25,938);
      ctx.lineTo(x+25,922);ctx.lineTo(x+37,922);ctx.moveTo(x+64,946);ctx.lineTo(x+11,946);ctx.lineTo(x+11,916);
    }
    ctx.strokeStyle='#dab76e';ctx.stroke();
  });
}

// Rolled, scalloped lip, straight flanks and a domed shoulder. The inner
// return at the mouth keeps the rim visibly thick when viewed from below.
function greatBell(){
  const rings=[[.47,.19],[.641,.092],[.678,.005],[.765,.005],[.765,.043],[.737,.089],
    [.695,.21],[.677,.29],[.648,.665],[.651,.676],[.665,.69],[.65,.709],[.627,1.129],
    [.636,1.15],[.626,1.164],[.607,1.413],[.579,1.577],[.554,1.645],[.514,1.72],
    [.451,1.785],[.361,1.839],[.247,1.873],[.105,1.893],[.001,1.9]];
  const pos=[],uv=[],indices=[],n=144;
  for(let j=0;j<rings.length;j++){
    const [r,h]=rings[j];
    for(let i=0;i<=n;i++){
      const a=i*2*pi/n,y=h+.044*Math.cos(8*a)*Math.max(0,1-h/.4);
      pos.push(r*Math.sin(a),y,r*Math.cos(a));
      uv.push(i/n,h/1.9);
      if(j&&i){const k=j*(n+1)+i;indices.push(k-n-2,k-n-1,k,k-n-2,k,k-1)}
    }
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new Float32BufferAttribute(uv,2));
  g.setIndex(indices);g.computeVertexNormals();return g;
}

// At impact the near end of the log travels from 0.92 to the bell's
// lower wall at radius 0.685. The ropes hang parallel throughout the swing.
const ropeLength=1.837;
const contact=Math.asin((1.592-.672-.685)/ropeLength);
const releaseRate=Math.acos(-contact/.36)/.4;

function BellChamber({bell,period}){
  const ropes=useRef(),striker=useRef(),swing=useRef();
  const body=useMemo(greatBell,[]),finish=useMemo(bronzeFinish,[]);
  useEffect(()=>()=>{body.dispose();finish.dispose()},[body,finish]);
  useFrame((_,dt)=>{
    const track=bell.current;
    // The attack in nanping-bell.mp3 is 2.576 seconds into each loop.
    const t=(track?.currentTime??0)-2.576;
    let angle=0;
    if(track&&!track.paused){
      if(t>=-.92&&t<-.4)angle=.18*(1+Math.cos(pi*(t+.4)/.52));
      else if(t>=-.4&&t<0)angle=.36*Math.cos(releaseRate*(t+.4));
      else if(t>=0)angle=-contact*Math.cos(5.55*t)*Math.exp(-2.34*t);
    }
    if(track?.paused)angle=ropes.current.children[0].rotation.x*Math.exp(-dt*7);
    for(const rope of ropes.current.children)rope.rotation.x=angle;
    striker.current.position.set(0,-ropeLength*Math.cos(angle),-ropeLength*Math.sin(angle));
    swing.current.rotation.z=t>0&&track&&!track.paused?Math.sin(16*t)*Math.exp(-t*2)*.002:0;
  });
  return <group position={[belfry.x,0,belfry.z]}>
    <group ref={swing} position={[0,5.219,0]}>
      <mesh geometry={body} position-y={-1.976}>
        <meshStandardMaterial map={finish} metalness={.28} roughness={.56} side={DoubleSide}
          emissive="#ffe6b8" emissiveMap={finish} emissiveIntensity={period.lamps*.32}/>
      </mesh>
      <mesh position-y={-.074}><torusGeometry args={[.132,.047,8,22]}/><meshStandardMaterial color="#836d42"/></mesh>
      {Array.from({length:8},(_,i)=>{
        const a=i*pi/4;
        return <mesh key={i} position={[.709*Math.sin(a),-1.834,.709*Math.cos(a)]} rotation-y={a}>
          <sphereGeometry args={[.084,16,10]}/><meshStandardMaterial color="#a18a53" roughness={.57}/>
        </mesh>;
      })}
    </group>
    <group position={[0,5.423,-1.592]}>
      <group ref={ropes}>
        {[-.524,.524].map(z=><group key={z} position-z={z}>
          <mesh position-y={-ropeLength/2}>
            <cylinderGeometry args={[.019,.022,ropeLength,8]}/><meshStandardMaterial color="#b74227"/>
          </mesh>
        </group>)}
      </group>
      <group ref={striker} position-y={-ropeLength}>
        <mesh rotation-x={pi/2}>
          <cylinderGeometry args={[.088,.088,1.344,24]}/><meshStandardMaterial color="#d74224" roughness={.49}/>
        </mesh>
        {[-.524,.524].map(z=><mesh key={z} position-z={z} rotation-x={pi/2}>
          <torusGeometry args={[.093,.028,8,18]}/><meshStandardMaterial color="#ffae4b"/>
        </mesh>)}
      </group>
    </group>
  </group>;
}

function carpentry(shader){
  shader.vertexShader='varying vec3 localTemple;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    localTemple=(instanceMatrix*vec4(position,1.)).xyz;
  `);
  shader.fragmentShader='varying vec3 localTemple;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 p=localTemple;
    float grain=fract(52.982*fract(dot(floor((p.xz+p.y*vec2(.36,.76))*147.),vec2(.06711,.00584))));
    diffuseColor.rgb*=.85+.23*grain;
    diffuseColor.rgb*=.56+.44*smoothstep(.1,.69,p.y);
  `);
}

function Tablet({words,at,angle,w,lamps}){
  const map=useMemo(()=>plaque(words),[words]);
  useEffect(()=>()=>map.dispose(),[map]);
  return <mesh position={at} rotation-y={angle}>
    <planeGeometry args={[w,w*.297]}/>
    <meshStandardMaterial map={map} emissiveMap={map} emissive="#ffdc91" emissiveIntensity={.36+lamps*.83}/>
  </mesh>;
}

export function Jingci({season,period,shapes,Batch,bell}){
  const root=useRef(),detail=useRef();
  const snow=season.name==='冬';
  const model=useMemo(()=>templeModel(snow),[snow]);
  const stone=useMemo(()=>paving(snow),[snow]);
  const needles=useMemo(()=>cluster('pine'),[]);
  useEffect(()=>()=>{model.surface.dispose();stone.dispose()},[model,stone]);
  useEffect(()=>()=>needles.dispose(),[needles]);
  useFrame(({camera})=>{
    const p=camera.position;
    const d=Math.hypot(p.x-jingci.x,p.z-jingci.z,p.y-jingci.y)/camera.zoom;
    root.current.visible=d<580;
    detail.current.visible=d<145;
  });
  const lamps=period.lamps;
  return <group ref={root} position={[jingci.x,jingci.y,jingci.z]} rotation-y={jingci.yaw} name="净慈寺">
    <mesh geometry={model.surface}>
      <meshStandardMaterial vertexColors flatShading roughness={.83} side={DoubleSide}/>
    </mesh>
    <Batch geometry={shapes.box} items={model.boxes} mist={carpentry}/>
    <Batch geometry={shapes.limbs} items={model.round} mist={carpentry}/>
    <Batch geometry={shapes.box} items={model.lit} lampColor={lamps?period.lampColor:'#8f806e'}/>
    <mesh rotation-x={-pi/2} position={[0,.065,.19]}>
      <planeGeometry args={[20.9,13.88]}/>
      <meshStandardMaterial map={stone} roughness={.87}/>
    </mesh>
    <group ref={detail}>
      <Batch geometry={needles} items={model.foliage}/>
      <Tablet at={[belfry.x+1.725,6.642,belfry.z]} angle={pi/2} w={1.842} words="南屏晚鐘" lamps={lamps}/>
      <Tablet at={[belfry.x,6.642,belfry.z-1.725]} angle={pi} w={1.842} words="南屏晚鐘" lamps={lamps}/>
      <Tablet at={[0,4.451,6.743]} angle={pi} w={2.541} words="大雄寶殿" lamps={lamps}/>
      <Tablet at={[0,2.102,-6.627]} angle={pi} w={2.041} words="淨慈禪寺" lamps={lamps}/>
      <BellChamber {...{bell,period}}/>
      <pointLight position={[belfry.x+1.56,4.76,belfry.z-.94]} color="#ffcd8a" intensity={1.28+2.62*lamps} distance={4.4}/>
      <pointLight position={[0,3.61,5.72]} color="#ffad56" intensity={lamps*4.81} distance={7.26}/>
    </group>
  </group>;
}
