import React,{useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import {BufferGeometry,Color,Float32BufferAttribute} from 'three';
import {perch} from './WillowShore.js';

// Longitudinal cross sections run from the beak towards the tail.
// Parts that move independently are batched into separate indexed meshes.
function plumage(){
  const positions=[],colors=[],indices=[];
  function shape(rings,tint,n=16){
    const start=positions.length/3;
    rings.forEach(([z,x,y,w,h],j)=>{
      for(let i=0;i<n;i++){
        const a=i*Math.PI*2/n,s=Math.sin(a),c=Math.cos(a);
        positions.push(x+w*c,y+h*s,z);
        const color=new Color(typeof tint==='function'?tint(j,c,s):tint);
        color.multiplyScalar(.88+.12*s);
        colors.push(...color);
        if(!j)continue;
        const p=start+j*n+i,q=start+j*n+(i+1)%n;
        indices.push(p-n,q-n,p,p,q-n,q);
      }
    });
  }
  function oval(x,y,z,w,h,d,tint){
    shape(Array.from({length:21},(_,i)=>{
      const a=Math.PI*i/20,r=Math.sin(a);
      return [z-d*Math.cos(a),x,y,w*r,h*r];
    }),tint,24);
  }
  function finish(){
    const g=new BufferGeometry();
    g.setAttribute('position',new Float32BufferAttribute(positions,3));
    g.setAttribute('color',new Float32BufferAttribute(colors,3));
    g.setIndex(indices);g.computeVertexNormals();
    return g;
  }
  return {shape,oval,finish};
}

function buildOriole(){
  const body=plumage(),head=plumage(),bill=plumage(),tail=plumage();
  const black='#202126',ink='#323239',gold='#ffca16';
  body.shape([[-.235,0,.338,.003,.005],[-.213,0,.338,.06,.074],[-.186,0,.321,.096,.117],
    [-.136,0,.301,.128,.149],[-.101,0,.291,.139,.155],[-.061,0,.277,.144,.15],
    [.022,0,.266,.137,.127],[.12,0,.244,.116,.094],[.22,0,.205,.067,.049],[.293,0,.184,.003,.002]],
    (j,c,s)=>new Color(gold).lerp(new Color('#fff386'),Math.max(0,-s)**2).lerp(new Color('#d1940a'),Math.max(0,s)),32);
  for(const side of [-1,1]){
    // Folded flight feathers, golden wing coverts and narrow primary tips.
    body.shape([[-.098,.107*side,.317,0,0],[-.04,.129*side,.307,.031,.076],
      [.035,.126*side,.292,.041,.086],[.161,.096*side,.259,.036,.069],
      [.297,.045*side,.193,.015,.021],[.351,.031*side,.17,0,0]],black);
    for(let j=0;j<7;j++){
      const z=.172+j*.022;
      body.shape([[-.046,side*.143,.353-j*.014,0,0],[.042,side*.172,.34-j*.015,.011,.019],
        [.13,side*.151,.313-j*.016,.009,.014],[z,side*(.13-j*.011),.287-j*.018,.007,.011],
        [z+.034,side*(.104-j*.009),.268-j*.018,0,0]],
        (k,c,s)=>k>2&&j<3?'#e4bb36':s>.6?'#565355':j%2?ink:'#272932',10);
    }
    body.shape([[-.115,.094*side,.321,0,0],[-.069,.126*side,.319,.026,.052],
      [-.021,.149*side,.321,.021,.058],[.041,.173*side,.314,.012,.042],[.081,.169*side,.303,.005,.016],
      [.09,.163*side,.299,0,0]],'#edaf0a');
    for(let j=0;j<6;j++)body.shape([[-.036,.151*side,.36-j*.015,0,0],
      [.033,.181*side,.353-j*.015,.006,.012],[.081,.172*side,.333-j*.012,.006,.009],
      [.099-.0028*j,.17*side,.323-j*.012,0,0]],j%2?gold:'#f0bc18',9);
    tail.shape([[0,side*.023,0,.04,.022],[.25,side*.037,-.103,.046,.018],
      [.317,side*.039,-.133,.04,.013],[.343,side*.032,-.142,0,0]],j=>j>=2?gold:ink);
    // Legs, feet and toes straddle the branch.
    for(let j=-1;j<=1;j++){
      const x=side*.059;
      body.shape([[-.062,x+.022*j,.012,0,0],[-.058,x+.019*j,.036,.004,.006],
        [-.039,x+.014*j,.054,.006,.006],[-.012,x,.063,.008,.008],
        [.032,x+.004*j,.049,.006,.008],[.052,x,.021,0,0]],k=>k<2?'#34271c':'#83684d',8);
    }
    body.shape([[-.016,side*.059,.06,.01,.012],[.021,side*.062,.119,.012,.02],
      [.038,side*.062,.158,.014,.026]],'#715947',10);
  }
  head.oval(0,0,0,.11,.114,.139,(j,c,s)=>s<-.39?'#ffcf29':gold);
  for(const s of [-1,1]){
    head.shape([[-.134,.032*s,.014,.002,.003],[-.1,.076*s,.019,.015,.019],
      [-.054,.103*s,.02,.012,.022],[.016,.102*s,.02,.013,.022],
      [.083,.084*s,.013,.012,.027],[.131,.035*s,.012,.022,.034],[.142,0,.01,.01,.01]],black);
    head.oval(s*.109,.024,-.045,.014,.02,.021,'#9b3b17');
    head.oval(s*.119,.024,-.045,.007,.014,.014,'#111010');
    head.oval(s*.125,.03,-.051,.003,.005,.005,'#fff9d4');
  }
  head.shape([[-.269,0,-.014,0,0],[-.223,0,.001,.019,.012],[-.16,0,.006,.032,.021],[-.117,0,.005,.041,.025]],
    (j,c,s)=>s<-.23?'#8c3021':'#ef7949');
  bill.shape([[-.139,0,.001,0,0],[-.084,0,-.005,.019,.009],[0,0,0,.036,.017]],'#dd6741');
  return {body:body.finish(),head:head.finish(),tail:tail.finish(),bill:bill.finish()};
}

// Grain follows the sweep of the feathers in each moving part's own frame.
function featherFinish(shader){
  shader.vertexShader='varying vec3 feather;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    feather=position;
  `);
  shader.fragmentShader='varying vec3 feather;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    float sweep=feather.y+.43*feather.z-.38*abs(feather.x);
    vec2 p=vec2(feather.z*73.,sweep*456.+.7*sin(51.*feather.z+9.*feather.y));
    float grain=fract(52.982*fract(dot(floor(p),vec2(.06711,.00584))));
    float detail=1.-smoothstep(1.,3.,fwidth(p.y));
    diffuseColor.rgb*=1.+detail*(grain-.5)*.29;
    diffuseColor.rgb+=vec3(.025,.022,.013)*(1.-abs(normalize(vNormal).z));
  `);
}

