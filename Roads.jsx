import React, { useMemo } from 'react';
import { Color, BufferGeometry, Float32BufferAttribute, DoubleSide } from 'three';
import roads,{isOverview} from './scenicRoads.js';

// OpenStreetMap via OpenFreeMap, z14. Widths are visual estimates in scene
// units. Separate mapped carriageways keep the median between them.
const profiles = {
  arterial:[3.4,1], main:[2.65,1], local:[1.85,1], split:[1.14,2],
  yang:[1.12,3], lane:[1.05,4], service:[.61,4], cycle:[.52,5],
  walk:[1.68,6], trail:[.41,7], steps:[.48,8]
};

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

function roundBends(line){
  const output=[line[0]];
  for(let i=1;i<line.length-1;i++){
    const [x,z,junction]=line[i];
    const a=line[i-1],b=line[i+1];
    const lenA=Math.hypot(a[0]-x,a[1]-z), lenB=Math.hypot(b[0]-x,b[1]-z);
    if(junction || Math.min(lenA,lenB)<.32){
      output.push(line[i]);
      continue;
    }
    const start=Math.min(.43,2.7/lenA),end=Math.min(.43,2.7/lenB);
    for(let j=0;j<=4;j++){
      const t=j/4;
      const u=(1-t)**2*start,v=t*t*end;
      output.push([x+(a[0]-x)*u+(b[0]-x)*v,z+(a[1]-z)*u+(b[1]-z)*v]);
    }
  }
  output.push(line[line.length-1]);
  return output;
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

// A side street can join just one of two mapped carriageways. Project its
// junction onto the parallel lane too, so neither curb blocks the turn.
function dividedSections(line,nodes){
  const out=[line[0]];
  for(let i=1;i<line.length;i++){
    const [x,z]=line[i-1],end=line[i];
    const dx=end[0]-x,dz=end[1]-z;
    const cuts=[];
    for(const [u,v] of nodes){
      const t=((u-x)*dx+(v-z)*dz)/(dx*dx+dz*dz);
      if(!(t>=0 && t<=1)) continue;
      const px=x+t*dx,pz=z+t*dz;
      if(Math.hypot(px-u,pz-v)<1.55) cuts.push([t,px,pz]);
    }
    for(const [,px,pz] of cuts.sort((a,b)=>a[0]-b[0])){
      const last=out[out.length-1];
      if(Math.hypot(last[0]-px,last[1]-pz)<.04) out[out.length-1]=[last[0],last[1],1];
      else out.push([px,pz,1]);
    }
    const last=out[out.length-1];
    if(Math.hypot(last[0]-end[0],last[1]-end[1])<.04) out[out.length-1]=[end[0],end[1],1];
    else out.push(end);
  }
  return out;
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
    for(const [px,pz,,side,along,junction] of poly){
      const u=px/step-x,v=pz/step-z;
      const y=upper?corner+(left-corner)*(1-u)+(right-corner)*(1-v)
                   :corner+(left-corner)*v+(right-corner)*u;
      // Lower the inside edge on divided roads so overlapping lanes meet cleanly.
      const divided=profile[1]===2 || profile[1]===3;
      const edge=divided ? side : Math.abs(side);
      const curb=profile[1]<=3 ? Math.min(1,junction)*.021*Math.max(0,Math.min(1,(edge-.78)/.04)) : 0;
      positions.push(px,y+profile[2]+curb+(divided ? side*.014 : 0),pz);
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
  const nodes=roads.flatMap(([kind,,,line])=>profiles[kind][1]<=3 ? line.filter(p=>p[2]) : []);
  for(const road of roads){
    const [kind,,bridge,source]=road;
    const [span,type]=profiles[kind];
    const curve=type<=4 ? roundBends(source) : source;
    const line=type===2 || type===3 ? dividedSections(curve,nodes) : curve;
    const profile=[span,type,.029+span*.007+(bridge ? .023 : 0),isOverview(road)?0:type>=7?2:1];
    let distance=0;
    const sections=[];
    for(let i=0;i<line.length;i++){
      const [x,z,junction]=line[i];
      const prev=line[Math.max(0,i-1)],next=line[Math.min(i+1,line.length-1)];
      const incoming=Math.atan2(z-prev[1],x-prev[0]);
      const outgoing=Math.atan2(next[1]-z,next[0]-x);
      const turn=i===0||i===line.length-1?0:Math.atan2(Math.sin(outgoing-incoming),Math.cos(outgoing-incoming));
      const angle=i===0?outgoing:incoming+turn/2;
      const extent=span*.5/Math.max(.68,Math.cos(turn/2));
      if(i) distance+=Math.hypot(x-prev[0],z-prev[1]);
      const extension=i===0 ? -.09 : i===line.length-1 ? .09 : 0;
      const section=[-1,1].map(sign=>{
        const px=x+extension*Math.cos(angle)-sign*extent*Math.sin(angle);
        const pz=z+extension*Math.sin(angle)+sign*extent*Math.cos(angle);
        return [px,pz,px+pz,sign,distance,junction?0:5];
      });
      sections.push(section);
    }
    // Carry the intersection clearance through densely sampled curves.
    for(const ordered of [sections,[...sections].reverse()]){
      for(let i=1;i<ordered.length;i++){
        const a=ordered[i-1][0],b=ordered[i][0];
        b[5]=ordered[i][1][5]=Math.min(b[5],a[5]+Math.abs(a[4]-b[4]));
      }
    }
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
  // Short landing from the simplified Bai Causeway model to Gushan Road.
  const approach=[[562.83,258.77,.67],[567.03,262.12,.67],[567.43,266.92,.037],[565.9,267.28,.037]];
  const first=positions.length/3;
  for(const [i,[x,z,y]] of approach.entries()){
    positions.push(x,y,z);
    coords.push(i===0||i===3?-1:1,i<2?0:6);
    levels.push(0);
    types.push(3,6,3);
  }
  indices.push(first,first+1,first+2,first,first+2,first+3);
  const mesh=new BufferGeometry();
  mesh.setAttribute('position',new Float32BufferAttribute(positions,3));
  mesh.setAttribute('uv',new Float32BufferAttribute(coords,2));
  mesh.setAttribute('level',new Float32BufferAttribute(levels,1));
  mesh.setAttribute('road',new Float32BufferAttribute(types,3));
  mesh.setIndex(indices);
  return mesh;
}

export function Roads({terrain,night,snow}){
  const geometry=useMemo(()=>buildRoads(terrain),[terrain]);
  const uniforms=useMemo(()=>({fogDensity:{value:0},fogColor:{value:new Color()},dark:{value:Number(night)},snow:{value:Number(snow)}}),[night,snow]);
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
        uniform float dark,snow;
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
          if(kind>5.5){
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
          color*=mix(vec3(1.),vec3(.115,.17,.26),dark);
          vec2 border=min(world,vec2(1100.,800.)-world);
          float margin=smoothstep(0.,.095,min(border.x/1100.,border.y/800.));
          vec3 backdrop=mix(vec3(.723,.776,.855),vec3(.008,.020,.041),dark);
          gl_FragColor=vec4(mix(backdrop,color,margin),visibility);
          #include <colorspace_fragment>
          #include <fog_fragment>
        }
      `}/>
  </mesh>;
}
