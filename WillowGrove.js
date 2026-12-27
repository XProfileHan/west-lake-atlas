import {BufferGeometry,CatmullRomCurve3,Float32BufferAttribute,Vector3} from 'three';
import {randomStream} from './Groves.js';
import {bank,perch} from './WillowShore.js';

const spring=['#86a745','#a7c555','#b6d56b','#7ca24a','#a9c65b'];
const summer=['#567b32','#67933e','#83a445','#4e772e','#749e4b'];
const fall=['#b99d37','#cfaf47','#99913a','#e3b844','#aaa037'];

// A spray of pendulous twigs. Leaves attach alternately to the bowed stems,
// with a fold along the midrib to catch the low sun from either side.
export function willowSpray(winter){
  const verts=[],colors=[],rng=randomStream(3759);
  function tri(a,b,c,col){
    verts.push(...a,...b,...c);
    for(let j=0;j<3;j++)colors.push(...col);
  }
  for(let i=0;i<7;i++){
    const phase=rng()*6.28,length=.47+rng()*.53,reach=.19+rng()*.4;
    const dx=reach*Math.cos(phase),dz=reach*Math.sin(phase);
    const at=t=>{
      const r=1-Math.exp(-t*7);
      return new Vector3(r*dx+.036*Math.sin(7*t+phase)*t,-length*t,
        r*dz+.042*Math.cos(8*t+phase)*t);
    };
    for(let j=0;j<12;j++){
      const a=at(j/12),b=at((j+1)/12),w=new Vector3(.006,0,.003*Math.cos(phase));
      const col=winter?[.67,.54,.41]:[.43,.32,.15];
      tri(a,b,a.clone().add(w),col);
      tri(b,b.clone().add(w),a.clone().add(w),col);
    }
    if(winter)continue;
    for(let j=0;j<22;j++){
      const t=(j+rng())/22,a=phase+j*2.51;
      const p=at(t),r=.067+.093*rng(),f=rng()*.51+.67;
      const q=p.clone().add(new Vector3(Math.cos(a)*r,-.035-.056*rng(),Math.sin(a)*r));
      const mid=p.clone().lerp(q,.42),w=new Vector3(.016*Math.sin(a),-.005,.016*Math.cos(a));
      tri(p,mid.clone().add(w),q,[f*.97,f,f*.77]);
      tri(p,q,mid.clone().sub(w),[f*.72,f*.77,f*.52]);
    }
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(verts,3));
  g.setAttribute('color',new Float32BufferAttribute(colors,3));
  g.computeVertexNormals();
  g.computeBoundingSphere();
  g.boundingSphere.radius+=.26;
  return g;
}

