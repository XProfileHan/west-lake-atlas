import {Shape,ExtrudeGeometry,BufferGeometry,Float32BufferAttribute} from 'three';

function randomStream(){
  let seed=7103;
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}

// Small overlapping leaf sprays, shared by both rows of trees.
export function spray(){
  const points=[],random=randomStream();
  for(let i=0;i<86;i++){
    const x=random()-.5,y=random()-.5,z=random()-.5;
    const a=random()*6.283,u=.078*Math.cos(a),v=.078*Math.sin(a);
    points.push(x-u,y,z-v,x-v,y+.115,z+u,x+u,y,z+v,
      x+u,y,z+v,x+v,y-.115,z-u,x-u,y,z-v);
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(points,3));
  g.computeVertexNormals();
  return g;
}

const center=-74;
const deck=x=>1.285+.86*(1-(x/7)**2);
export function jindai(){
  const outline=new Shape();
  outline.moveTo(-7,-.6);
  outline.lineTo(-2.65,-.6);
  for(let i=0;i<=48;i++){
    const a=Math.PI*(1-i/48);
    outline.lineTo(2.65*Math.cos(a),.48+1.28*Math.sin(a));
  }
  outline.lineTo(2.65,-.6);
  outline.lineTo(7,-.6);
  for(let i=28;i>=-28;i--) outline.lineTo(i/4,deck(i/4)-.07);
  outline.closePath();
  const g=new ExtrudeGeometry(outline,{depth:5.36,bevelEnabled:false});
  return g.translate(center,0,-2.68);
}

export function baiCauseway(season,night){
  const masonry=[],trunks=[],leaves=[],lights=[],random=randomStream();
  const snow=season.name==='冬',stone=snow?'#e4ebee':'#aaa69b';
  const pick=list=>list[Math.floor(random()*list.length)];
  const granite=['#848279','#989487','#77766e','#979181'];
  masonry.push([14.1,.956,0,2.32,.14,4.94,stone,-.282]);
  for(const side of [-1,1]){
    for(let i=-14;i<=14;i++){
      const x=i*.5,y=deck(x),z=side*2.58;
      masonry.push([center+x,y+.35,z,.142,.76,.15,stone],[center+x,y+.75,z,.18,.09,.18,stone]);
      if(i===14) continue;
      const slope=Math.atan((deck(x+.5)-y)*2);
      for(const dh of [.21,.55]) masonry.push([center+x+.25,deck(x+.25)+dh,z,.53,.083,.09,stone,slope]);
      if(side===1) masonry.push([center+x+.25,deck(x+.25)-.045,0,.51/Math.cos(slope),.09,5.4,stone,slope]);
    }
    for(let i=0;i<28;i++){
      const a=(i+.5)*Math.PI/28;
      masonry.push([center+2.75*Math.cos(a),.48+1.38*Math.sin(a),side*2.69,
        .97*Math.PI/28*Math.hypot(2.75*Math.sin(a),1.38*Math.cos(a)),.2,.09,stone,
        Math.atan2(-1.38*Math.cos(a),2.75*Math.sin(a))]);
    }
  }
  for(const [a,b] of [[-118,center-7],[center+7,-13]]){
    const length=b-a,mid=(a+b)/2;
    masonry.push([mid,.43,0,length,1.64,5.35,'#545447'],
      [mid,1.26,0,length,.05,2.32,snow?'#b6bcbc':'#575957']);
    for(const side of [-1,1]){
      masonry.push([mid,1.255,side*1.54,length,.07,.76,snow?stone:'#687735']);
      for(const z of [1.17,1.91]) masonry.push([mid,1.3,side*z,length,.083,.066,stone]);
      for(let i=0;i<length*2;i++){
        const x=a+i*.5+.25;
        masonry.push([x,1.27,side*2.24,.495,.07,.60,snow?stone:pick(['#b5b1a6','#aaa79f','#bcb8ac'])],
          [x,1.26,side*2.62,.495,.15,.17,stone]);
      }
      for(let row=0;row<6;row++){
        for(let x=a;x<b;){
          const w=Math.min(b-x,.34+random()*.44);
          masonry.push([x+w/2,.2+row*.18,side*2.68,w*.985,.174,.1,row<3?'#54584b':pick(granite)]);
          x+=w;
        }
      }
      for(let i=0;a+1.6+i*3.05<b-.8;i++){
        const x=a+1.6+i*3.05,z=side*1.55,willow=i%2===0;
        plantTree({x,z,y:1.26,willow,random,season,trunks,leaves});
        if(i%3===1){
          const lx=x+1.45;
          masonry.push([lx,1.93,z,.055,1.3,.055,'#383831'],[lx,2.85,z,.27,.045,.27,'#35372d']);
          lights.push([lx,2.7,z,.17,.26,.17,night?'#ffd593':'#ccc8b3']);
          const bx=x-1.45;
          for(let k=-2;k<=2;k++) masonry.push([bx,1.46,z+k*.058,.96,.045,.051,'#735438']);
          for(const dx of [-.35,.35]) masonry.push([bx+dx,1.37,z,.08,.17,.27,'#44423b']);
        }
      }
    }
  }
  return {masonry,trunks,leaves,lights};
}


