import React, { useMemo } from 'react';
import {lightingShader} from './timeOfDay.js';
import { Color, BufferGeometry, Float32BufferAttribute, DoubleSide } from 'three';
import roads,{isOverview,gushanRoad} from './scenicRoads.js';
import {streetLighting} from './GushanRoad.js';
import {profiles,pavementHeight,roadSections} from './roadGeometry.js';

// Split a road polygon at a terrain triangle boundary. Keep the cross-road
// and longitudinal coordinates continuous across all cuts.
function split(poly,axis,limit){
  const low=[],high=[];
  let a=poly[poly.length-1];
  let da=a[axis]-limit;
  for(const b of poly){
    const db=b[axis]-limit;
    if(da*db<0){
      const t=da/(da-db);
      const cut=a.map((value,i)=>value+t*(b[i]-value));
      low.push(cut);
      high.push(cut);
    }
    if(db<=0) low.push(b);
    if(db>=0) high.push(b);
    a=b;
    da=db;
  }
  return [low,high];
}

// Grade the ground beneath wider roads, keeping the flat shoreline intact.
export function gradeRoads(terrain){
  const {width,height,widthSegments,heightSegments}=terrain.parameters;
  const map=document.createElement('canvas');
  map.width=widthSegments+1;
  map.height=heightSegments+1;
  const ctx=map.getContext('2d');
  ctx.setTransform(widthSegments/width,0,0,heightSegments/height,.5,.5);
  ctx.lineCap=ctx.lineJoin='round';
  for(const [kind,,,line] of roads){
    if(profiles[kind][0]<1) continue;
    ctx.lineWidth=profiles[kind][0]+6;
    ctx.beginPath();
    for(const [x,z] of line) ctx.lineTo(x,z);
    ctx.stroke();
  }
  const mask=ctx.getImageData(0,0,map.width,map.height).data;
  const positions=terrain.attributes.position;
  for(let pass=0;pass<4;pass++){
    const original=positions.array.slice();
    for(let i=map.width;i<positions.count-map.width;i++){
      if(!mask[4*i+3] || i%map.width===0 || i%map.width===widthSegments) continue;
      const y=original[i*3+1];
      if(y===0) continue;
      const average=(original[(i-1)*3+1]+original[(i+1)*3+1]+original[(i-map.width)*3+1]+original[(i+map.width)*3+1])/4;
      positions.setY(i,y+(average-y)*.75*mask[i*4+3]/255);
    }
  }
}

