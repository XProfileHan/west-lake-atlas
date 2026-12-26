import {CanvasTexture,CatmullRomCurve3,LinearFilter,Vector3} from 'three';
import {fishSite} from './data.js';

export function fishView(aspect){
  const phone=1-Math.min(1,aspect/1.4);
  return [fishSite.x-2.61,.175,fishSite.z-1.418,-1.59,1.73+phone*.63,2.87,.77-.2*phone];
}

// Coordinates relative to the bridge landing. A continuous basin surrounds the island.
// The outline follows the park plan, fitted to the mapped bridge approaches.
function contour(points){
  const curve=new CatmullRomCurve3(points.map(([x,z])=>new Vector3(x,0,z)),true);
  return curve.getSpacedPoints(Math.ceil(curve.getLength()/.16)).map(p=>[p.x,p.z]);
}
export const banks=[
  contour([[-11.98,2.16],[-10.63,1.32],[-8.4,.62],[-7.67,-.73],[-6.37,-1.86],[-4.91,-3.53],
    [-3.35,-4.13],[-1.88,-3.68],[-.19,-3.94],[1.65,-4.04],[3.73,-3.67],[5.09,-3.88],
    [6.34,-2.82],[6.93,-1.12],[6.16,.03],[6.66,1.62],[5.46,2.48],[4.42,2.54],
    [3.02,2.66],[2.32,4.13],[1.9,5.65],[2.41,7.38],[3.47,9.32],[4.37,10.96],
    [4.67,12.44],[3.38,14.16],[3.1,15.49],[1.9,17.49],[.87,19.64],[-.44,19.2],
    [-1.34,18.22],[-2.88,16.94],[-3.27,15.4],[-2.55,14.16],[-3.16,12.43],
    [-4.62,11.04],[-5.54,10.76],[-7.25,11.54],[-8.26,11.08],[-8.77,8.75],
    [-8.39,6.92],[-9.29,5.72],[-11.07,4.67],[-11.97,3.65]]),
  contour([[-.41,-.43],[.69,-.24],[1.97,-.14],[3.96,-.02],[4.86,1.38],[4.47,2.06],
    [3.14,1.98],[2.05,1.23],[.93,.91],[-.63,1.15],[-1.36,2.31],[-1.46,4.41],
    [-2.53,6.28],[-3.61,7.28],[-4.24,8.57],[-4.98,8.61],[-5.46,7.34],
    [-6.02,5.21],[-7.07,4.3],[-6.42,2.7],[-5.15,2.09],[-3.33,1.37],[-2.38,.92],[-1.84,.48]]),
  contour([[3.04,-1.37],[3.85,-2.04],[5.03,-2.14],[5.27,-1.14],[4.62,-.64],[3.58,-.65]])
];

// One local mask clips the terrain and the pond surface at the same contour.
// Preserve the rest of the atlas texture and the positions of distant groves.
export function pondTexture(trees){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=1024;
  const ctx=canvas.getContext('2d');
  ctx.setTransform(25.6,0,0,25.6,28*25.6,12*25.6);
  ctx.beginPath();
  for(const line of banks){
    ctx.moveTo(...line[0]);
    for(const p of line)ctx.lineTo(...p);
    ctx.closePath();
  }
  ctx.fillStyle='yellow';
  ctx.fill('evenodd');
  // Green clips the pool, red shades shallows, blue stores contact shadows.
  ctx.globalCompositeOperation='source-atop';
  ctx.lineJoin='round';
  for(let i=42;i>0;i--){
    ctx.lineWidth=i*.064;
    const value=Math.round(255*i/42);
    ctx.strokeStyle='rgb('+value+',255,0)';
    ctx.stroke();
  }
  ctx.globalCompositeOperation='destination-over';
  ctx.fillStyle='black';
  ctx.fillRect(-28,-12,40,40);
  ctx.globalCompositeOperation='lighter';
  function shade(x,z,r,strength){
    const g=ctx.createRadialGradient(x,z,0,x,z,r);
    g.addColorStop(0,'rgba(0,0,255,'+strength+')');
    g.addColorStop(1,'rgba(0,0,255,0)');
    ctx.fillStyle=g;
    ctx.fillRect(x-r,z-r,2*r,2*r);
  }
  for(const [x,,z,s] of trees.foliage)shade(x-.064,z-.077,s*.61,.72);
  for(const [x,,z,s] of trees.broad)shade(x,z,s*.54,.26);
  for(const [x,y,z,r] of trees.limbs)if(y<.8&&r>.089)shade(x,z,r*3,.46);
  for(const bank of banks)for(const [x,z] of bank)shade(x,z,.415,.29);
  const texture=new CanvasTexture(canvas);
  texture.generateMipmaps=false;
  texture.minFilter=LinearFilter;
  return texture;
}

