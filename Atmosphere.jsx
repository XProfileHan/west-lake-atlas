import React from 'react';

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
    vec3 air=mix(vec3(.15,.23,.36),vec3(.013,.024,.05),dark);
    vec3 mist=mix(vec3(.79,.83,.91),vec3(.036,.051,.084),dark);
    color=mix(color,air,amount*.58);
    return mix(color,mist,amount*veil*.56);
  }
`;

// Standard materials need to sample the same fog as the terrain shader.
// Recover world position after Three has applied any instancing transform.
export function finishInMist(waves){
  return shader=>{
    shader.uniforms.waves=waves;
    shader.vertexShader='varying vec3 mistPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      mistPoint=mvPosition.xyz*mat3(viewMatrix)+cameraPosition;
      mistPoint.y=abs(mistPoint.y);
    `);
    shader.fragmentShader=shader.fragmentShader.replace('#include <fog_pars_fragment>',`
      #include <fog_pars_fragment>
      uniform sampler2D waves;
      varying vec3 mistPoint;
      #define dark (1.-step(.2,fogColor.r))
      ${mistShader}
      #undef dark
    `).replace('#include <opaque_fragment>',`
      outgoingLight=valleyMist(outgoingLight,mistPoint);
      #include <opaque_fragment>
    `);
  };
}

export function Sky({waves,night}){
  return <mesh frustumCulled={false} renderOrder={10}>
    <planeGeometry args={[2,2]}/>
    <shaderMaterial depthWrite={false} uniforms={{waves,dark:{value:Number(night)}}} vertexShader={`
      varying vec3 direction;
      void main(){
        direction=vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.)*mat3(viewMatrix);
        gl_Position=vec4(position.xy,1.,1.);
      }
    `} fragmentShader={`
      varying vec3 direction;
      uniform sampler2D waves;
      uniform float dark;
      void main(){
        vec3 ray=normalize(direction);
        vec2 uv=ray.xz*.038/max(.12,ray.y+.085);
        float clouds=texture2D(waves,uv).b*.64+texture2D(waves,uv*2.52).b*.25+texture2D(waves,uv*6.8).b*.11;
        float high=smoothstep(-.06,.49,ray.y);
        vec3 overcast=mix(vec3(.714,.771,.88),vec3(.33,.48,.69),high);
        overcast=mix(overcast,vec3(.84,.865,.934),clouds*(.38+.3*high));
        vec3 sky=mix(overcast,mix(vec3(.009,.021,.043),vec3(.002,.005,.013),high),dark);
        gl_FragColor=vec4(sky,1.);
        #include <colorspace_fragment>
      }
    `}/>
  </mesh>;
}
