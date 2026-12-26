import {BufferGeometry,Color,Float32BufferAttribute,MathUtils} from 'three';
import {bridgePoint} from './data.js';
import {baiBanks,baiHeight,bridgeScale,center} from './BaiCauseway.js';
import {spans,suHeight,suSections} from './bridges.js';
import roads,{gushanEnd} from './scenicRoads.js';
import {profiles,roadSections,pavementHeight} from './roadGeometry.js';

const {smoothstep:ease,lerp}=MathUtils;
const pavement=pavementHeight('main')+.024;
const length=([x,z],[u,v])=>Math.hypot(x-u,z-v);
const samples=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));

// Work in a frame pointing from the deck towards the street. Intersect
// parallel rays with the actual mitred road edges, including rounded bends.
function streetEdge(name,origin,axis){
  const [x,z]=origin,[dx,dz]=axis;
  const segments=[];
  for(const [kind,street,,line] of roads){
    if(kind!=='main'||name!==street||!line.some(p=>length(p,origin)<6))continue;
    const sections=roadSections(kind,line);
    for(const side of [0,1]){
      let prev;
      for(const pair of sections){
        const u=pair[side][0]-x,v=pair[side][1]-z;
        const point=[u*dx+v*dz,v*dx-u*dz];
        if(prev&&Math.abs(point[0])<9&&Math.abs(point[1])<30)segments.push([prev,point]);
        prev=point;
      }
    }
  }
  return offset=>{
    let near=Infinity;
    for(const [[a,b],[c,d]] of segments){
      const t=(offset-b)/(d-b);
      if(t>=0&&t<=1)near=Math.min(near,lerp(a,c,t));
    }
    return Number.isFinite(near)?near+.025:-profiles.main[0]/2;
  };
}

