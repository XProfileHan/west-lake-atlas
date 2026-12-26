import {BufferGeometry,Float32BufferAttribute} from 'three';
import {fishSite,peonyHill} from './data.js';
import {randomStream,terrainSampler} from './Groves.js';
import {plantShoreTree} from './SuTrees.js';
import {maple} from './AutumnMoon.js';
import {hillX,hillZ} from './FlowerHarbor.js';
import {banks} from './FishPond.js';
import roads from './scenicRoads.js';

// Keep the existing walks clear where they cut through the planting beds.
const walks=roads.filter(([,,,line])=>line.some(([x,z])=>
  x>fishSite.x-28&&x<fishSite.x+10&&z>fishSite.z-12&&z<fishSite.z+23
)).flatMap(([,,,line])=>line.slice(1).map(([x,z],i)=>{
  const [a,b]=line[i],dx=x-a,dz=z-b;
  return [a-fishSite.x,b-fishSite.z,dx,dz,dx*dx+dz*dz||1];
}));
function inBed(x,z,clearance){
  for(const [a,b,dx,dz,lengthSq] of walks){
    const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/lengthSq));
    if((a+t*dx-x)**2+(b+t*dz-z)**2<clearance**2)return false;
  }
  if(x< -12.1||z< -4.2)return true;
  let wet=false;
  for(const bank of banks)for(let j=1;j<bank.length;j++){
    const [a,b]=bank[j-1],[c,d]=bank[j];
    if((b>z)!==(d>z)&&x<a+(c-a)*(z-b)/(d-b))wet=!wet;
  }
  return !wet;
}

