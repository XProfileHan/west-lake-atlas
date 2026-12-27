import test from 'node:test';
import assert from 'node:assert/strict';
import {DoubleSide,Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three';
import {avenue,street,planeTrees,lakeWillows,treeFoot} from '../GushanRoad.js';
import {moonCourt} from '../data.js';
import {buildCourt} from '../AutumnMoon.js';
import roads from '../scenicRoads.js';

test('Gushan pavements are continuous through bends and winter preserves their shape',()=>{
  const {pavement}=avenue(false);
  const winter=avenue(true).pavement;
  assert.deepEqual(pavement.attributes.position.array,winter.attributes.position.array);
  const mesh=new Mesh(pavement,new MeshBasicMaterial({side:DoubleSide}));
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
  for(const side of [-1,1]){
    for(let s=18.1;s<(side===1?115:112);s+=.37){
      const {point,inner,outer}=street(s);
      const [x,z]=point(side,(side===1?outer:inner)*.37);
      ray.ray.origin.set(x,1,z);
      const hit=ray.intersectObject(mesh,false)[0];
      assert.ok(hit&&hit.point.y>.028&&hit.point.y<.07,`Paving gap at ${s} on side ${side}`);
    }
  }
});

test('trees and the Yuebo steps leave the carriageway clear',()=>{
  for(const [s,side] of [...planeTrees,...lakeWillows.map(s=>[s,1])]){
    const [x,z]=treeFoot(s,side);
    const {point}=street(s);
    const [a,b]=point(side);
    assert.ok(Math.hypot(x-a,z-b)>.27,`Tree pit on road at ${s}`);
  }
  const steps=buildCourt(false).boxes.filter(([x])=>x===-8.11);
  assert.ok(steps.length);
  const c=Math.cos(moonCourt.yaw),sn=Math.sin(moonCourt.yaw);
  for(let d=110;d<115;d+=.04){
    const [x,z]=street(d).point(1);
    const u=(x-moonCourt.x)*c-(z-moonCourt.z)*sn;
    const v=(x-moonCourt.x)*sn+(z-moonCourt.z)*c;
    for(const [a,,b,w,,depth] of steps){
      if(Math.abs(u-a)<w/2)assert.ok(b-depth/2>v+.22,'Step protrudes past the landing');
    }
  }
});

test('the two side streets reach the asphalt at the lowered kerbs',()=>{
  for(const [start,d] of [[537.66,79.46],[549.04,99.91]]){
    const [x,z]=roads.find(([kind,,,line])=>kind==='lane'&&line[0][0]===start)[3].at(-1);
    const section=street(d);
    const offset=(x-section.x)*section.nx+(z-section.z)*section.nz;
    assert.ok(offset>0&&offset<section.w,'Detached side street');
    assert.ok(Math.abs((x-section.x)*section.nz-(z-section.z)*section.nx)<.28,'Misaligned opening');
  }
});
