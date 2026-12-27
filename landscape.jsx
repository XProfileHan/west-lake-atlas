import {Sky,finishInMist,mistShader,skyShader} from './Atmosphere.jsx';
import {lightingShader} from './timeOfDay.js';
import {Woodland} from './Woodland.jsx';
import {NorthSummit,PeakClouds,ridgeTerrain,ridgeTrees} from './TwinPeaks.jsx';
import {Landmarks} from './Landmarks.jsx';
import {cluster,planting,bridgeGroves,growGroves,treeShade,islandEdges} from './Groves.js';
import { foliageGeometry } from './SuTrees.js';
import {Cruises} from './Cruises.jsx';
import {baiCauseway,jindai,deckFinish,deckOffset,bridgeScale} from './BaiCauseway.js';
import {causewayGeometry,causewayFinish} from './Approaches.js';
import { Roads, gradeRoads } from './Roads.jsx';
import { useGLTF } from '@react-three/drei';
import { suFinish, suSections, bridgeModel, embankments, spans, stonework, springSite } from './bridges.js';
import { pavilion, steleFace, tablet, springGarden, gardenFinish } from './SpringDawn.js';
import { bridgeCenter, bridgeYaw, yudaiBridge, nameBoard, pondTrees, pondWalk, yudaiGrove } from './Yudai.js';
import { LotusGarden } from './LotusGarden.jsx';
import { buildCourt, courtFinish, courtTexture, courtTrees, moonGate, leafFinish } from './AutumnMoon.js';
import { jixianModel,guanghuaModel,archWillows,inscriptionMap } from './ShoreBuildings.js';
import { shoreTrees,barkFinish,sidewalkFinish } from './ShoreTrees.js';
import { avenue,lakeWillows,treeFoot,street } from './GushanRoad.js';
import {frontage,streetFinish} from './GushanFrontage.js';
import { places, moonCourt, duanqiao, snowSite, willowSite, fishSite, jixian, guanghua } from './data.js';
import { shoreFinish, shoreModel } from './WillowShore.js';
import { barkShader, grove, willowSpray, windShader } from './WillowGrove.js';
import { Oriole } from './Oriole.jsx';
import { Jingci } from './Jingci.jsx';
import { ThreePools } from './ThreePools.jsx';
import { pondTexture,pondCut } from './FishPond.js';
import { FishWater } from './FishWater.jsx';
import { harborModel } from './FlowerHarbor.js';
import { foliage, gardenFloor, gardenPlanting, harborFinish, peonyGeometry } from './Peonies.js';
import { bridgeWinter, frostedBark } from './BrokenBridge.js';
import { hallBoard, hall, inscription, snowPavilions, snowCourtFinish, snowBank } from './SnowPavilions.js';
import { mountainHeight, mountainShader, Rocks } from './Mountains.jsx';
import { lakeShader, waveSlopes } from './water.js';
import { IcosahedronGeometry, Matrix4, Vector2, WebGLRenderTarget } from 'three';
import React, { useMemo, useLayoutEffect, useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { BoxGeometry, CanvasTexture, Color, CylinderGeometry, Object3D, PlaneGeometry, SRGBColorSpace } from 'three';
import { lakeMask, width, height } from './terrain.js';

export const seasons = [
  { name:'春', foliage:['#93bb54','#ef9ca6','#ccda74','#f7cbd0'], lake:'#829e9a', hills:'#829364' },
  { name:'夏', foliage:['#51894a','#427542','#6b9e46','#377654'], lake:'#648c88', hills:'#557254' },
  { name:'秋', foliage:['#cf602f','#f8b646','#b54929','#c99e49'], lake:'#8397a2', hills:'#9c8859' },
  { name:'冬', foliage:['#e3eff2','#f5fafc','#bcd0d3','#aec2c8'], lake:'#7997ac', hills:'#dce8ee' },
];

export function Landscape({image, season, period}) {
  const material = useRef();
  const surfaceRef = useRef();
  const groveRef = useRef();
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
    // Blend the DEM into level terraces under the pagodas and their approach stairs.
    for(const [x,z,radius] of [[613,590,9],[593,130,4.3]]){
      const level=mountainHeight(x,z);
      for(let i=0;i<vertices.count;i++){
        const d=Math.hypot(vertices.getX(i)-x,vertices.getZ(i)-z);
        if(d>radius+6)continue;
        const f=Math.max(0,(d-radius)/6);
        vertices.setY(i,level+(vertices.getY(i)-level)*f*f*(3-2*f));
      }
    }
    surface.computeVertexNormals();
    return surface;
  },[]);
  const mask=useMemo(()=>lakeMask(),[]);
  const garden=useMemo(()=>gardenPlanting(season,geometry),[season,geometry]);
  const pond=useMemo(()=>pondTexture(garden),[garden]);
  useEffect(()=>()=>pond.dispose(),[pond]);
  const {sites,forest}=useMemo(()=>planting(geometry,mask),[geometry,mask]);
  const banks=useMemo(()=>bridgeGroves(suSections),[]);
  const oldTrees=useMemo(shoreTrees,[]);
  useEffect(()=>()=>oldTrees.trunks.dispose(),[oldTrees]);
  const woodland=useMemo(()=>forest.concat(banks.sprays,yudaiGrove(),oldTrees.sprays),[forest,banks,oldTrees]);
  const ridges=useMemo(()=>period.peaks?ridgeTerrain(geometry):null,[period.peaks,geometry]);
  useEffect(()=>()=>ridges?.dispose(),[ridges]);
  const westernTrees=useMemo(()=>ridges?ridgeTrees():null,[ridges]);
  const shade=useMemo(()=>new CanvasTexture(treeShade(sites,forest)),[sites,forest]);
  const uniforms = useMemo(()=>{
    const texture = new CanvasTexture(image);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 4;
    return {fogDensity:{value:0},fogColor:{value:new Color()},snow:{value:0},mask:{value:new CanvasTexture(mask)},shade:{value:shade}, waves:{value:waveSlopes()},
      reflection:{value:mirror.texture},resolution:{value:new Vector2()},atlas:{value:texture}, time:{value:0}, daylight:{value:{}},
      pond:{value:pond},lake:{value:new Color()}, forest:{value:new Color()}};
  },[image,mask,shade,pond]);
  const mist=useMemo(()=>finishInMist(uniforms.waves,uniforms.daylight),[uniforms]);
  const groups=useMemo(()=>({
    ...growGroves(sites,season),...islandEdges(mask,season)
  }),[sites,mask,season]);
  const species=useMemo(()=>({
    stones:new IcosahedronGeometry(1,0),rushes:cluster('pine'),
    limbs:new CylinderGeometry(.72,1,1,7),pine:cluster('pine'),
    maple:cluster('maple'),ginkgo:cluster('ginkgo')
  }),[]);
  useLayoutEffect(()=>{
    const current = material.current.uniforms;
    dirty.current=true;
    current.lake.value.set(season.lake);
    current.forest.value.set(season.hills);
    // Keep the same struct reference for the compiled materials and mirror.
    Object.assign(uniforms.daylight.value,period);
    current.snow.value = Number(season.name==='冬');
  },[season, period, uniforms]);
  useFrame((state,delta)=>{
    const {gl,scene,camera}=state;
    const current=material.current.uniforms;
    current.time.value += delta;
    // Keep haze low over the water and lift it as the camera moves to the overview.
    if(scene.fog)scene.fog.density=period.density/(1+(Math.max(camera.position.y,0)/118)**2.15);
    const size=gl.getDrawingBufferSize(current.resolution.value);
    const w=Math.ceil(size.x*.65), h=Math.ceil(size.y*.65);
    camera.updateMatrixWorld();
    if(camera.position.y>320)return;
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
      model.scale.y=groveRef.current.scale.y=-1;
      gl.setRenderTarget(mirror);
      gl.render(scene,camera);
    } finally {
      model.scale.y=groveRef.current.scale.y=1;
      surfaceRef.current.visible=true;
      scene.background=background;
      gl.setClearAlpha(alpha);
      gl.setRenderTarget(target);
    }
  });
  return <>
    <group ref={groveRef}>
      <ThreePools {...{uniforms,season,period}}/>
      <FlowerHarbor trees={garden} {...{season,period}}/>
      <LotusGarden mask={mask} season={season}/>
      <Batch geometry={species.limbs} items={banks.limbs}/>
      <mesh geometry={oldTrees.trunks}>
        <meshStandardMaterial vertexColors side={2} roughness={.96} onBeforeCompile={barkFinish}/>
      </mesh>
      <Woodland mist={mist} trees={woodland} waves={uniforms.waves} season={season} daylight={uniforms.daylight} period={period}/>
      <TreeBatches groups={groups} shapes={species} mist={mist}/>
    </group>
    <group ref={surfaceRef}>
    {ridges&&<>
      <NorthSummit snow={season.name==='冬'}/>
      <Woodland mist={mist} trees={westernTrees} waves={uniforms.waves} season={season} daylight={uniforms.daylight} period={period}/>
      <PeakClouds waves={uniforms.waves} daylight={uniforms.daylight}/>
    </>}
    <FishWater {...{uniforms,period,season}}/>
    <Sky waves={uniforms.waves} daylight={uniforms.daylight}/>
    <Roads terrain={geometry} daylight={uniforms.daylight} snow={season.name==='冬'}/>
    <Rocks mist={mist} snow={season.name==='冬'}/>
    <mesh geometry={ridges??geometry}>
    <shaderMaterial fog ref={material} uniforms={uniforms} vertexShader={`
      varying vec2 coord;
      varying vec3 world;
      varying vec3 terrainNormal;
      #include <fog_pars_vertex>
      void main(){
        coord=uv;
        world=position;
        terrainNormal=normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        vFogDepth=gl_Position.w;
      }`} fragmentShader={`
      uniform sampler2D atlas,shade,waves;
      #include <fog_pars_fragment>
      uniform vec3 forest;
      ${lightingShader}
      ${skyShader}
      ${lakeShader}
      ${pondCut}
      varying vec2 coord;
      varying vec3 world;
      ${mountainShader}
      ${mistShader}
      void main(){
        if(inPond(world.xz))discard;
        vec3 base=texture2D(atlas,coord).rgb;
        vec2 field=texture2D(mask,coord).rg;
        float grain=noiseAt(world.xz*.092);
        float shore=(field.g*255.-128.)/5.+(grain-.5)*.44;
        float aa=max(.035,fwidth(shore)*.6);
        float water=mix(smoothstep(-aa,aa,shore),field.r,smoothstep(.32,1.2,aa));
        vec3 land=mountains(world,base,grain);
        ${gardenFloor}
        land=mix(land,bankColor(world.xz,shore,land,grain),1.-smoothstep(.1,1.3,shore));
        vec2 isle=abs(world.xz-vec2(557.,475.));
        if((isle.x<24. && isle.y<25.) || (abs(world.z-358.)<10. && abs(world.x-530.)<29.)){
          float turf=smoothstep(.12,1.2,-shore)*(.7+.19*noiseAt(world.xz*2.));
          land=mix(land,forest*.85,turf*(1.-snow));
        }
        vec2 cover=texture2D(shade,coord).rg;
        float canopy=min(1.,cover.r+cover.g*(1.-.86*snow));
        land*=1.-canopy*(.47+.18*noiseAt(world.xz*6.));
        land*=daylight.landLight;
        land=valleyMist(land,world);
        vec3 sea=lakeColor(world.xz,shore);
        vec2 margin=min(coord+daylight.peaks*vec2(.32727,.48),1.-coord);
        float fade=smoothstep(0.,.095,min(margin.x,margin.y));
        gl_FragColor=vec4(mix(daylight.horizon,mix(land,sea,water),fade),1.);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`}/>
    </mesh>
  </group></>;
}

