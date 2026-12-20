import React,{useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import {BoxGeometry,BufferGeometry,CatmullRomCurve3,Color,DoubleSide,Float32BufferAttribute,SphereGeometry,TubeGeometry,Vector3} from 'three';

// Manually registered to the three dashed traces on the supplied map.
// The points run from the mainland towards separate landings on Xiaoyingzhou.
function route(points){
  const path=new CatmullRomCurve3(points.map(([x,z])=>new Vector3(x,0,z)));
  path.arcLengthDivisions=1000;
  return path;
}
const fleet=[
  ['荃桡号',route([[543,585],[542,574],[537,549],[534,514],[533,498],[532,495]]),.37],
  ['玉津舫',route([[525,311],[530,318],[529,339],[535,362],[536,379],[541,422],[542,442],[543,451]]),.53],
  ['宝石舫',route([[691,163],[686,164],[677,170],[671,181],[641,290],[611,398],[604,424],[596,443],[588,455],[585,462]]),.24]
];
const box=new BoxGeometry(),ball=new SphereGeometry(1,12,8);
const vector=p=>new Vector3(...p);

// Bake the hull, curved eaves, latticework and figurehead into one draw per boat.
function vessel(id){
  const positions=[],colors=[],emission=[],indices=[];
  const gold='#ce8f32',wood=id===1?'#512e24':'#852e19',edge='#ffca61';
  const tile=['#bd6b12','#594337','#20504c'][id];
  const glass='#284146',lamp='#df4622';
  function vertex(x,y,z,c,glow=0){
    positions.push(x,y,z);
    colors.push(c.r,c.g,c.b);
    emission.push(glow);
  }
  function add(g,tint,x=0,y=0,z=0,w=1,h=1,d=1){
    const c=new Color(tint),a=g.attributes.position,start=positions.length/3;
    const glow=tint===lamp ? 1.25 : tint===glass ? .8 : 0;
    for(let i=0;i<a.count;i++)vertex(x+w*a.getX(i),y+h*a.getY(i),z+d*a.getZ(i),c,glow);
    for(const i of g.index.array)indices.push(start+i);
  }
  const block=(...args)=>add(box,...args);
  const oval=(...args)=>add(ball,...args);
  function pipe(color,r,...points){
    const g=new TubeGeometry(new CatmullRomCurve3(points.map(vector)),points.length*3,r,6);
    add(g,color);
    g.dispose();
  }
  function skin(n,m,point,tint){
    const c=new Color(tint);
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      const a=positions.length/3,b=a+m+1;
      vertex(...point(i/n,j/m),c);
      if(i<n&&j<m)indices.push(a,b,b+1,a,b+1,a+1);
    }
  }
  for(const s of [-1,1]){
    const rim=(u,v)=>{
      const t=u*2-1;
      return [t*(3.35+.4*v),-.23+v*(.78+.29*t**6),s*(.72+.31*v)*(1-.89*t**6)];
    };
    skin(40,5,rim,'#48231c');
    skin(40,1,(u,v)=>{const [x,y,z]=rim(u,1);return [x,y,z*v]},'#9e6135');
    for(const v of [.59,.95])pipe(gold,.036,...Array.from({length:15},(_,i)=>rim(i/14,v)));
    for(let i=-10;i<=10;i++)block(gold,i*.29,.73,s*.96,.032,.36,.032);
    for(const y of [.68,.9])block(wood,0,y,s*.96,5.87,.046,.045);
    for(const x of [-3.35,3.35])block(wood,x,.39,0,.08,.78,.25);
  }
  function pavilion(x,y,w,d,h){
    block(glass,x,y+h/2,0,w,h,d);
    for(const s of [-1,1]){
      for(const f of [.06,.27,.81,.96])block(gold,x,y+f*h,s*d*.51,w,.028,.04);
      const count=Math.ceil(w/.43);
      for(let i=0;i<=count;i++){
        const px=x-w/2+w*i/count;
        block(wood,px,y+h/2,s*d*.52,.067,h,.077);
        if(i<count)oval(lamp,px+.17,y+h-.1,s*(d/2+.125),.057,.092,.057);
      }
      for(let j=-2;j<=2;j++)block(wood,x+s*w*.502,y+h/2,j*d/4,.052,h,.05);
    }
    const roof=(u,v)=>{
      const a=u*2-1,b=Math.abs(v);
      return [x+a*(w/2+.22-.23*(1-b)),y+h+.32*(1-b)**2+.2*a**6*b**2,v*(d/2+.23)];
    };
    for(const s of [-1,1]){
      skin(32,9,(u,v)=>roof(u,s*v),tile);
      pipe(edge,.029,...Array.from({length:13},(_,i)=>roof(i/12,s)));
      for(let i=0;i<=24;i++)pipe(i%6?tile:gold,.017,roof(i/24,0),roof(i/24,s*.5),roof(i/24,s));
    }
    pipe(gold,.052,roof(0,0),roof(1,0));
  }
  pavilion(0,.56,5.15,1.45,.87);
  if(id===0){
    for(const x of [-1.46,1.46])pavilion(x,1.67,1.6,1.13,.62);
    // Swept, tapered carving profiles for the dragon's jaws, antlers and fins.
    function carving(color,radii,...points){
      const g=new TubeGeometry(new CatmullRomCurve3(points.map(vector)),(points.length-1)*5,1,10);
      const a=g.attributes.position;
      for(let i=0;i<a.count;i++){
        const t=Math.floor(i/11)/5,j=Math.floor(t);
        const radius=radii[j]+((radii[j+1]??radii[j])-radii[j])*(t-j);
        const center=g.parameters.path.getPointAt(t/(points.length-1));
        const v=new Vector3().fromBufferAttribute(a,i).sub(center).multiplyScalar(radius).add(center);
        a.setXYZ(i,v.x,v.y,v.z);
      }
      add(g,color);
      g.dispose();
    }
    const crimson='#a81c0c',bronze='#9c4d11',ivory='#fff1c4';
    carving(gold,[.36,.33,.29,.36],[3,.65,0],[3.58,.94,0],[3.71,1.43,0],[4.12,1.71,0]);
    oval(gold,4.12,1.78,0,.48,.37,.42);
    oval(crimson,4.53,1.52,0,.42,.18,.3);
    carving(gold,[.31,.22,.205],[4.19,1.77,0],[4.68,1.77,0],[5.06,1.89,0]);
    oval(gold,5.04,1.91,0,.215,.185,.264);
    carving(gold,[.23,.145,.11,.034],[4.12,1.56,0],[4.52,1.33,0],[4.97,1.23,0],[5.16,1.33,0]);
    carving('#eb4834',[.115,.09,.025],[4.4,1.51,0],[4.74,1.42,0],[5.03,1.48,0]);
    for(const s of [-1,1]){
      const side=(color,r,...pts)=>carving(color,r,...pts.map(([x,y,z])=>[x,y,s*z]));
      // Layered flame-shaped mane and cheek fins.
      for(let j=0;j<7;j++){
        const y=1.06+j*.15,x=3.66+j*.069;
        side(j%2?bronze:crimson,[.135,.095,.004],[x,y,.19],[x-.33,y+.025,.38],[x-.67,y+.26,.49]);
        side(edge,[.046,.035,.002],[x,y+.08,.29],[x-.33,y+.1,.46],[x-.65,y+.26,.49]);
      }
      side(edge,[.11,.081,.044,.005],[4.02,2,.19],[3.74,2.34,.32],[3.34,2.46,.43],[3.07,2.7,.48]);
      side(edge,[.057,.035,.002],[3.7,2.34,.33],[3.63,2.57,.39],[3.48,2.72,.43]);
      side(edge,[.045,.004],[3.41,2.44,.42],[3.18,2.41,.63]);
      oval(bronze,4.27,1.91,s*.353,.21,.16,.087);
      oval(ivory,4.3,1.91,s*.405,.146,.119,.054);
      oval('#170d08',4.36,1.91,s*.446,.065,.08,.034);
      oval(ivory,4.38,1.94,s*.475,.02,.02,.012);
      side(gold,[.012,.088,.07,.004],[4.54,1.95,.32],[4.28,2.065,.41],[4,2.16,.44],[3.78,2.31,.49]);
      oval(bronze,5.125,1.99,s*.165,.084,.055,.069);
      side(edge,[.066,.038,.023,.012,.002],[4.99,1.81,.18],[5.14,1.75,.53],[4.96,1.59,.82],[4.59,1.51,.94],[4.38,1.73,.95]);
      side(edge,[.066,.045,.004],[4.83,1.2,.07],[4.68,.98,.11],[4.36,.88,.16]);
      for(let j=0;j<5;j++){
        const x=4.48+j*.143,y=1.63+.026*j;
        side(ivory,[.055,.004],[x,y,.176],[x-.036,y-(j===4?.245:.113),.17]);
        side(ivory,[.042,.004],[x,1.41-.024*j,.097],[x+.017,1.51-.024*j,.1]);
      }
      for(let j=0;j<4;j++)side(j%2?gold:bronze,[.094,.084,.004],[-3,.68,.13],[-3.61,1+j*.104,.25],[-4.21+j*.13,1.3+j*.3,.37]);
    }
  }else if(id===1){
    pavilion(-.42,1.68,3.36,1.24,.62);
    for(const s of [-1,1])for(let j=0;j<5;j++){
      pipe(gold,.046,[-1.8,.53,s],[-2.86,.91+j*.1,s*.86],[-3.68,1.52+j*.19,s*.54]);
      pipe(edge,.03,[1.45,.5,s],[2.9,.75+j*.095,s*.83],[3.67,1.55,s*.17]);
    }
    oval(gold,3.7,1.56,0,.22,.15,.18);
  }else{
    pavilion(0,1.7,2.38,1.32,.68);
    for(const s of [-1,1])pavilion(s*2.23,1.54,1.04,1,.36);
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(positions,3));
  g.setAttribute('color',new Float32BufferAttribute(colors,3));
  g.setAttribute('glow',new Float32BufferAttribute(emission,1));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

function cabinLights(shader){
  shader.vertexShader='attribute float glow; varying float lampPower;\n'+shader.vertexShader.replace(
    '#include <begin_vertex>','#include <begin_vertex>\n lampPower=glow;');
  shader.fragmentShader='varying float lampPower;\n'+shader.fragmentShader.replace(
    '#include <emissivemap_fragment>','totalEmissiveRadiance*=lampPower;');
}

function Boat({id,lamps}){
  const [name,route,offset]=fleet[id];
  const group=useRef(),wake=useRef();
  const geometry=useMemo(()=>vessel(id),[id]);
  const uniforms=useMemo(()=>({time:{value:0}}),[]);
  const tangent=useMemo(()=>new Vector3(),[]);
  useFrame(({clock})=>{
    const t=clock.elapsedTime,travel=route.getLength()/1.65;
    const turn=6,leg=travel+turn,phase=(t+offset*travel)%(leg*2);
    const back=phase>=leg,local=phase%leg;
    const elapsed=Math.min(local,travel);
    // Ease to a stop at both ends without changing the crossing duration.
    const ramp=2;
    const distance=elapsed<ramp?elapsed**2/(2*ramp):elapsed>travel-ramp?
      travel-ramp-(travel-elapsed)**2/(2*ramp):elapsed-ramp/2;
    const f=distance/(travel-ramp);
    const u=back?1-f:f;
    const r=Math.max(0,(local-travel)/turn);
    const angle=Math.PI*((back?1:0)+r*r*(3-2*r));
    const obj=group.current;
    route.getPointAt(u,obj.position);
    route.getTangentAt(u,tangent);
    obj.rotation.y=Math.atan2(-tangent.z,tangent.x)+angle;
    wake.current.visible=local<travel;
    obj.children[0].position.y=.023*Math.sin(t*1.7+id);
    obj.children[0].rotation.x=.014*Math.sin(t*1.1+id);
    wake.current.uniforms.time.value=t;
  },-1);
  return <group ref={group} name={name}>
    <mesh geometry={geometry}>
      <meshStandardMaterial vertexColors flatShading side={DoubleSide} roughness={.68}
        emissive="#ffbf71" emissiveIntensity={lamps} onBeforeCompile={cabinLights}/>
    </mesh>
    <mesh position={[-5,.025,0]} rotation-x={-Math.PI/2}>
      <planeGeometry args={[17,10]}/>
      <shaderMaterial ref={wake} uniforms={uniforms} transparent depthWrite={false}
        vertexShader={`varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
        fragmentShader={`varying vec2 st;uniform float time;
        void main(){
          float x=(1.-st.x)*17.,z=abs(st.y-.5)*10.;
          float d=z-.253*x-.24+.06*sin(7.*x+3.*time);
          float foam=.45+.22*sin(x*13.-time*9.+z*12.)+.19*sin(z*34.+time*7.);
          float wave=exp(-abs(d)*6.)+.48*exp(-abs(d+.47)*10.);
          float trail=smoothstep(6.,8.,x)*exp(-z*z*.8)*.53;
          gl_FragColor=vec4(.83,.95,.94,(wave+trail)*foam*smoothstep(0.,1.,x)*(1.-smoothstep(7.,17.,x)));
        }`}/>
    </mesh>
  </group>;
}

export function Cruises({lamps}){
  return fleet.map(([name],id)=><Boat key={name} id={id} lamps={lamps}/>);
}
