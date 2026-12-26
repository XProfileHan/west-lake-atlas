import React, {useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import {lightingShader} from './timeOfDay.js';

// Both the background and the reflected ray on the lake use this sky.
// In low light warm colours gather near the horizon and towards the sun.
export const skyShader=`
  // The sky and the reflected rays share the same world-space moon.
  vec3 lunarAxis(){
    return daylight.pools>.5?normalize(vec3(.83,.19,.56)):normalize(vec3(.202,.158,-1.));
  }
  const vec3 lunarTint=vec3(.81,.89,1.);
  vec3 moonRadiance(vec3 ray,float clouds){
    vec3 moonDirection=lunarAxis();
    float radius=mix(.018,.033,daylight.pools);
    float d=length(ray-moonDirection)*.018/radius;
    vec3 halo=lunarTint*(.082*exp(-d*8.)+.34*exp(-d*54.));
    if(d>.021)return halo;
    vec3 east=normalize(vec3(-moonDirection.z,0.,moonDirection.x));
    vec2 p=daylight.pools>.5?vec2(dot(ray,east),dot(ray,cross(east,moonDirection)))/radius
         :(ray.xy-moonDirection.xy)/radius;
    float disc=1.-smoothstep(.0172,.0185,d);
    float rock=texture2D(waves,p*.042+.372).b*.57+texture2D(waves,p*.103+.49).b*.29
      +texture2D(waves,p*.33).b*.14;
    float maria=smoothstep(.39,.63,rock);
    vec3 face=vec3(1.,.916,.766)*(.495+.633*maria-.14*dot(p,p));
    if(daylight.pools>.5){
      face=vec3(1.16,1.03,.8)*(.58+.31*maria+.16*rock-.1*dot(p,p));
      halo*=1.-.82*disc;
    }
    return halo+face*disc*(1.-.12*clouds);
  }
  // At sunset the sky is brightest below the high, cooler banks of cloud.
  // The lake samples this same gradient, with a separate specular sun path.
  vec3 afterglow(vec3 ray,float clouds){
    float d=length(ray-daylight.sun);
    float facing=max(0.,dot(ray,daylight.sun));
    float h=smoothstep(.18,.5,ray.y);
    vec3 rose=vec3(.61,.136,.081);
    vec3 sky=mix(daylight.horizon,rose,smoothstep(.055,.29,ray.y));
    sky=mix(sky,daylight.zenith,smoothstep(.19,.48,ray.y));
    vec3 vapor=mix(daylight.cloud,vec3(.174,.079,.146),h);
    float amber=exp(-4.1*d);
    sky=mix(sky,vapor,.84*clouds);
    sky+=vec3(.19,.054,.016)*clouds*(1.-clouds)*3.;
    sky+=vec3(1.09,.335,.072)*amber*(1.-.44*clouds);
    sky+=vec3(.45,.173,.064)*exp(-d*17.);
    return mix(mix(daylight.air,daylight.zenith,h),sky,.29+.71*pow(facing,3.));
  }
  vec3 skyRadiance(vec3 ray,float clouds){
    if(daylight.afterglow>.5)return afterglow(ray,clouds);
    float high=smoothstep(-.06,.49,ray.y);
    float facing=max(0.,dot(ray,daylight.sun));
    float warm=daylight.lowSun;
    float glow=pow(facing,8.);
    float band=exp(-max(0.,ray.y)*6.);
    vec3 horizon=mix(daylight.horizon,daylight.air,warm*(1.-glow)*.29);
    vec3 sky=mix(horizon,daylight.zenith,mix(high,1.-band,warm*.84));
    vec3 cloud=mix(daylight.cloud,daylight.zenith,warm*high*.74);
    sky=mix(sky,cloud,clouds*(.38+.3*high));
    sky+=daylight.sunlight*warm*(.37*glow+.69*pow(facing,110.))*(1.-.57*clouds);
    if(daylight.moon>.5){
      if(daylight.pools>.5){
        float h=smoothstep(.0,.39,ray.y);
        sky=mix(daylight.horizon,daylight.zenith,sqrt(h));
        sky=mix(sky,daylight.cloud,smoothstep(.31,.81,clouds)*(.11+.19*h));
      }
      sky+=moonRadiance(ray,clouds);
      sky+=lunarTint*(.018+.04*clouds)*band;
    }
    if(daylight.peaks>.5 && daylight.sun.x>0. && warm>.5){
      // First light falls on the western cloud banks from behind the viewer.
      float highMist=smoothstep(.02,.41,ray.y+.046*clouds);
      sky=mix(daylight.horizon,daylight.zenith,highMist);
      sky=mix(sky,daylight.cloud,.48*smoothstep(.34,.73,clouds));
      sky+=vec3(.21,.102,.034)*exp(-abs(ray.y-.09)*9.)*(.74-.33*ray.z);
    }
    return sky;
  }
`;

// Valley mist appears low on the distant slopes. Use the same world-space
// noise for the ground and foliage to avoid a seam at the tree line.
export const mistShader=`
  vec3 valleyMist(vec3 color,vec3 p){
    float amount=smoothstep(.28,.92,vFogDepth*fogDensity);
    if(daylight.peaks>.5){
      float rear=smoothstep(655.,932.,vFogDepth);
      color=mix(color,daylight.air,.38*smoothstep(40.,415.,vFogDepth));
      color=mix(color,daylight.mist,rear*.79);
    }
    if(daylight.afterglow>.5){
      vec3 dir=normalize(p-cameraPosition);
      float scatter=pow(max(dot(dir,daylight.sun),0.),68.);
      color+=vec3(.005,.003,.007)+vec3(.128,.047,.012)*scatter*smoothstep(32.,91.,vFogDepth);
    }
    if(amount<.001)return color;
    vec2 uv=vec2((p.x+p.z*.68)*.00038,p.y*.0013)+vec2(0.,p.z*.00014);
    float vapor=texture2D(waves,uv).b*.56+texture2D(waves,uv*2.1).b*.28
        +texture2D(waves,uv*5.4).b*.16;
    float veil=(1.-smoothstep(4.,23.,abs(p.y-23.+(vapor-.5)*24.)))
         *smoothstep(.28,.75,vapor)*smoothstep(5.,18.,p.y);
    color=mix(color,daylight.air,amount*.58);
    return mix(color,daylight.mist,amount*veil*.56);
  }
`;

// Standard materials need to sample the same fog as the terrain shader.
// Recover world position after Three has applied any instancing transform.
export function finishInMist(waves,daylight){
  return shader=>{
    shader.uniforms.waves=waves;
    shader.uniforms.daylight=daylight;
    shader.vertexShader='varying vec3 mistPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      mistPoint=mvPosition.xyz*mat3(viewMatrix)+cameraPosition;
      mistPoint.y=abs(mistPoint.y);
    `);
    shader.fragmentShader=shader.fragmentShader.replace('#include <fog_pars_fragment>',`
      #include <fog_pars_fragment>
      uniform sampler2D waves;
      varying vec3 mistPoint;
      ${lightingShader}
      ${mistShader}
    `).replace('#include <opaque_fragment>',`
      outgoingLight=valleyMist(outgoingLight,mistPoint);
      #include <opaque_fragment>
    `);
  };
}

export function Sky({waves,daylight}){
  const sky=useRef();
  useFrame(({clock})=>{
    sky.current.uniforms.time.value=clock.elapsedTime;
  });
  return <mesh frustumCulled={false} renderOrder={10}>
    <planeGeometry args={[2,2]}/>
    <shaderMaterial ref={sky} depthWrite={false} uniforms={{waves,daylight,time:{value:0}}} vertexShader={`
      varying vec3 direction;
      void main(){
        direction=vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.)*mat3(viewMatrix);
        gl_Position=vec4(position.xy,1.,1.);
      }
    `} fragmentShader={`
      varying vec3 direction;
      uniform sampler2D waves;
      uniform float time;
      ${lightingShader}
      ${skyShader}
      // Thin wind-sheared layers, anchored to the sky rather than the camera.
      float cirrus(vec3 ray){
        vec2 uv=vec2(dot(ray.xz,vec2(-daylight.sun.z,daylight.sun.x)),ray.y);
        uv=uv*vec2(.11,.643)+vec2(time*.00022,.36);
        uv.y+=.018*texture2D(waves,uv*vec2(1.8,.46)).b;
        float v=texture2D(waves,uv).b*.51+texture2D(waves,uv*2.18).b*.26
               +texture2D(waves,uv*4.82).b*.15+texture2D(waves,uv*10.2).b*.08;
        vec2 wisps=uv*vec2(6.3,1.24)-vec2(.00045*time,0.);
        v+=.24*(texture2D(waves,wisps).b-.5)+.11*(texture2D(waves,wisps*3.2).b-.5);
        return smoothstep(.38,.72,v)*(1.-smoothstep(.46,.91,ray.y));
      }
      void main(){
        vec3 ray=normalize(direction);
        if(daylight.afterglow>.5){
          float d=length(ray-daylight.sun);
          float vapor=cirrus(ray);
          vec3 sky=afterglow(ray,vapor);
          sky+=vec3(.81,.26,.075)*exp(-abs(d-.03)*65.)*(1.-.55*vapor);
          float rim=max(.0007,fwidth(d));
          float disc=1.-smoothstep(.031-rim,.031+rim,d);
          sky=mix(sky,vec3(1.9,1.16,.735)-vapor*vec3(.14,.22,.31),disc);
          gl_FragColor=vec4(sky,1.);
        }else{
          vec2 uv=ray.xz*.038/max(.075,ray.y+.085);
          uv.y+=time*daylight.peaks*.00019;
          float clouds=texture2D(waves,uv).b*.64+texture2D(waves,uv*2.52).b*.25+texture2D(waves,uv*6.8).b*.11;
          if(daylight.pools>.5)clouds=cirrus(ray);
          vec3 sky=skyRadiance(ray,clouds);
          if(daylight.pools>.5){
            // Break the halo with slow, high wisps. A few faint stars
            // show through clear patches when looking up from the lake.
            float d=length(ray-lunarAxis());
            sky+=vec3(.026,.043,.085)*clouds*exp(-4.*d);
            vec3 p=ray*69.,cell=floor(p);
            float n=fract(52.982*fract(dot(cell,vec3(.06711,.00584,.01356))));
            float stars=1.-smoothstep(.018,.136,length(fract(p)-.5));
            sky+=lunarTint*stars*smoothstep(.68,.99,n)*smoothstep(.21,.52,ray.y)*(.48-.35*clouds);
          }
          float distanceToSun=length(ray-daylight.sun);
          float disk=1.-smoothstep(.011,.014,distanceToSun);
          sky+=disk*daylight.lowSun*vec3(2.4,1.55,.83)*(1.-.6*clouds);
          gl_FragColor=vec4(sky,1.);
        }
        #include <colorspace_fragment>
      }
    `}/>
  </mesh>;
}
