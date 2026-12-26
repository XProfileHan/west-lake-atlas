import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping } from 'three';
import {stonePagodas,pagodaBearings,pagodaScale} from './data.js';

// Periodic gradients let adjacent wave patches share a continuous slope.
export function waveSlopes() {
  const size = 256;
  const heights = new Float32Array(size*size);
  const pixels = new Uint8Array(size*size*4);
  let seed = 781;
  for (let i=0; i<heights.length; i++) {
    seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
    heights[i] = seed / 4294967296;
  }
  const at = (x,y) => ((y+size)%size)*size + (x+size)%size;
  const blurred = new Float32Array(heights.length);
  for (let y=0;y<size;y++) for (let x=0;x<size;x++) {
    for (let j=-2;j<=2;j++) for (let i=-2;i<=2;i++) {
      blurred[at(x,y)] += heights[at(x+i,y+j)] * Math.exp(-.48*(i*i+j*j));
    }
  }
  const encode = slope => Math.min(255,Math.max(0,128+slope*97));
  for (let y=0;y<size;y++) for (let x=0;x<size;x++) {
    const index=4*at(x,y);
    pixels[index]=encode(blurred[at(x+1,y)]-blurred[at(x-1,y)]);
    pixels[index+1]=encode(blurred[at(x,y+1)]-blurred[at(x,y-1)]);
    pixels[index+2]=encode(blurred[at(x,y)]-3.25);
    pixels[index+3]=255;
  }
  const texture=new DataTexture(pixels,size,size);
  texture.wrapS=texture.wrapT=RepeatWrapping;
  texture.generateMipmaps=true;
  texture.minFilter=LinearMipmapLinearFilter;
  texture.magFilter=LinearFilter;
  texture.needsUpdate=true;
  return texture;
}

// Only facets facing an illuminated opening catch its light. Keep the
// lantern centres and window bearings identical to those of the meshes.
const candles=stonePagodas.map(([x,z],i)=>
  `vec3(${x},${z},${pagodaBearings[i]})`).join(',');