// Bake soft mottled shade in deck space so it stays aligned while orbiting.
export function deckFinish(shader){
  shader.vertexShader='varying vec3 deckPos;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n deckPos=(instanceMatrix*vec4(position,1.)).xyz;');
  shader.fragmentShader='varying vec3 deckPos;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 p=deckPos.xz;
    float grain=fract(52.982*fract(dot(floor((p+deckPos.y*.47)*120.),vec2(.06711,.00584))));
    diffuseColor.rgb*=.87+.26*grain;
    if(deckPos.y<1.36 && p.x<-13. && abs(p.x+74.)>7.){
      float dx=mod(p.x+(p.x<-74.?116.4:65.4)+1.525,3.05)-1.525;
      float d=length(vec2(dx,abs(p.y)-1.36));
      float flecks=sin(p.x*17.+sin(p.y*22.))*sin(p.y*13.+cos(p.x*8.));
      diffuseColor.rgb*=1.-(.42+.16*flecks)*(1.-smoothstep(.25,1.65,d+.18*flecks));
    }
  `);
}

export function plantTree({x,z,y,willow,random,season,trunks,leaves}){
  const snow=season.name==='冬';
  const pick=list=>list[Math.floor(random()*list.length)];
  const h=(willow?1.18:.78)+random()*.28;
  const bark=pick(['#4e4336','#544a41','#42382d']);
  trunks.push([x,y+h/2,z,.18,h,.18,bark]);
  for(let j=0;j<8;j++){
    const angle=j*2.4+random()*.5,r=(.55+random()*.55)*(willow?1:.77);
    const rise=.4+random()*.6;
    const px=x+r*Math.cos(angle),pz=z-r*Math.sin(angle),py=y-.02+h+rise;
    trunks.push([(x+px)/2,py-rise/2,(z+pz)/2,.067,Math.hypot(r,rise),.067,bark,-Math.atan2(r,rise),angle]);
    for(let k=0;k<4;k++){
      const u=px+random()*.52-.26,v=pz+random()*.52-.26;
      const tint=season.foliage[(willow?0:1)+2*(k%2)];
      const size=willow?.69:.48;
      if(!snow || k===0) leaves.push([u,py+random()*.36,v,size,snow?.09:size*.78,size,tint,0,angle]);
      if(willow && k<3){
        const drop=.78+random()*.94;
        leaves.push([u,py+.18-drop*.5,v,snow?.021:.105,drop,snow?.021:.12,snow?bark:tint,.07*Math.sin(j),angle]);
      }
    }
  }
}
