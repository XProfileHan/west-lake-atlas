// Display boundary in scene coordinates, traced along the scenic side of
// the urban fringe. This is a cartographic filter, not a cadastral boundary.
import network from './roads.json' with {type:'json'};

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
const key=([x,z])=>x+','+z;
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
export const yudaiSpan=[];
const connectors=new Set();
for(const road of network){
  const [kind,name,,line]=road;
  const [x,z]=line[0];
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
export default scenic;
