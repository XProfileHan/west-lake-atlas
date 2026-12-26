import React,{useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import {CanvasTexture,Color,DoubleSide,Float32BufferAttribute,InstancedBufferAttribute,InstancedBufferGeometry,PlaneGeometry} from 'three';
import {mistShader} from './Atmosphere.jsx';
import {lightingShader} from './timeOfDay.js';
import {randomStream} from './Groves.js';

// Each tile is a mass of overlapping leaf sprays. Bake local occlusion and
// diffuse skylight into luminance, so the same canopy works in every season.
function foliageAtlas(){
  const canvas=document.createElement('canvas'),size=384;
  canvas.width=canvas.height=size*2;
  const ctx=canvas.getContext('2d'),rng=randomStream(3701);
  for(let i=0;i<4;i++){
    const ox=(i%2+.5)*size,oy=(Math.floor(i/2)+.5)*size;
    const sprays=[];
    for(let j=0;j<118;j++){
      const a=j*2.4,d=Math.sqrt(rng()),r=(120+18*Math.sin(5*a+i)+12*Math.cos(9*a)+rng()*16)*d;
      const x=Math.cos(a)*r,y=Math.sin(a)*r;
      sprays.push({x,y,r:13+rng()*23,depth:Math.sqrt(1-d*d)+rng()*.52,light:rng()});
    }
    sprays.sort((a,b)=>a.depth-b.depth);
    for(const {x,y,r,light,depth} of sprays){
      const exposed=.47+.51*light+.21*depth-.0027*y-.0013*x;
      for(let j=0;j<246;j++){
        const a=rng()*6.28,d=r*Math.sqrt(rng());
        const dx=Math.cos(a)*d,dy=Math.sin(a)*d*.79;
        const h=(.69+rng()*2.06)*(i===1?.74:1);
        const tint=Math.min(255,Math.round(159*exposed*(.54+.84*rng()-.65*dy/r)));
        ctx.fillStyle='rgb('+tint+','+tint+','+tint+')';
        ctx.beginPath();
        ctx.ellipse(ox+x+dx,oy+y+dy,h*.79,h*1.38,a*.6,0,Math.PI*2);
        ctx.fill();
      }
    }
  }
  return new CanvasTexture(canvas);
}

const tints={
  春:['#234235','#435e3b','#576c3e','#768149','#889452'],
  夏:['#29473f','#405e44','#546e45','#66804c','#739258'],
  秋:['#324d43','#546245','#7b813e','#c08444','#a75b36'],
  冬:['#4e625d','#627571','#879590','#ada69a','#918779']
};

// Four lobes grow out from a common fork. Centres are fixed in world space,
// including in the reflected pass. Only individual sprays face the viewer.
function crowns(trees){
  const geometry=new InstancedBufferGeometry();
  const quad=new PlaneGeometry(1,1);
  geometry.setIndex(quad.index);
  geometry.setAttribute('position',quad.attributes.position);
  geometry.setAttribute('uv',quad.attributes.uv);
  const centers=[],sizes=[],tones=[];
  const rng=randomStream(781);
  for(const {x,y,z,height:h,width:w,species,seed,shrub,spray} of trees){
    const phase=seed*Math.PI*2;
    for(let j=0;j<(spray?1:shrub?2:4);j++){
      const a=phase+2.0944*j;
      const r=j?w*(.166+rng()*.11):0;
      const span=w*(j?.55+rng()*.29:spray?1:.76);
      const tall=h*(shrub?1.25:j?.46+rng()*.24:.61);
      centers.push(x+r*Math.cos(a),y+h*(shrub?.46:j?.51+rng()*.19:.768),z+r*Math.sin(a));
      sizes.push(span,tall,rng()-.5,Math.floor(rng()*4));
      tones.push(species,(.76+.46*seed)*(j?.56+rng()*.46:1.17),spray?2:shrub?1:0);
    }
  }
  geometry.setAttribute('center',new InstancedBufferAttribute(new Float32Array(centers),3));
  geometry.setAttribute('shape',new InstancedBufferAttribute(new Float32Array(sizes),4));
  geometry.setAttribute('tone',new InstancedBufferAttribute(new Float32Array(tones),3));
  geometry.instanceCount=centers.length/3;
  return geometry;
}

function trunks(trees){
  const geometry=new InstancedBufferGeometry(),roots=[],size=[],vertices=[],indices=[];
  function fork(x,y,z,a,b,c,r){
    const start=vertices.length/3;
    for(let k=0;k<4;k++){
      const u=r*Math.cos(k*Math.PI/2),v=r*Math.sin(k*Math.PI/2);
      vertices.push(x+u,y,z+v,a+u*.46,b,c+v*.46);
      const i=start+2*k,j=start+2*((k+1)%4);
      indices.push(i,i+1,j,j,i+1,j+1);
    }
  }
  fork(0,-.075,0,.022,.43,0,.029);
  for(let j=0;j<3;j++){
    fork(.021,.37,0,.165*Math.cos(j*2.0944),.52,.165*Math.sin(j*2.0944),.014);
  }
  for(const {x,y,z,width,height,seed,shrub} of trees){
    if(shrub)continue;
    roots.push(x,y,z);
    size.push(width,height,seed*6.283);
  }
  geometry.setIndex(indices);
  geometry.setAttribute('position',new Float32BufferAttribute(vertices,3));
  geometry.setAttribute('root',new InstancedBufferAttribute(new Float32Array(roots),3));
  geometry.setAttribute('size',new InstancedBufferAttribute(new Float32Array(size),3));
  geometry.instanceCount=roots.length/3;
  return geometry;
}

const fog=()=>({fogDensity:{value:0},fogColor:{value:new Color()}});
export function Woodland({trees,season,period,daylight,waves,mist}){
  const atlas=useMemo(foliageAtlas,[]);
  const trunksRef=useRef();
  useFrame(({camera})=>{
    trunksRef.current.visible=camera.position.y/camera.zoom<185;
  },-1);
  const foliage=useMemo(()=>crowns(trees),[trees]);
  const stems=useMemo(()=>trunks(trees),[trees]);
  const bark=useMemo(()=>new Color('#463d34').multiply(period.landLight),[period]);
  const uniforms=useMemo(()=>({...fog(),waves,daylight,atlas:{value:atlas},winter:{value:Number(season.name==='冬')},
    colors:{value:tints[season.name].map(c=>new Color(c))}}),[atlas,season,daylight,waves]);
  useEffect(()=>()=>atlas.dispose(),[atlas]);
  return <>
    <mesh ref={trunksRef} geometry={stems} frustumCulled={false}>
      <meshBasicMaterial color={bark} side={DoubleSide} onBeforeCompile={shader=>{stemShader(shader);mist(shader)}}/>
    </mesh>
    <mesh geometry={foliage} frustumCulled={false}>
      <shaderMaterial uniforms={uniforms} side={DoubleSide} fog vertexShader={`
        attribute vec3 center,tone;
        attribute vec4 shape;
        ${lightingShader}
        uniform vec3 colors[5];
        uniform float winter;
        varying vec2 leaf;
        varying vec3 tint;
        varying float frost,porosity;
        varying vec3 world;
        #include <fog_pars_vertex>
        void main(){
          vec4 mv=modelViewMatrix*vec4(center,1.);
          float flip=sign(modelMatrix[1].y);
          float above=abs(viewMatrix[1].z);
          vec2 span=vec2(shape.x,mix(shape.y,shape.x,above*above));
          float a=shape.z*.65,c=cos(a),s=sin(a);
          vec2 offset=mat2(c,s,-s,c)*(position.xy*span);
          mv.xy+=vec2(offset.x,flip*offset.y);
          gl_Position=projectionMatrix*mv;
          vFogDepth=-mv.z;
          world=center+vec3(0.,offset.y,0.);
          leaf=(uv+vec2(mod(shape.w,2.),floor(shape.w*.5)))*.5;
          float n=tone.x*3.999;
          vec2 sunAxis=(mat3(viewMatrix)*daylight.sun).xy;
          float rim=max(0.,dot(position.xy,sunAxis));
          vec3 light=daylight.landLight+daylight.sunlight*(rim*daylight.lowSun*(.94-.54*daylight.afterglow));
          tint=mix(colors[int(n)],colors[int(n)+1],fract(n))*tone.y*light;
          porosity=max(0.,tone.z-1.);
          tint*=mix(1.,.84,min(tone.z,1.));
          frost=winter*(.22+.75*tone.x);
        }
      `} fragmentShader={`
        uniform sampler2D atlas,waves;
        ${lightingShader}
        varying vec2 leaf;
        varying vec3 tint;
        varying float frost,porosity;
        varying vec3 world;
        #include <fog_pars_fragment>
        ${mistShader}
        void main(){
          vec4 sampleLeaf=texture2D(atlas,leaf);
          if(sampleLeaf.a<.31+.15*frost)discard;
          float d=sampleLeaf.r/mix(sampleLeaf.a,1.,.17);
          vec3 p=fract(floor(leaf.xyx*1024.)*vec3(.1031,.11369,.13787));
          p+=dot(p,p.yzx+19.19);
          float grain=fract((p.x+p.y)*p.z);
          float edge=smoothstep(.18,.51,length(fract(leaf*2.)-.5));
          if(grain<porosity*(.045+edge*.55))discard;
          d*=.82+.36*grain;
          vec3 color=tint*(.095+2.47*d*d)+daylight.landLight*vec3(.007,.011,.014);
          color=mix(color,daylight.landLight*vec3(.85,.90,.93),frost*smoothstep(.56,.94,d));
          gl_FragColor=vec4(valleyMist(color,world),1.);
          #include <colorspace_fragment>
          #include <fog_fragment>
        }
      `}/>
    </mesh>
  </>;
}

function stemShader(shader){
  shader.vertexShader='attribute vec3 root,size;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    float c=cos(size.z),s=sin(size.z);
    vec3 transformed=position*size.xyx;
    transformed.xz=mat2(c,s,-s,c)*transformed.xz;
    transformed+=root;
  `);
}