function TreeBatches({groups,shapes,mist}){
  // Cull whole patches outside the camera, especially on low-angle shots.
  const patches=useMemo(()=>{
    const chunks=new Map();
    for(const [kind,items] of Object.entries(groups)){
      for(const item of items){
        const key=kind+'-'+Math.floor(item[0]/96)+'-'+Math.floor(item[2]/96);
        if(!chunks.has(key))chunks.set(key,{key,kind,items:[]});
        chunks.get(key).items.push(item);
      }
    }
    return [...chunks.values()];
  },[groups]);
  useFrame(({camera})=>{
    const altitude=camera.position.y/camera.zoom;
    const fraction=altitude>220?.13:altitude>95?.4:1;
    for(const kind of Object.keys(groups)){
      const geometry=shapes[kind];
      if(geometry.type==='BufferGeometry'&&!geometry.index){
        geometry.setDrawRange(0,3*Math.ceil(geometry.attributes.position.count*fraction/3));
      }
    }
  },-1);
  return patches.map(({key,kind,items})=><Batch key={key} geometry={shapes[kind]} items={items} mist={mist}/>);
}

function Batch({geometry, items, mist, su=false, deck=false, lampColor,vertexColors=false}){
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
    {lampColor ? <meshBasicMaterial color={lampColor}/> : deck||su ? <meshStandardMaterial onBeforeCompile={su?suFinish:deckFinish}/> : <meshStandardMaterial key={mist===frostedBark?'frost':'plain'} onBeforeCompile={mist} vertexColors={vertexColors} side={geometry.type==="BufferGeometry"?2:0} roughness={.92} flatShading/>}
  </instancedMesh>;
}

