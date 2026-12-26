import {bridgePoint} from './data.js';

// From Beili Lake, leave the two pavilions on the left of the single arch.
// On tall screens, look further along the deck instead of shrinking the arch.
export function snowView(aspect){
  const narrow=Math.max(0,Math.min(1,(1.56-aspect)/.98));
  const [x,z]=bridgePoint(1.3+narrow*1.65,-1.4-narrow*1.67);
  const [px,pz]=bridgePoint(-1.26+narrow*17.4,-26+narrow*6);
  return [x,1.45,z,px-x,8.37+narrow*6.82,pz-z,.952];
}

// Snow is evaluated in the original GLB's coordinates (46 x 8.78).
// Neither the inverted reflection pass nor the camera can move the melt line.
export function bridgeWinter(winter){
  return shader=>{
    shader.uniforms.winter=winter;
    shader.vertexShader='varying vec3 spanPos; varying float spanUp;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      spanPos=position;
      spanUp=normal.y;
    `);
    shader.fragmentShader=`
      varying vec3 spanPos;
      varying float spanUp;
      uniform float winter;
      float snowHash(vec2 p){
        vec3 f=fract(p.xyx*vec3(.1031,.1030,.0973));
        f+=dot(f,f.yzx+33.33);
        return fract((f.x+f.y)*f.z);
      }
      float drift(vec2 p){
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(snowHash(i),snowHash(i+vec2(1,0)),f.x),
                   mix(snowHash(i+vec2(0,1)),snowHash(i+1.),f.x),f.y)-.5;
      }
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float wetStone=0.;
      if(winter>.5){
        vec2 p=spanPos.xz;
        float grit=snowHash(floor((p+spanPos.y*.5)*65.));
        float crust=drift(p*.71)+.57*drift(p*2.64)+.29*drift(p*8.4)+.21*(grit-.5);
        vec3 frost=vec3(.79,.875,.955)*(.95+.15*crust+.09*grit);
        #ifdef DUAN_SURFACE
          // The southeast half and crest thaw first. Windrows remain by both curbs.
          float ends=smoothstep(11.,22.8,abs(p.x+.9));
          float margin=abs(p.y)-3.19;
          float depth=max(-.43*p.y-.53+1.94*ends+.26*sin(p.x*.52),margin*1.65)+crust;
          float coverage=smoothstep(-.16,.18,depth);
          wetStone=(1.-coverage)*(.51+.46*smoothstep(-1.25,.02,depth));
          vec3 gravel=diffuseColor.rgb*vec3(.83,.66,.52)*(.79+grit*.39);
          gravel+=vec3(.061,.087,.11)*smoothstep(-.65,.04,depth);
          float shade=smoothstep(.0,.74,3.7-abs(p.y));
          diffuseColor.rgb=mix(gravel,frost,coverage)*(.67+.33*shade);
        #else
          // Only upper ledges and rail caps catch snow. Keep the arch soffit dark.
          float top=smoothstep(.54,.88,spanUp+.17*crust);
          float damp=1.-smoothstep(.06,.88,spanPos.y+.21*crust+.09*grit);
          diffuseColor.rgb*=vec3(.75,.83,.92)*(.98-.48*damp+.067*crust);
          diffuseColor.rgb=mix(diffuseColor.rgb,frost,top*smoothstep(.12,.76,spanPos.y));
        #endif
      }
    `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=mix(roughnessFactor,.31,wetStone);
    `);
  };
}

// Thin caps on the upper sides of winter branches, in the local tree frame.
export function frostedBark(shader){
  shader.vertexShader='varying float boughUp; varying vec3 twig;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    twig=(instanceMatrix*vec4(position,1.)).xyz;
    boughUp=dot(normal,vec3(normalize(instanceMatrix[0].xyz).y,
      normalize(instanceMatrix[1].xyz).y,normalize(instanceMatrix[2].xyz).y));
  `);
  shader.fragmentShader='varying float boughUp; varying vec3 twig;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    float fleck=sin(twig.x*13.+twig.y*21.)*sin(twig.z*9.+twig.x*15.);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.83,.91,.96),smoothstep(.23,.56,boughUp+.21*fleck));
  `);
}
