import {BufferGeometry,CanvasTexture,Color,Float32BufferAttribute,SRGBColorSpace} from 'three';
import {lotusWalks,yudaiSpan} from './scenicRoads.js';
import {plantShoreTree} from './SuTrees.js';

const [[x0,z0],[x1,z1]]=yudaiSpan;
const yaw=Math.atan2(z0-z1,x1-x0);
const cx=(x0+x1)/2,cz=(z0+z1)/2;
export const bridgeCenter=[cx,0,cz];
export const bridgeYaw=yaw;
export function lakePoint(x,z){
  return [cx+Math.cos(yaw)*x+Math.sin(yaw)*z,cz-Math.sin(yaw)*x+Math.cos(yaw)*z];
}
const [eyeX,eyeZ]=lakePoint(-.92,-16);
export const lotusView=[cx,1.72,cz,eyeX-cx,.12,eyeZ-cz,1.235];

// Group straight beams by profile. Both the open stone rails and timber
// footbridges can then share the existing causeway instancing batches.
function beam(items,p,q,width,depth,tint){
  const [x,y,z]=p,[a,b,c]=q,dx=a-x,dz=c-z;
  items.push([(a+x)/2,(b+y)/2,(c+z)/2,width,Math.hypot(dx,b-y,dz)+.005,depth,tint,
    -Math.atan2(Math.hypot(dx,dz),b-y),Math.atan2(-dz,dx)]);
}

export function pondWalk(snow){
  const boxes=[];
  for(const line of lotusWalks){
    const [startX]=line[0];
    const spur=startX===419.89;
    const mitre=i=>{
      if(!line[i-1]||!line[i+1])return 0;
      const [x,z]=line[i],dx=x-line[i-1][0],dz=z-line[i-1][1];
      const u=line[i+1][0]-x,v=line[i+1][1]-z;
      return .3*(dx*v-dz*u)/(Math.hypot(dx,dz)*Math.hypot(u,v)+dx*u+dz*v);
    };
    for(let i=1;i<line.length;i++){
      const [x,z]=line[i-1],[a,b]=line[i],dx=a-x,dz=b-z;
      const len=Math.hypot(dx,dz),angle=Math.atan2(-dz,dx);
      const pt=(t,v,h)=>[x+(dx*t-dz*v)/len,h,z+(dz*t+dx*v)/len];
      const boards=Math.ceil(len/.125);
      const deck=t=>.35-Math.max(0,.31-t*.36)*Number(i===1&&startX===416.98)
        -Math.max(0,.31-(len-t)*.36)*Number(i===line.length-1);
      if(i>1)boxes.push([x,.323,z,.68,.062,.68,snow?'#d6dbdc':'#856c52',0,angle]);
      if(i===1&&startX===425.78){
        for(const dy of [.136,.317])beam(boxes,pt(0,-.3,.35+dy),pt(0,.3,.35+dy),.043,.042,'#685d49');
      }
      for(let j=0;j<boards;j++){
        const t=len*j/boards,u=len*(j+1)/boards;
        const y=deck(t),h=deck(u);
        boxes.push([...pt((t+u)/2,0,(y+h)/2-.029),Math.hypot(u-t,y-h)-.003,.058,.68,
          snow?'#d6dbdc':['#75604a','#7d6951','#81694e'][j%3],Math.atan2(h-y,u-t),angle]);
      }
      for(const sign of [-1,1]){
        // Meet on the angle bisector. The side path opens onto the south rail.
        const side=sign*.3;
        const from=spur&&i===1?.3:sign*mitre(i-1);
        const to=len-sign*mitre(i);
        const opening=sign===1&&x===417.05;
        const runs=opening?[[from,419.57-x],[420.25-x,to]]:[[from,to]];
        for(const [start,end] of runs){
          const n=Math.ceil((end-start)/.92),step=(end-start)/n;
          for(let j=0;j<=n;j++){
            const t=start+step*j,h=deck(t);
            boxes.push([...pt(t,side,(h+.18)*.5),.052,h+.52,.052,'#494437',0,angle]);
            if(j===0)continue;
            for(const dy of [-.075,.136,.317])beam(boxes,pt(t-step,side,deck(t-step)+dy),
              pt(t,side,h+dy),dy<0?.074:.043,dy<0?.084:.042,dy<0?'#483c30':'#685d49');
          }
        }
      }
    }
  }
  return boxes;
}

export function nameBoard(){
  const canvas=document.createElement('canvas');
  canvas.width=640;canvas.height=160;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#203a36';ctx.fillRect(0,0,640,160);
  ctx.lineWidth=6;ctx.strokeStyle='#b99856';ctx.strokeRect(7,7,626,146);
  ctx.fillStyle='#f2d190';ctx.font='bold 125px KaiTi,STKaiti,serif';
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText('虹晴帶玉',320,82);
  const map=new CanvasTexture(canvas);
  map.anisotropy=4;map.colorSpace=SRGBColorSpace;
  return map;
}

