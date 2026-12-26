import {BufferGeometry,CatmullRomCurve3,Color,Float32BufferAttribute,Vector3} from 'three';
import {randomStream} from './Groves.js';

// Nose points to +Z. Cross sections follow the back, belly and narrow caudal peduncle.
export function carpGeometry(){
  const pos=[],uv=[],shade=[],indices=[];
  function vertex(x,y,z,u,v,c){
    pos.push(x,y,z);uv.push(u,v);shade.push(...new Color(c));
    return pos.length/3-1;
  }
  function rings(rows,n,tint,skin=false){
    rows.forEach(([z,x,y,w,h],i)=>{
      for(let j=0;j<=n;j++){
        const a=j/n*2*Math.PI,c=Math.cos(a),s=Math.sin(a);
        const p=vertex(x+s*w,y+c*h,z,skin ? .5-z : -1,j/n,typeof tint==='function'?tint(i,c,s):tint);
        if(i&&j)indices.push(p-n-2,p-1,p,p-n-2,p,p-n-1);
      }
    });
  }
  rings([[.477,0,-.012,.012,.012],[.459,0,-.006,.049,.044],[.411,0,.004,.079,.074],
    [.333,0,.007,.103,.101],[.257,0,.014,.112,.119],[.15,0,.019,.116,.129],
    [.035,0,.012,.103,.114],[-.095,0,.005,.08,.094],[-.19,0,0,.049,.061],
    [-.264,0,0,.025,.038],[-.316,0,.004,.019,.035],[-.34,0,0,.003,.022]],20,
    (i,c)=>i===0?'#ffb774':i===3?'#e6cbb3':c<-.35?'#ffdec2':'#fffaf2',true);

  function fin(a,b,c,d,tint){
    const p=pos.length/3;
    for(const q of [a,b,c,d])vertex(...q,-1,0,tint);
    indices.push(p,p+1,p+2,p,p+2,p+3);
  }
  for(const s of [-1,1]){
    for(let j=0;j<2;j++){
      const r=j ? .011 : .018;
      rings(Array.from({length:7},(_,i)=>{
        const a=i*Math.PI/6;
        return [.381+r*Math.cos(a),s*(.079+j*.006),.034+j*.004,r*Math.sin(a),r*Math.sin(a)];
      }),10,j?'#101316':'#ffcf70');
    }
    // Paired barbels, pectoral and pelvic fins.
    rings([[.463,.025*s,-.012,.004,.004],[.429,.073*s,-.04,.004,.003],[.39,.101*s,-.058,.001,.001]],5,'#ffb667');
    for(const [z,x,y] of [[.265,.093,-.035],[.033,.067,-.062]]){
      const point=t=>[s*(x+.117*Math.sin(t*1.53)),y+.015-.055*t,z-.083-.091*t];
      for(let i=0;i<7;i++)fin([s*x,y,z],point(i/7),point((i+1)/7),[s*x,y,z-.028],i%2?'#eda483':'#ffd1b4');
    }
    const fluke=t=>[.022*s*t,s*(.008+.146*t),-.409-.119*t**1.6];
    for(let j=0;j<9;j++)fin([0,0,-.281],fluke(j/9),fluke((j+1)/9),[.01*s,.041*s,-.294],j%2?'#f59571':'#ffca95');
  }
  fin([0,.111,.179],[0,.206,.09],[0,.104,-.155],[0,.051,-.201],'#ffcf95');
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new Float32BufferAttribute(uv,2));
  g.setAttribute('color',new Float32BufferAttribute(shade,3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

// Closed swimming lanes stay within the bays. The northern shoal crosses
// the stone bridge twice, through the wide gap between its two supports.
const lanes=[
  [38,.29,[[-5.2,-.56],[-4.68,-1.72],[-3.17,-2.18],[-1.79,-1.99],[-1.22,-1.25],[-2.88,-.53],[-4.64,-.14]]],
  [23,.21,[[-3.75,-1.25],[-2.41,-2.05],[-.87,-2.21],[.66,-2.11],[1.79,-1.8],[2.01,-1.22],[.32,-1.23],[-1.55,-1.21],[-3.13,-.68]]],
  [19,.29,[[-4.63,-.26],[-6.32,1.14],[-8.17,2.78],[-9.03,4.32],[-10.42,3.67],[-10.29,2.42],[-7.1,.84],[-5.97,-.64]]],
  [26,.42,[[.48,2.14],[-.18,4.92],[-2.08,7.48],[-2.31,9.08],[-.53,9.31],[.91,6.1],[1.13,3.08]]],
  [19,.48,[[-.75,8.1],[1.43,9.05],[2.91,11.58],[1.69,14.79],[.04,16.33],[-1.1,13.16],[-1.88,10.93]]],
  [16,.32,[[-5.13,-.51],[-4.23,-1.33],[-3.37,-1.29],[-2.9,-.94],[-2.43,-.3],[-3.53,.34],[-4.67,.18]]]
];
export function school(){
  const rng=randomStream(760);
  const palette=['#ff3b10','#f5320e','#da240a','#fc5622','#ff9a23','#fa3914','#e42a19','#ff501b','#ffdfb5'];
  return lanes.flatMap(([count,width,points],k)=>{
    const curve=new CatmullRomCurve3(points.map(([x,z])=>new Vector3(x,0,z)),true);
    // Sample a shared arc-length table once, then interpolate without allocations.
    const length=curve.getLength(),path=curve.getSpacedPoints(384);
    return Array.from({length:count},(_,i)=>({
      path,position:new Vector3(),heading:new Vector3(),
      u:(i+.73*rng())/count,rate:(k%2?-1:1)*(.247+rng()*.136)/length,
      size:.317+.24*rng(),side:(rng()-.5)*width*2,phase:rng()*Math.PI*2,
      depth:.058+.177*rng(),tint:palette[Math.floor(rng()*palette.length)]
    }));
  });
}

function swim(fish,t){
  const {position,heading:dir,path}=fish;
  const u=(fish.u+(t+.38*Math.sin(t*1.42+fish.phase))*fish.rate)%1;
  const count=path.length-1;
  const f=(u<0?u+1:u)*count,i=Math.floor(f);
  position.lerpVectors(path[i],path[i+1],f-i);
  dir.subVectors(path[(i+2)%count],path[(i+count-1)%count]).normalize();
  const phase=fish.phase+t*.93;
  const lateral=fish.side+.074*Math.sin(phase);
  position.x+=dir.z*lateral;
  position.z-=dir.x*lateral;
  position.y=-.044-fish.size*.15-fish.depth*(.58+.42*Math.sin(phase*.74));
  if(fish.rate<0)dir.negate();
}

export function advanceSchool(fish,t){
  for(let i=0;i<fish.length;i++){
    const a=fish[i];
    swim(a,t);
    const p=a.position,h=a.heading;
    // Stagger depth where paths cross. The tapered sides need less clearance
    // than the nose and tail, so measure overlap in each fish's own frame.
    for(let j=0;j<i;j++){
      const b=fish[j],q=b.position,dx=p.x-q.x,dz=p.z-q.z;
      const span=(a.size+b.size)*.46;
      if(Math.abs(dx)>span||Math.abs(dz)>span)continue;
      const side=Math.abs(dx*h.z-dz*h.x);
      const cross=Math.abs(h.z*b.heading.x-h.x*b.heading.z);
      const distance=((dx*h.x+dz*h.z)/span)**2+(side/(span*(.315+.51*cross)))**2;
      if(distance<1){
        const drop=Math.max(0,p.y-q.y+.139)*Math.sqrt(1-distance);
        p.y=Math.max(-.45,p.y-drop);
      }
    }
  }
}

export function carpFinish(clock,uniforms){
  return shader=>{
    shader.uniforms.swimTime=clock;
    shader.uniforms.waves=uniforms.waves;
    shader.uniforms.waterTime=uniforms.time;
    shader.vertexShader='uniform sampler2D waves; uniform float waterTime,swimTime; varying vec4 pattern;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float id=float(gl_InstanceID);
      float beat=swimTime*(6.2+fract(id*.137)*3.)+id*2.43;
      float tail=.48-position.z;
      float flex=sin(beat-tail*5.83);
      transformed.x+=(.012+.156*tail*tail)*flex;
      transformed.y+=.161*sin(beat+position.z*3.)*max(0.,abs(position.x)-.105);
      transformed.z+=.059*tail*tail*flex*flex;
      // Refract the deeper fish a little more, using the surface's own wave field.
      vec2 p=(instanceMatrix*vec4(transformed,1.)).xz;
      vec2 ripple=texture2D(waves,p*.063+waterTime*vec2(.005,-.009)).rg-.5;
      transformed.xz+=ripple*(-.46*instanceMatrix[3].y);
      pattern=vec4(uv,id,instanceMatrix[3].y);
    `);
    shader.fragmentShader='varying vec4 pattern;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float u=pattern.x;
      if(u>.0){
        float v=abs(fract(pattern.y+.5)-.5);
        vec2 lattice=vec2(u*36.,v*33.);
        lattice.x+=.5*mod(floor(lattice.y),2.);
        float scale=length(fract(lattice)-.5);
        float glint=smoothstep(.32,.53,scale)*(1.-smoothstep(.014,.052,fwidth(u)));
        float mottling=sin(u*17.+sin(v*18.+pattern.z))+cos(v*15.+u*7.+pattern.z);
        float pearl=smoothstep(.18,.53,mottling)*step(.72,fract(pattern.z*.319));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.883,.692),pearl);
        diffuseColor.rgb*=.96+.14*glint*smoothstep(.12,.27,u);
        diffuseColor.rgb+=vec3(.038,.016,.006)*glint;
      }
    `).replace('#include <opaque_fragment>',`
      float depth=smoothstep(.09,.45,-pattern.w);
      outgoingLight=mix(outgoingLight,vec3(.033,.101,.056)*hemisphereLights[0].skyColor,depth*.67);
      #include <opaque_fragment>
    `);
  };
}