function Duanqiao({lamps,snow}){
  const {scene,parser}=useGLTF(import.meta.env.BASE_URL+'Duanqiao.glb');
  const winter=useMemo(()=>({value:0}),[]);
  const model=useMemo(()=>{
    const copy=scene.clone();
    const finish=bridgeWinter(winter);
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
      if(parser.associations.get(original)?.materials===3)material.defines={...material.defines,DUAN_SURFACE:1};
      material.onBeforeCompile=finish;
      node.material=material;
    });
    return copy;
  },[scene,parser,winter]);
  useLayoutEffect(()=>{
    winter.value=Number(snow);
    const lightColor=new Color('#ffcb74');
    model.traverse(node=>{
      if(!node.isMesh) return;
      const original=node.userData.surface;
      const material=node.material;
      if(original.emissive.getHex()!==0){
        material.emissive.copy(original.emissive);
        material.emissive.lerp(lightColor,lamps);
        material.emissiveIntensity=1+lamps;
      }
    });
  },[model,winter,lamps,snow]);
  return <group scale={bridgeScale}>
    <primitive object={model}/>
    {[-12.7,12.7].map(x=>
      <pointLight key={x} position={[x,5.7,0]} color="#ffbb70" intensity={16*lamps} distance={6}/>
    )}
  </group>;
}