export const pondCut=`
  uniform sampler2D pond;
  vec2 poolUV(vec2 p){
    return (p-vec2(${fishSite.x-8}.0,${fishSite.z+8}.0))*vec2(1.,-1.)/40.+.5;
  }
  bool inPond(vec2 p){
    vec2 uv=poolUV(p);
    if(any(greaterThan(abs(uv-.5),vec2(.5))))return false;
    return texture2D(pond,uv).g>.5;
  }
`;

export const poolVertex=`
  varying vec3 point;
  void main(){
    vec4 world=modelMatrix*vec4(position,1.);
    point=world.xyz;
    gl_Position=projectionMatrix*viewMatrix*world;
  }
`;

// A shallow, optically separate water layer lets the actual fish silhouettes
// show through. The reflection uses the same mirrored pass as the main lake.
export const poolFragment=`
  varying vec3 point;
  uniform sampler2D waves, reflection;
  uniform vec2 resolution;
  uniform float time;
  uniform vec3 tint;
  uniform vec4 rings[5];
  ${pondCut}
  void main(){
    if(!inPond(point.xz))discard;
    vec2 p=point.xz-vec2(${fishSite.x}.0,${fishSite.z}.0);
    vec2 n=(texture2D(waves,p*.021+time*vec2(.003,.005)).rg-.5)*.77;
    n+=(texture2D(waves,p*.063-n*.02+time*vec2(.005,-.009)).rg-.5)*.43;
    float gleam=0.;
    for(int i=0;i<5;i++){
      vec2 delta=p-rings[i].xy;
      float t=rings[i].z;
      float r=length(delta);
      float phase=r-t*.41;
      float amp=exp(-90.*phase*phase)*smoothstep(0.,.11,t)*(1.-smoothstep(.25,1.6,t))*rings[i].w;
      n+=.25*amp*(delta/max(.01,r))*sin(phase*76.);
      gleam+=.56*amp*pow(max(0.,cos(phase*76.)),5.);
    }
    vec3 eye=normalize(cameraPosition-point);
    vec3 normal=normalize(vec3(n.x*.16,1.,n.y*.16));
    float fresnel=pow(1.-clamp(dot(eye,normal),0.,1.),3.8);
    vec2 bend=vec2(dot(n,vec2(viewMatrix[0][0],viewMatrix[2][0])),n.y);
    vec4 mirror=texture2D(reflection,gl_FragCoord.xy/resolution+bend*vec2(.042,.06));
    vec3 light=mix(tint*vec3(.58,.78,.91),mirror.rgb,mirror.a);
    float edge=1.-texture2D(pond,poolUV(point.xz)).r;
    float alpha=.192+.79*fresnel+.084*edge;
    vec3 color=mix(vec3(.037,.145,.113)*tint,light,.68+.31*fresnel);
    color+=tint*(gleam+.147*n.y);
    gl_FragColor=vec4(max(vec3(.001),color),clamp(alpha+gleam*.66,0.,.95));
    #include <colorspace_fragment>
  }
`;

export const bedFragment=`
  ${pondCut}
  varying vec3 point;
  uniform sampler2D waves;
  uniform float time;
  uniform vec3 tint;
  void main(){
    vec2 p=point.xz;
    float shade=texture2D(waves,p*.008).b;
    float grain=texture2D(waves,p*.153).b;
    vec2 uv=p*.047+time*.006;
    float light=texture2D(waves,uv+texture2D(waves,uv*.57-time*.009).rg*.018).b;
    float depth=texture2D(pond,poolUV(p)).r;
    vec3 bed=mix(vec3(.012,.043,.037),vec3(.083,.145,.057),shade);
    bed*=mix(.32,1.,smoothstep(.0,1.,depth+.19*grain));
    float bridge=1.-smoothstep(.33,.74,abs(p.x-${fishSite.x}.0+.24));
    bed*=1.-.58*bridge*(1.-smoothstep(1.64,2.42,abs(p.y-${fishSite.z}.0+2.16)));
    bed*=.62+.52*grain+.32*pow(max(0.,1.-abs(light-.53)*3.),5.);
    gl_FragColor=vec4(tint*bed,1.);
    #include <colorspace_fragment>
  }
`;
