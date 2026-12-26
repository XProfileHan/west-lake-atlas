import { useMapInput } from './mapInput.js';
import React, { useEffect, useLayoutEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { PerspectiveCamera } from '@react-three/drei';
import { MathUtils, Spherical, Vector3 } from 'three';
import { ground } from './terrain.js';

function place(camera, view) {
  const aspect=camera.aspect;
  const fit=Math.max(1,1.55/aspect);
  camera.rotation.order='YXZ';
  camera.zoom=1;
  if(view?.focus){
    const [x,y,z,dx,dy,dz,lens=1]=view.focus;
    camera.zoom=lens;
    const distance=Math.max(1,view.portraitFit/aspect);
    camera.position.set(x+dx*distance,y+dy*distance,z+dz*distance);
    camera.lookAt(x,y,z);
  }else if(view?.id){
    const {x,z,yaw}=view;
    camera.position.set(x+23*fit*Math.sin(yaw+.11),2.36+2.35*fit,z+23*fit*Math.cos(yaw+.11));
    camera.lookAt(x,2.36,z);
  }else if(view==='mountain'){
    camera.position.set(537+16*fit,13+126*fit,145+143*fit);
    camera.lookAt(537,13,145);
  }else if(view){
    camera.position.set(638+18*fit,1.35+11*fit,168+25*fit);
    camera.lookAt(638,1.35,168);
  }else{
    const distance=850*Math.max(1,1.05/aspect);
    camera.position.set(520, distance*.83,410+distance*.558);
    camera.lookAt(520,0,410);
  }
  camera.updateProjectionMatrix();
}

function zoom(camera,factor){
  camera.zoom=MathUtils.clamp(camera.zoom*factor,camera.userData.minZoom,8);
  camera.updateProjectionMatrix();
}

const shortestTurn=angle=>Math.atan2(Math.sin(angle),Math.cos(angle));

function approach(camera,view){
  const target=new Vector3().fromArray(view.focus);
  const start=new Spherical().setFromVector3(camera.position.clone().sub(target));
  const {x:pitch,y:yaw}=camera.rotation;
  const lens=camera.zoom;
  const endCamera=camera.clone();
  place(endCamera,view);
  const distance=camera.position.distanceTo(endCamera.position);
  const end=new Spherical().setFromVector3(endCamera.position.sub(target));
  const turn=shortestTurn(end.theta-start.theta);
  const duration=MathUtils.clamp(600+220*Math.log1p(distance),650,2200);
  const lift=Math.min(.48,distance/300);
  const radius=Math.max(.1,start.radius);
  let began;
  return now=>{
    began??=now;
    const t=MathUtils.smootherstep(now-began,0,duration);
    // Shrinking the radius geometrically keeps the last metres unhurried.
    const r=radius*Math.pow(end.radius/radius,t);
    const theta=start.theta+turn*t;
    const phi=Math.max(.02,MathUtils.lerp(start.phi,end.phi,t)-lift*4*t*(1-t));
    camera.position.setFromSphericalCoords(r,phi,theta).add(target);
    const look=MathUtils.smoothstep(t,0,.5);
    camera.rotation.set(
      MathUtils.lerp(pitch,phi-Math.PI/2,look),
      yaw+shortestTurn(start.theta-yaw)*look+turn*t,0,'YXZ'
    );
    camera.zoom=MathUtils.lerp(lens,endCamera.zoom,t);
    camera.updateProjectionMatrix();
    return t===1;
  };
}

export function FreeCamera({closeUp,command}){
  const ref=useRef();
  useMapInput(ref,closeUp,command);
  const canvas=useThree(state=>state.gl.domElement);
  const taps=useRef(new Set());
  const keys=useRef(new Set());
  const direction=useRef(new Vector3());
  const flight=useRef(null);
  const {width,height}=useThree(state=>state.size);
  const aspect=width/height;
  const panorama=useRef(null);
  function interrupt(){
    flight.current=null;
    if(panorama.current)panorama.current.manual=true;
  }
  useLayoutEffect(()=>{
    const camera=ref.current;
    camera.aspect=canvas.clientWidth/canvas.clientHeight;
    // A portrait panorama may open wider than the usual zoom limit.
    const lens=closeUp?.focus?.[6]??1;
    camera.userData.minZoom=closeUp?.panorama?Math.min(.62,lens*.8):.62;
    panorama.current=closeUp?.panorama?{ratio:lens/camera.aspect,lens,aspect:camera.aspect,height:canvas.clientHeight,...closeUp.panorama}:null;
    flight.current=null;
    if(closeUp?.scenic && !window.matchMedia('(prefers-reduced-motion: reduce)').matches){
      flight.current=approach(camera,closeUp);
    }else place(camera,closeUp);
  },[closeUp,canvas]);
  // Keep wide scenes in frame on rotation, preserving any manual pan and zoom.
  useLayoutEffect(()=>{
    const last=panorama.current;
    if(!last||!aspect||!height||(last.aspect===aspect&&last.height===height))return;
    last.aspect=aspect;
    last.height=height;
    const camera=ref.current;
    const focus=last.view?.(aspect,height);
    const lens=focus?.[6]??Math.min(last.max,last.ratio*aspect);
    camera.userData.minZoom=Math.min(.62,lens*.8);
    if(focus&&!last.manual){
      // Recompose the preset only until the visitor moves the camera.
      flight.current=null;
      camera.aspect=aspect;
      place(camera,{...closeUp,focus});
    }else{
      camera.zoom=MathUtils.clamp(camera.zoom*lens/last.lens,camera.userData.minZoom,8);
      camera.updateProjectionMatrix();
    }
    last.lens=lens;
  },[aspect,height,closeUp]);
  useEffect(()=>{
    if(command.action)interrupt();
    if(command.action==='reset') place(ref.current,null);
    if(command.action==='in'||command.action==='out') zoom(ref.current,command.action==='in'?1.25:.8);
  },[command]);
  useEffect(()=>{
    const camera=ref.current;

    const active=keys.current;
    const reset=()=>{active.clear();taps.current.clear();};
    function down(event){
      if(event.ctrlKey||event.metaKey||event.altKey||event.target.closest('select,input,textarea')) return;
      if(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','ShiftLeft','ShiftRight'].includes(event.code)){
        if(!event.repeat) taps.current.add(event.code);
        active.add(event.code);
      }
    }
    const listeners=[
      [canvas,'pointerdown',interrupt],[canvas,'wheel',interrupt],
      [window,'keydown',down],[window,'keyup',e=>active.delete(e.code)],[window,'blur',reset]
    ];
    for(const [target,type,fn] of listeners) target.addEventListener(type,fn,{passive:false});
    return ()=>{
      reset();
      for(const [target,type,fn] of listeners) target.removeEventListener(type,fn);
    };
  },[canvas]);
  useFrame((_,dt)=>{
    const camera=ref.current;
    const pressed=code=>Number(keys.current.has(code)||taps.current.has(code));
    const fast=pressed('ShiftLeft')||pressed('ShiftRight');
    const speed=MathUtils.clamp(camera.position.y*.56,3,480)*(fast?3:1);
    const travel=direction.current.set(pressed('KeyD')-pressed('KeyA'),0,pressed('KeyS')-pressed('KeyW'));
    travel.applyQuaternion(camera.quaternion);
    travel.y+=pressed('KeyE')-pressed('KeyQ');
    taps.current.clear();
    if(travel.lengthSq()>0)interrupt();
    if(flight.current?.(performance.now()))flight.current=null;
    const pos=camera.position;
    pos.addScaledVector(travel.normalize(),speed*Math.min(dt,.09));
    pos.y=MathUtils.clamp(pos.y,ground(pos.x,pos.z)*.34+.65,4500);
    camera.updateMatrixWorld();
  },-1);
  return <PerspectiveCamera ref={ref} makeDefault fov={42} near={.08} far={9000}/>;
}
