// Display boundary in scene coordinates, traced along the scenic side of
// the urban fringe. This is a cartographic filter, not a cadastral boundary.
import source from './roads.json' with {type:'json'};
import {bridgePoint,moonCourt,sitePoint} from './data.js';

// The enlarged bridge and courtyard footprints extend past the mapped paths.
// Keep the cross streets connected while fitting the last few metres to them.
export const gushanEnd=[-125.5,3.13];
const approach=new Map([
  ['632.94,150.68',[11.5,-14.7]],['637.24,150.54',[14.3,-11.4]],
  ['640.08,151.91',[16.21,-8.3]],['640.48,152.2',[17.32,-6.1]],
  ['644.98,156.55',[18.32,-3.9]],['645.51,156.69',[18.58,-2.65]],
  ['646.7,156.76',[18.63,-.6]],['647.89,156.62',[18.85,.7]],
  ['652.32,155.03',[20.06,3.67]],['647.62,156.26',[19.56,.43]],
  ['648.88,153.72',[20.5,.22]],['650.27,152.2',[22,.29]]
]);
const network=source.map(road=>{
  const [kind,name,bridge,line]=road;
  if(name==='孤山路'&&key(line[0])==='478.71,277.17'){
    // Keep both ends of this single way: the bend by Xiling Bridge and
    // the shared Bai Causeway landing, passing behind the west terrace.
    return [kind,name,bridge,[line[0],[479.03,292.34],[479.16,294.15],[479.77,295.95],
      [481.26,297.42],[483.88,298.94],[486.78,300.14],[489.12,300.55],[501.18,300.55],...line.slice(5,-2),
      sitePoint(moonCourt,-14.94,-7.33),sitePoint(moonCourt,-10.62,-8.26),
      bridgePoint(-128.5,gushanEnd[1]),bridgePoint(...gushanEnd)]];
  }
  if(name==='孤山后山路'&&key(line.at(-1))==='567.11,266.59'){
    return [kind,name,bridge,[...line.slice(0,-1),bridgePoint(-120.75,1),bridgePoint(-121.06,2.68)]];
  }
  // Short entrances on the north side stop at the old kerb in the source.
  if(kind==='lane'&&key(line[0])==='537.66,290.99'){
    return [kind,name,bridge,[...line,[538.41,295.57,1]]];
  }
  if(kind==='trail'&&key(line.at(-1))==='508.62,298.02'){
    return [kind,name,bridge,[...line,[508.36,300.66,1]]];
  }
  // The court paving replaces the part of the footpath under the bridge.
  if(kind==='trail'&&key(line[0])==='598.65,160.87'){
    const start=line.findIndex(p=>key(p)==='637.83,152.42');
    const end=line.findIndex(p=>key(p)==='654.11,156.69');
    if(start>=0&&end>start)return [kind,name,bridge,[
      ...line.slice(0,start),bridgePoint(11.92,-12.12),bridgePoint(14,-6.8),
      bridgePoint(16.7,-2.6),bridgePoint(16.7,3.12),...line.slice(end)
    ]];
  }
  if(name!=='北山街'&&name!=='石函路')return road;
  return [kind,name,bridge,line.map(p=>{
    const local=approach.get(key(p));
    return local?[...bridgePoint(...local),...p.slice(2)]:p;
  })];
});

const fringe=[
  [0,242],[175,140],[318,236],[367,252],[412,202],[505,133],
  [596,92],[676,140],[709,143],[740,218],[780,277],[766,325],
  [744,353],[736,405],[716,452],[710,555],[729,607],[785,702],
  [787,800],[0,800]
];
function inside([x,z]){
  let hit=false;
  for(let i=0,j=fringe.length-1;i<fringe.length;j=i++){
    const [a,b]=fringe[i], [c,d]=fringe[j];
    if((b>z)!==(d>z) && x<a+(c-a)*(z-b)/(d-b)) hit=!hit;
  }
  return hit;
}