function SnowCourt({season,period,shapes}){
  const snow=season.name==='冬';
  const model=useMemo(()=>snowPavilions(snow),[snow]);
  const trees=useMemo(()=>snowBank(season),[season]);
  const board=useMemo(hallBoard,[]);
  const face=useMemo(()=>steleFace('斷橋殘雪'),[]);
  useEffect(()=>()=>{board.dispose();face.dispose();},[board,face]);
  useEffect(()=>()=>model.surfaces.dispose(),[model]);
  const {bottom,width,height,depth}=inscription;
  return <group name="断桥残雪" position={[snowSite[0],0,snowSite[1]]} rotation-y={-Math.PI/2}>
    <TreeBatches groups={trees} shapes={shapes} mist={snow?frostedBark:undefined}/>
    <Batch geometry={shapes.box} items={model.boxes} mist={snowCourtFinish}/>
    <Batch geometry={shapes.limbs} items={model.round} mist={snowCourtFinish}/>
    <Batch geometry={shapes.box} items={model.lights} lampColor={period.lamps?period.lampColor:'#aa5833'}/>
    <mesh geometry={model.surfaces}><meshStandardMaterial vertexColors side={2} roughness={.91}/></mesh>
    {[-1,1].map(s=><mesh key={s} position={[0,bottom+height/2,s*(depth/2+.002)]} rotation-y={s<0?Math.PI:0}>
      <planeGeometry args={[width,height]}/>
      <meshStandardMaterial map={face} emissiveMap={face} emissive="#ffce8b" emissiveIntensity={period.lamps*.54}/>
    </mesh>)}
    <mesh position={[hall.x,2.488,hall.z+1.307]}>
      <planeGeometry args={[1.24,.298]}/>
      <meshStandardMaterial map={board} emissiveMap={board} emissive="#ffe0b7" emissiveIntensity={period.lamps}/>
    </mesh>
  </group>;
}

function SpringDawn({season,shapes}){
  const snow=season.name==='冬';
  const model=useMemo(()=>pavilion(snow),[snow]);
  const trees=useMemo(()=>springGarden(season),[season]);
  const inscription=useMemo(steleFace,[]);
  useEffect(()=>()=>inscription.dispose(),[inscription]);
  useEffect(()=>()=>model.roof.dispose(),[model]);
  const [,,,x,z]=places.find(place=>place[0]==='spring');
  return <group name="苏堤春晓" position={[x,0,z]} rotation-y={springSite.yaw}>
    <TreeBatches groups={trees} shapes={shapes} mist={gardenFinish}/>
    <Batch geometry={shapes.box} items={model.box} mist={gardenFinish}/>
    <Batch geometry={shapes.limbs} items={model.round} mist={gardenFinish}/>
    <mesh geometry={model.roof}><meshStandardMaterial vertexColors side={2} roughness={.84}/></mesh>
    <mesh position={[0,tablet.bottom+tablet.height/2,tablet.depth/2+.001]}>
      <planeGeometry args={[tablet.width,tablet.height]}/>
      <meshStandardMaterial map={inscription} roughness={.94}/>
    </mesh>
  </group>;
}