// A single indexed, cupped blossom shared across the beds. The outer guard
// petals are broad and open, the centre is made of smaller crinkled petals.
export function peonyGeometry(){
  const pos=[],colors=[],indices=[],rng=randomStream(198);
  for(let layer=0;layer<6;layer++){
    const n=10-layer;
    for(let i=0;i<n;i++){
      const angle=i*2*Math.PI/n+layer*1.71+rng()*.13;
      const r=.46-layer*.071,cupping=.132+.046*layer+.069*rng();
      for(let j=0;j<=3;j++){
        const v=j/3;
        for(let k=-2;k<=2;k++){
          const u=k/2;
          const a=angle+u*(.48+layer*.092)*(.62+.38*Math.sin(v*2.41));
          const reach=.025+r*v*(1-.14*u*u)+.045*Math.sin(v*3.14);
          const crimp=Math.sin(a*24+layer*8)*v*v;
          const y=cupping*v-.043*u*u*v+.046*Math.sin(v*Math.PI)*u*u-.063*Math.sin(v*Math.PI)+.022*crimp;
          pos.push(Math.cos(a)*reach,y,Math.sin(a)*reach);
          const light=.38+.88*v+.068*crimp;
          colors.push(light,light*(.71+.29*v),light*(.66+.34*v));
          const p=pos.length/3-1;
          if(j>0&&k>-2)indices.push(p-6,p-1,p,p-6,p,p-5);
        }
      }
    }
  }
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',new Float32BufferAttribute(pos,3));
  geometry.setAttribute('color',new Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

// Alternating leaves split into three long lobes along each stem.
export function foliage(){
  const verts=[];
  for(let i=0;i<11;i++){
    const a=i*2.4,y=i*.064;
    const at=(angle,r,h)=>[Math.cos(angle)*r,h,Math.sin(angle)*r];
    for(let j=-1;j<=1;j++){
      const b=a+j*.44,o=at(a,.059,y+.026);
      const end=at(b,j?.375:.49,y+.086);
      const tip=at(b,.311,y+.196);
      for(const side of [-1,1]){
        const edge=at(b+side*.217,.307,y+.14);
        verts.push(...o,...tip,...edge,...edge,...tip,...end);
      }
    }
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(verts,3));
  g.computeVertexNormals();
  return g;
}

export function gardenPlanting(season,terrain){
  const trees={limbs:[],broad:[],lance:[],veil:[],blossom:[],maple:[],peony:[],foliage:[]};
  const rng=randomStream(1406),ground=terrainSampler(terrain);
  const height=(x,z)=>ground(x+fishSite.x,z+fishSite.z);
  const winter=season.name==='冬',fall=season.name==='秋';
  const petals=['#e45780','#f8b5c8','#bb1742','#ffe3d2','#ef92bb','#ffebb6','#9a305f'];
  function plant(x,z,s,tint){
    const y=height(x,z),h=s*(.48+.49*rng()),turn=rng()*6.28;
    const r=s*(.39+.185*rng()),lean=(rng()-.5)*.81;
    if(!inBed(x,z,.286))return;
    if(winter){
      const length=h*(.09+.12*Math.sin(turn)**2);
      trees.limbs.push([x,y+length*.31,z,.011,length*.75,.011,'#645344']);
      for(const side of [-1,1]){
        const angle=lean+side*.52,twig=length*(.75+.4*Math.cos(turn+side)),reach=twig*Math.sin(angle)*.5;
        trees.limbs.push([x-reach*Math.cos(turn),y+length*.55+twig*Math.cos(angle)*.5,z+reach*Math.sin(turn),
          .005,twig,.005,'#856950',angle,turn]);
      }
      return;
    }
    trees.limbs.push([x,y+h*.47,z,.012,h*1.08,.012,'#567736']);
    trees.foliage.push([x,y,z,s,h*1.22,s,fall?'#a08032':h>.4?'#3e7032':'#60963a',0,turn]);
    if(season.name==='春')trees.peony.push([x,y+h,z,r,r,r,tint,lean,turn]);
  }
  // Beds are set back from the ring walk and leave radial openings for paths.
  for(let j=0;j<16;j++){
    const a=j*Math.PI/8+.196;
    for(let i=0;i<23;i++){
      const r=i<10?2.53+1.027*rng():4.334+1.41*rng();
      const t=a+(rng()-.5)*.294;
      if(Math.abs(r*Math.sin(t*4))<1.12)continue;
      plant(hillX+Math.cos(t)*r,hillZ+Math.sin(t)*r,.424+rng()*.273,petals[(j+(i%4===2?1:0))%petals.length]);
    }
  }
  // Flowering borders above the western pool and on the island.
  for(const [x,z,span] of [[-4.8,-3.95,1.49],[-2.64,-4.22,1.64],[-7.71,-1.84,.89],[-3.83,-4.12,1.1],
    [-2.8,1.68,.83],[-5.43,2.57,.71],[-12.2,3.88,.54],[2.69,-4.27,1.72],[.87,1.08,.83]]){
    for(let i=0;i<12;i++)plant(x+(rng()-.5)*span,z+rng()*.202,.33+.17*rng(),petals[i%5]);
  }
  for(const [x,z,scale] of [[-4.91,-4.54,1.21],[-5.44,4.05,1.27],[2.84,-4.78,1.42],
    [-10.16,6.27,.96],[-4.28,18.39,.88],[-22.8,12.78,1.47],[-16.25,14.83,1.36]]){
    maple(trees,season.name,x,z,scale,Math.round(4800+x*331),height(x,z)-.035);
  }
  for(const [x,z,outX,outZ] of [[-1.38,-4.01,0,1],[-12.46,2.18,.6,1],[4.38,-1.52,-1,0],
    [-3.14,5.01,1,0],[-.46,1.03,-1,0],[3.87,13.97,-1,0]]){
    plantShoreTree(trees,season,x,z,outX,outZ,0,height(x,z)-.028,true);
  }
  // Staggered shrubs, with dark interior leaves under the sunlit tips.
  for(const [x,z,s] of [[-5.9,-3.53,.9],[-6.86,-2.51,1.26],[-2.11,-4.43,.68],[1.51,-4.62,1.46],
    [4.58,-.99,.7],[-4.51,2.43,.67],[-5.65,5.11,.87],[-10.25,1.07,.84],[-9.74,6.72,1.2],
    [-21.5,6.71,1.26],[-20.37,7.45,.92],[-14.74,12.86,1.46],[-17.06,14.93,1.7]]){
    for(let i=0;i<16;i++){
      const t=i*2.4,r=.42*Math.sqrt(rng())*s,h=.44*s*(1.04-r/s);
      const u=x+Math.cos(t)*r,v=z+Math.sin(t)*r;
      if(!inBed(u,v,.31))continue;
      trees.broad.push([u,height(u,v)+h,v,.68*s,.72*s,.68*s,
        winter?'#61775b':h>s*.32?'#849b32':'#4a7138',0,t]);
    }
  }
  return trees;
}

export const gardenFloor=`
  // Fine pebble paths around the upper beds. The mapped ring path is retained.
  vec2 slope=world.xz-vec2(${peonyHill.x}.0,${peonyHill.z}.0);
  float radius=length(slope);
  vec2 basin=abs(world.xz-vec2(${fishSite.x-3}.0,${fishSite.z+7}.0));
  float verge=1.-smoothstep(10.,13.,max(basin.x,basin.y*.79));
  if(radius<6.83||verge>.0){
    float turf=max(verge,1.-smoothstep(5.75,6.83,radius));
    vec3 meadow=forest*vec3(.49,.59,.36)*(.73+.4*grain);
    float mottling=noiseAt(world.xz*.028);
    meadow*=.55+.58*smoothstep(.29,.61,mottling);
    float path=abs(sin(4.*atan(slope.y,slope.x)))*radius*.25;
    float grit=noiseAt(slope*.403);
    vec2 tile=slope*21.;
    tile.x+=.5*mod(floor(tile.y),2.);
    float pebble=smoothstep(.28,.5,length(fract(tile)-.5));
    float beds=smoothstep(.18,.42,path)*smoothstep(2.,2.55,radius)*(1.-smoothstep(5.36,5.88,radius));
    meadow=mix(meadow,vec3(.121,.083,.041)*(.62+.78*grit),beds*.74);
    vec3 gravel=vec3(.446,.392,.316)*(.74+.66*grit-.31*pebble);
    meadow=mix(meadow,gravel,(1.-smoothstep(.152,.216,path))*(1.-smoothstep(5.6,6.28,radius)));
    land=mix(land,meadow,turf*(1.-snow));
    land*=1.-.71*texture2D(pond,poolUV(world.xz)).b;
  }
`;

// Fine mineral grains and moss at the waterline, with softer light under foliage.
export function harborFinish(shader){
  shader.vertexShader='varying vec3 harborPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    harborPoint=position;
    #ifdef USE_INSTANCING
      harborPoint=(instanceMatrix*vec4(position,1.)).xyz;
    #endif
  `);
  shader.fragmentShader='varying vec3 harborPoint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 p=harborPoint;
    vec2 uv=p.xz+vec2(.54,-.47)*p.y;
    float grit=fract(52.982*fract(dot(floor(uv*143.),vec2(.06711,.00584))));
    float sun=sin(3.46*uv.x+sin(uv.y*4.))+cos(uv.y*2.67)+.51*sin(uv.y*14.+uv.x*9.3)+.28*cos(uv.x*33.-uv.y*21.);
    float shade=.63+.43*smoothstep(-.41,.39,sun+.24*grit);
    diffuseColor.rgb*=(.85+.29*grit)*mix(shade,1.,smoothstep(.48,1.26,p.y));
    diffuseColor.rgb*=mix(vec3(.26,.41,.26),vec3(1.),smoothstep(-.063,.133,p.y+.028*grit));
  `);
}