const spine=new Set('北山街 南山路 湖滨路 孤山路 杨公堤 赵公堤路 灵隐路 龙井路 龙井支路 双峰路 三台山路 虎跑路 满觉陇路 玉皇山路 梅灵北路 灵竺路 天竺路'.split(' '));
const peripheral=/^(延安路|中河|清泰街|西湖大道|武林路|解放路|浣纱路|江城路|环城|凤起路|庆春路|平海路|邮电路|东坡路|定安路|吴山路|中山中路|涌金立交桥|西溪路|天目山路|西湖隧道)/;
const scenic=[];
const junctions=new Set();
function key([x,z]){return x+','+z}
const major=([kind,name])=>spine.has(name.split(' ')[0]) && !['trail','steps','cycle'].includes(kind);

export const overview=network.filter(major);
for(const [,,,line] of overview) for(const p of line) junctions.add(key(p));
// Timber walks now have raised planks, so remove the duplicate
// ground-level trail meshes. Keys are the source polylines' first vertices.
const timberWalks=new Set(['456.28,345.52','470.18,398.08','488.31,476.87',
  '490.04,492.87','495.78,507.35','507.36,544.86','535.74,606.2']);
// Raised walkways in the Autumn Moon courtyard replace these four flat paths.
const courtWalks=new Set(['564.92,269.35','568.03,270.36','569.85,268.37']);
// Bridge sections and their short links share the raised island deck.
export const islandWalks=[];
// The source labels both the zigzag garden walk and the straight crossing
// on Jinsha Causeway 玉带桥. Only the latter carries the roofed pavilion.
export const lotusWalks=[];
export const willowPath=[];
export const fishBridges=[];
export const yudaiSpan=[];
const connectors=new Set();
for(const road of network){
  const [kind,name,,line]=road;
  const [x,z]=line[0];
  // The pavilion's flagstone approach occupies this mapped walk.
  if(kind==='walk'&&key(line[0])==='761.36,292.8'&&key(line.at(-1))==='760.17,289.91')continue;
  if(kind==='trail'&&road[2]&&['499.09,600.12','490.75,611.78','503.49,602.8'].includes(key(line[0]))){
    fishBridges.push(line);
    continue;
  }
  if(kind==='trail'&&key(line[0])==='675.35,477.01'&&key(line.at(-1))==='680.27,435.03'){
    // A paved promenade replaces the lakeside section of this same footpath.
    const bend=line.findIndex(([px,pz])=>px===669.33&&pz===467.96);
    if(bend>0){
      willowPath.push(...line.slice(bend).reverse());
      scenic.push([kind,name,road[2],line.slice(0,bend+1)]);
      continue;
    }
  }
  if(kind==='trail' && courtWalks.has(key(line[0])))continue;
  if(kind==='trail' && road[2] && name==='玉带桥' && z>330){
    yudaiSpan.push(...line);
    continue;
  }
  if(kind==='trail' && road[2] && (name==='玉带桥'||key(line[0])==='419.89,300.48'||key(line[0])==='425.78,303.74')){
    lotusWalks.push(line);
    continue;
  }
  if(kind==='trail' && line.every(([u,v])=>u>553&&u<572&&v>457&&v<492) &&
    (road[2] || (x>555 && z<488 && line.every(([u,v])=>u<568&&v<488)))){
    islandWalks.push(line);
    continue;
  }
  if(kind==='trail' && timberWalks.has(key(line[0]))) continue;
  if(major(road)){
    scenic.push(road);
    continue;
  }
  // Keep short links between mapped carriageways, including unnamed bridges.
  if(!name && junctions.has(key(line[0])) && junctions.has(key(line.at(-1))) &&
      !['trail','steps','cycle'].includes(kind) && line.every(inside)){
    connectors.add(road);
    overview.push(road);
    scenic.push(road);
    continue;
  }
  if(peripheral.test(name) || kind==='arterial' || kind==='service') continue;
  if(!line.every(inside)) continue;
  if(['main','split','local'].includes(kind) && !road[2]) continue;
  scenic.push(road);
}

export const isOverview=road=>major(road)||connectors.has(road);
export const gushanRoad=scenic.find(([,name,,line])=>name==='孤山路'&&key(line[0])==='478.71,277.17')[3];
export default scenic;
