import React,{useEffect,useLayoutEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import {Color,DynamicDrawUsage,Object3D,Vector4} from 'three';
import {fishSite} from './data.js';
import {poolVertex,poolFragment,bedFragment} from './FishPond.js';
import {advanceSchool,carpGeometry,carpFinish,school} from './RedCarp.js';

// Only the garden architecture and planting go into the lake's reflected pass.
// Keep the bottom, swimming fish and transparent surface in the main pass.
export function FishWater({uniforms,period,season}){
  const mesh=useRef(),shadow=useRef();
  const geometry=useMemo(carpGeometry,[]);
  const fish=useMemo(school,[]);
  const clock=useMemo(()=>({value:0}),[]);
  const finish=useMemo(()=>carpFinish(clock,uniforms),[clock,uniforms]);
  const water=useMemo(()=>({
    waves:uniforms.waves,reflection:uniforms.reflection,resolution:uniforms.resolution,
    time:uniforms.time,pond:uniforms.pond,tint:{value:new Color()},
    rings:{value:Array.from({length:5},()=>new Vector4(0,0,2,0))}
  }),[uniforms]);
  const object=useMemo(()=>new Object3D(),[]);
  useLayoutEffect(()=>{water.tint.value.copy(period.waterLight)},[water,period]);
  useLayoutEffect(()=>{
    const color=new Color();
    fish.forEach(({tint},i)=>mesh.current.setColorAt(i,color.set(tint)));
    mesh.current.instanceColor.needsUpdate=true;
    mesh.current.instanceMatrix.setUsage(DynamicDrawUsage);
    shadow.current.instanceMatrix.setUsage(DynamicDrawUsage);
  },[fish]);
  useEffect(()=>()=>geometry.dispose(),[geometry]);
  useFrame(({camera},delta)=>{
    const p=camera.position;
    const near=Math.hypot(p.x-fishSite.x,p.y,p.z-fishSite.z)/camera.zoom<115;
    mesh.current.visible=shadow.current.visible=near;
    if(!near)return;
    const dt=Math.min(delta,.1)*(season.name==='冬' ? .56 : 1);
    clock.value+=dt;
    const t=clock.value,rings=water.rings.value;
    for(const ring of rings)ring.z+=dt;
    advanceSchool(fish,t);
    for(let i=0;i<fish.length;i++){
      const f=fish[i],dir=f.heading,pos=object.position.copy(f.position);
      // A few carp rise to feed. A ripple remains where the snout touched
      // the surface, even after the fish moves away from it.
      const rise=(t+f.phase)%3.38;
      if(i%13===3&&rise<1.52){
        const lift=Math.sin(Math.PI*rise/1.52)**4;
        pos.y+=(-.069-pos.y)*lift;
        if(rise>=.73&&rise-dt<.73){
          const r=rings.find(r=>r.z>1.62);
          if(r)r.set(pos.x+.38*dir.x*f.size,pos.z+.38*dir.z*f.size,0,.8);
        }
      }
      object.rotation.set(0,Math.atan2(dir.x,dir.z),0);
      object.scale.setScalar(f.size);
      object.updateMatrix();
      mesh.current.setMatrixAt(i,object.matrix);
      pos.y=-.564;
      pos.x-=.1;pos.z-=.14;
      object.scale.set(f.size*.62,1,f.size*1.28);
      object.updateMatrix();
      shadow.current.setMatrixAt(i,object.matrix);
    }
    mesh.current.instanceMatrix.needsUpdate=true;
    shadow.current.instanceMatrix.needsUpdate=true;
  },-1);
  return <group name="红鱼池" position={[fishSite.x,0,fishSite.z]}>
    <mesh position={[0,-.59,8]} rotation-x={-Math.PI/2}>
      <planeGeometry args={[32,32]}/>
      <shaderMaterial uniforms={water} vertexShader={poolVertex} fragmentShader={bedFragment}/>
    </mesh>
    <instancedMesh ref={mesh} args={[geometry,undefined,fish.length]} frustumCulled={false}>
      <meshStandardMaterial vertexColors side={2} roughness={.43} onBeforeCompile={finish}/>
    </instancedMesh>
    <instancedMesh ref={shadow} args={[undefined,undefined,fish.length]} frustumCulled={false} renderOrder={1}>
      <planeGeometry/>
      <shaderMaterial transparent depthWrite={false} side={2} vertexShader={`
        varying vec2 coord;
        void main(){
          coord=uv-.5;
          gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position.x,0.,position.y,1.);
        }
      `} fragmentShader={`
        varying vec2 coord;
        void main(){gl_FragColor=vec4(.013,.049,.026,.49*(1.-smoothstep(.08,.5,length(coord))));}
      `}/>
    </instancedMesh>
    <mesh position={[0,.003,8]} rotation-x={-Math.PI/2} renderOrder={2}>
      <planeGeometry args={[32,32]}/>
      <shaderMaterial transparent depthWrite={false} uniforms={water} vertexShader={poolVertex} fragmentShader={poolFragment}/>
    </mesh>
  </group>;
}
