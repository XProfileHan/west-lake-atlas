import React,{useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import {BoxGeometry,BufferGeometry,Color,CylinderGeometry,DoubleSide,Float32BufferAttribute,
  InstancedBufferAttribute,InstancedBufferGeometry,PlaneGeometry,Quaternion,Vector3} from 'three';
import {width,height} from './terrain.js';
import {mountainHeight} from './Mountains.jsx';
import {randomStream} from './Groves.js';
import {lightingShader} from './timeOfDay.js';

// The two crowns in the elevation tiles. The inscription at Hongchun Bridge
// is the map pin, not the midpoint of the view.
const north=[-37,368],south=[268,734];

export function peaksView(aspect){
  const [x,y,z]=aspect<.96?[638,40,208]:[588,32,349];
  const bearing=([u,v])=>Math.atan2(v-z,x-u);
  const left=bearing(south),right=bearing(north);
  const axis=(left+right)/2;
  const dx=460*Math.cos(axis),dz=-460*Math.sin(axis);
  const zoom=Math.min(1.24,aspect*.3839/Math.tan((left-right)*.695));
  return [x-dx,22,z-dz,dx,y-22,dz,zoom];
}

// Preserve the atlas UVs, shore grading and all roads inside the original
// rectangle. Add coarser rows only where the elevation tiles continue.
export function ridgeTerrain(terrain){
  const {widthSegments:w,heightSegments:h}=terrain.parameters;
  const cols=w+90,rows=h+96;
  const plane=new PlaneGeometry(1,1,cols,rows);
  const source=terrain.attributes.position;
  const {position,uv}=plane.attributes;
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const id=j*(cols+1)+i;
    const x=i<90?(i-90)*4:(i-90)*width/w;
    const z=j>h?height+4*(j-h):j*height/h;
    const y=i>=90&&j<=h?source.getY(j*(w+1)+i-90):mountainHeight(x,z);
    position.setXYZ(id,x,y,z);
    uv.setXY(id,x/width,1-z/height);
  }
  plane.computeVertexNormals();
  return plane;
}

export function ridgeTrees(){
  const trees=[],rand=randomStream(7984);
  for(let v=112;v<954;v+=3.32)for(let u=-236;u<540;u+=3.32){
    if(u>140&&v<732)continue;
    const x=u+3*rand(),z=v+3*rand();
    const y=mountainHeight(x,z);
    if(y<15||rand()<.09||Math.abs(x+37)<8&&Math.abs(z-367)<9)continue;
    const h=2.65+rand()*3.74;
    trees.push({x,y:y-.48,z,height:h,width:h*1.48,species:rand()*.86,seed:rand()});
  }
  return trees;
}

// The modern north summit has a pair of lattice aerials and a group of
// tiled roofs. Bake them into one mesh for the long view across the lake.
function summitGeometry(snow){
  const pos=[],colors=[],box=new BoxGeometry(),tube=new CylinderGeometry(1,1,1,8);
  const up=new Vector3(0,1,0),point=new Vector3(),rotation=new Quaternion();
  function add(a,b,width,depth,color,shape=box){
    const start=new Vector3(...a),end=new Vector3(...b),tint=new Color(color);
    const center=start.clone().lerp(end,.5);
    const dir=end.sub(start),length=dir.length();
    rotation.setFromUnitVectors(up,dir.normalize());
    const {index,attributes}=shape;
    for(let i=0;i<index.count;i++){
      point.fromBufferAttribute(attributes.position,index.getX(i));
      point.set(point.x*width,point.y*length,point.z*depth).applyQuaternion(rotation).add(center);
      pos.push(point.x,point.y,point.z);
      colors.push(tint.r,tint.g,tint.b);
    }
  }
  function aerial(x,z,h){
    const y=mountainHeight(x,z)-1;
    const level=(t,i)=>{
      const r=(.063-.055*t)*h;
      return [x+r*Math.cos(i*Math.PI/2),y+t*h*.66,z+r*Math.sin(i*Math.PI/2)];
    };
    for(let side=0;side<4;side++){
      add(level(0,side),level(1,side),.146,.146,'#43545c');
      for(let k=0;k<8;k++){
        const low=k/8,high=(k+1)/8;
        add(level(low,side),level(low,side+1),.09,.09,'#647379');
        add(level(low,side),level(high,side+1),.075,.075,'#596872');
        add(level(high,side),level(low,side+1),.075,.075,'#596872');
      }
    }
    for(const t of [.37,.54,.66]){
      const r=h*(.07-.042*t);
      add([x,y+t*h,z],[x,y+t*h+.26,z],r,r,'#505b61',tube);
    }
    for(let i=0;i<7;i++){
      const r=.23-i*.022;
      add([x,y+h*(.66+i*.05),z],[x,y+h*(.71+i*.05),z],r,r,i%2?'#e2d7c3':'#a24030',tube);
    }
  }
  aerial(-42,365,21);
  aerial(-33,372,14.7);
  for(const [x,z,w,d] of [[-38,369,5.9,4.6],[-36,363,5,3.9],[-31,368,3.6,5.8]]){
    const y=mountainHeight(x,z)+2.5;
    add([x,y-6,z],[x,y,z],w,d,'#b2895c');
    add([x,y-.44,z],[x,y,z],w+.54,d+.55,'#4e392c');
    for(let j=0;j<6;j++){
      const t=j/6,ridge=snow?'#d9e0e0':'#38414a';
      add([x,y+t*1.6,z],[x,y+(t+1/6)*1.6,z],(w+1.6)*(1-.6*t),(d+1.6)*(1-t),ridge);
    }
    add([x,y+1.58,z],[x,y+1.77,z],w*.74,.36,'#49545b');
  }
  box.dispose();tube.dispose();
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(pos,3));
  g.setAttribute('color',new Float32BufferAttribute(colors,3));
  g.computeVertexNormals();
  return g;
}

