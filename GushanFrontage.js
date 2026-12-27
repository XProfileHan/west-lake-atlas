import {BufferGeometry,Color,Float32BufferAttribute} from 'three';
import {street} from './GushanRoad.js';

// Street elevations only. The setback is measured from the mountain-side
// kerb, with the local +Z axis looking out across the road to the lake.
export function frontage(snow){
  const blocks=[],columns=[],windows=[],plaques=[],carvings=[],vertices=[],colors=[];
  const tint=new Color();
  const tile=snow?'#dce6eb':'#444943',wall='#dad7c9',wood='#603427',red='#803729';
  const rock='#949287',dark='#41433d',brick='#a85d40';
  function lot(s,back){
    const {point,yaw}=street(s),[x,z]=point(-1,back);
    const co=Math.cos(yaw),si=Math.sin(yaw);
    const p=(u,y,v)=>[x+u*co+v*si,y,z-u*si+v*co];
    const box=(u,y,v,w,h,d,c,items=blocks,turn=0)=>
      items.push([...p(u,y,v),w,h,d,c,0,yaw+turn]);
    const sign=(title,u,y,v,w,h,modern=false)=>{
      box(u,y,v,w+.051,h+.052,.047,'#392923');
      plaques.push({title,position:p(u,y,v+.027),yaw,size:[w,h],modern});
    };
    function face(a,b,c,d,color){
      tint.set(color);
      vertices.push(...a,...b,...c,...a,...c,...d);
      for(let k=0;k<6;k++)colors.push(tint.r,tint.g,tint.b);
    }
    function roof(cx,y,cz,w,d,rise,lift){
      const n=Math.ceil(w/.087);
      for(const side of [-1,1]){
        const roofPoint=(i,t,dy=0)=>{
          const q=2*i/n-1;
          return p(cx+w*.5*q,y+dy+rise*(1-t)**1.5+lift*Math.pow(q,8)*t*t,cz+side*t*d*.5);
        };
        for(let i=0;i<n;i++){
          for(let j=0;j<4;j++){
            const a=j/4,b=(j+1)/4;
            const c=snow?tile:['#414443','#333c3d','#4c4e4d','#414745'][i%4];
            face(roofPoint(i,a),roofPoint(i+1,a),roofPoint(i+1,b),roofPoint(i,b),c);
            face(roofPoint(i,a),roofPoint(i+.24,a,.017),roofPoint(i+.24,b,.017),roofPoint(i,b),tile);
            face(roofPoint(i+.24,a,.017),roofPoint(i+.39,a),roofPoint(i+.39,b),roofPoint(i+.24,b,.017),dark);
          }
          face(roofPoint(i,1),roofPoint(i+1,1),roofPoint(i+1,1,-.068),roofPoint(i,1,-.068),tile);
          face(roofPoint(i,1,-.068),roofPoint(i+1,1,-.068),roofPoint(i+1,1,-.11),roofPoint(i,1,-.11),wood);
        }
        for(const i of [0,n])for(let j=0;j<4;j++){
          const a=roofPoint(i,j/4),b=roofPoint(i,(j+1)/4);
          face(a,b,[b[0],y-.065,b[2]],[a[0],y-.065,a[2]],dark);
        }
      }
      box(cx,y+rise+.03,cz,w+.11,.096,.095,tile);
    }
    function paving(u,w,front,depth){
      const n=Math.ceil(w/.51),m=Math.ceil(depth/.39);
      for(let i=0;i<n;i++)for(let j=0;j<m;j++){
        const c=['#aba699','#b9b2a3','#b3ada4','#b8b4a7'][(i+3*j)%4];
        box(u-w/2+(i+.5)*w/n,-.019,front-(j+.5)*depth/m,w/n-.004,.144,depth/m-.004,snow?tile:c);
      }
    }
    function screen(u,y,v,w,h,c=wood){
      box(u,y,v,w,h,.054,c);
      box(u,y,v+.033,w-.095,h-.096,.024,'#384544',windows);
      const n=Math.max(3,Math.ceil(w/.13));
      for(let j=1;j<n;j++)box(u+w*(j/n-.5),y,v+.053,.02,h-.064,.026,c);
      for(const sign of [-1,1])box(u,y+sign*h*.31,v+.057,w,.031,.035,c);
    }
    function gardenWall(u,v,w,n){
      box(u,.657,v,w,1.35,.187,wall);
      box(u,.113,v,w,.259,.215,'#767771');
      box(u,1.339,v,w+.021,.069,.308,dark);
      roof(u,1.42,v,w+.02,.346,.12,.025);
      for(let i=0;i<n;i++){
        const a=u+w*((i+.5)/n-.5);
        screen(a,.802,v+.101,.765,.489,'#494845');
        box(a,.521,v+.112,.878,.041,.183,rock);
      }
    }
    // Stone or brick voussoirs around a real opening, including its reveal.
    function arch(u,y,v,r,band,top,full=false){
      const count=full?40:20,outer=r+band;
      for(let j=0;j<count;j++){
        const arc=(k,a,z=0)=>p(u+Math.cos(k*Math.PI/20)*a,y+Math.sin(k*Math.PI/20)*a,v+z);
        const a=arc(j,outer),b=arc(j+1,outer);
        const limit=j<20?top:.031;
        const c=full?wall:brick;
        if(j<20||a[1]>.04||b[1]>.04)
          face(a,b,[b[0],limit,b[2]],[a[0],limit,a[2]],c);
        face(arc(j,r,.021),arc(j+1,r,.021),arc(j+1,outer,.021),arc(j,outer,.021),
          full?(j%2?'#5e615c':'#545954'):j%3?'#83432d':'#b57652');
        face(arc(j,r,.022),arc(j+1,r,.022),arc(j+1,r,-.196),arc(j,r,-.196),full?rock:'#683028');
      }
    }
    return {box,sign,roof,paving,screen,gardenWall,arch};
  }

  // Xiling's small moon gate, looking through to the existing garden path.
  {
    const {gardenWall,arch,roof,box,sign,paving}=lot(36.19,1.64);
    gardenWall(-2.41,0,3.19,2);
    gardenWall(2.46,0,3.28,2);
    for(const q of [-1,1])box(q*.802,.846,0,.141,1.72,.19,wall);
    arch(0,.72,.092,.664,.076,1.723,true);
    roof(0,1.77,0,1.87,.5,.149,.1);
    box(0,.062,.04,1.21,.049,.53,rock);
    sign('西泠印社',0,1.55,.121,.8,.181);
    paving(0,2.09,1.014,1.42);
    paving(0,1.097,-.399,2.54);
  }
  // Lou Wai Lou: broad glazed bays, a low central entrance and a recessed
  // second-floor gallery between taller tiled wings.
  {
    const {box,sign,screen,roof,paving}=lot(47.04,2.9);
    paving(0,12.2,1.95,2.4);
    box(0,1.39,-1.87,11.81,2.84,3.22,wall);
    box(0,.126,-.164,11.96,.29,.514,rock);
    for(let i=-5;i<=5;i++){
      screen(i*1.042,.89,-.229,.99,1.18);
      screen(i*1.042,2.202,-.229,.99,1.052);
      for(const q of [-1,1])box(i*1.042+q*.492,1.493,-.124,.076,2.52,.134,red);
    }
    roof(0,2.89,-1.86,12.03,3.79,.53,.237);
    for(const q of [-1,1]){
      box(q*4.202,1.651,-.186,3.314,3.04,.68,wall);
      for(let i=-1;i<=1;i++){
        const u=q*4.202+i*1.04;
        screen(u,.891,.165,.993,1.24);
        screen(u,2.411,.165,.993,1.15);
      }
      for(let j=0;j<=3;j++)box(q*(2.625+j*1.052),1.676,.329,.107,3.11,.127,red);
      box(q*4.202,3.15,.31,3.238,.22,.25,red);
      roof(q*4.202,3.291,-.89,3.68,3.088,.589,.355);
    }
    box(0,1.611,.289,11.981,.182,.609,red);
    for(const y of [1.749,1.976])box(0,y,.534,11.99,.034,.056,dark);
    for(let i=-54;i<=54;i++)box(i*.109,1.853,.535,.021,.236,.035,dark);
    for(const x of [-1.61,-.746,.746,1.61])box(x,.96,.765,.099,1.658,.118,red);
    box(0,.129,.328,3.53,.19,.928,rock);
    for(const x of [-.214,.214]){
      box(x,.754,-.111,.401,1.04,.106,'#39332b');
      box(x,.762,-.044,.323,.977,.05,'#466168',windows);
      box(x*.186,.716,-.008,.016,.221,.024,'#b49656');
    }
    box(0,1.628,.754,3.37,.32,.158,red);
    roof(0,1.887,.43,3.75,1.215,.292,.148);
    sign('楼外楼',0,1.651,.856,1.17,.296);
    for(let i=0;i<3;i++)box(0,.084+i*.045,1.05-i*.195,3.53,.092,.218,rock);
  }
  // Two storeys of brick arcades along the old library frontage.
  {
    const {box,screen,arch,roof,paving}=lot(56.63,2.63);
    paving(0,5.71,1.9,2.07);
    box(0,1.322,-1.913,5.44,2.696,2.431,brick);
    for(const y of [0,1.319]){
      box(0,y+.097,0,5.54,.092,.57,rock);
      for(let i=-2;i<=2;i++){
        const x=i*1.059;
        screen(x,y+.64,-.691,.78,1.08,'#48433c');
        arch(x,y+.723,.115,.407,.099,y+1.303);
        if(y>0){
          for(let j=-4;j<=4;j++)box(x+j*.092,y+.287,.095,.021,.294,.034,dark);
          box(x,y+.436,.09,.897,.036,.044,dark);
        }
      }
      for(let i=0;i<6;i++){
        const x=(i-2.5)*1.059;
        box(x,y+.418,0,.256,.619,.234,brick);
        box(x,y+.996,0,.059,.621,.227,brick);
        for(const h of [.213,.693])box(x,y+h,0,.312,.094,.293,'#b9a28c');
        for(let j=1;j<=5;j++)box(x,y+.214+.079*j,.121,.256,.009,.01,'#8b4a33');
      }
      box(0,y+1.301,0,5.605,.09,.343,rock);
    }
    roof(0,2.691,-1.376,5.915,3.612,.723,.059);
  }
  // The park portal lines up with the lake-facing arch. Its centre stays
  // open, so both the entrance walk and the existing camera can pass under it.
  {
    const {box,sign,gardenWall,roof,paving}=lot(63.94,5.23);
    paving(0,4.724,3.03,3.65);
    paving(0,1.39,-.61,2.635);
    for(const q of [-1,1]){
      gardenWall(q*4.136,-.22,4.03,1);
      box(q*1.746,.873,-.194,.961,1.806,.257,wall);
      for(const u of [.76,1.56,2.15]){
        box(q*u,.94,.084,.127,1.805,.143,red,columns);
        box(q*u,.195,.084,.199,.21,.199,rock);
      }
      box(q*1.046,.804,-.121,.424,1.399,.119,red);
      for(let j=0;j<3;j++)box(q*1.046,.4+.415*j,-.048,.32,.322,.028,'#753323');
      for(const [y,w,h] of [[.139,.538,.166],[.315,.437,.228],[.448,.51,.066]])
        box(q*1.706,y,1.344,w,h,w,rock);
      // Pale guardian lions with curled manes, forelegs and carved plinths.
      const stone=snow?'#dae0dd':'#babbb1';
      const relief=(u,y,v,w,h,d,c=stone)=>box(q*(1.706+u),y,1.344+v,w,h,d,c,carvings);
      relief(0,.642,-.061,.178,.19,.172);
      relief(0,.779,.014,.153,.228,.148);
      for(const f of [-1,1]){
        relief(f*.121,.573,-.073,.097,.105,.131);
        relief(f*.096,.66,.107,.061,.168,.058);
        relief(f*.094,.52,.143,.076,.052,.085);
        relief(f*.136,1.004,.056,.058,.047,.049);
      }
      relief(0,.976,.064,.174,.167,.158);
      relief(0,.921,.19,.112,.081,.062);
      relief(0,.966,.238,.048,.026,.026,'#807f75');
      for(const f of [-1,1]){
        relief(f*.069,1.004,.201,.027,.022,.013,'#7d8078');
        relief(f*.069,1.034,.196,.07,.024,.031);
      }
      for(let i=0;i<14;i++){
        const a=i*2*Math.PI/14;
        relief(.175*Math.cos(a),.98+.158*Math.sin(a),.024,.046,.049,.082,'#a3a599');
      }
    }
    for(let i=0;i<3;i++)box(0,.061+.059*i,.882-i*.213,3.12,.13,.222,rock);
    box(0,1.633,.063,4.53,.321,.244,red);
    box(0,1.859,0,4.815,.118,.794,wood);
    roof(0,1.977,-.19,4.97,1.921,.572,.136);
    sign('中山公园',0,1.647,.218,1.367,.31);
  }
  // Museum entrance and galleries. Keep the vehicle access between the
  // stone piers, with the halls set back behind the white boundary walls.
  {
    const {box,screen,roof,gardenWall,sign,paving}=lot(79.3,2.14);
    for(const q of [-1,1]){
      gardenWall(q*4.37,-.273,5.16,3);
      box(q*3.831,1.011,-3.165,5.337,2.093,2.75,wall);
      roof(q*3.831,2.152,-3.165,5.726,3.383,.581,.18);
      for(let j=0;j<4;j++)screen(q*(1.93+j*1.213),1.269,-1.766,1.006,1.062);
      box(q*1.65,1.021,0,.197,2.089,.245,'#bdb6a4');
      box(q*1.65,.268,0,.323,.56,.385,rock);
      box(q*1.65,2.092,0,.29,.109,.316,rock);
      for(let i=0;i<6;i++)box(q*(1.121+.077*i),.463,.012,.031,.8,.041,dark);
    }
    box(0,1.985,0,4.067,.168,.242,rock);
    box(0,1.371,0,3.338,.105,.176,rock);
    sign('浙江省博物馆',0,1.613,.14,2.46,.54,true);
    paving(0,3.492,1.464,2.818);
    paving(0,2.304,-1.34,3.31);
  }
  // A long garden wall bends away towards Pinghu Qiuyue.
  for(const [s,w,d] of [[70.52,4.26,2.216],[89.1,6.891,2.674],[95.298,5.68,2.52],[105.06,6.421,2.33]]){
    const {gardenWall}=lot(s,d);
    gardenWall(0,0,w,Math.ceil(w/2.3));
  }
  const masonry=new BufferGeometry();
  masonry.setAttribute('position',new Float32BufferAttribute(vertices,3));
  masonry.setAttribute('color',new Float32BufferAttribute(colors,3));
  masonry.computeVertexNormals();
  return {blocks,columns,windows,plaques,carvings,masonry};
}

export function streetFinish(shader){
  shader.vertexShader='varying vec3 facade;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    #ifdef USE_INSTANCING
      facade=(instanceMatrix*vec4(position,1.)).xyz;
    #else
      facade=position;
    #endif
  `);
  shader.fragmentShader='varying vec3 facade;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 p=facade.xz+facade.y*vec2(.6,-.29);
    float grain=fract(52.982*fract(dot(floor(p*121.),vec2(.06711,.00584))));
    float shade=sin(p.x*4.2+cos(p.y*4.2))+cos(p.y*5.2+sin(p.x*12.7))+sin(p.y*23.+sin(p.x*19.));
    float light=mix(.61+.42*smoothstep(-1.35,1.5,shade),1.,smoothstep(.15,3.2,facade.y));
    diffuseColor.rgb*=light*(.82+grain*.293)*(.64+.36*smoothstep(0.,.57,facade.y));
  `);
}
