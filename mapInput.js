import { useLayoutEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { MathUtils, Vector3 } from 'three';

const rotateCursor='url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2228%22 height=%2228%22 viewBox=%220 0 28 28%22%3E%3Cpath d=%22M22 10a9 9 0 1 0 0 9M22 3v8h-8%22 fill=%22none%22 stroke=%22white%22 stroke-width=%225%22/%3E%3Cpath d=%22M22 3v8h-8M22 10a9 9 0 1 0 0 9%22 fill=%22none%22 stroke=%22black%22 stroke-width=%222%22/%3E%3C/svg%3E") 14 14, move';

export function useMapInput(ref, resetKey, command, top=false){
  const canvas=useThree(state=>state.gl.domElement);
  const activeCamera=useThree(state=>state.camera);
  const coast=useRef(null);
  useLayoutEffect(()=>{coast.current=null;},[resetKey,command]);
  useLayoutEffect(()=>{
    const camera=ref.current;
    const pointers=new Map();
    const ray=new Vector3();
    let shift=false;
    function cursor(){
      canvas.style.cursor=!top && shift ? rotateCursor : pointers.size?'grabbing':'grab';
    }
    function clear(){
      pointers.clear();
      coast.current=null;
      shift=false;
      cursor();
    }
    function zoomAt(x,y,factor){
      const rect=canvas.getBoundingClientRect();
      const u=2*(x-rect.left)/rect.width-1;
      const v=1-2*(y-rect.top)/rect.height;
      if(top){
        const base=Math.min(rect.width/520,rect.height/510)*.94;
        const old=camera.zoom;
        camera.zoom=MathUtils.clamp(old*factor,base*.47,base*55);
        const change=.5*(1/old-1/camera.zoom);
        camera.translateX(u*rect.width*change);
        camera.translateY(v*rect.height*change);
      }else{
        // Move along the pointer ray so the selected point stays under it.
        camera.updateMatrixWorld();
        ray.set(u,v,.5).unproject(camera).sub(camera.position).normalize();
        if(ray.y<-.08){
          const altitude=camera.position.y;
          const next=MathUtils.clamp(altitude/factor,.66,4400);
          camera.position.addScaledVector(ray,(next-altitude)/ray.y);
        }else{
          camera.zoom=MathUtils.clamp(camera.zoom*factor,camera.userData.minZoom??.62,8);
        }
      }
      camera.updateProjectionMatrix();
    }
    function drag(dx,dy,rotate){
      if(rotate){
        const sensitivity=1.65/Math.min(canvas.clientWidth,canvas.clientHeight)/camera.zoom;
        camera.rotation.y-=dx*sensitivity;
        camera.rotation.x=MathUtils.clamp(camera.rotation.x-dy*sensitivity,-1.565,1.565);
      }else if(top){
        camera.translateX(-dx/camera.zoom);
        camera.translateY(dy/camera.zoom);
      }else{
        const pitch=Math.max(.22,-Math.sin(camera.rotation.x));
        const unit=2*Math.tan(camera.fov*Math.PI/360)*camera.position.y/(pitch*canvas.clientHeight*camera.zoom);
        const yaw=camera.rotation.y;
        camera.position.x-=unit*(dx*Math.cos(yaw)+dy*Math.sin(yaw)/pitch);
        camera.position.z+=unit*(dx*Math.sin(yaw)-dy*Math.cos(yaw)/pitch);
      }
    }
    function start(e){
      if(e.button!==0 || pointers.size>=2) return;
      coast.current=null;
      canvas.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,time:e.timeStamp});
      shift=e.shiftKey;
      cursor();
    }
    function move(e){
      const prev=pointers.get(e.pointerId);
      if(!prev) return;
      const other=[...pointers.values()].find(p=>p!==prev);
      const dx=e.clientX-prev.x,dy=e.clientY-prev.y;
      const elapsed=Math.max(16,e.timeStamp-prev.time);
      if(other){
        const before=Math.hypot(prev.x-other.x,prev.y-other.y);
        const after=Math.hypot(e.clientX-other.x,e.clientY-other.y);
        if(before>5 && after>5) zoomAt((e.clientX+other.x)/2,(e.clientY+other.y)/2,after/before);
        if(!top) drag(dx/2,dy/2,true);
      }else{
        const rotate=!top && e.shiftKey && e.pointerType==='mouse';
        drag(dx,dy,rotate);
        if(dx||dy) prev.velocity={x:MathUtils.clamp(dx/elapsed,-1,1),y:MathUtils.clamp(dy/elapsed,-1,1),rotate};
      }
      Object.assign(prev,{x:e.clientX,y:e.clientY,time:e.timeStamp});
    }
    function end(e){
      const prev=pointers.get(e.pointerId);
      if(!prev) return;
      pointers.delete(e.pointerId);
      for(const p of pointers.values()) p.velocity=null;
      if(e.type==='pointerup' && !pointers.size && prev.velocity && e.timeStamp-prev.time<90){
        const {x,y,rotate}=prev.velocity;
        let remaining=1;
        coast.current=dt=>{
          const next=remaining*Math.exp(-14*dt);
          const step=(remaining-next)*48;
          drag(x*step,y*step,rotate);
          remaining=next;
          if(next<.01) coast.current=null;
        };
      }
      cursor();
    }
    function modifier(e){shift=e.shiftKey;cursor();}
    function wheel(e){
      e.preventDefault();
      coast.current=null;
      zoomAt(e.clientX,e.clientY,Math.exp(-MathUtils.clamp(e.deltaY*(e.deltaMode?16:1),-200,200)*.0016));
    }
    cursor();
    const markers=canvas.closest('.map')?.querySelector('.marker-layer');
    const listeners=[[canvas,'pointerdown',start],[canvas,'pointermove',move],
      [canvas,'pointerup',end],[canvas,'pointercancel',end],[canvas,'lostpointercapture',end],
      [canvas,'wheel',wheel],[window,'keydown',modifier],[window,'keyup',modifier],[window,'blur',clear]];
    if(markers) listeners.push([markers,'wheel',wheel]);
    for(const [target,type,fn] of listeners) target.addEventListener(type,fn,{passive:false});
    return ()=>{
      for(const [target,type,fn] of listeners) target.removeEventListener(type,fn);
      clear();
      canvas.style.cursor='';
    };
  },[canvas,ref,top,activeCamera]);
  useFrame((_,dt)=>coast.current?.(dt),-2);
}