export function yudaiBridge(snow){
  const boxes=[],round=[],lights=[],vertices=[],colors=[];
  const tile=snow?'#d5dbdb':'#364044',edge=snow?'#f1f4f2':'#596162';
  const red='#87372a',dark='#4a2e26',rail=snow?'#f5f6f3':'#dbd7c6';
  const stones=['#b1aa97','#a9a697','#beb7a4','#afa895','#b6ae98'];
  const block=(x,y,z,w,h,d,color)=>boxes.push([x,y,z,w,h,d,color]);
  const drum=(x,y,z,r,h,color)=>round.push([x,y,z,r,h,r,color]);
  const bar=(a,b,w,h,c)=>beam(boxes,a,b,w,h,c);
  const deck=1.71;
  // Two independent piers and recessed abutments leave all three waterways open.
  for(const s of [-1,1]){
    for(const [x,w,h] of [[1.133,.62,1.53],[2.94,.94,.98]]){
      block(s*x,h/2-.14,0,w-.05,h+.21,2.1,'#726f62');
      for(let row=0;row<7;row++){
        const dy=h/7;
        for(let col=-1;col<=1;col++){
          block(s*x,(row+.48)*dy,col*.73,w,dy-.009,.723,row<2?'#777767':stones[(row+col+2)%5]);
        }
      }
      block(s*x,.12,0,w+.099,.21,2.26,'#666853');
      block(s*x,h-.07,0,w+.134,.168,2.29,'#a39f91');
    }
    for(let i=0;i<15;i++){
      const t=i/15,x=1.815+t*2.91;
      const top=deck-(i+1)*(deck-.05)/15;
      block(s*(x+.097),top-.085,0,.197,.17,1.72,snow?'#e7e9e4':stones[i%5]);
      if(i>=5)block(s*(x+.097),top/2-.1,0,.196,top+.06,1.62,'#827e72');
    }
    for(const z of [-.829,.829]){
      const side=(t,h)=>[s*(1.815+t*2.91),deck+h-t*(deck-.05),z];
      bar(side(0,-.16),side(1,-.16),.234,.32,'#a19e8f');
      for(const h of [.055,.22,.49])bar(side(0,h),side(1,h),.09,.084,h>.4?rail:'#c5c0ad');
      for(let i=0;i<=6;i++){
        const [x,y]=side(i/6,0);
        block(x,y+.21,z,.095,.7,.11,rail);
        block(x,y+.562,z,.13,.06,.13,rail);
        drum(x,y+.63,z,.058,.078,'#d3cab8');
      }
    }
    // Trees are rooted on the widened ends of the stone embankment.
    for(const z of [-1.15,1.15]){
      block(s*5.55,.028,z,3.95,.32,1.37,'#767761');
      block(s*5.55,.192,z,3.93,.054,1.35,snow?'#e0e7ea':'#52623a');
      for(let i=0;i<10;i++){
        block(s*(3.77+i*.396),.05,z*1.58,.389,.37,.158,stones[i%5]);
      }
    }
  }
  block(0,1.512,0,3.64,.223,2.51,'#9b9480');
  block(0,1.605,0,3.75,.071,2.59,'#beb9a7');
  for(let i=-3;i<=3;i++)for(let j=-2;j<=2;j++)
    block(i*.52,1.673,j*.5,.517,.074,.496,snow?'#e6e9e5':stones[(i+3*j+10)%5]);

  function railing(a,b){
    const n=Math.round(Math.hypot(a[0]-b[0],a[2]-b[2])/.49);
    const pt=(t,h)=>[a[0]+(b[0]-a[0])*t,deck+h,a[2]+(b[2]-a[2])*t];
    for(const h of [.08,.18,.465])bar(pt(0,h),pt(1,h),.114,h===.18?.126:.07,rail);
    for(let j=0;j<=n;j++){
      const p=pt(j/n,.28);
      boxes.push([...p,.09,.56,.09,rail]);
      boxes.push([...pt(j/n,.567),.117,.057,.117,'#cec7b5']);
      round.push([...pt(j/n,.634),.052,.084,.052,rail]);
      if(j===0)continue;
      for(const side of [-1,1]){
        const k=(j-.5+side*.28)/n;
        bar(pt(k,.23),pt(k,.44),.042,.042,rail);
      }
    }
  }
  for(const s of [-1,1]){
    railing([-1.772,0,s*1.2],[1.772,0,s*1.2]);
    for(const k of [-1,1])railing([s*1.772,0,k*1.19],[s*1.772,0,k*.81]);
  }
  // Red columns, stone shoes, tie beams and stepped projecting bracket sets.
  for(const z of [-.93,.93])for(const x of [-1.37,-.54,.54,1.37]){
    drum(x,2.625,z,.069,1.83,red);
    drum(x,1.81,z,.107,.2,'#aba797');
    drum(x,1.936,z,.092,.055,'#c7c1b4');
    for(let j=0;j<3;j++){
      block(x,3.22+j*.093,z,.198+j*.094,.079,.19+j*.14,j===1?'#74432c':dark);
    }
  }
  for(const s of [-1,1]){
    for(const [y,w,c] of [[3.216,.11,red],[3.324,.057,'#bb8250'],[3.435,.144,dark]]){
      block(0,y,.93*s,3.36,w,.143,c);
      block(1.37*s,y,0,.143,w,2.38,c);
    }
    for(let j=-8;j<=8;j++)block(j*.174,3.123,.94*s,.022,.177,.037,dark);
    block(0,3.04,.94*s,2.91,.032,.047,dark);
    for(const k of [-1,1]){
      bar([1.37*s,3.15,.93*k],[1.74*s,3.469,.93*k],.07,.09,dark);
      lights.push([1.46*s,3.085,1.065*k,.081,.186,.081,'#ffce83']);
      for(const y of [2.98,3.19])drum(1.46*s,y,1.065*k,.095,.034,dark);
    }
  }
  block(0,3.875,0,2.44,.59,1.73,'#382f2c');
  for(let i=-7;i<=7;i++)for(const s of [-1,1])
    block(i*.164,3.99,.881*s,.043,.263,.05,'#774337');

  // Each swept hip joins the next at exactly the same eave and ridge.
  // The upper tier transitions from four slopes to a raised gable ridge.
  function roof(base,w,d,rise,upper){
    const point=(side,u,v)=>{
      const k=upper?Math.min(1,v*1.65):v;
      const width=(upper?.95:1.17)*(1-k)+w*k;
      const depth=(upper?0:.8)*(1-v)+d*v;
      const y=base+rise*(1-v)**1.65+.275*v**3*u**6;
      return [[u*width,y,depth],[width,y,-u*depth],[-u*width,y,-depth],[-width,y,u*depth]][side];
    };
    const tileColor=new Color(tile);
    function triangle(a,b,c){
      vertices.push(...a,...b,...c);
      for(let j=0;j<3;j++)colors.push(tileColor.r,tileColor.g,tileColor.b);
    }
    for(let side=0;side<4;side++){
      const n=side%2?20:28;
      for(let i=0;i<n;i++){
        const u=2*i/n-1,f=u+2/n;
        for(let j=0;j<8;j++){
          const v=j/8,t=(j+1)/8;
          const a=point(side,u,v),b=point(side,f,v),c=point(side,f,t),e=point(side,u,t);
          triangle(a,c,b);triangle(a,e,c);
          const r=i===0?.058:.022;
          beam(round,a,e,r,r,edge);
          if(!i){
            a[1]+=.072;e[1]+=.072;bar(a,e,.084,.091,edge);
          }
        }
        const a=point(side,u,1),b=point(side,f,1);
        bar(a,b,.081,.068,tile);
        a[1]-=.074;b[1]-=.074;bar(a,b,.068,.105,dark);
        const tail=point(side,u,.69);tail[1]-=.127;
        bar(tail,a,.046,.057,'#775038');
      }
      let tip=point(side,1,1);tip[1]+=.06;
      for(let i=0;i<5;i++){
        const next=[tip[0]*1.017,tip[1]+.018+.013*i,tip[2]*1.017];
        bar(tip,next,.107-i*.014,.096-i*.01,edge);tip=next;
      }
    }
  }
  roof(3.49,2.09,1.67,.452,false);
  roof(4.17,1.743,1.31,.824,true);
  block(0,5.025,0,2.09,.115,.15,edge);
  for(const s of [-1,1])bar([s*.914,5.04,0],[s*1.12,5.19,0],.107,.133,edge);
  const roofs=new BufferGeometry();
  roofs.setAttribute('position',new Float32BufferAttribute(vertices,3));
  roofs.setAttribute('color',new Float32BufferAttribute(colors,3));
  roofs.computeVertexNormals();
  return {boxes,round,roofs,lights};
}