// Consecutive profiles share their entire boundary, from the roadway to
// the foot of the wall. UVs measure distance along the bank and across it.
export function causewayGeometry(snow){
  const positions=[],colors=[],uv=[],joints=[],indices=[];
  const color=new Color();
  const stone=snow?'#e3eaee':'#aaa699',cap=snow?'#edf1ef':'#b9b4a7';
  const turf=snow?'#dfe9ee':'#697936',asphalt=new Color(snow?'#d8e1e5':'#575957');
  const slab=snow?'#e1ebee':'#a5a399',dark=new Color(snow?'#e2ebef':'#505053');
  const road=new Color(snow?'#70757b':'#57595d');
  const coping=snow?cap:'#b7a791';
  function vertex(point,y,u,v,tint,joint,shade=1){
    positions.push(point[0],y,point[1]);
    color.set(tint).multiplyScalar(shade);
    colors.push(color.r,color.g,color.b);
    uv.push(u,v);
    joints.push(joint);
  }
  function ribbon(rows,emit){
    let previous;
    for(const row of rows){
      const i=positions.length/3;
      emit(row);
      if(previous!==undefined)indices.push(previous,previous+1,i,i,previous+1,i+1);
      previous=i;
    }
  }
  function bank(rows){
    for(const s of [-1,1]){
      // Duplicate the vertices at hard edges so the kerbs have crisp faces.
      const bands=rows.map(({at,d,y,width,lane,bed=0,trim=0,lip=0,edge,raise=.04,
        surface=asphalt,grout=0,shade=1,roadShade=shade,rim=cap,bridgeDeck=false})=>{
        const bedStart=lane+trim,bedEnd=bedStart+bed;
        const a=width-edge;
        const p=(v,h)=>[at(v*s),y+h,v];
        return {d,shade,roadShade,grout,surface,rim,bridgeDeck,points:[
          p(0,0),p(lane,0),p(lane,lip),p(bedStart,lip),p(bedStart,0),p(bedEnd,0),
          p(bedEnd,lip),p(bedEnd+trim,lip),p(bedEnd+trim,0),p(a,0),p(a,raise),
          p(width,raise),p(width,-.09),p(width,-.48-y)
        ]};
      });
      const materials=[null,stone,cap,stone,turf,stone,cap,stone,slab,stone,null,stone,'#928d7e'];
      for(let k=0;k<materials.length;k++){
        if(bands.every(({points:p})=>p[k][1]===p[k+1][1]&&p[k][2]===p[k+1][2]))continue;
        ribbon(bands,({d,shade,roadShade,grout,surface,rim,bridgeDeck,points})=>{
          for(const j of [k,k+1]){
            const [point,y,v]=points[j];
            if(k===12)vertex(point,y,d/.56,y/.18,materials[k],.75,.48+.52*ease(y,.04,.54));
            else if(k===0&&bridgeDeck)vertex(point,y,.25,d/(.5*bridgeScale),surface,grout,roadShade);
            else if(k===10)vertex(point,y,.25,d/.54,rim,.7,shade);
            else vertex(point,y,v*s/.65,d/.48,materials[k]||(k===0?surface:rim),
              k===0?grout:k===4?0:.6,k===0?roadShade:shade);
          }
        });
      }
    }
  }

  // Gushan Road passes along the foot of the Autumn Moon steps.
  // Ease both the tangent and the grade before the two footpath entrances.
  const start=baiBanks[0][0],run=start-gushanEnd[0];
  bank(samples(54,t=>{
    const d=t*run,turn=Math.min(1,d/10),offset=gushanEnd[1]*ease(turn,0,1);
    const slope=gushanEnd[1]*6*turn*(1-turn)/10,scale=Math.hypot(1,slope);
    const shore=ease(d,0,8.75),end=ease(d,10,run),green=1-ease(d,0,5);
    const width=2.73-1.49*shore-(1.24-profiles.lane[0]/2)*end;
    return {d,at:v=>bridgePoint(start-d+v*slope/scale,offset+v/scale),
      y:lerp(baiHeight,.056,shore)-(.056-pavementHeight('lane'))*end,
      width,lane:lerp(1.137,.714,shore)-(.714-profiles.lane[0]*.395)*end,
      trim:.066*green,bed:.668*green,lip:.055*green,edge:lerp(.19,.11,end),
      raise:.052*(1-shore),surface:asphalt.clone().lerp(road,ease(d,6,run)),roadShade:1+.24*end};
  }));
  // Granite threshold under the bottom step, following the court's angle.
  const threshold=(u,v)=>bridgePoint(u,v+.069*(u+122.11));
  ribbon([-123.64,-120.58],u=>{
    for(const v of [3.83,4.53])vertex(threshold(u,v),.069,u/.6,v/.35,slab,.7);
  });
  ribbon([[-123.64,3.83],[-123.64,4.53],[-120.58,4.53],[-120.58,3.83],[-123.64,3.83]],([u,v])=>{
    for(const y of [.069,-.08])vertex(threshold(u,v),y,(u+v)/.6,y/.35,stone,.7);
  });

  // Open out the central walk through the planted strips and into the
  // exact deck / coping widths of Jindai and the approved Duanqiao model.
  const [,west]=baiBanks[0],[east,broken]=baiBanks[1];
  for(const [a,b] of [[west,center-7],[east,center+7],[broken,-13]]){
    const duan=a===broken;
    bank(samples(14,t=>{
      const f=ease(t,0,1),green=1-ease(t,0,.84);
      const width=lerp(2.73,duan?4.39*bridgeScale:2.7,f);
      const edge=lerp(.19,duan?.70*bridgeScale:.22,f);
      return {d:Math.abs(a-b)*(1-t),at:v=>bridgePoint(lerp(a,b,t),v),y:baiHeight,width,edge,
        lane:lerp(1.137,width-edge,f),trim:.066*green,bed:.668*green,lip:.055*green,
        raise:lerp(.052,duan?.027:0,f),rim:duan&&t>.43?coping:cap,
        surface:duan?asphalt.clone().lerp(dark,f):t<.45?asphalt:stone,
        bridgeDeck:duan,grout:ease(t,.32,.63)*(duan?.29:.55)};
    }));
  }

  // Beishan Street: a solid ramp below the last paving course, a flat
  // turning area at its foot and a contiguous verge past the two pavilions.
  const origin=bridgePoint(18.7,0),forward=bridgePoint(19.7,0);
  const edge=streetEdge('北山街',origin,forward.map((v,i)=>v-origin[i]));
  const apron=16.72,half=4.39*bridgeScale;
  bank(samples(24,t=>{
    const d=(apron-13)*t,f=ease(t,0,1);
    const border=lerp(.70*bridgeScale,.17,f);
    return {d,at:v=>bridgePoint(13+d,v),y:lerp(baiHeight,pavement,f),
      width:half,lane:half-border,edge:border,raise:(.027+.023*Math.sin(t*Math.PI))*(1-f),
      bridgeDeck:true,surface:dark,grout:.29,rim:coping};
  }));
  for(const [lo,hi,inner] of [[-12.36,-half,()=>11.526],[-half,half,()=>apron],
    [half,3.86,v=>13+3.41*ease(v,half,3.86)]]){
    const rows=samples(Math.ceil((hi-lo)*8),t=>lerp(lo,hi,t));
    ribbon(rows,v=>{
      for(const u of [inner(v),18.7+edge(v)])vertex(bridgePoint(u,v),pavement,u/.59,v/.4,slab,.67);
    });
    ribbon(rows,v=>{
      for(const y of [pavement,-.16])vertex(bridgePoint(inner(v),v),y,v/.48,y/.17,stone,1);
    });
    if(lo< -half||hi>half){
      const v=lo< -half?lo:hi;
      ribbon([inner(v),18.7+edge(v)],u=>{
        for(const y of [pavement,-.16])vertex(bridgePoint(u,v),y,u/.48,y/.17,stone,.7);
      });
    }
  }

  // One continuous cross section at every turn of Su Causeway. At a
  // bridge, use its own transverse axis so even oblique ends close flush.
  for(const [i,line] of suSections.entries()){
    const south=i===0,north=i===spans.length;
    const axes=line.slice(1).map((p,j)=>p.map((a,k)=>(a-line[j][k])/length(p,line[j])));
    const normals=line.map((p,j)=>{
      const before=axes[j-1],after=axes[j];
      if(!before&&!south)return [Math.sin(spans[i-1].yaw),Math.cos(spans[i-1].yaw)];
      if(!after&&!north)return [Math.sin(spans[i].yaw),Math.cos(spans[i].yaw)];
      if(!before||!after)return [-(before||after)[1],(before||after)[0]];
      const m=1+before[0]*after[0]+before[1]*after[1];
      return [-(before[1]+after[1])/m,(before[0]+after[0])/m];
    });
    const curb=south?streetEdge('南山路',line[0],axes[0].map(v=>-v)):
      north?streetEdge('北山街',line.at(-1),axes.at(-1)):null;
    let station=0;
    const rows=[];
    for(let j=0;j<axes.length;j++){
      const a=line[j],b=line[j+1],len=length(a,b);
      const fromRoad=south&&j===0,toRoad=north;
      // Extra sections are needed around the mouths, not on straight runs.
      const distances=fromRoad||toRoad?samples(Math.ceil(len/.28),t=>len*t):[
        ...samples(11,t=>3*t),...samples(11,t=>len-3+3*t)
      ];
      for(const d of distances){
        if(j&&d===0)continue;
        const t=d/len;
        const approach=fromRoad?1-t:toRoad?t:0;
        const slope=ease(approach,0,1);
        const fromBridge=j===0&&!south?1-ease(d,0,2.85):0;
        const toBridge=j===axes.length-1&&!north?1-ease(len-d,0,2.85):0;
        const bridge=fromBridge+toBridge;
        const green=(1-bridge)*(1-ease(approach,.36,.9));
        const width=1.85+fromBridge*((spans[i-1]?.width||0)/2-1.85)
          +toBridge*((spans[i]?.width||0)/2-1.85)+.56*ease(approach,.74,1);
        const normal=[-axes[j][1],axes[j][0]].map((v,n)=>v+
          (normals[j][n]-v)*(1-ease(d,0,3))+(normals[j+1][n]-v)*(1-ease(len-d,0,3)));
        const at=v=>{
          const setback=approach ? curb(fromRoad?-v:v)*(fromRoad?-1:1)*slope : 0;
          return a.map((value,n)=>value+axes[j][n]*(d+setback)+normal[n]*v);
        };
        const border=lerp(.223,.19,bridge);
        const lane=lerp(.953,width-border,bridge)+.44*ease(approach,.74,1);
        rows.push({d:station+d,at,width,y:lerp(suHeight,pavement,slope),
          lane,trim:.064*green,bed:Math.max(0,width-border-lane-.128*green)*(1-ease(approach,.36,.9)),
          lip:.031*green,edge:border,
          raise:lerp(.026,.089,bridge)*(1-slope),
          surface:bridge>.52?slab:asphalt.clone().lerp(road,ease(approach,.55,1)),
          grout:.48*ease(bridge,.38,.68),shade:.82+.18*slope-.18*bridge});
      }
      station+=len;
    }
    bank(rows);
  }
  const mesh=new BufferGeometry();
  for(const [name,data,size] of [['position',positions,3],['color',colors,3],['uv',uv,2],['joint',joints,1]])
    mesh.setAttribute(name,new Float32BufferAttribute(data,size));
  mesh.setIndex(indices);
  mesh.computeVertexNormals();
  return mesh;
}