export function grove(season,avenue){
  const rng=randomStream(608),foliage=randomStream(990),tips=randomStream(513);
  const limbs=[],leaves=[],crowns=[];
  const palette=season==='春'?spring:season==='夏'?summer:fall;
  const winter=season==='冬';
  const pick=(a,b)=>a+(b-a)*rng();
  const point=(p,a,r,h)=>p.clone().add(new Vector3(Math.cos(a)*r,h,Math.sin(a)*r));
  function limb(p,q,r,color){
    const d=q.clone().sub(p);
    limbs.push([...p.clone().lerp(q,.5),r,d.length()+r*.41,r,color,
      -Math.atan2(Math.hypot(d.x,d.z),d.y),Math.atan2(-d.z,d.x)]);
  }
  function spray(tip,maxDrop,span=1){
    const tint=winter?'#886e4b':palette[Math.floor(foliage()*palette.length)];
    const scale=span*(.69+.5*foliage());
    const nearPath=!avenue&&Math.abs(tip.z-bank(tip.x))<1.42;
    const length=Math.max(.31,nearPath?Math.min(maxDrop,tip.y-2.39):maxDrop)*(.73+.27*foliage());
    const turn=6.28*foliage();
    if(tip.x>2.86&&tip.x<8.87&&tip.z< -1.47)return;
    leaves.push([...tip,scale,length,scale,tint,0,turn]);
  }
  // Short, upward growing shoots bridge the gaps between the hanging sprays.
  function tuft(p){
    if(winter||p.y<3.62&&p.x>3.8&&p.x<9&&p.z< -1.32)return;
    const scale=.89+.66*tips();
    crowns.push([...p,scale,.53+.39*tips(),scale,palette[Math.floor(tips()*palette.length)],0,6.28*tips()]);
  }
  function tree(x,z,h,lean,nx=0,nz=1){
    const bark=['#47372b','#4c4438','#574536','#574e3d'][Math.floor(rng()*4)];
    const base=new Vector3(x,.035,z),r=h*pick(.033,.052),a=pick(0,6.28);
    const knee=point(base,a,.16,h*.246);
    const crown=point(knee,a+.63,.217,h*.316);
    crown.x+=lean*nx;crown.z+=lean*nz;
    const elbow=knee.clone().lerp(crown,.5);elbow.x+=pick(-.17,.16);
    if(avenue){
      const trunk=new CatmullRomCurve3([base,knee,elbow,crown]).getPoints(12);
      for(let i=1;i<trunk.length;i++)limb(trunk[i-1],trunk[i],r*(1.04-.032*i),bark);
    }else{
      limb(base,knee,r,bark);limb(knee,elbow,r*.86,bark);limb(elbow,crown,r*.72,bark);
    }
    for(let j=0;j<6;j++){
      const dir=a+j*2.4;
      limb(point(base,dir,r*1.87,.042),base.clone().lerp(knee,.27),r*.32,bark);
    }
    for(let j=0;j<8;j++){
      const dir=a+j*2.4+pick(-.33,.33);
      const origin=elbow.clone().lerp(crown,pick(.17,1.));
      const joint=point(origin,dir,h*pick(.13,.25),h*pick(.097,.29));
      const tip=point(joint,dir+pick(-.43,.43),h*pick(.105,.224),h*pick(.08,.21));
      const bend=joint.clone().lerp(tip,.5);bend.y+=h*.051;
      limb(origin,joint,r*.45,bark);limb(joint,bend,r*.273,bark);limb(bend,tip,r*.191,bark);
      tuft(joint);tuft(bend);tuft(tip);
      for(let k=0;k<6;k++){
        const start=k<3?joint.clone().lerp(bend,k/3):bend.clone().lerp(tip,(k-3)/3);
        const angle=dir+pick(-1.45,1.45);
        const peak=point(start,angle,pick(.26,.68),pick(.14,.66));
        const outer=point(peak,angle+.12,pick(.17,.47),pick(-.35,.04));
        limb(start,peak,r*.107,bark);limb(peak,outer,r*.057,bark);
        tuft(peak);
        // The public walk has a higher clearance than the boughs over water.
        const road=bank(outer.x);
        const distance=(outer.x-x)*nx+(outer.z-z)*nz;
        const clear=avenue?(distance<-.26?1.82:distance>.45?.23:1.07):
          Math.abs(outer.z-road)<.99?2.45:outer.z>road+1.53?.14:.83;
        let drop=outer.y-clear;
        if(x<3&&outer.x> -4&&outer.z> -.9&&outer.z<2.88)drop=outer.y-2.74;
        if(outer.x> -.5&&outer.x<4&&outer.z>1.4&&outer.z<2.68)drop=outer.y-2.78;
        if(drop>.33)spray(outer,drop,h*.272);
        if(k%2===0)spray(peak,.53+h*.178,h*.31);
      }
    }
  }
  if(avenue){
    for(const {x,z,nx,nz} of avenue)tree(x,z,pick(2.96,3.89),pick(.25,.61),nx,nz);
    return {limbs,leaves,crowns};
  }
  for(const [u,side,h,l] of [
    [-8.47,1,4.32,.36],[-5.76,-1,4.12,-.48],[-4.48,1,4.71,.69],
    [-.53,1,4.83,.074],[.23,-1,4.76,-.37],[3.21,-1,4.47,-.13],
    [6.84,1,4.32,.46],[9.61,-1,5.28,.51],[11.13,1,3.93,.42],
    [13.86,-1,4.13,-.18],[15.41,1,5.06,.61],[18.39,-1,4.95,.29],[20.6,1,4.31,.42]
  ])tree(u,bank(u)+(side>0?1.184:-1.91),h,l);
  // A lower, exposed lateral bough for the calling bird.
  const line=[[-.53,.89,1.17,.111],[-.28,1.38,1.34,.089],[.15,1.71,1.48,.07],
    [.65,1.76,1.79,.055],[...perch,.043],[1.65,1.78,2.16,.033],[2.05,1.88,2.55,.022],[2.36,1.82,2.75]];
  for(let i=0;i<line.length-1;i++){
    const p=new Vector3().fromArray(line[i]),q=new Vector3().fromArray(line[i+1]);
    limb(p,q,line[i][3],'#4c3927');
    if(i===1||i>=5){
      const bud=point(q,1.29,.31,.22);
      limb(q,bud,.011,'#59452e');
      spray(bud,1.19,.37);
    }
  }
  return {limbs,leaves,crowns};
}

export function windShader(clock){
  return shader=>{
    shader.uniforms.willowClock=clock;
    shader.vertexShader='uniform float willowClock;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec2 anchor=instanceMatrix[3].xz;
      float phase=anchor.x*1.15+anchor.y*.58+willowClock*1.68;
      float gust=sin(phase)+.48*sin(phase*1.72+willowClock*.42);
      float weight=max(0.,-position.y);
      vec2 sway=vec2(.152,.061)*(gust+.35)*weight*weight;
      sway+=.024*weight*sin(phase+position.zx*8.+willowClock*2.37);
      transformed.xz+=vec2(dot(instanceMatrix[0].xz,sway)/dot(instanceMatrix[0].xz,instanceMatrix[0].xz),
                           dot(instanceMatrix[2].xz,sway)/dot(instanceMatrix[2].xz,instanceMatrix[2].xz));
      vColor.rgb*=.71+.46*weight+.09*sin(phase+position.x*6.);
    `);
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight+=diffuseColor.rgb*.23*clamp(ambientLightColor.g+.8*hemisphereLights[0].skyColor.g,0.,1.);
      #include <opaque_fragment>
    `);
  };
}

export function barkShader(shader){
  shader.vertexShader='varying vec3 woodP;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    // Run the grain along each limb, including nearly horizontal branches.
    woodP=vec3(position.x,(instanceMatrix*vec4(position,1.)).y,position.z);
  `);
  shader.fragmentShader='varying vec3 woodP;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 p=woodP;
    float line=sin(44.*p.x+33.*p.z+1.5*sin(6.*p.y+14.*p.x)+.67*sin(17.*p.y+p.z*21.));
    float grain=fract(52.982*fract(dot(floor(p.xz*112.+p.y*47.),vec2(.06711,.00584))));
    diffuseColor.rgb*=(.9+.21*line+.34*grain)*(.89+.25*sin(p.z*23.-p.x*14.+sin(7.*p.y)));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.39,.38,.32)*(.69+.31*grain),.58*(1.-smoothstep(.49,.59,p.y+grain*.044)));
  `);
}