function Quyuan({season,period,shapes}){
  const snow=season.name==='冬';
  const bridge=useMemo(()=>yudaiBridge(snow),[snow]);
  const walk=useMemo(()=>pondWalk(snow),[snow]);
  const trees=useMemo(()=>pondTrees(season),[season]);
  const board=useMemo(nameBoard,[]);
  const glow=useMemo(()=>({value:0}),[]);
  useLayoutEffect(()=>{glow.value=period.lamps;},[glow,period]);
  const finish=useMemo(()=>shader=>{
    gardenFinish(shader);
    shader.uniforms.lanterns=glow;
    shader.fragmentShader='uniform float lanterns;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 toLight=abs(gardenPos)-vec3(1.46,3.085,1.065);
      outgoingLight+=vec3(1.,.46,.13)*lanterns*diffuseColor.rgb*.47/(.089+dot(toLight,toLight));
      #include <opaque_fragment>
    `);
  },[glow]);
  useEffect(()=>()=>board.dispose(),[board]);
  useEffect(()=>()=>bridge.roofs.dispose(),[bridge]);
  return <group name="曲院风荷">
    <Batch geometry={shapes.box} items={walk} su/>
    <group position={bridgeCenter} rotation-y={bridgeYaw} name="玉带晴虹">
      <Batch geometry={shapes.box} items={bridge.boxes} mist={finish}/>
      <Batch geometry={shapes.limbs} items={bridge.round} mist={finish}/>
      <Batch geometry={shapes.limbs} items={bridge.lights} lampColor={period.lampColor}/>
      <mesh geometry={bridge.roofs}><meshStandardMaterial vertexColors side={2} roughness={.82}/></mesh>
      <TreeBatches groups={trees} shapes={shapes}/>
      {[-1,1].map(s=><mesh key={s} position={[0,3.199,s*1.012]} rotation-y={s<0?Math.PI:0}>
        <planeGeometry args={[.948,.237]}/>
        <meshStandardMaterial map={board} emissiveMap={board} emissive="#ffb464" emissiveIntensity={period.lamps*.47}/>
      </mesh>)}
    </group>
  </group>;
}

function Plaque({title,period,position,size,yaw=0,blue=false,vertical=false,modern=false}){
  const map=useMemo(()=>inscriptionMap(title,blue,vertical,modern),[title,blue,vertical,modern]);
  useEffect(()=>()=>map.dispose(),[map]);
  return <mesh position={position} rotation-y={yaw}>
    <planeGeometry args={size}/>
    <meshStandardMaterial map={map} emissiveMap={map} emissive="#ffdda1" emissiveIntensity={period.lamps*.95+.16}/>
  </mesh>;
}

function LakesideBuilding({site,model,period,shapes,name,children}){
  const lights=useMemo(()=>({value:0}),[]);
  const finish=useMemo(()=>courtFinish(lights),[lights]);
  useLayoutEffect(()=>{lights.value=period.lamps;},[lights,period]);
  useEffect(()=>()=>model.surfaces.dispose(),[model]);
  return <group name={name} position={[site.x,0,site.z]} rotation-y={site.yaw}>
    <Batch geometry={shapes.box} items={model.boxes} mist={finish}/>
    <Batch geometry={shapes.limbs} items={model.round} mist={finish}/>
    <Batch geometry={shapes.box} items={model.lamps} lampColor={period.lamps?period.lampColor:'#67442d'}/>
    <mesh geometry={model.surfaces}><meshStandardMaterial vertexColors side={2} roughness={.89} onBeforeCompile={finish}/></mesh>
    {children}
  </group>;
}

function GushanAvenue({season,period,shapes}){
  const snow=season.name==='冬';
  const stones=useMemo(()=>avenue(snow),[snow]);
  const fronts=useMemo(()=>frontage(snow),[snow]);
  const lights=useMemo(()=>({value:0}),[]);
  useLayoutEffect(()=>{lights.value=period.lamps;},[lights,period.lamps]);
  const groundFinish=useMemo(()=>shader=>sidewalkFinish(shader,lights),[lights]);
  const litWindows=useMemo(()=>fronts.windows.map((pane,i)=>{
    const copy=pane.slice();
    copy[6]=i%4?'#cb9866':'#936437';
    return copy;
  }),[fronts]);
  useEffect(()=>()=>fronts.masonry.dispose(),[fronts]);
  const willows=useMemo(()=>grove(season.name,lakeWillows.map(s=>{
    const [x,z]=treeFoot(s,1),{nx,nz}=street(s);
    return {x,z,nx,nz};
  })),[season.name]);
  const near=useRef(),clock=useMemo(()=>({value:0}),[]);
  const wind=useMemo(()=>windShader(clock),[clock]);
  const spray=useMemo(()=>willowSpray(snow),[snow]);
  useEffect(()=>()=>{stones.pavement.dispose();spray.dispose();},[stones,spray]);
  useFrame(({camera},dt)=>{
    clock.value+=Math.min(dt,.09);
    const {x,y,z}=camera.position;
    const distance=Math.hypot(Math.max(0,Math.abs(x-522)-34),y,z-296)/camera.zoom;
    near.current.visible=distance<185;
    spray.setDrawRange(0,spray.attributes.position.count*(distance<38?1:distance<81?3/7:1/7));
  },-1);
  return <group name="孤山路南岸">
    <mesh geometry={stones.pavement}><meshStandardMaterial vertexColors side={2} onBeforeCompile={groundFinish}/></mesh>
    <Batch geometry={shapes.box} items={stones.blocks} mist={groundFinish}/>
    <Batch geometry={shapes.limbs} items={stones.posts} mist={groundFinish}/>
    <Batch geometry={shapes.box} items={stones.lights} lampColor={period.lampColor}/>
    <mesh geometry={fronts.masonry}><meshStandardMaterial vertexColors side={2} onBeforeCompile={streetFinish}/></mesh>
    <Batch geometry={shapes.box} items={fronts.blocks} mist={streetFinish}/>
    <Batch geometry={shapes.limbs} items={fronts.columns} mist={streetFinish}/>
    <Batch geometry={shapes.carving} items={fronts.carvings} mist={streetFinish}/>
    <Batch geometry={shapes.box} items={period.lamps?litWindows:fronts.windows} lampColor={period.lamps?period.windowColor:undefined}/>
    {fronts.plaques.map(board=><Plaque key={board.title} {...board} period={period}/>)}
    <group ref={near}>
      <Batch geometry={shapes.limbs} items={willows.limbs} mist={snow?frostedBark:barkShader}/>
      {!!willows.crowns.length&&<Batch geometry={shapes.lance} items={willows.crowns} mist={wind}/>}
      <Batch geometry={spray} items={willows.leaves} mist={wind} vertexColors/>
    </group>
  </group>;
}

function Lakefront({season,period,shapes}){
  const snow=season.name==='冬';
  const pagoda=useMemo(()=>jixianModel(snow),[snow]);
  const arch=useMemo(()=>guanghuaModel(snow),[snow]);
  const trees=useMemo(()=>archWillows(season),[season]);
  return <>
    <LakesideBuilding site={jixian} name="集贤亭" model={pagoda} {...{period,shapes}}>
      <Plaque title="集賢亭" period={period} position={[0,1.993,1.25]} size={[.934,.334]}/>
      {['眾說林亭美湖城綺陌容嘯傲','天成雲水鄉景勝新妝亦經綸'].map((title,i)=>
        <Plaque key={title} vertical title={title} period={period} position={[i?-.645:.645,1.18,1.223]} size={[.12,1.285]}/>)}
    </LakesideBuilding>
    <LakesideBuilding site={guanghua} name="光华复旦" model={arch} {...{period,shapes}}>
      <TreeBatches groups={trees} shapes={shapes}/>
      {[-1,1].map(s=><Plaque key={s} title="光华复旦" blue period={period} position={[0,2.51,s*.137]}
        yaw={s<0?Math.PI:0} size={[1.281,.522]}/>)}
    </LakesideBuilding>
    <GushanAvenue {...{season,period,shapes}}/>
  </>;
}

function AutumnMoon({season,period,shapes}){
  const snow=season.name==='冬';
  const model=useMemo(()=>buildCourt(snow),[snow]);
  const trees=useMemo(()=>courtTrees(season),[season]);
  const gate=useMemo(moonGate,[]);
  const board=useMemo(()=>courtTexture(),[]);
  const stele=useMemo(()=>courtTexture(true),[]);
  const lights=useMemo(()=>({value:0}),[]);
  const finish=useMemo(()=>courtFinish(lights),[lights]);
  const glazing=useMemo(()=>{
    const apply=courtFinish(lights,true);
    return shader=>apply(shader);
  },[lights]);
  const foliage=useMemo(()=>leafFinish(lights),[lights]);
  useLayoutEffect(()=>{lights.value=period.lamps;},[lights,period]);
  useEffect(()=>()=>{board.dispose();stele.dispose();gate.dispose();},[board,stele,gate]);
  useEffect(()=>()=>model.roofs.dispose(),[model]);
  return <group name="平湖秋月" position={[moonCourt.x,0,moonCourt.z]} rotation-y={moonCourt.yaw}>
    <Plaque title="月波亭" period={period} position={[-6.203,2.153,-2.37]} yaw={-Math.PI/2} size={[1.026,.332]}/>
    <Batch geometry={shapes.box} items={model.boxes} mist={finish}/>
    <Batch geometry={shapes.limbs} items={model.round} mist={finish}/>
    <Batch geometry={shapes.box} items={model.windows} mist={glazing}/>
    <Batch geometry={shapes.box} items={model.bulbs} lampColor={period.lamps?period.lampColor:'#8d6546'}/>
    <TreeBatches groups={trees} shapes={shapes} mist={foliage}/>
    <mesh geometry={model.roofs}><meshStandardMaterial vertexColors side={2} roughness={.91} onBeforeCompile={finish}/></mesh>
    <mesh geometry={gate} position={[0,.63,-1.307]}>
      <meshStandardMaterial color="#e4dace" emissive="#ffbb77" emissiveIntensity={period.lamps*.064}/>
    </mesh>
    {[-1,1].map(s=><group key={s}>
      <mesh position={[0,2.464,s*1.878]} rotation-y={s<0?Math.PI:0}>
        <planeGeometry args={[1.55,.386]}/>
        <meshStandardMaterial map={board} emissiveMap={board} emissive="#ffde99" emissiveIntensity={period.lamps*1.34}/>
      </mesh>
      <mesh position={[5.16,1.51,-3.805+s*.11]} rotation-y={s<0?Math.PI:0}>
        <planeGeometry args={[.585,1.314]}/>
        <meshStandardMaterial map={stele} emissiveMap={stele} emissive="#ffdcab" emissiveIntensity={period.lamps*.78}/>
      </mesh>
    </group>)}
  </group>;
}

function FlowerHarbor({trees,season,period}){
  const group=useRef(),plants=useRef();
  const snow=season.name==='冬';
  const shapes=useMemo(()=>({
    box:new BoxGeometry(),rock:new IcosahedronGeometry(1,1),limbs:new CylinderGeometry(.91,1,1,10),
    veil:foliageGeometry('veil'),lance:foliageGeometry('lance'),maple:cluster('maple'),
    broad:foliageGeometry('broad'),peony:peonyGeometry(),foliage:foliage()
  }),[]);
  const model=useMemo(()=>harborModel(snow),[snow]);
  const sign=useMemo(()=>courtTexture(false,'牡丹亭'),[]);
  useEffect(()=>()=>{sign.dispose();Object.values(shapes).forEach(g=>g.dispose())},[sign,shapes]);
  useEffect(()=>()=>model.surface.dispose(),[model]);
  useFrame(({camera})=>{
    const p=camera.position;
    const range=Math.hypot(p.x-fishSite.x,p.y,p.z-fishSite.z)/camera.zoom;
    group.current.visible=range<360;
    plants.current.visible=range<172;
    shapes.peony.setDrawRange(0,range<40?Infinity:648);
    shapes.maple.setDrawRange(0,range<48?Infinity:240);
  },-1);
  return <group ref={group} name="花港观鱼" position={[fishSite.x,0,fishSite.z]}>
    <mesh geometry={model.surface}><meshStandardMaterial vertexColors side={2} onBeforeCompile={harborFinish}/></mesh>
    <Batch geometry={shapes.box} items={model.boxes} mist={harborFinish}/>
    <Batch geometry={shapes.limbs} items={model.round} mist={harborFinish}/>
    <Batch geometry={shapes.limbs} items={model.lamps} lampColor={period.lampColor}/>
    <Batch geometry={shapes.rock} items={model.stones} mist={harborFinish}/>
    <mesh position={model.plaque} rotation-y={Math.PI/2}>
      <planeGeometry args={[1.01,.287]}/>
      <meshStandardMaterial map={sign} emissiveMap={sign} emissive="#ffde9f" emissiveIntensity={.23+period.lamps*.67}/>
    </mesh>
    <group ref={plants}>
      {Object.entries(trees).map(([kind,items])=>items.length>0&&<Batch key={kind} geometry={shapes[kind]}
        items={items} vertexColors={kind==='peony'} mist={kind==='limbs'?harborFinish:undefined}/>)}
    </group>
  </group>;
}

function WillowShore({season,period,shapes,birdsong}){
  const snow=season.name==='冬';
  const group=useRef(),clock=useMemo(()=>({value:0}),[]);
  const wind=useMemo(()=>windShader(clock),[clock]);
  const model=useMemo(()=>shoreModel(snow),[snow]);
  const trees=useMemo(()=>grove(season.name),[season]);
  const spray=useMemo(()=>willowSpray(snow),[snow]);
  const plaque=useMemo(()=>steleFace('柳浪聞鶯'),[]);
  useEffect(()=>()=>plaque.dispose(),[plaque]);
  useEffect(()=>()=>{model.walk.dispose();model.roof.dispose();spray.dispose();},[model,spray]);
  useFrame(({camera},dt)=>{
    clock.value+=Math.min(dt,.09);
    const p=camera.position;
    const distance=Math.hypot(p.x-willowSite.x,p.y,p.z-willowSite.z)/camera.zoom;
    group.current.visible=distance<330;
    spray.setDrawRange(0,spray.attributes.position.count*(distance<43?1:distance<104?3/7:1/7));
  },-1);
  return <group name="柳浪闻莺" position={[willowSite.x,0,willowSite.z]} rotation-y={willowSite.yaw}>
    <mesh geometry={model.walk}><meshStandardMaterial vertexColors side={2} onBeforeCompile={shoreFinish}/></mesh>
    <group ref={group}>
      <mesh geometry={model.roof}><meshStandardMaterial vertexColors side={2} onBeforeCompile={shoreFinish}/></mesh>
      <Batch geometry={shapes.box} items={model.boxes} mist={shoreFinish}/>
      <Batch geometry={shapes.limbs} items={model.round} mist={shoreFinish}/>
      <Batch geometry={shapes.limbs} items={model.lamps} lampColor={period.lampColor}/>
      {model.tablets.map(({position,yaw})=><mesh key={yaw} position={position} rotation-y={yaw}>
        <planeGeometry args={[.62,1.42]}/>
        <meshStandardMaterial map={plaque} emissiveMap={plaque} emissive="#ffd693" emissiveIntensity={period.lamps*.61}/>
      </mesh>)}
      <Batch geometry={shapes.limbs} items={trees.limbs} mist={snow?frostedBark:barkShader}/>
      {!!trees.crowns.length&&<Batch geometry={shapes.lance} items={trees.crowns} mist={wind}/>}
      <Batch geometry={spray} items={trees.leaves} mist={wind} vertexColors/>
      <Oriole birdsong={birdsong}/>
    </group>
  </group>;
}

export function Causeway({season,period,birdsong,bell}){
  const shapes=useMemo(()=>{
    return {stone:stonework(),carving:new IcosahedronGeometry(1,1),
      limbs:new CylinderGeometry(.92,1,1,10),
      veil:foliageGeometry('veil'),lance:foliageGeometry('lance'),
      blossom:foliageGeometry('blossom'),broad:foliageGeometry('broad'),maple:cluster('maple'),
      box:new BoxGeometry(),jindai:jindai()};
  },[]);
  const banks=useMemo(()=>embankments(season),[season]);
  const bridges=useMemo(()=>spans.map(span=>({...span,...bridgeModel(span,season.name==='冬')})),[season]);
  const detail=useMemo(()=>baiCauseway(season),[season]);
  const snow=season.name==='冬';
  const approaches=useMemo(()=>causewayGeometry(snow),[snow]);
  useEffect(()=>()=>approaches.dispose(),[approaches]);
  return <>
    <hemisphereLight intensity={period.fill} color={period.ambient} groundColor={period.ground}/>
    <directionalLight position={period.sun} intensity={period.intensity} color={period.sunlight}/>
    <group name="causeway">
      <SpringDawn season={season} shapes={shapes}/>
      <Quyuan {...{season,period,shapes}}/>
      <AutumnMoon {...{season,period,shapes}}/>
      <Lakefront {...{season,period,shapes}}/>
      <WillowShore {...{season,period,shapes,birdsong}}/>
      <Jingci {...{season,period,bell,shapes,Batch}}/>
      <Landmarks period={period} snow={season.name==='冬'}/>
      <Cruises lamps={period.lamps}/>
      <mesh geometry={approaches}>
        <meshStandardMaterial vertexColors side={2} roughness={.94} onBeforeCompile={causewayFinish}/>
      </mesh>
      <Batch geometry={shapes.box} items={banks.blocks} su/>
      <Batch geometry={shapes.box} items={banks.lights} lampColor={period.lampColor}/>
      <TreeBatches groups={banks.trees} shapes={shapes}/>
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
    <group position={[duanqiao.x,0,duanqiao.z]} rotation-y={duanqiao.yaw}>
      <Duanqiao lamps={period.lamps} snow={season.name==='冬'}/>
      <SnowCourt {...{season,period,shapes}}/>
      <group position-y={-deckOffset}>
        <mesh geometry={shapes.jindai}><meshStandardMaterial map={shapes.stone}/></mesh>
        <Batch geometry={shapes.box} items={detail.masonry} deck/>
        <TreeBatches groups={detail.trees} shapes={shapes} mist={season.name==='冬'?frostedBark:undefined}/>
        <Batch geometry={shapes.box} items={detail.lights} lampColor={period.lampColor}/>
      </group>
    </group>
    </group>
  </>;
}
