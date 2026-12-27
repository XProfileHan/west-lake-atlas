import {overview as roads} from './scenicRoads.js';
import {traceLakefront,streetDistance} from './GushanRoad.js';
import { spans, suSections } from './bridges.js';
import { bridgeCenter,bridgeYaw } from './Yudai.js';
import shoreRim from './shoreline.json';
import { suBridges,moonCourt,duanqiao,guanghua,fishSite,peonyHill,jingci,templeLocal } from './data.js';
import { dikeGeometry, lakeGeometry } from './map-geometry.js';

export const width = 1100;
export const height = 800;
const water = new Path2D(lakeGeometry);

let elevations,outerElevation;

export async function loadElevation() {
  const mosaic = document.createElement('canvas');
  mosaic.width = mosaic.height = 512;
  const context = mosaic.getContext('2d');
  await Promise.all([1686, 1687].flatMap(y => [3414, 3415].map(async x => {
    const tile = new Image();
    tile.src = import.meta.env.BASE_URL + 'terrain/' + x + '-' + y + '.png';
    await tile.decode();
    context.drawImage(tile,(x-3414)*256,(y-1686)*256);
  })));
  const { data } = context.getImageData(0,0,512,512);
  // The tiles extend beyond the atlas. Sample the original pixels for the
  // western ridge and the southern flank outside the map rectangle.
  const tileRow = y => {
    const latitude = (30.27163-y*.000064)*Math.PI/180;
    return ((1-Math.asinh(Math.tan(latitude))/Math.PI)*2048-1686)*256;
  };
  const read = i => data[i]*256+data[i+1]+data[i+2]/256-32768;
  const sample = (x,tileY) => {
    const longitude=120.0953+x*.00008108;
    const tileX=((longitude+180)/360*4096-3414)*256;
    const left=Math.floor(tileX),top=Math.floor(tileY);
    const i=(top*512+left)*4;
    const dx=tileX-left,dy=tileY-top;
    const upper=read(i)*(1-dx)+read(i+4)*dx;
    const lower=read(i+2048)*(1-dx)+read(i+2052)*dx;
    return Math.max(0,upper*(1-dy)+lower*dy-8);
  };
  const values = new Float32Array(width*height);
  for (let y=0;y<height;y++) {
    const row=tileRow(y);
    for(let x=0;x<width;x++)values[y*width+x]=sample(x,row);
  }
  outerElevation=(x,y)=>sample(Math.max(-400,x),tileRow(Math.min(y,1300)));
  elevations = values;
}

const hills = [
  [132,168,102,83,96],[102,342,98,170,130],[205,351,126,106,78],
  [153,549,138,146,125],[231,668,180,115,140],[406,742,158,87,95],
  [575,781,160,82,98],[415,112,150,39,43],[606,139,114,32,48],
  [305,507,74,117,44],[743,707,94,61,33],[474,234,46,15,15],
];

function relief(x, y) {
  if (elevations) {
    if((x<0||y>height)&&x<=width&&y>=0)return outerElevation(x,y);
    const col = Math.min(width-1, Math.max(0,Math.round(x)));
    const row = Math.min(height-1, Math.max(0,Math.round(y)));
    return elevations[row*width+col];
  }
  let elevation = 0;
  for (const [cx,cy,rx,ry,peak] of hills) {
    const dx = (x-cx)/rx;
    const dy = (y-cy)/ry;
    elevation += peak * Math.exp(-3*(dx*dx + dy*dy));
  }
  const detail = Math.sin(x*.039+y*.035)*Math.sin(y*.049-x*.027)*.12
    + Math.sin(x*.088+y*.047)*Math.cos(y*.075)*.055;
  return elevation * (1+detail);
}

let seed = 7531;
function random() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
  return seed / 4294967296;
}