// World-locked grain, staggered stonework and filtered joints keep the
// courses readable near the eye without flashing at overview distances.
export function causewayFinish(shader){
  shader.vertexShader='attribute float joint; varying vec3 course, bankPos;\n'+shader.vertexShader
    .replace('#include <begin_vertex>','#include <begin_vertex>\n course=vec3(uv,joint); bankPos=position;');
  shader.fragmentShader=`
    varying vec3 course,bankPos;
    float masonryHash(vec2 p){
      return fract(52.982*fract(dot(p,vec2(.06711,.00584))));
    }
  `+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 grid=course.xy;
    vec2 aa=max(fwidth(grid),vec2(.001));
    grid.x+=.5*mod(floor(grid.y),2.);
    vec2 seam=1.-smoothstep(vec2(.004),.018+aa,abs(fract(grid+.5)-.5));
    seam*=1.-smoothstep(.09,.5,aa);
    float grain=masonryHash(floor((bankPos.xz+bankPos.y*.47)*113.));
    float mottling=.15*(masonryHash(floor(grid))-.5)*(1.-smoothstep(.1,.8,max(aa.x,aa.y)));
    float shade=1.+course.z*(mottling-.44*max(seam.x,seam.y));
    vec2 p=bankPos.xz;
    float cover=sin(2.1*p.y+sin(1.7*p.x))+.63*sin(3.4*p.x-p.y)+
      .44*sin(10.*p.x+sin(12.*p.y))+.26*sin(19.*p.y+sin(31.*p.x));
    diffuseColor.rgb*=shade*(.875+.25*grain)*(1.-.29*smoothstep(-.7,1.2,cover));
  `);
}
