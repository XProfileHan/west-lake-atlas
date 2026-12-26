import {BufferGeometry,Color,Float32BufferAttribute,Vector3} from 'three';
import {randomStream} from './Groves.js';
import {belfry} from './data.js';

const pi=Math.PI,red='#873d31',lacquer='#5b2a21',dark='#391c18',teal='#23504c',gold='#c79955';
const stone='#b4aaa0',slate='#635e56',earth='#daa042',bronze='#48493c';
const {x:bx,z:bz}=belfry;

// Dimensions in local coordinates. +Z climbs Nanping Hill, +X faces east.
export function templeModel(snow){
  const boxes=[],round=[],lit=[],foliage=[],vertices=[],colors=[],rng=randomStream(923);
  const tile=snow?'#e7e9ea':'#434348',cap=snow?'#f5f4ed':'#676767';
  const bar=(x,y,z,w,h,d,c,a=0)=>boxes.push([x,y,z,w,h,d,c,0,-a]);
  const post=(x,y,z,r,h,c)=>round.push([x,y,z,r,h,r,c]);
  const light=(x,y,z,w,h,d,a=0)=>lit.push([x,y,z,w,h,d,'#ffe2ab',0,-a]);
  function beam(p,q,w,h,c){
    const v=new Vector3(...q).sub(new Vector3(...p));
    boxes.push([p[0]+v.x/2,p[1]+v.y/2,p[2]+v.z/2,w,v.length()+.004,h,c,
      -Math.atan2(Math.hypot(v.x,v.z),v.y),Math.atan2(-v.z,v.x)]);
  }
  function quad(a,b,c,d,tint){
    vertices.push(...a,...b,...c,...a,...c,...d);
    const color=new Color(tint);
    for(let i=0;i<6;i++)colors.push(...color);
  }
  // Horizontal bays along the four faces, starting at the north entrance.
  function sides(x,z,w,d,fn){
    for(let i=0;i<4;i++){
      const a=i*pi/2,c=Math.cos(a),s=Math.sin(a),radius=(i%2?w:d)/2;
      const p=(t,y,out=0)=>[x+t*c+(radius+out)*s,y,z+t*s-(radius+out)*c];
      fn(p,i%2?d:w,a,i);
    }
  }
  function roof(x,y,z,w,d,h,inner=0,ochre=false,detail=true){
    const ridge=w*.258;
    const cover=snow?tile:ochre?'#935e36':tile;
    const roll=snow?cap:ochre?'#bc8340':cap;
    const rise=Math.min(.42,h*.37+.079);
    sides(x,z,w,d,(edge,len,a,i)=>{
      const n=Math.ceil(len/(detail?.113:.19));
      const point=(u,v,dy=0)=>{
        const t=(u-.5)*len;
        const base=edge(t,y);
        // Raised corners and a concave tile run meet at the hip ridges.
        const r=inner||0;
        const head=inner?[x+(base[0]-x)*r,z+(base[2]-z)*r]:
          w>=d?[x+ridge*[2*u-1,1,1-2*u,-1][i],z]:[x,z+d*.288*[-1,2*u-1,1,1-2*u][i]];
        const lift=h*(.23*v+.77*v*v)+rise*(2*u-1)**6*(1-v)**2;
        return [base[0]+(head[0]-base[0])*v,y+lift+dy,base[2]+(head[1]-base[2])*v];
      };
      for(let j=0;j<n;j++){
        const u=j/n,t=(j+1)/n;
        for(let k=0;k<5;k++){
          const v=k/5,f=(k+1)/5,A=point(u,v),B=point(t,v),C=point(t,f),D=point(u,f);
          quad(A,B,C,D,cover);
          beam(A,D,j===0?.104:.035,j===0?.106:.039,roll);
        }
        beam(point(u,0,-.06),point(t,0,-.06),.097,.09,dark);
        if(detail){
          beam(point(u,0,-.11),point(u,.44,-.13),.061,.061,lacquer);
          beam(point(u,.052,-.145),point(t,.052,-.145),.067,.051,teal);
          beam(point(u,.026,-.073),point(t,.026,-.073),.04,.035,gold);
        }
      }
      const corner=point(0,0),tip=[corner[0]+.17*Math.sign(corner[0]-x),corner[1]+.175,corner[2]+.17*Math.sign(corner[2]-z)];
      beam(corner,tip,.084,.073,roll);
      if(detail){
        for(let j=1;j<=3;j++){
          const q=point(0,j*.075,.081);
          post(...q,.038,.112,roll);
        }
        post(corner[0],corner[1]-.17,corner[2],.012,.27,dark);
        post(corner[0],corner[1]-.323,corner[2],.052,.085,gold);
      }
    });
    if(!inner&&w<d){
      bar(x,y+h+.08,z,.156,.18,d*.61,roll);
    }else if(!inner){
      bar(x,y+h+.06,z,ridge*2+.22,.154,.158,roll);
      bar(x,y+h+.14,z,ridge*2+.3,.053,.18,cover);
      for(const s of [-1,1]){
        beam([x+s*ridge,y+h,z],[x+s*(ridge+.18),y+h+.32,z],.115,.175,roll);
        bar(x+s*(ridge+.1),y+h+.185,z,.17,.184,.178,roll);
      }
    }
  }
  function brackets(x,z,w,d,y,count){
    sides(x,z,w,d,(p,len,a)=>{
      bar(...p(0,y-.22),len,.23,.18,lacquer,a);
      bar(...p(0,y-.138,.075),len,.075,.112,teal,a);
      bar(...p(0,y-.095,.14),len,.026,.034,gold,a);
      for(let j=0;j<=count;j++){
        const t=(j/count-.5)*len;
        for(let k=0;k<3;k++){
          const h=y-.32+k*.098;
          bar(...p(t,h,.13*k),.18+k*.118,.084,.31+k*.102,k===1?teal:red,a);
          bar(...p(t,h,.166+k*.18),.093,.077,.072,k===1?gold:lacquer,a);
        }
      }
    });
  }
  function lantern(x,y,z,s=1){
    post(x,y+.265*s,z,.016*s,.254*s,dark);
    post(x,y,z,.118*s,.335*s,red);
    for(let i=0;i<10;i++){
      const a=i*pi/5;
      light(x+Math.sin(a)*.117*s,y,z+Math.cos(a)*.117*s,.063*s,.285*s,.014*s,-a);
    }
    for(const side of [-1,1])post(x,y+side*.18*s,z,.097*s,.056*s,gold);
    post(x,y-.306*s,z,.018*s,.21*s,red);
  }
  function rails(p,len,a,base,c,stonework=false){
    const n=Math.ceil(len/.63);
    for(let i=0;i<=n;i++){
      const t=(i/n-.5)*len;
      bar(...p(t,base+.206),.073,.412,.073,c,a);
      bar(...p(t,base+.416),.099,.068,.099,stonework?c:gold,a);
      if(i===n)break;
      for(let j=1;j<4;j++)bar(...p(t+len/n*j/4,base+.193),.029,.226,.04,c,a);
    }
    for(const h of [.086,.307,.37])bar(...p(0,base+h),len,.048,.063,c,a);
  }
  function steps(x,z,y,h,width,n,run){
    for(let i=0;i<n;i++){
      const level=h*(i+1)/n;
      bar(x,y+level/2,z+(i+.5)*run,width,level,run-.003,stone);
      bar(x,y+level-.024,z+i*run,width,.04,.02,slate);
    }
    for(const s of [-1,1]){
      const xx=x+s*width*.51;
      beam([xx,y+.034,z],[xx,y+h+.034,z+n*run],.206,.158,stone);
      for(let j=0;j<=n;j+=2){
        post(xx,y+h*j/n+.21,z+j*run,.052,.43,stone);
        post(xx,y+h*j/n+.463,z+j*run,.071,.066,stone);
      }
      beam([xx,y+.39,z],[xx,y+h+.39,z+n*run],.062,.062,stone);
    }
  }
  function screens(p,len,a,y,h,n){
    bar(...p(0,y+h*.5),len,h,.08,dark,a);
    const dx=len/n;
    for(let j=0;j<n;j++){
      const t=dx*(j+.5)-len/2;
      const glass=[.85,.48,.61,.72,.48,.65][j%6];
      lit.push([...p(t,y+h*.59,.052),dx-.052,h*.60,.018,new Color('#ffbd77').multiplyScalar(glass),0,-a]);
      bar(...p(t,y+h*.149,.045),dx-.022,h*.27,.086,lacquer,a);
      for(const f of [-.5,-.16,.16])bar(...p(t+dx*f,y+h*.599,.077),.025,h*.64,.041,red,a);
    }
    for(const f of [.285,.46,.753,.9])bar(...p(0,y+h*f,.084),len,.027,.044,red,a);
  }
  function tower(x,z){
    for(let i=0;i<3;i++)bar(x,.071+i*.119,z,4.44-.185*i,.135,4.44-.185*i,stone);
    bar(x,1.33,z,3.67,1.952,3.67,earth);
    sides(x,z,3.73,3.73,(p,len,a,i)=>{
      for(const t of [-1.84,-.82,.82]){
        post(...p(t,1.39),.091,2.12,red);
        post(...p(t,.46),.123,.19,slate);
      }
      screens(p,1.49,a,.37,1.73,6);
      for(const s of [-1,1]){
        // Round stone tracery windows inset into the yellow plaster.
        const circle=t=>p(1.313*s+.324*Math.cos(t),1.39+.324*Math.sin(t),.034);
        for(let j=0;j<32;j++){
          const t=j*pi/16,q=circle(t),r=circle(t+pi/16);
          beam(q,r,.059,.062,stone);
          quad(p(s*1.313,1.39,.021),q,r,p(s*1.313,1.39,.021),slate);
          if(j%2===0)beam(p(s*1.313,1.39,.047),q,.019,.018,stone);
        }
      }
      if(i<2)for(const t of [-1.48,1.48])lantern(...p(t,1.91,.266),.87);
    });
    brackets(x,z,3.74,3.74,2.43,7);
    roof(x,2.44,z,5.31,5.31,.63,.54);
    for(const [y,w] of [[2.99,3.71],[5.98,3.37]]){
      bar(x,y,z,w,.172,w,lacquer);
      bar(x,y+.076,z,w+.04,.045,w+.04,'#af8155');
      sides(x,z,w-.12,w-.12,(p,len,a)=>rails(p,len,a,y+.1,red));
    }
    // Recessed open ringing chamber with red columns and a dark coffered ceiling.
    bar(x,5.43,z,3.35,.154,3.35,dark);
    bar(x,5.42,z-1.71,.153,.152,1.355,lacquer);
    for(const s of [-1,1])for(const t of [-1,1]){
      post(x+s*1.39,4.31,z+t*1.39,.111,2.57,red);
      for(const y of [3.14,5.1])post(x+s*1.39,y,z+t*1.39,.137,.116,gold);
    }
    for(const s of [-1,1]){
      bar(x+s*.47,5.29,z,.192,.204,3.44,lacquer);
      bar(x,5.21,z+s*.53,3.41,.136,.152,red);
      lantern(x+1.73,4.98,z+s*1.71,.94);
      lantern(x-1.73,4.98,z+s*1.71,.94);
    }
    brackets(x,z,3.11,3.11,5.52,6);
    roof(x,5.5,z,4.94,4.94,.647,.53);
    sides(x,z,2.68,2.68,(p,len,a)=>{
      screens(p,len,a,6.05,1.11,11);
      for(const t of [-1.34,0,1.34])post(...p(t,6.581,.091),.07,1.185,red);
    });
    brackets(x,z,2.89,2.89,7.19,6);
    roof(x,7.16,z,4.72,4.49,1.12);
  }
  tower(bx,bz);

  // Main hall and the broad stone stairs up to the second terrace.
  bar(0,.85,9.1,19.6,1.84,7.25,slate);
  bar(0,1.785,9.1,19.73,.139,7.34,stone);
  steps(0,2.45,.066,1.78,4.18,16,.193);
  for(const s of [-1,1]){
    const p=(t,y)=>[s*5.86+t,y,5.57];
    rails(p,7.29,0,1.857,stone,true);
  }
  bar(0,2.07,9.51,11.01,.47,5.5,stone);
  bar(0,3.78,9.64,9.52,2.97,4.44,red);
  const facade=(t,y,o=0)=>[t,y,7.374-o];
  screens(facade,9.32,0,2.337,2.28,36);
  for(let j=-4;j<=4;j++){
    const x=j*1.241;
    post(x,3.773,6.98,.129,2.98,red);
    post(x,2.49,6.98,.185,.33,stone);
    if(j<4&&Math.abs(x+.62)>1.5)lantern(x+.62,4.56,6.73,1.22);
  }
  steps(0,5.9,1.85,.466,5,4,.221);
  brackets(0,9.43,10.11,4.88,5.18,16);
  roof(0,5.19,9.44,12.66,6.84,1.03,.68,true,false);
  sides(0,9.43,8.62,4.53,(p,len,a)=>screens(p,len,a,6.061,1.08,Math.ceil(len/.36)));
  brackets(0,9.43,8.88,4.64,7.11,16);
  roof(0,7.12,9.43,11.41,6.38,1.46,0,true,false);

  // Open gateway, ochre enclosure and side cloister, leaving the mapped
  // entrance path clear. The stone apron conceals the terrain transition.
  bar(0,-.31,.19,20.9,.74,13.88,slate);
  for(const s of [-1,1]){
    bar(s*6.98,.85,-5.58,6.42,1.63,.284,earth);
    bar(s*9.98,.85,0,.34,1.65,11.43,earth);
    bar(s*6.98,1.72,-5.58,6.73,.15,.61,tile);
    bar(s*9.98,1.72,0,.59,.16,11.67,tile);
    bar(s*2.45,1.29,-5.62,2.72,2.5,1.53,earth);
    for(const sign of [-1,1]){
      const p=(t,y,o=0)=>[s*2.47+t,y,-5.62+sign*(o+.79)];
      screens(p,1.39,0,.22,1.98,6);
      lantern(s*.985,1.97,-5.62+sign*1.046);
      for(const t of [1.13,2.14,3.77])post(s*t,1.305,-5.62+sign*.945,.102,2.51,red);
    }
  }
  brackets(0,-5.62,7.57,1.93,2.64,12);
  roof(0,2.62,-5.62,9.18,3.33,.979);
  for(const s of [-1,1]){
    const x=s*8.25;
    bar(x,2.825,9.45,2.4,2.05,5.77,earth);
    screens((t,y,o=0)=>[x+t,y,6.551-o],1.76,0,2.04,1.57,7);
    for(const side of [-1,1])post(x+side*1.08,2.901,6.419,.091,2.19,lacquer);
    roof(x,3.86,9.45,3.26,6.9,.72,0,false,false);
  }
  bar(8.17,1.34,.41,2.32,2.57,7.97,earth);
  for(let j=0;j<7;j++){
    const z=-3.41+j*1.266;
    post(6.58,1.31,z,.089,2.48,red);
    if(j!==6)lantern(6.49,1.99,z+.63);
  }
  roof(8,2.49,.41,3.9,9.54,.81,0,false,false);
  // Bronze incense burner at the foot of the stairs.
  for(const [y,r,h,c] of [[.18,1,.23,stone],[.32,.76,.081,stone],[.83,.542,.23,bronze],[.991,.655,.084,gold],
    [1.048,.694,.06,bronze],[1.595,.668,.06,bronze],[2.052,.126,.16,gold],[2.222,.066,.23,bronze]]){
    post(0,y,1.18,r,h,c);
  }
  for(let i=0;i<6;i++){
    const a=i*pi/3,x=.428*Math.cos(a),z=1.18+.428*Math.sin(a);
    post(x,.55,z,.068,.46,bronze);
    post(x,1.323,z,.04,.559,bronze);
  }
  roof(0,1.625,1.18,1.498,1.498,.37,0,false,false);
  for(const s of [-1,1])for(const z of [-3.54,4.33]){
    const x=s*3.1;
    bar(x,.20,z,.53,.29,.53,slate);
    post(x,.65,z,.11,.77,stone);
    bar(x,1.04,z,.437,.095,.437,stone);
    light(x,1.26,z,.279,.353,.279);
    for(const a of [-1,1])for(const b of [-1,1])bar(x+a*.144,1.263,z+b*.144,.033,.384,.033,slate);
    for(let i=0;i<4;i++)bar(x,1.48+.056*i,z,.583-.104*i,.067,.583-.104*i,stone);
    post(x,1.762,z,.071,.147,slate);
  }
  // Evergreen cypresses bordering the court leave the sightline to the bell open.
  for(const [x,z,h] of [[-9,-3.63,5.16],[-8.99,3.93,6.68],[-3.53,4.833,3.96],[5.56,4.78,4.5],[5.64,-3.59,3.57]]){
    post(x,.133,z,.726,.164,slate);
    post(x,.216,z,.591,.074,'#474735');
    post(x,h*.36,z,.126,h*.7,'#513320');
    for(let i=0;i<168;i++){
      const f=rng(),a=rng()*pi*2,r=(.37+.41*rng())*(1-f)**.7;
      const size=.68*(1-f)+.21;
      foliage.push([x+r*Math.cos(a),.68+f*(h-.6),z+r*Math.sin(a),size,1.12*size+.54,size,
        snow&&rng()<.32?'#c5d6d7':rng()<.5?'#244632':'#3e5835',rng()-.5,a]);
    }
    for(let i=0;i<32;i++){
      const a=i*2.4,r=rng()*.46;
      foliage.push([x+r*Math.cos(a),.43,z+r*Math.sin(a),.515,.562,.53,snow?'#e2e5e6':'#547335',0,a]);
    }
  }
  const surface=new BufferGeometry();
  surface.setAttribute('position',new Float32BufferAttribute(vertices,3));
  surface.setAttribute('color',new Float32BufferAttribute(colors,3));
  surface.computeVertexNormals();
  return {surface,boxes,round,lit,foliage};
}