export function lakeMask() {
  const canvas=document.createElement('canvas');
  canvas.width=width*2;
  canvas.height=height*2;
  const ctx=canvas.getContext('2d');
  ctx.scale(2,2);
  ctx.fillStyle='white';
  ctx.fill(water);
  ctx.strokeStyle='black';
  ctx.lineWidth=7;
  // Real road decks cover their own banks. Preserve water under mapped bridges.
  for(const [kind,name,bridge,line] of roads){
    if(bridge || (name!=='杨公堤' && name!=='赵公堤路')) continue;
    ctx.lineWidth=kind==='yang'?1.5:1;
    ctx.beginPath();
    for(const [x,z] of line) ctx.lineTo(x,z);
    ctx.stroke();
  }
  // The 3D embankment replaces the wider cartographic stroke in this strip.
  ctx.lineWidth=10;
  ctx.strokeStyle='white';
  ctx.stroke(new Path2D(dikeGeometry.sudi));
  // The atlas stroke extends all the way to the street centre. Bank the
  // sloping ends on land, leaving the open water under the arches intact.
  ctx.fillStyle='black';
  for(const [x,z] of [suSections[0][0],suSections.at(-1).at(-1)]){
    ctx.beginPath();
    ctx.ellipse(x,z,7,4.1,-.41,0,Math.PI*2);
    ctx.fill();
  }
  // Open the water channel under each arch, including the OSM bridge gaps.
  ctx.fillStyle='white';
  for(const span of spans){
    ctx.save();
    ctx.translate(span.x,span.z);
    ctx.rotate(-span.yaw);
    ctx.fillRect(-span.length*.26,-4.2,span.length*.52,8.4);
    ctx.restore();
  }
  // The atlas rounds off the narrow side channels under Yudai Bridge.
  ctx.save();
  ctx.translate(bridgeCenter[0],bridgeCenter[2]);
  ctx.rotate(-bridgeYaw);
  ctx.fillRect(-2.52,-1.65,5.04,3.3);
  ctx.restore();
  traceLakefront(ctx);
  // Reopen the rectangular pool enclosed by the raised gallery and bridges.
  ctx.save();
  ctx.translate(moonCourt.x,moonCourt.z);
  ctx.rotate(-moonCourt.yaw);
  ctx.fillRect(-6.55,-5.39,13.1,10.36);
  ctx.restore();
  // The Bai Causeway mesh replaces the broad shoreline on the base map.
  ctx.save();
  ctx.translate(duanqiao.x,duanqiao.z);
  ctx.rotate(-duanqiao.yaw);
  ctx.fillRect(-117,-9,105,18);
  ctx.fillStyle='black';
  ctx.beginPath();
  ctx.ellipse(-119.5,1,3.7,4.5,0,0,Math.PI*2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(12.6,-3);
  ctx.lineTo(18,-3);
  ctx.lineTo(21,6.4);
  ctx.quadraticCurveTo(14,3.8,12.6,2.3);
  ctx.fill();
  ctx.restore();
  // Keep the willow roots just inland of the ceremonial gate.
  ctx.save();
  ctx.translate(guanghua.x,guanghua.z);
  ctx.rotate(-guanghua.yaw);
  ctx.fillStyle='black';
  ctx.fillRect(-5.4,-.42,10.8,1.79);
  ctx.restore();
  // Pack coverage and signed shore distance together. The two scans run
  // once, so all camera angles and seasons share the same depth field.
  const w=canvas.width, h=canvas.height;
  const image=ctx.getImageData(0,0,w,h);
  const pixels=image.data;
  const distances=new Float32Array(w*h).fill(48);
  for(let y=1;y<h-1;y++){
    for(let x=1;x<w-1;x++){
      const i=y*w+x;
      const wet=pixels[i*4]>=128;
      if(wet!==(pixels[(i-1)*4]>=128) || wet!==(pixels[(i-w)*4]>=128)){
        distances[i]=0;
      }
      distances[i]=Math.min(distances[i],distances[i-1]+1,distances[i-w]+1,
        distances[i-w-1]+Math.SQRT2,distances[i-w+1]+Math.SQRT2);
    }
  }
  for(let y=h-2;y>0;y--){
    for(let x=w-2;x>0;x--){
      const i=y*w+x;
      distances[i]=Math.min(distances[i],distances[i+1]+1,distances[i+w]+1,
        distances[i+w+1]+Math.SQRT2,distances[i+w-1]+Math.SQRT2);
    }
  }
  for(let i=0;i<distances.length;i++){
    const sign=pixels[4*i]>=128?1:-1;
    pixels[4*i+1]=128+sign*(distances[i]*2.5+1);
    pixels[4*i+3]=255;
  }
  ctx.putImageData(image,0,0);
  return canvas;
}

export function paint(flat=false) {
  seed = 7531;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const pixels = ctx.createImageData(width,height);
  for (let y=0; y<height; y++) {
    for (let x=0; x<width; x++) {
      const elevation = relief(x,y);
      const shade = relief(x+3,y+3) - relief(x-3,y-3);
      const green = Math.min(1,elevation/140);
      const line = elevation > 12 && elevation % 12 < .7 ? -10 : 0;
      const grain = (random()-.5)*9 + Math.sin(x*.22+y*.52)*1.8;
      const i = (y*width+x)*4;
      pixels.data[i] = 223-green*104+shade*3.1+line+grain;
      pixels.data[i+1] = 225-green*67+shade*2.8+line+grain;
      pixels.data[i+2] = 201-green*97+shade*2.5+line+grain;
      pixels.data[i+3] = 255;
    }
  }
  ctx.putImageData(pixels,0,0);

  ctx.lineJoin = 'round';
  const lake = ctx.createLinearGradient(350,185,700,620);
  lake.addColorStop(0,'#699e92');
  lake.addColorStop(.48,'#407e79');
  lake.addColorStop(1,'#58958e');
  ctx.fillStyle = lake;
  ctx.fill(water);
  ctx.save();
  ctx.clip(water);
  for(let i=0;i<3600;i++){
    const x=270+random()*520, y=190+random()*440;
    ctx.fillStyle = i%3 ? 'rgba(218,239,221,.10)' : 'rgba(26,81,78,.09)';
    ctx.fillRect(x,y,2+random()*14,.35+random()*.75);
  }
  ctx.restore();

  if(flat){
    for(const [kind,,,line] of roads){
      ctx.beginPath();
      for(const [x,z] of line) ctx.lineTo(x,z);
      ctx.lineWidth=['main','arterial','split','yang'].includes(kind)?1.8:.55;
      ctx.strokeStyle='#878578';
      ctx.stroke();
    }
    for(const path of [dikeGeometry.sudi]){
      ctx.strokeStyle = '#607753';ctx.lineWidth = 7;ctx.stroke(new Path2D(path));
      ctx.strokeStyle = '#dad2a5';ctx.lineWidth = 4;ctx.stroke(new Path2D(path));
    }
    for (const [, , , x, y] of suBridges) {
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(-.25);
      ctx.fillStyle='#e9e0c3';
      ctx.fillRect(-5,-1.5,10,3);
      ctx.restore();
    }
  }

  ctx.font = '14px serif';
  ctx.fillStyle = '#426149';
  ctx.textAlign='center';
  ctx.fillText('宝 石 山',560,137);
  ctx.fillText('北 高 峰',167,245);
  ctx.fillText('南 高 峰',228,657);
  ctx.fillText('南 屏 山',493,711);
  ctx.fillStyle='#6c735c';
  ctx.font='20px serif';
  ctx.fillText('杭 州 城 区',830,378);
  ctx.font='37px serif';
  ctx.fillStyle='#d5e9d5';
  ctx.fillText('西　湖',615,427);
  ctx.font='10px system-ui';
  ctx.fillText('W E S T   L A K E',620,448);
  return canvas;
}

// Reserve a flat shelf wider than the terrain grid diagonal. No triangle
// intersecting the water should pick up a mountain vertex.
function shoreWeights() {
  const canvas=document.createElement('canvas');
  canvas.width=width;
  canvas.height=height;
  const ctx=canvas.getContext('2d');
  const rim=new Path2D();
  for(const [x,y] of shoreRim) rim.lineTo(x,y);
  rim.closePath();
  ctx.lineJoin='round';
  ctx.fillStyle='white';
  ctx.fillRect(0,0,width,height);
  for(let radius=24;radius>=6;radius--){
    const t=(radius-6)/18;
    const shade=Math.round(255*t*t*(3-2*t));
    ctx.strokeStyle='rgb('+shade+','+shade+','+shade+')';
    ctx.lineWidth=radius*2;
    ctx.stroke(rim);
  }
  ctx.fillStyle='black';
  ctx.lineWidth=12;
  ctx.stroke(water);
  ctx.fill(water);
  return ctx.getImageData(0,0,width,height).data;
}
const shelf=shoreWeights();
export function ground(x,y) {
  // Level the coarse DEM beneath the three connected pools and bridge landings.
  const d=Math.max(Math.abs(x-fishSite.x+2)-13,Math.abs(y-fishSite.z-7)-15);
  const r=Math.hypot(x-peonyHill.x,y-peonyHill.z);
  if(d<=0&&r>=6.7)return 0;
  if (x>425 && x<562 && y>264 && y<646) {
    const center=y<475 ? 445+(y-299)*.24 : y<542 ? 487+(y-472)*.27 : 506+(y-542)*.45;
    if(Math.abs(x-center)<9) return 0;
  }
  const along = (x-638)*.62-(y-168)*.785;
  const across = (x-638)*.785+(y-168)*.62;
  if (along>-130 && along<23 && Math.abs(across)<9) return 0;
  const col=Math.min(width-1,Math.max(0,Math.floor(x)));
  const row=Math.min(height-1,Math.max(0,Math.floor(y)));
  const base=Math.max(0,relief(x,y)-3)*shelf[(row*width+col)*4]/255*Math.max(0,Math.min(1,d/3));
  if(x>480&&x<570&&y>259&&y<315){
    const t=Math.min(1,Math.max(0,(streetDistance(x,y)-7.7)/4));
    return base*t*t*(3-2*t);
  }
  // Level the two temple courts, easing back into Nanping Hill beyond
  // the enclosing walls. Keep paths, planting and camera on the same DEM.
  if(x>584&&x<628&&y>618&&y<658){
    const [u,v]=templeLocal(x,y);
    const t=Math.min(1,Math.max(0,(Math.abs(u)-11)/5,(-v-7)/4,(v-14)/6));
    const level=(jingci.y+Math.min(1.52,Math.max(0,v-5.6)*.55))/.34;
    return level+(base-level)*t*t*(3-2*t);
  }
  const rise=Math.min(1,Math.max(0,(6.7-r)/4.45));
  return base+(peonyHill.height/.34-base)*rise*rise*(3-2*rise);
}