export function pondTrees(season){
  const groups={limbs:[],veil:[],lance:[],broad:[],blossom:[]};
  for(const [x,z,kind] of [[-4.87,-1.17,0],[-6.8,-1.3,3],[-6.55,1.21,0],
    [4.36,-1.1,1],[5.94,-1.19,0],[7.24,1.39,0]]){
    plantShoreTree(groups,season,x,z,0,Math.sign(z),kind,.183);
  }
  return groups;
}

// Mix low foliage, hanging sprays and higher crowns on the bridge landings.
export function yudaiGrove(){
  const trees=[];
  let seed=4712;
  const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(const side of [-1,1]){
    for(let i=0;i<58;i++){
      const [x,z]=lakePoint(side*(3.81+3.61*rng()),(i%2?1:-1)*(.83+rng()*.89));
      const h=.43+rng()**2*1.58;
      trees.push({x,z,y:.048,height:h,width:h*.87+.71,species:rng(),seed:rng(),shrub:true});
    }
    for(let j=0;j<7;j++){
      const [x,z]=lakePoint(side*(4.44+j*.49),1.19);
      trees.push({x,z,y:.15,height:4.71+rng()*2.24,width:4.78+rng()*1.34,
        species:.19+rng()*.54,seed:rng()});
    }
  }
  return trees;
}
