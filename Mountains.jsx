import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { Color, IcosahedronGeometry, Object3D } from 'three';
import { ground, width, height } from './terrain.js';

// Keep the exposed rock bands aligned with the same DEM as the terrain.
export function mountainHeight(x,z) {
  const h = ground(x,z)*.34;
  if (h<3 || x>815) return h;
  const relief = Math.min(1,(h-3)/9);
  const ridge = Math.sin(x*.38+Math.sin(z*.21))*Math.cos(z*.43+x*.13);
  const folds = Math.sin(x*.89-z*.68)*Math.cos(z*.94);
  return h+relief*(ridge*.78+folds*.39);
}

function outcrops() {
  const stones=[];
  let seed=9308;
  function random(){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    return seed/4294967296;
  }
  for(let z=6;z<height-6;z+=5){
    for(let x=6;x<Math.min(width,800);x+=5){
      const y=mountainHeight(x,z);
      const band=Math.sin(x*.103+z*.071)+Math.cos(z*.18-x*.043);
      if(y<9 || band<.76 || random()>.28) continue;
      const dx=mountainHeight(x+2,z)-mountainHeight(x-2,z);
      const dz=mountainHeight(x,z+2)-mountainHeight(x,z-2);
      if(Math.hypot(dx,dz)<3.3) continue;
      const angle=Math.atan2(-dz,dx);
      const count=3+Math.floor(random()*5);
      for(let i=0;i<count;i++){
        const along=(i-count*.5)*1.12;
        const px=x+Math.sin(angle)*along+random()-.5;
        const pz=z+Math.cos(angle)*along+random()-.5;
        const py=mountainHeight(px,pz);
        if(py<4||Math.hypot(px-593,pz-130)<6||Math.hypot(px-613,pz-590)<10) continue;
        const size=.3+random()**2*.98;
        stones.push({px,py,pz,angle:angle+random()*.4,size,tone:.58+random()*.52});
      }
    }
  }
  return stones;
}

export function Rocks({snow,mist}){
  const ref=useRef();
  const stones=useMemo(outcrops,[]);
  const geometry=useMemo(()=>{
    const rock=new IcosahedronGeometry(1,1);
    const pos=rock.attributes.position;
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i), y=pos.getY(i), z=pos.getZ(i);
      const edge=1+.17*Math.sin(x*19+y*23+z*14);
      pos.setXYZ(i,x*edge,Math.min(.71,y*edge)+x*.18,z*edge);
    }
    rock.computeVertexNormals();
    return rock;
  },[]);
  useLayoutEffect(()=>{
    const instance=new Object3D();
    const tint=new Color();
    stones.forEach(({px,py,pz,angle,size,tone},i)=>{
      instance.position.set(px,py-.48,pz);
      instance.rotation.set(.12,angle,.28);
      instance.scale.set(size*1.08,size*1.49,size*1.42);
      instance.updateMatrix();
      ref.current.setMatrixAt(i,instance.matrix);
      ref.current.setColorAt(i,tint.set(snow?'#bfc8c6':'#756f64').multiplyScalar(tone));
    });
    ref.current.instanceMatrix.needsUpdate=true;
    if(stones.length) ref.current.instanceColor.needsUpdate=true;
    ref.current.computeBoundingSphere();
  },[stones,snow]);
  return <instancedMesh ref={ref} args={[geometry,undefined,stones.length]}>
    <meshStandardMaterial onBeforeCompile={mist} flatShading roughness={.96}/>
  </instancedMesh>;
}

export const mountainShader=`
  varying vec3 terrainNormal;
  uniform float snow;
  vec3 mountains(vec3 p, vec3 base, float grain){
    vec3 n=normalize(terrainNormal);
    vec2 uv=p.xz+vec2(.22,.34)*p.y;
    float broad=noiseAt(uv*.0023);
    float detail=noiseAt(uv*.013);
    float grit=noiseAt(uv*.048);
    float facing=max(0.,dot(n,normalize(vec3(-.54,.73,.44))));
    float roughness=.42*broad+.34*detail+.18*grit+.06*grain;
    float cliff=1.-smoothstep(.34,.64,n.y+.39*(detail-.5)+.18*(grit-.5));
    float strata=sin(p.y*1.42+p.x*.47+4.*detail+2.*broad);
    vec3 stone=mix(vec3(.115,.104,.083),vec3(.41,.365,.285),roughness);
    stone*=.92+.08*strata;
    vec3 cover=mix(forest*vec3(.10,.18,.19),forest*vec3(.79,.94,.76),roughness);
    cover=mix(cover,vec3(.81,.89,.91),snow*smoothstep(.52,.96,n.y+.19*roughness));
    vec3 slopeColor=mix(cover,stone,cliff);
    slopeColor*=.45+.76*facing;
    float amount=smoothstep(1.6,9.,p.y)*(1.-smoothstep(765.,815.,p.x));
    float garden=1.-smoothstep(695.,798.,p.x);
    vec3 meadow=mix(forest*vec3(.74,.81,.82),vec3(.38,.40,.29),roughness*.76);
    meadow*=.8+.35*detail+.16*grain;
    meadow=mix(meadow,vec3(.68,.75,.79),snow*.9);
    vec3 plain=mix(base*vec3(.78,.81,.89),meadow,.39+.56*garden);
    return mix(plain,slopeColor,amount);
  }
`;
