import React,{useMemo,useRef,useEffect} from 'react';
import {useFrame} from '@react-three/fiber';
import {AdditiveBlending,DoubleSide} from 'three';
import {stonePagodas,pagodaBearings,pagodaScale} from './data.js';
import {carvePagoda} from './StonePagoda.js';
import shore from './shoreline.json';

// Look southeast from the island side. Approach the western stone lantern
// on small screens so its openings remain legible without moving any tower.
export function poolsView(aspect,height=window.innerHeight){
  const portrait=Math.min(1,Math.max(0,(1.48-aspect)/1.02));
  const [x,z]=stonePagodas[0];
  const range=4.18-1.44*portrait,bearing=1.29-.062*portrait;
  const cx=x-range*Math.sin(bearing),cz=z-range*Math.cos(bearing);
  const axis=1.051+.015*portrait;
  const dx=-range*Math.sin(axis),dz=-range*Math.cos(axis);
  const lift=Math.max(0,Math.min(1,(520-height)/160));
  const elevation=.665;
  const aim=elevation+range*(-.012+.016*portrait+.055*lift);
  return [cx-dx,aim,cz-dz,dx,elevation-aim,dz,Math.min(1.108-.08*lift,aspect*(.71-.055*portrait))];
}

function stoneFinish({waves,time},lit,snow){
  return shader=>{
    Object.assign(shader.uniforms,{waves,time,lit:{value:lit},snow:{value:snow}});
    shader.vertexShader=`
      attribute float warm;
      varying vec3 local;
      varying float heat,phase;
    `+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      local=position;
      heat=warm;
      phase=modelMatrix[3].x;
    `);
    shader.fragmentShader=`
      uniform sampler2D waves;
      uniform float time,lit,snow;
      varying vec3 local;
      varying float heat,phase;
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 uvRock=(local.xy+local.zy*vec2(.71,-.32))*.086+phase*.013;
      float patches=texture2D(waves,uvRock).b;
      float grit=texture2D(waves,uvRock*5.7).b;
      float dust=texture2D(waves,uvRock*23.).b;
      float fleck=fract(52.982*fract(dot(floor(uvRock*2400.),vec2(.06711,.00584))));
      float stone=.46+.41*patches+.26*grit+.32*dust+.21*fleck;
      float algae=1.-smoothstep(.04,.205,local.y-.115*patches);
      vec3 tint=mix(vec3(1.),vec3(.26,.35,.21),algae);
      tint=mix(tint,vec3(.66,.67,.69),smoothstep(.54,.89,patches+.17*grit));
      diffuseColor.rgb*=stone*tint*(gl_FrontFacing?1.:.14);
      // Incised scrolls around the base and the five peach-shaped openings.
      float azimuth=atan(local.x,local.z);
      float drum=(local.y-.152)/.068,neck=(local.y-.473)/.041;
      float band=abs(drum)<1.?drum:neck;
      float cut=abs(band-.49*sin(azimuth*16.+band*1.46));
      float engraving=(1.-smoothstep(.06,.22,cut))*(1.-smoothstep(.72,1.,abs(band)));
      float petals=abs(local.y-.32-.034*cos(azimuth*22.));
      engraving+=1.-smoothstep(.003,.012,petals);
      vec2 xy=vec2(.46*(mod(azimuth+.62831853,1.25663706)-.62831853),local.y-.90);
      float point=.031*exp(-abs(xy.x)*26.)*smoothstep(.07,.18,xy.y);
      float ring=length(xy)-point;
      float rim=abs(ring-.18);
      float curl=sin(atan(xy.y,xy.x)*10.+(ring-.15)*40.);
      float groove=abs(ring-.149-.019*curl);
      engraving+=1.-smoothstep(.002,.009,min(rim,groove));
      float raised=1.-smoothstep(.002,.011,min(abs(rim-.008),abs(groove-.009)));
      diffuseColor.rgb*=1.-.47*engraving+.23*raised;
      float top=smoothstep(.38,.83,normalize(cross(dFdx(local),dFdy(local))).y);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.73,.81,.92),snow*top*smoothstep(.26,.46,local.y));
    `).replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      float wick=.94+.046*sin(time*4.+phase)+.03*sin(time*7.5+phase*2.6);
      totalEmissiveRadiance+=vec3(1.,.31,.046)*heat*(heat+.21)*lit*wick;
      float rimLight=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);
      totalEmissiveRadiance+=vec3(.16,.28,.51)*rimLight*lit*stone*diffuseColor.rgb;
    `);
  };
}

