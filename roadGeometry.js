import roads,{gushanRoad} from './scenicRoads.js';

// OpenStreetMap via OpenFreeMap, z14. Widths are visual estimates in scene
// units. Separate mapped carriageways keep the median between them.
export const profiles = {
  arterial:[3.4,1], main:[2.65,1], local:[1.85,1], split:[1.14,2],
  yang:[1.12,3], lane:[1.05,4], service:[.61,4], cycle:[.52,5],
  walk:[1.68,6], trail:[.41,7], steps:[.48,8]
};
export const pavementHeight=kind=>.029+profiles[kind][0]*.007;

function roundBends(line){
  const output=[line[0]];
  for(let i=1;i<line.length-1;i++){
    const [x,z,junction]=line[i];
    const a=line[i-1],b=line[i+1];
    const lenA=Math.hypot(a[0]-x,a[1]-z), lenB=Math.hypot(b[0]-x,b[1]-z);
    if(junction || Math.min(lenA,lenB)<.32){
      output.push(line[i]);
      continue;
    }
    const start=Math.min(.43,2.7/lenA),end=Math.min(.43,2.7/lenB);
    for(let j=0;j<=4;j++){
      const t=j/4;
      const u=(1-t)**2*start,v=t*t*end;
      output.push([x+(a[0]-x)*u+(b[0]-x)*v,z+(a[1]-z)*u+(b[1]-z)*v]);
    }
  }
  output.push(line[line.length-1]);
  return output;
}

// Pairs of contiguous ways should share a single cross section, including
// when the map happens to split a bend into two separate line strings.
const ends=new Map();
for(const [kind,,bridge,line] of roads){
  for(const [p,other] of [[line[0],line[1]],[line.at(-1),line.at(-2)]]){
    const key=[kind,p[0],p[1]].join();
    if(!ends.has(key))ends.set(key,[]);
    ends.get(key).push({p,other,bridge});
  }
}
const continuation=new WeakMap(),landings=new WeakSet();
for(const pair of ends.values()){
  if(pair.length!==2)continue;
  const [{p:a,other:b},{p:c,other:d}]=pair;
  const ax=b[0]-a[0],az=b[1]-a[1],cx=d[0]-c[0],cz=d[1]-c[1];
  if(ax*cx+az*cz>0)continue;
  continuation.set(a,d);
  continuation.set(c,b);
  if(pair[0].bridge!==pair[1].bridge)landings.add(pair[0].bridge?a:c);
}
ends.clear();

// A side street can join just one of two mapped carriageways. Project its
// junction onto the parallel lane too, so neither curb blocks the turn.
function dividedSections(line,nodes){
  const out=[line[0]];
  for(let i=1;i<line.length;i++){
    const [x,z]=line[i-1],end=line[i];
    const dx=end[0]-x,dz=end[1]-z;
    const cuts=[];
    for(const [u,v] of nodes){
      const t=((u-x)*dx+(v-z)*dz)/(dx*dx+dz*dz);
      if(!(t>=0 && t<=1)) continue;
      const px=x+t*dx,pz=z+t*dz;
      if(Math.hypot(px-u,pz-v)<1.55) cuts.push([t,px,pz]);
    }
    for(const [,px,pz] of cuts.sort((a,b)=>a[0]-b[0])){
      const last=out[out.length-1];
      if(Math.hypot(last[0]-px,last[1]-pz)<.04) out[out.length-1]=[last[0],last[1],1];
      else out.push([px,pz,1]);
    }
    const last=out[out.length-1];
    if(Math.hypot(last[0]-end[0],last[1]-end[1])<.04) out[out.length-1]=[end[0],end[1],1];
    else out.push(end);
  }
  return out;
}

const nodes=roads.flatMap(([kind,,,line])=>profiles[kind][1]<=3 ? line.filter(p=>p[2]) : []);

export function roadSections(kind,source,bridge=false){
  const [span,type]=profiles[kind];
  const curve=type<=4 ? roundBends(source) : source;
  const line=type===2 || type===3 ? dividedSections(curve,nodes) : curve;
  let distance=0;
  const sections=[];
  for(let i=0;i<line.length;i++){
    const p=line[i],[x,z,junction]=p;
    const other=continuation.get(p);
    const prev=line[i-1]||other,next=line[i+1]||other;
    // A crossing just beyond a way boundary also lowers this curb.
    const clearance=junction?0:other?.[2]?Math.min(5,Math.hypot(x-other[0],z-other[1])):5;
    const incoming=prev?Math.atan2(z-prev[1],x-prev[0]):Math.atan2(next[1]-z,next[0]-x);
    const outgoing=next?Math.atan2(next[1]-z,next[0]-x):incoming;
    const turn=Math.atan2(Math.sin(outgoing-incoming),Math.cos(outgoing-incoming));
    const angle=incoming+turn/2;
    // Keep the lake-side kerb against the arch terrace. At the park the
    // extra width goes inland, tapering away before the east junction.
    const widen=source===gushanRoad?Math.max(0,Math.min(1,(z-277.17)/6,(558-x)/6)):0;
    const inland=Math.max(0,Math.min(1,(x-501)/12,(550-x)/12));
    const miter=Math.max(.68,Math.cos(turn/2));
    if(i) distance+=Math.hypot(x-prev[0],z-prev[1]);
    const extension=!prev ? -.09 : !next ? .09 : 0;
    sections.push([-1,1].map(sign=>{
      const extent=(span*.5+.374*widen*(1-sign*inland))/miter;
      const px=x+extension*Math.cos(angle)-sign*extent*Math.sin(angle);
      const pz=z+extension*Math.sin(angle)+sign*extent*Math.cos(angle);
      return [px,pz,px+pz,sign,distance,clearance];
    }));
  }
  const rampIn=landings.has(line[0]),rampOut=landings.has(line.at(-1));
  const run=Math.max(.001,Math.min(.65,distance/2));
  const lift=d=>bridge ? .023*Math.min(1,rampIn?d/run:1,rampOut?(distance-d)/run:1) : 0;
  for(const pair of sections)for(const p of pair)p.push(lift(p[4]));
  const kerbs=profiles[kind][1]<=3;
  if(!kerbs&&!rampIn&&!rampOut)return sections;
  // Keep curb openings and paint fades in scene units, independent of OSM
  // vertex spacing. Long segments need a sample either side of a crossing.
  for(const ordered of [sections,[...sections].reverse()]){
    for(let i=1;i<ordered.length;i++){
      const a=ordered[i-1][0],b=ordered[i][0];
      b[5]=ordered[i][1][5]=Math.min(b[5],a[5]+Math.abs(a[4]-b[4]));
    }
  }
  const result=[sections[0]];
  for(let i=1;i<sections.length;i++){
    const a=sections[i-1],b=sections[i],length=b[0][4]-a[0][4];
    const left=a[0][5],right=b[0][5];
    const cuts=new Set();
    if(kerbs&&Math.min(left,right)<1.8){
      const peak=(length+right-left)/2;
      cuts.add(Math.min(1.8-left,peak));
      cuts.add(Math.max(length+right-1.8,peak));
    }
    if(rampIn)cuts.add(run-a[0][4]);
    if(rampOut)cuts.add(distance-run-a[0][4]);
    for(const d of [...cuts].sort((a,b)=>a-b)){
      if(d<.001||d>length-.001)continue;
      result.push(a.map((p,j)=>{
        const cut=p.map((v,k)=>v+(b[j][k]-v)*d/length);
        cut[5]=Math.min(left+d,right+length-d);
        cut[6]=lift(cut[4]);
        return cut;
      }));
    }
    result.push(b);
  }
  return result;
}
