import React from 'react';
import {lightingShader} from './timeOfDay.js';

// Both the background and the reflected ray on the lake use this sky.
// In low light warm colours gather near the horizon and towards the sun.
export const skyShader=`
  // The sky and the reflected rays share the same world-space moon.
  const vec3 moonDirection=normalize(vec3(.202,.158,-1.));
  const vec3 lunarTint=vec3(.81,.89,1.);
  vec3 moonRadiance(vec3 ray,float clouds){
    float d=length(ray-moonDirection);
    vec3 halo=lunarTint*(.082*exp(-d*8.)+.34*exp(-d*54.));
    if(d>.021)return halo;
    vec2 p=(ray.xy-moonDirection.xy)/.018;
    float disc=1.-smoothstep(.0172,.0185,d);
    float rock=texture2D(waves,p*.042+.372).b*.57+texture2D(waves,p*.103+.49).b*.29
      +texture2D(waves,p*.33).b*.14;
    float maria=smoothstep(.39,.63,rock);
    vec3 face=vec3(1.,.916,.766)*(.495+.633*maria-.14*dot(p,p));
    return halo+face*disc*(1.-.12*clouds);
  }
  vec3 skyRadiance(vec3 ray,float clouds){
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
      sky+=moonRadiance(ray,clouds);
      sky+=lunarTint*(.018+.04*clouds)*band;
    }
    return sky;
  }
`;

// Valley mist appears low on the distant slopes. Use the same world-space
// noise for the ground and foliage to avoid a seam at the tree line.
export const mistShader=`
  vec3 valleyMist(vec3 color,vec3 p){
    float amount=smoothstep(.28,.92,vFogDepth*fogDensity);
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
  return <mesh frustumCulled={false} renderOrder={10}>
    <planeGeometry args={[2,2]}/>
    <shaderMaterial depthWrite={false} uniforms={{waves,daylight}} vertexShader={`
      varying vec3 direction;
      void main(){
        direction=vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.)*mat3(viewMatrix);
        gl_Position=vec4(position.xy,1.,1.);
      }
    `} fragmentShader={`
      varying vec3 direction;
      uniform sampler2D waves;
      ${lightingShader}
      ${skyShader}
      void main(){
        vec3 ray=normalize(direction);
        vec2 uv=ray.xz*.038/max(.075,ray.y+.085);
        float clouds=texture2D(waves,uv).b*.64+texture2D(waves,uv*2.52).b*.25+texture2D(waves,uv*6.8).b*.11;
        vec3 sky=skyRadiance(ray,clouds);
        float distanceToSun=length(ray-daylight.sun);
        float disk=1.-smoothstep(.011,.014,distanceToSun);
        sky+=disk*daylight.lowSun*vec3(2.4,1.55,.83)*(1.-.6*clouds);
        gl_FragColor=vec4(sky,1.);
        #include <colorspace_fragment>
      }
    `}/>
  </mesh>;
}