const paperVertex=`
  uniform float time;
  attribute float radius,warm;
  varying float edge,flame;
  varying vec3 pos;
  void main(){
    float phase=modelMatrix[3].x+warm*3.7;
    flame=.94+.046*sin(time*4.+phase)+.03*sin(time*7.5+phase*2.6);
    edge=radius;
    pos=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }
`;
const paperFragment=`
  uniform float strength;
  varying float edge,flame;
  varying vec3 pos;
  void main(){
    vec3 core=vec3(2.27,1.32,.53),rim=vec3(1.22,.39,.046);
    float fibres=fract(dot(floor((pos.xy+pos.zy*.49)*530.),vec2(.674,.317)));
    vec3 color=mix(core,rim,smoothstep(.02,1.,edge))*(.93+.12*fibres);
    gl_FragColor=vec4(color*flame*strength,1.);
    #include <colorspace_fragment>
  }
`;

// Distant points of warm light along the actual south and east shore.
// Fade them before they could be mistaken for individual close-up lamps.
function BankLights(){
  const positions=useMemo(()=>{
    const lights=[];
    let lastX=0,lastZ=0;
    for(const [x,z] of shore){
      if(x<576||z<463||x>716||z>617||Math.hypot(x-lastX,z-lastZ)<2.2)continue;
      lights.push(x,.49+.21*Math.sin(z),z);
      lastX=x;lastZ=z;
    }
    return new Float32Array(lights);
  },[]);
  return <points>
    <bufferGeometry>
      <bufferAttribute attach="attributes-position" args={[positions,3]}/>
    </bufferGeometry>
    <shaderMaterial transparent depthWrite={false} blending={AdditiveBlending}
      vertexShader={`
        varying float intensity;
        void main(){
          vec4 p=modelViewMatrix*vec4(position,1.);
          intensity=smoothstep(42.,75.,-p.z)*(.64+.32*sin(position.x*4.32+position.z));
          gl_Position=projectionMatrix*p;
          gl_PointSize=clamp(projectionMatrix[1][1]*343./max(.1,-p.z),4.,15.);
        }
      `} fragmentShader={`
        varying float intensity;
        void main(){
          float r=length(gl_PointCoord-.5);
          float glow=.88*exp(-r*r*115.)+.20*exp(-r*r*16.);
          gl_FragColor=vec4(vec3(1.,.64,.28),intensity*glow);
          #include <colorspace_fragment>
        }
      `}/>
  </points>;
}

export function ThreePools({uniforms,season,period}){
  const group=useRef();
  const tower=useMemo(carvePagoda,[]);
  useEffect(()=>()=>{tower.body.dispose();tower.paper.dispose()},[tower]);
  const {waves,time}=uniforms;
  const lit=period.lamps**2;
  const snow=Number(season.name==='冬');
  const finish=useMemo(()=>stoneFinish({waves,time},lit,snow),[waves,time,lit,snow]);
  useFrame(({camera})=>{
    const p=camera.position;
    group.current.visible=Math.hypot(p.x-552.46,p.y,p.z-506)<380*camera.zoom;
  },-.5);
  return <group ref={group} name="三潭印月">
    {!!period.pools&&<BankLights/>}
    {stonePagodas.map(([x,z],i)=>
      <group key={x} position={[x,0,z]} rotation-y={pagodaBearings[i]} scale={pagodaScale}>
        <mesh geometry={tower.body}>
          <meshStandardMaterial key={lit+'-'+season.name} vertexColors side={DoubleSide} roughness={.94} onBeforeCompile={finish}/>
        </mesh>
        {lit>0&&<mesh geometry={tower.paper}>
          <shaderMaterial uniforms={{time,strength:{value:lit}}} vertexShader={paperVertex} fragmentShader={paperFragment}/>
        </mesh>}
      </group>
    )}
  </group>;
}
