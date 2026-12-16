import { Roads, gradeRoads } from './Roads.jsx';
import { useGLTF } from '@react-three/drei';
import { embankments, spans, stonework } from './bridges.js';
import { mountainHeight, mountainShader, Rocks } from './Mountains.jsx';
import { lakeShader, waveSlopes } from './water.js';
import { Matrix4, Vector2, WebGLRenderTarget } from 'three';
import React, { useMemo, useLayoutEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { BoxGeometry, CanvasTexture, Color, CylinderGeometry, DodecahedronGeometry, ExtrudeGeometry, Object3D, PlaneGeometry, Shape, SRGBColorSpace } from 'three';
import { lakeMask, width, height } from './terrain.js';

export const seasons = [
  { name:'春', foliage:['#93bb54','#ef9ca6','#ccda74','#f7cbd0'], lake:'#55a39a', hills:'#87aa63' },
  { name:'夏', foliage:['#51894a','#427542','#6b9e46','#377654'], lake:'#22858d', hills:'#478457' },
  { name:'秋', foliage:['#cf602f','#f8b646','#b54929','#c99e49'], lake:'#548fa0', hills:'#c48942' },
  { name:'冬', foliage:['#e3eff2','#f5fafc','#bcd0d3','#aec2c8'], lake:'#7997ac', hills:'#dce8ee' },
];

export function Landscape({image, season, night}) {
  const material = useRef();
  const surfaceRef = useRef();
  const mirror = useMemo(()=>new WebGLRenderTarget(1,1),[]);
  const lastView = useMemo(()=>new Matrix4(),[]);
  const dirty = useRef(true);
  const geometry = useMemo(()=>{
    const surface = new PlaneGeometry(width,height,550,400);
    surface.rotateX(-Math.PI/2);
    surface.translate(width/2,0,height/2);
    const vertices = surface.attributes.position;
    for(let i=0;i<vertices.count;i++){
      vertices.setY(i,mountainHeight(vertices.getX(i),vertices.getZ(i)));
    }
    gradeRoads(surface);
    surface.computeVertexNormals();
    return surface;
  },[]);
  const uniforms = useMemo(()=>{
    const texture = new CanvasTexture(image);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 4;
    return {snow:{value:0},mask:{value:new CanvasTexture(lakeMask())}, waves:{value:waveSlopes()},
      reflection:{value:mirror.texture},resolution:{value:new Vector2()},atlas:{value:texture}, time:{value:0}, dark:{value:0},
      lake:{value:new Color()}, forest:{value:new Color()}};
  },[image]);
  useLayoutEffect(()=>{
    const current = material.current.uniforms;
    dirty.current=true;
    current.lake.value.set(season.lake);
    current.forest.value.set(season.hills);
    current.dark.value = Number(night);
    current.snow.value = Number(season.name==='冬');
  },[season, night, uniforms]);
  useFrame((state,delta)=>{
    const {gl,scene,camera}=state;
    const current=material.current.uniforms;
    current.time.value += delta;
    const size=gl.getDrawingBufferSize(current.resolution.value);
    const w=Math.ceil(size.x*.65), h=Math.ceil(size.y*.65);
    camera.updateMatrixWorld();
    const model=scene.getObjectByName('causeway');
    if(!model) return;
    // The reflected objects are static between camera or environment changes.
    if(!dirty.current && lastView.equals(camera.matrixWorld) && mirror.width===w &&
       mirror.height===h && mirror.zoom===camera.zoom) return;
    mirror.setSize(w,h);
    mirror.zoom=camera.zoom;
    lastView.copy(camera.matrixWorld);
    dirty.current=false;
    const background=scene.background;
    const target=gl.getRenderTarget();
    const alpha=gl.getClearAlpha();
    try {
      scene.background=null;
      gl.setClearAlpha(0);
      surfaceRef.current.visible=false;
      model.scale.y=-1;
      gl.setRenderTarget(mirror);
      gl.render(scene,camera);
    } finally {
      model.scale.y=1;
      surfaceRef.current.visible=true;
      scene.background=background;
      gl.setClearAlpha(alpha);
      gl.setRenderTarget(target);
    }
  });
  return <group ref={surfaceRef}>
    <Roads terrain={geometry} night={night} snow={season.name==='冬'}/>
    <Rocks snow={season.name==='冬'}/>
    <mesh geometry={geometry}>
    <shaderMaterial ref={material} uniforms={uniforms} vertexShader={`
      varying vec2 coord;
      varying vec3 world;
      varying vec3 terrainNormal;
      void main(){
        coord=uv;
        world=position;
        terrainNormal=normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`} fragmentShader={`
      uniform sampler2D atlas;
      uniform vec3 forest;
      ${lakeShader}
      varying vec2 coord;
      varying vec3 world;
      ${mountainShader}
      void main(){
        vec3 base=texture2D(atlas,coord).rgb;
        vec2 field=texture2D(mask,coord).rg;
        float grain=noiseAt(world.xz*.092);
        float shore=(field.g*255.-128.)/5.+(grain-.5)*.44;
        float aa=max(.035,fwidth(shore)*.6);
        float water=mix(smoothstep(-aa,aa,shore),field.r,smoothstep(.32,1.2,aa));
        // Preserve the atlas lettering laid over the lake.
        vec2 labelOffset=abs(world.xz-vec2(616.,423.));
        if(labelOffset.x<60. && labelOffset.y<29.) water*=1.-smoothstep(.39,.68,base.r);
        vec3 land=mountains(world,base,grain);
        land=mix(land,bankColor(world.xz,shore,land,grain),1.-smoothstep(.1,1.3,shore));
        land*=mix(vec3(1.),vec3(.073,.124,.23),dark);
        vec3 sea=lakeColor(world.xz,shore);
        vec2 margin=min(coord,1.-coord);
        float fade=smoothstep(0.,.095,min(margin.x,margin.y));
        vec3 backdrop=mix(vec3(.552,.571,.392),vec3(.008,.020,.041),dark);
        gl_FragColor=vec4(mix(backdrop,mix(land,sea,water),fade),1.);
        #include <colorspace_fragment>
      }`}/>
    </mesh>
  </group>;
}

function Batch({geometry, items, lit=false}){
  const ref=useRef();
  useLayoutEffect(()=>{
    const object=new Object3D();
    const color=new Color();
    items.forEach(([x,y,z,w,h,d,tint,angle=0,yaw=0],i)=>{
      object.position.set(x,y,z);
      object.rotation.set(0,yaw,angle,'YXZ');
      object.scale.set(w,h,d);
      object.updateMatrix();
      ref.current.setMatrixAt(i,object.matrix);
      ref.current.setColorAt(i,color.set(tint));
    });
    ref.current.instanceMatrix.needsUpdate=true;
    ref.current.instanceColor.needsUpdate=true;
    ref.current.computeBoundingSphere();
  },[items]);
  return <instancedMesh ref={ref} args={[geometry,undefined,items.length]}>
    {lit ? <meshBasicMaterial/> : <meshStandardMaterial roughness={.92} flatShading/>}
  </instancedMesh>;
}

function suRailings(season){
  const masonry=[];
  const stone=season.name==='冬'?'#ecf1f2':'#ccc2ad';
  const top=x=>1.25+1.42*(1-(x/9)**2);
  for(let x=-9;x<9;x+=.5){
    const y=top(x+.25);
    const angle=Math.atan((top(x+.5)-top(x))*2);
    masonry.push([x+.25,y,0,.53,.19,3.5,stone,angle]);
    for(const side of [-1,1]){
      for(const elevation of [.34,.66]){
        masonry.push([x+.25,y+elevation,side*1.61,.54,.09,.11,stone,angle]);
      }
      if(Number.isInteger(x)) masonry.push([x,top(x)+.42,side*1.61,.17,.86,.17,stone]);
    }
  }
  for(const side of [-1,1]){
    for(let i=0;i<24;i++){
      const angle=(i+.5)*Math.PI/24;
      masonry.push([4.7*Math.cos(angle),1.76*Math.sin(angle),side*1.61,.65,.32,.15,
        i%2?'#aba18e':'#bfb5a1',Math.atan2(-1.76*Math.cos(angle),4.7*Math.sin(angle))]);
    }
  }
  for(const side of [-1,1]){
    for(let x=-9;x<=9;x++){
      const y=top(x);
      if(x===9) masonry.push([x,y+.42,side*1.61,.17,.86,.17,stone]);
      masonry.push([x,y+.89,side*1.61,.25,.095,.25,stone]);
      masonry.push([x,y+.99,side*1.61,.16,.13,.16,stone]);
    }
  }
  return masonry;
}

// The approved asset spans 46 model units. Its ends meet the 26-unit
// opening in the raised causeway, with the arch foot at water level.
const bridgeScale=13/23;
const deckOffset=1.285-1.19*bridgeScale;

function Duanqiao({night,snow}){
  const {scene,parser}=useGLTF(import.meta.env.BASE_URL+'Duanqiao.glb');
  const model=useMemo(()=>{
    const copy=scene.clone();
    copy.traverse(node=>{
      if(!node.isMesh) return;
      const original=node.material;
      const material=original.clone();
      // The source uses a linear, monochrome grain map. GLB imports it as sRGB.
      if(material.map){
        material.map=original.map.clone();
        material.map.colorSpace='';
        material.map.needsUpdate=true;
        material.bumpMap=material.map;
        material.bumpScale=.012;
      }
      node.userData.surface=original;
      node.material=material;
    });
    return copy;
  },[scene]);
  useLayoutEffect(()=>{
    model.traverse(node=>{
      if(!node.isMesh) return;
      const original=node.userData.surface;
      const material=node.material;
      if(original.emissive.getHex()!==0){
        material.emissive.copy(original.emissive);
        if(night) material.emissive.set('#ffcb74');
        material.emissiveIntensity=night?2:1;
      }
      if(parser.associations.get(original)?.materials===3){
        material.color.copy(original.color);
        if(snow) material.color.set('#edf3f5');
      }
    });
  },[model,parser,night,snow]);
  return <group scale={bridgeScale}>
    <primitive object={model}/>
    {night && [-12.7,12.7].map(x=>
      <pointLight key={x} position={[x,5.7,0]} color="#ffbb70" intensity={16} distance={6}/>
    )}
  </group>;
}

function baiCauseway(season,night){
  const masonry=[],trunks=[],leaves=[],lights=[];
  const snowy=season.name==='冬';
  const stone=snowy?'#ecf1f2':'#ccc2ad';
  // The eastern approach slopes down to the mapped Beishan Street junction.
  masonry.push([14.1,.956,0,2.32,.14,4.94,stone,-.282]);
  for(const [start,end] of [[-118,-13]]){
    const length=end-start;
    masonry.push([(start+end)/2,.11,0,length,2.1,5.4,'#827d6f']);
    masonry.push([(start+end)/2,1.16,0,length,.14,5.3,snowy?'#f0f5fa':'#829955']);
    for(const side of [-1,1]){
      masonry.push([(start+end)/2,1.26,side*2.57,length,.2,.22,stone]);
      masonry.push([(start+end)/2,1.24,side*1.61,length,.16,.12,stone]);
    }
    for(let x=start;x<end;x++) masonry.push([x+.5,1.22,0,.986,.13,3.1,stone]);
  }
  for(const side of [-1,1]){
    for(let x=-112;x<=-16;x+=8){
      const z=side*2.06;
      if(Math.abs(x)<13) continue;
      const y=1.26;
      const index=Math.abs(x/8);
      trunks.push([x,y+1,z,.19,2,.19,'#594630']);
      for(let branch=-1;branch<=1;branch++){
        trunks.push([x+branch*.32,y+2,z,.085,1.35,.085,'#624937',-branch*.57]);
        leaves.push([x+branch*.75,y+2.9-Math.abs(branch)*.48,z+branch*.32,
          1.13,snowy?.56:1.14,1.06,season.foliage[(index+branch+4)%4]]);
      }
      if(index%2===0 && !snowy){
        for(let j=0;j<10;j++){
          const theta=j*Math.PI/5;
          leaves.push([x+1.29*Math.cos(theta),y+1.83,z+.91*Math.sin(theta),
            .19,.84+.4*Math.sin(j*3),.18,season.foliage[0]]);
        }
      }
      const lampZ=side*2.38;
      masonry.push([x,y+.69,lampZ,.1,1.38,.1,'#514335']);
      lights.push([x,y+1.49,lampZ,.32,.43,.32,night?'#ffdb83':'#f3e6b9']);
      masonry.push([x,y+1.75,lampZ,.46,.1,.46,'#494743']);
    }
  }
  return {masonry,trunks,leaves,lights};
}

export function Causeway({season,night}){
  const shapes=useMemo(()=>{
    const arch=new Shape();
    arch.moveTo(-9,-.5);
    arch.lineTo(-4.6,-.5);
    for(let i=0;i<=40;i++){
      const angle=Math.PI*(1-i/40);
      arch.lineTo(4.6*Math.cos(angle),1.65*Math.sin(angle));
    }
    arch.lineTo(4.6,-.5);
    arch.lineTo(9,-.5);
    for(let x=9;x>=-9;x-=.5) arch.lineTo(x,1.25+1.42*(1-(x/9)**2));
    arch.closePath();
    return {stone:stonework(),arch:new ExtrudeGeometry(arch,{depth:3.2,bevelEnabled:false}),
      box:new BoxGeometry(),trunk:new CylinderGeometry(.58,1,1,6),leaf:new DodecahedronGeometry(1)};
  },[]);
  const banks=useMemo(()=>embankments(season.name==='冬',night),[season,night]);
  const railings=useMemo(()=>suRailings(season),[season]);
  const detail=useMemo(()=>baiCauseway(season,night),[season,night]);
  return <>
    <hemisphereLight intensity={night?.72:1.65} color={night?'#91bbff':'#fff9e8'} groundColor="#adac96"/>
    <directionalLight position={[250,450,320]} intensity={night?.65:2.3} color={night?'#8abaff':'#fff0cd'}/>
    <group name="causeway">
      <Batch geometry={shapes.box} items={banks.blocks}/>
      <Batch geometry={shapes.box} items={banks.lights} lit/>
      {spans.map(({id,x,z,yaw,length,rise})=>
        <group key={id} position={[x,1.25*(1-rise),z]} rotation-y={yaw} scale={[length/18,rise,1]}>
          <mesh geometry={shapes.arch} position-z={-1.6}>
            <meshStandardMaterial map={shapes.stone} roughness={.94}/>
          </mesh>
          <Batch geometry={shapes.box} items={railings}/>
        </group>
      )}
    <group position={[638,0,168]} rotation-y={.902}>
      <Duanqiao night={night} snow={season.name==='冬'}/>
      <group position-y={-deckOffset}>
        <Batch geometry={shapes.box} items={detail.masonry}/>
        <Batch geometry={shapes.trunk} items={detail.trunks}/>
        <Batch geometry={shapes.leaf} items={detail.leaves}/>
        <Batch geometry={shapes.box} items={detail.lights} lit/>
      </group>
    </group>
    </group>
  </>;
}