function buildRoads(terrain){
  const positions=[],coords=[],types=[],indices=[],levels=[];
  const {width,widthSegments,heightSegments}=terrain.parameters;
  const step=width/widthSegments;
  const stride=widthSegments+1;
  const elevation=terrain.attributes.position;
  function emit(poly,x,z,upper,profile){
    if(poly.length<3 || x<0 || z<0 || x>=widthSegments || z>=heightSegments) return;
    const id=z*stride+x;
    const left=elevation.getY(id+stride);
    const right=elevation.getY(id+1);
    const corner=elevation.getY(upper?id+stride+1:id);
    const start=positions.length/3;
    for(const [px,pz,,side,along,junction,lift] of poly){
      const u=px/step-x,v=pz/step-z;
      const y=upper?corner+(left-corner)*(1-u)+(right-corner)*(1-v)
                   :corner+(left-corner)*v+(right-corner)*u;
      // Lower the inside edge on divided roads so overlapping lanes meet cleanly.
      const divided=profile[1]===2 || profile[1]===3;
      const edge=divided ? side : Math.abs(side);
      const curb=profile[1]<=3 ? Math.min(1,junction)*.021*Math.max(0,Math.min(1,(edge-.78)/.04)) : 0;
      positions.push(px,y+profile[2]+lift+curb+(divided ? side*.014 : 0),pz);
      coords.push(side,along);
      levels.push(profile[3]);
      types.push(profile[0],profile[1],junction);
    }
    for(let i=2;i<poly.length;i++) indices.push(start,start+i-1,start+i);
  }
  function drape(poly,profile){
    const minX=Math.floor(Math.min(...poly.map(p=>p[0]))/step);
    const maxX=Math.floor(Math.max(...poly.map(p=>p[0]))/step);
    for(let x=minX;x<=maxX && poly.length>=3;x++){
      let column;
      [column,poly]=split(poly,0,(x+1)*step);
      if(column.length<3) continue;
      const minZ=Math.floor(Math.min(...column.map(p=>p[1]))/step);
      const maxZ=Math.floor(Math.max(...column.map(p=>p[1]))/step);
      for(let z=minZ;z<=maxZ && column.length>=3;z++){
        let cell;
        [cell,column]=split(column,1,(z+1)*step);
        if(cell.length<3) continue;
        const [a,b]=split(cell,2,(x+z+1)*step);
        emit(a,x,z,false,profile);
        emit(b,x,z,true,profile);
      }
    }
  }
  for(const road of roads){
    const [kind,,bridge,source]=road;
    const [span,type]=profiles[kind];
    const profile=[span,source===gushanRoad?9:type,pavementHeight(kind),isOverview(road)?0:type>=7?2:1];
    const sections=roadSections(kind,source,bridge);
    for(let i=1;i<sections.length;i++){
      const [a,b]=sections[i-1], [c,d]=sections[i];
      let strip=[a,b,d,c];
      if(type<=3){
        for(const offset of type===1 ? [-.82,-.78,.78,.82] : [.78,.82]){
          const [piece,rest]=split(strip,3,offset);
          drape(piece,profile);
          strip=rest;
        }
      }
      drape(strip,profile);
    }
  }
  const mesh=new BufferGeometry();
  mesh.setAttribute('position',new Float32BufferAttribute(positions,3));
  mesh.setAttribute('uv',new Float32BufferAttribute(coords,2));
  mesh.setAttribute('level',new Float32BufferAttribute(levels,1));
  mesh.setAttribute('road',new Float32BufferAttribute(types,3));
  mesh.setIndex(indices);
  return mesh;
}

