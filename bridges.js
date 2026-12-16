import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';
import { suBridges } from './data.js';

// Length and rise are visual proportions in scene units, not survey dimensions.
const proportions=[[13,1],[14,1.05],[12,.94],[15,1.12],[12,.9],[14,1.08]];
export const spans=suBridges.map(([id,name,,x,z],index)=>{
  const [length,rise]=proportions[index];
  const yaw=[1.16,1.23,1.34,1.34,1.32,1.34][index];
  const end=sign=>[x+sign*Math.cos(yaw)*length/2,z-sign*Math.sin(yaw)*length/2];
  return {id,name,x,z,yaw,length,rise,south:end(-1),north:end(1)};
});

const bends=[
  [[547.7,635.8],[544.3,626.8]],
  [[525.3,581.5],[518.8,569.5]],
  [[496.2,508.8]],[],[[461.4,363.7]],[],[[439,277]]
];

export function embankments(snow,night){
  const blocks=[],lights=[];
  const granite=snow?'#e6ebeb':'#bfb6a5';
  for(let i=0;i<bends.length;i++){
    const line=[...bends[i]];
    if(i>0) line.unshift(spans[i-1].north);
    if(i<spans.length) line.push(spans[i].south);
    for(let j=1;j<line.length;j++){
      const [x,z]=line[j-1];
      const dx=line[j][0]-x,dz=line[j][1]-z;
      const length=Math.hypot(dx,dz);
      const yaw=Math.atan2(-dz,dx);
      const southEnd=i===0 && j===1;
      const northEnd=i===bends.length-1 && j===line.length-1;
      const slope=southEnd ? 1.27/length : northEnd ? -1.27/length : 0;
      const block=(at,side,y,w,h,d,color)=>[
        x+(dx*at-dz*side)/length,y+slope*at-(southEnd?1.27:0),z+(dz*at+dx*side)/length,
        w*Math.hypot(1,slope),h,d,color,w>.5?Math.atan(slope):0,yaw
      ];
      blocks.push(block(length/2,0,.45,length+.19,1.38,4.8,'#786f62'));
      blocks.push(block(length/2,0,1.16,length+.13,.11,4.7,snow?'#f4f6f5':'#798d51'));
      const tiles=Math.ceil(length/.83);
      const spacing=length/tiles;
      for(let k=0;k<tiles;k++){
        blocks.push(block((k+.5)*spacing,0,1.25,spacing-.012,.14,3.22,granite));
      }
      for(const side of [-1,1]){
        blocks.push(block(length/2,side*2.29,1.21,length+.12,.23,.22,granite));
        for(let at=5;at<length-2;at+=11){
          blocks.push(block(at,side*1.99,1.95,.11,1.62,.11,'#473e33'));
          lights.push(block(at,side*1.99,2.83,.32,.42,.32,night?'#ffdc94':'#ebdeb9'));
          blocks.push(block(at,side*1.99,3.09,.46,.11,.46,'#413e38'));
        }
      }
    }
  }
  return {blocks,lights};
}

export function stonework(){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=512;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#695f51';
  ctx.fillRect(0,0,512,512);
  for(let row=0;row<8;row++){
    for(let col=-1;col<4;col++){
      const value=Math.round(152+16*Math.sin(row*23+col*9));
      ctx.fillStyle='rgb('+value+','+(value-6)+','+(value-17)+')';
      ctx.fillRect(col*128+(row%2)*64+1,row*64+1,126,62);
    }
  }
  const pixels=ctx.getImageData(0,0,512,512);
  for(let i=0;i<pixels.data.length;i+=4){
    const fleck=13*Math.sin(i*87.19)*Math.cos(i*.8721);
    for(let c=0;c<3;c++) pixels.data[i+c]+=fleck;
  }
  ctx.putImageData(pixels,0,0);
  const map=new CanvasTexture(canvas);
  map.wrapS=map.wrapT=RepeatWrapping;
  map.repeat.set(.34,.34);
  map.anisotropy=4;
  map.colorSpace=SRGBColorSpace;
  return map;
}
