// 2018 US Civic sedan, local +Z is aft. All dimensions are in metres.
import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export function buildCivic(reflection,ao){
 const {PI,sin,cos,abs,min,max,sqrt}=Math,V=T.Vector3,L=T.MathUtils.lerp;
 const car=new T.Group(),shell=new T.Group(),bins=new Map(),wheels=[];
 car.name='2018 Civic Touring • Lunar Silver Metallic';shell.userData.rear=1;car.add(shell);
 const finish=(color,metalness=.05,roughness=.44)=>new T.MeshStandardMaterial({color,metalness,roughness,side:T.DoubleSide});
 const silver=finish(0x858d97,.70,.306),glass=finish(0x324044,.39,.152),seal=finish(0x141619),chrome=finish(0xe6e9e7,.73,.19),rim=finish(0xb9bec1,.58,.32),rubber=finish(0x171818,0,.85),red=finish(0x810916,.32,.23),stop=finish(0xc51a21,.36,.18),clear=finish(0x9daab5,.52,.16),reflector=finish(0x737c88,.52,.16),amber=finish(0xea8f19),dark=finish(0x414247);
 reflection(red,true);reflection(stop,true);reflection(silver,true);reflection(glass,true);glass.userData.smoked=true;silver.userData.lunar=true;silver.envMapIntensity=.72;glass.envMapIntensity=.31;
 function put(mat,g){
  if(!bins.has(mat))bins.set(mat,[]);
  if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i));
  g.deleteAttribute('uv');bins.get(mat).push(g)
 }
 function flush(group){
  for(let [m,list] of bins){
   const obj=new T.Mesh(mergeGeometries(list),m);obj.castShadow=true;obj.receiveShadow=true;group.add(obj);
   list.forEach(g=>g.dispose())
  }
  bins.clear()
 }
 function patch(m,n,k,point){
  let p=[],ix=[];
  for(let j=0;j<=k;j++)for(let i=0;i<=n;i++){
   p.push(...point(i/n,j/k));
   let a=j*(n+1)+i,b=a+n+1;if(i<n&&j<k)ix.push(a,a+1,b,b,a+1,b+1)
  }
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();put(m,g)
 }
 function edge(m,p,r=.005){
  put(m,new T.TubeGeometry(new T.CatmullRomCurve3(p.map(a=>new V(...a))),max(6,p.length*3),r,6,false))
 }
 function block(m,x,y,z,w,h,d){put(m,new T.BoxGeometry(w,h,d).translate(x,y,z))}
 function oval(m,x,y,z,w,h,d){put(m,new T.SphereGeometry(1,20,12).scale(w,h,d).translate(x,y,z))}
 function profile(p){
  const spline=new T.SplineCurve(p.map(a=>new T.Vector2(...a)));
  return z=>{let i=1;while(i<p.length-1&&z>p[i][0])i++;return spline.getPoint((i-1+T.MathUtils.clamp((z-p[i-1][0])/(p[i][0]-p[i-1][0]),0,1))/(p.length-1)).y}
 }
 // FC sedan. The side, hood, shoulder and end caps share the same boundary curves.
 const zf=-1.38,zr=1.32,front=-1.91,rear=1.93;
 const top=profile([[front,.809],[-1.55,.86],[-1.13,.888],[-.84,.91],[0,.945],[1.04,.994],[1.63,1.008],[rear,1.036]]);
 const width=profile([[front,.855],[-1.48,.893],[-1.1,.889],[0,.875],[1.32,.899],[1.73,.893],[rear,.87]]);
 const section=profile([[0,-.035],[.055,-.008],[.107,-.018],[.16,-.024],[.28,-.004],[.65,.004],[.78,-.008],[.84,.001],[.89,-.002],[1,-.055]]);
 const base=z=>.146+.082*max(0,abs(z)-1.53);
 const lower=z=>{let a=min(abs(z-zf),abs(z-zr));return a>.368?base(z):.315+sqrt(max(0,.368**2-a*a))};
 const side=(s,z,y,off=0)=>{
  const door=clamp01((1.02-abs(z))*6),line=.312+.119*clamp01((z+.97)/1.72);
  const scallop=door*(.014*Math.exp(-(((y-line-.067)/.038)**2))-.019*Math.exp(-(((y-line)/.067)**2))+.007*Math.exp(-(((y-top(z)+.106)/.032)**2)));
  return [s*(width(z)+section((y-base(z))/(top(z)-base(z)))+scallop+off),y,z]
 };
 const crown=t=>.031*(1-t*t)+.012*Math.exp(-(((abs(t)-.78)*12)**2));
 const deck=(t,z)=>[t*(width(z)-.055),top(z)+crown(t),z];
 patch(silver,80,62,(u,v)=>deck(u*2-1,L(-.97,rear,v)));
 block(seal,0,.224,0,1.43,.125,3.82);
 // Side elevation registered at the wheel hubs. The spine descends over the
 // rear axle and reaches the lip. The C pillars taper into the haunches.
 const roof=profile([[-1.33,.857],[-1.035,.932],[-.78,1.083],[-.45,1.259],[-.19,1.359],[.046,1.399],[.322,1.415],[.625,1.401],[.92,1.356],[1.24,1.285],[1.54,1.205],[1.84,1.132],[2.098,1.082],[2.263,1.072]]);
 const taper=z=>clamp01((z-1.24)/1.015);
 function clamp01(x){return max(0,min(1,x))}
 const half=z=>.812-(roof(z)-top(z))*.362-.127*taper(z)**2;
 const roll=z=>.043+.027*taper(z)-.04*taper(z)**4;
 const cap=(x,z,off=0)=>[x*half(z),roof(z)-roll(z)*x*x+off,z];
 const flank=(s,z,t,off=0)=>[s*(L(width(z)-.041,half(z),t)+.015*sin(t*PI)+off),L(top(z)-.014,roof(z)-roll(z),t),z];
 patch(silver,44,116,(u,v)=>cap(u*2-1,L(-1.33,2.205-.17*(2*u-1)**4,v)));
 for(let s of [-1,1]){
  for(let [start,end] of [[front,zf-.368],[zf-.368,zf+.368],[zf+.368,zr-.368],[zr-.368,zr+.368],[zr+.368,rear]]){
   patch(silver,56,32,(u,v)=>{let z=L(start,end,u);return side(s,z,L(lower(z+(u===0?.00001:u===1?-.00001:0)),top(z),v))})
  }
  for(let z0 of [zf,zr]){
   // Inner wheelhouse closes the opening behind the tyre from both sides.
   block(seal,s*.59,.288,z0,.04,.097,.739);
   patch(seal,54,1,(u,v)=>[s*.592,.314+.376*sin(PI*u)*v,z0+.376*cos(PI*u)*v]);
   patch(seal,52,1,(u,v)=>[s*(.882-v*.285),.315+.367*sin(PI*u),z0+.367*cos(PI*u)]);
   patch(silver,62,5,(u,v)=>{let r=.366+.047*v;return side(s,z0+r*cos(PI*u),.315+r*sin(PI*u),.016*(1-v)+.001)});
   for(let d of [-1,1]){
    patch(silver,4,6,(u,v)=>side(s,z0+d*(.366+u*.047),L(base(z0+d*.37),.315,v),.012*(1-u)));
    patch(rubber,8,3,(u,v)=>[s*L(.584,.833+.042*v,u),L(base(z0+d*.37)+.017,.32,v),z0+d*.366]);
    patch(seal,4,2,(u,v)=>[s*L(.61,.825,u),base(z0+d*.37)+.014,z0+d*(.367+.082*v)])
   }
  }
  patch(silver,136,20,(u,v)=>{
   let z=L(-1.33,2.035,u);
   let p=flank(s,z,v);
   if(z>rear){
    const t=(z-rear)/.105;
    p[0]-=s*.064*t*(1-v);p[1]+=.018*t*(1-v)
   }
   return p
  });
  // Swept upper chrome trim, deep black B pillar and fixed triangular quarter glass.
  function windowPt(z,t,d){
   let end=clamp01((z-.935)/.53);
   return flank(s,z,L(.047+.409*end**2,.973-.516*end**4,t),d)
  }
  function windowBand(a,b,m,lo=0,hi=1,d=.008){
   patch(m,52,10,(u,v)=>{let t=L(lo,hi,v);return windowPt(L(a[0]+a[1]*t,b[0]+b[1]*t,u),t,d)})
  }
  windowBand([-1.107,.16],[1.465,0],seal);
  windowBand([-.948,.205],[.156,-.066],glass,.061,.941,.013);
  windowBand([.264,-.058],[1.118,-.118],glass,.061,.94,.013);
  windowBand([1.184,-.119],[1.447,0],glass,.071,.897,.013);
  edge(chrome,Array.from({length:40},(_,i)=>windowPt(L(-.966,1.465,i/39),.995,.018)),.012);
  for(let z of [-.952,.201,1.157]){
   let last=z>1;
   const seam=new T.CatmullRomCurve3([[z,top(z)],[last?1.084:z-.025,.796],[last?.948:z<0?-.96:z-.027,.592],[last?.808:z<0?-.935:z-.038,.366],[last?.704:z<0?-.922:z-.045,last?.296:.257],[last?.587:z<0?-.92:z-.046,.257]].map(([u,v])=>new V(u,v,0)));
   edge(dark,[flank(s,z,.05,.01),flank(s,z,.018,.01),...seam.getPoints(48).slice(1).map(p=>side(s,p.x,p.y,.002))],.0025)
  }
  edge(dark,Array.from({length:27},(_,i)=>side(s,L(-.918,.59,i/26),.258,.004)),.0034);

  for(let z of [.018,.934]){
   const y=top(z)-.109,x=side(s,z,y)[0];
   oval(dark,x,y,z,.012,.032,.096);oval(silver,x+s*.016,y+.004,z,.025,.019,.111);
   edge(chrome,[-.08,0,.075].map(t=>[x+s*(.042-.014*abs(t)/.08),y+.009,z+t]),.004)
  }
  edge(seal,[flank(s,-.839,.16),[s*.928,.948,-.77]],.026);
  const ovalPow=x=>Math.sign(x)*abs(x)**.67;
  const mirror=(a,b)=>[s*(.937+.104*ovalPow(cos(a))*ovalPow(cos(b))),.965+.064*ovalPow(sin(b))+.009*cos(a),-.757+.078*ovalPow(sin(a))*ovalPow(cos(b))];
  for(let i of [-1,1])patch(i<0?seal:silver,32,8,(u,v)=>mirror(2*PI*u,i*v*PI*.5));
  patch(glass,32,6,(u,v)=>[s*(.937+.089*v*ovalPow(cos(2*PI*u))),.963+.047*v*ovalPow(sin(2*PI*u))+.009*v*cos(2*PI*u),-.674-.006*v*v]);
  edge(clear,[[s*1.024,.965,-.728],[s*1.008,.965,-.793],[s*.958,.965,-.83]],.006);
  // Creases leading from the door handles into the lamp corners.
  edge(silver,Array.from({length:46},(_,i)=>{let z=L(-1.32,s<0?1.29:1.905,i/45);return side(s,z,top(z)-.107,.002)}),.0045);
  if(s<0){
   const corner=t=>Math.sign(t)*abs(t)**.47;
   edge(dark,Array.from({length:49},(_,i)=>side(s,1.419+.112*corner(cos(i*PI/24)),.855+.077*corner(sin(i*PI/24)),.003)),.0023)
  }

 }
 for(let [a,b] of [[-1.041,-.143],[.776,2.034]]){
  const shield=(u,v,h)=>{let x=2*u-1,z=L(a,b,v)+(a<0?.084:-.055)*x*x;return cap(x*L(a<0?.937:.931,a<0?.902:.887,v),z,h)};
  patch(seal,40,22,(u,v)=>shield(u,v,.005));
  patch(glass,40,22,(u,v)=>shield(.016+.968*u,.023+.955*v,.008));
  if(a<0){
   for(const [left,right] of [[.045,.49],[.51,.895]]){
    const point=u=>shield(L(left,right,u),.028+.007*sin(u*PI),.011);
    const pivot=shield(left+.034,.007,.012);
    edge(seal,Array.from({length:18},(_,i)=>point(i/17)),.005);
    edge(seal,[pivot,shield(left+.096,.016,.015),point(.48)],.004);
    oval(seal,...pivot,.014,.007,.01)
   }
  }
  if(a>0){
   // A mipmapped grid keeps the fine heater wires from sparkling in motion.
   const c=document.createElement('canvas');c.width=c.height=1024;
   const g=c.getContext('2d');g.fillStyle='rgba(153,106,70,.35)';
   for(let k=0;k<12;k++)g.fillRect(49,162+60*k,926,1.5);
   const map=new T.CanvasTexture(c);map.anisotropy=8;map.colorSpace=T.SRGBColorSpace;
   const geom=new T.PlaneGeometry(1,1,40,22),p=geom.attributes.position;
   for(let i=0;i<p.count;i++)p.setXYZ(i,...shield(.5+p.getX(i),.5-p.getY(i),.0115));
   shell.add(new T.Mesh(geom,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide})));
   patch(stop,14,2,(u,v)=>shield(.41+.18*u,.89+.031*v,.014))
  }
 }
 // Keep a painted roof header between windscreen and moonroof.
 patch(seal,32,15,(u,v)=>cap((u-.5)*1.49,L(.025,.481,v),.004));
 patch(glass,32,15,(u,v)=>cap((u-.5)*1.445,L(.046,.46,v),.007));
 oval(silver,0,1.38,.708,.044,.023,.097);
 patch(silver,26,9,(u,v)=>[.039*cos(u*2*PI)*(1-v),1.383+.078*v,.708+.062*v+.092*(1-v)*sin(u*2*PI)]);
 // Wrap the fascia continuously from the centre to the fender cut at t=1.
 const backProfile=profile([[.18,2.16],[.26,2.251],[.384,2.285],[.506,2.316],[.574,2.306],[.611,2.249],[.72,2.232],[.81,2.226],[.841,2.262],[.93,2.258],[1.002,2.278],[1.062,2.244]]);
 function aft(t,y,d=0){
  const z=backProfile(y),a=abs(t),corner=a**10;
  const well=.078*clamp01((.51-a)*8)*min(clamp01((y-.58)*23),clamp01((.862-y)*29));
  const bevel=.072*a*a*(1-corner)*clamp01((.692-y)*6);
  return [t*side(1,rear,y)[0]+d*t*corner,y,z-.05*t*t-(z-.05-rear)*corner-well-bevel+d]
 }
 const rearHeight=t=>top(rear)+crown(t)+.008*(1-t*t);
 patch(silver,104,52,(u,v)=>{let t=u*2-1;return aft(t,L(base(rear),rearHeight(t),v))});
 patch(silver,104,12,(u,v)=>{
  let t=u*2-1,p=deck(t,rear),q=aft(t,rearHeight(t));
  return [L(p[0],q[0],v),L(p[1],q[1],v)-.009*sin(v*PI)*(1-t*t),L(p[2],q[2],v)]
 });
 const contour=(m,f,r)=>edge(m,Array.from({length:30},(_,i)=>f(i/29)),r);
 // Close the bumper return and the lower sill between the axles.
 patch(seal,92,3,(u,v)=>{const [x,y,z]=aft(2*u-1,base(rear));return [x,y,L(rear,z,v)]});
 for(let sign of [-1,1]){
  for(const [a,b] of [[front,zf-.368],[zf+.368,zr-.368],[zr+.368,rear]]){
   patch(rubber,32,3,(u,v)=>{const z=L(a,b,u);return [sign*L(.63,side(1,z,base(z))[0],v),base(z),z]})
  }
 }
 patch(seal,56,6,(u,v)=>aft((u*2-1)*(.69-.094*v),.189+.109*v,.007));
 contour(dark,u=>aft((u*2-1)*.606,.254,.013),.009);
 for(let s of [-1,1]){
  // Upper and lower guides meet at the outer corner of the C. The reversing
  // reflector sits behind a separate bank of vertical prisms on each side.
  const lens=(u,v,d=.012)=>{
   const yHi=1.054-.015*u-.101*u**3,yLo=.691+.049*u+.187*u**5;
   const t=L(.548+.217*v-.149*v**3,.998,u);
   const y=L(yLo,yHi,v),p=aft(s*t,y);
   p[2]-=.092*u**8;
   const k=T.MathUtils.smoothstep(t,.853,.999);
   const flankX=side(1,Math.min(p[2],rear),y)[0];
   p[0]=s*(L(abs(p[0]),flankX,k)+d*k*(1-.81*u**6));
   p[2]+=d*(1-k);
   return p
  };
  patch(red,56,16,(u,v)=>lens(u,-.006+1.013*v,.006));
  patch(red,56,20,(u,v)=>lens(u,v,.015));
  // Lid-mounted tips run inboard along the raised trunk lip.
  const tip=(u,v,d)=>aft(s*L(.36,.598+.103*(1-v),u),1.042+.008*u-(1-v)*(.012+.074*u**1.3),d);
  patch(seal,30,5,(u,v)=>tip(u,v,.009));
  patch(red,30,5,(u,v)=>tip(u,.058+.913*v,.013));
  patch(stop,30,4,(u,v)=>tip(u,.32+.332*v,.017));
  const prism=(u,v,d)=>lens(.014+(.405-.087*v)*u,.18+.528*v+.094*u*(1-v)-.057*v*u**3,d);
  patch(clear,22,10,(u,v)=>prism(u,v,.022));
  for(let i=1;i<7;i++)contour(i%2?chrome:reflector,v=>prism(i/7,v,.025),.0016);
  for(let v of [.32,.456,.593])contour(dark,u=>lens(.014+.32*u,v,.026),.0018);
  const guide=[[0,.101],[.22,.112],[.426,.143],[.556,.253],[.594,.505],[.485,.74],[.258,.807],[0,.826]];
  const path=new T.SplineCurve(guide.map(p=>new T.Vector2(...p)));
  const guidePt=(u,v,d)=>{let {x,y}=path.getPoint(u),t=path.getTangent(u);return lens(x-.059*t.y*v,y+.049*t.x*v,d)};
  patch(stop,70,6,(u,v)=>guidePt(u,v*2-1,.025));
  for(let v of [-1.2,1.2])contour(red,u=>guidePt(u,v,.026),.003);
  for(let j=0;j<4;j++)contour(red,u=>lens(.655+.278*u,.22+j*.147,.018),.002);
  contour(dark,v=>lens(0,v,.022),.004);
  contour(dark,u=>aft(s*.648*u,.928+.003*u,.008),.003);
  contour(seal,u=>aft(s*.568*u,.603+.096*u**9,.006),.004);
  contour(dark,u=>aft(s*(.422+.144*u),.805-.111*u,.006),.003);
  edge(dark,Array.from({length:21},(_,i)=>side(s,1.574+.314*i/20,.653+.224*i/20,.003)),.003);
  edge(dark,[cap(s*.87,1.963,.004),cap(s*.903,2.005,.004),cap(s*.926,2.054,.003),aft(s*.75,1.052,.005)],.0028);
  // Vented corner trim with red upright reflector, fins and silver chin.
  const vent=(u,v,d)=>aft(s*L(.653+.029*(1-v),.958-.009*v,u),.257+.127*v+.029*u-.024*(2*u-1)**6*(v-.5)*2,d);
  patch(seal,36,8,(u,v)=>vent(u,v,.009));
  for(let i=0;i<3;i++)contour(dark,u=>vent(u,.26+.21*i,.014),.004);
  patch(red,10,4,(u,v)=>vent(.779+u*.137,.135+v*.713,.018));
  contour(dark,u=>vent(u*.742,.535,.017),.009)
 }
 block(seal,0,.717,2.178,.328,.166,.018);
 block(dark,0,.827,2.232,.346,.016,.025);
 function badge(w,h,x,y,z,draw){
  const c=document.createElement('canvas');c.width=1024;c.height=512;let ctx=c.getContext('2d');ctx.scale(2,2);draw(ctx);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map,transparent:true,depthWrite:false,roughness:.38}));
  mesh.position.set(x,y,z);shell.add(mesh)
 }
 badge(.313,.156,0,.717,2.19,g=>{
  g.fillStyle='#eff2ec';g.fillRect(0,0,512,256);g.textAlign='center';g.fillStyle='#163254';
  for(let x of [59,453])for(let y of [26,231]){g.beginPath();g.arc(x,y,7,0,2*PI);g.fill()}
  g.fillStyle='#497577';g.fillRect(253,118,6,50);
  for(let i=-3;i<=3;i++){
   g.beginPath();g.moveTo(256,126);g.quadraticCurveTo(256+i*5,90,256+i*8,115+3*abs(i));g.fill()
  }
  g.fillStyle='#183252';
  for(let [a,b,c,x=256] of [['South Carolina',39,44],['USC',109,169,128],['018',109,169,384],['PALMETTO STATE',27,230]]){g.font='bold '+b+'px Arial';g.fillText(a,x,c)}
 });
 badge(.199,.087,-.423,.861,2.262,g=>{g.fillStyle='#303336';g.font='italic bold 121px Arial';g.shadowColor='black';g.shadowBlur=6;g.fillText('CIVIC',20,166);g.fillStyle='white';g.fillText('CIVIC',19,157)});
 function hmark(z,y){
  for(let s of [-1,1]){
   edge(chrome,[[0,y+.039,z],[s*.046,y+.035,z],[s*.047,y-.024,z],[s*.033,y-.035,z],[0,y-.036,z]],.005);
   edge(chrome,[[s*.027,y+.033,z],[s*.02,y,z],[s*.024,y-.033,z]],.007)
  }
  block(chrome,0,y-.002,z,.044,.012,.012)
 }
 oval(seal,0,.918,2.264,.053,.041,.009);
 hmark(2.275,.918);
 // The nose is lofted between the ends of the two fenders. Keep the
 // bumper foremost, with a raked grille above it and a rolled bonnet lip.
 const prow=profile([[.177,2.255],[.206,2.296],[.239,2.289],[.356,2.298],[.415,2.319],[.45,2.32],[.505,2.308],[.563,2.282],[.654,2.269],[.732,2.246],[.773,2.225],[.81,2.179]]);
 const lip=t=>.79+.019*t*t;
 const bell=x=>Math.exp(-x*x);
 function nose(t,y,d=0){
  const a=abs(t),k=a**6,reach=prow(y),end=side(1,front,y)[0];
  const shoulder=.021*bell((y-.459-.07*a*a)/.04)*a*a;
  const chin=.031*bell((y-.219)/.03)*a*a;
  const z=reach-.131*t*t-(reach-.131+front)*k+(shoulder+chin)*(1-k);
  return [t*(end*(1+.12*t*t*(1-k))+d*(.25+.75*k)),y,-z-d*(1-.74*k)]
 }
 patch(silver,112,62,(u,v)=>{let t=2*u-1;return nose(t,L(base(front),lip(t),v))});
 // Single continuous bonnet mesh from the cowl to the chrome brow.
 function bonnet(t,v){
  const a=abs(t),end=nose(t,lip(t)),p=deck(t,front);
  const z=L(-.97,end[2],v),q=deck(t,max(z,front));
  const f=clamp01((front-z)/max(.00001,front-end[2]));
  const ridge=bell((a-.69-.073*v)/.08),valley=bell((a-.58-.06*v)/.08);
  const relief=(.023*ridge-.018*valley)*sin(PI*v)**.68;
  const y=q[1]-f*(p[1]-end[1])*(.93+.07*f**6)+relief;
  return [L(q[0],end[0],f),y,z]
 }
 patch(silver,112,52,(u,v)=>bonnet(2*u-1,v));
 const led=finish(0xe5f2ff,.26,.18);led.emissive.setHex(0xbcd8ff);
 const piano=finish(0x161b23,.32,.19);
 const polished=finish(0xeef3f9,.87,.13);
 polished.envMapIntensity=1.86;polished.emissive.setHex(0x363837);
 // Wrap a recess in a painted chamfer, then step down to a darker back.
 function inlet(shape,depth,border){
  const insert=(u,v,h)=>shape(L(border,1-border,u),L(.088,.912,v),h);
  patch(seal,40,9,(u,v)=>insert(u,v,.006));
  for(let i of [0,1]){
   for(let swap of [true,false]){
    const at=(t,d)=>swap?shape(i,t,d):shape(t,i,d);
    patch(dark,38,3,(u,v)=>{
     const a=swap?i:u,b=swap?u:i;
     return shape(L(a,L(border,1-border,a),v),L(b,L(.088,.912,b),v),L(depth,.006,v))
    });
    patch(silver,38,3,(u,v)=>at(u,L(.001,depth,v)))
   }
  }
  return insert
 }
 const mouth=(u,v,d)=>nose((2*u-1)*(.487-.092*v-.012*(2*v-1)**8),.21+.15*v+.009*(2*u-1)**2,d);
 const lowerIntake=inlet(mouth,.017,.029);
 for(let i of [.29,.67])contour(dark,u=>lowerIntake(u,i,.014),.005);
 for(let i=1;i<14;i++)contour(seal,v=>lowerIntake(i/14,v,.012),.004);
 patch(seal,72,3,(u,v)=>nose((2*u-1)*.926,.177+.015*v,.006));
 patch(seal,72,3,(u,v)=>{
  const [x,y,z]=nose(2*u-1,base(front));
  return [x,y,L(front,z,v)]
 });
 // Dark upper grille, separate edge across the hood, horizontal chrome blade.
 const grill=(u,v,d)=>nose((2*u-1)*(.331+.16*v+.072*sin(v*PI)+.062*v**8),.482+.307*v+.036*(2*u-1)**6*(1-v),d);
 patch(piano,68,20,(u,v)=>grill(u,v,.008));
 for(let v of [.14,.29])contour(seal,u=>grill(u,v,.014),.008);
 for(let s of [-1,1]){
  contour(dark,u=>{let p=bonnet(s*(.867-.083*u),u);p[1]+=.002;return p},.003);
  contour(seal,u=>nose(s*u*.79,lip(u*.79)-.002,.004),.004);
  // The outer lens continues along the fender, tapering to a point
  // behind the hood cut. The amber marker is separate, below the lens.
  const lamp=(u,v,d=.008)=>{
   const t=L(.385+.103*v,1.117,u);
   const lo=.546+.068*u+.154*u**3,hi=.721+.075*u-.023*u**6;
   const y=L(lo,hi,v);
   d*=1-.498*clamp01((t-.817)*6);
   if(t<=1)return nose(s*t,y,d);
   return side(s,front+1.24*(t-1),y,d)
  };
  patch(piano,66,14,(u,v)=>lamp(u,v));
  patch(dark,50,7,(u,v)=>lamp(.045+.875*u,.198+.53*v,.012));
  for(let i=0;i<10;i++){
   const x=.049+.074*i;
   patch(piano,6,4,(u,v)=>lamp(x+.071*u,.215+.503*v,.017));
   patch(i%3?reflector:clear,6,4,(u,v)=>lamp(x+.059*u,.336+.30*v,.019+.013*sin(PI*u)*sin(PI*v)));
   contour(polished,u=>lamp(x+.057*u,.312+.034*u,.022),.0036);
   patch(polished,4,2,(u,v)=>lamp(x+.013+.026*u,.453+.053*v,.033))
  }
  contour(led,u=>lamp(.016+.91*u,.112+.494*u**7,.016),.005);
  contour(chrome,u=>lamp(.045+.785*u,.678,.021),.0026);
  contour(seal,u=>lamp(u,1,.009),.004);
  const marker=(u,v,d)=>side(s,L(-1.88,-1.672,u),.592+.015*u+(.036+.026*u)*(v-.5)*(.65+.35*sin(PI*u)**.4),d);
  patch(dark,20,4,(u,v)=>marker(u,v,.005));
  patch(amber,20,4,(u,v)=>marker(.04+.911*u,.09+.82*v,.008));
  const wing=(u,v,d)=>{
   const t=u*.887;
   const lo=.624+.005*u+.103*clamp01((u-.435)/.565)**.49+.034*u*u;
   const hi=.769+.015*clamp01((u-.327)*3.37)**2-.012*u**6;
   return nose(s*t,L(lo,hi,v),d+.006*sin(PI*v)+.004*sin(PI*min(1,v*3)))
  };
  patch(polished,68,8,(u,v)=>wing(u,v,.027));
  for(let v of [0,1])patch(dark,68,2,(u,w)=>wing(u,v,L(.009,.027,w)));
  contour(chrome,u=>wing(u,.93,.028),.0045);
  contour(chrome,u=>grill(.5+s*u*.5,.251,.011),.0035);
  contour(piano,u=>grill(.5+s*u*.5,.017,.007),.002);
  // Five-sided outer ducts, deep perimeter returns and separate fog optics.
  const fog=(u,v,d)=>{
   const t=L(.486+.112*(1-v),.862+.035*sin(v*PI)-.016*v,u);
   const lo=.248+.018*u+.033*u**7,hi=.385+.099*u-.016*u**7;
   return nose(s*t,L(lo,hi,v),d)
  };
  const vent=inlet(fog,.022,.051);
  for(let i=1;i<=3;i++)contour(dark,u=>vent(u*.52,i*.25,.014),.004);
  // The round lens sits in its own plane instead of stretching with the duct.
  const [cx,cy,cz]=vent(.676,.544,.014);
  const ring=(r,h,t)=>[cx+s*(.885*r*cos(t)+.466*h),cy+r*sin(t),cz+.466*r*cos(t)-.885*h];
  patch(seal,40,5,(u,v)=>ring(.069*v,.008,u*2*PI));
  patch(piano,40,3,(u,v)=>ring(.07,L(-.024,.009,v),2*PI*u));
  for(let [r,m,d] of [[.061,dark,.01],[.049,chrome,.012],[.043,seal,.014]])
   contour(m,u=>ring(r,d,u*2*PI),.004);
  patch(reflector,36,7,(u,v)=>ring(.041*v,.015+.011*(1-v*v),u*2*PI));
  contour(chrome,u=>ring(.03,.022,PI*(1.23+.55*u)),.003);
  contour(silver,u=>fog(u,0,.024),.006);
  edge(dark,[nose(s*.951,.662,.007),side(s,-1.91,.63,.004),side(s,-1.88,.607,.004)],.0018);
  edge(dark,[side(s,-1.79,.772,.004),side(s,-1.54,.826,.004),side(s,-1.246,.862,.004),side(s,-1.164,.87,.004),deck(s*.87,-1.134)],.002)
 }
 // Closed emblem pedestal follows the grille at its back. A thin face
 // keeps the badge behind the bumper even when viewed in profile.
 const bezel=(u,v)=>{
  const x=.072*cos(2*PI*u),y=.649+.058*sin(2*PI*u);
  return [x,y,L(-prow(y)+.008,-2.304,v)]
 };
 patch(piano,48,2,bezel);
 patch(seal,48,2,(u,v)=>[.072*v*cos(2*PI*u),.649+.058*v*sin(2*PI*u),-2.304]);
 hmark(-2.309,.649);
 flush(shell);
 // Rake the top of the rear panel inboard, leaving the lower bumper, axle
 // centres and wheelbase fixed. Deform the lamps and lettering together.
 for(const mesh of shell.children){
  const g=mesh.geometry,p=g.attributes.position;
  for(let i=0;i<p.count;i++){
   const z=p.getZ(i)+mesh.position.z,y=p.getY(i)+mesh.position.y;
   const fade=clamp01((z-1.77)/.405),height=clamp01((y-.695)/.365);
   const tailRise=.068*T.MathUtils.smoothstep(z,1.7,2.18)*(1-T.MathUtils.smoothstep(y,.195,.58));
   const brow=.03*T.MathUtils.smoothstep(-z,1.62,2.24)*T.MathUtils.smoothstep(y,.37,.71)*(1-.8*clamp01(abs(p.getX(i))/.845)**2);
   p.setY(i,p.getY(i)+tailRise-brow);
   p.setZ(i,p.getZ(i)-.099*height**1.58*fade*fade*(3-2*fade))
  }
  g.computeVertexNormals()
 }
 // 17 inch two-tone wheels, ventilated discs and machined faces on swept spokes.
 const wheel=new T.Group();
 const tire=[[.1,.21],[.108,.255],[.102,.299],[.076,.321],[-.076,.321],[-.102,.298],[-.108,.263],[-.1,.21]];
 patch(rubber,68,7,(u,v)=>{let [x,r]=tire[Math.round(v*7)];return [x,r*cos(u*2*PI),r*sin(u*2*PI)]});
 const disc=(m,x,r,d)=>put(m,new T.CylinderGeometry(r,r,d,56).rotateZ(PI/2).translate(x,0,0));
 disc(seal,-.033,.215,.13);disc(dark,.061,.159,.019);disc(dark,.071,.144,.005);disc(seal,.089,.079,.051);disc(chrome,.113,.037,.008);
 for(let r of [.215,.207,.264,.286])put(r>.24?rubber:chrome,new T.TorusGeometry(r,r>.24?.0018:.004,7,64).rotateY(PI/2).translate(.105,0,0));
 for(let x of [-.052,-.018,.018,.052])put(seal,new T.TorusGeometry(.32,.003,5,58).rotateY(PI/2).translate(x,0,0));
 for(let i=0;i<5;i++){
  const a=i*2*PI/5;
  for(let s of [-1,1]){
   const spoke=(u,v,x)=>{let r=.043+.17*u,t=a+s*(.13+.19*u+.196*v-.124*u*v)+.225*u*u;return [x+.011*sin(u*PI),r*cos(t),r*sin(t)]};
   patch(seal,10,3,(u,v)=>spoke(u,3.1*v-1.55,.095));
   patch(rim,10,2,(u,v)=>spoke(u,2.1*v-1,.106));
   patch(chrome,10,1,(u,v)=>spoke(u,v*.42+.77,.107))
  }
  oval(rim,.116,.052*cos(a),.052*sin(a),.006,.009,.009);
  oval(seal,.12,.052*cos(a),.052*sin(a),.006,.006,.006)
 }
 flush(wheel);
 for(let s of [-1,1])for(let z of [zf,zr]){
  let carrier=new T.Group(),rim=wheel.clone();carrier.position.set(s*.776,.321,z);carrier.add(rim);rim.scale.x=s;car.add(carrier);wheels.push({rim,carrier,front:z<0})
 }
 const shadow=new T.Mesh(new T.PlaneGeometry(3.38,6.14),new T.MeshBasicMaterial({map:ao,color:0x000000,transparent:true,opacity:.92,depthWrite:false}));
 shadow.rotation.x=-PI/2;shadow.position.y=.022;car.add(shadow);
 for(let x of [-.66,.66]){let q=shadow.clone();q.scale.set(.35,.81,1);q.position.set(x,.024,0);car.add(q)}
 car.userData.update=(d,turn,braking,reverse)=>{
  for(let {rim,carrier,front} of wheels){rim.rotation.x=-d/.321;carrier.rotation.y=front?turn:0}
  stop.emissive.setHex(braking?0xff0702:0x600002);clear.emissive.setHex(reverse?0x77756c:0)
 };
 return car
}