export function Roads({terrain,daylight,snow}){
  const geometry=useMemo(()=>buildRoads(terrain),[terrain]);
  const uniforms=useMemo(()=>({fogDensity:{value:0},fogColor:{value:new Color()},daylight,snow:{value:Number(snow)}}),[daylight,snow]);
  return <mesh geometry={geometry} renderOrder={2}>
    <shaderMaterial fog transparent forceSinglePass side={DoubleSide} uniforms={uniforms} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-2}
      vertexShader={`
        #include <fog_pars_vertex>
        attribute vec3 road;
        attribute float level;
        varying float visibility;
        varying vec2 coord;
        varying vec3 style;
        varying vec2 world;
        void main(){
          // Visible world height at each vertex, accounting for perspective and zoom.
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
          vFogDepth=gl_Position.w;
          float span=2.*gl_Position.w/projectionMatrix[1][1];
          visibility=level<.5?1.:level<1.5?1.-smoothstep(140.,380.,span):1.-smoothstep(70.,220.,span);
          coord=uv;
          style=road;
          world=position.xz;
        }
      `} fragmentShader={`
        #include <fog_pars_fragment>
        ${lightingShader}
        ${streetLighting}
        uniform float snow;
        varying float visibility;
        varying vec2 coord;
        varying vec3 style;
        varying vec2 world;
        float seam(float v){
          float a=max(.001,fwidth(v));
          return (1.-smoothstep(.012,.024+a,abs(fract(v+.5)-.5)))*(1.-smoothstep(.1,.6,a));
        }
        void main(){
          if(visibility<.01) discard;
          float kind=style.y;
          float side=abs(coord.x);
          float aa=max(.001,fwidth(coord.x));
          float clear=smoothstep(.55,1.8,style.z);
          float detail=1.-smoothstep(.04,.65,aa);
          float grit=fract(52.982*fract(dot(floor(world*78.),vec2(.06711,.00584))))-.5;
          vec3 color=vec3(.106,.114,.119);
          vec3 stone=vec3(.45,.428,.382);
          if(kind>8.5){
            float lane=smoothstep(0.,5.,coord.y)*(1.-smoothstep(100.,106.,coord.y));
            float junction=max(1.-smoothstep(.47,.62,abs(coord.y-79.46)),1.-smoothstep(.58,.72,abs(coord.y-99.91)));
            float stripe=1.-smoothstep(.008,.019+aa*.56,abs(side-.77));
            float dash=1.-smoothstep(.012,.023+aa*.56,side);
            float shoulder=smoothstep(.93,.95+aa,side);
            if(coord.x<0.){
              stripe*=1.-junction;
              shoulder*=1.-junction;
            }
            color*=.90+.07*smoothstep(.13,.24,abs(side-.41))+.065*cos(side*21.);
            color=mix(color,mix(stone,vec3(.38,.358,.312),lane)*(1.-.26*seam(coord.y*3.)),shoulder);
            color=mix(color,vec3(.83,.79,.65),stripe*lane*detail);
            color=mix(color,vec3(.94,.52,.057),dash*step(.43,fract(coord.y*.72))*detail*lane);
            float shade=sin(2.13*world.x+sin(world.y*5.))+sin(4.64*world.y+cos(world.x*8.))
              +.61*sin(world.y*13.+sin(world.x*17.))+.53*cos(world.x*31.+sin(world.y*42.));
            float canopy=.93-.68*(1.-smoothstep(4.5,9.7,abs(coord.y-63.92)));
            shade+=.45*sin(72.*world.y+sin(64.*world.x)*2.)+.54*sin(27.*world.x+world.y*53.);
            color*=1.-lane*canopy*(.10+.59*smoothstep(-1.12,1.68,shade))*(1.-.65*snow);
          }else if(kind>5.5){
            float v=coord.y*(kind>7.5?16.:3.6);
            float u=coord.x*style.x*.98+.5*mod(floor(v),2.);
            float joint=max(seam(v),seam(u));
            color=mix(vec3(.415,.408,.373),vec3(.29,.256,.203),step(6.5,kind));
            color*=1.-joint*.46;
            if(kind>7.5) color*=.7+.3*fract(v);
          }else{
            float kerb=smoothstep(.78-aa*.4,.80+aa*.4,(kind>1.5 && kind<3.5 ? coord.x : side))*clear;
            if(kind<3.5){
              float line=1.-smoothstep(.009,.023+aa*.55,abs(side-.54));
              vec3 white=vec3(.82,.81,.73);
              color=mix(color,white,line*detail*clear);
              if(kind>2.5){
                float median=1.-smoothstep(.01,.028+aa*.5,abs(coord.x+.82));
                color=mix(color,vec3(.94,.59,.075),median*clear*detail);
              }
              if(kind<1.5){
                float yellow=1.-smoothstep(.009,.022+aa*.55,side);
                color=mix(color,vec3(.94,.59,.075),yellow*clear*detail);
              }else{
                float dash=step(.44,fract(coord.y*.68));
                color=mix(color,white,(1.-smoothstep(.008,.022+aa*.5,side))*dash*clear*detail);
              }
            }
            if(kind>4.5) color=vec3(.138,.155,.143);
            color=mix(color,stone*(1.-.26*seam(coord.y*3.)),kerb);
          }
          color*=1.+grit*.25*detail;
          color=mix(color,vec3(.72,.77,.81),snow*(.1+.6*smoothstep(.7,1.,side)));
          color*=daylight.landLight;
          if(kind>8.5)color+=streetLight(world,daylight.lamps)*.37;
          vec2 border=min(world,vec2(1100.,800.)-world);
          float margin=smoothstep(0.,.095,min(border.x/1100.,border.y/800.));
          gl_FragColor=vec4(mix(daylight.horizon,color,margin),visibility);
          #include <colorspace_fragment>
          #include <fog_fragment>
        }
      `}/>
  </mesh>;
}