export const lakeShader = `
  uniform sampler2D reflection, mask;
  uniform vec2 resolution;
  uniform float time;
  uniform vec3 lake;
  const vec3 pagodas[3]=vec3[3](${candles});

  float candleLight(vec2 delta,vec3 tower,vec3 ray){
    float dist=length(delta);
    if(dist<.37||dist>11.||dot(ray.xz,delta)<0.)return 0.;
    float glow=0.;
    for(int i=0;i<5;i++){
      float a=tower.z+float(i)*1.25663706;
      vec2 normal=vec2(sin(a),cos(a));
      float facing=max(0.,dot(-ray.xz,normal));
      vec2 lamp=delta+normal*(.44*${pagodaScale});
      float dx=dot(lamp,vec2(-ray.z,ray.x));
      float dy=length(lamp)*ray.y-length(ray.xz)*(.90*${pagodaScale});
      float light=exp(-abs(dx)*14.-abs(dy)*4.1);
      glow+=light*facing*(.19+.81*exp(-abs(dy)*5.));
    }
    return glow*(.95+.05*sin(4.*time+tower.x))*(1.-smoothstep(6.,11.,dist));
  }

  vec2 ripple(vec2 p, vec2 heading, float scale, float speed) {
    mat2 basis = mat2(heading,vec2(-heading.y,heading.x));
    vec2 uv = (p*basis)*vec2(1.,.39)*scale - vec2(time*speed,0.);
    vec2 slope = texture2D(waves,uv).rg*2.-1.;
    return basis*(slope*vec2(1.,.39));
  }


  // The blue channel holds smooth periodic noise, independent of wave slopes.
  float noiseAt(vec2 uv) {
    return texture2D(waves,uv).b;
  }

  vec3 bankColor(vec2 p, float shore, vec3 land, float grain) {
    float sand=noiseAt(p*.035);
    float stones=smoothstep(.48,.74,grain);
    float plants=smoothstep(.50,.72,sand*.68+noiseAt(p*vec2(.13,.045))*.32);
    vec3 soil=mix(vec3(.16,.115,.074),vec3(.52,.45,.315),sand);
    soil=mix(soil,vec3(.39,.37,.33)*(.32+grain),stones);
    soil=mix(soil,forest*vec3(.47,.64,.32),plants);
    soil*=.58+.42*smoothstep(.0,1.35,-shore);
    return mix(land,soil,1.-smoothstep(.18,1.65+1.35*sand,-shore));
  }

  vec3 lakeColor(vec2 p, float shore) {
    vec3 eye = normalize(vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]));
    if(!isOrthographic) eye=normalize(cameraPosition-vec3(p.x,0.,p.y));
    float footprint = max(length(dFdx(p)),length(dFdy(p)));
    float close = 1.-smoothstep(.12,1.25,footprint);
    vec3 swell = texture2D(waves,p*.0016+vec2(-.002,.001)*time).rgb-.5;
    vec2 q=p+swell.xy*.38;
    vec2 slopes = ripple(q,vec2(.60,.80),.012,.005)*.62
                + ripple(q,vec2(.96,.28),.023,.008)*.50
                + ripple(q,vec2(.38,.925),.051,.011)*.44
                + ripple(q,vec2(-.16,.987),.103,.016)*.28;
    slopes += (1.-close)*ripple(p,vec2(.75,.66),.0028,.0018)*.48;
    // Broad gust fronts modulate fine capillary ripples independently.
    float gust=noiseAt(p*.00071-vec2(.0012,.00065)*time);
    slopes+=ripple(q,vec2(.81,.586),.185,.022)*(.10+.28*gust)*close;
    slopes*=(.69+.58*gust)*mix(.42,1.,smoothstep(0.,4.,shore));
    // Small ripples break against the plinths, inside the longer lake swell.
    float pools=1.-smoothstep(11.,23.,length(p-vec2(552.46,506.)));
    float contact=0.;
    if(pools>0.){
      vec2 fine=ripple(q,vec2(.82,.572),.35,.028)+ripple(q,vec2(.65,.76),.68,.039)*.72;
      slopes+=pools*fine*.29;
      for(int i=0;i<3;i++){
        vec2 radial=p-pagodas[i].xy;
        float r=length(radial);
        contact+=1.-smoothstep(.33,.68,r);
        slopes+=radial/max(.01,r)*sin(r*48.-time*4.+swell.z*2.)*exp(-r*1.85)*.42;
      }
    }
    vec3 normal=normalize(vec3(slopes.x*.088,1.,slopes.y*.088));
    vec3 ray=reflect(-eye,normal);
    float fresnel=.025+.975*pow(1.-clamp(dot(eye,normal),0.,1.),5.);
    vec2 cloudUV=p*.000037+ray.xz*.039/max(.24,ray.y)+vec2(.00038,-.00013)*time;
    float clouds=smoothstep(.34,.72,noiseAt(cloudUV)*.63+
      noiseAt(cloudUV*2.31)*.26+noiseAt(cloudUV*5.3)*.11);
    vec3 sky=skyRadiance(ray,clouds);
    vec3 depth=lake*vec3(.48,.64,.67)*(.93+swell.z*.14);
    depth*=daylight.waterLight;
    // Approximate bathymetry from shore distance. Attenuate bottom light
    // by its path length through the water, including the refracted view.
    float meters=.05+3.6*(1.-exp(-max(shore,0.)*.105))*(.94+.19*swell.z);
    float incidence=clamp(dot(eye,normal),0.,1.);
    float underwaterCos=sqrt(1.-.5625*(1.-incidence*incidence));
    vec2 bedUV=p+slopes*.11*meters;
    float silt=noiseAt(bedUV*.024);
    float pebbles=noiseAt(bedUV*.117);
    vec3 bed=mix(vec3(.18,.19,.11),vec3(.54,.49,.29),silt)*(.66+.56*pebbles);
    bed=mix(bed,vec3(.061,.125,.065),smoothstep(.60,.83,silt));
    bed*=daylight.waterLight;
    vec3 transmission=exp(-vec3(1.7,1.09,1.29)*meters/underwaterCos);
    vec3 sea=mix(mix(depth,bed,transmission),sky,.085+fresnel*.89);
    sea+=sky*(.023*slopes.y+.018*slopes.x);
    // The long glitter path at sunrise and sunset follows the wave normals.
    float alignment=max(dot(ray,daylight.sun),0.);
    float glint=pow(alignment,120.)*.055+pow(alignment,1700.)*.86;
    float across=abs(dot(ray.xz,vec2(-daylight.sun.z,daylight.sun.x)));
    float streak=pow(alignment,78.)*pow(max(0.,1.-across),24.);
    glint+=daylight.lowSun*streak*(.32+1.64*smoothstep(.14,.65,slopes.y+.27));
    if(daylight.afterglow>.5){
      // The ridges block the broad horizon light. Break the remaining streak
      // into glints on the moving wave facets that face the setting sun.
      float path=exp(-across*26.)*pow(alignment,25.);
      float capillary=noiseAt(q*vec2(.31,.125)-vec2(.037,.009)*time);
      float facet=smoothstep(.54,.93,slopes.x*.65+slopes.y*.46+capillary);
      sea=mix(vec3(.046,.061,.107),sea,.26+.23*fresnel);
      sea+=vec3(1.,.445,.105)*(glint*.31+path*(.23+2.5*facet));
      sea+=vec3(1.,.88,.56)*pow(alignment,2400.)*(.32+3.8*facet);
      sea+=vec3(1.,.64,.21)*path*6.*smoothstep(.74,.91,capillary);
    }else sea+=daylight.sunlight*(1.-.66*clouds)*glint;
    if(daylight.moon>.5){
      vec3 moonDirection=lunarAxis();
      float facingMoon=max(0.,dot(ray,moonDirection));
      float crossMoon=abs(dot(ray.xz,vec2(-moonDirection.z,moonDirection.x)));
      float path=pow(facingMoon,45.)*exp(-crossMoon*(58.+64.*incidence));
      sea+=lunarTint*path*(.07+.72*smoothstep(.48,.93,swell.b+.5+slopes.y));
      sea+=vec3(1.,.94,.81)*pow(facingMoon,2300.)*.83;
    }
    vec2 screen=gl_FragCoord.xy/resolution;
    vec2 bend=vec2(dot(slopes,vec2(viewMatrix[0][0],viewMatrix[2][0])),slopes.y);
    vec4 mirror=texture2D(reflection,screen+bend*vec2(.0055,.008)*(1.+daylight.afterglow*2.+pools*1.65)*close);
    float cover=mix(.52+.39*fresnel,.865,daylight.afterglow);
    sea=mix(sea*(1.-cover*mirror.a)+mirror.rgb*(.4+fresnel*.46),sea,smoothstep(150.,305.,cameraPosition.y));
    sea*=1.-.55*contact;
    if(pools>0.&&daylight.lamps>0.){
      float flecks=0.;
      for(int i=0;i<3;i++)flecks+=candleLight(pagodas[i].xy-p,pagodas[i],ray);
      sea+=vec3(1.,.348,.05)*daylight.lamps*daylight.lamps*pools*flecks*
           (.08+.99*smoothstep(.09,.49,abs(slopes.x+.6*slopes.y)));
    }
    vec2 offset=p-vec2(638.,168.);
    vec2 local=vec2(dot(offset,vec2(.62,-.785)),dot(offset,vec2(.785,.62)));
    float edge=abs(local.y+.32*slopes.y);
    float span=smoothstep(-120.,-116.,local.x)*(1.-smoothstep(16.,20.,local.x));
    sea*=1.-.47*(1.-smoothstep(2.,6.,edge))*span;
    float lampX=local.x+slopes.x*(.42+.14*edge);
    float lamps=pow(max(0.,cos(lampX*.785398)),16.)*smoothstep(3.,6.,abs(local.x));
    sea+=daylight.lamps*vec3(1.,.46,.13)*lamps*exp(-edge*.31)*span*(.56+.46*slopes.y);
    return max(sea,vec3(.002));
  }
`;
