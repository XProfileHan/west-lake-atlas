import test from 'node:test';
import assert from 'node:assert/strict';
import {DoubleSide,Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three';
import {bridgePoint} from '../data.js';
import {baiHeight,bridgeScale} from '../BaiCauseway.js';
import {spans,suHeight} from '../bridges.js';
import {causewayGeometry} from '../Approaches.js';
import roads,{gushanEnd,gushanRoad} from '../scenicRoads.js';
import {pavementHeight,profiles,roadSections} from '../roadGeometry.js';

test('adjoining mapped ways share both kerb positions and bridge elevations',()=>{
  const ends=new Map();
  for(const [kind,,bridge,line] of roads){
    const sections=roadSections(kind,line,bridge);
    for(const i of [0,-1]){
      const [x,z]=line.at(i),[u,v]=line.at(i===0?1:-2);
      const key=[kind,x,z].join();
      if(!ends.has(key))ends.set(key,[]);
      ends.get(key).push({dx:u-x,dz:v-z,edges:sections.at(i),type:profiles[kind][1]});
    }
  }
  for(const [key,pair] of ends){
    if(pair.length!==2)continue;
    const [a,b]=pair;
    if(a.dx*b.dx+a.dz*b.dz>0)continue;
    for(const [x,z,,side,,clearance,lift] of a.edges){
      const match=b.edges.find(p=>Math.hypot(p[0]-x,p[1]-z)<1e-5);
      assert.ok(match,key);
      assert.equal(lift,match[6],key);
      if(a.type<=3)assert.ok(Math.abs(Math.min(1,clearance)-Math.min(1,match[5]))<1e-5,key);
      if(a.type===2||a.type===3)assert.equal(side,match[3],key);
    }
  }
});

test('banks meet each abutment and keep their profile under snow',()=>{
  const geometry=causewayGeometry(false);
  const pos=geometry.getAttribute('position');
  assert.deepEqual(pos.array,causewayGeometry(true).getAttribute('position').array);
  function touches([x,z],y){
    for(let i=0;i<pos.count;i++){
      if(Math.hypot(pos.getX(i)-x,pos.getY(i)-y,pos.getZ(i)-z)<1e-4)return;
    }
    assert.fail(`Missing contact at ${x}, ${y}, ${z}`);
  }
  for(const {north,south,yaw,width} of spans){
    for(const [x,z] of [north,south]){
      touches([x,z],suHeight);
      for(const v of [-width/2,width/2])touches([x+v*Math.sin(yaw),z+v*Math.cos(yaw)],suHeight+.089);
    }
  }
  for(const u of [-13,13]){
    for(const v of [-3.69,0,3.69])touches(bridgePoint(u,v*bridgeScale),baiHeight);
  }
  for(const u of [-81,-67])touches(bridgePoint(u,0),baiHeight);
  touches(bridgePoint(...gushanEnd),pavementHeight('lane'));
  assert.deepEqual(gushanRoad.at(-1),bridgePoint(...gushanEnd));
});

test('the walks down to Gushan Road and Beishan Street have no gaps or steps',()=>{
  const mesh=new Mesh(causewayGeometry(false),new MeshBasicMaterial({side:DoubleSide}));
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
  for(const side of [-1,0,1]){
    for(const east of [true,false]){
      let last=baiHeight;
      for(let i=0;i<100;i++){
        const t=(i+.5)/100,s=Math.min(1,t*1.35);
        const [x,z]=east?bridgePoint(13+4*t,side*1.9):
          bridgePoint(-112-13.5*t,gushanEnd[1]*s*s*(3-2*s)+side*.38);
        ray.ray.origin.set(x,2,z);
        const hit=ray.intersectObject(mesh,false)[0];
        assert.ok(hit,`Missing paving at ${x}, ${z}`);
        assert.ok(Math.abs(hit.point.y-last)<.02,`Step at ${x}, ${z}`);
        last=hit.point.y;
      }
      assert.ok(last<.08);
    }
  }
});
