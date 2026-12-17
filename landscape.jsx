import { foliageGeometry } from './SuTrees.js';
import {Cruises} from './Cruises.jsx';
import {baiCauseway,jindai,spray,deckFinish} from './BaiCauseway.js';
import { Roads, gradeRoads } from './Roads.jsx';
import { useGLTF } from '@react-three/drei';
import { suFinish, bridgeModel, embankments, spans, stonework } from './bridges.js';
import { mountainHeight, mountainShader, Rocks } from './Mountains.jsx';
import { lakeShader, waveSlopes } from './water.js';
import { Matrix4, Vector2, WebGLRenderTarget } from 'three';
import React, { useMemo, useLayoutEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { BoxGeometry, CanvasTexture, Color, CylinderGeometry, Object3D, PlaneGeometry, SRGBColorSpace } from 'three';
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
    // Refresh moving boat reflections at 12 Hz when the camera is still.
    if(!dirty.current && lastView.equals(camera.matrixWorld) && mirror.width===w &&
       mirror.height===h && mirror.zoom===camera.zoom && current.time.value-mirror.lastUpdate<1/12) return;
    mirror.lastUpdate=current.time.value;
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

function Batch({geometry, items, su=false, deck=false, lit=false}){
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
    {lit ? <meshBasicMaterial/> : deck||su ? <meshStandardMaterial onBeforeCompile={su?suFinish:deckFinish}/> : <meshStandardMaterial side={geometry.type==="BufferGeometry"?2:0} roughness={.92} flatShading/>}
  </instancedMesh>;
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

export function Causeway({season,night}){
  const shapes=useMemo(()=>{
    return {stone:stonework(),
      limbs:new CylinderGeometry(.92,1,1,10),
      veil:foliageGeometry('veil'),lance:foliageGeometry('lance'),
      blossom:foliageGeometry('blossom'),broad:foliageGeometry('broad'),
      box:new BoxGeometry(),trunk:new CylinderGeometry(.58,1,1,6),leaf:spray(),jindai:jindai()};
  },[]);
  const banks=useMemo(()=>embankments(season,night),[season,night]);
  const bridges=useMemo(()=>spans.map(span=>({...span,...bridgeModel(span,season.name==='冬')})),[season]);
  const detail=useMemo(()=>baiCauseway(season,night),[season,night]);
  return <>
    <hemisphereLight intensity={night?.72:1.65} color={night?'#91bbff':'#fff9e8'} groundColor="#adac96"/>
    <directionalLight position={[250,450,320]} intensity={night?.65:2.3} color={night?'#8abaff':'#fff0cd'}/>
    <group name="causeway">
      <Cruises night={night}/>
      <Batch geometry={shapes.box} items={banks.blocks} su/>
      <Batch geometry={shapes.box} items={banks.lights} lit/>
      {Object.entries(banks.trees).map(([kind,items])=>items.length>0 &&
        <Batch key={kind} geometry={shapes[kind]} items={items}/>)}
      {bridges.map(({id,x,z,yaw,width,body,blocks,plaque,y})=>
        <group key={id} position={[x,0,z]} rotation-y={yaw}>
          <mesh geometry={body}><meshStandardMaterial onBeforeCompile={suFinish} map={shapes.stone} roughness={.94}/></mesh>
          <Batch geometry={shapes.box} items={blocks} su/>
          {[-1,1].map(sign=><mesh key={sign} position={[0,y,sign*(width/2+.004)]} rotation-y={sign===1?0:Math.PI}>
            <planeGeometry args={[.87,.32]}/>
            <meshStandardMaterial map={plaque}/>
          </mesh>)}
        </group>
      )}
    <group position={[638,0,168]} rotation-y={.902}>
      <Duanqiao night={night} snow={season.name==='冬'}/>
      <group position-y={-deckOffset}>
        <mesh geometry={shapes.jindai}><meshStandardMaterial map={shapes.stone}/></mesh>
        <Batch geometry={shapes.box} items={detail.masonry} deck/>
        <Batch geometry={shapes.trunk} items={detail.trunks}/>
        <Batch geometry={shapes.leaf} items={detail.leaves}/>
        <Batch geometry={shapes.box} items={detail.lights} lit/>
      </group>
    </group>
    </group>
  </>;
}