export function NorthSummit({snow}){
  const geometry=useMemo(()=>summitGeometry(snow),[snow]);
  return <mesh geometry={geometry}><meshStandardMaterial vertexColors flatShading/></mesh>;
}

// Separate overlapping wisps at different depths. Terrain and canopy occlude
// them naturally. All layers share the wind, with smaller eddies at the edges.
function cloudBanks(){
  const rand=randomStream(83143),centers=[],sizes=[];
  function bank(x,y,z,count,span,spread,scale,opacity){
    for(let i=0;i<count;i++){
      const t=rand()-.5;
      centers.push(x+(rand()-.5)*spread,y+Math.sin(t*8)*5+rand()*9-4,z+t*span);
      sizes.push((85+rand()*164)*scale,(17+rand()*36)*scale,rand()*63,opacity*(.48+rand()*.52));
    }
  }
  // Low stratus above the valleys, then the two higher windward veils.
  bank(125,36,519,52,720,360,1.05,.63);
  bank(-86,71,570,38,690,145,1.25,.67);
  bank(110,65,606,21,208,161,.97,.68);
  bank(north[0]+45,80,north[1],21,208,99,.82,.54);
  bank(south[0]+28,58,south[1]-58,24,248,104,.86,.56);
  bank(302,22,492,26,518,108,.86,.48);
  bank(-52,109,704,48,446,115,1.48,.74);
  bank(351,9,369,21,240,85,.75,.34);
  bank(north[0]+36,96,north[1]-6,9,185,36,.88,.64);
  bank(south[0]+31,75,south[1]-35,8,181,34,.91,.63);
  const quad=new PlaneGeometry(1,1);
  const g=new InstancedBufferGeometry();
  g.setIndex(quad.index);
  g.setAttribute('position',quad.attributes.position);
  g.setAttribute('center',new InstancedBufferAttribute(new Float32Array(centers),3));
  g.setAttribute('shape',new InstancedBufferAttribute(new Float32Array(sizes),4));
  g.instanceCount=centers.length/3;
  return g;
}

export function PeakClouds({waves,daylight}){
  const geometry=useMemo(cloudBanks,[]);
  const material=useRef();
  useFrame(({clock})=>{material.current.uniforms.time.value=clock.elapsedTime;});
  return <mesh geometry={geometry} frustumCulled={false} renderOrder={18}>
    <shaderMaterial ref={material} transparent depthWrite={false} side={DoubleSide} forceSinglePass
      uniforms={{waves,daylight,time:{value:0}}}
      vertexShader={`
        uniform float time;
        attribute vec3 center;
        attribute vec4 shape;
        varying vec2 local,uvCloud;
        varying float opacity;
        void main(){
          float phase=shape.z+time*.092;
          float surge=sin(time*.19+center.z*.01);
          float lift=mix(4.,10.,smoothstep(49.,88.,center.y));
          vec3 p=center+vec3(6.*sin(phase*.74),3.*sin(phase)+lift*surge,22.*sin(phase*.61));
          vec4 mv=viewMatrix*vec4(p,1.);
          float pitch=abs(viewMatrix[1].z);
          vec2 size=vec2(shape.x,mix(shape.y,shape.x*.51,pitch));
          local=position.xy*2.;
          uvCloud=shape.z*.175+position.xy*size*vec2(.00043,.00076);
          uvCloud.x-=time*.00069;
          opacity=shape.w*(.78+.22*cos(phase))*smoothstep(0.,65.,-mv.z);
          mv.xy+=position.xy*size;
          gl_Position=projectionMatrix*mv;
        }
      `} fragmentShader={`
        uniform sampler2D waves;
        uniform float time;
        varying vec2 local,uvCloud;
        varying float opacity;
        ${lightingShader}
        float noise(vec2 p){return texture2D(waves,p).b;}
        void main(){
          float r=dot(local,local);
          if(r>1.)discard;
          vec2 uv=uvCloud;
          uv.y+=.007*(noise(uv*.8)-.5);
          float field=noise(uv)*.52+noise(uv*2.32+time*.00015)*.27
               +noise(uv*5.68)*.14+noise(uv*12.18-time*.0004)*.07;
          float alpha=opacity*smoothstep(.18,.74,field-.38*r)*(1.-smoothstep(.36,1.,r));
          vec3 color=mix(daylight.mist,daylight.cloud,.36+.27*local.y);
          gl_FragColor=vec4(color*(.8+.23*field+.16*local.y),alpha);
          #include <colorspace_fragment>
        }
      `}/>
  </mesh>;
}