// Windows of the three foreground calls in willow-orioles.mp3.
const calls=[[1.49,2.54],[7.87,8.93],[17.53,18.54]];
export function Oriole({birdsong}){
  const head=useRef(),bill=useRef(),tail=useRef(),age=useRef(0);
  const model=useMemo(buildOriole,[]);
  useEffect(()=>()=>Object.values(model).forEach(g=>g.dispose()),[model]);
  useFrame((_,delta)=>{
    age.current+=Math.min(delta,.08);
    const track=birdsong.current,t=age.current;
    const at=track?.currentTime??0;
    const call=!track?.paused&&calls.find(([a,b])=>at>=a&&at<=b);
    const song=call?Math.sin((at-call[0])*16)**2:0;
    head.current.rotation.set((call ? .19 : .012)+.039*Math.sin(t*2.51),.17+.26*Math.sin(t*.94)+.12*Math.sin(t*3.7),.05*Math.cos(t*2));
    bill.current.rotation.x=-.28*song;
    tail.current.rotation.x=.056*Math.sin(t*2.31)-.089*song;
  });
  const part=geometry=><mesh geometry={geometry}><meshStandardMaterial vertexColors onBeforeCompile={featherFinish} roughness={.78} side={2}/></mesh>;
  return <group position={perch} rotation-y={-.626} name="黄莺">
    {part(model.body)}
    <group ref={tail} position={[0,.226,.166]}>{part(model.tail)}</group>
    <group ref={head} position={[0,.398,-.148]}>
      {part(model.head)}
      <group ref={bill} position={[0,-.017,-.122]}>{part(model.bill)}</group>
    </group>
  </group>;
}
