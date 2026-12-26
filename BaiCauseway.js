import {plantShoreTree} from './SuTrees.js';
import {Shape,ExtrudeGeometry} from 'three';

function randomStream(){
  let seed=7103;
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}

// The approved GLB spans 46 model units. Keep both abutments level with
// its last row of paving and derive the causeway's vertical offset from it.
export const bridgeScale=13/23;
export const baiHeight=1.19*bridgeScale;
export const deckOffset=1.285-baiHeight;
export const baiBanks=[[-112,-84],[-64,-16]];
export const center=-74;
// Ease the arch into the landings without changing the crown or opening.
const deck=x=>1.285+.86*(1-(x/7)**2)**2;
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

export function baiCauseway(season){
  const masonry=[],trees={limbs:[],lance:[],veil:[],blossom:[],broad:[]},lights=[],random=randomStream();
  const snow=season.name==='冬',stone=snow?'#e4ebee':'#aaa69b';
  const pick=list=>list[Math.floor(random()*list.length)];
  const granite=['#848279','#989487','#77766e','#979181'];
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
  for(const [a,b] of baiBanks){
    const length=b-a,mid=(a+b)/2;
    masonry.push([mid,.43,0,length,1.64,5.35,'#545447'],
      [mid,1.26,0,length,.05,2.32,snow?'#dee6eb':'#575957']);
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
        const x=a+1.6+i*3.05+random()*.28-.14,z=side*(1.47+random()*.12);
        plantShoreTree(trees,season,x,z,0,side,i,1.26,x> -38);
        if(i%3===1){
          const lx=x+1.45;
          masonry.push([lx,1.93,z,.055,1.3,.055,'#383831'],[lx,2.85,z,.27,.045,.27,'#35372d']);
          lights.push([lx,2.7,z,.17,.26,.17,'#ffffff']);
          const bx=x-1.45;
          for(let k=-2;k<=2;k++) masonry.push([bx,1.46,z+k*.058,.96,.045,.051,'#735438']);
          for(const dx of [-.35,.35]) masonry.push([bx+dx,1.37,z,.08,.17,.27,'#44423b']);
        }
      }
    }
  }
  return {masonry,trees,lights};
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
      float dx=mod(p.x+(p.x<-74.?110.4:62.4)+1.525,3.05)-1.525;
      float d=length(vec2(dx,abs(p.y)-1.36));
      float flecks=sin(p.x*17.+sin(p.y*22.))*sin(p.y*13.+cos(p.x*8.));
      diffuseColor.rgb*=1.-(.42+.16*flecks)*(1.-smoothstep(.25,1.65,d+.18*flecks));
    }
  `);
}
