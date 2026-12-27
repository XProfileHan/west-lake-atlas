import {BufferGeometry,CatmullRomCurve3,Color,Float32BufferAttribute,Vector3} from 'three';
import {sitePoint,moonCourt,guanghua,parkEdge} from './data.js';
import {randomStream} from './Groves.js';
import {planeTrees,treeFoot,street,streetLighting} from './GushanRoad.js';

// Taper the trunk through a sequence of hand-set forks. The final twigs
// carry sprays from the same wind-lit foliage atlas as the surrounding woods.
export function shoreTrees(){
  const vertices=[],colors=[],indices=[],sprays=[];
  const rng=randomStream(781109),tau=2*Math.PI;
  const bark=new Color(),point=new Vector3();
  function branch(path,radii,tint,segments=6){
    const curve=new CatmullRomCurve3(path.map(p=>new Vector3(...p)));
    const n=(path.length-1)*(segments>=10?4:2);
    const {normals,binormals}=curve.computeFrenetFrames(n,false);
    const first=vertices.length/3;
    for(let i=0;i<=n;i++){
      const f=i/n*(path.length-1),k=Math.min(path.length-2,Math.floor(f));
      const r=radii[k]+(radii[k+1]-radii[k])*(f-k);
      const center=curve.getPoint(i/n);
      for(let j=0;j<segments;j++){
        const a=tau*j/segments,flute=1+.061*Math.sin(a*5+f)+.043*Math.sin(a*3-f*.7);
        point.copy(center).addScaledVector(normals[i],r*flute*Math.cos(a))
          .addScaledVector(binormals[i],r*flute*Math.sin(a));
        vertices.push(point.x,point.y,point.z);
        bark.set(tint).multiplyScalar(.72+.34*rng()+.18*Math.cos(a*3+f*.57));
        colors.push(bark.r,bark.g,bark.b);
        if(i<n){
          const a=first+i*segments+j,b=first+i*segments+(j+1)%segments;
          indices.push(a,b,a+segments,b,b+segments,a+segments);
        }
      }
    }
  }
  let tufts=8;
  function crown([x,y,z],size,tone){
    for(let k=0;k<tufts;k++){
      const a=k*2.4+rng(),d=k?size*(.12+.38*rng()):0;
      const h=size*(k?.27+.43*rng():.97);
      sprays.push({x:x+d*Math.cos(a),y:y-h*.46+d*(rng()-.46),z:z+d*Math.sin(a),
        width:h*(1.15+.56*rng()),height:h,species:Math.min(.999,tone+.18*(rng()-.5)),seed:rng(),spray:true,shrub:true});
    }
  }
  function spread(root,bearing,reach,rise,thick,tone){
    const grow=([x,y,z],a,d,h)=>[x+d*Math.cos(a),y+h,z+d*Math.sin(a)];
    const elbow=grow(root,bearing+.38*(rng()-.5),reach*.53,rise*.38);
    const end=grow(elbow,bearing-.25,reach*.48,rise*.62);
    branch([root,elbow,end],[thick,thick*.66,thick*.16],'#665443',8);
    for(let i=0;i<5;i++){
      const p=i<2?elbow:end,a=bearing+2.4*i;
      const q=grow(p,a,.34+rng()*.6,.19+rng()*.47);
      const tip=grow(q,a+.48,.19+rng()*.43,.22+rng()*.42);
      branch([p,q,tip],[thick*.37,thick*.23,.012],'#524837',5);
      crown(tip,1.17+rng()*.89,tone);
    }
  }

  // The spreading old tree beside Yuebo Pavilion leans over the stone
  // edge before dividing into a low horizontal bough and two upright leaders.
  const tree=(u,y,v)=>{
    const [x,z]=sitePoint(moonCourt,u,v);
    return [x,y,z];
  };
  const root=tree(-10.34,.61,-4.85),fork=tree(-10.12,1.95,-4.35);
  branch([root,tree(-10.51,1.03,-4.63),tree(-10.43,1.54,-4.51),fork,tree(-10.19,2.76,-4.19),
    tree(-10.73,3.57,-3.66),tree(-10.49,4.36,-3.51)],[.53,.397,.318,.347,.263,.159,.087],'#554632',19);
  for(let j=0;j<11;j++){
    const a=j*tau/11;
    const foot=tree(-10.34+.72*Math.cos(a),.633,-4.85+.56*Math.sin(a));
    branch([foot,root,tree(-10.47,1.07,-4.61)],[.023,.176,.121],'#504632',8);
  }
  for(const [path,bearing] of [
    [[fork,tree(-9.49,2.35,-4.12),tree(-8.94,2.57,-3.56),tree(-8.02,2.55,-3.14)],-.79],
    [[fork,tree(-10.93,2.31,-4.25),tree(-11.54,2.83,-4.4),tree(-12.38,3.16,-4.23)],2.23],
    [[tree(-10.19,2.75,-4.19),tree(-9.7,3.23,-4.19),tree(-9.46,4.19,-4.58)],-1.68],
    [[tree(-10.71,3.56,-3.67),tree(-11.03,3.44,-2.91),tree(-11.43,3.62,-2.01)],1.02],
    [[tree(-10.53,4.29,-3.51),tree(-10.29,4.77,-3.14),tree(-10,5.21,-3.07)],.28]
  ]){
    branch(path,path.map((_,j)=>.18-.12*j/(path.length-1)),'#584734',12);
    for(let j=-1;j<=1;j++)spread(path.at(-1),bearing+j*1.16,1.12+rng()*.69,.49+rng()*.85,.086,.32+rng()*.24);
  }
  for(const [x,y,z,a] of [[-10.21,2.75,-4.19,1.47],[-10.79,3.44,-3.68,2.1],[-8.93,2.56,-3.56,.97],
    [-11.54,2.82,-4.4,2.95],[-10.53,4.28,-3.52,-2.55]])spread(tree(x,y,z),a,1.26,.37,.067,.31);

  // The plane trees lean into the carriageway. Keep a window to the water
  // on the outside of the curve, just above the stone mooring posts.
  function planeTree(x,z,a,lift=0){
    const scale=.84+.35*rng(),lean=.13+rng()*.46,top=(1.57+rng()*.46)*scale+lift;
    const bend=(d,y,delta=0)=>[x+d*Math.cos(a+delta),y,z+d*Math.sin(a+delta)];
    const joint=bend(lean,top);
    const color=rng()<.5?'#7d705c':'#695c4a';
    branch([[x,-.072,z],bend(.025,.21,.13),bend(.067,.58,.32),bend(lean*.62,top*.75,-.23),joint,
      bend(lean+.29,top+.55,.17),bend(lean+.54,top+1.04,.33)],
      [.183,.129,.105,.099,.112,.064,.025].map(r=>r*scale),color,12);
    for(let i=0;i<4;i++){
      const dir=a+(i-1.4)*1.29+rng()*.54;
      const mid=[joint[0]+.46*Math.cos(dir),top+.26+rng()*.33,joint[2]+.46*Math.sin(dir)];
      const end=[mid[0]+.55*Math.cos(dir+.39),Math.max(mid[1]+.21,top+.76+rng()*.56),mid[2]+.55*Math.sin(dir+.39)];
      branch([joint,mid,end],[.076,.049,.027],color,8);
      spread(end,dir,.81+rng()*.66,.25+rng()*.46,.045,.5+rng()*.44);
      if(i%2===0)spread(mid,dir-.77,1.09,.31,.031,.68+rng()*.29);
    }
  }
  for(const tree of [[480.45,285,3],[480.36,289,3.3],[480.49,292.6,2.95],[480.97,295.23,2.36],
    [483.21,296.99,1.77],[486.04,298.31,1.59],[488.86,299.15,1.52],[492.2,299.28,1.89],
    [494.54,299.24,1.86],[499.86,299.23,1.74],[486.37,301.45,-1.99],[489.65,301.77,-1.77],
    [493.32,301.75,-1.82],[497.63,301.78,-1.49],[501.45,301.74,-1.41]])planeTree(...tree);
  // Broken masses of low foliage behind the sidewalk and the bench.
  for(let j=0;j<76;j++){
    const t=j/75,x=480.9+17*t,z=293.4+4.65*(1-(1-t)**6)-rng()*.83;
    if(x>482.05&&x<482.96||x>489.3&&x<490.5||x>494.72&&x<497.01)continue;
    crown([x,.25+rng()*.25,z],.62+rng()*.73,rng()*.51);
  }
  for(let i=0;i<19;i++){
    const x=-13.2+i*.237;
    crown(tree(x,.88+rng()*.17,-6.08),.77+rng()*.53,.16+rng()*.31);
  }
  // Garden beds meet the flared entrance opposite the arch.
  for(const side of [-1,1]){
    for(let i=0;i<32;i++){
      const v=3.11+(i+rng())*.1;
      const u=parkEdge(v)+.43+(i%2?rng()*.18:rng()*.97);
      const [x,z]=sitePoint(guanghua,side*u,v);
      crown([x,.14+rng()*.12,z],.47+rng()*.43,.15+rng()*.26);
    }
  }
  tufts=4;
  for(const [s,side] of planeTrees){
    planeTree(...treeFoot(s,side),s>80?.34:.25);
  }
  // Low tea hedges leave the park and museum entrances open to the street.
  for(const [from,to] of [[37.52,39.65],[53.75,59.6],[68.6,71.9],[73.45,77.89],
    [80.8,83.62],[85.24,88.9],[90.83,98.56],[101,109.6]]){
    for(let s=from;s<to;s+=.22){
      const {inner,point}=street(s);
      const [x,z]=point(-1,inner+.3+.2*rng());
      crown([x,.19+rng()*.126,z],.69+rng()*.36,.29+.1*rng());
    }
  }
  // Keep the hillside planted behind the walls, without covering doorways.
  for(const s of [32,34,38.7,40,53,60.6,66.4,68.3,72.7,83.61,88,91,94,97,102,105]){
    const {point}=street(s);
    const [x,z]=point(-1,s>86?4.33:6.05);
    crown([x,.8+rng()*.74,z],3.3+rng(),.35+rng()*.24);
    crown([x,.44,z],1.7+rng(),.26);
  }
  const trunks=new BufferGeometry();
  trunks.setAttribute('position',new Float32BufferAttribute(vertices,3));
  trunks.setAttribute('color',new Float32BufferAttribute(colors,3));
  trunks.setIndex(indices);
  trunks.computeVertexNormals();
  return {trunks,sprays};
}

