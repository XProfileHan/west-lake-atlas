import test from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry,DoubleSide,Mesh,MeshBasicMaterial,PerspectiveCamera,Raycaster,Vector3} from 'three';
import {guanghua,jixian,moonCourt,sitePoint} from '../data.js';
import {shoreViews} from '../ShoreViews.js';
import {guanghuaModel,jixianModel} from '../ShoreBuildings.js';
import roads from '../scenicRoads.js';
import {pavementHeight} from '../roadGeometry.js';

test('shore entrances meet the mapped trails and keep the same grade in winter',()=>{
  const trails=roads.filter(([kind])=>kind==='trail').flatMap(road=>road[3]);
  for(const [site,model] of [[jixian,jixianModel],[guanghua,guanghuaModel]]){
    const clear=model(false),snow=model(true);
    assert.deepEqual(clear.surfaces.attributes.position.array,snow.surfaces.attributes.position.array);
    const shape=box=>[...box.slice(0,6),...box.slice(7)];
    assert.deepEqual(clear.boxes.map(shape),snow.boxes.map(shape));
    const [px,pz]=sitePoint(site,0,5);
    const [x,z]=trails.find(([x,z])=>Math.hypot(px-x,pz-z)<.38);
    const u=(x-site.x)*Math.cos(site.yaw)-(z-site.z)*Math.sin(site.yaw);
    const v=(x-site.x)*Math.sin(site.yaw)+(z-site.z)*Math.cos(site.yaw);
    const material=new MeshBasicMaterial({side:DoubleSide});
    const ray=new Raycaster(new Vector3(u,.25,v),new Vector3(0,-1,0));
    const hits=ray.intersectObject(new Mesh(clear.surfaces,material));
    const slab=new Mesh(new BoxGeometry(),material);
    for(const [x,y,z,w,h,d,,tilt=0,yaw=0] of clear.boxes){
      if(Math.hypot(x-u,z-v)>Math.hypot(w,h,d))continue;
      slab.position.set(x,y,z);
      slab.rotation.set(0,yaw,tilt,'YXZ');
      slab.scale.set(w,h,d);
      slab.updateMatrixWorld();
      ray.intersectObject(slab,false,hits);
    }
    assert.ok(hits.length>0,'Missing paving at '+[x,z]);
    assert.ok(Math.abs(hits[0].point.y-pavementHeight('trail'))<.02,'Step at '+[x,z]);
  }
});

test('shore views keep the main features in frame on phones, tablets and desktops',()=>{
  const landmark=(site,u,y,v)=>{
    const [x,z]=sitePoint(site,u,v);
    return new Vector3(x,y,z);
  };
  const features={
    gushan:[new Vector3(505.2,.04,300.8),new Vector3(507,1.65,297.77)],
    jixian:[landmark(jixian,0,4.44,0),landmark(jixian,0,.16,1.45)],
    guanghua:[-1,1].flatMap(s=>[landmark(guanghua,s*3.69,2.76,.57),landmark(guanghua,s*2.55,.082,0)]),
    yuebo:[landmark(moonCourt,-10.34,.63,-4.85),landmark(moonCourt,-8.32,1,-4.09),landmark(moonCourt,-6.2,2.15,-2.37)],
    bend:[new Vector3(482,.04,297.84)]
  };
  for(const [key,points] of Object.entries(features)){
    for(const aspect of [390/844,768/1024,16/9]){
      const [x,y,z,dx,dy,dz,zoom]=shoreViews[key].panorama.view(aspect);
      const camera=new PerspectiveCamera(42,aspect,.08,9000);
      camera.position.set(x+dx,y+dy,z+dz);
      camera.lookAt(x,y,z);
      camera.zoom=zoom;
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      for(const point of points){
        const p=point.clone().project(camera);
        assert.ok(Math.max(Math.abs(p.x),Math.abs(p.y),Math.abs(p.z))<1,key+' outside '+aspect);
      }
    }
  }
});
