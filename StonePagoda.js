import {BufferGeometry,Color,Float32BufferAttribute} from 'three';

const pi=Math.PI,tau=2*pi;
const polar=(a,r,h)=>[r*Math.sin(a),h,r*Math.cos(a)];

// Sections are in metres before applying the atlas landmark scale. Each band
// has its own edge normals so a projecting lip doesn't round off its soffit.
export function carvePagoda(){
  const surface=()=>({pos:[],tone:[],heat:[],indices:[]});
  const stone=surface(),paper=surface();
  const color=new Color('#b1aa9a');
  function grid(target,n,m,point){
    const base=target.heat.length;
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      const [pos,tone,warm=0]=point(i/n,j/m);
      target.pos.push(...pos);
      if(target===stone)target.tone.push(color.r*tone,color.g*tone,color.b*tone);
      else target.tone.push(tone);
      target.heat.push(warm);
      if(i&&j){
        const k=base+j*(n+1)+i;
        target.indices.push(k-n-2,k-n-1,k,k-n-2,k,k-1);
      }
    }
  }
  function lathe(profile,ribs=0){
    for(let j=1;j<profile.length;j++){
      const [h,r,shade=1]=profile[j-1],[y,r2,light=1]=profile[j];
      grid(stone,96,1,(u,t)=>{
        const a=tau*u;
        const flute=ribs ? .994+.006*Math.cos(a*ribs):1;
        return [polar(a,(t?r2:r)*flute,t?y:h),t?light:shade];
      });
    }
  }
  const waist=.9,half=.345;
  const radius=h=>Math.sqrt(.46**2-(h-waist)**2);
  // Water-stained plinth, drum, bevelled lotus seat and narrow waist.
  // Stop at the water plane: the reflection pass inverts the entire mesh.
  lathe([[0,.656,.24],[.014,.656,.37],[.038,.64,.63],[.045,.498,.46],
    [.057,.487,.38],[.067,.463,.56],[.077,.466,.71],[.225,.458,.83],
    [.236,.452,1],[.248,.431,.9],[.256,.431,.44],[.26,.409,.46],
    [.29,.413,.93],[.324,.406,1],[.38,.349,.91],[.396,.327,.6],
    [.402,.304,.38],[.415,.312,.94],[.428,.31,.87],[.431,.284,.52],
    [.507,.276,.47],[.514,.308,.84],[.536,.316,.87],[waist-half,radius(waist-half),.68]]);

  // Unwrap each fifth of the sphere. Ring strips run continuously from
  // a small pointed opening to the seams. The reveals turn inwards and
  // leave a real hole when the paper and light are removed during the day.
  for(let k=0;k<5;k++){
    const bearing=k*tau/5;
    function contour(u){
      const side=Math.min(3,Math.floor(4*u)),f=8*u-side*2-1;
      const [x,y]=[[1,-f],[-f,-1],[-1,f],[f,1]][side];
      const a=Math.atan2(y,x);
      const peak=.021*Math.exp(-11*Math.abs(Math.cos(a)))*Math.max(0,Math.sin(a));
      return [Math.cos(a)*.101,Math.sin(a)*.1+peak,x,y];
    }
    const bowl=(x,y,inset=0)=>polar(bearing+x/.46,radius(waist+y)-inset,waist+y);
    grid(stone,64,10,(u,t)=>{
      const [x,y,s,v]=contour(u);
      const l=x*1.24*(1-t)+s*t*pi*.46/5,h=y*1.24*(1-t)+v*t*half;
      return [bowl(l,h),1-.39*(h/half)**4,.20*Math.exp(-t*6)];
    });
    const rim=[[1.24,0,.92,.19],[1.18,-.009,1.18,.32],[1.08,-.013,1.06,.42],
      [1,-.004,.91,.53],[.97,.016,.56,.82],[.995,.067,.22,.91]];
    grid(stone,64,rim.length-1,(u,t)=>{
      const [x,y]=contour(1-u),[r,d,c,w]=rim[Math.round(t*(rim.length-1))];
      return [bowl(x*r,y*r,d),c,w];
    });
    grid(paper,64,5,(u,t)=>{
      const [x,y]=contour(u);
      return [bowl(x*t,y*t,.027),t,k];
    });
  }
  // Lower cap and upper window sills.
  lathe([[waist+half,radius(waist+half),.54],[1.261,.322,.74],[1.28,.326,.52],
    [1.286,.405,.41],[1.309,.46,.71],[1.338,.456,1],[1.351,.441,1.13],
    [1.382,.386,1],[1.414,.257,.72],[1.423,.241,.54],[1.436,.258,.83],
    [1.471,.265,.9],[1.511,.253,1],[1.528,.228,.71],[1.528,.001,.42]]);
  // Raised studs on the small stone drum under the pavilion.
  for(let i=0;i<24;i++){
    const a=i*tau/24;
    grid(stone,8,5,(u,v)=>{
      const t=(v-.5)*pi,h=.022*Math.cos(t);
      return [polar(a+.082*Math.sin(u*tau)*Math.cos(t),.262+h*Math.cos(u*tau),
        1.472+.022*Math.sin(t)),.76+.3*v];
    });
  }
  // Six recessed, square openings between stone mullions.
  for(let k=0;k<6;k++){
    const a=(k+.5)*pi/3;
    function panel(x,y,d){
      return [x*Math.cos(a)+d*Math.sin(a),y,d*Math.cos(a)-x*Math.sin(a)];
    }
    function wall(l,r,b,h,tone){
      grid(stone,1,1,(u,t)=>[panel(u?r:l,t?h:b,.19),tone]);
    }
    wall(-.11,-.052,1.52,1.655,.76);
    wall(.052,.11,1.52,1.655,.76);
    const arch=u=>1.601+.021*Math.pow(Math.abs(Math.sin(u*tau)),.48);
    grid(stone,16,1,(u,t)=>[panel((u-.5)*.104,t?1.655:arch(u),.19),.58]);
    grid(stone,16,1,(u,t)=>[panel((u-.5)*.104,arch(u),.14+t*.05),.37,.15]);
    for(const side of [-1,1]){
      grid(stone,1,1,(u,t)=>[panel(.052*side,1.52+t*.081,.165-side*(u-.5)*.05),.38,.2]);
    }
  }
  lathe([[1.649,.001,.31],[1.649,.242,.51],[1.659,.259,.83],[1.666,.342,.42],
    [1.676,.368,.83],[1.713,.367,1.01],[1.724,.358,1.09],[1.749,.188,.76],
    [1.754,.17,.5],[1.761,.125,.51]]);
  // Two lobes of the bottle finial. The neck ends in a short flat lip.
  lathe([[1.759,.127,.52],[1.776,.162,.82],[1.81,.186,.94],[1.853,.199,1],
    [1.888,.195,.98],[1.925,.174,.95],[1.954,.137,.82],[1.968,.103,.56],
    [1.98,.12,.78],[2.008,.14,.93],[2.043,.147,1],[2.078,.143,1],
    [2.109,.129,1],[2.149,.091,.96],[2.183,.072,.96],[2.216,.061,.89],
    [2.292,.058,.93],[2.298,.064,.69],[2.316,.064,.89],[2.32,.058,1],[2.32,.001,.9]],8);

  function build(surface){
    const {pos,tone,heat,indices}=surface;
    const g=new BufferGeometry();
    g.setAttribute('position',new Float32BufferAttribute(pos,3));
    g.setAttribute(surface===stone?'color':'radius',new Float32BufferAttribute(tone,surface===stone?3:1));
    g.setAttribute('warm',new Float32BufferAttribute(heat,1));
    g.setIndex(indices);
    if(surface===stone)g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  }
  return {body:build(stone),paper:build(paper)};
}