export function barkFinish(shader){
  shader.vertexShader='varying vec3 stem;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n stem=position;');
  shader.fragmentShader=`
    varying vec3 stem;
    float barkHash(vec2 p){
      vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
      q+=dot(q,q.yzx+33.33);
      return fract((q.x+q.y)*q.z);
    }
    float flake(vec2 p){
      vec2 i=floor(p),f=fract(p);
      f=f*f*(3.-2.*f);
      return mix(mix(barkHash(i),barkHash(i+vec2(1.,0.)),f.x),
        mix(barkHash(i+vec2(0.,1.)),barkHash(i+1.),f.x),f.y);
    }
  `+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 p=vec2(stem.z+.71*stem.x,stem.y+.42*stem.x)*vec2(13.,8.);
    float grit=barkHash(floor(p*21.));
    float peeling=flake(p)+.41*flake(p*3.64)+.25*flake(p*8.13)+.12*grit;
    vec3 tint=mix(vec3(.45,.52,.49),vec3(1.5,1.42,1.33),smoothstep(.82,.91,peeling));
    tint+=.35*smoothstep(1.15,1.18,peeling);
    diffuseColor.rgb*=mix(tint,vec3(.53+.64*flake(p*vec2(4.,.77))),step(559.,stem.x))*(.72+.51*grit);
    diffuseColor.rgb*=.44+.56*smoothstep(.02,1.49,stem.y);
  `);
}

export function sidewalkFinish(shader,lights){
  shader.uniforms.streetLamps=lights;
  shader.vertexShader='varying vec3 walk;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n #ifdef USE_INSTANCING\n walk=(instanceMatrix*vec4(position,1.)).xyz;\n #else\n walk=position;\n #endif');
  shader.fragmentShader='varying vec3 walk;\nuniform float streetLamps;\n'+streetLighting+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 p=walk.xz;
    float shade=sin(p.x*3.2+cos(p.y*5.1))+cos(p.y*4.7+sin(p.x*10.3))+.52*sin(p.y*28.+cos(p.x*22.));
    float grain=fract(52.982*fract(dot(floor((p+walk.y*.36)*130.),vec2(.06711,.00584))));
    diffuseColor.rgb*=(.8+.29*grain)*(.46+.46*smoothstep(-.75,1.47,shade));
  `).replace('#include <opaque_fragment>',`
    outgoingLight+=diffuseColor.rgb*streetLight(walk.xz,streetLamps);
    #include <opaque_fragment>
  `);
}
