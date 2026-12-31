import {buildShrubs} from './shrubs.js';
import {buildCivic} from './civic.js';
import * as T from 'three';
import {RGBELoader} from 'three/examples/jsm/loaders/RGBELoader.js';
import geo from './geo.json';
const $=id=>document.getElementById(id),V=T.Vector3, PI=Math.PI,{sin,cos,abs,hypot,min,max,round,floor}=Math,clamp=T.MathUtils.clamp,lerp=T.MathUtils.lerp;
let seed=439,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),pick=a=>a[floor(rand()*a.length)];
const mobile=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>1;
const renderer=new T.WebGLRenderer({canvas:$('world'),powerPreference:'high-performance',antialias:false});
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(66,1,.065,520),sun=new T.DirectionalLight(0xffdfb0,3.1),hemi=new T.HemisphereLight(0xe7f4ff,0xffe4c2,1.05);
scene.add(hemi,sun,sun.target);sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-43,right:43,top:43,bottom:-43,near:1,far:250});sun.shadow.camera.updateProjectionMatrix();
sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.000045;sun.shadow.normalBias=.013;sun.shadow.radius=1.08;
scene.fog=new T.FogExp2(0xcad4d9,.00252);
const tex={},loader=new T.TextureLoader();
const path=[[0,0],[-40,0],[-45,-2],[-46,-14],[-49,-18],[-58,-18],[-68,-16],[-74,-59],[-84.3,-118],[-85.5,-142],[-79.8,-416.8],[-95,-417.1],[-130,-417.8],[-225,-421.3],[-453,-422],[-555,-422.1],[-697,-422.7],[-870,-423.1],[-957,-423.4],[-960,-420],[-960,-367],[-966.35,-367]];
let distances=[0];for(let i=1;i<path.length;i++)distances.push(distances.at(-1)+hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]));
const total=distances.at(-1),D=i=>distances[i];
function sample(d){
 let i=1;while(i<path.length-1&&D(i)<d)i++;
 let f=(d-D(i-1))/(D(i)-D(i-1)),[a,b]=path[i-1],[c,e]=path[i];
 // On the park frontage the path bends towards the curb around the
 // mature trunk. Keep room for a full lateral step on the fence side.
 const z=lerp(b,e,f),inset=i===8?.57*sin(PI*clamp((-z-59)/30,0,1))**2:0;
 return [lerp(a,c,f)-inset,z]
}
function dir(d,r=3){let [x,z]=sample(d-r),[u,v]=sample(d+r);return Math.atan2(x-u,z-v)}
let foundation=null;
function slope(x){return -.022*clamp(-x-704,0,170)-.077*clamp(-x-879,0,159)-.022*clamp(-x-1038,0,200)}
// Blend the steeper Pickens climb back into the Greene plateau. Heights
// are relative estimates from the panoramas, not surveyed elevations.
function level(x,z){
 if(foundation!==null)return foundation;
 const t=clamp((-z-108)/193,0,1);
 return elevation(z)+slope(x)-10.1*(1.-t*t*(3.-2.*t))*clamp((x+312)/122,0,1)
}
function walkLevel(x,z){return x< -947&&x> -970&&z>-417?lerp(elevation(z)+slope(x),level(-960,-417)+4.18,clamp((z+417)/13,0,1)):level(x,z)}
function elevation(z){let t=clamp((-z-52)/369,0,1);return 15*t*t*(3-2*t)-min(4,max(0,-z-453)*.039)}
const materials=[],batches=new Map(),color=new T.Color(),aoTex=makeAO();
function mat(map,c=0xffffff,options={}){
 let normal=tex[map+'_nor_gl'];let m=new T.MeshStandardMaterial({vertexColors:true,map:tex[map]||null,normalMap:normal||null,normalScale:new T.Vector2(.6,.6),color:c,roughness:.84,side:T.DoubleSide,...options});
 materials.push(m);return m
}
let gravel,courtPaver,copper,plazaBrick,limestone,slab,form,plain,brick,asphalt,grass,concrete,pave,glass,bark,ao,metal,paint,light;
function makeAO(){
 const c=document.createElement('canvas');c.width=c.height=128;let g=c.getContext('2d'),gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'#000e');gr.addColorStop(.55,'#0007');gr.addColorStop(1,'#0000');g.fillStyle=gr;g.fillRect(0,0,128,128);return new T.CanvasTexture(c)
}
function batch(m,x,z){
 const key=m.id+':'+floor(x/76)+','+floor(z/76);
 let b=batches.get(key);if(!b)batches.set(key,b={m,p:[],uv:[],c:[],ix:[]});return b
}
function quad(m,a,b,c,d,col=0xffffff,u=1,v=1,shadow=1,baseY){
 const bin=batch(m,a[0],a[2]),k=bin.p.length/3;color.set(col);
 for(let [i,q] of [a,b,c,d].entries()){
  bin.p.push(q[0],q[1]+(baseY??level(q[0],q[2])),q[2]);let f=i<2?shadow:1;bin.c.push(color.r*f,color.g*f,color.b*f)
 }
 if(m===glass||m.userData.door){
  const W=hypot(b[0]-a[0],b[2]-a[2]),H=abs(c[1]-b[1]),seed=abs(a[0]*.139+a[1]*7.17+a[2]*.73);
  bin.pane??=[];for(let i=0;i<4;i++)bin.pane.push(W,H,seed);
  if(W>4.5&&H>1.8){
   let t=new V(b[0]-a[0],0,b[2]-a[2]).normalize(),n=new V(-t.z,0,t.x);
   if(m.userData.door)n.negate();
   mirrors.push({p:new V((a[0]+b[0])*.5,bin.p[k*3+1]+H*.5,(a[2]+b[2])*.5),n,t,w:W*.5,h:H*.5})
  }
 }
 if(m===gravel||m===courtPaver){
  const scale=m===gravel?1.38:3.12;
  for(let q of [a,b,c,d])bin.uv.push(q[0]/scale,-q[2]/scale)
 }else if(m===slab){for(let q of [a,b,c,d])bin.uv.push(q[0]/2.63,-q[2]/2.63)}else if(m===asphalt){
  for(let q of [a,b,c,d])bin.uv.push(q[0]/5.39,-q[2]/5.39)
 }else{
  if(m===brick&&c[1]!==b[1]){u=hypot(b[0]-a[0],b[2]-a[2])/2.56;v=abs(c[1]-b[1])/1.63}
  bin.uv.push(0,0,u,0,u,v,0,v)
 }
 bin.ix.push(k,k+1,k+2,k,k+2,k+3)
}
function deck(m,x,z,w,l,y,c=0xffffff,t=0,uv=0){
 const f=(a,b)=>[x+a*cos(t)+b*sin(t),y,z-a*sin(t)+b*cos(t)];
 quad(m,f(-w/2,l/2),f(w/2,l/2),f(w/2,-l/2),f(-w/2,-l/2),c,uv?w/uv:1,uv?l/uv:1)
}
function wall(m,x,z,X,Z,y,h,c=0xffffff,uv=0,sh=.76,base){
 let L=hypot(X-x,Z-z);quad(m,[x,y,z],[X,y,Z],[X,y+h,Z],[x,y+h,z],c,uv?L/uv:1,uv?h/uv:1,sh,base)
}
// Geometric sky visibility for projecting slabs. Index their actual footprints,
// choose the nearest cover per face, interpolate edge distances in world metres.
const covers=new Map(),masonry=[];
function registerCover(x,y,z,w,l,a){
 const c=cos(a),s=sin(a),u=w*.5,v=l*.5;
 const rx=abs(c)*u+abs(s)*v+3,rz=abs(s)*u+abs(c)*v+3;
 const slab={x,y:y+level(x,z),z,c,s,u,v};
 for(let i=floor((x-rx)/8);i<=floor((x+rx)/8);i++)
  for(let j=floor((z-rz)/8);j<=floor((z+rz)/8);j++){
   const k=i*4096+j;
   if(!covers.has(k))covers.set(k,[]);
   covers.get(k).push(slab)
  }
}
function shadeShelters(){
 const adjusted=new Map();
 for(const obj of masonry){
  const g=obj.geometry,p=g.attributes.position.array,m=obj.material;
  let edges,heights;
  for(let i=0;i<p.length;i+=12){
   const x=(p[i]+p[i+6])*.5,z=(p[i+2]+p[i+8])*.5,top=max(p[i+1],p[i+7]);
   const list=covers.get(floor(x/8)*4096+floor(z/8));if(!list)continue;
   let win,score=-1;
   for(const b of list){
    const dx=x-b.x,dz=z-b.z,h=b.y-top;
    if(h<-.12||h>16)continue;
    const du=b.u-abs(dx*b.c-dz*b.s),dv=b.v-abs(dx*b.s+dz*b.c);
    const reach=min(du,dv);
    if(reach< -min(3,.8+.2*h))continue;
    const weight=(.06+max(.04,min(5,reach)+.44)) / (.65+max(0,h));
    if(weight>score){score=weight;win=b}
   }
   if(!win)continue;
   if(!edges){edges=new Float32Array(p.length/3*4);heights=new Float32Array(p.length/3);heights.fill(999)}
   const b=win;
   for(let j=i;j<i+12;j+=3){
    const dx=p[j]-b.x,dz=p[j+2]-b.z,du=dx*b.c-dz*b.s,dv=dx*b.s+dz*b.c;
    edges.set([b.u+du,b.u-du,b.v+dv,b.v-dv],j/3*4);heights[j/3]=b.y-p[j+1]
   }
  }
  if(!edges)continue;
  g.setAttribute('coverEdges',new T.BufferAttribute(edges,4));g.setAttribute('coverY',new T.BufferAttribute(heights,1));
  if(!adjusted.has(m)){
   const shade=m.clone();
   shade.customProgramCacheKey=()=>m.customProgramCacheKey()+'-shelter';
   shade.onBeforeCompile=shader=>{
    m.onBeforeCompile(shader);
    shader.vertexShader='attribute vec4 coverEdges;attribute float coverY;varying vec4 eave;varying float below;\n'+shader.vertexShader.replace('#include <project_vertex>',`
     eave=coverEdges;below=coverY;
     #include <project_vertex>`);
    shader.fragmentShader='varying vec4 eave;varying float below;\n'+shader.fragmentShader.replace('#include <aomap_fragment>',`
     #include <aomap_fragment>
     float recess=min(min(eave.x,eave.y),min(eave.z,eave.w));
     float radius=max(.18,below*.54);
     vec4 vis=eave*inversesqrt(eave*eave+vec4(radius*radius));
     float blocked=clamp(.25*(vis.x+vis.y)*(vis.z+vis.w),0.,1.);
     vec3 upNormal=inverseTransformDirection(normal,viewMatrix);
     // A soffit receives reflected ground light, strongest at its open edges.
     float soffit=(1.-smoothstep(.02,.14,abs(below)))*smoothstep(.6,.97,-upNormal.y);
     // Visibility of the open hemisphere is smaller against a recess wall.
     float cavity=smoothstep(.0,1.,blocked);
     float under=mix(min(.95,blocked*.78+cavity*.16),smoothstep(-.45,5.,recess)*.69+.097,soffit);
     under*=1.-step(50.,below);
     reflectedLight.indirectDiffuse*=mix(vec3(1.),vec3(.105,.136,.185),under);
     reflectedLight.indirectSpecular*=1.-under*.92;
     // Broad irradiance from pale pavement facing the column or wall.
     // The available solid angle decreases towards the core of the arcade.
     float edgeBounce=(1.-abs(upNormal.y))*(1.-cavity*.86);
     reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.114,.107,.092)*edgeBounce*(1.-step(50.,below));
    `).replace('#include <opaque_fragment>',`
     outgoingLight*=1.-under*${m.userData.door?'.53':m===glass?'.39':'.025'};
     #include <opaque_fragment>`)
   };
   adjusted.set(m,shade)
  }
  obj.material=adjusted.get(m)
 }
 masonry.length=0;covers.clear()
}

function box(x,y,z,w,h,l,c,m=plain,t=0,uv=0){
 if(y>1.7&&h<1.75&&min(w,l)>.35&&w*l>1.1&&m!==light)registerCover(x,y,z,w,l,t);
 let pts=[[-1,1],[1,1],[1,-1],[-1,-1]].map(([a,b])=>[x+(a*w*cos(t)+b*l*sin(t))/2,z+(-a*w*sin(t)+b*l*cos(t))/2]);
 for(let i=0;i<4;i++)wall(m,...pts[i],...pts[(i+1)%4],y,h,c,uv);
 deck(m,x,z,w,l,y+h,c,t,uv);if(y>1){
  if(m===cement&&y===10.62&&w===117)deck(form,x,z,w,l,y,0xe6cdb6,t,2.45);
  else deck(m,x,z,w,l,y,c,t,uv)
 }
}
function tube(a,b,r,s,c,m=plain,n=7){
 let A=new V(...a),B=new V(...b),dir=B.clone().sub(A),len=dir.length();dir.normalize();
 let X=new V(abs(dir.y)>.95?1:0,abs(dir.y)>.95?0:1,0).cross(dir).normalize(),Y=dir.clone().cross(X);
 let ring=i=>X.clone().multiplyScalar(cos(i*2*PI/n)).addScaledVector(Y,sin(i*2*PI/n));
 for(let i=0;i<n;i++){let p=ring(i),q=ring(i+1),f=(a,v,r)=>a.clone().addScaledVector(v,r).toArray();quad(m,f(A,p,r),f(A,q,r),f(B,q,s),f(B,p,s),c,1/n,len/3,.8)}
}
function flush(){
 for(let {m,p,uv,c,ix,pane} of batches.values()){
  let g=new T.BufferGeometry();for(let [key,arr,n] of [['position',p,3],['color',c,3],['uv',uv,2]])g.setAttribute(key,new T.Float32BufferAttribute(arr,n));
  if(pane)g.setAttribute('panelSize',new T.Float32BufferAttribute(pane,3));
  g.setIndex(ix);g.computeVertexNormals();g.computeBoundingSphere();let mesh=new T.Mesh(g,m);
  if(m.userData.leafDepth)mesh.customDepthMaterial=m.userData.leafDepth;
  mesh.castShadow=!m.userData.distant&&![ao,paint,grass,asphalt,pave,light].includes(m);mesh.receiveShadow=m!==ao;scene.add(mesh);if([courtPaver,copper,plazaBrick,limestone,plain,cement,concrete,stucco,brick,pave,glass,metal,slab,form].includes(m)||m.userData.door)masonry.push(mesh)
 }
 batches.clear()
}
function sign(text,x,y,z,w,h,theta,bg='#124738',fg='#fff',font='Arial'){
 let c=document.createElement('canvas');c.width=1024;c.height=round(1024*h/w);let g=c.getContext('2d');
 g.fillStyle=bg;g.fillRect(0,0,c.width,c.height);g.strokeStyle=fg;g.lineWidth=4;g.strokeRect(7,7,1010,c.height-14);
 g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';g.font='bold '+floor(c.height*.59)+'px '+font;g.fillText(text,512,c.height*.52,950);
 let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;let s=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:t,side:T.FrontSide,emissiveMap:t,emissive:0x555555}));s.position.set(x,y+level(x,z),z);s.rotation.y=theta;s.castShadow=true;s.receiveShadow=true;scene.add(s)
}
function strip(m,a,b,w,off,y,col,uv=0){
 let [x,z]=a,[X,Z]=b,l=hypot(X-x,Z-z);if(l<.01)return;let n=Math.ceil(l/6),dx=(x-X)/l,dz=(z-Z)/l;
 for(let j=0;j<n;j++){
  let f=(i,k)=>[lerp(x,X,i/n)+(off+k*w/2)*dz,y,lerp(z,Z,i/n)-(off+k*w/2)*dx];
  quad(m,f(j,-1),f(j,1),f(j+1,1),f(j+1,-1),col,uv?w/uv:1,uv?l/n/uv:1)
 }
}
const streetCuts=[-555,-697,-863,-1029];
function road(a,b,w,name=''){
 let main=name==='Pickens'||name==='Greene',campus=name==='Greene'&&a[0]>-480;
 let y=main?.041:.022;
 strip(asphalt,a,b,w,0,y,0xf6f5f2,5);
 if(!name)return;
 for(let s of [-1,1]){
  if(name==='Pickens'&&a[1]===-130.38){
   // The east walk runs behind a verge. The west walk hugs the gutter.
   strip(pave,a,b,s>0?1.96:1.54,s>0?6.85:-5.44,.107,0xfffcf1,4.72);
   strip(concrete,a,b,.24,s*4.61,.127,0xe1dbcf,1.42);
   strip(concrete,a,b,.35,s*4.33,.053,0xd8ccbb,2.7);
   continue
  }
  let off=s*(w/2+1.64);
  strip(pave,a,b,3.3,off,.107,0xfffeef,6.6);
  strip(concrete,a,b,.27,s*(w/2+.07),.12,0xffffff,1);
  if(name!=="Pickens"||a[1]>-15.44)strip(paint,a,b,.12,s*(w/2-.27),y+.008,0xe0d9bd);
  if(!campus&&!(name==="Greene"&&a[0]<=-870)&&!(name==="Pickens"&&a[1]<=-130))strip(paint,a,b,.108,s*.122,y+.012,name==='Greene'&&a[0]<=-555?0xcfb471:name==='Pickens'?0xc59d4e:0xffbd45)
 }
}
function blocks(){
 for(let z=-870;z<400;z+=5)for(let [a,b] of [[-1516,-1238],[-1238,-1038],[-1038,-879],[-879,-874],[-874,-704],[-704,-312],[-312,-190],[-190,504]])deck(grass,(a+b)*.5,z,b-a,5,0,0x819a66,0,4.3)
 for(let [name,p] of geo.roads)for(let i=1;i<p.length;i++)road(p[i-1],p[i],7);
 // Overlap the short transition at the bend by the park gate.
 deck(asphalt,-83.65,-70.57,9.17,.63,.039,0xf6f5f2,.147,5);
 for(let side of [-1,1]){
  deck(pave,-83.65+side*6.18,-70.57-side*.926,3.24,.48,.104,0xfffeef,.147,6.6);
  deck(concrete,-83.65+side*4.61,-70.57-side*.69,.27,.48,.116,0xffffff,.147,1)
 }
 let P=[[-40,250],[-75.87,-15.44],[-83.65,-70.57],[-91.1,-118],[-92.23,-130.38],[-86,-424],[-75,-800]];
 let G=[[175,-425],[-86,-424],[-130,-425],[-225,-428.48],[-453,-429.11],[-555,-429.4],[-697,-429.88],[-873,-430.3],[-1280,-432]];
 for(let [p,w,name] of [[P,9.2,'Pickens'],[G,10.8,'Greene']])for(let i=1;i<p.length;i++)road(p[i-1],p[i],w,name);
 for(let [i,x] of streetCuts.entries())road([x,-700],[x,-70],i===2?29:12,'cross');
 road([-327,-81],[200,-178],21,'cross');
 // Repave junctions over the joining sidewalk ends.
 for(let x of streetCuts){
  let width=x===-863?29:12;
  for(let s=-12;s<=12;s+=4)deck(asphalt,x,-430+s,width,4,.124,0xf6f5f2,0,4);
  deck(asphalt,x,-430,width+7,10.62,.127,0xf6f5f2,0,5);
 
  let w=x===-863?30:13;
  if(x===-863){
   for(let s of [-1,1])for(let e of [-1,1]){
    deck(paint,x,-430+7.25*s+1.63*e,29.16,.177,.169,0xe6e1d7);
    deck(paint,x+s*16.5+1.49*e,-430,.172,10.72,.171,0xe6e1d7)
   }
   continue
  }
  for(let i=-w/2;i<w/2;i+=.95)deck(paint,x+i,-422.8,.48,3.6,.132,0xe5e2d6);
  if(x!==-697)for(let s of [-1,1])for(let k=0;k<11;k++)deck(paint,x+s*(w/2+1.5),-435+k,3.3,.5,.133,0xf4f0de)
 }
 for(let i=-12;i<=12;i+=3)deck(asphalt,-91+i,-124-i*.18,3,21,.124,0xf6f5f2,0,4)
 // Keep the diagonal Blossom sidewalks from continuing through Pickens.
 for(let side of [-1,1]){
  let z=side<0?-137.65:-111.54,x=side<0?-92.09:-90.08;
  for(let j=-2;j<=2;j++)deck(asphalt,x+1.82*j,z-.332*j,1.874,6.21,.146,0xf6f5f2,.181,4);
  for(let j of [-1,1])deck(paint,x,z+j*1.46,8.91,.139,.169,0xdedcce,.181)
 }
 deck(asphalt,-86,-424,9.2,18,.125,0xf6f5f2,0,4)
 deck(asphalt,-86,-424,16,10.6,.127,0xf6f5f2,0,4)
 // Blossom runs diagonally across a curved height field. Lay each stripe on a short slab.
 for(let j=0;j<32;j++){
  let z=-138.12+j*.846,x=-84.2+(z+118)*.057;
  deck(asphalt,x,z,5.29,.867,.16,0xeeeeea,-.057,4.72);
  if(j>2&&j<29)for(let side of [-1,1])deck(paint,x+side*1.67,z,.143,.85,.183,j%6?0xe5dfd1:0xbdb4a9,.057)
 }
 for(let z of [-137.4,-112.15]){
  let x=-84.2+(z+118)*.057;
  deck(pave,x,z,4.12,1.66,.195,0xe6d4b6,-.06,2);
  for(let j=0;j<3;j++)for(let i=0;i<22;i++)deck(plain,x-1.02+i*.093,z+j*.1,.043,.044,.201,0xcb9e62)
 }
 
 
 for(let z=-60;z<31;z+=5)deck(asphalt,9,z,120,5,.031,0xe0deda,0,8);
 strip(asphalt,[-46,-18],[-73,-15],7,0,.05,0xb3adab,5);
 for(let i=-16;i<24;i++)for(let z of [6,15,-7]){
  if(z<0&&(i<-14||i>=-8&&i<=-6))continue;deck(paint,2.8*i,z,.103,5.1,.044,0xf0ece0);
  if(z!==15)box(2.8*i+1.4,.055,z+Math.sign(z)*1.7,1.65,.11,.17,0xaaa69d)
 }
 for(let x=-46;x<21;x+=5)deck(pave,x,-14,5,6,.086,0xe7e0d2,0,4)
 
}
// Hipped roofs are defined in building space, with the ridge along the long axis.
function hipRoof(x,z,w,l,y,rise,roof=0x535050){
 let a=w/2+.33,b=l/2+.33,dx=max(0,a-b),dz=max(0,b-a);
 for(const s of [-1,1]){
  const end=[x+dx*s,y+rise,z+dz*s],other=[x-dx*s,y+rise,z-dz*s];
  quad(plain,[x-a,y,z+b*s],[x+a,y,z+b*s],dx?(s>0?end:other):end,dx?(s>0?other:end):end,roof);
  quad(plain,[x+a*s,y,z-b],[x+a*s,y,z+b],dz?(s>0?end:other):end,dz?(s>0?other:end):end,roof)
 }
 box(x,y-.22,z,2*a,.22,2*b,0xddd4bd);
 box(x,y-.28,z,2*a-.25,.07,2*b-.25,0x716857)
}
function architecture(){
 for(let [name,type,H,p] of geo.buildings){
  if(name.startsWith('Koger')||name.startsWith('Methodist Student')||['LeConte College','Singley Apartments','Petigru College','Williams-Brice College of Nursing'].includes(name))continue;
  let home=name==='1600 Park Circle',modern=name.startsWith('Russell')||name.startsWith('Koger')||name.startsWith('Jones'),small=['house','bungalow','detached','semidetached_house'].includes(type);
  if(name.startsWith('Russell'))H=8.45;
  let h=H||(type==='service'?3.13:small?6.2:11),low=home?3.45:0,levels=home?12:name.startsWith("Russell")?4:max(1,round(h/3.7)),fh=(h-low)/levels;
  let cx=p.reduce((s,q)=>s+q[0],0)/p.length,cz=p.reduce((s,q)=>s+q[1],0)/p.length;
  if(type==='service'&&!H)levels=3; // Keep the seeded window sequence stable.
  let area=p.reduce((s,[x,z],i)=>s+x*p[(i+1)%p.length][1]-z*p[(i+1)%p.length][0],0);
  let beige=name==='Wade Hampton'||home||modern||name.startsWith('Williams')||rand()<.18;
  let col=home?0xffebcc:beige?0xdccdb4:pick([0xb78f82,0xb9ada2,0xc39587,0xc4a398,0x9d8984]);
  if(name==='Patterson Hall'||name==='Sims'||name==='Carolina Heights'){beige=true;col=0xfff7ec}
  if(name.includes('McClintock')||name==='Preston Residential College'){beige=true;col=0xffebc7}
  if(name.startsWith('Sumwalt')){beige=false;col=0xe9bba1}
  if(name==='Wade Hampton')col=new T.Color(0xfff3db).multiplyScalar(1.34);
  // The parish hall between the sanctuary and the eastern block is one storey.
  if(name==='Greene Street United Methodist Church'){
   beige=false;col=0xc68d75;
   h=5.64
  }
  if(name==='South Tower'){beige=true;col=0xf6f1e7}
  const mission=name==='International Friendship Ministries';
  if(mission){beige=false;col=0xe1a590;h=4.24}
  if(small&&cx>-80&&cx< -59&&cz<-199&&cz>-283){
   beige=cz< -245&&cz>-267;
   col=beige?0xfff9e8:0xe2a489
  }
  // A concave footprint cannot be roofed with a centre fan. Keep the real
  // re-entrant corners open and level the eaves above the Pickens grade.
  const pickens=cx>-197&&cx<0&&cz< -156&&cz> -415;
  if(pickens||cz<-374&&cz>-470&&cx<-720)foundation=level(cx,pickens?(min(...p.map(q=>q[1]))+max(...p.map(q=>q[1])))/2:cz);
  for(const tri of T.ShapeUtils.triangulateShape(p.map(([a,b])=>new T.Vector2(a,b)),[])){
   const [A,B,C]=tri.map(j=>[p[j][0],h,p[j][1]]);
   quad(plain,A,B,C,C,0x6b6860)
  }
  for(let i=0;i<p.length;i++){
   let [x,z]=p[i],[X,Z]=p[(i+1)%p.length],len=hypot(X-x,Z-z);if(len<.02)continue;
   let dx=(X-x)/len,dz=(Z-z)/len,nx=dz*Math.sign(area),nz=-dx*Math.sign(area);
   let pt=(f,o)=>[x+f*dx+nx*o,z+f*dz+nz*o];
   let panel=(m,from,to,off,y,ht,c,uv=0,sh=.83)=>wall(m,...pt(from,off),...pt(to,off),y,ht,c,uv,sh);
   if(small&&cx>-80&&cx< -59&&cz< -245&&cz>-267){
    const white=new T.Color(0xfffdf3).multiplyScalar(1.7);
    panel(plain,0,len,0,low,h-low,white,4,.93);
    for(let k=.24;k<h-.44;k+=.227)panel(plain,0,len,.009,k,.019,0xd1cdc8)
   }else panel(beige?stucco:brick,0,len,0,low,h-low,col,beige?4:2.7,.77);
   if(foundation!==null&&low===0)panel(concrete,0,len,0,-3.2,3.2,0xb7afa2,2.75);
   if(len>4.3&&(home||name==='Patterson Hall'||name==='Sims'||name==='Wade Hampton'||name==='Carolina Heights'||name==='Woodrow'||name==='Preston Residential College')){
    const [a,b]=pt(len/2,.08),rot=-Math.atan2(dz,dx);
    box(a,h-.01,b,len+.25,.225,.48,0xe5dbca,cement,rot,2.4);
    box(a,h-.19,b,len+.13,.10,.32,0x766b5e,plain,rot);
    if(home)box(a,3.21,b,len+.23,.29,.38,0xd7cab9,cement,rot,2.1)
   }
   if(len<1.8)continue;
   let near=h>=17||home||min(abs(z+429),abs(Z+429))<106||min(abs(x+86),abs(X+86))<94;
   if(!mission)panel(plain,0,len,.05,h-.53,.69,0xd4c7af);
   if(!near)continue;
   if(type==='service'&&!H){
    for(let j=0;j<max(1,round(len/3.35))*levels;j++)rand();
    continue
   }
   let n=max(1,round(len/(home?3.65:3.35))),spacing=len/n;
   if(mission){
    for(let j=0;j<n*levels;j++){rand();if(abs(x+86)<20&&rand()**2*.95>.05)rand()}
    continue
   }
   for(let k=0;k<levels;k++){
    let base=low+k*fh;
    // Two deep storeys at Greene, including the lower returns visible
    // when walking along the brick frontage. Keep the seeded layout.
    const union=name.startsWith('Russell');
    if((union&&k%2)||(name==='Greene Street United Methodist Church'&&k>0)){
     for(let j=0;j<n;j++){rand();if((abs(z+429)<26||abs(x+86)<20)&&rand()**2*.95>.05)rand()}
     continue
    }
    if(home||modern||k===0||k===levels-1)panel(plain,0,len,.07,base,.21,home?0xc2a886:0xc9baa4);
    // The street end of the apartment tower is a blind wall. Keep
    // the original random sequence for the rest of the neighbourhood.
    if(name==='Patterson Hall'&&x> -110&&X> -110&&z> -270&&Z> -270&&k<2){
     for(let j=0;j<n;j++){rand();if(abs(x+86)<20&&rand()**2*.95>.05)rand()}
     if(k===1&&len>8)panel(glass,len*.62,len*.62+1.51,.061,base+.24,1.77,0x385064);
     continue
    }
    if(home&&x< -45&&X< -45){
     for(let j=0;j<n;j++){rand();if(rand()**2*.95>.05)rand()}
     if(!k)for(let y of [1.12,2.17,3.16])panel(plain,0,len,.104,base+y,.1,0xbfae93);
     continue
    }
    for(let j=0;j<n;j++){
     let f=(j+.5)*spacing,w=spacing*(home?.57:modern?.94:.48),left=f-w/2,right=f+w/2,bot=base+fh*.25,wh=fh*(home?.48:.55);
     if(union){bot=base+(k?.92:.33);wh=k?1.84:3.23}
     if(!k&&name==="Carolina Heights"){bot+=.42;wh-=.42}
     panel(plain,left-.10,right+.10,.035,bot-.105,wh+.23,home?0xb4a998:0xa49c91);
     panel(glass,left,right,.067,bot,wh,pick([0x506170,0x3b4b54,0x5b6b78,0x293640,0x657078,0x29333b]));
     panel(plain,f-.031,f+.031,.083,bot,wh,home?0x5c5952:0xa7a6a1);
     if(home||abs(z+429)<26||abs(x+86)<20){
      if(!home)panel(plain,left,right,.086,bot+wh*.7,.052,0xb8b2a8);
      let [a,b]=pt(f,.125);box(a,bot-(home?.086:.14),b,w+(home?.14:.29),home?.079:.14,home?.17:.28,home?0xcbb798:0xc5b59e,plain,-Math.atan2(dz,dx));
      let drop=rand()**2*.95;
      if(drop>.05)rand(); // Preserve the street layout seed. Blinds now sit behind the glazing.
      if(!home&&k<7){
       const angle=-Math.atan2(dz,dx),trim=home?0xe6d8c3:beige?0xf3ecdc:0xc2b9a7;
       for(const k of [left-.043,right+.043]){
        const [x,z]=pt(k,.078);box(x,bot,z,.092,wh+.04,.128,trim,plain,angle)
       }
       box(a,bot+wh,b,w+.26,.118,.246,trim,plain,angle);
       panel(plain,left,right,.072,bot+wh-.05,.05,0x464443);
       panel(plain,left-.12,right+.12,.013,bot-.196,.055,0x675444)
      }
      if(home){
       // Shallow convex cement eyebrows over dark, recessed sash.
       const arc=(t,d)=>{const [u,v]=pt(left+w*t,d);return [u,bot+wh+.072+(k?.295:.20)*sin(t*PI),v]};
       for(let i=0;i<8;i++){
        const u=i/8,v=(i+1)/8,A=arc(u,.192),B=arc(v,.192);
        quad(plain,arc(u,.016),arc(v,.016),B,A,0x94816d);
        quad(plain,A,B,[B[0],B[1]+.101,B[2]],[A[0],A[1]+.101,A[2]],0xeedbbd)
       }
       if(!k){
        let rot=-Math.atan2(dz,dx);
        box(a,bot-.54,b,w+.41,.48,.42,0xe4ceae,cement,rot,2);
        for(let t of [left-.108,right+.108]){
         let [u,v]=pt(t,.165);
         box(u,bot-.54,v,.17,wh+1.19,.36,0xf1dcbd,cement,rot,2)
        }
        box(a,bot+wh+.53,b,w+.41,.161,.46,0xe9d6b8,cement,rot,2)
       }
      }
     }
    }
   }
   if(len>8&&!home&&!modern&&abs(z+430)>33&&abs(x+90)>22){let u=len/2;panel(glass,u-1,u+1,.09,.07,2.8,0x172d35);panel(plain,u-.04,u+.04,.11,.07,2.8,0xe2d3bd);let [a,b]=pt(u,1.6);deck(pave,a,b,3.5,3,.118,0xbbb6ad,-Math.atan2(dz,dx),3)}
  }
  if(name==='Sims')hipRoof(-107.95,-313.1,12,37.5,h+.23,2.82);
  if(name==='Wade Hampton'){
   hipRoof(-107.7,-366.8,11.25,70.7,h+.23,2.61);
   hipRoof(-99.2,-373.2,9.8,32.2,h+.23,2.04)
  }
  if(name==='Woodrow'||name==='Preston Residential College'){
   const preston=name==='Preston Residential College';
   for(const x of preston?[-460.35,-368.12]:[-345.1,-281.36])
    hipRoof(x,preston?-463.51:-458.7,15,preston?29.7:23.1,h+.23,2.61);
   if(preston){
    hipRoof(-414.36,-459.56,78.2,15.3,h+.22,2.55);
    hipRoof(-414.04,-451.89,12.7,11.4,h+.23,1.78)
   }else hipRoof(-313.26,-464.71,49.2,9.23,h+.22,1.72)
  }
  foundation=null;
 }
 box(-15,3.27,-29,61.5,.33,16,0xb3a183);
 box(-14,.05,-31,44,3.25,7,0x8a7967,concrete,0,3);
 for(let x of [-41.5,-27,-12.65,1.65,11.16]){
  box(x,2.99,-23.04,1.38,.065,.271,0x928b75,metal);
  box(x,2.966,-23.04,1.29,.031,.198,0xbfb496)
 }
 for(let x=-44;x<16;x+=4.8){
  box(x,.045,-22,.684,.27,.676,0xb4a690,cement,0,1.52);
  box(x,2.89,-22,.773,.367,.842,0xb2a993,cement,0,1.64);
  box(x,3.014,-25.09,.61,.264,7.24,0xb6a994,cement,0,2);
  deck(ao,x,-22,1.92,2.43,.057,0x000000);
  deck(paint,x,-24.47,.063,5.42,.058,0x999892)
 }
 box(-15.1,3.1,-21.16,61.36,.24,.61,0xc1ae97,cement,0,2.4);
 for(let x=-35;x<8;x+=4.78){
  box(x,.21,-27.44,.12,2.95,.18,0x7f756b,cement,0,1.4);
  box(x+1.19,.85,-27.45,1.89,.086,.124,0x9c9383);
  box(x+1.55,2.86,-26.26,2.3,.062,.28,0x938c73)
 }
 for(let x=-44;x<16;x+=4.8)for(let z of [-22,-35])box(x,.04,z,.55,3.4,.55,0xc6b49d);
 for(let x of [-32,-15,1.5])for(let z of [-17.5,-40])for(let k of [-2.7,2.7])box(x+k,.02,z,.48,3.52,.55,0xb3a594);
 // Sunny forecourt and dark open bays behind the columns.
 for(let x=-43;x<15;x+=4.8)deck(ao,x,-23.6,8.9,14,.045,0x000000);
 place('dumpster',-27.9,-13.25,0,[2.6,1.26,1.69],.095);
 // Blue open skip in the access aisle nearest the southwest facade.
 box(-20,.138,-8.46,6.19,.19,2.15,0x343a46,metal);
 for(let d of [-1,1]){
  box(-20,.26,-8.46+d*1.03,6.09,1.34,.09,0x24499c,metal);
  box(-20,.31,-8.46+d*1.14,6.09,.068,.073,0x1e3881,metal);
  for(let i of [-2.33,2.33]){
   box(-20+i,1.39,-8.46+d*1.083,.409,.097,.035,0xccc4a8,metal);
   box(-20+i,1.38,-8.46+d*1.11,.127,.096,.032,0xb55432,metal);
   tube([-20+i,.062,-8.46+d*.756],[-20+i,.286,-8.46+d*.756],.181,.187,0x29292b,metal,8)
  }
  box(-20,1.58,-8.46+d*1.03,6.24,.085,.16,0x234079,metal);
  box(-20+3*d,.26,-8.46,.1,1.35,2.11,0x183992,metal);
  for(let i=-2.76;i<=2.82;i+=.69)box(-20+i,.27,-8.46+d*1.111,.112,1.33,.121,0x2e569f,metal)
 }
 deck(ao,-20,-8.46,9.24,4.42,.055,0x000000);
 deck(ao,-20,-8.46,7.71,3.38,.057,0x000000);
 deck(ao,-27.9,-13.25,5.11,3.48,.057,0x000000);
 for(let x of [-22.46,-17.55])for(let j=0;j<4;j++)deck(paint,x,-6.73+j*.78,1.44,.083,.059,0x678daf,-.46);
 for(let x=-16;x>-23;x-=3.28)deck(paint,x,-7.16,.111,5.92,.06,0x739ed4);
 for(let x=-15;x>-17;x-=1.15)deck(paint,x,-12.81,.085,3.48,.096,0xdac48f,.45);
 place('junction-cabinet',-9.5,-10.3,0,[3.6,.88,3],.06);
 box(-9.5,.2,-10.26,2.53,1.88,1.11,0xa6aeb1,metal);
 box(-9.5,.22,-10.25,2.58,.55,1.15,0x222831);
 for(let i=0;i<23;i++)box(-9.75,.898+i*.034,-9.69,1.56,.018,.04,0x565b5f);
 for(let x of [-44,-25,-5,14])tree(x,26,14+rand()*4,true,true);
 for(let i=0;i<20;i++)hedge(-62,-6+i*1.99,PI/2,[1,.89,1.2],.04);
 for(let x of [-84,-91,-94,-89,-98,-99])tree(x,-28+rand()*53,16+rand()*6,true,true);
 
 for(let x of [-11,-8])tube([x,.04,-10],[x,1.32,-10],.073,.073,0xffdf96);
 for(let [x,front] of [[-36.51,-17.26],[-20.16,-17.68],[-3.16,-17.23]]){
  box(x-1.29,3.36,front-.12,.29,41.61,.45,0xe1caaa,cement,0,2);
  for(let y=3.54;y<44;y+=3.46){
   box(x,y,front-1.87,2.73,.22,4.07,0xcfb89a);
   box(x,y+.24,front-3.65,2.59,3.16,.07,0x4e473f);
   box(x,y+1.19,front+.1,2.69,.059,.07,0xa8957a);
   for(let k=-1.22;k<1.28;k+=.147)box(x+k,y+.19,front+.1,.032,1,.039,0xae9172)
  }
 }
 for(let x of [-5.6,-8.4,-11.2,-14])deck(paint,x,-7,.11,5.3,.052,0x4682b4);
 box(-111,0,-16,21,8,66,0xf1e7d5,concrete,0,6);
 box(-111,7.92,-16,21.42,.157,66.31,0xded4c0);
 for(let z=-45;z<16;z+=3)for(let y of [1,4.5]){
  box(-100.32,y-.08,z+.67,.311,.13,1.52,0xbeb6a4);
  box(-100.36,y+1.27,z+.67,.137,.047,1.372,0x675f57);
  for(let j of [-1,1])box(-100.376,y,z+.67+j*.714,.244,2.03,.089,0xc8b99e)
 }
 for(let z=-45;z<16;z+=3)for(let y of [1,4.5])wall(glass,-100.4,z,-100.4,z+1.35,y,2,0x364555);

 // West campus is drawn on a separate foundation.
}
const shrubSites=[];
let showShrubs;
function hedge(x,z,angle,[length,height,width],base){
 const saved=seed;
 seed=floor(abs(sin(x*1.5+z*3.37))*1e7);
 const n=Math.ceil(length*2/.69);
 for(let k=0;k<n;k++){
  const u=((k+.5)/n-.5)*2*length;
  leaves(x+u*cos(angle),base+.57*height,z-u*sin(angle),.53+.22*width,7,.78+rand()*.18,base)
 }
 seed=saved
}
function leaves(x,y,z,r,n,shade=1,ground){
 // Keep the route's other seeded choices stable when swapping foliage assets.
 const angle=rand()*PI*2;
 for(let i=0;i<n*6;i++)rand();
 let bottom=ground??(x< -93&&x> -98&&z> -414&&z< -389?.852:max(.09,y-.72*r));
 let height=max(.38,(y-bottom)*1.18+.53*r);
 shrubSites.push({x,y:level(x,z)+bottom,z,width:r*1.23,height,angle,style:floor(angle*1.43)%3,gain:shade});
 deck(ao,x,z,1.41*r,1.33*r,bottom+.016,0x100a05)
}
// Custom trees still participate in chase-camera obstruction tests.
const parkStems=[{x:-74.99,z:-74.1},{x:-71.81,z:-66.64}];
const planted=[];
function nature(){
 for(let [x,z] of [[-58,1],[-63,-30],[-56,20],[-98,-42],[-97,-8],[-99,27],[-43,27],[-17,29],[7,31],[29,-12],[39,27]])tree(x,z,14+rand()*4);
 for(let z=-49;z>-411;z-=11+rand()*7){
  if(abs(z+125)<22)continue;
  let c=z>-130?-75+.15*(z+15):-92-(z+130)*.021;
  for(let s of [-1,1])tree(c+s*(8.4+rand()*.8),z+rand()*4,9+rand()*6);
 }
 for(let x=-104;x>-1025;x-=10+rand()*7){
  if(streetCuts.some(X=>abs(X-x)<(X===-863?21:11)))continue;
  for(let s of [-1,1])if(x>-891||s<0)tree(x,-429+max(0,x+225)*.032+s*(10+rand()*3),10+rand()*6)
 }
 for(let [x,z] of geo.trees)if((z<-452||z>-399&&x<-127)&&z<-280&&x>-870)tree(x,z,10+rand()*7,false);
 for(let i=0;i<48;i++)tree(-121+rand()*211,58+rand()*45,11+rand()*9,false);
 for(let i=0;i<44;i++)tree(-53+rand()*64,-71-rand()*35,9+rand()*7,false);
 for(let i=0;i<21;i++)tree(-93-rand()*4,-46+rand()*112,11+rand()*7);
 for(let i=0;i<23;i++)tree(-710-rand()*125,-405+rand()*13,11+rand()*7);
 for(let i=0;i<16;i++)tree(-937-rand()*99,-452-rand()*12,9+rand()*8);
 for(let i=0;i<22;i++)tree(-68+rand()*20,-365+rand()*205,9+rand()*7);
 for(let x=-65;x<-51;x+=1.3)leaves(x,.54,5,1,15);
 for(let j=0;j<490;j++){
  let x=-115-rand()*741,z=-429+max(0,x+225)*.032+pick([-1,1])*(10+rand()*3);
  if(x<-153&&abs(x+465)>25&&x>-570&&!(x<-262&&x>-396&&z>-423)&&!streetCuts.some(X=>abs(X-x)<(X===-863?23:10)))leaves(x,.48,abs(x+535)<11&&z>-424?-398:z,.58+rand()*.64,11)
 }
}
function lamp(x,z){
 const iron=0x26292a;
 tube([x,0,z],[x,4.72,z],.101,.061,iron,metal,10);
 for(const [y,h,r,s] of [[0,.24,.237,.225],[.24,.43,.188,.136],[.67,.07,.153,.146],[.74,.08,.143,.094],[4.48,.11,.084,.1],[4.59,.14,.1,.178],[5.24,.064,.309,.315],[5.304,.221,.31,.068],[5.525,.105,.044,.016]]){
  tube([x,y,z],[x,y+h,z],r,s,iron,metal,8)
 }
 tube([x,4.72,z],[x,5.25,z],.15,.26,0xe9e0c4,glass,8);
 for(let i=0;i<8;i++){
  let a=i*PI/4;
  tube([x+.153*cos(a),4.707,z+.153*sin(a)],[x+.266*cos(a),5.262,z+.266*sin(a)],.018,.014,iron,metal,4)
 }
 deck(ao,x,z,1.29,1.29,.148,0x000000)
}
// One two-sided cloth banner shared by the avenue's poles. Keep the lettering
// proportional on the tall sign and mount it with real top and bottom bars.
let bannerTemplate;
function campusBanner(x,z){
 if(!bannerTemplate){
  const c=document.createElement('canvas');c.width=512;c.height=1024;
  const g=c.getContext('2d'),gr=g.createLinearGradient(0,0,512,0);
  ['#500f1c','#801932','#701028','#85162b','#5e1023'].forEach((s,i)=>gr.addColorStop(i/4,s));
  g.fillStyle=gr;g.fillRect(0,0,512,1024);g.strokeStyle='#cd9c7c';g.lineWidth=4;
  g.strokeRect(20,19,472,986);g.fillStyle='#fff1d9';g.textAlign='center';
  g.font='bold 45px Georgia';g.fillText('SOUTH',256,98);
  g.font='bold 114px Georgia';g.save();g.translate(300,550);g.rotate(-PI/2);g.fillText('CAROLINA',0,0,800);g.restore();
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;
  const fabric=new T.MeshStandardMaterial({map:t,roughness:1,emissiveMap:t,emissive:0x373030});
  const geometry=new T.PlaneGeometry(.94,1.88,12,4),p=geometry.attributes.position;
 for(let i=0;i<p.count;i++)p.setZ(i,.022*sin(p.getX(i)*11)*cos(p.getY(i)*1.66));
  geometry.computeVertexNormals();bannerTemplate=new T.Group();
  for(let s of [-1,1]){
   const m=new T.Mesh(geometry,fabric);m.rotation.y=s*PI/2;m.position.x=.005*s;
   m.castShadow=m.receiveShadow=true;bannerTemplate.add(m)
  }
 }
 let obj=bannerTemplate.clone();obj.position.set(x,level(x,z)+3.52,z-.599);scene.add(obj);
 for(let h of [2.58,4.46]){
  tube([x,h,z],[x,h,z-1.14],.033,.027,0x282827,metal);
  tube([x,h-.065,z],[x,h+.065,z],.093,.093,0x333535,metal)
 }
}
const signals=[];
function signal(x,z,theta,name,stop){
 tube([x,0,z],[x,5.86,z],.116,.079,0x4c5152,metal);
 sign(name,x+.15*sin(theta),5.47,z+.15*cos(theta),2.62,.54,theta);
 box(x,2.6,z,.69,1.65,.42,0x222426,plain,theta);
 for(let i=0;i<3;i++){
  const y=3.936-i*.509;
  const local=(u,v,d)=>[x+u*cos(theta)+d*sin(theta),y+v,z-u*sin(theta)+d*cos(theta)];
  tube(local(0,0,.208),local(0,0,.246),.209,.2,0x3d4140,metal,16);
  for(let j=0;j<12;j++){
   const rim=(k,d)=>{let a=PI*(k/9-.1667);return local(.206*cos(a),.206*sin(a),.24+d*(.146+.095*sin(a)))};
   quad(metal,rim(j,0),rim(j+1,0),rim(j+1,1),rim(j,1),0x313633)
  }
  let m=new T.Mesh(new T.CircleGeometry(.178,24),new T.MeshBasicMaterial({color:0x392915}));m.position.set(...local(0,0,.251));m.position.y+=level(x,z);m.rotation.y=theta;scene.add(m);if(i!==1)signals.push({m,i,stop})
 }
}
const crossings=[D(8)-5,D(10)+2,D(15)-8,D(16)-8,D(17)-10];
function street(){
 signal(-86.91,-141.1,0,'Blossom St',0);place('traffic-signal-mast',-102,-139,0,1);
 for(let [i,x] of streetCuts.entries())if(i<3&&i!==1)signal(x-(i===2?18:10),-419,PI/2,['Sumter St','Main St','Assembly St'][i],i+2);
 for(let [x,z,name,t] of [[-71,-22,'Pickens St',PI/2],[-97.6,-414.05,'Greene St',0]]){
  tube([x,0,z],[x,3.6,z],.061,.044,0x858b84);for(let a of [t,t+PI])sign(name,x+.11*sin(a),3.38,z+.11*cos(a),2.24,.46,a)
 }
 for(let x=-166;x>-840;x-=26){
  if([-218,-296,-322,-478].includes(x))continue;
  if(abs(x+464)<11||abs(x+831)<8||abs(x+535)<11||streetCuts.some(X=>abs(x-X)<20))continue;
  let z=-419.5+max(0,x+225)*.033;
  if(x>-707||x<=-820){lamp(x,z);lamp(x-6,z-19.5)}
  if(x>-555){
   if(x===-348)campusBanner(x,z);
   if(x>-552&&abs(x+464)>17){
    const bx=x===-374?-371.1:x===-400?-403.12:x-4;
    deck(pave,bx,z+.88,3.45,3.6,.116,0xd8c7b0,0,2);place('park-bench',bx,z+.38,PI,1,.128)
   }
   if(x<-310&&x>-420)place('bicycle-parking-set',x-10,z+1,PI,1,.04)
  }
 }
 for(let z=-55;z>-392;z-=47)if(abs(z+125)>18)place('city-street-lamp',(z>-130?-75+.15*(z+15):-92-(z+130)*.021)-5,z,PI/2);

 for(let z=-9;z<20;z+=7)lamp(-51,z)
}
let size=1,quality=mobile?0:1,motion=!mobile,weather=3,sound=true,resetFrame=true;
const target=new T.WebGLRenderTarget(2,2,{type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,depthTexture:new T.DepthTexture(2,2)}),screenScene=new T.Scene(),screenCam=new T.OrthographicCamera(-1,1,1,-1,0,1);
const u={lens:{value:new T.Vector2()},chasing:{value:false},eyeToCar:{value:new T.Matrix4()},lastCarClip:{value:new T.Matrix4()},summer:{value:0},tex:{value:target.texture},depth:{value:target.depthTexture},previous:{value:new T.Matrix4()},inverse:{value:new T.Matrix4()},strength:{value:0},pixel:{value:new T.Vector2()},exposure:{value:1},sunpos:{value:new V()}};
const post=new T.ShaderMaterial({uniforms:u,depthTest:false,depthWrite:false,vertexShader:'varying vec2 screenST;void main(){screenST=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`
 varying vec2 screenST;
 uniform vec2 lens;
 uniform sampler2D tex,depth;
 uniform float strength,exposure,summer;
 uniform vec2 pixel;
 uniform mat4 inverse,previous,eyeToCar,lastCarClip;
 uniform bool chasing;
 uniform vec3 sunpos;
 vec3 sampleAt(vec2 p){return texture2D(tex,p).rgb;}
 void main(){
  // Inverse Panini, normalized to keep both screen edges in the render.
  // Map once, before depth reconstruction and per-pixel motion vectors.
  float normFactor=1.+lens.y*sqrt(1.+lens.x*lens.x);
  float q=(screenST.x*2.-1.)*lens.x/normFactor, k=q*lens.y;
  float ray=(q+k*sqrt(1.+q*q-k*k))/(1.-k*k);
  float scale=(1.+lens.y*sqrt(1.+ray*ray))/normFactor;
  vec2 st=.5+(screenST-.5)*vec2(scale,mix(1.,(1.+lens.y)/normFactor,.52));
  float d=texture2D(depth,st).x;
  vec4 world=inverse*vec4(st*2.-1.,d*2.-1.,1.);
  vec4 old=previous*world;
  // Reproject the moving sedan in its own frame, not as stationary scenery.
  bool onCar=false;
  if(chasing){
   vec4 car=eyeToCar*world;
   onCar=all(lessThan(abs(car.xyz/car.w-vec3(0.,.727,0.)),vec3(1.073,.746,2.355)));
   if(onCar)
    old=lastCarClip*car;
  }
  vec2 vel=clamp((st-.5-.5*old.xy/old.w)*strength,vec2(-.038),vec2(.038));
  // A fixed pixel ceiling keeps tail lettering readable at high cruise rates.
  vel*=min(1.,(onCar?.85:9.)/max(.001,length(vel/pixel)));
  vec3 c=sampleAt(st);
  if(length(vel/pixel)>1.){
   for(int i=1;i<=6;i++)c+=sampleAt(st-vel*float(i)/6.);
   c/=7.;
  }else{
   vec3 a=sampleAt(st+pixel*vec2(.63,.63)),b=sampleAt(st-pixel*vec2(.63,.63)),e=sampleAt(st+pixel*vec2(-.63,.63)),f=sampleAt(st+pixel*vec2(.63,-.63));
   vec3 avg=.25*(a+b+e+f);
   // Recover low-contrast detail, smoothing only severe high-contrast stair steps.
   vec3 detail=c-avg;
   float edge=smoothstep(.13,.44,length(detail));
   c+=clamp(detail,-.047,.047)*(.39*(1.-edge))-detail*(.22*edge);
  }
  vec3 glow=vec3(0.);
  for(int j=0;j<${mobile?4:8};j++){
   float a=float(j)*2.4;
   vec3 v=sampleAt(st+vec2(cos(a),sin(a))*pixel*(3.+float(j)*1.56));
   glow+=clamp(v-1.06,0.,3.);
  }
  c+=glow*${mobile?".014":".009"};
  // Estimate local occlusion from depth discontinuities in a spiral footprint.
  if(d<.9994){
    float z=.065/(1.000125-d),occ=0.;
    vec2 radius=vec2(pixel.x/pixel.y,1.)*clamp(.38/z,.002,.068);
    for(int i=1;i<=${mobile?5:10};i++){
     float a=float(i)*2.4;
     float z2=.065/(1.000125-texture2D(depth,st+radius*vec2(cos(a),sin(a))*float(i)*${mobile?".2":".1"}).r);
     float dz=z-z2;
     occ+=smoothstep(.018,.11,dz)*(1.-smoothstep(.13,.62,dz));
    }
    c*=1.-${mobile?".1":".058"}*occ*(onCar?.61:1.);
  }
  vec2 diff=(st-sunpos.xy)*vec2(pixel.y/pixel.x,1.);
  if(sunpos.z>0.&&d>.99999&&summer>.5)c+=vec3(1.,.68,.32)*sunpos.z*(.004/(.017+dot(diff,diff)));
  c*=exposure*(1.-mix(.14,.069,summer)*dot(screenST-.5,screenST-.5));
  c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);
  c=pow(c,vec3(.4545));
  c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,mix(.87,1.039,summer));
  c=(c-.5)*1.035+.5;
  c+=vec3(.004,.008,.018)*(1.-c.r)+vec3(.014,.004,-.014)*c.r;
  c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.009;
  gl_FragColor=vec4(c,1.);
 }`});
screenScene.add(new T.Mesh(new T.PlaneGeometry(2,2),post));
function resize(){
 const phoneBudget=[780000,1280000,1890000][quality];
 let r=mobile?min(devicePixelRatio,[1.5,1.86,2.32][quality],Math.sqrt(phoneBudget/(innerWidth*innerHeight))):min(max(1.72,devicePixelRatio),[1.,1.72,2.15][quality],Math.sqrt([1250000,3550000,5800000][quality]/(innerWidth*innerHeight)));
 let w=floor(innerWidth*r),h=floor(innerHeight*r);renderer.setSize(w,h,false);target.setSize(w,h);u.pixel.value.set(1/w,1/h);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();resetFrame=true
}
const sunDir=new V();
// Separate the summer cloud field from the ambient HDR used for specular lighting.
// The direction also goes through the reflection camera, keeping the glass and sky in sync.
let summerDome,skyLight;
function makeSummerSky(hdr){
 skyLight=hdr;
 const m=new T.ShaderMaterial({depthWrite:false,depthTest:true,side:T.BackSide,
  uniforms:{pano:{value:tex.cirrus36},sunRay:{value:sunDir}},
  vertexShader:`
   varying vec3 ray;
   void main(){
    ray=position;
    vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
    gl_Position=clip.xyww;
   }`,
  fragmentShader:`
   uniform sampler2D pano;uniform vec3 sunRay;varying vec3 ray;
   void main(){
    vec3 d=normalize(ray);
    float h=max(d.y,0.);
    float a=asin(clamp(d.y,-1.,1.));
    // Sample the cloud sheet in spherical angles. The gradient at high
    // elevation comes from scattering instead of stretching the top texel.
    float az=atan(d.z,d.x)*.15915494+.5;
    float phase=fract(az*3.+.16);
    float tilt=1.12+.075*sin(az*12.566)+.048*sin(az*31.416);
    float v=clamp(.008+1.34*a*tilt,.002,.996);
    vec3 photo=texture2D(pano,vec2(phase,v)).rgb;
    float l=dot(photo,vec3(.23,.64,.13));
    float sat=(photo.b-photo.r)/max(.02,photo.b);
    float cloud=(1.-smoothstep(.40,.78,sat))*smoothstep(.28,.79,l);
    cloud*=smoothstep(.0,.035,min(phase,1.-phase))*(1.-smoothstep(.44,.78,h));
    float mu=clamp(dot(d,sunRay),-1.,1.);
    float facing=max(mu,0.);
    float rayleigh=.74+.26*mu*mu;
    float mie=.012/pow(max(.055,1.64-1.6*mu),1.43);
    vec3 clear=mix(vec3(.008,.107,.394),vec3(.34,.582,1.02),exp(-h*5.3));
    clear+=vec3(.012,.059,.163)*rayleigh+vec3(.86,.84,.76)*mie;
    vec3 daylight=photo*(.86+.93*l+.32*facing);
    vec3 result=mix(clear,daylight,cloud);
    result+=vec3(1.,.94,.82)*(.56*pow(facing,468.)+6.*pow(facing,5100.));
    result=mix(vec3(.49,.674,.93),result,smoothstep(-.025,.082,d.y));
    gl_FragColor=vec4(result,1.);
   }`});
 summerDome=new T.Mesh(new T.SphereGeometry(1,52,26),m);
 summerDome.frustumCulled=false;summerDome.renderOrder=999;summerDome.layers.enable(1);scene.add(summerDome)
}

function lighting(){
 const summer=weather===3;
 u.summer.value=+summer;
 summerDome.visible=summer;scene.background=summer?null:skyLight;
 scene.fog.density=summer?.00119:.00222;
 hemi.color.set(summer?0xd5ebff:0xe7f4ff);hemi.groundColor.set(summer?0xf3d8b8:0xffe4c2);
 sunDir.set(...[[-.56,1.01,.61],[.36,1,.5],[-1,.38,-.22],[.168,1,.929]][weather]).normalize();
 sun.color.set([0xfff5e5,0xfff4e0,0xffae65,0xfff4e3][weather]);sun.intensity=[4.92,3.72,4.3,5.44][weather];hemi.intensity=[.59,1.05,.71,.76][weather];
 scene.backgroundIntensity=[1.04,1.37,.7,1][weather];scene.environmentIntensity=[.34,.43,.31,.32][weather];scene.backgroundRotation.y=1.55;scene.fog.color.set([0xb2c2d1,0xc0d3dc,0xe3b9a2,0xb2cce8][weather]);u.exposure.value=[1.12,.92,.99,1.025][weather];
 let n=(mobile?[1024,1536,2048]:[1024,3072,4096])[quality];if(sun.shadow.mapSize.x!==n){sun.shadow.mapSize.set(n,n);sun.shadow.map?.dispose();sun.shadow.map=null}
 resize()
}
let prevShadow=new V(100,100,100);
// A vertical FOV alone gives an increasingly wide lens on landscape phones.
// Keep the half angle bounded on every route, including the photo inspector.
function frameLens(){
 const limit=42+3*clamp((camera.aspect-1.78)*2,0,1);
 const half=Math.tan(camera.fov*PI/360);
 const width=min(half*camera.aspect,Math.tan(limit*PI/180),.695*camera.aspect);
 camera.zoom=half*camera.aspect/width;
 camera.updateProjectionMatrix();
 u.lens.value.set(width,.37*clamp((width-.42)/.42,0,1))
}
function draw(dt){
 frameLens();
 animateCity();
 let aim=camera.getWorldDirection(new V());aim.y=0;aim.normalize().multiplyScalar(21).add(camera.position);
 if(aim.distanceTo(prevShadow)>(driving?(mobile?1.25:.46):(mobile?5:3))||resetFrame){
  // Centre the shadow frustum on a whole texel to avoid crawling leaf shadows.
  const right=new V(sunDir.z,0,-sunDir.x).normalize(),up=new V().crossVectors(sunDir,right);
  for(const axis of [right,up]){
   const texel=86/sun.shadow.mapSize.x,d=axis.dot(aim);
   aim.addScaledVector(axis,round(d/texel)*texel-d)
  }
  prevShadow.copy(aim);sun.position.copy(aim).addScaledVector(sunDir,115);sun.target.position.copy(aim);renderer.shadowMap.needsUpdate=true
 }
 renderer.shadowMap.autoUpdate=false;
 probeUpdate();mirrorUpdate();renderer.setRenderTarget(target);renderer.render(scene,camera);
 const matrix=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
 u.inverse.value.copy(matrix).invert();// A stopped or paused view must never retain motion blur from the drag.
 u.strength.value=resetFrame||!motion||paused||state!=='play'||abs(speed)<.1?0:min(driving?.18:.34,.007/max(.008,dt));
 let sp=camera.position.clone().addScaledVector(sunDir,100).project(camera);u.sunpos.value.set(sp.x*.5+.5,sp.y*.5+.5,sp.z>1?0:.65);
 u.chasing.value=!!(driving&&driver?.visible&&pos<stopCar);
 if(u.chasing.value)u.eyeToCar.value.copy(driver.matrixWorld).invert();
 renderer.setRenderTarget(null);renderer.render(screenScene,screenCam);
 if(u.chasing.value)u.lastCarClip.value.multiplyMatrices(matrix,driver.matrixWorld);
 u.previous.value.copy(matrix);resetFrame=false
}
const steps=[[0,'1600 Park Circle'],[D(2),'停车场出口'],[D(6),'Pickens St'],[D(8),'Blossom St'],[D(10),'Greene St'],[D(13)+78,'Russell House'],[D(15),'Sumter St'],[D(16),'Main St'],[D(17),'Assembly St'],[D(18),'Darla Moore'],[total,'商学院入口']];
let state='intro',paused=false,auto=false,travel=false,elapsed=0,pos=0,speed=0,side=0,energy=1,tired=false,gait=0,yaw=0,pitch=0,currentYaw=PI/2,keys={},last=0,look=null,wait=false,freeTime=0;
// The inspection drive uses a separate road centreline. Distances stay in walking-route
// coordinates so the map, scene links and hand-off to the steps use the same landmarks.
let driving=false,driver,driveRate=2,seeking=false,transfer=0,driveSeconds=0,zoom=10.4;
const stopCar=D(18),posts=[];
const lane=[[0,0,0],[40,-40,0],[45,-46,-2],[58,-47,-14],[62,-50,-17],[78,-70,-16],[82,-73.78,-18],[87,-75.23,-23],[135,-81.74,-71],[185,-89.42,-120],[197,-90.35,-131],[466,-84.78,-399],[482,-84.79,-416],[488,-86.5,-422],[494,-91.3,-425.4],[500,-97,-425.65],[534,-130,-426.72],[630,-226,-429.69],[857,-453,-430.4],[959,-555,-430.62],[1101,-697,-431.1],[1274,-870,-432.05],[1315,-911,-432.22],[1330,-926,-432.32],[1343,-939,-434.48],[1356,-952,-435.18],[stopCar,-957,-435.21]];
function roadPoint(d){
 let i=1;while(i<lane.length-1&&lane[i][0]<d)i++;
 let [a,x,z]=lane[i-1],[b,X,Z]=lane[i],f=(d-a)/(b-a);
 return [lerp(x,X,f),lerp(z,Z,f)]
}
function carPoint(d){
 let X=0,Z=0;
 for(let j=-4;j<=4;j++){
  let [x,z]=roadPoint(d+j*1.27),k=5-abs(j);
  X+=x*k;Z+=z*k
 }
 return [X/25,Z/25]
}
function routeAngle(d,r=2.45){
 let [x,z]=carPoint(d-r),[a,b]=carPoint(d+r);
 return Math.atan2(x-a,z-b)
}
function postPair(x,z,r,h){
 const m=new T.Mesh(new T.CylinderGeometry(r*.77,r,h,10),new T.MeshStandardMaterial({color:0x343637}));
 m.position.set(x,level(x,z)+h/2,z);m.castShadow=m.receiveShadow=true;scene.add(m);posts.push(m)
}
function initDrive(){
 driver=buildCivic(reflection,aoTex);scene.add(driver);driver.visible=false;
 // Skip only parked cars whose footprint would obstruct the simulated lane.
 const cars=props.filter(q=>q.radiusX);
 for(let d=0;d<stopCar;d+=.42){
  let [x,z]=carPoint(d);
  for(const p of cars){
   let u=x-p.x,v=z-p.z;
   if(u*u+v*v>26)continue;
   let a=abs(u*cos(p.a)-v*sin(p.a))-p.radiusX,b=abs(u*sin(p.a)+v*cos(p.a))-p.radiusZ;
   if(hypot(max(0,a),max(0,b))<1.76)p.laneOccupied=true
  }
 }
}
function touchLabels(vehicle){
 for(let [key,label] of [['KeyW',vehicle?'油门':'前进'],['ShiftLeft',vehicle?'加速':'跑步'],['KeyS',vehicle?'刹车':'后退']]){
  const button=document.querySelector('[data-key="'+key+'"]');
  if(button.textContent!==label)button.textContent=label
 }
}
const walkControls=$('controls').innerHTML;
function driveUI(active){
 driving=active;transfer=0;$('handoff').style.opacity=0;
 $('controls').innerHTML=active?'<div><kbd>W</kbd> 油门　<kbd>S</kbd> 刹车 / 倒车</div><div><kbd>A D</kbd> 微调　<kbd>F</kbd> 巡航</div><div><kbd>Q E</kbd> 环顾　<kbd>空格</kbd> 回正</div><div><kbd>Shift</kbd> 加速　<kbd>C</kbd> 镜头</div>':walkControls;
 $('power').parentNode.hidden=active;
 $('driveBar').hidden=!active;
 document.body.classList.toggle('driving',active);
 touchLabels(active);
 if(driver)driver.visible=active;for(let p of posts)p.visible=!active;
}
function startDrive(d=0){
 d=clamp(d,0,total-.25);
 start(true,d);driveUI(true);seeking=false;driveSeconds=0;currentYaw=d<stopCar?routeAngle(d):dir(d);wait=false;updateHUD()
}
function switchMode(){
 if(state!=='play'||photo>=0)return;
 const courtyard=pos>=stopCar,enterCar=!driving||courtyard;
 releaseTouches();closePanel();
 // The steps and courtyard have no drive lane. Return to the parked car at rest.
 if(courtyard){pos=stopCar-.01;auto=false}
 driveUI(enterCar);
 travel=true;energy=1;tired=false;wait=false;holdUntil=speed=side=gait=yaw=pitch=0;
 if(enterCar)driveSeconds=0;
 currentYaw=enterCar?routeAngle(pos):dir(pos);
 updateHUD()
}
$('switchMode').onclick=switchMode;
function updateSwitch(){
 const button=$('switchMode'),target=pos>=stopCar?'return':driving?'walk':'drive';
 if(button.dataset.target===target)return;
 button.dataset.target=target;
 $('switchLabel').textContent=target==='return'?'回车旁':driving?'步行':'开车';
 button.title=target==='return'?'返回商学院前的停车点驾驶':driving?'在当前路段下车步行':'在当前路段切换到驾车漫游'
}
function cycleRate(){driveRate=driveRate===4?1:driveRate*2;$('rate').textContent=driveRate+'×'}
function cycleCamera(){zoom=zoom>11?10.4:zoom>9?7.2:zoom>6?5.25:13.6;resetFrame=true;$('chase').textContent=zoom>11?'超远景':zoom<6?'特写':zoom<9?'近跟拍':'远跟拍'}
function driveTick(dt){
 const fast=keys.ShiftLeft||keys.ShiftRight;
 driveSeconds+=dt;
 if(transfer>0){
  let before=transfer;transfer=max(0,transfer-dt);
  if(before>.54&&transfer<=.54){pos=stopCar;currentYaw=dir(pos);yaw=pitch=0;resetFrame=true}
  $('handoff').style.opacity=min(1,transfer*2.65,(1.08-transfer)*2.65);
  return
 }
 let t=seeking?0:dt*(fast?4:driveRate);
 // Substep the inspection clock so that the car follows bends at low frame rates.
 while(t>0){
  let h=min(.025,t);t-=h;elapsed+=h;
  const onFoot=pos>=stopCar;
  const turn=min(abs(pos-44),abs(pos-60),abs(pos-82),abs(pos-490));
  let limit=onFoot?4.85:min(15.5,5.1+turn*.52,Math.sqrt(max(.36,5.2*(stopCar-pos))));
  if(pos<92)limit=min(limit,8.8);
  const reverse=keys.KeyS||keys.ArrowDown,forward=keys.KeyW||keys.ArrowUp;
  let targetV=reverse?(speed>.16?0:-4.2):forward||auto||fast?limit:0;
  speed=lerp(speed,targetV,1-Math.exp(-h*(reverse||targetV===0?5:2.76)));
  if(abs(speed)<.04)speed=0;
  let next=clamp(pos+h*speed,0,total);
  if(!pos&&speed<0)speed=0;
  if(!onFoot&&next>=stopCar){
   pos=stopCar-.001;speed=side=yaw=pitch=0;transfer=1.08;resetFrame=true;break
  }
  let steer=+(!!(keys.KeyD||keys.ArrowRight))-(!!(keys.KeyA||keys.ArrowLeft));
  side=clamp(side+steer*h*1.48,-.62,.62);
  if(!steer)side*=Math.exp(-h*2.75);
  if((next>=stopCar)!==onFoot){side=yaw=pitch=0;resetFrame=true;speed=next>=stopCar?3:-3}
  pos=next;currentYaw=pos>=stopCar?dir(pos,3):routeAngle(pos);
  if(pos>=total-.1){pos=total;finish();break}
 }
 if(keys.KeyQ||keys.KeyE){yaw+=(+!!keys.KeyQ- +!!keys.KeyE)*dt*1.96;holdUntil=driveSeconds+2}
 if(!look&&abs(speed)>.1&&driveSeconds>holdUntil&&!keys.KeyQ&&!keys.KeyE){yaw=Math.atan2(sin(yaw),cos(yaw))*Math.exp(-dt*2.2);pitch*=Math.exp(-dt*2)}
}
// Orbit beside the car inside the street corridor. Keep the requested
// following distance along the road and contract smoothly near the verges.
function chaseDistance(x,z,steer,height,wanted){
 const dx=sin(steer),dz=cos(steer),flat=cos(height);
 const sideLook=abs(sin(yaw));
 let reach=min(wanted*flat,5.78/max(.01,sideLook));
 if(sideLook>.075){
  for(const all of [grove,parkStems])for(const t of all){
   const X=t.x-x,Z=t.z-z;
   const along=dx*X+dz*Z,lateral=abs(X*dz-Z*dx);
   if(along<1||along>reach+2.2||lateral>3.4)continue;
   const f=T.MathUtils.smoothstep(lateral,.94,3.4);
   reach=min(reach,lerp(along-1.33,wanted*flat,f))
  }
 }
 return max(min(wanted,3.65),reach/flat)
}
function followCar(){
 let d=min(stopCar,pos),[x,z]=carPoint(d),a=routeAngle(d);
 if(pos<stopCar){x+=side*cos(a);z-=side*sin(a)}
 let h=level(x,z)+(d<78?.074:d<185?.131:d<464?.078:d<634?.178:d<1260?.128:.175);
 driver.position.set(x,h,z);
 const curve=routeAngle(d+1.34)-routeAngle(d-1.34);
 driver.userData.update(d,clamp(Math.atan2(sin(curve),cos(curve)),-.51,.51),speed>=0&&(keys.KeyS||keys.ArrowDown||transfer>0||(speed<.2&&!auto)),speed<-.1);
 const sx=level(x+.5,z)-level(x-.5,z),sz=level(x,z+.5)-level(x,z-.5);
 driver.rotation.set(0,a+(driver.children[0].userData.rear<0?PI:0),0);
 driver.quaternion.premultiply(new T.Quaternion().setFromUnitVectors(new V(0,1,0),new V(-sx,1,-sz).normalize()));
 if(pos>=stopCar)return;
 // Allow the full wheelbase to turn across a narrow portrait screen.
 const portrait=clamp((1-camera.aspect)*2,0,1),close=zoom<6;
 const steer=routeAngle(d,6.7)+yaw,height=clamp((close?.185:.31)-pitch,.092,1.03);
 const requested=max(zoom*(camera.aspect<1?1.21:1),min(10.5,4.38/camera.aspect))*(1+clamp(camera.aspect-1.65,0,.9)*(close?.19:.26));
 const dist=chaseDistance(x,z,steer,height,requested);
 let X=x+dist*cos(height)*sin(steer),Z=z+dist*cos(height)*cos(steer);
 let Y=max(level(X,Z)+1.05,h+1.05+dist*sin(height));
 camera.position.set(X,Y,Z);
 const tilt=close?(mobile?(camera.aspect<1?-.025:-.063):.021):mobile?(camera.aspect<1?.087:.103):.124;
 camera.rotation.set(-Math.atan2(Y-h-.82,dist*cos(height))+tilt,steer,0,'YXZ');
 camera.fov=close?47+portrait*15:58
}
function driveHUD(){
 let foot=pos>=stopCar;
 touchLabels(!foot);
 $('rate').textContent=(keys.ShiftLeft||keys.ShiftRight?4:driveRate)+'×';
 $('mode').textContent=foot?'MOORE　/　步行接续':auto?'DRIVE　/　自动巡航':'DRIVE　/　手动驾驶';
 $('time').innerHTML=foot?Math.ceil(total-pos)+' m':round(abs(speed)*3.6)+' <small>km/h</small>';
 $('auto').textContent=auto?'手动控制':'自动巡航';
 $('prompt').textContent='';
 $('keyhint').textContent=foot?'已停车　·　步行前往入口':auto?'沿车道自动转向　·　拖动环顾':'W 油门　·　S 刹车或倒车';
 $('seek').value=pos;$('seek').setAttribute('aria-valuetext',round(pos)+' 米');
 $('chase').disabled=foot;
 $('street').textContent=foot?'Darla Moore':pos<82?'Park Circle':pos<490?'Pickens St':'Greene St';
 if(transfer>0){
  $('turn').textContent='已停车 · 前往对街入口';$('arrow').textContent='P';$('street').textContent='Greene St'
 }else if(foot&&pos<D(19)+13){
  $('turn').textContent=pos<D(19)?'左转上台阶':'直行穿过连廊';$('arrow').textContent=pos<D(19)?'↰':'↑'
 }else if(!foot){
  let [at,label,a]=[[44,'驶出停车区','↱'],[60,'驶向出口','↰'],[82,'右转上 Pickens St','↱'],[490,'左转上 Greene St','↰'],[stopCar,'商学院前停车','P']].find(row=>row[0]>pos);
  $('turn').textContent=Math.ceil(at-pos)+' m　'+label;$('arrow').textContent=a
 }
}
$('drive').onclick=()=>startDrive();
$('rate').onclick=cycleRate;$('chase').onclick=cycleCamera;
$('seek').max=total-.3;
$('seek').onpointerdown=e=>{seeking=true;e.target.setPointerCapture(e.pointerId)};
$('seek').onlostpointercapture=()=>{seeking=false};
$('seek').oninput=e=>{
 transfer=0;$('handoff').style.opacity=0;pos=Number(e.target.value);side=speed=pitch=yaw=0;currentYaw=pos<stopCar?routeAngle(pos):dir(pos);resetFrame=true;updateHUD()
};

function inspectWalk(){
 const params=new URLSearchParams(location.hash.slice(1));
 if(params.has('spot')&&Number.isInteger(+params.get('spot'))&&spots[+params.get('spot')]){
  start(true,spots[+params.get('spot')][9]||0);auto=false;viewPhoto(+params.get('spot'));
  if(params.has('heading')&&Number.isFinite(+params.get('heading'))){
   const turn=(spots[photo][8]-Number(params.get('heading'))%360)*PI/180;
   yaw=Math.atan2(sin(turn),cos(turn))
  }
  return
 }
 if(params.has('drive')&&Number.isFinite(+params.get('drive'))){
  const frontView=params.get('camera')==='front';
  if(frontView||params.get('camera')==='detail'){zoom=5.25;$('chase').textContent='特写'}
  if(photo>=0)exitPhoto();
  startDrive(+params.get('drive'));
  if(frontView&&pos<stopCar){auto=false;yaw=2.48;pitch=.093;updateHUD()}
  return
 }
 if(!params.has('walk')){
  if(document.documentElement.hasAttribute('data-drive'))startDrive();
  return
 }
 const d=Number(params.get('walk')),a=Number(params.get('view'));
 if(!Number.isFinite(d)||d<0||d>=total||![0,1,2,3].includes(a))return;
 if(photo>=0)exitPhoto();
 keys={};look=null;start(true,d);auto=false;yaw=[0,1.42,-1.42,PI][a];holdUntil=2;updateHUD()
}
function start(tour=false,d=0){
 driveUI(false);wait=false;look=null;holdUntil=0;state='play';travel=tour;auto=tour;elapsed=0;pos=d;speed=side=gait=yaw=pitch=0;for(const v of vehicles)v.userData.crossing=null;currentYaw=dir(d);energy=1;tired=false;resetFrame=true;
 $('intro').hidden=$('shade').hidden=true;$('auto').hidden=$('hud').hidden=false;$('options').textContent='暂停';closePanel();startAudio();updateHUD()
}
function title(){
 driveUI(false);state='intro';$('intro').hidden=$('shade').hidden=false;$('auto').hidden=$('hud').hidden=true;$('options').textContent='设置';yaw=pitch=0;resetFrame=true;closePanel()
}
function toggleAuto(){auto=!auto;updateHUD()}
let ac,buffer;
function startAudio(){
 if(!sound)return;
 if(!ac){ac=new AudioContext();buffer=ac.createBuffer(1,ac.sampleRate*.22,ac.sampleRate);let a=buffer.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1}
 if(ac.state==='suspended')ac.resume()
}
function stepSound(){
 if(!ac||!sound)return;
 let src=ac.createBufferSource(),filter=ac.createBiquadFilter(),gain=ac.createGain(),t=ac.currentTime;src.buffer=buffer;filter.type='lowpass';filter.frequency.value=325+Math.random()*200;
 gain.gain.setValueAtTime(.0001,t);gain.gain.linearRampToValueAtTime(.29,t+.014);gain.gain.exponentialRampToValueAtTime(.0001,t+.172);
 src.connect(filter).connect(gain).connect(ac.destination);src.start()
}
function blocked(i){return (elapsed+3.7*i+2)%14<5}
let holdUntil=0;
function tick(dt){
 if(driving)return driveTick(dt);
 let k=a=>+!!keys[a],walk=k('KeyW')||k('ArrowUp')||auto||(mobile&&k('ShiftLeft')&&!k('KeyS'))?1:k('KeyS')||k('ArrowDown')?-1:0,run=k('ShiftLeft')||k('ShiftRight');
 elapsed+=dt;let lateral=(k('KeyD')||k('ArrowRight'))-(k('KeyA')||k('ArrowLeft'));
 if(energy>.33)tired=false;
 let sprint=run&&!tired&&walk>0;speed=lerp(speed,walk*(sprint?5.7:travel&&auto?4.2:2.18),1-Math.exp(-dt*8));
 let d=clamp(pos+speed*dt,0,total);wait=false;
 for(let [i,at] of crossings.entries())if(blocked(i)&&pos<=at&&d>=at){d=at;speed=0;wait=true}
 energy=clamp(energy+dt*(sprint&&!wait?-.052:.037),0,1);if(!energy)tired=true;
 side=clamp(side+lateral*dt*2.3,-1.02,1.02);
 let lastGait=gait;gait+=abs(d-pos)*(sprint?2.14:3.6);if(floor(lastGait/PI)!==floor(gait/PI))stepSound();
 pos=d;let diff=dir(pos,4)-currentYaw;currentYaw+=Math.atan2(sin(diff),cos(diff))*(1-Math.exp(-dt*9));
 if(!look&&abs(speed)>.1&&elapsed>holdUntil&&!keys.KeyQ&&!keys.KeyE){yaw*=Math.exp(-dt*1.75);pitch*=Math.exp(-dt*1.75)}
 if(k('KeyQ')||k('KeyE')){yaw+=(k('KeyQ')-k('KeyE'))*dt*1.82;holdUntil=elapsed+2}
 if(pos>=total-.1)finish()
}
function cameraPose(){
 if(driver)driver.visible=driving&&photo<0;
 if(driving&&photo<0)followCar();
 if(photo>=0){photoPose()}else if(driving&&pos<stopCar){camera.updateProjectionMatrix();return}else if(state==='intro'){
  camera.position.set(1.4,level(1.4,1.8)+1.52,1.8);camera.rotation.set(.104+pitch,1.125+yaw,0,'YXZ');camera.fov=63
 }else{
  let [x,z]=sample(pos),amp=min(1,abs(speed)*.32),a=currentYaw,off=side+.027*sin(gait)*amp;
  camera.position.set(x+cos(a)*off,1.81+walkLevel(x,z)+.027*sin(gait*2)*amp,z-sin(a)*off);
  camera.rotation.set(.017+pitch+.003*cos(gait*2)*amp,a+yaw,.005*sin(gait)*amp,'YXZ');camera.fov=63
 }
 camera.updateProjectionMatrix()
}
function clock(){
 let s=7*3600+36*60+floor(elapsed*2.65);
 return [floor(s/3600)%24,floor(s/60)%60,s%60].map(v=>('0'+v).slice(-2)).join(':')
}
function updateHUD(){
 updateSwitch();
 if(mobile)document.body.classList.toggle('waiting',wait&&!driving);
 $('mode').textContent=travel?'CAMPUS  /  漫游':elapsed*2.65>=1440?'已迟到 · 继续前进':'上课时间 08:00';
 $('time').textContent=travel?floor(elapsed/60)+'′ '+('0'+floor(elapsed%60)).slice(-2)+'″':clock();
 $('distance').textContent='剩余 '+Math.ceil(total-pos)+' m';$('power').style.width=100*energy+'%';$('power').style.background=tired?'#f0846a':'#fff';$('progress').style.width=100*pos/total+'%';
 $('auto').textContent=auto?'手动走':'自动走';
 let [at,a,label]=[[2,'↱','进入出口车道'],[4,'↰','走向 Pickens St'],[6,'↱','右转上 Pickens St'],[10,'↰','左转上 Greene St'],[18,'↰','左转进入商学院'],[20,'↱','右转到达入口'],[21,'◇','到校']].find(([i])=>pos<D(i))||[21,'◇','到校'];
 $('turn').textContent=Math.ceil(D(at)-pos)+' m　'+label;$('arrow').textContent=a;
 $('street').textContent=pos>D(17)+13&&pos<D(18)?'Greene St':steps.filter(([d])=>pos>=d).at(-1)[1];
 $('prompt').textContent=wait?'红灯 · 等待通行':tired?'放慢脚步，恢复体力':auto?'自动前进中 · 拖动或 Q / E 环顾':pos<2?'按住 W 前进，转弯时自动跟随路线':'';
 $('keyhint').textContent=travel?'自由漫游　·　不计迟到':pos>20&&pos<100?'白条代表体力，松开 Shift 可恢复':'';
 if(driving)driveHUD();
 for(let {m,i,stop} of signals)m.material.color.set(!driving&&blocked(stop)?i?0x19231d:0xff3727:i?0x3bff88:0x37241c);
 drawMap(false)
}
function drawMap(full){
 let canvas=$(full?'map':'mini'),g=canvas.getContext('2d'),w=canvas.width,h=canvas.height,[x,z]=driving&&pos<stopCar?carPoint(pos):sample(state==='intro'?0:pos),s=full?.925:2.62;
 g.fillStyle='#172832';g.fillRect(0,0,w,h);g.save();g.translate(w/2,h/2);if(!full)g.rotate(currentYaw);g.scale(s,s);g.translate(...(full?[478,208]:[-x,-z]));
 function line(points,color,width,fill=false){g.beginPath();for(let p of points)g.lineTo(...p);g.lineCap=g.lineJoin='round';g.strokeStyle=g.fillStyle=color;g.lineWidth=width;fill?g.fill():g.stroke()}
 for(let [,,,p] of geo.buildings)line(p,'#374853',1,true);
 for(let [,p] of geo.roads)line(p,'#52656d',6);
 for(let X of streetCuts)line([[X,-620],[X,-200]],'#52656d',X===-863?30:12);
 line([[-270,-90],[100,-154]],'#52656d',20);line([[-47,230],[-91,-122],[-86,-570]],'#52656d',10);
 line([[-1180,-432],[160,-425]],'#52656d',10);
 const trace=driving?[...lane.map(p=>p.slice(1)),...path.slice(18)]:path;
 line(trace,'#1d2428',full?11:4);line(trace,'#ffce64',full?6:2.6);
 if(state!=='intro')line([...trace.filter((_,i)=>(driving?(lane[i]?.[0]??D(i-lane.length+18)):D(i))<pos),[x,z]],'#97aaa9',full?6:2.6);
 for(let [X,Z] of [path[0],path.at(-1)]){g.fillStyle='#ffdb86';g.beginPath();g.arc(X,Z,full?11:3,0,PI*2);g.fill()}
 if(full){
  g.font='bold 21px Arial';g.fillStyle='white';
  for(let [txt,X,Z] of [['1600 Park Circle',-151,41],['Darla Moore',-1004,-321],['Pickens St',-63,-232],['Greene St',-504,-451],['Assembly St',-920,-463],['Main St',-724,-388],['Russell House',-406,-380],['Blossom St',-269,-99]])g.fillText(txt,X,Z);
  g.translate(x,z);g.rotate(-(state==='intro'?PI/2:currentYaw));g.scale(1.45,1.45)
 }else{g.translate(x,z);g.rotate(-currentYaw-yaw)}
 line([[0,-14],[10,10],[0,5],[-10,10],[0,-14]],'#182933',3);line([[0,-14],[10,10],[0,5],[-10,10]],'#fff',1,true);g.restore()
}
function panel(html){paused=true;keys={};look=null;$('panel').innerHTML=html;$('modal').hidden=false;$('close').hidden=state==='done';$('modal').querySelector('article').scrollTop=0}
function closePanel(){if(state==='done')return;$('modal').hidden=true;paused=false;keys={};resetFrame=true;last=0}
function finish(){
 state='done';
 if(driving){
  panel('<small>DRIVE　 /　 DARLA MOORE</small><h2>驾车漫游完成</h2><p>车辆停在 Greene St，已步行抵达商学院入口。<br>本次快览用时 '+Math.ceil(driveSeconds)+' 秒，支持拖动进度条跳转。</p><div class="row"><button class="main" id="again">再开一次</button><button id="court">庭院漫游</button><button id="home">回到首页</button></div>');
  $('again').onclick=()=>startDrive();$('court').onclick=()=>start(true,1398);$('home').onclick=title;return
 }
 let ontime=elapsed*2.65<1440;
 panel('<small>DARLA MOORE　 /　 1014 GREENE ST</small><h2>'+(travel?'漫游结束':ontime?'准时到校！':'迟到了一会儿')+'</h2><p>已到达商学院入口。全程 '+round(total)+' 米，实际用时 '+floor(elapsed/60)+' 分 '+floor(elapsed%60)+' 秒。'+(travel?'':'<br>到校时间 '+clock()+'　/　上课时间 08:00')+'</p><div class="row"><button class="main" id="again">再走一次</button><button id="home">回到首页</button></div>');$('again').onclick=()=>start(travel);$('home').onclick=title
}
function settings(){
 panel('<small>FIRST BELL　 /　 OPTIONS</small><h2>'+(state==='play'?'已暂停':'画面与声音')+'</h2>'+
 [['quality','画质',['流畅','均衡','高画质'][quality]],['weather','光照',['晨光','晴日','暖霞','南卡盛夏'][weather]],['blur','运动模糊',motion?'开启':'关闭'],['audio','脚步声',sound?'开启':'关闭']].map(([id,l,v])=>'<div class="line">'+l+'<button id="'+id+'">'+v+'　›</button></div>').join('')+
 (mobile?(driving?'<p>按住油门或刹车接管驾驶，长按刹车倒车。点巡航恢复自动驾驶。拖动进度条跳转，拖动画面环顾。</p>':'<p>按住前进或后退，左右箭头横移。按住跑步键可直接奔跑。拖动画面环顾，点回正恢复视角。</p>'):driving?'<p>W 油门，S 刹车或倒车，A / D 微调，F 巡航，C 切换跟车距离。拖动进度条跳转，按住 Shift 快进。校园路段为游戏模拟，临街停车后自动步行接续。</p>':'<p>W / S 进退，A / D 横移。按住 Shift 跑步，F 自动走。拖动或按 Q / E 环顾，空格回正。红灯时会自动停下。</p>')+'<div class="row"><button class="main" id="resume">'+(state==='play'?'继续':'完成')+'</button>'+(state==='play'?'<button id="leave">返回首页</button>':'')+'<button id="full">全屏切换</button></div>');
 $('quality').onclick=()=>{quality=(quality+1)%3;lighting();settings()};
 $('weather').onclick=()=>{weather=(weather+1)%4;lighting();settings()};
 $('blur').onclick=()=>{motion=!motion;settings()};$('audio').onclick=()=>{sound=!sound;if(sound)startAudio();settings()};
 $('resume').onclick=closePanel;if($('leave'))$('leave').onclick=title;
 $('full').hidden=!document.fullscreenEnabled;
 $('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{$('full').textContent='当前不支持全屏'}}
}
function showRoute(){
 let known=['33.994389,-81.0224102,253','33.9943286,-81.0226146,249','33.9943682,-81.0230778,337','33.9949838,-81.0237504,327','33.9974815,-81.0248427,336','33.9971343,-81.026957,161','33.9961611,-81.0300234,249','33.9958363,-81.0311038,260','33.9955116,-81.0321857,260','33.9949834,-81.0336738,160'];
 let sv=(x,z,a)=>'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint='+(33.994389-(-.352*x+.936*z)/110920).toFixed(7)+'%2C'+(-81.02241+(.936*x+.352*z)/92384).toFixed(7)+'&heading='+((339.39-a*180/PI+360)%360).toFixed(1)+'&pitch='+round(pitch*180/PI)+'&fov=84';
 let link=(t,url)=>'<a href="'+url+'" target="_blank" rel="noopener noreferrer">'+t+' ↗</a>';
 let stopURL=i=>{if(!known[i])return sv(...sample(steps[i][0]),dir(steps[i][0]+5));let [lat,lng,h]=known[i].split(',');return 'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint='+lat+'%2C'+lng+'&heading='+h+'&pitch=0&fov=85'};
 let p=state==='intro'?0:pos;
 panel('<small>PARK CIRCLE　 /　 GREENE STREET</small><h2>上学路线　·　'+(total/1000).toFixed(2)+' km</h2><canvas id="map" width="1080" height="518"></canvas><p>Google 地图步行约 21 分钟。游戏中从 07:36 出发，时钟以 2.65 倍速前进。漫游不限时。</p><div class="row">'+link('Google 步行路线','https://www.google.com/maps/dir/?api=1&origin=1600+Park+Circle+Columbia+SC&destination=Darla+Moore+School+of+Business+Columbia+SC&travelmode=walking')+link('庭院全景','https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=33.9946397%2C-81.0332486&heading=242&pitch=2&fov=90')+link('当前位置街景',sv(...(driving&&p<stopCar?carPoint(p):sample(p)),(driving&&p<stopCar?routeAngle(p):dir(p))+yaw))+'</div><div id="links">'+[0,1,2,3,4,5,6,7,8,9].map(i=>link(steps[i][1],stopURL(i))).join('')+'</div><p>Google 街景需联网，部分步道和入口无影像，可能跳转至附近道路。3D 场景根据公开地图及实景参考制作，楼面、坡度和信号周期为模拟。</p><small>分段漫游 · '+(driving?'驾车快览':'步行')+'从选中地点开始</small><div class="row" style="margin-top:12px">'+[0,1,2,3,4,5,6,7,8,9].map(i=>'<button data-tour="'+i+'">'+steps[i][1]+'</button>').join('')+'<button data-walk="1306">商学院下坡</button><button data-walk="1398">棕榈庭院</button></div><div class="row" style="margin-top:14px"><button id="swap" class="main">'+(driving?'在此下车步行':'从这里驾车快览')+'</button></div>');
 if(mobile){
  const compare=document.createElement('button');compare.textContent='实景对照';compare.onclick=()=>{closePanel();viewPhoto(0)};
  $('swap').parentNode.append(compare)
 }
 $('swap').onclick=()=>driving?start(true,p):startDrive(p);
 const jump=d=>driving?startDrive(d):start(true,d);
 document.querySelectorAll('[data-walk]').forEach(b=>b.onclick=()=>jump(Number(b.dataset.walk)));
 drawMap(true);document.querySelectorAll('[data-tour]').forEach(b=>b.onclick=()=>jump(steps[b.dataset.tour][0]))
}
$('routeBtn').onclick=showRoute;$('options').onclick=settings;$('close').onclick=closePanel;$('auto').onclick=toggleAuto;$('start').onclick=()=>start();$('tour').onclick=()=>start(true);
addEventListener('keydown',e=>{
 if(photo>=0){if(e.code==="Escape")exitPhoto();else if(e.code==="ArrowRight")viewPhoto(photo+1);else if(e.code==="ArrowLeft")viewPhoto(photo-1);return}
 if(e.metaKey||e.ctrlKey||e.altKey||state==='done')return;
 let k=e.code;if(k==='Escape'){if(!e.repeat)paused?closePanel():settings();return}
 if(paused)return;
 if(k==='KeyM'&&!e.repeat){showRoute();return}
 if(driving&&!e.repeat&&k==='KeyC')cycleCamera();
 if(driving&&!e.repeat&&k==='KeyR')cycleRate();
 if(k==='Space'||k.startsWith('Arrow'))e.preventDefault();
 if(k==='Enter'&&e.target.closest('button'))return;
 if(state==='intro'&&['KeyW','ArrowUp','Enter'].includes(k))start();
 if(state!=='play')return;
 if(k==='KeyF'&&!e.repeat)toggleAuto();if(k==='Space'){yaw=pitch=0;holdUntil=0};
 if(['KeyS','KeyW','ArrowUp','ArrowDown'].includes(k))auto=false;
 keys[k]=true
});
addEventListener('keyup',e=>keys[e.code]=false);
addEventListener('blur',()=>{keys={};look=null;if(state==='play'&&!paused)settings()});
$('center').onclick=()=>{yaw=pitch=holdUntil=0;resetFrame=true};
function releaseTouches(){
 keys={};look=null;seeking=false;
 document.querySelectorAll('.held').forEach(b=>b.classList.remove('held'))
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){releaseTouches();if(state==='play'&&!paused)settings()}
 else{resetFrame=true;last=0;resize()}
});
for(let b of document.querySelectorAll('[data-key]')){
 let finger=null;
 b.onpointerdown=e=>{
  if(paused||(finger!==null&&b.hasPointerCapture(finger)))return;
  finger=e.pointerId;b.setPointerCapture(finger);b.classList.add('held');
  keys[b.dataset.key]=true;if(['KeyW','KeyS'].includes(b.dataset.key))auto=false
 };
 b.onpointercancel=b.onpointerup=b.onlostpointercapture=e=>{
  if(finger!==e.pointerId)return;
  finger=null;b.classList.remove('held');keys[b.dataset.key]=false
 }
}
addEventListener('pointerdown',e=>{if(!look&&(!paused||photo>=0)&&!e.target.closest('button,a,article,input,#driveBar'))look=[e.clientX,e.clientY,e.pointerId]});
addEventListener('pointermove',e=>{if(look&&look[2]===e.pointerId){yaw+=(e.clientX-look[0])*.005;pitch=clamp(pitch+(e.clientY-look[1])*.004,-1.18,1.23);look[0]=e.clientX;look[1]=e.clientY}});
for(let key of ['pointerup','pointercancel'])addEventListener(key,e=>{if(look?.[2]===e.pointerId){look=null;resetFrame=true;holdUntil=(driving?driveSeconds:elapsed)+2.4}});
addEventListener('resize',resize);
window.visualViewport?.addEventListener('resize',resize);
addEventListener('orientationchange',()=>{releaseTouches();setTimeout(resize,260)});
$('world').addEventListener('webglcontextlost',e=>{e.preventDefault();if(state==='play'&&!paused)settings();$('status').textContent='图形资源正在恢复…';$('loading').hidden=false});
$('world').addEventListener('webglcontextrestored',()=>{$('loading').hidden=true;resetFrame=true;resize()});
let oldPose='',lastHUD=-1,lastIdle=0;
function frame(t){
 const dt=last?min(.1,(t-last)*.001):0;last=t;
 if(!paused&&state==='play')tick(dt);
 if(state==='play'&&t-lastHUD>65){updateHUD();lastHUD=t}
 let pose=[photo,state,pos,side,yaw,pitch,currentYaw,wait].join();
 const refresh=!paused&&state==='play'&&(!mobile||abs(speed)>.005||transfer>0||t-lastIdle>110);
 if(refresh||resetFrame||pose!==oldPose||photo>=0&&look){cameraPose();draw(dt);lastIdle=t;oldPose=pose}
 requestAnimationFrame(frame)
}
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {KTX2Loader} from 'three/examples/jsm/loaders/KTX2Loader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {clone as cloneRig} from 'three/examples/jsm/utils/SkeletonUtils.js';
const models={},props=[],grove=[],walkers=[],vehicles=[];
const autos=['silver-sedan-car','black-sedan-car','gray-crossover-suv','white-suv','red-sedan-car'];
let stucco,cement,mulch;
async function loadBatch(queue,callback){
 let cursor=0;
 await Promise.all(Array.from({length:mobile?3:queue.length},async()=>{
  while(cursor<queue.length)await callback(queue[cursor++])
 }))
}
async function loadModels(){
 const manager=new T.LoadingManager();
 manager.setURLModifier(url=>url.startsWith('basis_transcoder.')?ASSETS[url]:url);
 const basis=new KTX2Loader(manager).setWorkerLimit(mobile?1:3).detectSupport(renderer);
 const gltf=new GLTFLoader(manager).setKTX2Loader(basis).setMeshoptDecoder(MeshoptDecoder);
 let progress=0;
 const names=Object.keys(ASSETS).filter(k=>k.endsWith('.glb')&&k!=='clipped-hedge-straight.glb');
 await loadBatch(names,async file=>{
  const data=await (await fetch(ASSETS[file])).arrayBuffer();
  const model=await gltf.parseAsync(data,'');
  const key=file.slice(0,-4);models[key]=model;
  model.scene.traverse(m=>{
   if(m.isLight)m.visible=false;
   if(!m.isMesh)return;
   m.castShadow=m.receiveShadow=true;
   if(m.material.name.includes('autumn'))m.visible=false;
   if(m.material.map)m.material.map.anisotropy=mobile?4:10;
   if(m.material.name.includes('bark'))surface(m.material,'bark');
   if(m.material.alphaTest){
    m.material.alphaTest=.57;m.material.side=T.DoubleSide;m.material.shadowSide=T.DoubleSide;
    m.material.color.set(0xffefc7);surface(m.material,"leaves");
   }
   if(autos.includes(key)){
    reflection(m.material,true);m.material.roughness=.385;m.material.envMapIntensity=.94;
   }
   if(key==='dumpster')m.material.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n if(diffuseColor.g>diffuseColor.r*1.03) diffuseColor.rgb=diffuseColor.g*vec3(.12,.44,2.0);')};
  });
  $('status').textContent='正在载入街区与模型　'+(++progress)+' / '+names.length;
 });
 basis.dispose()
}
function place(name,x,z,angle=0,s=1,y=.125,range=112){
 let obj=models[name].scene.clone();obj.position.set(x,level(x,z)+y,z);obj.rotation.y=angle;
 if(Array.isArray(s))obj.scale.set(...s);else obj.scale.setScalar(s);
 scene.add(obj);props.push({obj,x,z,range});return obj
}
// Fitted tail lamps, trim and inset plates. Raycast the normalized mesh once per body style.
const rearMoulds=new Map();
function vehicleTrim(shell,id){
 if(rearMoulds.has(id))return rearMoulds.get(id).clone();
 shell.updateMatrixWorld(true);
 const ray=new T.Raycaster(),model=new T.Group(),p=[],col=[],idx=[],uv=[];
 function depth(x,y,sign){
  ray.set(new V(x,y,sign*4),new V(0,0,-sign));
  return ray.intersectObject(shell,true)[0]?.point.z??0
 }
 const sign=Math.abs(depth(0,1.15,1))>Math.abs(depth(0,1.15,-1))?1:-1;
 const high=id===2||id===3,mid=high?.927:.825;
 // Sample one mounting plane per rear plate, shared by its border, enamel and glyphs.
 const Y=mid-.218;
 const mount=sign*(.012+max(...[-.18,0,.18].flatMap(x=>[-.091,0,.091].map(y=>sign*depth(x,Y+y,sign)+.15*y))));
 const part=(x,y,w,h,tint,offset=.008,lettering=false)=>{
  const plate=abs(x)<.22&&y<Y+.1;
  let z=depth(x,y,sign);
  if(abs(z)<1.75)return;
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>{
    const X=x+w*a*.5,Y=y+h*b*.5;
    return [X,Y,depth(X,Y,sign)]
  });
  if(!plate&&corners.some(q=>abs(q[2]-z)>.14))return;
  let c=new T.Color(tint),k=p.length/3;
  for(let [X,Y,Z] of corners){
   p.push(X,Y,plate?mount+sign*((offset-.032)*.54-(Y-mid+.218)*.15):Z+sign*offset*.43);col.push(c.r,c.g,c.b);
   if(lettering)uv.push(.75*(.5+sign*(X-x)/w),.5+(Y-y)/h);
   else uv.push(.9,.5)
  }
  idx.push(k,k+1,k+2,k,k+2,k+3)
 }

 part(0,Y,.354,.182,0x222127,.033);part(0,Y,.318,.157,0xffffff,.043,true);
 part(0,mid+.015,.081,.048,0xc7c9c8,.036);
 for(let s of [-1,1]){
  for(let k=0;k<(high?0:13);k++){
   const t=k/12,x=s*(.368+t*.389),y=mid+.032*t+.019*t*t;
   const h=.054+.092*Math.sin(2.33*t);
   part(x,y,.033,h,0x600a15,.027);
   part(x,y+h*.196,.033,h*.243,0xda2027,.044);
   if(k<8)part(x,y-h*.168,.033,h*.134,0xe2d8c8,.057)
  }
  part(s*.613,.384,.142,.033,0x8f151b,.037)
 }
 const geom=new T.BufferGeometry();
 geom.setAttribute('position',new T.Float32BufferAttribute(p,3));
 geom.setAttribute('color',new T.Float32BufferAttribute(col,3));
 geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geom.setIndex(idx);geom.computeVertexNormals();
 // A fictional plate occupies 3/4 of this atlas. The final white strip is
 // reserved for the vertex-coloured lens panels, keeping one draw per trim.
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=192;
 const g=canvas.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,512,192);
 g.fillStyle='#f4f2e9';g.fillRect(0,0,384,192);g.fillStyle='#254769';g.textAlign='center';
 g.font='bold 30px Georgia';g.fillText('South Carolina',192,34);
 g.font='bold 82px Arial';g.fillText(['PCE 217','CLB 372','UCS 691','WDL 418','GRN 763'][id],192,133,350);
 g.font='bold 20px Arial';g.fillText('PALMETTO STATE',192,174);
 for(let x of [31,353])for(let y of [20,172]){g.beginPath();g.arc(x,y,5,0,2*PI);g.fill()}
 const atlas=new T.CanvasTexture(canvas);atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=8;
 const lamp=new T.Mesh(geom,new T.MeshBasicMaterial({map:atlas,vertexColors:true,side:T.DoubleSide}));model.add(lamp);
 model.userData.rear=sign;rearMoulds.set(id,model);return model.clone()
}

function car(x,z,a,id=floor(rand()*5),y=.045,moving=false){
 let key=autos[id],o=models[key].scene.clone();
 let b=new T.Box3().setFromObject(o),sz=b.getSize(new V()),mid=b.getCenter(new V());
 let scale=new V([1.86,1.83,1.91,1.98,1.87][id]/sz.x,[1.47,1.46,1.64,1.78,1.46][id]/sz.y,[4.71,4.77,4.49,4.89,4.66][id]/sz.z);
 o.scale.copy(scale);o.position.set(-mid.x,-b.min.y,-mid.z).multiply(scale);
 let group=new T.Group();group.add(vehicleTrim(o,id),o);group.position.set(x,level(x,z)+y,z);group.rotation.y=a;
 let shadow=new T.Mesh(new T.PlaneGeometry(3.55,6.9),new T.MeshBasicMaterial({map:aoTex,transparent:true,opacity:.93,depthWrite:false}));
 shadow.rotation.x=-PI/2;shadow.position.y=.023;group.add(shadow);
 const inner=shadow.clone();inner.scale.set(.84,.91,1);inner.position.y=.021;group.add(inner);
 if(!moving){
  let sx=(level(x+.5,z)-level(x-.5,z)),sz=(level(x,z+.5)-level(x,z-.5));
  group.quaternion.premultiply(new T.Quaternion().setFromUnitVectors(new V(0,1,0),new V(-sx,1,-sz).normalize()));
  const radiusX=[.93,.915,.955,.99,.935][id],radiusZ=[2.355,2.385,2.245,2.445,2.33][id];
  let contact=shadow.clone();contact.scale.set(.66,.68,1);contact.position.y=.024;group.add(contact);
  props.push({obj:group,x,z,a,radiusX,radiusZ,range:135})
 }
 scene.add(group);
 return group
}
function cars(){
 for(let i=-15;i<=17;i++){
  if(i!==-6&&i!==-14)car(2.8*i+1.4,6.6+rand()*.37,rand()<.21?PI:0,i<0?[3,4,1,2,0,1,2,0,1,4,0,3,1,2,0,1][-i]:floor(rand()*4));
  if(i%6)car(2.8*i+1.4,14+rand()*.62,rand()<.55?PI:0)
 }
 for(let [x,id] of [[-4.2,3],[-12.6,0],[1.4,2],[4.2,0]])car(x,-7.25,PI,id);
 for(let i=0;i<12;i++)if(i%4)car(-41.6+i*4.79,-24.7,0,i%5);
 for(let i=0;i<13;i++)rand(); // Keep the surrounding trees stable after re-striping.
 for(let i=0;i<6;i++)vehicles.push(car(0,0,0,i%5,.1,true));
}
// Fit the root flare to each model's own lowest ring, including rotation,
// trunk lean and non-uniform scale. Nearby trees keep their individual bark.
const feet=new Map();
function footRing(obj){
 if(feet.has(obj.geometry))return feet.get(obj.geometry);
 const a=obj.geometry.attributes.position,ring=[];
 if(a){
  let low=Infinity;
  for(let i=0;i<a.count;i++)low=min(low,a.getY(i));
  for(let i=0;i<a.count;i++)if(a.getY(i)<=low+.012)ring.push(new V().fromBufferAttribute(a,i))
 }
 feet.set(obj.geometry,ring);return ring
}
function flare(tree,x,z,h){
 const south=x< -570&&x> -689&&z> -424&&z< -415;
 const verge=z< -412&&z> -425&&(x< -245&&x> -395||x< -801&&x> -939);
 const garden=z< -430&&z> -463&&x>-126&&x<-90;
 const ground=south?(x> -673.45?.086:.19):verge?.219:garden?.19:.016;
 const k=x*.89+z*.737;
 let cx=x,cz=z,r=clamp(.021*h,.158,.48);
 tree.updateMatrixWorld(true);
 tree.traverse(m=>{
  if(!m.isMesh||!m.name.toLowerCase().includes('trunk'))return;
  const ring=footRing(m);if(ring.length<3)return;
  const pts=ring.map(p=>p.clone().applyMatrix4(m.matrixWorld));
  const box=new T.Box3().setFromPoints(pts),center=box.getCenter(new V()),width=box.getSize(new V());
  if(hypot(center.x-x,center.z-z)<.48){
   cx=center.x;cz=center.z;r=clamp(max(width.x,width.z)*.505,.111,.56)
  }
 });
 r*=.94;
 const count=5+floor(abs(sin(k))*2.99),n=40;
 const layers=[[ground-.15,1.19,1.19],[ground-.012,1.158,.714],[ground+r*.19,1.066,.425],[ground+r*.52,.98,.327],[ground+r*.91,.943,.142],[ground+r*1.34,.76,.062],[ground+r*1.93,.38,0]];
 const tilt=new V();
 const rim=(i,j)=>{
  const a=i*2*PI/n,[y,base,spread]=layers[j];
  const bulge=(.5+.5*cos(a*count+k+sin(a*3+k)*.48+j*.124))**2;
  let radius=r*(base+spread*bulge*(.78+.22*cos(3*a+k))+.047*sin(a*4+k));
  tilt.set(0,y,0).applyQuaternion(tree.quaternion);
  return [cx+cos(a)*radius+tilt.x,y+.017*sin(a*5+k)+.038*sin(a*3+k)*j,cz+sin(a)*radius+tilt.z]
 };
 const b=batch(bark,cx,cz),offset=b.p.length/3;
 for(let j=0;j<layers.length;j++)for(let i=0;i<n;i++){
  const [u,y,v]=rim(i,j),id=offset+j*n+i,next=offset+j*n+(i+1)%n;
  const shade=[.35,.62,.86,1,1,1,1][j];
  b.p.push(u,level(u,v)+y,v);b.uv.push(i/n,y);b.c.push(shade,shade,shade);
  if(j>0)b.ix.push(id-n,id,next-n,next-n,id,next)
 }
 // A rounded mound joins the roots to the lawn. The old flat square could
 // sit twenty centimetres over the grass and had no sides when viewed on foot.
 if(south&&x> -673.45||garden){
  const rim=(i,t)=>{
   const a=2*PI*i/20,r=(.92+.06*cos(a*3+k)+.04*cos(a*7))*(1-t*.64);
   return [cx+cos(a)*r,lerp(-.037,ground,t),cz+sin(a)*r]
  };
  for(let i=0;i<20;i++){
   quad(mulch,rim(i,0),rim(i+1,0),rim(i+1,1),rim(i,1),0x9e7954,.16,.41);
   quad(mulch,rim(i,1),rim(i+1,1),[cx,ground,cz],[cx,ground,cz],0x74573d,.1,.26)
  }
 }
 deck(ao,cx,cz,r*5.4,r*5.4,ground+.002,0);
}

// Warp crown and branches together in tree coordinates. Each species has
// three profiles, shared across the whole route and matched between LODs.
const crownVariants=new Map();
function canopy(name,variant,far){
 const key=name+(far?'-far':''),cache=key+variant;
 if(crownVariants.has(cache))return crownVariants.get(cache);
 const tree=models[key].scene.clone(),a=variant*2.11;
 const height=name==='plane-tree'?22.46:17.57;
 const tips=[];
 tree.traverse(m=>{
  if(!m.isMesh||!m.visible||m.name.includes('trunk'))return;
  m.updateMatrix();
  const inv=m.matrix.clone().invert(),g=m.geometry.clone(),pos=g.attributes.position,p=new V();
  const xyz=new Float32Array(pos.count*3),openness=new Float32Array(pos.count);
  const spray=!far&&m.name==='leaves'&&g.index&&g.index.count*2===pos.count*3;
  const ids=g.index?.array,stem=new V(),axis=new V(),knot=new V(),bend=new T.Quaternion();
  // Each atlas cell is an indexed four-corner leaf cluster. Move its centre
  // with the parent bough. Shearing corners separately stretches the veins.
  for(let i=0;i<pos.count;i+=spray?4:1){
   const j=i*1.5;
   if(spray){
    p.set(0,0,0);
    for(const n of [0,1,2,5])p.add(stem.fromBufferAttribute(pos,ids[j+n]));
    p.multiplyScalar(.25).applyMatrix4(m.matrix);knot.copy(p)
   }else p.fromBufferAttribute(pos,i).applyMatrix4(m.matrix);
   const {x,y,z}=p,dist=hypot(x,z),angle=Math.atan2(z,x),weight=min(1,dist/6)*clamp((y-.2*height)/4,0,1);
   // A smooth 3D displacement in tree coordinates bends each branch and
   // its sprays together. Avoid affine scaling of the overall silhouette.
   const flex=clamp(dist/3.9,0,1)*clamp((y-1.8)/3.3,0,1);
   p.x+=flex*(.31*sin(y*1.42+z*.86+a)+.094*cos(z*2.64+x*1.37));
   p.z+=flex*(.26*cos(y*1.16+x*.9+a)+.086*sin(x*2.34+z*1.28));
   p.y+=flex*(.28*sin(x*1.46+z*.77+a)+.131*sin(z*2.22-x*1.01));
   const lobe=.088*sin(3*angle+a+.23*y)+.072*cos(5*angle-.31*y+a);
   p.x+=x*weight*(lobe+.065*cos(a));p.z+=z*weight*(lobe-.048*cos(a));
   p.y+=weight*(.53*cos(3*angle+a*.7)+.29*sin(5*angle+y*.51)+.25*cos(.82*x+z*.4+a));
   if(!far&&m.name==='branches'&&dist>3.5&&y<height*.79&&i%7===0)tips.push(p.clone());
   // Relative depth in this tree's crown, shared by every rotated instance.
   const sky=clamp(.04+.67*clamp((y/height-.34)/.61,0,1)+.48*dist/(height*.39),0,1);
   if(!spray){
    openness[i]=sky;p.applyMatrix4(inv).toArray(xyz,3*i);continue
   }
   const phase=i*37.174+a,theta=i*.48+angle;
   axis.set(cos(theta),.28*cos(phase),sin(theta)).normalize();
   bend.setFromAxisAngle(axis,.71*sin(phase)+.16*cos(z*2.6));
   const size=.744+.128*cos(phase*3.2);
   p.y+=.17*sin(phase*.79);
   for(const n of [0,1,2,5]){
    const id=ids[j+n];
    stem.fromBufferAttribute(pos,id).applyMatrix4(m.matrix).sub(knot).applyQuaternion(bend).multiplyScalar(size);
    // Slight droop toward the tips and a bend about the shared diagonal.
    const fall=(n===1||n===5)?.15:-.036;
    stem.y-=stem.length()*(fall+.083*sin(phase*.68));
    openness[id]=clamp(sky+.115*cos(phase)+.09*stem.y,0,1);
    stem.add(p).applyMatrix4(inv).toArray(xyz,3*id)
   }
  }
  g.setAttribute('canopySky',new T.BufferAttribute(openness,1));g.setAttribute('position',new T.BufferAttribute(xyz,3));g.computeBoundingSphere();g.computeBoundingBox();m.geometry=g
 });
 // Add short stems and folded, tapered leaf blades along the lower branches.
 // All the near leaves on a tree are one mesh, with no transparent cards.
 if(tips.length){
  const xyz=[],rgb=[],index=[];
  function blade(a,b,c,d,tone){
   const start=xyz.length/3;
   for(const p of [a,b,c,d]){xyz.push(p.x,p.y,p.z);rgb.push(tone.r,tone.g,tone.b)}
   index.push(start,start+1,start+2,start,start+2,start+3)
  }
  const barkColor=new T.Color(0x52442f);
  const leaves=[0x4b652e,0x5b7533,0x3a5429,0x73833e,0x718b35].map(c=>new T.Color(c));
  const n=min(tips.length,mobile?115:232);
  for(let i=0;i<n;i++){
   const p=tips[floor(i*tips.length/n)],a=Math.atan2(p.z,p.x)+.63*cos(i*4.53);
   const dir=new V(cos(a),-.55+.31*sin(i*1.33),sin(a)).normalize();
   const side=new V(-sin(a),0,cos(a)),reach=.66+.22*cos(i*2.65);
   const along=(t,width)=>p.clone().addScaledVector(dir,t*reach).addScaledVector(side,width);
   blade(along(0,-.017),along(0,.017),along(1,.006),along(1,-.006),barkColor);
   for(let j=0;j<10;j++){
    const t=.18+j*.084+.037*cos(i*4.3+j*9.7),s=j%2?1:-1,stem=along(t,0),tip=along(t+.17,.11*s);
    tip.y+=.091*sin(i+j*1.24);
    const mid=stem.clone().lerp(tip,.49),span=new V(-.031*cos(a)*s,.031*cos(j*2.18+i),-.031*sin(a)*s).addScaledVector(side,.032);
    const left=mid.clone().add(span),right=mid.clone().sub(span);
    left.y-=.023;right.y-=.023;
    blade(stem,left,tip,right,leaves[(j+3*i)%leaves.length])
   }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  g.setIndex(index);g.computeVertexNormals();
  const tipsMesh=new T.Mesh(g,plain);tipsMesh.receiveShadow=true;tree.add(tipsMesh)
 }
 // The decimated models are 12–20% narrower than their near counterparts.
 // Match the extremities before switching distance to avoid a sudden shrink.
 if(far){
  const bounds=o=>new T.Box3().setFromObject(o,true).getSize(new V());
  const nearSize=bounds(canopy(name,variant,false)),farSize=bounds(tree);
  const ratio=nearSize.divide(farSize);
  for(const m of tree.children){
   m.position.multiply(ratio);m.scale.multiply(ratio)
  }
 }
 crownVariants.set(cache,tree);return tree
}

// Filter light through the thinnest parts of a spray. The depth pass uses
// the model UV and leaf alpha so holes in the shadow stay attached to the branch.
const foliageDepth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});
foliageDepth.onBeforeCompile=shader=>{
 shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>',`
  #ifdef USE_MAP
   vec2 leafCell=floor(vMapUv*136.);
   vec3 hs=fract(vec3(leafCell.xyx)*.1031);
   hs+=dot(hs,hs.yzx+33.33);
   float pore=fract((hs.x+hs.y)*hs.z);
   if(diffuseColor.a<.60+.13*pore || pore<.142) discard;
  #endif
  #include <alphatest_fragment>`);
};
function tree(x,z,h=10+rand()*6,detail=true,forced=false){
 const streetIsland=forced&&(x===-84.79||x===-84.76)&&abs(z+192)<9;
 if(!forced&&(planted.some(([a,b])=>hypot(a-x,b-z)<4.7)||x>-132&&x<-58&&z<-378&&z>-475))return;
 // Keep trunks outside both the sidewalk and the lateral walking envelope.
 if(z<-39 && z>-411 && x>-100 && x<-54){
  let i=7;while(z<path[i][1])i++;
  let [a,b]=path[i-1],[u,v]=path[i],center=lerp(a,u,(z-b)/(v-b));
  if(abs(x-center)<2.05)x=center+(x>=center?2.7:-2.7)
 }
 planted.push([x,z]);
 // Keep the sightline to the lobby and the front steps open.
 if(z<-436&&z>-448&&x>-1005&&x<-882){z=-492;x-=12}
 if(z<-412&&z>-435&&abs(x+535)<15){x=x<-533?-512:-509;z=x<-511?-389:-405}
 if(z<-412&&z>-445&&abs(x+464)<14){
  if(z<-430)z=-443;
  else{z=-403+sin(x)*2;x=x>-464?-445:-482}
 }
 if(x< -809&&x> -845&&z< -414&&z> -421){
  if(x>-841.7&&x<-816){x=x<-830?-842.4:-811.47;h=min(h,3.37)}
  else if(x>=-816){x=-808.33;h=min(h,7.87)}
  z=-417.55;
  box(x,.128,z,1.98,.073,1.98,0x897566,cement,0,2);
  deck(mulch,x,z,1.79,1.79,.208,0xbfa47d,0,1.2);
  deck(ao,x,z,2.01,2.01,.219,0);
 }
 if(z<-412&&z>-425&&x>-398&&x<-267){
   z=-418.51;
   if(abs(x+291)<8)x=-302;
   if(abs(x+282.3)<.3){x=-284.26;z=-413.8;h=13.1}
   if(x< -297&&x> -328){for(let k=0;k<3;k++)rand();return}
   box(x,.148,z,2,.068,2,0x93775d,cement,0,2);
   deck(mulch,x,z,1.76,1.76,.217,0x765334,0,1);
   deck(ao,x,z,2.6,2.6,.225,0)
 }
 if(z<-374&&z>-418&&x<-709&&x>-788)z=-369;
 if(z< -80&&z> -89&&x> -69&&x< -56&&abs(z+85-(x+65)*.46)<2.15)z-=3.8;
 if(z<-74&&z>-91&&x>-77&&x<-66&&abs(z+84)<3.4)z=-91.5;
 if(z<-146&&z>-170&&x<-58&&x>-80)x=-56;
 if(z<-126&&z>-380&&x<-50&&x>-81){
  x=max(x,-92.23-(z+130.38)*.02121+8.59);
  for(let plot of [-173,-222,-271,-304,-365])if(abs(z-plot)<2.31)z=plot-3.76
 }
 if(z<-127&&z>-380&&x>-100&&x<-90)x=min(x,-92.23-(z+130.38)*.02121-8.8);
 if(z<-377&&z>-411&&x>-82&&x<-76)x=-74.9;
 if(x<-82&&x>-96&&z<-126&&z>-375)x=-92.23-(z+130.38)*.02121-9.5;
 if(z<-436&&z>-448&&x>-936&&x<-900)z=-439.55;
 if(z<=-452&&x>-1008&&x<-942)x-=70;
 // Keep the planting clear of the full Koger footprint, including crowns
 // crossing the side glazing and the blank wall behind it.
 if(z< -447&&z> -522&&x< -923&&x> -1010)z=-524-3.4*cos(x);
 // Keep secondary drives and footpaths clear as well as the walking route.
 if(x>-84&&x<-9&&abs(z+61+(x+75)*.041)<3.4)z+=4.8;
 if(x>-76&&x<-12&&z<-44&&z>-82){
  if(abs(z+76-max(0,x+60)*.5)<2.7)z-=4;
  if(abs(z+57.7)<2.1)z+=4.2;
  if(abs(z+61+(x+75)*.041)<3.3)z=-66.7;
  if(x>-60&&abs(z+76-(x+60)*.5)<4.7)z=-77.1+(x+44)*.12
 }
 if(x>-83&&x<-30&&z<-144&&z>-290){
  for(let drive of [-159.9,-193.33,-205.67,-219.39,-234.94,-249.88,-267.25])if(abs(z-drive)<3.86)z=drive+4.32;
  if(x>-80&&x<-61&&abs(z+159)<10)x=-58.5
 }
 if(x<-578&&x>-687&&z<-436&&z>-475){
  if(z>-445&&abs(x+674)>4)z=-440.2;
  else {x=x>-664?-646:-684;z-=6.7}
  h=min(7.33+1.58*cos(x*.37),h)
 }
 let name=rand()<.44?'plane-tree':'sugar-maple',factor=h/(name==='plane-tree'?22.46:17.57),a=rand()*6.28,w=factor*(.91+rand()*.33);
 // The gate's custom leader replaces the stock trunk at this site.
 if(abs(x+73.38)<.03&&abs(z+70.91)<.03)return;
 if(abs(x+71.75)<.03&&abs(z+69)<.03)return;
 if(x<-92&&x>-96&&z<-83&&z>-89){x-=3.35;w*=.82}
 if(x>-77&&x<-74&&z<-88&&z>-94){factor*=.61;w*=.74}
 if(x===-118.7&&z===-438.4)w*=1.30;
 if(x===-103.3&&z===-453)w*=.76;
 if(x<-122&&x>-690&&z<-412&&z>-448){w*=1.27;factor*=1.14}
 if(x< -478&&x> -500&&z>-422&&z< -414){w*=.36;factor*=.41}
 if(x< -158&&x> -260&&z< -435&&z> -446){w*=.83;factor*=.69}
 if(x===-284.26){w*=.84;factor*=.86}
 if(x>-110&&x<-70&&z<-40&&z>-220)w*=1.33;
 // Interlocking oak canopies at the brick gates. Leave the crossing open.
 if(x>-102&&x<-65&&z<-48&&z>-86){
  w*=1.23+.07*sin(z);factor*=.93+.061*cos(x);
  a+=.44*cos(z)
 }
 if(streetIsland){z=h>8?-186.51:-196.62;x=-82.08-(z+186.51)*.02121;w*=h>8?1.07:.84}
 if(x>-43&&x<53&&z>19&&z<39){z+=26;h*=.63;factor*=.63;w*=.68}
 if(z<-365.83&&z>-381.45&&x>-81.28&&x< -62)return;
 if(x>-116&&x<-94&&z<-389&&z>-402.8){x=min(x,-108.64);w*=.69}
 if(x===-77.52)z=-252.57;
 if(x===-78.76)z=-264.68;
 if(x===-99.37)z=-250.52;
 if(x!==-99.37&&x< -96&&x>-106&&z<-235&&z>-258)return;
 if(x!==-77.52&&x!==-78.76&&z<-236&&z>-274&&x>-83&&x< -60)return;
 if(z<-254&&z>-273&&x>-111&&x< -90)return;
 if(!streetIsland&&z<-179&&z>-212&&x>-86&&x< -81)return;
 if(x< -83&&x>-101&&z<-2&&z>-31)return; // Open lawn opposite the garage drive.
 if(!streetIsland&&x>-82&&x<-55&&z<-189.8&&z>-199.55)return;
 if(x>-81&&x<-54&&z<-333&&z>-363)return; // Keep the chapel gable clear.
 if(x<-840&&z<-390&&z>-450){w*=.62;factor*=.7}
 // Wade Hampton occupies the entire strip behind the west curb.
 if(x>-118&&x< -91&&z< -328&&z> -393)return;
 if(x< -570&&x> -689&&z> -424&&z< -415){
  if(abs(x+671)<3)x=-675.52;
  if(grove.some(t=>hypot(t.x-x,t.z+418.44)<2.5))return;
  z=-418.44;
  w*=.87
 }
 // The shop block is open to the street. Preserve both access aprons.
 if(x<-709&&x>-842&&z<-436&&z>-445){
  if(!forced&&x<-752&&x>-802)return;
  factor*=.59;w*=.51
 }
 if(x<-708&&x>-767&&z>-422&&z<-416){factor*=.55;w*=.48}
 if(x<-573&&x>-655&&z>-422&&z<-416){factor*=.72;w*=.75}
 if(x<-651&&x>-685&&z<-438&&z>-441.5){
  const f=(j,r,t)=>{
   let R=r*(1.013+.129*sin(j*1.31+x)+.058*cos(j*3.39));
   return [x+cos(j*PI/12)*R*1.15,t,z+sin(j*PI/12)*R*.935]
  };
  for(let j=0;j<24;j++)quad(mulch,f(j,1,.009),f(j+1,1,.009),f(j+1,0,.061),f(j,0,.061),0xb3ae9c,.2,1.45)
 }
 // Parking entrances have an open six metre throat.
 if((z>-424&&z<-404&&[722,779].some(d=>abs(x+d)<3.7))||
    (z<-434&&z>-455&&[766,807,833].some(d=>abs(x+d)<3.7)))return;
 // Avoid multiplying several independent street-specific width boosts.
 w=min(w,factor*1.235);
 if(x< -211&&x> -234&&z> -422&&z< -394&&x!==-226.12)return;
 // Keep the north service yard clear of trunks, except for its two tree islands.
 if(z<-436&&z>-449&&x< -136&&x> -174){
  if(x!==-143&&x!==-163.4)return;
  z=-449.48;
  if(grove.some(t=>hypot(t.x-x,t.z-z)<2))return
 }
 const variant=floor(abs(sin(x*.453+z*.213))*2.999);
 const leansOverBank=x< -89&&x> -97&&z< -62&&z> -89;
 if(leansOverBank)a=PI/2;
 if(x> -55&&x< -13&&z< -67&&z> -100)factor*=.93+.18*cos(x*5);
 let near=canopy(name,variant,false).clone(),far=canopy(name,variant,true).clone();
 for(let o of [near,far]){o.traverse(q=>{if(q.isMesh&&q.material.alphaTest)q.customDepthMaterial=foliageDepth});o.position.set(x,level(x,z)-.04,z);o.scale.set(w,factor,w*(.979+.094*sin(x)));o.rotation.y=a;o.rotation.z=leansOverBank?.092+.087*cos(x):x<-672&&x>-680&&z>-421&&z<-415?-.081:.071*sin(x*.77);o.rotation.x=leansOverBank?.19+.07*sin(z):.029*cos(z*.43);scene.add(o)}
 if((x>-129&&x<58&&z>-462&&z<32)||(x<-129&&x>-1018&&z> -450&&z< -404)){
  flare(near,x,z,h)
 }
 grove.push({x,z,near,far});
 deck(ao,x,z,h*.56,h*.56,.013,0x000000)
}
function activity(){
 let put=(x,z,side,id,span,phase)=>{
  let ref=models[['casual-walker','hiker','dog-walker'][id]],obj=cloneRig(ref.scene),mix=new T.AnimationMixer(obj),clip=ref.animations.find(a=>a.name==='walk');
  let tone=pick([0x9ca3aa,0x913c3a,0x37414e,0xad9968,0xabc0cc,0x153c60,0xe2dfc5]);
  obj.traverse(m=>{if(m.isMesh){m.frustumCulled=false;m.material=m.material.clone();m.material.side=T.FrontSide;
   m.material.onBeforeCompile=s=>{s.uniforms.coat={value:new T.Color(tone)};s.fragmentShader='uniform vec3 coat;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   if(abs(diffuseColor.r-diffuseColor.b)<.078 && diffuseColor.g>.08 && diffuseColor.g<.66) diffuseColor.rgb*=coat*1.45;`)}
  }});
  mix.clipAction(clip).play();obj.scale.setScalar(.96+rand()*.072);
  let shadow=new T.Mesh(new T.PlaneGeometry(.93,1.23),new T.MeshBasicMaterial({map:aoTex,transparent:true,opacity:.85,depthWrite:false}));
  shadow.rotation.x=-PI/2;shadow.position.y=.016;obj.add(shadow);scene.add(obj);
  walkers.push({obj,mix,x,z,side,span,phase,pace:1.14+rand()*.36})
 };
 for(let i=0;i<29;i++){
  let x=-168-i*23.35;if(!streetCuts.some(v=>abs(v-x)<23))put(x,-437+max(0,x+225)*.032,PI/2,i%3,9,rand()*36)
 }
 for(let [i,x] of [-589,-609,-642,-665,-717,-742,-788].entries()){
  const keep=seed;put(x,-437.1,PI/2,i%3,6,3.71*i);seed=keep
 }
 for(let i=0;i<9;i++)put(-97.67+.02121*(29.62+i*25),-160-i*25,0,i%3,9,rand()*36);
 for(let p of [[-100,-416.24,PI/2,1,4,3],[-105,-416.95,PI/2,0,4,5],[-95.6,-433,0,0,3,2],[-94,-436,0,1,3,4],[-87,-430.95,PI/2,1,5,5],[-76.2,-432,0,2,3,1],[-66,-417,PI/2,0,4,3],[-53,1,0,0,3,4],[-946,-419.4,PI/2,1,10,10],[-956,-389,0,0,8,3]])put(...p)
}
// Two independently hinged iron leaves, as seen at 1503 Greene in May 2012.
const greeneGate=[];
function animateCity(){
 for(const leaf of greeneGate){
  const opened=driving?1-T.MathUtils.smoothstep(abs(pos-641),10,27):0;
  leaf.rotation.y=leaf.userData.swing*opened*PI/2
 }
 showShrubs(camera.position.x,camera.position.z,(mobile?[8,11,14]:[11,16,21])[quality],mobile?29:43);
 let {x:cx,z:cz}=camera.position;
 for(let {x,z,near,far} of grove){
  let d=hypot(x-cx,z-cz);near.visible=d<(mobile?[20,32,45]:[27,50,78])[quality];far.visible=!near.visible&&d<(mobile?[100,130,160]:[108,170,210])[quality]
 }
 for(let {obj,x,z,range,laneOccupied} of props)obj.visible=!(driving&&laneOccupied)&&hypot(x-cx,z-cz)<(mobile?min(range,[74,95,110][quality]):range);
 for(let p of walkers){
  let {obj,mix,phase,pace,span,side}=p,t=phase+elapsed*pace,d=span-abs(t%(4*span)-2*span);
  let x=p.x+d*sin(side),z=p.z+d*cos(side);
  if(driving&&x>-101&&x<-72&&z<-408&&z>-441){
   x=x>-87?max(-79,x):min(-96,x);
   z=z>-425?max(z,-417.5):min(z,-433)
  }
  obj.visible=hypot(x-cx,z-cz)<[38,65,85][quality];if(!obj.visible)continue;
  obj.position.set(x,walkLevel(x,z)+.162,z);obj.rotation.y=side+(t%(4*span)>2*span?PI:0);mix.setTime(t*.74)
 }
 for(let i=0;i<vehicles.length;i++){
  // A player may enter midway through a signal phase via the route controls.
  // Reserve the crossing until they clear it. Limit acceleration on release.
  const j=i>>1,s=i%2?1:-1,index=[0,2,4][j],t=(elapsed+index*3.7+2)%14,v=vehicles[i];
  const along=(j===0?cx+85:cz+423)*s;
  const across=j===0?cz+125+.18*(cx+85)-s*3:cx+(j===1?555:863)-s*(j===1?2.25:6.4);
  let motion=v.userData.crossing;
  const desired=(t-2.5+s*.65)*10;
  if(!motion||motion.time>t)motion=v.userData.crossing={at:abs(across)<6.8&&abs(along)<9?min(along-5.6,desired):desired,speed:10,time:t};
  const dt=min(.12,t-motion.time);
  const nearCrossing=abs(across)<6.8&&abs(along)<9&&state==='play'&&!driving&&photo<0;
  const ahead=along-motion.at;
  let targetSpeed=nearCrossing&&ahead>0?min(10,Math.sqrt(16*max(0,ahead-4.9))):10;
  motion.speed=min(targetSpeed,motion.speed+dt*4.2);
  motion.at=min(desired,motion.at+motion.speed*dt);
  motion.time=t;
  const delta=motion.at*s;
  const x=j===0?-85+delta:(j===1?-555:-863)+s*(j===1?2.25:6.4),z=j===0?-125-.18*delta+s*3:-423+delta;
  v.visible=!driving&&t<9.7&&motion.at<51&&hypot(x-camera.position.x,z-camera.position.z)<160;
  v.position.set(x,level(x,z)+.138,z);
  v.rotation.y=(j===0?1.75:0)+(s<0?PI:0)
 }
}
function urban(){
 // utility poles and sagging overhead lines along the lot
 for(let i=0;i<7;i++){
  let x=70-i*27;
  tube([x,0,24],[x,10.8,24],.153,.108,0x765945,bark);box(x,9.8,24,.17,.13,2.52,0x765945);
  for(let dir of [-1,1]){
   box(x+.46*dir,7.38,24,.92,.09,.16,0x6a6968,metal);
   box(x+.93*dir,7.28,24,.372,.199,.622,0x465151,metal);
   box(x+.93*dir,7.254,24,.362,.037,.596,0xe2e1dc)
  }
  if(i<6)cable([x,8.1,24.13],[x-27,8.1,24.13],.83,.024);
  for(let z of [23,24,25]){
   tube([x,9.84,z],[x,10.11,z],.083,.07,0x444744);
   if(i<6)for(let k=0;k<9;k++){
    let f=k=>[x-k*3,10.12-.65*sin(PI*k/9),z];tube(f(k),f(k+1),.015,.015,0x1e2023,plain,3)
   }
  }
 }
 for(let x=-48;x<64;x+=2.5)box(x,.05,21,.12,1.07,.12,0x454c4b);
 for(let y of [.32,.96])box(7.5,y,21,111,.078,.081,0x464946);
 for(let x=-136;x>-846;x-=48){
  if(streetCuts.some(a=>abs(x-a)<17))continue;
  if(abs(x+464)<16||abs(x+624)<8)continue;let z=-419.55+max(0,x+225)*.032;
  tube([x,.13,z],[x,1.03,z],.308,.362,0x28332e,metal,14);
  tube([x,1.03,z],[x,1.18,z],.395,.218,0x232725,metal,14);deck(ao,x,z,1.3,1.3,.15,0x000000);
  for(let t=0;t<PI*2;t+=.4)tube([x+.308*sin(t),.16,z+.308*cos(t)],[x+.36*sin(t),1,z+.36*cos(t)],.018,.018,0x151a1b,plain,4);
 }
 for(let k=0;k<3400;k++){
  let [x,z]=sample(rand()*(total-70)),v=rand()*.096+.025;
  deck(plain,x+rand()*4-2,z+rand()*4-2,v,v*.53,.136,pick([0x906845,0x77613a,0x7f7949,0x715138]),rand()*6)
 }
}

// Greene Street campus corner. Coordinates are metres in the local street grid.
function iron(x,z,X,Z,h=1.16,y=.17){
 const d=hypot(X-x,Z-z),n=Math.ceil(d/.143);
 for(let i=0;i<=n;i++){
  let u=lerp(x,X,i/n),v=lerp(z,Z,i/n),r=i%13?.018:.043;
  box(u,y,v,r*2,h+(i%13?0:.11),r*2,0x232524,metal)
 }
 for(let H of [.14,h-.1])tube([x,y+H,z],[X,y+H,Z],.029,.029,0x242726,metal,5);
}
function pier(x,z,w=.52,h=1.96){
 box(x,.1,z,w,h,w,0xb99582,brick,0,2.3);box(x,h,z,w+.15,.14,w+.15,0xcabcaa);box(x,h+.14,z,w+.04,.115,w+.04,0xe6decc)
}
function dorm(x,z,w,depth,center=false){
 const tan=0xffdbab,trim=0xf7f6ed;
 // Petigru's three visible storeys sit below a pitched roof.
 const height=center?16.5:12.38;
 box(x,0,z-depth/2,w,height,depth,tan,stucco,0,4.4);
 if(!center)hipRoof(x,z-depth/2,w,depth,height,4.6,0x4f4943);
 box(x,.1,z-depth/2,w+.15,.66,depth+.15,0xc2a080,stucco,0,3);
 for(let [y,h,extra,col] of [[4.0,.17,.28,0xdcb78c],[12.15,.14,.44,0x968268],[12.29,.51,.51,trim],[12.8,.16,.72,0xe7ddcc],[13,.21,.9,trim],[16.37,.15,.55,trim],[16.52,.2,.79,0x999893],[16.72,.15,1,0x4e4b49]]){
  box(x,center?y:y*.749,z-depth/2,w+extra,center?h:h*.75,depth+extra,col)
 }
 const fx=(dx,y,d,b,h,l,c,m=plain)=>box(x+dx,y,z+d,b,h,l,c,m,0,m===stucco?4:0);
 if(center){
  fx(0,.12,.37,10.45,16.27,.84,0xffe0ae,stucco);
  for(let dx of [-10.86,-5.34,-4.32,-1.89,1.89,4.32,5.34,10.86]){
   let off=abs(dx)>5.3?.13:.88;
   fx(dx,.22,off,.39,15.98,.27,0xf4c696,stucco);
   fx(dx,12.05,off,.56,.28,.45,0xf8eacf)
  }
  for(let y of [4.02,12.22,12.78,16.38])fx(0,y,1,10.95,y===12.22?.58:.21,.53,y>5?trim:0xe3c29c);
  let roofZ=z+1.15;
  quad(stucco,[x-5.54,16.5,roofZ],[x+5.54,16.5,roofZ],[x,19.2,roofZ],[x,19.2,roofZ],tan,2,1);
  for(let a of [-1,1]){
   let X=x+a*5.89;
   quad(plain,[X,16.52,z+1.4],[x,19.34,z+1.4],[x,19.34,z-6],[X,16.52,z-6],0x494844);
   for(let [v,c] of [[-.12,trim],[.08,0x515453]])tube([X,16.55+v,z+1.35],[x,19.33+v,z+1.35],.095,.095,c,plain,6)
  }
  for(let i=0;i<24;i++){
   let P=k=>[x+.515*cos(k*PI/12),17.57+.515*sin(k*PI/12),z+1.19];
   tube(P(i),P(i+1),.084,.084,trim);quad(plain,[x,17.57,z+1.19],P(i),P(i+1),[x,17.57,z+1.19],0x293c46)
  }
  fx(0,.24,1.02,2.61,3.6,.43,0x846344);
  fx(0,.32,1.25,2.18,3.44,.09,0x473e33);
  fx(0,.38,1.32,1.88,2.74,.07,trim);
  for(let dx of [-.44,.44]){
   fx(dx,.47,1.375,.78,2.49,.02,0x2f3a3d,glass);
   fx(dx,.51,1.398,.72,.49,.024,0x676457);
   fx(dx*.35,1.21,1.43,.044,.58,.085,0xe4dbbc)
  }
  for(let dx of [-1.9,1.9]){fx(dx,2.36,1.07,.25,.78,.22,0x403a35);fx(dx,2.53,1.21,.17,.47,.13,0xffebce,light)}
  for(let i=0;i<3;i++)fx(0,.11+i*.091,2.26-i*.31,3.7,.094,.37,0xb9ac99);
 }
 function windowAt(dx,y,ww,hh,edge,dir=0){
  if(!center){
   if(y>13){rand();rand();rand();return}
   if(y>9)hh=1.75;
   if(y<2)y=1.49
  }
  let origin=dir?x+w/2:x+dx,Z=dir?z-dx:z+edge;
  const draw=(u,h,d,b,H,l,c,m=plain)=>box(origin+(dir?d:u),y+h,Z+(dir?-u:d),dir?l:b,H,dir?b:l,c,m);
  draw(0,-.13,.04,ww+.25,hh+.31,.13,0xe3b989);
  draw(0,-.035,.115,ww+.11,hh+.12,.08,0x8d7257);
  draw(0,0,.177,ww,hh,.077,trim);
  let inner=pick([0x7990a2,0x728798,0x637687,0x7a8996,0x7b8d9d]);
  draw(0,.065,.226,ww-.14,hh-.147,.028,inner,glass);
  rand(); // Blind height now depends on pane seed.
  rand(); // Original blind fabric selection, now shaded inside the pane.
  if(!center){
   for(const s of [-1,1])draw(ww*s*.17,0,.261,.049,hh,.043,trim)
  }else{
   if(ww>1.48)draw(0,0,.26,.103,hh,.045,trim);
   draw(0,hh*.42,.26,ww,.079,.057,trim)
  }
  draw(0,-.12,.19,ww+.21,.11,.46,0xf7e7d2)
 }
 for(let i=0;i<4;i++){
  let y=[1.06,5.36,9.42,13.56][i],h=i===3?2.03:2.18;
  if(center){
   for(let dx of [-9.5,-7.03,-3.44,0,3.44,7.03,9.5])if(i||dx!==0)
    windowAt(dx,y,dx===0?2.22:abs(dx)<5?1.04:1.55,h,abs(dx)<5?.87:.09);
  }else for(let d=-w/2+2;d<w/2;d+=3.28){
   if(x===-149.8&&abs(x+d+153.27)<4.69){rand();rand();rand();continue}
   windowAt(d,y,1.61,h,.08)
  }
  for(let d=1.72;d<depth-1;d+=3.38)windowAt(d,y,1.52,h,0,1)
 }
}
function district(){
 dorm(-109.5,-469,23.3,84,true);dorm(-149.8,-452.3,52.2,25.5);
 // Forecourt with control joints, planted islands and service enclosure.
 for(let x=-126;x<-99;x+=3.6)for(let z=-467;z<-428;z+=3.6){
  deck(slab,x,z,3.6,3.6,.153,pick([0xc9cac8,0xc9cacc,0xc3c4c5,0xc2c1bd]),0,3.6);
  deck(plain,x-1.79,z,.023,3.6,.173,0x716966);
  deck(plain,x,z-1.79,3.6,.027,.174,0x716966)
 }
 for(let z of [-443.6,-446.62,-449.66,-452.69]){
  car(-119.65,z,-PI/2,z===-443.6?0:z===-446.62?2:z===-449.66?3:1,.157);
  deck(paint,-119.9,z+1.43,5.12,.112,.165,0xf3f3f3)
 }
 car(-104.6,-444,PI/2+.07,1,.16);
 for(let z of [-442.5,-445.5,-448.5,-451.5])deck(paint,-104.22,z,5.1,.125,.162,0xffffff);
 for(let x of [-121,-110.22])pier(x,-457,.64,2.07);
 iron(-121,-457,-110.22,-457,1.47);
 for(let [x,col] of [[-117.6,0x245aaf],[-113.43,0x513c39]]){
  let dumpster=place('dumpster',x,-458.68,0,[1.91,1.67,1.7],.155);
  dumpster.traverse(m=>{if(m.isMesh){
   m.material=m.material.clone();m.material.color.set(col);m.material.color.multiplyScalar(2.6)
  }});
  box(x,.27,-458.12,2.42,1.76,.91,col,metal);box(x,2.03,-458.12,2.54,.18,1.12,0x2e2d32);
  for(let i=-1;i<=1;i+=.18)box(x+i,1.97,-457.54,.072,.21,.039,0x46464b);
  box(x,1.45,-457.62,.26,.15,.031,0xd8d5c7)
 }
 for(let [x,z,w,l] of [[-117,-465,10.4,6],[-102.6,-465,10.4,6],[-122.98,-438,12.8,6.6],[-100,-436.5,6.4,4.9]]){
  box(x,.145,z,w,.172,l,0xded7c8,cement,0,3.2);deck(mulch,x,z,w-.38,l-.38,.323,0xb7977f,0,3)
 }
 for(let [x,z,h] of [[-119.6,-434.3,14.9],[-103.3,-453,5.15],[-98,-463,14],[-126.7,-439.6,19],[-94.5,-446,9],[-94.6,-457.5,15],[-98.5,-488,17],[-118.7,-438.4,10.4]])tree(x,z,h,true,true);
 iron(-100.7,-438,-100.7,-462,1.23);iron(-117.45,-441.7,-123.2,-441.7,1.15);
 place('fire-hydrant',-103.8,-439,0,1,.157);
 for(let x of [-105.6,-101.55]){
  box(x,.16,-441.53,.456,.07,.456,0x312b26);
  for(let j=0;j<5;j++)tube([x,.23+j*.185,-441.53],[x,.415+j*.185,-441.53],.177-j*.03,.147-j*.03,j%2?0xffefe3:0xe55921,plain,12)
 }
 lamp(-104.6,-461);lamp(-97.3,-456);
 for(let j=0;j<12;j++)leaves(-106+j*.68,.64,-462.56,.55,26);
 // Rounded planting bed, flush gutter and curb on the parking aisle.
 for(let i=0;i<32;i++){
  let rim=(k,r,y)=>[-102.14+4.88*r*cos(PI*k/16),y,-453.6+2.82*r*sin(PI*k/16)];
  let a=rim(i,1,.30),b=rim(i+1,1,.30);
  wall(cement,a[0],a[2],b[0],b[2],.153,.147,0xe2dcd1,.81);
  quad(cement,a,b,rim(i+1,.936,.30),rim(i,.936,.30),0xe6e3d9,.55,.16);
  quad(mulch,rim(i,.936,.277),rim(i+1,.936,.277),[-102.14,.277,-453.6],[-102.14,.277,-453.6],0xcda887,.63,1.2)
 }
 // Southern face of the nursing building on the right of Pickens.
 box(-47,.06,-451.25,37,23,26,0xe7d3b0,stucco,0,5);
 for(let i=0;i<6;i++){
  let y=i*3.65+.7;
  box(-47,y,-451.25,37.32,.96,26.4,0xe4d4bd,cement,0,5);
  for(let j=0;j<13;j++)box(-64.9+j*2.8,y+1,-438.02,.42,2.66,.101,0x42392e);
  for(let j=0;j<11;j++)box(-65.55,y+1,-439.16-j*2.3,.13,2.66,.49,0x493e30)
 }
 // Street level lighting and fixtures.
 for(let [x,z] of [[-112,-415.62],[-134,-416],[-105,-433],[-132,-434],[-94.8,-435.2],[-76,-431]])lamp(x,z);
 for(let k of [-114,-134])place('fire-hydrant',k,-415,0,1,.16);
 for(let [x,z,h] of [[-105,-397,15],[-107,-410,7],[-110,-409,16],[-119,-409,18],[-130,-410,16],[-144,-411,19],[-143,-440,18],[-158,-440,15],[-66.6,-440,21],[-70,-452,19],[-80,-450,17],[-79,-471,19],[-67,-455,17],[-94,-477,16],[-77,-477,13],[-97,-497,20],[-95,-520,19],[-75,-502,19],[-71,-495,17],[-75,-468,22],[-93,-491,14],[-71,-408,12],[-67,-397,13],[-76,-392,13]])tree(x,z,h,true,true);
 for(let i=0;i<29;i++)tree(-153-rand()*108,-442-rand()*5,14+rand()*10);
 for(let i=0;i<25;i++)tree(-152-rand()*84,-413+rand()*7,12+rand()*8);
 intersection();gate();extraPlanting();
 // Keep additions independent from the city placement sequence.
 let saved=seed;
 tree(-116.02,-436.79,12.7,true,true);
 tree(-73.17,-438.78,19.8,true,true);
 tree(-68.3,-443.24,15.9,true,true);
 tree(-75.86,-456.45,17.2,true,true);
 for(let i=0;i<15;i++)leaves(-94.36,.94+i*.031,-410.8+i*.53,.44+i*.016,18,.62+rand()*.34);
 seed=saved;
}
function cable(A,B,sag,r=.019){
 let f=t=>A.map((v,i)=>lerp(v,B[i],t)-(i===1?4*sag*t*(1-t):0));
 for(let i=0;i<20;i++)tube(f(i/20),f((i+1)/20),r,r,0x333334,plain,4);return f
}
function hanging(x,y,z,theta,id,back=false){
 let trans=(dx,dy,dz)=>[x+dx*cos(theta)+dz*sin(theta),y+dy,z-dx*sin(theta)+dz*cos(theta)];
 tube(trans(0,0,0),trans(0,-.38,0),.036,.036,0x3d3731);
 box(...trans(0,-1.63,0),.43,1.35,.375,0xd4933a,plain,theta);
 box(...trans(0,-1.58,.196),.375,1.25,.025,0x393732,plain,theta);
 for(let i=0;i<3;i++){
  let cy=-.542-i*.425;
  tube(trans(0,cy,.19),trans(0,cy,.32),.179,.151,0xc68732,plain,12);
  let m=new T.Mesh(new T.CircleGeometry(.143,16),new T.MeshBasicMaterial({color:0x28201a}));
  m.position.set(...trans(0,cy,.326));m.position.y+=level(x,z);m.rotation.y=theta;scene.add(m);
  if(i!==1)signals.push({m,i,stop:id});
  box(...trans(0,cy+.175,.35),.34,.045,.28,0xbc7623,plain,theta)
 }
 for(let j=0;j<3;j++){
  box(...trans(0,-.695-.428*j,-.206),.392,.35,.068,0xdab677,plain,theta);
  box(...trans(0,-.615-.428*j,-.251),.24,.056,.025,0xb88b48,plain,theta)
 }
}
function manhole(x,z,r=.38){
 for(let i=0;i<32;i++){
  let p=(k,s,y)=>[x+r*s*cos(k*PI/16),y,z+r*s*sin(k*PI/16)];
  quad(plain,p(i,1,.176),p(i+1,1,.176),p(i+1,.88,.176),p(i,.88,.176),0x82766c);
  quad(metal,p(i,.88,.176),p(i+1,.88,.176),[x,.176,z],[x,.176,z],0x403c3e);
 }
 for(let i=-.66;i<.75;i+=.19)deck(plain,x+i*r,z,.026,r*1.16,.18,0x555152)
}
function intersection(){
 for(let i=0;i<16;i++){
  const f=(k,r,y)=>[-97.4+r*cos(PI*k/32),y,-410.6-r*sin(PI*k/32)];
  quad(asphalt,f(i,5.92,.233),f(i+1,5.92,.233),f(i+1,9.52,.233),f(i,9.52,.233),0xfefefe,.19,.59)
 }
 
 for(let z=-451;z<-379;z+=5){
  deck(asphalt,-86,z,11.12,5,.148,0xffffff,0,10);
  for(let s of [-1,1]){
   if(z>-432&&z<-416)continue;
   deck(cement,-86+s*6.59,z,2.08,5,.202,0xfff8ea,0,3.5);
   box(-86+s*5.6,.14,z,.19,.095,5,0xddd3c0,cement,0,2);
   for(let i=0;i<3;i++)deck(plain,-86+s*6.59,z-2.45+i*1.666,1.97,.016,.208,0x907e70)
  }
 }
 for(let [x,z,l] of [[-86.4,-412.1,8.5],[-86.2,-436.4,8.6]])deck(paint,x+1.18,z-.75,l*.76,.32,.163,0xeeeae5);
 for(let s of [-1,1])for(let k of [-1,1]){
  let point=(a,r)=>[-86+s*(9.55-r*cos(a)),-424+k*(10.1-r*sin(a))];
  for(let i=0;i<18;i++){
   let a=point(i*PI/36,4),b=point((i+1)*PI/36,4);
   strip(cement,a,b,.25,0,.231,0xffffff,1);wall(cement,...a,...b,.124,.106,0xefe4ce,1);
   let p=ang=>[...point(ang,3.93)],A=p(i*PI/36),B=p((i+1)*PI/36),C=point((i+1)*PI/36,1.89),D=point(i*PI/36,1.89),f=([u,v])=>[u,.212,v];
   quad(cement,f(A),f(B),f(C),f(D),0xf2ebdc,.25,1)
  }
 }
 for(let i=0;i<44;i++){
  let x=-91+rand()*9.8,z=-403-rand()*30;
  for(let k=0;k<8;k++){
   let u=x+rand()*.28-.14,v=z+rand()*.46;strip(plain,[x,z],[u,v],.006+rand()*.016,0,.159,0x645f5a);x=u;z=v
  }
 }
 manhole(-85.5,-409.4,.433);manhole(-90.3,-419.9,.43);manhole(-88.9,-405.4,.14);
 for(let x of [-94.78,-76.4])for(let z of [-414.22,-434.5]){
  tube([x,0,z],[x+.23,9.4,z],.179,.106,0x827a54,cement);
  box(x,2.52,z,.65,.59,.57,0xc68b43);box(x,2.56,z+.3,.52,.49,.05,0x564d41)
 }
 for(let j of [0,1]){
  let z=j?-434.5:-416.65;
  if(!j)for(let xx of [-94.6,-76.18])cable([xx,8.7,-414.22],[xx,8.18,z],.07);let fn=cable([-94.6,8.18,z],[-76.18,8.18,z],1.27);
  for(let t of [.419,.559]){let [x,y,z]=fn(t);hanging(x,y,z,j?0:PI-.27,1);if(!j)hanging(x-.47,y,z,PI*.63,1)}
  for(let t of [.26,.506,.73]){
   let [x,y,z]=fn(t);box(x,y-1.16,z,.65,.87,.054,0xd4d3cb,metal);
   tube([x,y,z],[x,y-1.22,z],.025,.025,0x4b4a42,metal);
   for(let a of [-.19,.19])box(x+a,y-1.54,z+.039,.025,.78,.031,0x878884);
   if(j)sign(t===.26?'ONE WAY':'ONLY',x,y-.72,z+.04,.658,.73,0,'#dedcd3','#343333')
  }
 }
 for(let [x,o] of [[-94.65,PI/2],[-76.27,-PI/2]]){
  let fn=cable([x,8.43,-414.23],[x,8.43,-434.5],1.13,.016);
  for(let t of [.35,.63])hanging(...fn(t),o,1);
  sign('NO TURN',x,6.74,-424,.69,.86,o,'#e6e6e1','#39383a')
 }
 // Faded shoulder stripe, parking boundary and branching repairs.
 for(let k=0;k<16;k++){
  deck(paint,-83.77,-398.35-k*.972,.094,.957,.159,k%7?0xe3e1d9:0xc3c0b9);
  if(k===14)deck(paint,-82.16,-398.35-k*.972,3.19,.117,.161,0xe1ded1)
 }
 {
  const keep=seed;
  for(let j=0;j<7;j++){
   let x=-90.9+1.45*j,z=-395.16-rand()*10.3;
   for(let k=0;k<28;k++){
    let X=x+rand()*.43-.225,Z=z-rand()*.58-.128;
    strip(plain,[x,z],[X,Z],.009+rand()*.012,0,.157,0x8e8379);
    if(k%6===0)strip(plain,[x,z],[x+.6*cos(k),z-.213],.009,0,.157,0x908981);
    x=X;z=Z
   }
  }
  seed=keep
 }
 place('city-street-lamp',-94.8,-411.8,PI/2,1.13,.18);
 place('city-street-lamp',-78.35,-436,-PI/2,1.02,.1);
 box(-94.7,.1,-400.45,1.9,.75,23.9,0xd4c4ac,cement,0,1.9);
 deck(mulch,-96,-400.45,4.1,23.9,.856,0x956f59,0,2);
 for(let i=0;i<18;i++){
  const arc=(k,r,y)=>[-95.75+r*cos(k*PI/36),y,-412.4-r*sin(k*PI/36)];
  const a=arc(i,2,.85),b=arc(i+1,2,.85);
  wall(cement,a[0],a[2],b[0],b[2],.1,.75,0xcdc4b9,1.8);
  quad(cement,a,b,arc(i+1,1.77,.85),arc(i,1.77,.85),0xe9e4d7,.14,.17);
  quad(mulch,arc(i,1.77,.839),arc(i+1,1.77,.839),arc(i,0,.839),arc(i,0,.839),0xa29589,.13,1)
 }
 for(let i=0;i<8;i++)hedge(-94.98+.23*sin(1.65*i),-411+i*2,PI/2,[1,.56+.14*cos(i*2.55),.99],.855);
 for(let j=0;j<9;j++)box(-93.76,.81,-410.67+j*2.42,.21,.061,2.393,0xd8cbb6,cement,0,1.42);
 {
  const keep=seed;
  for(let j=0;j<14;j++){
   const t=j/13;
   leaves(-94.57-.84*t,.93+.246*sin(j*.4),-409.4-2.44*t,.61+.12*cos(j),17,.75,.858)
  }
  for(let i=0;i<8;i++)leaves(-77.16+.15*sin(i*2.1),.72,-416.45+i*.62,.852+.091*sin(i),16,.67,.067);
  seed=keep
 }
 for(let i=0;i<37;i++)leaves(-94.54,.98+rand()*.47,-411.6+i*.46,.34+rand()*.21,22);
 // Keep the east-west walkway open and the foliage clear of the parked cars.
 for(let j=0;j<17;j++){
  let z=j<8?-412+j*.88:-401.6+(j-8)*.93;
  leaves(-77.63,.54,z,.662,22,.91,.11)
 }
 // Surface the six stalls without covering the adjacent walking path.
 for(let j=0;j<6;j++){
  let x=-63-j*2.6;
  deck(asphalt,x,-408.65,2.61,5.86,.074,0xc7c3bf,0,4.6);
  deck(paint,x-1.295,-408.6,.084,5.69,.079,0xeeeae0);
  box(x,.078,-406.23,1.75,.097,.14,0xd4ceba,cement,0,1.4);
  car(x,-408.51,PI,j%5,.09)
 }
 deck(paint,-61.7,-408.6,.085,5.7,.079,0xeeeae0);
 strip(asphalt,[-76.98,-414.91],[-57.4,-414.91],6.72,0,.07,0xd4d0c9,4.5);
 car(-82.58,-411.98,PI+.15,1,.15);
 car(-98,-430.15,-PI/2,1,.172);
 for(let i=0;i<3;i++)tree(-66+i*3,-408+i*6,10+rand()*5,true,true)
}
// Mature oak limbs over the bridge at 589 Pickens. Taper the wood along
// continuous curves and grow short alternating shoots, in world units.
function bridgeOaks(){
 const saved=seed;seed=53849;
 // The park tree is on the sidewalk side of the fence. The lower two
 // scaffold limbs leave the leader at separate collars, then fork again.
 const timber=mat('tree_bark_03',0xe0dcd4,{roughness:.96});
 const shoots=[];
 const sprays=mat('leaves36',0xffffff,{alphaTest:.66,roughness:.79});
 sprays.shadowSide=T.DoubleSide;
 // Filter the silhouette with the same alpha in the camera and sun passes.
 const pores=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <alphatest_fragment>',`
   vec2 q=floor(vMapUv*68.);
   vec3 h=fract(vec3(q.xyx)*.1031);
   h+=dot(h,h.yzx+33.33);
   diffuseColor.a*=.72+.52*fract((h.x+h.y)*h.z);
   #include <alphatest_fragment>`)
 };
 const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide,map:tex.leaves36,alphaTest:.66});
 depth.onBeforeCompile=pores;sprays.userData.leafDepth=depth;
 sprays.onBeforeCompile=s=>{
  pores(s);
  s.fragmentShader=s.fragmentShader.replace('#include <aomap_fragment>',`#include <aomap_fragment>
   // A thin leaf transmits warm light through its reverse face. Reuse
   // shadowed incident radiance so the inner crown stays cool.
   #if NUM_DIR_LIGHTS > 0
    float back=max(0.,-dot(normal,directionalLights[0].direction));
    reflectedLight.directDiffuse+=directLight.color*diffuseColor.rgb*vec3(.139,.151,.089)*back;
   #endif
   reflectedLight.indirectDiffuse*=vec3(.72,.84,1.03);
   reflectedLight.indirectSpecular*=.25;`);
 };
 // A spray curves along the twig and droops at the edges. Its local basis
 // stays fixed when the observer moves. All layers cast cutout shadows.
 function spray(center,w,az,pitch,gain=1){
  const bin=batch(sprays,center.x,center.z),flip=rand()<.5,tw=rand()*.92-.46;
  const up=new V(cos(az)*cos(pitch),sin(pitch),sin(az)*cos(pitch));
  const across=new V(-sin(az),0,cos(az)).applyAxisAngle(up,tw);
  const normal=new V().crossVectors(across,up);
  const hue=rand(),scale=w*(.71+rand()*.44),tilt=rand()*.35-.15;
  for(let i=0;i<=3;i++)for(let j=0;j<=3;j++){
   const v=i/3,u=j/3,t=u-.5;
   const p=center.clone().addScaledVector(across,t*w).addScaledVector(up,(v-.5)*scale)
    .addScaledVector(normal,scale*(.28*v*(1-v)-.48*t*t+tilt*t*v));
   const k=bin.p.length/3,f=gain*(.89+.55*v+.16*rand());
   bin.p.push(p.x,p.y+level(p.x,p.z),p.z);bin.uv.push(flip?1-u:u,v);
   bin.c.push((.72+.44*hue)*f,(.89+.26*hue)*f,(.96+.54*(1-hue))*f);
   if(i&&j)bin.ix.push(k-5,k-4,k,k-5,k,k-1)
  }
 }
 function wood(control,r,end=.009){
  const path=control.map(p=>p.isVector3?p:new V(...p)),knots=[path[0]];
  for(let i=1;i<path.length;i++){
   const a=path[i-1],b=path[i],m=a.distanceTo(b)*.076;
   knots.push(a.clone().lerp(b,.37+rand()*.24).add(new V(rand()-.5,rand()-.5,rand()-.5).multiplyScalar(m)),b)
  }
  const curve=new T.CatmullRomCurve3(knots),len=curve.getLength();
  const points=curve.getPoints((knots.length-1)*(r>.06?4:2));
  const n=r>.26?22:r>.08?12:5,bin=batch(timber,path[0].x,path[0].z);
  let side=new V(0,0,1),arc=0;
  for(let i=0;i<points.length;i++){
   if(i)arc+=points[i].distanceTo(points[i-1]);
   const f=arc/len,t=curve.getTangent(i/(points.length-1));
   const radius=lerp(r,end,1-Math.pow(max(0,1-f),1.21))*(1+.031*cos(arc*5.3)+.054*Math.exp(-arc*3));
   const norm=new V().crossVectors(side,t).normalize();side.crossVectors(t,norm).normalize();
   for(let j=0;j<=n;j++){
    const a=2*PI*j/n,b=.71+.22*sin(a*5+arc*.41)+.09*cos(a*9-arc);
    const R=radius*(.91+b*.14+.043*sin(3*a+arc*.4));
    const p=points[i].clone().addScaledVector(side,R*cos(a)).addScaledVector(norm,R*sin(a));
    const id=bin.p.length/3;
    bin.p.push(p.x,p.y+level(p.x,p.z),p.z);bin.uv.push(j/n,arc/1.37);
    const tone=b*(.78+.22*min(1,arc/(r*4)));bin.c.push(tone*1.08,tone*1.11,tone*1.13);
    if(i&&j)bin.ix.push(id-n-2,id-n-1,id,id-n-2,id,id-1)
   }
  }
  return curve
 }
 function crown(branch,start=.4,density=8,radius=1){
  for(let i=0;i<density;i++){
   const t=start+(1-start)*(i+.2+.73*rand())/density;
   const base=branch.getPointAt(t),dir=branch.getTangentAt(t);
   const angle=Math.atan2(dir.z,dir.x)+(i%2?1:-1)*(.41+rand()*.81);
   const span=(1.12+rand()*1.51)*radius;
   const tip=base.clone().add(new V(cos(angle),rand()*.84-.15,sin(angle)).multiplyScalar(span));
   if(tip.y<6.9&&tip.z< -60&&tip.z> -90&&tip.x>-95&&tip.x< -71)shoots.push(tip);
   const elbow=base.clone().lerp(tip,.52).add(new V(.14-rand()*.32,.082+.21*rand(),rand()*.32-.16));
   const twig=wood([base,elbow,tip],(.027-.018*t)*radius,.005);
   const layers=4+floor(rand()*4);
   spray(tip,.71*radius,angle,.32-rand(),1.31);
   for(let k=0;k<layers;k++){
    const origin=twig.getPointAt(.25+.75*(k+rand())/layers),a=angle+rand()*2.9-1.45;
    const L=(.74+rand()*.69)*radius,b=rand()*2.83-1.51;
    const center=origin.clone().add(new V(cos(a)*cos(b),sin(b),sin(a)*cos(b)).multiplyScalar(.33*L));
    spray(center,L,a,b,.89+rand()*.46);
    if(k%3===0)spray(origin,L*.74,a+1.52,b*.48-.22,1.14)
   }
  }
 }
 const leader=wood([[-74.99,-.16,-74.1],[-75.07,.46,-74.1],[-75.16,1.58,-74.05],[-75.32,2.34,-74.15],[-75.47,3.4,-74.12],[-75.62,4.18,-74.28],[-75.89,5.28,-74.32],[-75.88,6.7,-74.09],[-75.46,7.81,-74.6],[-75.15,9.74,-74.34],[-76,11.3,-74.13],[-75.7,13.13,-75.8]],.37,.066);
 for(let j=0;j<8;j++){
  const a=PI*j/4,r=.47+rand()*.41;
  wood([leader.getPointAt(.06),[-75.04+.28*cos(a),.18,-74.1+.28*sin(a)],[-75.04+r*cos(a),.034,-74.1+r*sin(a)]],.143,.02)
 }
 deck(ao,-75.04,-74.1,3.68,2.56,.117,0x050200);
 const lower=wood([leader.getPointAt(.31),[-76.44,4.33,-74.78],[-77.18,4.73,-75.62],[-78.16,4.76,-76.14],[-79.14,4.61,-76.8],[-80.31,4.44,-77.82],[-81.28,4.82,-78.6],[-82.38,5.54,-79.73],[-83.42,5.77,-80.23]],.186);
 const upper=wood([leader.getPointAt(.335),[-76.69,4.81,-74.51],[-77.57,5.16,-74.81],[-78.37,5.42,-75.46],[-79.83,5.57,-75.58],[-80.9,5.18,-76.08],[-81.72,5.8,-76.54],[-82.72,6.25,-77.62]],.169);
 crown(lower,.39,8,.79);crown(upper,.29,8,.97);
 crown(wood([lower.getPointAt(.32),[-78.1,5.31,-77.73],[-78.25,5.32,-79.19],[-78.87,5.86,-80.71],[-78.63,6.21,-82.1]],.098),.24,5);
 crown(wood([upper.getPointAt(.29),[-77.97,6.56,-74.88],[-79.54,7.54,-74.56],[-80.13,7.68,-73.49],[-81.72,8.47,-72.98]],.114),.25,7);
 for(let i=0;i<10;i++){
  const start=leader.getPointAt(.421+.05*i),a=i*2.41+.32,L=6.91-.27*i+rand();
  const v=new V(cos(a),.46+.43*rand(),sin(a)).multiplyScalar(L);
  const pts=[start];
  for(let t of [.25,.46,.63,.82,1])pts.push(start.clone().addScaledVector(v,t).add(new V(rand()-.5,.44*sin(t*PI)+rand()*.42,rand()-.5)));
  crown(wood(pts,.158-.008*i),.18,8,1.31)
 }
 function reach(x,z,path,r,start=.28){
  const trunk=grove.reduce((a,b)=>hypot(a.x-x,a.z-z)<hypot(b.x-x,b.z-z)?a:b);
  const base=trunk.near,point=new V(0,path[0],0).applyQuaternion(base.quaternion);
  base.updateMatrixWorld(true);
  let sum=new V(),count=0;
  base.traverse(m=>{
   if(!m.isMesh||!m.name.toLowerCase().includes('trunk'))return;
   const pos=m.geometry.attributes.position,q=new V();
   for(let j=0;j<pos.count;j++){
    q.fromBufferAttribute(pos,j).applyMatrix4(m.matrixWorld).sub(base.position);
    if(abs(q.y-path[0])<.3&&hypot(q.x,q.z)<1.2){sum.add(q);count++}
   }
  });
  if(count)point.copy(sum.multiplyScalar(1/count));
  path[0]=[trunk.x+point.x,point.y,trunk.z+point.z];
  // Embed the collar below the bark, taper into the branch and
  // tint the occluded base where the two pieces meet.
  const joint=new V(...path[0]),next=new V(...path[1]);
  path.unshift(joint.clone().addScaledVector(new V().subVectors(joint,next).normalize(),r*1.15));
  const main=wood(path,r);crown(main,start,10,1.18);return main
 }
 const left=reach(-92,-70,[1.4,[-91.77,2.28,-70.61],[-90.92,3.86,-71.7],[-90.36,4.39,-73.22],[-89.04,4.81,-74.63],[-88.49,4.63,-76.24],[-87.02,5.38,-77.18],[-86.71,6.64,-78.86]],.243);
 crown(wood([left.getPointAt(.35),[-90,5.2,-73.1],[-89.85,6.41,-72.65],[-88.81,7.39,-72.86],[-86.94,8.02,-73.2],[-85.35,8.12,-74.42]],.136),.24,10,1.23);
 reach(-91,-60,[2.29,[-90.24,3.58,-61],[-89.07,5.24,-61.84],[-87.53,5.81,-62.28],[-85.78,5.46,-63.85],[-84.22,6.25,-64.27],[-82.14,6.86,-65.55]],.243);
 reach(-91,-60,[3.23,[-89.86,5.64,-60.42],[-88.51,6.32,-59.62],[-86.86,6.97,-60.32],[-85.34,6.92,-60.56],[-82.24,8.97,-59.26]],.192);
 reach(-93,-63,[3.22,[-92.57,5.26,-64.32],[-91.13,6.98,-64.1],[-89.11,7.32,-65.48],[-88.45,8.23,-66.75],[-85.24,8.73,-66.93],[-82.21,9.36,-67.6]],.229);
 // Distinct secondary forks along the lower limb, including the fine
 // hanging sprays between the two long scaffolds and the rising leader.
 for(let [b,f,dx,dy,dz,thick] of [
  [upper,.11,.32,2.41,-2.88,.077],[upper,.18,-2.84,1.32,-.61,.091],
  [upper,.33,-.91,.72,-2.67,.077],[upper,.48,-2.7,1.54,.41,.058],
  [lower,.16,.18,.26,-3.41,.082],[lower,.24,-1.79,.57,-2.23,.073],
  [lower,.42,-2.68,.15,-1.16,.069],[lower,.52,-2.52,1.71,.61,.069],
  [leader,.44,2.55,1.69,-3.72,.12],[leader,.35,2.92,1.84,.36,.087],
  [leader,.53,1.51,1.31,3.67,.122],[leader,.40,-1.33,3.34,1.45,.094],
  [leader,.47,-2.94,2.64,-1.81,.099],[left,.34,2.32,-.41,-3.77,.1],
  [left,.64,3.18,.91,-2.32,.067],[left,.83,2.66,.41,-.92,.062]
 ]){
  const start=b.getPointAt(f),end=start.clone().add(new V(dx,dy,dz)),pts=[start];
  const lift=b.getTangentAt(f).multiplyScalar(.45);
  lift.y+=.11;
  for(let u of [.23,.48,.74])pts.push(start.clone().lerp(end,u).addScaledVector(lift,sin(PI*u)).add(new V(.105-rand()*.21,rand()*.18,.096-rand()*.19)));
  crown(wood([...pts,end],thick*.86),.24,6,.81)
 }
 // Southern canopy casts across the walk and the near lanes.
 // Use one continuous stem and material through the split at the corner.
 // This tree is beside the access lane and has a more upright second leader.
 const corner=wood([[-71.81,-.13,-66.64],[-71.78,.73,-66.62],[-71.52,2.21,-66.6],[-71.29,3.32,-66.75],[-71.08,4.6,-66.98],[-70.71,6.47,-67.56],[-70.95,7.66,-67.92],[-70.52,9.18,-68.6],[-69.65,11.42,-69.05],[-70.08,13.64,-69.74]],.42,.053);
 const second=wood([corner.getPointAt(.103),[-71.62,2.12,-66.61],[-71.86,3.56,-66.45],[-72.16,4.89,-66.31],[-72.11,6.16,-65.95],[-72.25,7.58,-65.48],[-71.76,9.94,-65.01],[-72.3,11.92,-64.41]],.265,.041);
 deck(ao,-71.81,-66.64,4.81,4.72,.021,0);
 const east=wood([second.getPointAt(.16),[-72.02,3.72,-66.49],[-72.39,4.52,-66.36],[-72.89,5.14,-66.36],[-73.94,5.91,-66.85],[-74.99,6.19,-67.04],[-76.86,6.34,-66.7],[-78.35,7.28,-67.12],[-80.31,7.62,-66.37]],.148);
 crown(east,.2,10,1.16);
 for(let i=0;i<16;i++){
  const stem=i%2?corner:second,f=.22+i*.043,a=1.16+i*2.41,r=6.67-.17*i;
  const base=stem.getPointAt(f),dir=new V(cos(a),.48+.39*rand(),sin(a)),side=new V(-dir.z,0,dir.x);
  const pts=[base];
  for(let t of [.25,.45,.72,1]){
   const p=base.clone().addScaledVector(dir,t*r).addScaledVector(side,.79*sin(t*4+i)-.45*sin(i));
   p.y+=.56*sin(t*PI)+rand()*.24;pts.push(p)
  }
  crown(wood(pts,.112-.004*i),.19,9,1.22)
 }
 crown(wood([east.getPointAt(.26),[-74.14,6.77,-65.37],[-74.9,7.37,-64.11],[-77.25,7.88,-63.38],[-79.63,7.44,-63.16],[-80.96,8.3,-62.07]],.13),.22,10,1.1);
 reach(-91,-60,[2.25,[-89.62,3.91,-59.38],[-87.03,5.26,-59.09],[-86.07,5.89,-58.12],[-83.11,6.54,-57.079],[-81.56,6.28,-57.74]],.199);
 reach(-92,-70,[2.08,[-91.19,3.23,-69.94],[-90.92,4.17,-70.32],[-89.3,4.82,-70.89],[-87.83,5.24,-72.07],[-86.06,5.24,-72.2],[-84.37,6.32,-72.85]],.162);
 // Young shoots with drooping terminal leaflets on the lower span.
 for(const parent of [lower,upper,left,east])for(let i=0;i<23;i++){
  const u=.13+rand()*.84,base=parent.getPointAt(u),a=rand()*6.28;
  const t=parent.getTangentAt(u),ray=new V(cos(a),.44+rand()*.8,sin(a)).addScaledVector(t,.63);
  const tip=base.clone().addScaledVector(ray,.52+.48*rand());
  const mid=base.clone().lerp(tip,.49).addScaledVector(t,.16);
  wood([base,mid,tip],.024,.003);
  for(let j=0;j<5;j++){
   const side=a+rand()*2.4-1.2;
   spray(tip.clone().add(new V(cos(side)*.26,.34*rand()-.12,sin(side)*.26)),.47+.54*rand(),side,rand()*2-1.22,1.41)
  }
 }
 // The gate glimpses the inner planting across the footpath.
 for(let j=0;j<12;j++){
  const x=-61+j*1.57,z=-86+rand()*1.3;
  crown(wood([[x,.01,z],[x-.15,1.5,z],[x+.23,2.7,z],[x,4.9+rand()*2,z]],.13),.18,7,1.28);
  leaves(x,.77,z,1.51,13,.84,.03)
 }
 // The service lane joins Pickens through the sidewalk opening.
 strip(asphalt,[-77.71,-60.61],[-9,-63.38],6.56,0,.065,0xe0dbd5,5);
 strip(asphalt,[-77.96,-60.61],[-73.18,-60.81],6.53,0,.135,0xe0dbd5,5);
 for(let j=0;j<6;j++){
  const x=-61.49+j*6.61,z=-58.88-(x+75)*.041;
  car(x,z,-1.531+[.02,-.01,.04,0,.011,-.03][j],[0,1,3,4,2,1][j],.071);
  for(let j=0;j<4;j++)leaves(x+1.29*j,.95+.17*sin(x+j),z+4.91,1.65,9,.82,.03)
 }
 tube([-73.64,.01,-64.12],[-73.64,2.8,-64.12],.039,.034,0x959490,metal,9);
 const stop=new T.Mesh(new T.CylinderGeometry(.43,.43,.043,8,1,false,PI/8),new T.MeshStandardMaterial({color:0xc3c1b7,roughness:.71}));
 stop.rotation.z=PI/2;stop.position.set(-73.64,level(-73.64,-64.12)+2.44,-64.12);stop.castShadow=true;stop.receiveShadow=true;scene.add(stop);
 sign('STOP',-73.613,2.44,-64.12,.563,.557,PI/2,'#ba241d');
 // Shade the curb below the large island tree at 641 Pickens.
 seed=1229;
 reach(-82,-186.5,[2.84,[-82.84,3.88,-186.15],[-83.87,4.82,-186.61],[-85.55,5.63,-187.3],[-87.38,5.34,-188.1],[-89.67,5.77,-188.32]],.162);
 reach(-82,-186.5,[3.91,[-82.89,4.59,-187.32],[-84.25,5.54,-188.12],[-84.92,6.19,-190.31],[-86.42,6.38,-192.23],[-88.62,6.57,-193.65]],.14);
 reach(-82,-186.5,[4.15,[-83.24,5.7,-185.13],[-84.3,6.2,-184.91],[-85.74,6.28,-184.25],[-87.19,6.89,-183.4],[-89.71,7.47,-183.88]],.147);
 // On the downhill side of the parking entrance the lower crown
 // spreads towards the observer and shades the curb before the driveway.
 seed=513201;
 const overhang=reach(-82,-186.5,[3.36,[-82.95,4.09,-185.64],[-84.53,4.68,-185.26],[-85.78,4.93,-184.68],[-87.32,4.76,-184.01],[-88.6,5.44,-183.41],[-90.43,5.97,-183.68]],.185);
 crown(wood([overhang.getPointAt(.41),[-85.76,5.55,-183.08],[-86.72,6.07,-181.4],[-88.67,6.34,-180.68],[-90.45,6.75,-179.01]],.106),.25,9,1.32);
 reach(-82,-186.5,[3.82,[-82.47,5.1,-184.49],[-83.95,5.74,-182.91],[-84.72,6.13,-180.61],[-86.79,6.38,-178.71],[-88.56,7.1,-177.25]],.162);
 seed=410;
 // Layer the evergreen understory behind the ironwork, leaving the path clear.
 for(let i=0;i<32;i++){
  const z=-66.81-i*1.27;if(z<-75.2&&z>-81.7)continue;
  const x=-70.34+(z+52)*.16+rand()*1.03,h=2.7+rand()*1.74;
  leaves(x,h*.22,z,1.13,12,.74,.02);
  const stem=wood([[x,.04,z],[x-.05,h*.38,z+.08],[x-.15,h*.66,z+.18],[x+.16,h,z]],.061);
  crown(stem,.27,5,.84)
 }
 seed=73353;
 // Side foliage blocks the sightline past the footpath without
 // blocking the gate itself.
 for(let i=0;i<7;i++){
  const x=-53.4+rand()*1.3,z=-85-i*1.76;
  crown(wood([[x,.03,z],[x+.09,2.4,z],[x-.53,3.46,z],[x-.88,5.78,z-.36]],.102),.32,7,1.22);
  leaves(x,.94,z,1.84,11,.83,.04)
 }
 seed=73353;
 // Short terminal growth breaks up the hard outline of the boughs.
 // Reserve the lowest part of each fork for bare wood.
 for(const branch of [left,east,upper,lower,corner,second]){
  for(let j=0;j<18;j++){
   const f=.23+.74*rand(),origin=branch.getPointAt(f),dir=branch.getTangentAt(f);
   const theta=Math.atan2(dir.z,dir.x)+(rand()>.5?1:-1)*(.65+rand()*.71);
   const v=new V(cos(theta),rand()*.84-.34,sin(theta)).multiplyScalar(.4+.62*rand());
   const tip=origin.clone().add(v);
   wood([origin,origin.clone().lerp(tip,.42).addScaledVector(dir,.13),tip],.012,.003);
   for(let k=0;k<3;k++)spray(tip,.55+.48*rand(),theta+k*1.59,rand()*1.9-1.36,1.21)
  }
 }
 // The lowest twigs have real folded blades, down to the tips. Their
 // petioles and central creases follow the same arc as the supporting shoot.
 const foliage=mat(null,0xffffff,{roughness:.72});
 foliage.shadowSide=T.DoubleSide;
 foliage.onBeforeCompile=s=>{
  s.vertexShader='varying vec2 blade;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nblade=uv;');
  s.fragmentShader='varying vec2 blade;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float mid=1.-smoothstep(.02,.11+fwidth(blade.x),abs(blade.x));
   diffuseColor.rgb*=1.+.28*mid*(1.-smoothstep(.12,.63,fwidth(blade.x)));`)
 };
 const shades=[0x557429,0x607f35,0x374f22,0x415f33,0x7a903f,0x495f33,0x415d2d,0x617b2a];
 function leaflets(base,a,L){
  const reach=new V(cos(a),.13+rand()*.53,sin(a)).multiplyScalar(L);
  const side=new V(-sin(a),0,cos(a)),weight=.3+rand()*.51,bend=rand()-.5;
  const axis=t=>{
   const p=base.clone().addScaledVector(reach,t).addScaledVector(side,bend*.15*sin(PI*t));
   p.y-=weight*L*t*t;return p
  };
  const bin=batch(foliage,base.x,base.z),n=9+floor(rand()*7);
  let prev=base;
  for(let j=1;j<=4;j++){
   const end=axis(j/4);
   tube(prev.toArray(),end.toArray(),.005-.0008*j,.0042-.0008*j,0x5c5030,timber,4);prev=end
  }
  for(let j=0;j<n;j++){
   const t=.117+.87*(j+rand()*.68)/n,root=axis(t);
   const theta=a+(j%2?-1:1)*(.51+.94*rand()),len=.085+.074*rand(),width=(.102+.142*rand())*len;
   const roll=rand()*1.67-.835,tip=root.clone().add(new V(cos(theta),rand()*.7-.58,sin(theta)).multiplyScalar(len));
   const across=new V(-sin(theta)*cos(roll),sin(roll),cos(theta)*cos(roll)).multiplyScalar(width);
   const k=bin.p.length/3;color.set(pick(shades));
   for(let [s,d] of [[0,0],[.29,-.87],[.29,0],[.29,.87],[.64,-1],[.64,0],[.64,1],[1,0]]){
    const p=root.clone().lerp(tip,s).addScaledVector(across,d);
    p.y+=len*(.119*sin(s*PI)-.074*abs(d)-.19*s*s);
    bin.p.push(p.x,p.y+level(p.x,p.z),p.z);bin.uv.push(d,s);
    const tone=.57+s*.53-.104*d;bin.c.push(color.r*tone,color.g*tone,color.b*tone)
   }
   bin.ix.push(k,k+1,k+2,k,k+2,k+3,k+1,k+4,k+5,k+1,k+5,k+2,k+2,k+5,k+6,k+2,k+6,k+3,k+4,k+7,k+5,k+5,k+7,k+6)
  }
 }
 seed=838173;
 for(const [j,tip] of shoots.entries()){
  if(mobile&&j%2)continue;
  const az=rand()*6.28;
  for(let k=0;k<3;k++)leaflets(tip,az+2.38*k,.32+rand()*.48)
 }
 // Deeper edge planting following the wooded stream bank.
 for(let i=0;i<14;i++){
  const x=-95.61-rand()*1.73,z=-66.37-i*1.64;
  const stem=wood([[x,0,z],[x-.1,1.41,z],[x+.33,3.3,z-.2],[x+1.61,4.47,z+.22]],.12);
  crown(stem,.17,6,1.04);
  leaves(x+1.3,.86,z,1.52,10,.79,.015)
 }
 // The iron gate has a path between the piers and an open vista under the crown.
 strip(pave,[-76.53,-78.41],[-69.5,-76.28],2.12,0,.142,0xe1d9c4,2.3);
 seed=53849;
 for(let j=0;j<40;j++){
  const z=-48-1.2*j,x=-90.65+(z+44)*.153-rand()*1.77;
  if(abs(z+69)<2.7||abs(z+79)<1.35||abs(z+54)<1.1)continue;
  leaves(x,.18+.26*rand(),z,1.02+.78*rand(),10,.76,.02)
 }
 for(let j=0;j<10;j++)leaves(-76.21-.22*j,.83+.41*rand(),-87.2-1.09*j,1.41+rand()*.63,14,.89,.035);
 // Separate the forest edge from the far tree backdrops on Rocky Branch.
 for(let j=0;j<13;j++){
  const z=-41-4.51*j,x=-101+rand()*4.11+(z+42)*.135;
  if(j%3!==2)tree(x,z,7.18+rand()*5.72,true,true);
  if(j%4!==2)leaves(x+1.75,.88+rand()*.7,z,1.6+rand()*.75,10,.68,.025)
 }
 const pool=mat(null,0x425c4f,{roughness:.31,metalness:.22});
 const center=i=>-63.45-.21*i+1.08*cos(.47*i);
 const bank=(i,k)=>[-95.2-i,.036,center(i)+k*(1.32+.21*cos(i*1.25)+.17*sin(i*.47))];
 // Wet banks mask the water edge. The stream disappears behind the trees.
 for(let j=0;j<31;j++){
  quad(pool,bank(j,1),bank(j+1,1),bank(j+1,-1),bank(j,-1),0xadbfbb);
  for(let side of [-1,1]){
   const t=bank(j,side*1.03);
   quad(mulch,t,bank(j+1,side),bank(j+1,side*1.74),bank(j,side*1.74),0x776856,.73,.36);
   if(j>13||rand()<.58)leaves(t[0],.12+rand()*.41,t[2]+side*(.12+rand()*.85),.61+.67*rand(),8,.68,.023);
   if(j>16&&j%4===2)tree(t[0],t[2]+side*(2+rand()*3),8.6+rand()*5,false,true)
  }
  if(j>19&&j%3===0)leaves(-95-j,.83,center(j),1.82,11,.75,.025)
 }
 for(let i=0;i<11;i++){
  const z=-51-2.53*i;
  if(i%2===1)tree(-114-4*rand(),z,8.77+rand()*6.72,false,true);
  if(abs(z+67)>2.4)leaves(-112-rand()*3,1.18,z,1.82+rand(),10,.69,.01)
 }
 seed=saved
}

function gate(){
 for(let i=0;i<30;i++){
  let x=-97-rand()*49,z=-428.2+rand()*7.7;
  for(let k=0;k<9;k++){let X=x+rand()*.36,Z=z+rand()*.34-.17;strip(plain,[x,z],[X,Z],.007+rand()*.016,0,.164,0x514e48);x=X;z=Z}
 }
 for(let x of [-113,-120])for(let z of [-419.68,-429.12]){
  for(let off of [-.37,.37])for(let k=0;k<12;k++){
   let pt=i=>[x+off+.231*cos(i*PI/6),z+.231*sin(i*PI/6)];
   strip(paint,pt(k),pt(k+1),.052,0,.175,0xeae7db)
  }
  strip(paint,[x-.38,z],[x+.38,z],.05,0,.175,0xeae7db)
 }
 
 // Greene looking west, two yellow centre lines, bicycle lane and masonry gate.
 for(let i=0;i<12;i++){
  let x=-94.25-i*4.5,z=-424.25+(x+94.25)*.032;
  deck(asphalt,x,z,4.53,10.93,.154,0xf5f2ef,-.032,6);
  for(let o of [-.144,.144])deck(paint,x,z+o,4.56,.094,.17,0xf3bf50,-.032);
  for(let s of [-1,1]){
   deck(paint,x,z+s*3.73,4.52,.092,.171,0xeae9e2,-.032);
   box(x,.125,z+5.49,4.54,.122,.22,0xe8ded0,cement,-.032,2);
   deck(cement,x,z+6.93,4.55,2.67,.226,0xf1e9da,-.032,4.55);
  }
 }
 for(let x of [-108.8,-140])deck(paint,x,-422.86,.48,3.49,.175,0xffffff);
 for(let z of [-420.2,-429.25]){
  deck(paint,-107,z,1.32,.102,.18,0xeeeae7);
  for(let j of [-1,1])deck(paint,-106.58,z+j*.157,.64,.118,.181,0xeeeae7,-j*.52)
 }
 manhole(-99,-417.5,.318);
 car(-115,-420.74,PI/2,1,.16);car(-120.6,-428.8,-PI/2,0,.16);
 for(let x of [-102,-122,-140,-155])lamp(x,-418.48+(x+94)*.03);
 iron(-95,-415,-151,-416.67,1.35);iron(-122,-434,-136,-434.45,1.42);
 for(let x of [-125,-134,-144,-154])for(let s of [1,-1])if(s===1||x>-137)pier(x,-424+(x+94)*.03+s*9,.51,2.22);
 for(let s of [-1,1]){
  let z=-428.3+s*4.91,x=-237;
  pier(x,z,1.16,3.36);box(x,3.63,z,.72,.52,.72,0xc8bc9e);
  box(x,4.14,z,.4,.43,.4,0xb4a987);
  hedge(x+1.9,z,0,[1.21,.57,1.7],.16);

 }
 
 box(-105,.12,-415.4,.351,3.22,.34,0x745c4c);sign('EMERGENCY',-104.8,1.91,-415.4,.345,.71,PI/2,'#224a71');
 for(let x of [-128,-136,-164,-173,-193])tree(x,-412.7,14.6+rand()*6,true,true);
}

const spots=[
 ['Pickens · 北望路口',-89.6,-400.18,.041,.048,51,33.9974815,-81.0248427,337,466],
 ['LeConte · 停车场',-112,-432,-.071,.085,49,33.9976827,-81.0252139,344,517],
 ['Greene · 西望校门',-94.7,-423,PI/2,.005,71,33.9976544,-81.0249792,249,491],
 ['1600 Park Circle',0,0,1.51,.005,67,33.994389,-81.0224102,253,0],
 ['Darla Moore · 商学院',-923,-431,1.855,.154,67,33.9950796,-81.0333771,233,1331],
 ['Sumwalt · 街树',-675.51,-428.32,3.14,.032,47,33.9958597,-81.030886,141.83,1080],
 ['Wardlaw · 路边车位',-653.27,-428.46,-.87,.013,54,33.9959314,-81.0306612,15.47,1058],
 ['589 Pickens · 公园入口',-83.27,-65.4,5.39*PI/180,2*PI/180,63,33.9946972,-81.023558,334,137],
 ['641 Pickens · 树岛车场',-90.32,-183.65,-36.61*PI/180,2*PI/180,63,33.9956846,-81.0240886,16,256],
 ['679 Pickens · 上坡',-89.75,-249.1,1.39*PI/180,2*PI/180,63,33.9961938,-81.0243132,338,316]
];
let photo=-1,backup;
function viewPhoto(i){
 if(photo<0)backup={yaw,pitch};
 photo=(i+spots.length)%spots.length;keys={};look=null;paused=true;resetFrame=true;yaw=pitch=0;
 for(let id of ['intro','hud','top','shade'])$(id).hidden=true;
 $('photos').hidden=false;
 $('shotName').textContent=spots[photo][0];
 updateHUD()
}
function photoPose(){
 const [,x,z,a,b,f,lat,lon,h]=spots[photo];
 camera.position.set(x,level(x,z)+2.48,z);
 // Keep the Google comparison pointed at the same canopy after a drag.
 const bearing=((h-yaw*180/PI)%360+360)%360;
 const pano=['C0TLZskcJ1ZkTmGujpeJ5w','peQSvUfGYq9nxvV1rT6qFw','9VbO7LIUGmmbqlkiT4dfjw'][photo-7];
 $('google').href='https://www.google.com/maps/@?api=1&map_action=pano&viewpoint='+lat+'%2C'+lon+'&heading='+bearing.toFixed(1)+'&pitch='+round((pitch+b)*180/PI)+'&fov=84'+(pano?'&pano='+pano:'');
 camera.rotation.set(pitch+b,yaw+a,0,'YXZ');camera.fov=f
}
function exitPhoto(){
 photo=-1;paused=false;resetFrame=true;last=0;$('photos').hidden=true;$('top').hidden=false;
 $('intro').hidden=$('shade').hidden=state!=='intro';$('hud').hidden=state!=='play';
 yaw=backup.yaw;pitch=backup.pitch
}
$('compare').onclick=()=>viewPhoto(0);$('pNext').onclick=()=>viewPhoto(photo+1);$('pLast').onclick=()=>viewPhoto(photo-1);
$('return').onclick=exitPhoto;$('fromHere').onclick=()=>{let d=spots[photo].at(-1);exitPhoto();start(true,d)};

// A local radiance capture shared by the facades and car paint in each block.
const reflectionTarget=new T.WebGLCubeRenderTarget(mobile?256:768,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
const probe=new T.CubeCamera(.55,135,reflectionTarget),probeAt=new V(1e4,0,0);
function streetLight(){
 probe.layers.set(1);
 scene.traverse(o=>{
  if(o.isLight)o.layers.enable(1);
  if(o.isMesh&&!o.isSkinnedMesh&&o.material!==glass&&o.material!==ao&&!o.material.userData.skipCapture&&!o.material.emissiveMap&&!o.material.userData.paint)o.layers.enable(1)
 });
}
// One view-dependent mirror for the most prominent flat facade. Other panes
// sample the street capture, with parallax approximated at block depth.
const mirrors=[],mirrorRT=new T.WebGLRenderTarget(2,2),mirrorCam=new T.PerspectiveCamera();
const mirrorVP={value:new T.Matrix4()},mirrorMap={value:null},mirrorPlane={value:new T.Vector4(0,0,0,1e4)};
let lastMirror=null,mirrorEye=new V(),mirrorDir=new V();
function mirrorUpdate(){
 const eye=camera.position,view=camera.getWorldDirection(new V());
 let score=0,best=null,depth=0;
 if(quality>0||mobile)for(const face of mirrors){
  const {p,n,t,w,h}=face;
  // Horizontal water shares the same single colour pass with glass facades.
  if(n.y>.99){
   const d=eye.y-p.y;
   if(d<.12||abs(eye.x-p.x)>83||abs(eye.z-p.z)>92)continue;
   const dx=p.x-eye.x,dz=p.z-eye.z,len=hypot(dx,dz,d);
   const aim=(dx*view.x+dz*view.z-d*view.y)/len;
   if(aim<.51)continue;
   const rank=min(.44,w/len)*min(.56,h/len)*(aim-.5)*(face===lastMirror?1.12:1);
   if(rank>score){score=rank;best=face;depth=d}
   continue
  }
  const dx=eye.x-p.x,dz=eye.z-p.z,d=dx*n.x+dz*n.z;
  if(d<.17||d>(mobile&&quality===0?32:62))continue;
  const u=clamp(dx*t.x+dz*t.z+d*(view.x*t.x+view.z*t.z),-w,w);
  const a=p.x+u*t.x-eye.x,b=p.z+u*t.z-eye.z,c=clamp(eye.y+view.y*d,p.y-h,p.y+h)-eye.y;
  const len=hypot(a,b,c),aim=(a*view.x+b*view.z+c*view.y)/len;
  if(aim<.49||len>78)continue;
  const rank=(aim-.48)*min(1,w/len)*min(.8,h/len)*(.4+d/len)*(face===lastMirror?1.17:1);
  if(rank>score){score=rank;best=face;depth=d}
 }
 if(!best){lastMirror=null;mirrorPlane.value.set(0,0,0,1e4);return}
 const scale=(mobile?(quality?512:320):quality===2?1024:768)/max(camera.aspect,1),w=round(scale*camera.aspect),h=round(scale);
 if(best===lastMirror&&!resetFrame&&w===mirrorRT.width&&h===mirrorRT.height&&mirrorEye.distanceToSquared(eye)<(mobile?.072:.005)&&mirrorDir.dot(view)>.9987)return;
 const {n,p}=best,cam=mirrorCam;
 cam.position.copy(eye).addScaledVector(n,-2*depth);
 cam.up.set(0,1,0).applyQuaternion(camera.quaternion).reflect(n);
 cam.lookAt(cam.position.clone().add(view.clone().reflect(n)));
 cam.updateMatrixWorld();
 // Oblique near plane clips everything behind this window.
 const P=cam.projectionMatrix.copy(camera.projectionMatrix);
 const plane=new T.Plane(n.clone(),-n.dot(p)-.11).applyMatrix4(cam.matrixWorldInverse);
 const clip=new T.Vector4(...plane.normal.toArray(),plane.constant);
 const corner=new T.Vector4(Math.sign(clip.x),Math.sign(clip.y),1,1).applyMatrix4(P.clone().invert());
 if(clip.dot(corner)<.001){lastMirror=null;mirrorPlane.value.set(0,0,0,1e4);return}
 clip.multiplyScalar(2/clip.dot(corner));
 const e=P.elements;e[2]=clip.x;e[6]=clip.y;e[10]=clip.z+1;e[14]=clip.w;
 cam.projectionMatrixInverse.copy(P).invert();
 const need=renderer.shadowMap.needsUpdate;renderer.shadowMap.needsUpdate=false;
 mirrorMap.value=null;mirrorPlane.value.set(0,0,0,1e4);
 mirrorRT.setSize(w,h);renderer.setRenderTarget(mirrorRT);renderer.render(scene,cam);
 renderer.shadowMap.needsUpdate=need;
 mirrorVP.value.multiplyMatrices(P,cam.matrixWorldInverse);
 mirrorMap.value=mirrorRT.texture;mirrorPlane.value.set(n.x,n.y,n.z,-n.dot(p));
 lastMirror=best;mirrorEye.copy(eye);mirrorDir.copy(view)
}
function glazing(m,door=false){
 m.userData.skipCapture=true;
 m.customProgramCacheKey=()=>door?'lobby':'streetPane';
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{localRadiance:{value:reflectionTarget.texture},capturePoint:{value:probe.position},mirrorVP,mirrorMap,mirrorPlane});
  const vary='varying vec3 paneP; varying vec2 paneUV; varying vec2 paneSize; varying float paneSeed;\n';
  s.vertexShader=vary+'attribute vec3 panelSize;\n'+s.vertexShader.replace('#include <project_vertex>',`
    paneP=position;paneUV=uv;paneSize=panelSize.xy;paneSeed=panelSize.z;
    #include <project_vertex>`);
  s.fragmentShader=vary+`
   uniform samplerCube localRadiance;
   uniform sampler2D mirrorMap;
   uniform mat4 mirrorVP;
   uniform vec4 mirrorPlane;
   uniform vec3 capturePoint;
   float paneHash(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.zyx+31.32);return fract((a.x+a.y)*a.z);}
  `+s.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 N=inverseTransformDirection(normal,viewMatrix);
   vec3 eye=normalize(cameraPosition-paneP);
   vec3 axis=normalize(vec3(N.z+.00001,0.,-N.x));
   float mu=clamp(dot(eye,N),.001,1.);
   vec2 count=max(vec2(1.),floor(paneSize/vec2(2.48,4.05)+.5));
   vec2 span=max(paneSize/count,vec2(.1));
   vec2 st=fract(paneUV*count);
   vec2 coord=vec2(dot(paneP,axis),paneP.y);
   float id=paneHash(floor(paneUV*count)+vec2(paneSeed,13.07));
   float bow=(st.x-.5)*.007+sin(coord.x*1.08+coord.y*.35)*.0018;
   vec3 R=reflect(-eye,normalize(N+axis*bow+vec3(0.,(st.y-.5)*.004,0.)));
   vec3 offset=paneP-capturePoint;
   vec3 rad=textureCube(localRadiance,normalize(R+offset/(34.+length(offset)*.85)),.48).rgb;
   float dist=abs(dot(mirrorPlane,vec4(paneP,1.)));
   if(dist<.45 && abs(dot(N,mirrorPlane.xyz))>.996){
    vec4 clip=mirrorVP*vec4(paneP,1.);
    vec2 pos=clip.xy/max(.001,clip.w)*.5+.5+vec2(bow,(st.y-.5)*.003);
    vec2 rim=min(pos,1.-pos);
    float weight=smoothstep(.0,.035,min(rim.x,rim.y))*(1.-smoothstep(.09,.45,dist));
    rad=mix(rad,texture2D(mirrorMap,pos).rgb,weight);
   }
   float F=.042+.958*pow(1.-mu,5.);
   float skyTint=smoothstep(.04,.57,rad.b-rad.r);
   vec3 reflectionColor=mix(rad,vec3(dot(rad,vec3(.23,.62,.15))),.09+.56*skyTint)*vec3(.91,.986,1.);
   reflectionColor+=vec3(.016,.026,.035)*skyTint;
   #ifdef USE_TRANSMISSION
    outgoingLight=mix(outgoingLight*.38,reflectionColor,.053+.67*F);
   #else
    // Parallel 12 mm slab. At the exit face the ray runs parallel to
    // the incident ray, with a lateral displacement inside the glass.
    vec3 ray=refract(-eye,N,1./1.52);
    vec2 uv0=st+vec2(dot(ray,axis),ray.y)*.012/max(.1,-dot(ray,N))/span;
    vec2 slope=-vec2(dot(eye,axis),eye.y)/mu/span;
    vec2 farSide=(step(vec2(0.),slope)-uv0)/(slope+.000001);
    float depth=min(4.8,min(farSide.x,farSide.y));
    vec2 hit=uv0+depth*slope;
    float ceiling=step(.998,hit.y),flooring=step(hit.y,.002);
    vec3 room=mix(vec3(.009,.012,.016),vec3(.042,.037,.034),id*id)*(.6+hit.y*.56);
    room*=1.-.41*flooring-.23*ceiling;
    float fixture=abs(fract(depth*.49+.35)-.5);
    room+=vec3(1.,.88,.67)*ceiling*step(.62,id)*(.23+.27*id)*(1.-smoothstep(.025,.034+fwidth(depth)*.4,fixture))*smoothstep(.29,.32,min(hit.x,1.-hit.x));
    float dorm=step(-128.,paneP.x)*step(paneP.x,-96.)*step(paneP.z,-445.);
    float drop=mix(pow(id,1.78)*.94,mix(.34,.93,step(.44,id)),dorm);
    float blind=1.-smoothstep(.0,.006,1.-uv0.y-.068*slope.y-drop);
    float slat=sin((uv0.y+.12*slope.y)*span.y*162.);
    if(paneSize.x<3.5&&paneSize.y<3.1)
     room=mix(room,mix(vec3(.28,.258,.217),vec3(.39,.408,.41),dorm)*(.53+.39*id+.12*slat*(1.-smoothstep(.004,.023,fwidth(st.y)))),blind*.89);
    vec2 edge=min(st,1.-st)*span;
    float gasket=smoothstep(.008,.026+fwidth(edge.x)*.3,min(edge.x,edge.y));
    float curtain=step(4.,max(paneSize.x,paneSize.y));
    float pale=step(paneP.x,-930.)*step(paneP.z,-448.)*curtain;
    float reflectance=mix(.175,.265,curtain)+.69*F-.035*pale;
    room+=vec3(.024,.035,.037)*pale;
    vec3 tint=vec3(.79,.9,.94)+.32*diffuseColor.rgb;
    vec3 pane=(room+curtain*vec3(.004,.009,.014))*tint*(1.-F)+reflectionColor*tint*reflectance;
    pane+=.24*reflectedLight.directSpecular+.026*outgoingLight;
    outgoingLight=mix(vec3(.019,.022,.022),pane,.51+.49*gasket);
    // Russell's recessed first-floor lobby uses one shared room behind all
    // its mullions. A ray passing a jamb hits the same floor in both panes.
    if(paneP.z>-411. && paneP.z< -406.9 && paneP.x>-304.91 && paneP.x< -272.4 && paneP.y<19.7){
     vec3 inv=(step(eye,vec3(0.))*2.-1.)/max(abs(eye),vec3(.0001));
     vec3 farWall=mix(vec3(-304.91,15.10,-412.),vec3(-272.4,19.70,-401.21),step(eye,vec3(0.)));
     vec3 spans=(farWall-paneP)*inv;
     float reach=min(spans.x,min(spans.y,spans.z));
     vec3 pt=paneP-eye*reach;
     float floorMask=1.-smoothstep(.0,.055,pt.y-15.10);
     float ceilingMask=smoothstep(19.64,19.7,pt.y);
     float corner=min(min(pt.x+304.91,-272.4-pt.x),min(pt.y-15.10,19.70-pt.y));
     vec3 hall=mix(vec3(.026,.026,.021),vec3(.009,.012,.015),ceilingMask);
     hall=mix(hall,vec3(.074,.063,.049),floorMask)*exp(-.13*reach);
     hall*=.56+.44*smoothstep(.0,.63,min(abs(pt.z+401.21),abs(pt.y-15.10))+.6*max(corner,0.));
     vec3 lobby=hall*(1.-F)+reflectionColor*vec3(.77,.91,.94)*(.108+.67*F);
     outgoingLight=mix(vec3(.009,.011,.012),lobby,.33+.67*gasket);
    }
   #endif
   #include <opaque_fragment>`)
 }
}

function reflection(m,body=false){
 m.userData.paint=body;
 m.customProgramCacheKey=()=>body?(m.userData.smoked?'smoked':m.userData.lunar?'lunar':'carSurface'):'windowSurface';
 m.onBeforeCompile=s=>{
  // Offset the car shadow lookup by one light texel to prevent stripes on shallow
  // hood / deck surfaces. Leave the contact shadow on the pavement unchanged.
  if(body)s.vertexShader=s.vertexShader.replace('#include <shadowmap_vertex>',`
    #include <shadowmap_vertex>
    #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
      vDirectionalShadowCoord[0].z-=0.41/directionalLightShadows[0].shadowMapSize.x;
    #endif
  `);
  s.uniforms.localRadiance={value:reflectionTarget.texture};
  s.fragmentShader='uniform samplerCube localRadiance;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 R=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
    vec3 local=textureCube(localRadiance,R,0.27).rgb;
    ${m.userData.smoked?'local=mix(local,vec3(dot(local,vec3(.21,.72,.07))),.63);outgoingLight=outgoingLight*.65+vec3(.008,.012,.016);local*=1.7;':''}
    float grazing=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
    ${m.userData.lunar?`
     // Silver flake base coat with a neutral highlight shoulder. Retain
     // directional reflections below the clear-coat rolloff.
     float luminance=dot(outgoingLight,vec3(.2126,.7152,.0722));
     outgoingLight=mix(outgoingLight,vec3(luminance),.47);
     outgoingLight+=vec3(.036,.034,.029)*(1.-smoothstep(.06,.187,luminance));
     outgoingLight*=1.16/(1.+1.67*luminance+.53*max(luminance-.28,0.));
     local=mix(local,vec3(dot(local,vec3(.23,.64,.13))),.51);
     local*=.69/(1.+.70*dot(local,vec3(.23,.64,.13)));
    `:''}
    ${body?'outgoingLight+=local*(.082+.45*grazing)*(1.-roughnessFactor);':
     'outgoingLight=mix(outgoingLight,local*vec3(.64,.76,.86),.34+.37*grazing)+vec3(.014,.019,.024);'}
    #include <opaque_fragment>`)
 }
}
function surface(m,style){
 m.customProgramCacheKey=()=>style;
 m.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 scP;\n'+s.vertexShader.replace('#include <project_vertex>',`
   scP=(modelMatrix*vec4(transformed,1.)).xyz;
   #include <project_vertex>`);
  s.fragmentShader=`varying vec3 scP;
   float scHash(vec2 p){
    vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);
   }
   float scNoise(vec2 p){
    vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(scHash(i),scHash(i+vec2(1,0)),f.x),mix(scHash(i+vec2(0,1)),scHash(i+1.),f.x),f.y);
   }
   `+s.fragmentShader;
  if(style==='asphalt'){
   s.uniforms.pickensSurface={value:tex.pickens37};
   s.fragmentShader='uniform sampler2D pickensSurface;\n'+s.fragmentShader
  }
  if(['leaves','bark','root','asphalt','paint','paving'].includes(style)){
   // Reuse the directional PCF result, including occlusion by neighbouring trees
   // and buildings. Evaluate it before the material response, even on back faces.
   const direct=T.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );','getDirectionalLightInfo( directionalLight, directLight ); float clearSun=max(.001,directLight.color.g);');
   s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_begin>','float scSun=1.;\n'+direct.replace(/(directionalShadowMap\[ i \][^;]+;)/,'$1 scSun=clamp(directLight.color.g/clearSun,0.,1.);'));
  }
  if(style==='leaves'){
   s.uniforms.sunVector={value:sunDir};
   s.uniforms.foliar={value:tex.leaves36};
   s.vertexShader='attribute float canopySky;varying float skyAccess;\n'+s.vertexShader.replace('scP=(modelMatrix','skyAccess=canopySky;scP=(modelMatrix');
   s.fragmentShader='varying float skyAccess;\n'+s.fragmentShader.replace('#include <aomap_fragment>',`#include <aomap_fragment>
    float crownShade=mix(.71,1.11,smoothstep(.23,.91,skyAccess));
    reflectedLight.indirectDiffuse*=mix(vec3(.96,1.06,1.11)*crownShade,vec3(1.),scSun);
    reflectedLight.indirectSpecular*=.32+.68*scSun;`);
   s.fragmentShader='uniform sampler2D foliar;\n'+s.fragmentShader;
   s.fragmentShader='uniform vec3 sunVector;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    // Broad variation by branch, fine variation supplied by the leaf atlas.
    vec2 leafP=scP.xz+scP.y*vec2(.37,.76);
    // Keep fine venation attached to each spray when it turns edge-on.
    vec2 branchUV=vMapUv*6.23;
    vec4 leaf=texture2D(foliar,branchUV*.63);
    vec4 spray=texture2D(foliar,vec2(-branchUV.y,branchUV.x)*.79+vec2(.38,.55));
    leaf=mix(spray,leaf,leaf.a);

    // The same cutout mask now drives the visible and depth passes.
    float branch=scNoise(leafP*.64);
    float cluster=scNoise(leafP*3.35);
    float detail=scNoise(leafP*21.6);
    vec3 N=inverseTransformDirection(normal,viewMatrix);
    vec3 E=normalize(cameraPosition-scP);
    float scatter=pow(max(0.,dot(-E,sunVector)),3.);
    float transmission=max(0.,-dot(N,sunVector));
    float lightGap=smoothstep(.08,.84,.61*branch+.39*cluster);
    vec3 leafGlow=vec3(.071,.108,.036)*(.24+1.36*scatter+.72*transmission)*lightGap*scSun;
    float hue=scNoise(leafP*.13);
    vec3 base=vec3(1.02+.51*hue,.95+.23*hue,.98+.21*hue);
    outgoingLight=outgoingLight*base*(.47+.49*cluster+.53*detail)+leafGlow*(.28+detail);
    float lum=dot(outgoingLight,vec3(.23,.66,.11));
    vec3 sprayColor=clamp(leaf.rgb*vec3(7.3,7.4,6.1),vec3(.18,.24,.08),vec3(1.37,1.72,.72));
    vec3 leafy=(.004+.027*scSun+min(lum,.55)*.94+.033*lightGap*crownShade)*sprayColor;
    outgoingLight=mix(outgoingLight*.91,leafy,.72*leaf.a);
    #include <opaque_fragment>`)
  }else if(style==='bark' ||style==='root'){
   s.uniforms.trunk={value:tex.tree_bark_03};
   s.fragmentShader=s.fragmentShader.replace('#include <aomap_fragment>',`#include <aomap_fragment>
    reflectedLight.indirectDiffuse*=mix(vec3(.81,.87,.96),vec3(1.),scSun);
    reflectedLight.indirectSpecular*=.43+.57*scSun;`);
   s.fragmentShader='uniform sampler2D trunk;\n'+s.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    vec3 N=abs(normalize(cross(dFdx(scP),dFdy(scP))));
    vec2 weights=pow(N.xz,vec2(3.));
    float blend=weights.x/(weights.x+weights.y+.0001);
    vec3 grain=mix(texture2D(trunk,scP.xy*.69).rgb,texture2D(trunk,scP.zy*.69).rgb,blend);
    float moss=scNoise(scP.xz+scP.yy*.43);
    float fissure=scNoise(vec2((scP.x+scP.z)*41.,scP.y*5.));
    vec3 timber=grain*vec3(.63,.58,.53)*(.63+.53*moss+.24*fissure);
    diffuseColor.rgb=${style==='root'?'timber*vColor.rgb':'mix(diffuseColor.rgb,timber,.963)'};
   `)
  }else{
   s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    vec2 xz=scP.xz+vec2(scP.y*.463,scP.y);
    float variation=(scNoise(xz*.37)-.5)*.34+(scNoise(xz*1.82)-.5)*.17+(scNoise(xz*9.)-.5)*.085;
    `+({
    asphalt:`
     // World-space aggregate continues through strips, intersections and hills.
     vec2 q=scP.xz;
     float wet=scNoise(q*.231);
     float blend=smoothstep(.23,.81,wet)*.86+.07;
     vec2 rotated=mat2(.829,.559,-.559,.829)*q*.209;
     vec3 aggregate=mix(sampledDiffuseColor.rgb,texture2D(map,rotated).rgb,blend);
     vec3 fines=texture2D(map,q*.78).rgb;
     float fissure=1.-smoothstep(.022,.083,min(aggregate.r,fines.r+.027));
     float cut=abs(scNoise(q*.57+scNoise(q*3.8)*.078+scNoise(q*14.)*.024)-.52);
     float crack=(1.-smoothstep(.0006,.006+.38*fwidth(cut),cut))*smoothstep(.53,.79,scNoise(q*.31));
     float lightPavement=smoothstep(-894.,-844.,q.x);
     float lateral=q.x<-125.?abs(q.y+430.3+(q.x+873.)*-.004):abs(q.x+92.23+(q.y+130.38)*.02121);
     float tracks=abs(abs(lateral-2.23)-.83)+.1*variation;
     float wear=(1.-smoothstep(.07,.53,tracks))*(.53+.47*wet);
     float dust=smoothstep(3.95,4.92,lateral)*(1.-smoothstep(5.,5.7,lateral));
     vec3 mixColor=vec3(.126,.127,.126)+.61*aggregate+.21*fines;
     diffuseColor.rgb=vColor.rgb*mixColor*mix(.54,.825,lightPavement)*(1.+variation*.83-.32*fissure-.58*crack-.099*wear+.07*dust);
     diffuseColor.rgb*=1.-.22*smoothstep(.68,.9,scNoise(q*.61)+.14*scNoise(q*3.));
     float pickens=smoothstep(-132.,-99.,q.x)*(1.-smoothstep(-75.,-50.,q.x))*smoothstep(-483.,-446.,q.y)*(1.-smoothstep(-150.,-125.,q.y));
     vec3 worn=texture2D(pickensSurface,q*.177).rgb;
     vec3 rotatedSlab=texture2D(pickensSurface,rotated*.76).rgb;
     diffuseColor.rgb=mix(diffuseColor.rgb,vColor.rgb*mix(worn,rotatedSlab,blend)*(.72+.32*variation-.071*wear),.77*pickens);
     // Re-introduce the narrow cracks and wheel paths after the slab blend.
     float erosion=smoothstep(.58,.886,scNoise(q*1.23)+.16*scNoise(q*9.4));
     float jointStain=1.-smoothstep(.003,.038+fwidth(cut)*.44,cut);
     float damp=smoothstep(3.87,4.53,lateral)*(1.-smoothstep(4.56,4.71,lateral));
     diffuseColor.rgb*=1.-pickens*(.48*crack+.135*wear+.085*jointStain+.105*erosion+.21*damp);
     if(q.y>-65.) diffuseColor.rgb*=.76+.2*scNoise(q*1.83);
    `,
    brick:`
     vec2 wall=vec2(scP.x+scP.z,scP.y);
     float damp=scNoise(wall*vec2(3.8,.26));
     float course=scNoise(floor(vMapUv*vec2(12.,20.))+.5);
     float clay=dot(diffuseColor.rgb,vec3(.28,.62,.1));
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(clay),.21)*vec3(1.07,1.125,1.19)*(.86+.24*course+variation+.23*damp);
     diffuseColor.rgb+=vec3(.01,.009,.008)*smoothstep(.37,.7,sampledDiffuseColor.g/max(.01,sampledDiffuseColor.r));
    `,
    paving:`
     float slab=scNoise(floor(vMapUv*vec2(3.,6.)+.005));
     float grit=scNoise(scP.xz*62.);
     diffuseColor.rgb*=vec3(.97,1.01,1.075)*(.84+.13*slab+.16*grit+variation);
     diffuseColor.rgb*=1.-.19*smoothstep(.67,.89,scNoise(scP.xz*.7)+.12*scNoise(scP.xz*4.2));
    `,
    plaster:`
     float run=scNoise(vec2((scP.x+scP.z)*4.3,scP.y*.33));
     float soot=scNoise(vec2((scP.x+scP.z)*.96,scP.y*.17));
     diffuseColor.rgb*=1.66+variation*.86+.24*(run-.5)+.28*(soot-.5);
    `,
    cement:`
     float streak=scNoise(vec2((scP.x+scP.z)*5.7,scP.y*.46));
     diffuseColor.rgb*=vec3(.95,1.04,1.14)*(1.04+.24*streak+variation);
    `,
    paint:`
     float wear=scNoise(scP.xz*23.)*.65+.35*scNoise(scP.xz*4.);
     diffuseColor.rgb*=.53+.52*smoothstep(.15,.66,wear);
    `
   }[style]||'diffuseColor.rgb*=.87+variation*1.6;'));
   if(['asphalt','paint','paving'].includes(style))s.fragmentShader=s.fragmentShader.replace('#include <aomap_fragment>',`#include <aomap_fragment>
    reflectedLight.indirectDiffuse*=mix(vec3(.53,.64,.81),vec3(1.),scSun);
    reflectedLight.indirectSpecular*=.51+.49*scSun;`);
   if(style==='asphalt')s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    roughnessFactor=clamp(.87+.074*variation-.12*wear+.08*fissure,.6,1.);`)
  }
 }
}
function probeUpdate(){
 if(probeAt.distanceTo(camera.position)<(mobile?34:17)&&!resetFrame)return;
 probeAt.copy(camera.position);probe.position.copy(driving&&driver?.visible?driver.position:camera.position);probe.position.y+=driving?1.15:.64;
 let need=renderer.shadowMap.needsUpdate;renderer.shadowMap.needsUpdate=false;
 probe.update(renderer,scene);renderer.shadowMap.needsUpdate=need
}

import terrain from './surroundings.json';
function distanceToRoute(x,z){
 return min(hypot(x+86,z-clamp(z,-425,0)),hypot(z+425,x-clamp(x,-965,-85)))
}
// Far architecture is built from the second ring of OSM footprints. The UV tile
// has four storeys with individually recessed-looking lintels and blinds.
function urbanTile(hue){
 const cv=document.createElement('canvas');cv.width=cv.height=mobile?512:1024;
 const g=cv.getContext('2d');if(!mobile)g.scale(2,2);g.fillStyle=hue;g.fillRect(0,0,512,512);
 for(let i=0;i<8500;i++){
  g.fillStyle='rgba(29,20,13,'+rand()*.13+')';
  g.fillRect(rand()*512,rand()*512,9+rand()*4,3)
 }
 for(let y=0;y<510;y+=128)for(let x=0;x<510;x+=128){
  g.fillStyle='#594237';g.fillRect(x+25,y+24,78,84);
  g.fillStyle='#cabdaf';g.fillRect(x+27,y+27,74,80);
  g.fillStyle=pick(['#41505a','#6c777c','#899496','#46535f','#39444e']);g.fillRect(x+31,y+32,66,71);
  g.fillStyle=pick(['#7c8180','#a0a4a3','#acaea7']);g.fillRect(x+31,y+32,66,rand()*50);
  g.fillStyle='#c3c4bd';g.fillRect(x+62,y+31,3,75);g.fillRect(x+30,y+70,68,3);
  g.fillStyle='#635247';g.fillRect(x+20,y+109,87,6);g.fillStyle='#cec1ad';g.fillRect(x+20,y+106,87,4)
 }
 let map=new T.CanvasTexture(cv);map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;map.anisotropy=mobile?2:6;
 return mat(null,0xffffff,{map})
}
function treeBackdrop(key){
 // The two silhouettes overlap in X but not in Y. Trace their transparent
 // gutter before generating mipmaps, so a branch never crosses into its neighbour.
 const left=key==='plane-tree',sheet=tex.oaks36.image;
 const [x,y,w,h]=left?[0,238,918,756]:[824,8,712,986];
 const c=document.createElement('canvas');c.width=w;c.height=h;
 const g=c.getContext('2d');g.translate(-x,-y);g.beginPath();
 const border=left?0:1536;
 g.moveTo(border,0);g.lineTo(812,0);g.lineTo(812,416);g.lineTo(841,472);
 g.lineTo(841,608);g.lineTo(928,663);g.lineTo(928,1024);g.lineTo(border,1024);
 g.closePath();g.clip();g.drawImage(sheet,0,0,1536,1024);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=mobile?2:6;
 const m=new T.MeshBasicMaterial({map,alphaTest:.39,vertexColors:true,side:T.DoubleSide});
 m.userData.distant=true;m.userData.aspect=w/h;
 return m
}
function horizon(){
 const treeCards=[treeBackdrop('plane-tree'),treeBackdrop('sugar-maple')],skinned= ['#996453','#b3987d','#aa806b','#a9a297','#af7d64'].map(urbanTile);
 function backdrop(x,z,h=11+rand()*13){
  const a=rand()*PI,m=pick(treeCards),r=h*m.userData.aspect*(.47+.065*sin(x*.19+z)),c=pick([0xe7e5d4,0xc1c6b1,0xf5f4e5,0xc9cbbf,0xe6e9d1]);
  if(x>-1032&&x<-877&&z>-500&&z<-312||x<-550&&x>-883&&z>-480&&z<-392||x>-485&&x<-444&&z>-414&&z<-328)return;
  if(x>-80&&x<0&&z>-84&&z<-53)return;
  if(x>-28&&x<86&&z>31&&z<65&&sin(x*1.53+z)>.01)return;
  if(x< -1030&&abs(z+430)<10)return;
  if((x<-88&&x>-134&&z<-33&&z>-101)||distanceToRoute(x,z)<max(18,h*.71+11)||(x>-77&&x<79&&z>-58&&z<31))return;
  for(let t of [a,a+PI/2]){
   let u=r*cos(t),v=r*sin(t);
   wall(m,x-u,z-v,x+u,z+v,-.11,h,c,0,.68,level(x,z))
  }
 }
 for(let [h,p] of terrain.facades){
  let skin=pick(skinned),H=min(68,h),col=0xc7c4bd;
  for(let j=0;j<p.length;j++){
   let [x,z]=p[j],[X,Z]=p[(j+1)%p.length];
   if(hypot(X-x,Z-z)<.1)continue;
   wall(skin,x,z,X,Z,-.6,H+.6,col,14,.63);
   wall(plain,x,z,X,Z,H-.35,.49,0xc4b398);
   if(j>0&&j<p.length-1)quad(plain,[x,H,z],[X,H,Z],[p[0][0],H,p[0][1]],[p[0][0],H,p[0][1]],0x726962)
  }
 }
 for(let [width,p] of terrain.roads)for(let j=1;j<p.length;j++){
  let [x,z]=p[j];
  if(distanceToRoute(x,z)<8||distanceToRoute(...p[j-1])<8||distanceToRoute(x,z)>260)continue;
  if((x<-80&&x>-159&&z<-390&&z>-479)||x<-884&&x>-1018&&z>-451&&z<-325||x>-70&&x<70&&z>-54&&z<29)continue;
  strip(width>3?asphalt:cement,p[j-1],p[j],width,0,width>3?.027:.038,width>3?0x9a9a98:0xe5e3dc,width>3?6:3.7)
 }
 for(let p of terrain.rail)for(let j=1;j<p.length;j++){
  strip(concrete,p[j-1],p[j],3.4,0,.041,0x574538,4);
  for(let off of [-.76,.76])strip(metal,p[j-1],p[j],.11,off,.096,0x888178)
 }
 for(let [kind,p] of terrain.land){
  let tris=T.ShapeUtils.triangulateShape(p.map(q=>new T.Vector2(...q)),[]);
  for(let [a,b,c] of tris){
   let pts=[p[a],p[b],p[c]],x=(pts[0][0]+pts[1][0]+pts[2][0])/3,z=(pts[0][1]+pts[1][1]+pts[2][1])/3;
   if(kind==='trees'){
    if(distanceToRoute(x,z)>21)backdrop(x,z);
    continue
   }
   if(distanceToRoute(x,z)<9)continue;
   let [A,B,C]=pts.map(([x,z])=>[x,.016,z]);
   quad(kind==='parking'?asphalt:plain,A,B,C,C,kind==='parking'?0x79797a:kind==='water'?0x446765:0x48645b,5,5)
  }
 }
 for(let [x,z] of terrain.trees)if(distanceToRoute(x,z)>39)backdrop(x,z);
 // Two belts at different depths leave a continuous tree line at the map edges.
 for(let i=0;i<2;i++){
  for(let x=-1300;x<280;x+=8+rand()*7){
   for(let z of [-626-i*76,-222+i*54]){
    if(distanceToRoute(x,z)>138)backdrop(x,z+rand()*29,15+rand()*19)
   }
  }
  for(let z=-640;z<206;z+=8+rand()*5)for(let x of [105+i*92,-265-i*65,-1164-i*70]){
   if(distanceToRoute(x,z)>125)backdrop(x+rand()*33,z,14+rand()*17)
  }
  for(let x=-300;x<285;x+=8)backdrop(x,128+rand()*36+i*64,11+rand()*17)
 }
 for(let [x,z] of [[-80,-518],[-92,-557],[-81,-582],[-78,-599],[-97,-568],[-84,-606],[-70,-588],[-98,-581]])backdrop(x,z,21+rand()*9)
 for(let i=0;i<85;i++){
  backdrop(-24+rand()*135,52+rand()*17,4+rand()*5);
  backdrop(-218+rand()*285,73+rand()*22,10+rand()*12)
 }
 for(let i=0;i<42;i++)backdrop(-149+rand()*85,-511-rand()*50,14+rand()*14);
 for(let i=0;i<25;i++)backdrop(-1019-rand()*126,-454-rand()*25,14+rand()*11);
 for(let i=0;i<20;i++)backdrop(-95-rand()*23,11+rand()*23,10+rand()*9);
 for(let i=0;i<69;i++)backdrop(-108+rand()*6,-50-rand()*32,10+rand()*10);
 for(let i=0;i<50;i++)backdrop(-905-rand()*255,-304+rand()*20,16+rand()*15);
 flush()
}

async function init(){
 await loadBatch(Object.keys(ASSETS),async k=>{
  if(k.includes('.')||k==='oak'||k==='ash')return;
  if(k==='sky'){
   let hdr=await new RGBELoader().loadAsync(ASSETS[k].replace('image/jpeg','application/octet-stream'));hdr.mapping=T.EquirectangularReflectionMapping;scene.background=scene.environment=hdr;
  }else{
   if(mobile&&k.endsWith('_nor_gl'))return;
   let t=tex[k]=await loader.loadAsync(ASSETS[k]);
   if(mobile&&max(t.image.width,t.image.height)>1536){
    const small=document.createElement('canvas'),ratio=1536/max(t.image.width,t.image.height);
    small.width=round(t.image.width*ratio);small.height=round(t.image.height*ratio);
    small.getContext('2d').drawImage(t.image,0,0,small.width,small.height);t.image=small
   }
   if(!k.endsWith('nor_gl'))t.colorSpace=T.SRGBColorSpace;
   t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=mobile?4:12
  }
 });
 makeSummerSky(scene.environment);
 await loadModels();
 $('status').textContent='正在构建街道和光照…';
 gravel=mat('stone37',0xffffff,{roughness:.88,bumpMap:tex.stone37,bumpScale:.009});
 courtPaver=mat('lime37',0xffffff,{roughness:.71});
 courtPaver.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec2 q=vMapUv*vec2(4.,5.);
   q.x+=.5*mod(floor(q.y),2.);
   vec2 dist=min(fract(q),1.-fract(q));
   vec2 mortar=1.-smoothstep(vec2(.0024),vec2(.004)+.66*fwidth(vMapUv*vec2(4.,5.)),dist);
   float line=max(mortar.x,mortar.y)*(1.-smoothstep(.036,.145,max(fwidth(q).x,fwidth(q).y)));
   float tileSeed=fract(52.982*fract(dot(floor(q),vec2(.06711056,.00583715))));
   diffuseColor.rgb=mix(vec3(.62,.611,.59),diffuseColor.rgb,.27)*(.91+.096*tileSeed-.55*line);
  `)
 };
 copper=mat('copper37',0xffffff,{roughness:.56,metalness:.145,envMapIntensity:1.43});copper.onBeforeCompile=sh=>{
  sh.fragmentShader=sh.fragmentShader.replace('#include <aomap_fragment>',`#include <aomap_fragment>
   vec3 northNormal=inverseTransformDirection(normal,viewMatrix);
   reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.53,.58,.65)*(.42+.58*max(-northNormal.z,0.));
  `);
 };plazaBrick=mat('brick37');limestone=mat('lime37');
 slab=mat('court36',0xffffff,{roughness:.89});form=mat('soffit36',0xffffff,{roughness:.84});
 plain=mat();glass=mat(null,0xffffff,{metalness:.08,roughness:.13,envMapIntensity:.55});metal=mat(null,0xffffff,{metalness:.42,roughness:.27,envMapIntensity:1.12});light=mat(null,0xffffff,{emissive:0xffdca6,emissiveIntensity:.69});
 bark=mat('tree_bark_03');surface(bark,'root');paint=mat();brick=mat('red_brick');asphalt=mat('asphalt_02');pave=mat('concrete_pavement');grass=mat('grass');stucco=mat('plastered_wall_04');cement=mat('concrete_wall_007_diff');mulch=mat('grass',0x744b36);concrete=mat('concrete_wall_007_diff');
 
 ao=new T.MeshBasicMaterial({map:aoTex,transparent:true,depthWrite:false,opacity:.79,side:T.DoubleSide});
 asphalt.normalScale.setScalar(.98);brick.normalScale.setScalar(.91);stucco.normalScale.setScalar(.85);
 surface(paint,'paint');surface(pave,"paving");surface(brick,"brick");surface(stucco,'plaster');surface(cement,'cement');surface(asphalt,'asphalt');surface(grass,'lawn');glazing(glass);
 blocks();flush();architecture();flush();street();cars();urban();flush();nature();district();flush();activity();horizon();avenue();flush();bridgeOaks();flush();shadeShelters();showShrubs=buildShrubs(scene,shrubSites);streetLight();lighting();initDrive();inspectWalk();addEventListener("hashchange",inspectWalk);cameraPose();draw(.02);$('loading').hidden=true;requestAnimationFrame(frame)
}
init()

function extraPlanting(){
 // Backdrop behind the intersection and the far end of Greene.
 for(let s of [-1,1]){
  for(let i=0;i<18;i++){
   let z=-459-i*4.8,x=-85+s*(8+rand()*4);
   if(s===1||z<-472)tree(x,z,12+rand()*9,true,true)
  }
  for(let i=0;i<18;i++)tree(-1020-i*5,-431+s*(14+rand()*10),7+rand()*6,true,true)
 }
 box(-84,2.71,-531,31,.89,6,0x9c9686,cement,0,2);
 for(let k of [-91,-78])box(k,0,-531,1,3,5,0x9c948b);
 iron(-98,-528,-71,-528,1.17,3.57);
 for(let i=0;i<26;i++){
  tree(-78+rand()*25,-483+rand()*34,12+rand()*8,true,true);
  tree(-130-rand()*57,-402+rand()*32,9+rand()*9);
 }
 for(let i=0;i<9;i++)tree(-117-i*4,-408+rand()*4,10+rand()*7,true,true);
 for(let i=0;i<6;i++)tree(-123-i*4,-440,13+rand()*6,true,true);
 for(let i=0;i<5;i++)car(-106-i*3.7,-411,PI,i%5,.095);
 for(let x of [-114,-116,-118,-120,-122,-124])hedge(x,-410,0,[1,.57,1.3],.05);
 for(let i=0;i<7;i++)hedge(-99.4,-441-i*2,PI/2,[1,.8,1],.19);
 for(let i=0;i<9;i++)hedge(-106+i*1.97,-463.3,0,[1,.43,1],.29);
 for(let i=0;i<7;i++)hedge(-103+i*2,-434.15,0,[1,.54,1.2],.18);
 // Rounded western curb return, raised brick and planting bed.
 for(let j=0;j<16;j++){
  let p=(k,r,y)=>[-97.4+r*cos(PI*k/32),y,-410.6-r*sin(PI*k/32)];
  for(let [r,d,y,c] of [[5.86,.28,.29,0xccc5b2],[5.58,1.99,.273,0xe1ddd3],[3.6,.22,.77,0x968578],[3.37,3.36,.72,0x8a6042]]){
   quad(r<3.38?mulch:cement,p(j,r,y),p(j+1,r,y),p(j+1,r-d,y),p(j,r-d,y),c,.17,.5);
   quad(cement,p(j,r,.135),p(j+1,r,.135),p(j+1,r,y),p(j,r,y),c,.27,.42)
  }
 }
 for(let j=0;j<34;j++)leaves(-96+rand()*1.6,.96,-410.6-rand()*1.94,.78,27);

}

// Third pass. Streetscape geometry is shared by normal play and all camera modes.
function avenue(){
 const marble=0xe0dbcc,rail=0x414745,ash=0x596365;
 let tile=mat('red_brick',0xe9c6ab,{roughness:.96});
 function shrubs(x,z,X,Z,h=.62,r=.8,base=.135,bare=false){
  const length=hypot(X-x,Z-z),theta=Math.atan2(z-Z,X-x);
  if(!bare)deck(cement,(x+X)*.5,(z+Z)*.5,length+r*.89,r*.958,base+.008,0x936343,theta,.68);
  let n=Math.ceil(hypot(X-x,Z-z)/(r*.91));
  for(let i=0;i<=n;i++){
   let a=lerp(x,X,i/n),b=lerp(z,Z,i/n);
   const w=r*(.81+rand()*.33),gain=.76+rand()*.26;
   // Leave openings in the creek bank without reseeding later blocks.
   if(bare){for(let j=0;j<85;j++)rand();continue}
   leaves(a,base+h*.54,b,w,14,gain,base)
  }
 }
 function parking(x,z,w,l,rows=true){
  deck(asphalt,x,z,w,l,.069,0x8b8a84,0,5);
  for(let s of [-1,1]){
   for(let k=-w/2+.5;k<w/2;k++)if(![-722,-779,-766,-807,-833,-674,-920,-84,-80].some(a=>abs(x+k-a)<3.35))box(x+k,.06,z+s*l/2,1,.136,.21,0xa59986,cement);
   let y=z+s*(l/2-2.76);
   for(let j=0;j<floor(w/2.86);j++){
    let X=x-w/2+.26+j*2.86;
    deck(paint,X,y,.088,5.2,.079,0xe7dabf);
    if((rows||s>0)&&rand()<.72){
     const a=rand()<.5?PI:0,k=floor(rand()*5);
     if(![-722,-779,-766,-807,-833,-674,-920].some(u=>abs(u-X-1.44)<4.2))car(X+1.44,y,a,x< -700?[1,0,2,4,3,0,1][j%7]:k,.082)
    }
   }
  }
 }
 function grid(x,z,w,l,y=.14,step=2){
  // Split at metre scale so a single plaza can sample several overhangs.
  const n=Math.ceil(w/4),k=Math.ceil(l/4);
  for(let i=0;i<n;i++)for(let j=0;j<k;j++)
   deck(slab,x-w/2+(i+.5)*w/n,z-l/2+(j+.5)*l/k,w/n,l/k,y,0xc9cbcb,0,2.4);
  for(let i=-w*.5;i<w*.5;i+=step)deck(plain,x+i,z,.016,l,y+.006,0x8a847b);
  for(let i=-l*.5;i<l*.5;i+=step)deck(plain,x,z+i,w,.016,y+.007,0x898278)
 }
 function utility(x,z,X,Z,n){
  for(let i=0;i<=n;i++){
   let a=lerp(x,X,i/n),b=lerp(z,Z,i/n);
   tube([a,0,b],[a,10.1,b],.138,.083,0x725239);
   let ux=abs(X-x)<abs(Z-z)?1:0;
   box(a,9.5,b,ux?2.4:.105,.11,ux?.105:2.4,0x756246);
   if(i===n)break;
   for(let j of [-1,0,1,2]){
    let pt=t=>[lerp(x,X,t)+ux*(j===2?0:j),j===2?7.68:9.61,lerp(z,Z,t)+(1-ux)*(j===2?0:j)];
    cable(pt(i/n),pt((i+1)/n),.5+rand()*.58,.018)
   }
  }
 }
 function doors(x,z,theta,y=.13,w=3,h=2.79){
  let c=cos(theta),s=sin(theta);
  const part=(u,v,d,width,height,depth,color,m=metal)=>box(x+u*c+d*s,y+v,z-u*s+d*c,width,height,depth,color,m,theta);
  part(0,0,0,w+.56,h+.32,.35,0x918371,cement);
  part(0,0,.24,w,h,.22,0x192832,glass);
  for(let u of [-w*.5,0,w*.5])part(u,0,.37,.08,h,.075,marble);
  for(let v of [.16,h-.51,h])part(0,v,.37,w,.078,.08,marble);
  for(let u of [-.14,.14])part(u,.87,.46,.045,.56,.067,silver);
  part(0,h+.19,.6,w+.83,.186,1.6,marble);
  part(0,h+.15,1.28,w*.62,.037,.21,0xfff0d1,light);
  deck(ao,x+.47*s,z+.47*c,w+2,3,y+.043,0)
 }
 const silver=0xa9aeaa;
 function spanSignals(x,z,dx,dz,id){
  for(let j of [-1,1]){
   let a=x+j*dx;
   for(let b of [z-dz,z+dz]){
    tube([a,0,b],[a,9.42,b],.147,.092,0x887b63,cement);
    box(a,2.4,b,.54,.58,.58,0xa36c2d);
   }
   let f=cable([a,8.95,z-dz],[a,8.95,z+dz],1.02);
   for(let t of [.28,.48,.7])hanging(...f(t),-j*PI/2,id);
   let g=cable([x-dx,8.96,z+j*dz],[x+dx,8.96,z+j*dz],1.14);
   for(let t of [.29,.61,.77])hanging(...g(t),j<0?0:PI,id)
  }
 }
 // The south edge of the parking lot, as seen when turning away from 1600.
 for(let j=0;j<24;j++){
  const a=-45+4.57*j,b=a+4.57;
  const Y=t=>1.38+.25*sin(t*.31)+.13*sin(t*.79);
  quad(grass,[a,.053,21.46],[b,.053,21.46],[b,Y(b),27],[a,Y(a),27],0x92a95c,1.28,1.55);
  quad(grass,[a,Y(a),27],[b,Y(b),27],[b,.04,34],[a,.04,34],0x859349,1.28,1.74)
 }
 // Apartment drive, park and the bridge over Rocky Branch.
 box(-101,.02,-16,3,8.14,8,0xf1dbba,stucco,0,3);
 box(-101,8.13,-16,3.18,.25,8.21,0xf9efd8);
 for(let j of [-1,1]){
  box(-99.35,.14,-16+j*3.71,.51,7.86,.39,0xd3c8af,cement,0,2);
  box(-99.33,5.86,-16+j*1.31,.28,1.34,.76,0x2a3238,glass);
  box(-99.19,5.78,-16+j*1.31,.33,.116,.95,marble)
 }
 for(let j=0;j<14;j++){
  const f=(k,r,d)=>[-99.13+d,2.36+r*sin(PI*k/14),-16+r*cos(PI*k/14)];
  quad(plain,f(j,1.96,.11),f(j+1,1.96,.11),f(j+1,0,.11),f(j,0,.11),0x282527);
  quad(cement,f(j,1.96,.21),f(j+1,1.96,.21),f(j+1,2.31,.21),f(j,2.31,.21),0xfff1d2,.34,.26)
 }
 doors(-99.31,-16,PI/2,.13,2.87,2.26);sign('UNIVERSITY OF SOUTH CAROLINA',-99.31,5.16,-16,7.6,.66,PI/2,'#ceb994','#433521');
 strip(pave,[-99,-16],[-83,-16],3,0,.117,0xe2d0af,3);
 for(let z of [-18.13,-13.87])box(-99.03,.11,z,.44,2.32,.36,0xffefd6,cement,0,1.6);
 tube([-97,0,-22],[-97,11,-22],.092,.036,silver,metal);
 for(let j=0;j<13;j++)wall(plain,-97,-22,-97,-24,9.42+j*.102,.103,j%2?0xefeded:0x912237);
 wall(plain,-96.98,-22,-96.98,-22.95,9.98,.76,0x253955);
 shrubs(-99,-12,-99,6);shrubs(-99,-21,-99,-34);
 // Low border between the apartment drive and open lawn.
 for(let i=0;i<14;i++){
  const f=i/13,angle=.63*sin(f*PI)-.17;
  hedge(-52.5+.074*i+2.23*f*f,-25.16-i*1.24,1.64+angle,[.71,.74+.1*sin(i*.43),.88],.057)
 }
 {const keep=seed;
  for(let i=1;i<=7;i++)hedge(-49.32+i*.866,-41.27-3.9*sin(i*.217),2.22-i*.132,[.619,.764,.82],.057);
  seed=keep
 }
 // Mark the island edge, fire lane and accessible bays without crossing the egress path.
 for(let x of [-45,-28,-16]){
  let z=2.8;
  box(x,.05,z,3.9,.16,.2,0xe1dacc,cement,0,2);
  if(x===-45)continue;
  for(let n=0;n<7;n++)deck(paint,x+(.27*n-.91),z+.36,.085,.79,.072,0xf2d586,.45)
 }
 for(let j=0;j<7;j++)deck(paint,-9.8,-9+j*.64,2.68,.081,.068,0x6291bf,.37);
 for(let z of [-12.93,-9.47])box(-33.27,.067,z,1.74,.126,.15,0xe4d397,cement,0,2);
 for(let x of [-44,-38,-28,-17,-6,4]){
  tube([x,3.25,-18],[x,3.25,-21],.036,.038,0xd7d8c6,light);
  box(x,.043,-20.4,.39,3.24,.42,0xf1e6d1,cement,0,1.4)
 }
 for(let x of [-47,-23,-5])for(let j=0;j<5;j++)deck(plain,x+j*.11,-2,.06,1.2,.073,0x494338);
 
 for(let x of [-59,-41,-26,-12])tree(x,21.96,12+rand()*6,true,true);
 strip(pave,[-82.9,-106.9],[-73.38,-113.14],2.39,0,.131,marble,2);
 strip(pave,[-80.8,-107.9],[-79,-83.6],2.12,0,.132,marble,2);
 // Run the path past the trees and connect it to the south fork.
 strip(pave,[-79,-84],[-67.33,-86.23],1.95,0,.124,marble,2);
 strip(pave,[-67.57,-86.24],[-60.22,-82.41],1.95,0,.123,marble,2);
 strip(pave,[-60.66,-82.62],[-58.52,-75.46],1.95,0,.125,marble,2);
 strip(pave,[-79,-84],[-76,-76],1.95,0,.124,marble,2);
 strip(pave,[-76,-76],[-60,-76],3.4,0,.138,marble,3);strip(pave,[-60,-76],[-16,-54],3,0,.128,marble,3);
 for(let i=0;i<9;i++){
  let z=-51-6*i,x=-71+(z+52)*.162;
  if(i===2){z=-64.48;x-=.24}
  if(i===1){z=-56.79;x+=.034}
  if(i>=2) pier(x,z,.48,1.21);
  if(i>=2&&i!==4&&i!==8)iron(x,z,-71+(1-6*(i+1))*.162,-51-6*(i+1),1.09);
  if(i===4||i===7)lamp(x+.41,z-1.52);
  if(i%2===1)tree(x+(i===5?5:i===1?7:2),z,12+rand()*5,true,true)
 }
 for(let j=0;j<8;j++)tree(-89-j*1.51,-39-j*8,16+rand()*9,true,true);
 // Preserve the neighbourhood seed sequence, without the raised bed over the creek.
 shrubs(-89,-41,-98,-95,1,1.32,.02,true);
 iron(-89,-43,-92,-62,.81);
 // Through lane at 589 is open up to the lights in the September panorama.
 car(-90.76,-103,.17,0,.064);
 spanSignals(-91,-124,12.5,15.8,0);
 sign('Pickens St',-85.21,7.56,-139.8,2.78,.58,0,'#215f78');
 sign('Blossom St',-78.51,7.56,-121.48,2.78,.58,-PI/2,'#215f78');
 for(let j=0;j<6;j++){
  let x=-71.63+j*5.86,z=-109.29-j*1.076;
  pier(x,z,.61,1.18);iron(x,z,x+5.86,z-1.076,1.01,.09)
 }
 for(let d of [-1,1])box(-73.27+d*1.18,.05,-106.28+d*1.09,.173,1.47,.182,0x724f38);
 sign('MAXCY GREGG PARK',-73.38,.93,-106.19,3.63,.824,-.75,'#cbb490','#423529','Georgia');
 let hx=-77.84,hz=-110.54;
 tube([hx,.16,hz],[hx,.93,hz],.141,.139,0xc43729,plain,10);
 tube([hx,.91,hz],[hx,1.074,hz],.161,.045,0xe45335,plain,10);
 tube([hx-.24,.71,hz],[hx+.24,.71,hz],.099,.102,0xc83224,plain,10);
 // The September panorama shows a low grassy bank and scattered crowns
 // between the street and the small gable behind the parking area.
 {
  const keep=seed;
  for(let j=0;j<9;j++){
   const a=-82.8+j*4.61,b=a+4.61,z=-141.1-j*.829;
   const bank=(x,v,h)=>[x,h>.25?.06+(h-.06)*clamp(min(x+82.8,-41.31-x)/6.13,0,1):h,z-(x-a)*.18+v];
   quad(grass,bank(a,0,.071),bank(b,0,.071),bank(b,-4.16,1.68),bank(a,-4.16,1.68),0x8fa566,1.36,1.52);
   quad(grass,bank(a,-4.16,1.68),bank(b,-4.16,1.68),bank(b,-6.4,.068),bank(a,-6.4,.068),0x738d55,1.36,.96)
  }
  for(let [x,z,h] of [[-76,-145.9,10.5],[-68,-145.9,8.83],[-51,-151.4,15.7],[-113,-149,16.69],[-105,-150,13.42],[-108,-164,16.83]])tree(x,z,h,true,true);
  // Overhead service follows the diagonal crossing.
  for(let x of [-129,-66,-15]){
   const z=-141.42-(x+81)*.18;
   tube([x,0,z],[x,12.6,z],.166,.096,0x645842);
   box(x,12.2,z,.127,.146,2.89,0x665e50)
  }
  for(let [a,b] of [[-129,-66],[-66,-15]])for(let i of [-1,0,1,2]){
   const wire=x=>[x,i===2?10.14:12.28,-141.42-(x+81)*.18+(i===2?0:1.26*i)];
   cable(wire(a),wire(b),.82+i*.14,.028)
  }
  seed=keep
 }
 for(let j=-17;j<=15;j++){
  deck(plain,-82+j*.12,-108.4-j*.022,.109,.61,.166,0xcf8a43,.18);
  deck(plain,-82+j*.12,-137.9-j*.022,.109,.61,.168,0xcf8a43,.18)
 }
 for(let z of [-109,-137.9])deck(pave,-81.6,z,5.07,2.1,.149,marble,.18,2);
 for(let x of [-73,-63,-53,-43,-33])car(x,-128-(x+73)*.18,-1.42,abs(x)%4,.061);
 for(let k=0;k<6;k++)tree(-67+k*6,-46-k*5,12+rand()*5,true,true);
 for(let j=0;j<5;j++)car(-110-j*7.6,-120+j*1.35,PI/2+.18,j,.061);
 // Pickens sidewalks, pitched residential roofs, porches, and the chapel.
 parking(-70.2,-158.8,18,17);strip(asphalt,[-85,-159],[-75,-159],5,0,.129,0x989087,4);
 // End the overhead service before the chapel frontage.
 // Utility line on the Patterson Hall side. The three low lines are
 // visible against the white wall, including when facing uphill.
 {
  for(let i=0;i<28;i++)rand(); // retain original sequence
  const pole=[[-100.84,-145],[-99.44,-173],[-97.39,-208],[-97.73,-232],[-96.15,-281],[-95.61,-313]];
  for(let [i,[x,z]] of pole.entries()){
   tube([x,0,z],[x,11.47,z],.162,.092,0x776454,bark,8);
   box(x,10.7,z,2.86,.134,.154,0x715a45);
   if(i===2)for(let dir of [-1,1]){
    const xx=x+dir*.55;
    tube([xx,8.23,z],[xx,9.4,z],.32,.32,0xd0cfca,plain,12);
    for(let y of [8.19,9.38])tube([xx,y,z],[xx,y+.084,z],.36,.36,0xb7b9b8,metal,12)
   }
   if(i){
    const [X,Z]=pole[i-1];
    for(let j=0;j<5;j++){
     const off=j<3?.38:j===3?-.93:.92,y=j<3?6.04+j*.395:10.82;
     cable([X+off,y,Z],[x+off,y,z],j<3?.56:.94,j<3?.028:.015)
    }
   }
  }
  cable([-96.15,5.67,-281],[-66.72,5.54,-271.85],.753,.027);
  tube([-66.72,0,-271.85],[-66.72,7.28,-271.85],.102,.068,0x715a45)
 }
 iron(-98.8,-148,-97.77,-198.65,.91,.035);
 pier(-97.77,-198.65,.53,1.41);
 {
  const keep=seed;
  for(let i=0;i<16;i++){
   const z=-193.03+i*1.28,x=-103.38+1.29*sin(i*2.33);
   if(i===3||i===8||i===7||i===12)continue;
   leaves(x,.45+.29*sin(i*.49),z,1.23+.51*rand(),14,.61+rand()*.24,.016)
  }
  seed=keep
 }
 for(let j=0;j<4;j++){
  const z=-205.5-j*6;
  quad(grass,[-97,.02,z],[-97,.02,z-6],[-111,1.35,z-6],[-111,1.35,z],0x8a964c,1.4,3.5)
 }
 {
  const keep=seed;
  for(const [x,z,h] of [[-114,-189,18],[-116,-175,17],[-109,-192,13.8],[-109,-182,13],[-103,-204,9.6],[-112,-210,14.3],[-110,-223,16.6],[-121,-213,17.7]])tree(x,z,h,true,true);
  seed=keep
 }
 // The east verge carries bins along the curb outside the walking path.
 function wheelBin(z,blue){
  const x=-92.23-(z+130.38)*.02121+5.19+.174*sin(z*4);
  const shade=blue?0x2549a7:0x35463c,lid=blue?0x304fa1:0x39463e;
  const lift=z>-246.35&&z<-243?.149:.032;
  box(x,lift,z,.587,.966-lift,.524,shade,plain);
  box(x,.931,z,.696,.077,.601,lid);
  for(let d of [-1,1]){
   box(x-.172,lift+.004,z+d*.261,.067,.936-lift,.026,lid);
   box(x+.179,lift+.004,z+d*.261,.061,.936-lift,.026,lid);
   box(x+.281,.858,z+d*.226,.113,.133,.071,lid)
  }
  tube([x+.317,.921,z-.295],[x+.317,.921,z+.295],.029,.029,0x1c2322,plain,5);
  box(x+.072,1.008,z,.48,.04,.41,shade);
  for(let d of [-1,1]){
   tube([x+.216,lift+.108,z+d*.237],[x+.216,lift+.108,z+d*.314],.118,.118,0x262426,plain,8);
   box(x-.302,.151,z+d*.146,.029,.61,.044,lid)
  }
  box(x-.318,.794,z,.018,.085,.156,0x98988c);
  box(x-.318,.51,z,.018,.129,.109,blue?0x718eac:0x838b75);
  for(let k=0;k<3;k++)box(x-.319,.441-.023*k,z,.02,.009,.174,0xc2bcb0);
  deck(ao,x,z,1.58,1.29,lift+.019,0)
 }
 for(let [i,z] of [-202.5,-203.42,-211.18,-212.31,-244.95,-245.92,-246.98,-248.01,-249.04,-250.12,-251.82,-272.28,-273.18,-274.49,-275.43].entries())wheelBin(z,[0,2,4,5,10,11,12,14].includes(i));
 // Coarse, staggered masonry blocks behind the narrow sidewalk.
 for(let i=0;i<3;i++)for(let j=0;j<25;j++){
  const z=-246.77-.81*j+.26*(i%2);
  if(abs(z+258.3)<1.08||z< -265.14)continue;
  box(-80.6,.02+.231*i,z,.35,.221,.79,[0xe3cfb5,0xe8d4b9,0xd8c3ac,0xdbc4aa][(j*3+i)%4],cement,0,1.3);
  if(i===2)box(-80.6,.702,z,.45,.071,.803,0xe5dac3,cement,0,1.24)
 }
 for(let z of [-246.66,-264.91])box(-80.6,.02,z,.5,1.11,.48,0xc3ac84,cement,0,1.42);
 car(-86.55,-259.19,PI,2,.062);
 strip(asphalt,[-85.24,-244.67],[-65.31,-244.67],3.43,0,.146,0xe2dbd1,4.4);
 car(-75.92,-244.67,PI/2,0,.153);
 {
  const keep=seed;
  tree(-77.52,-252.57,9.78,true,true);
  tree(-78.76,-264.68,7.52,true,true);
  tree(-99.37,-250.52,7.13,true,true);
  for(let i=0;i<15;i++){
   const x=-103.06+1.8*sin(i*2.4),y=.1+(-97-x)*.163;
   leaves(x,y+.41,-243.72-.89*i,1.73+rand()*.42,19,.72,y)
  }
  seed=keep
 }

 // 641 Pickens. Continue the sloping parking apron to the sidewalk.
 for(let k=0;k<6;k++)deck(asphalt,-67.95,-190.35-k*1.65,24.5,1.66,.099,0xe3dfd4,0,4);
 for(let [z,l] of [[-196.62,5.23],[-186.51,6.33]]){
  const x=-82.08-(z+186.51)*.02121;
  deck(mulch,x,z,2.21,l-2.52,.138,0xe2cdaa,0,1.73);
  for(let dir of [-1,1]){
   box(x+1.175*dir,.02,z,.145,.134,l-2.52,0xc6bcae,cement,0,1.67);
   let a=z+(l/2-1.26)*dir;
   for(let j=0;j<12;j++){
    let p=(i,r,y)=>[x+cos(i*PI/12)*r,y,a+sin(i*PI/12)*r*dir];
    quad(mulch,p(j,1.11,.138),p(j+1,1.11,.138),p(j+1,0,.138),p(j,0,.138),0xe2cdaa,.26,1);
    quad(cement,p(j,1.11,.154),p(j+1,1.11,.154),p(j+1,1.25,.154),p(j,1.25,.154),0xbfb8ad,.38,.15);
    quad(cement,p(j,1.25,.025),p(j+1,1.25,.025),p(j+1,1.25,.154),p(j,1.25,.154),0xada698,.38,.15)
   }
  }
  deck(ao,x,z,2.35,3.91,.143,0)
 }
 {const keep=seed;tree(-84.79,-196.64,6.25,true,true);tree(-84.76,-186.03,13.74,true,true);seed=keep}
 for(let j=0;j<3;j++)box(-69,.09+j*.155,-199.53-j*.09,19.43,.15,.39,0xb39a86,brick,0,1.84);
 for(let z of [-197.3,-195.1])deck(asphalt,-80.73,z,1.68,2.21,.102,0xe2ded2,0,1.5);
 strip(asphalt,[-86.5,-191.94],[-79.95,-191.94],4.32,0,.133,0xe3dfd4,4);
 for(let side of [-1,1]){
  const z=-191.94+2.16*side;
  quad(asphalt,[-86.5,.133,z],[-86.5,.133,z+1.12*side],[-85.22,.133,z],[-85.22,.133,z],0xe0dacf)
 }
 for(let j=0;j<7;j++){
  const x=-78.54+j*2.82;
  deck(paint,x,-196.57,.083,4.95,.116,0xece5d8);
  if(j!==3&&j!==6)car(x+1.39,-196.62,j%2?PI:0,[0,1,0,2,3,4][j],.129)
 }
 // Planted grade on the Patterson Hall side, with the curb kept clear.
 for(let i=0;i<8;i++){
  const z=-234.8-2.95*i;
  quad(grass,[-97,.093,z],[-97,.093,z-2.95],[-106.18,1.59,z-2.95],[-106.18,1.59,z],0x8fa558,1.08,2.44);
  quad(mulch,[-106.18,1.59,z],[-106.18,1.59,z-2.95],[-106.18,0,z-2.95],[-106.18,0,z],0x6b633c);
  for(let j=0;j<3;j++)shrubSites.push({x:-104+.14*sin(i*4+j),y:level(-104,z-j)+1.06,z:z-j,width:1.51,height:.62+.27*sin(i*3+j),gain:.95,style:i%3,angle:j*2.51})
 }
 for(const z of [-234.8,-258.4])quad(grass,[-97,.093,z],[-106.18,1.59,z],[-106.18,0,z],[-97,0,z],0x849858,2,1);
 // Service units, panel joints and projecting corner light on Patterson Hall.
 foundation=level(-106,-254.67);
 for(let i=0;i<4;i++){
  const z=-245.26-i*2.11;
  box(-107.34,.13,z,1.24,1.96,1.42,0xbcbcb0,metal);
  box(-106.706,.32,z,.048,1.42,1.19,0x525756,plain);
  for(let k=0;k<8;k++)box(-106.654,.384+k*.179,z,.052,.055,1.21,0xa6aaa5,plain)
 }
 for(let y=2.28;y<21;y+=2.2){
  box(-108.06,y,-244,.031,.038,19.14,0x8b8680);
  box(-102.036,y,-263.58,.032,.043,8.5,0x958e82)
 }
 for(let j=0;j<4;j++){
  let y=7.15+j*3.65;
  box(-101.93,y,-260.44,.15,3.22,2.61,0x637680,glass);
  for(let q of [-1.28,0,1.28])box(-101.83,y,-260.44+q,.16,3.32,.085,marble);
  box(-101.55,y-.14,-260.44,1.12,.17,2.92,0xf4f1df);
  for(let z=-261.81;z< -259;z+=.143)box(-101.02,y,z,.034,.732,.034,0xbebfba,metal);
  box(-101.02,y+.719,-260.44,.06,.049,2.88,marble)
 }
 foundation=null;
 for(let i=0;i<6;i++)deck(pave,-102.94,-269.1-1.69*i,13.57,1.696,.154,0xede6dc,0,3.3);
 car(-102.66,-271.64,PI/2,1,.174);
 car(-102.66,-274.85,PI/2,0,.174);
 // Repaired joints crossing the pale concrete, curb inlet and iron lid.
 for(let [x,z,t,len] of [[-89.09,-254.92,-.348,7.38],[-92.02,-263.04,-.186,3.66]]){
  const point=(j,side)=>{
   const d=len*(j/39-.5);
   const f=side*(.184+.042*sin(j*2.8)+.041*sin(j*.37))+.031*cos(j*1.1)+.083*sin(j*.31);
   return [x+d*cos(t)+f*sin(t),.064,z-d*sin(t)+f*cos(t)]
  };
  for(let j=0;j<39;j++)quad(asphalt,point(j,-1),point(j,1),point(j+1,1),point(j+1,-1),0xcec8c1)
 }
 box(-94.67,.046,-259.25,.257,.109,2.13,0x353330);
 tube([-95.37,.113,-258.68],[-95.37,.137,-258.68],.31,.31,0x5b493c,metal,14);
 for(let j=0;j<14;j++){
  let v=i=>[-95.37+.31*cos(i*PI/7),.138,-258.68+.31*sin(i*PI/7)],c=[-95.37,.138,-258.68];
  quad(metal,v(j),v(j+1),c,c,0x69584e)
 }
 tube([-96.37,.018,-245.64],[-96.37,2.54,-245.64],.036,.031,0x84817c,metal);
 box(-96.37,2.02,-245.64,.054,.572,.411,0xa5a499,metal);
 // Saw-cut joints follow the gradient of the light concrete uphill.
 for(let z=-145;z>-378;z-=4.66){
  const x=-92.23-(z+130.38)*.02121;
  const joint=z>-271?.037:.022;
  deck(plain,x,z,9,joint,.053,0x605952,-.0212);
  for(let s of [-1,0,1])deck(plain,x+s*2.29+.0494,z-2.33,joint,4.661,.054,0x70695f,-.0212)
 }
 for(let [x,z] of [[-94,-210],[-93,-217],[-93,-225],[-91,-296],[-91,-303],[-91,-310],[-90,-353],[-90,-360],[-85,-216],[-85,-223],[-83,-280],[-83,-287],[-82,-323],[-82,-331],[-82,-345]])car(-92.23-(z+130.38)*.02121+(x<-88?-3.16:3.16),z,x<-88?.021:PI+.021,z===-345?(rand(),2):floor(rand()*5),.066);
 for(let [name,type,H,p] of geo.buildings){
  let xs=p.map(q=>q[0]),zs=p.map(q=>q[1]),x=min(...xs),X=max(...xs),z=min(...zs),Z=max(...zs),u=(z+Z)*.5,w=Z-z;
  if(x< -80||x> -67||z> -156||z< -300||w<4)continue;
  let h=H||11;
  if(name==='International Friendship Ministries'){
   // A single-storey brick gable with paired vertical windows faces the parking entrance.
   const z0=-183.74;
   foundation=level(x,u);
   for(let side of [-1,1]){
    const edge=z0+side*5.88;
    quad(plain,[x-.49,4.29,edge],[X+.51,4.29,edge],[X+.51,7.74,z0],[x-.49,7.74,z0],0x4b4946,3,2);
    const tip=[x-.018,7.74,z0];
    quad(brick,[x-.018,4.12,edge],[x-.018,4.12,z0],tip,tip,0xcc9481,1.84,1.21);
    tube([x-.5,4.3,edge],[x-.5,7.76,z0],.112,.112,0x53635d,plain,5);
    box(x-.086,1.03,z0+side*1.54,.13,3.79,1.4,0x293338,glass);
    for(let i=1;i<5;i++)box(x-.163,1.03+i*.749,z0+side*1.54,.042,.041,1.4,0x383c3b);
    box(x-.165,1.03,z0+side*1.54,.042,3.79,.044,0x383c3b)
   }
   box(x-.18,-.1,z0,.46,6.83,.64,0xb27659,brick,0,1.87);
   hipRoof(-62.96,-173.64,10.37,9.17,4.32,2.43,0x504c46);
   foundation=null;
   shrubs(x-1,z,x-1,u-2,.82);
   rand(); // Preserve the subsequent residential vehicle sequence.
   continue
  }
  if(u<-245&&u>-282){
   // 679 Pickens looking east. The two houses have a narrow central
   // path, painted shutters and a ridge parallel to the street.
   foundation=level(x,u);
   const warm=u<-266;
   if(!warm){
    hipRoof((x+X)/2,u,X-x,w,h+.13,2.31,0x595859);
    // A return closes the porch against the recessed part of the footprint.
    box(x+1.62,-.12,u,3.44,3.32,2.98,0xe6dfd1);
    box(x-1.09,-.28,u,2.51,.577,3.48,0xbda88b,cement,0,2.1);
    box(x-2.51,-.17,u,.371,.363,2.81,0xe3d1b9,cement,0,1.84);
    box(x+1.59,3.09,u,3.94,.24,w-.34,0xf3e7d6);
    box(x+1.59,h-.1,u+2.08,3.91,.17,9.89,0xd1c5b2)
   }
   if(warm){
    const q=Z+.14;
    const tip=[(x+X)/2,h+2.74,q];
    for(const side of [x-.59,X+.59]){
     quad(plain,[side,h,q+.29],[side,h,z-.16],[(x+X)/2,h+2.74,z-.16],[(x+X)/2,h+2.74,q+.29],0x535458);
     quad(brick,[side,h-.09,q],[(x+X)/2,h-.09,q],tip,tip,0xd7a181,3,1.41);
     tube([side,h,q+.32],[tip[0],tip[1],q+.32],.082,.082,marble,plain,5)
    }
    box(x+4.94,h+.74,u+4.61,.76,2.34,.69,0xba806b,brick,0,1.4);
    box(x+4.94,h+3.04,u+4.61,.89,.143,.81,0xaa7159,brick,0,1.5);
    tube([tip[0],h+.86,q+.02],[tip[0],h+.86,q+.15],.56,.56,marble,plain,18);
    tube([tip[0],h+.86,q+.17],[tip[0],h+.86,q+.21],.43,.43,0x445565,glass,18)
   }
   box(x-.95,3.09,u,2.36,.24,w-.34,0xf3e7d6);
   for(let j of [-1,1])for(let p of [1.67,w/2-.49]){
    box(x-1.91,-.77,u+j*p,.236,3.98,.236,marble);
    box(x-1.91,2.889,u+j*p,.313,.212,.313,0xf4e9df)
   }
   doors(x-.11,u,-PI/2,.4,1.28,2.42);
   foundation=null;
   shrubs(x-1,z,x-1,u-2,.82);rand();
   strip(pave,[x-1,u],[-82.35,u],1.54,0,.14,marble,3);
   if(warm)strip(asphalt,[-84,Z+1.64],[x+9,Z+1.64],2.8,0,.14,0xf1ece5,4);
   continue
  }
  foundation=level(x,u);
  // Close both ends of the roof even when an L-shaped footprint leaves the
  // street-facing porch outside the main wall.
  box(x+1.12,-.52,u,2.73,h+.49,3.18,0xe0d3bf,stucco,0,3.1);
  box(x+1.23,h-.53,u,3.08,.38,w+.63,0xccbaa1,cement,0,2.4);
  for(let j of [-1,1])box((x+X)*.5,h-.18,u+j*(w/2+.54),X-x+1,.2,.15,0xe8dece);
  box((x+X)*.5,h+2.54,u,X-x+1,.11,.23,0x413e3b);
  for(let j=1;j<6;j++){
   const b=1.15-.105*j;
   box(x-.061,h+.38+.17*j,u,.09,.087,b,0x615b52)
  }
  for(let s of [-1,1]){
   let b=u+s*(w/2+.55);
   quad(plain,[x-.48,h,b],[X+.48,h,b],[X+.48,h+2.61,u],[x-.48,h+2.61,u],0x4d4943,3,2);
   for(let X0 of [x,X])quad(stucco,[X0,h,b],[X0,h+2.61,u],[X0,h,u],[X0,h,u],0xe4d5be,2,1);
   tube([x-.485,h,b],[x-.485,h+2.61,u],.094,.094,0xf0e5d6,plain,5)
  }
  // Enclose the recessed gable above the porch.
  box(x+1.61,h-.32,u,3.8,.48,w+.79,0xcabca2,stucco,0,2);
  for(let a of [-1,1]){
   const b=u+a*(w*.5-.34);
   tube([x-.15,.19,b],[x-.15,h-.11,b],.058,.058,0xaca493,metal);
   tube([x-.15,.21,b],[x-.52,.109,b],.058,.061,0xb9b4a6,metal);
   for(let i=1.31;i<h;i+=2.52)box(x-.14,i,b,.161,.054,.148,0x827d71,metal);
   box(x-.17,h-.07,b,.28,.22,.22,0xc6c0b1);
   box(x-1.24,2.88,u+a*(min(8,w)*.5-.06),3.25,.102,.16,0x8e8777);
   box(x-.22,1.97,u+a*1.66,.154,.42,.222,0x343638,metal);
   box(x-.308,2.04,u+a*1.66,.064,.271,.144,0xe9dab8);
   for(let j=0;j<3;j++)box(x-2.48,.16+j*.11,u+a*2.3,.4-j*.062,.111,.4-j*.062,0xede3d2,cement,0,.73)
  }
  for(let z of [u-3.24,u+3.24])tube([x-.28,3.23,z],[x-.28,h-.28,z],.112,.115,marble);
  if(h>6){
   const span=min(8,w)-.21;
   for(let j=0;j<=25;j++){
    let z=u+span*(j/25-.5);
    tube([x-2.66,3.29,z],[x-2.66,4.29,z],.029,.028,marble,plain,4)
   }
   for(let y of [3.39,4.27])box(x-2.66,y,u,.13,.093,span+.1,marble);
   for(let a of [-1,1])box(x-1.44,4.27,u+a*span*.5,2.46,.093,.12,marble)
  }
  box(x-1.2,2.96,u,3.2,.33,min(8,w),0xd9d2bd);
  for(let a of [-2.3,2.3])tube([x-2.48,.16,u+a],[x-2.48,3,u+a],.13,.125,marble);
  doors(x-.28,u,-PI/2,.675,2.35,2.48);
  foundation=null;
  strip(pave,[x,u],[-84-(u+142)*.021,u],2.4,0,.133,0xf3e7d3,3);
  shrubs(x-1,z,x-1,u-2,.82);
  let drive=u+w/2+1.44;
  strip(asphalt,[-84-(drive+142)*.021,drive],[x+7,drive],2.94,0,.13,0xc3bdb2,3);
  let paintID=floor(rand()*5);
  if(u<-245||u>-201)car(x-2.36,drive,PI/2,paintID,.15);
  for(let j=0;j<4;j++)box(x-3.34+j*.414,.134,u,.426,.135*(j+1),3.01,0xcfc2ac,cement,0,2);
  box(x-.87,.14,u,1.51,.53,4.72,0xb09987,brick,0,2);
  for(let side of [-1,1]){
   let v=u+side*1.42;
   tube([x-3.52,.18,v],[x-3.52,1.1,v],.041,.041,rail,metal);
   tube([x-3.52,1.1,v],[x-1.85,1.66,v],.041,.041,rail,metal);
   tube([x-1.85,.51,v],[x-1.85,1.66,v],.041,.041,rail,metal);
   let a=u+2.36*side,b=u+side*(w*.5-.91);
   for(let v of [a,b])quad(brick,[x-4.73,0,v],[x-1,0,v],[x-1,.61,v],[x-4.73,.053,v],0xba9579,1.8,.34);
   quad(grass,[x-4.73,.045,a],[x-1,.61,a],[x-1,.6,b],[x-4.73,.053,b],0x94a971,1.28,1.5);
   for(let v of [a,b])quad(cement,[x-4.73,.071,v-.096],[x-4.73,.071,v+.096],[x-1,.642,v+.096],[x-1,.642,v-.096],0xd1b69c,2,.18);
   wall(brick,x-1,a,x-1,b,.01,.59,0xae8e77,1.8)
  }
 }
 for(let z of [-166,-219,-266,-306,-348,-375]){
  let x=-92-(z+130)*.021;
  strip(pave,[x-5,z],[x-18,z],3.1,0,.125,marble,3);
  shrubs(x-8.8,z-1.94,x-8.8,z-10,.67,1);
  tree(x-10,z+2.9,10+rand()*8,true,true)
 }
 function boneTone(){return 0xded9cf}
 // 726 Pickens, from the west. The gable is the narrow street end
 // of the L-shaped chapel, not the long wall facing uphill.
 foundation=level(-76,-344.22);
 {
  const z=-344.22,front=-76.06,ridge=10.62,whiteGable=new T.Color(0xfffdf5).multiplyScalar(1.82);
  box(-57.43,-1.2,-351.45,11,5.06,26.45,0xa27864,brick,0,2.15);
  hipRoof(-57.43,-351.45,11,26.45,3.85,1.74,0x6a645d);
  box(-68.96,-.53,z,14.17,2.89,6.92,0x967361,brick,0,2.25);
  wall(plain,front-.035,z-3.46,front-.035,z+3.46,-.36,2.72,whiteGable,3,.97);
  const crown=[front-.035,ridge,z];
  quad(plain,[front-.035,2.36,z-3.46],[front-.035,2.36,z+3.46],crown,crown,whiteGable,2.37,3.15);
  for(let s of [-1,1]){
   const edge=z+s*3.79;
   quad(cement,[-76.75,1.88,edge],[-61.56,1.88,edge],[-61.56,ridge+.23,z],[-76.75,ridge+.23,z],0x555861,5,3);
   quad(plain,[-76.76,1.88,edge],[-76.76,ridge+.23,z],[-76.76,ridge+.035,z],[-76.76,1.685,edge],0xe5dcc6);
   for(let i=.125;i<3.46;i+=.29){
    if(abs(i-1.19)<.204||abs(i-2.32)<.194)continue;
    box(front-.087,-.12,z+s*i,.036,ridge-2.385*i,.034,0xc4baa8);
   }
   for(let d of [1.19,2.32]){
    const h=ridge-2.365*d-.89;
    box(front-.12,.48,z+s*d,.082,h,.323,0x263137,glass);
    for(let k=.66;k<h+.24;k+=.54)box(front-.168,k,z+s*d,.025,.021,.31,0x4a4441);
    for(let v of [-1,1])box(front-.147,.4,z+s*d+.18*v,.146,h+.14,.044,0xe9dfcb);
   }
  }
  tube([-64.7,10.61,z],[-64.7,13.2,z],.051,.012,0x746d62,metal);
  doors(-62.98,-356.13,-PI/2);
 }
 foundation=null;
 strip(pave,[-80,-356.13],[-62.95,-356.13],2.38,0,.145,marble,2);
 box(-73.38,.018,-353.94,10.64,.416,.21,0xb48062,brick,0,2);
 // Preserve the planted lengths and the random sequence of the remaining blocks.
 shrubs(-76.79,-347.76,-76.79,-340.46,.58);
 {
  const keep=seed;
  palm(-74.49,-361.41,5.76);
  seed=keep;
  // The upright evergreen to the right of the chapel front.
  const x=-75.62,z=-336.9;
  tube([x,.018,z],[x,9,z],.29,.08,0x675243,bark,9);
  for(let i=0;i<10;i++){
   const scale=1-.064*i;
   for(let j=0;j<5;j++){
    const a=j*1.257+i*.72;
    shrubSites.push({x:x+.8*scale*cos(a),y:level(x,z)+i*.974,z:z+.8*scale*sin(a),width:2.21*scale,height:3.74-.113*i,angle:a,style:1,gain:.56+i*.038})
   }
  }
  deck(ao,x,z,6.1,5.28,.034,0x000000)
 }
 // The apartment footprint sets back by almost six metres between its wings.
 // Recess the entrance in that opening and close the framing on both sides.
 foundation=level(-76,-309.5);
 box(-73.14,-.38,-309.64,6.12,4.24,9.43,0xd0bb9d,stucco,0,3.6);
 box(-76.3,3.73,-309.64,2.47,.33,10.25,0xeadac2,cement,0,2);
 for(const z of [-305.63,-313.46])box(-77.02,-.24,z,.49,4.03,.49,0xe6d8c6,cement,0,1.6);
 for(let j=0;j<6;j++){
  let z=-302-3.59*j;
  if(abs(z+310)<2.05)continue;
  box(-76.33,.68,z,.19,2.04,1.92,0x415162,glass);
  box(-76.46,2.85,z,.41,.18,2.22,0xf2dbae)
 }
 doors(-76.42,-310,-PI/2);
 foundation=null;
 strip(pave,[-76.46,-310],[-81,-310],2.46,0,.141,marble,2);
 shrubs(-77.21,-294,-77.21,-307,.79);
 shrubs(-77.21,-314,-77.21,-327,.72);
 for(let z of [-356,-387]){
  box(-98.34,-.6,z,9.1,4.38,4.97,0xebd6b5,stucco,0,2.75);
  box(-98.08,3.72,z,9.97,.35,5.46,marble,cement,0,2.4);
  doors(-93.67,z,PI/2);
  strip(pave,[-93.9,z],[-91,z],2.31,0,.131,marble,2.4);
  if(z===-356){
   // The entrance arch faces the climb, while the second door addresses the street.
   const u=-96.32,f=z+2.56,limestone=0xf3e8d2;
   box(u,.095,f,2.96,2.03,.21,0x232322);
   box(u,.12,f+.14,2.01,2.26,.085,0x263137,glass);
   box(u,.15,f+.19,.078,2.16,.052,0x988b72,metal);
   for(let side of [-1,1]){
    box(u+side*1.68,.08,f+.17,.51,2.03,.71,limestone,cement,0,1.91);
    box(u+side*1.67,2.04,f+.17,.65,.17,.78,0xfff3dc);
    box(u+side*1.68,.11,f+.17,.68,.28,.77,0xcebea8,cement,0,2)
   }
   for(let i=0;i<18;i++){
    let p=(k,r,d)=>[u+r*cos(k*PI/18),2.09+r*sin(k*PI/18),f+d];
    quad(plain,p(i,1.46,.117),p(i+1,1.46,.117),p(i+1,0,.117),p(i,0,.117),0x251f1c);
    quad(cement,p(i,1.44,.55),p(i+1,1.44,.55),p(i+1,1.78,.55),p(i,1.78,.55),limestone,.19,.18);
    quad(cement,p(i,1.44,.1),p(i+1,1.44,.1),p(i+1,1.44,.55),p(i,1.44,.55),0xb7a891,.22,.32)
   }
   strip(pave,[u,f-.18],[u,f+3.23],2.42,0,.146,marble,2.4)
  }
 }
 strip(pave,[-80,-349.6],[-62.92,-349.6],2.3,0,.129,marble,3);
 shrubs(-63.62,-354.52,-63.62,-344.52,.83);shrubs(-98,-327,-98,-290,.61);
 for(let [x,z] of [[-97,-198],[-96,-208],[-95,-288],[-94,-304],[-92,-347]]){
  // A low planted grade change along the uphill side.
  for(let i=0;i<3;i++){
   let u=x-2-i*.58;
   box(u,.04,z,1.04,.22+i*.19,7.54,0x997660,brick,0,1.8);
   box(u,.25+i*.19,z,1.14,.064,7.58,0xccc2a6,cement,0,1.4)
  }
  shrubs(x-3.3,z-3,x-3.3,z+3,1.33,.9)
 }
 for(let z of [-173,-304,-365]){
  let x=-92.23-(z+130.38)*.02121+8.65;
  box(x,.1,z,.61,.94,.63,0x1c4064);box(x,1.04,z,.7,.1,.72,0x202e38)
 }
 // Cream south-facing residential wing, behind the low chapel courtyard.
 foundation=level(-70,-375);
 box(-70.57,-.58,-375.83,14.32,10.92,9.11,0xffe7c2,stucco,0,3.43);
 hipRoof(-70.57,-375.83,14.41,9.16,10.39,2.08,0x696664);
 box(-70.57,10.06,-375.83,14.98,.42,9.68,0xfaf2e4);
 for(let k=0;k<3;k++){
  let y=1.09+3.19*k;
  for(let j=0;j<5;j++){
   let x=-76.16+2.816*j;
   box(x,y,-371.27,1.28,1.81,.217,0x415767,glass);
   box(x,y-.089,-371.27,1.57,.126,.286,marble);
   for(let q of [-1,1])box(x+q*.669,y,-371.15,.079,1.85,.129,0xf7ecde);
   box(x,y+.91,-371.15,1.33,.066,.132,marble);
   box(x,y+1.83,-371.27,1.56,.159,.237,marble)
  }
  for(let j=0;j<3;j++){
   let z=-378.94+j*3.19;
   box(-77.75,y,z,.159,1.81,1.23,0x435364,glass);
   for(let dy of [0,.88,1.81])box(-77.79,y+dy,z,.133,.087,dy===.88?1.28:1.5,marble);
   for(let q of [-1,1])box(-77.83,y,z+q*.615,.089,1.82,.086,marble)
  }
 }
 foundation=null;
 for(let [x,z] of [[-72.31,-359.32],[-68.45,-360.18]]){
  tube([x,0,z],[x,2.94,z],.048,.036,0x594c41);
  tube([x,2.13,z],[x,2.92,z],1.68,.079,0xb52f2c,plain,8);
  tube([x,2,z],[x,2.15,z],1.68,1.68,0x952520,plain,8);
  tube([x,.74,z],[x,.818,z],.68,.68,0x615041,plain,12)
 }
 box(-77.94,.03,-361.2,.28,.62,7.57,0xd09b77,brick,0,2.1);
 iron(-77.94,-357.44,-77.94,-364.93,.71,.66);
 parking(-64,-388.6,24,16,false);
 strip(asphalt,[-80,-385],[-72,-385],4.94,0,.141,0xc5b7a2,3);
 shrubs(-74,-390,-74,-395);
 // Greene: the open street becomes a brick-edged pedestrian precinct.
 function greeneCenter(){
  // May 2012, looking west at 1513 Greene. Side parking and meters.
  for(let i=0;i<11;i++){
   let x=-149.33-i*6.63,z=-424.25+(x+94.25)*.032;
   deck(asphalt,x,z,6.66,10.93,.155,0xf5f2ef,-.032,6);
   if(i<9)for(let q of [-.144,.144])deck(paint,x,z+q,6.65,.094,.174,0xe7c273,-.032);
   if(i>=9)continue;
   if(i===2){
    const blue=car(x+1.83,z-4.17,-PI/2,0,.178);
    blue.children[1].traverse(q=>{
     if(!q.isMesh)return;
     q.material=q.material.clone();q.material.color.set(0xaacbe2);reflection(q.material,true)
    })
   }else if(i!==5&&i!==1)car(x,z-4.17,-PI/2,[0,1,0,2,1,2,3,4,0][i],.178);
   if(i!==8)car(x,z+4,PI/2,[0,0,4,0,0,1,2,0,1][i],.178);
   for(let side of [1,-1]){
    strip(paint,[x+3.32,z+.107+side*(i===0?3.73:3.11)],[x-3.32,z-.107+side*3.11],.098,0,.18,0xeeeae7);
    deck(paint,x-3.29+(i===1&&side===-1?1.71:0),z-.105+side*4.23,.081,2.19,.181,0xece8df,-.032);
    if(i%2===1){
     const px=x-3.01,pz=z-.094+side*5.75;
     tube([px,.085,pz],[px,1.11,pz],.031,.029,0x8a887e,metal);
     box(px,1.04,pz,.167,.207,.133,0x39597c,metal);
     tube([px,1.24,pz-.066],[px,1.24,pz+.066],.084,.084,0x2f557d,metal,10);
     box(px,1.17,pz-side*.072,.124,.062,.02,0x243237)
    }
   }
  }
  // The north boundary is silver chain link. Mipmaps fade the fine wire in the distance.
  const meshTile=document.createElement('canvas');meshTile.width=meshTile.height=128;
  const ink=meshTile.getContext('2d');
  for(const dir of [-1,1])for(const dy of [-128,0,128]){
   ink.beginPath();ink.moveTo(0,dy);ink.lineTo(128,dy+dir*128);
   ink.strokeStyle='#626362';ink.lineWidth=7;ink.stroke();
   ink.strokeStyle='#e4e3dd';ink.lineWidth=3.5;ink.stroke()
  }
  const fenceTex=new T.CanvasTexture(meshTile);
  fenceTex.wrapS=fenceTex.wrapT=T.RepeatWrapping;fenceTex.colorSpace=T.SRGBColorSpace;fenceTex.anisotropy=4;
  const wire=mat(null,0xffffff,{map:fenceTex,metalness:.3,roughness:.56,alphaTest:.26});
  for(let i=0;i<=25;i++){
   const x=-136-i*76/25,z=-434.45-.142*i;
   tube([x,.052,z],[x,1.79,z],.034,.033,0x9c9c98,metal,6);
   if(i<25){
    wall(wire,x,z,x-76/25,z-.142,.16,1.52,0xffffff,.127,.88);
    for(const h of [.18,1.69])tube([x,h,z],[x-76/25,h,z-.142],.022,.022,0xaeaeaa,metal,6);
    box(x,.128,z,.13,.054,.59,0x756651,metal)
   }
  }
  iron(-155,-416.72,-205,-418.35,1.19);
  for(const x of [-156,-201]){
   let z=-433.2+(x+156)*.032;
   tube([x,.01,z],[x+.49,9.86,z],.127,.092,0x655139,bark,10);
   tube([x+.085,.016,z+.11],[x+.57,9.86,z+.11],.014,.013,0x969693,metal,6)
  }
  cable([-155.51,9.67,-433.2],[-200.51,9.67,-434.64],.64,.019);
  // May 2012 view through the mesh. The permanent facade and parking apron
  // are reproduced without the temporary scaffolding on the roof.
  deck(asphalt,-155.5,-444.02,39,16.84,.079,0xf9f2eb,0,5);
  for(let i=0;i<13;i++){
   const x=-136.85-3.02*i,z=-432.83-.133*i;
   deck(slab,x,z,3.02,3.43,.129,0xdedcd7,-.044,2.65);
   deck(plain,x-1.51,z-.067,.017,3.41,.134,0x8d8278,-.044);
   deck(concrete,x,z+1.64,3.01,.19,.137,0xe8dabb,-.044,2.46)
  }
  for(let j=0;j<13;j++)deck(paint,-174.43+2.93*j,-445.82,.07,5.37,.089,0xe0d9c5);
  for(let [x,id] of [[-172.96,1],[-170,4],[-167.08,4],[-164.15,3],[-161.22,4],[-155.37,2],[-152.44,3]])car(x,-445.82,PI,id,.096);
  for(let x of [-181,-199,-207])car(x,-440,PI,abs(x)%5,.068);
  for(const [x,z,c] of [[-144.91,-445.63,0x74af93],[-219.88,-435.58,0x724637]]){
   const bin=place('dumpster',x,z,0,x>-150?[4.7,1.46,1.61]:[1.75,1.27,1.29],.112);
   bin.traverse(q=>{if(q.isMesh){q.material=q.material.clone();q.material.color.set(c).multiplyScalar(x>-150?3.25:2.1)}})
  }
  for(let j=shrubSites.length-1;j>=0;j--){
   const {x,z}=shrubSites[j];
   if(x>-175&&x< -136&&z<-434&&z>-453)shrubSites.splice(j,1)
  }
  // Petigru's raised centre bay and inset service entrance.
  const pc=-153.27;
  const sandstone=(x,y,z,w,h,d,color=0xe5b98e)=>box(pc+x,y,z,w,h,d,color,stucco,0,3.25);
  sandstone(0,.03,-452.08,8.28,12.34,.48);
  for(const x of [-3.87,-1.91,1.91,3.87]){
   sandstone(x,.14,-451.72,.57,7.97,.34);
   for(const [y,h,l] of [[.14,.79,.61],[7.83,.22,.54],[8.05,.21,.73]])sandstone(x,y,-451.72,.72,h,l,0xe0b48e)
  }
  for(const [y,h,d] of [[.91,.25,.88],[8.66,.12,.97],[8.78,.42,1.21],[9.20,.13,1.37],[12.18,.25,1.11]])sandstone(0,y,-452.02,8.66,h,d);
  for(const x of [-2.81,2.81]){
   tube([pc+x,10.69,-451.84],[pc+x,10.69,-451.75],.52,.52,0xdbaf8c,plain,26);
   tube([pc+x,10.69,-451.73],[pc+x,10.69,-451.71],.48,.48,0xeabc9b,plain,26);
   box(pc+x,3.14,-451.47,.29,.6,.22,0x514939,metal);
   box(pc+x,3.18,-451.3,.205,.46,.16,0xf9ebcf)
  }
  for(const [y,h] of [[5.07,1.92],[9.93,1.54]]){
   sandstone(0,y-.12,-451.81,1.79,h+.24,.36,0xf4eee3);
   box(pc,y,-451.58,1.45,h,.12,0x273a44,glass);
   for(const a of [-.23,.23])box(pc+a,y,-451.49,.058,h,.046,0xf5f1e9)
  }
  sandstone(0,.75,-451.62,2.15,2.97,.62,0xf5e9d7);
  box(pc,.9,-451.285,1.71,2.53,.079,0x5e4738);
  for(const side of [-1,1]){
   const dx=side*.392;
   box(pc+dx,.915,-451.223,.75,2.41,.051,0x85604b);
   for(const [y,h] of [[1.08,.79],[2.05,1.08]]){
    box(pc+dx,y,-451.185,.61,h,.044,0x58412e);
    box(pc+dx,y+.03,-451.158,.55,h-.06,.04,0x76563f)
   }
   box(pc+.103*side,1.96,-451.12,.043,.32,.063,0xd3b579,metal);
   for(let j=0;j<3;j++)sandstone(side*(.89+.064*j),.92,-451.289,.047,2.53,.09,0xfff2e1)
  }
  sandstone(0,3.41,-451.44,2.25,.16,.78,0xfae9cd);
  sandstone(0,3.77,-451.39,2.48,.17,.88,0xf2dfc8);
  for(let k=0;k<5;k++)box(pc,.118,-451.04+k*.33,2.26,.154*(5-k),.35,0xb1a99b,cement,0,1.94);
  // The historical central pier stays clear of both mirrors at full travel.
  pier(-237,-427.43,.91,3.38);
  for(const [y,h,w] of [[.12,.5,.97],[.62,.13,1.01],[3.64,.16,1.26]])box(-237,y,-427.43,w,h,w,0xe6d6c1,cement,0,2.8);
  for(let k=0;k<4;k++){
   const face=j=>[-237+.62*sin(j*PI/2+PI*.25),3.8,-427.43+.62*cos(j*PI/2+PI*.25)];
   quad(plain,face(k),face(k+1),[-237,4.04,-427.43],[-237,4.04,-427.43],0xe1d6c1)
  }
  // View through the left-hand driveway at 1503 Greene.
  deck(asphalt,-222,-404.5,26,21,.114,0xf7f7f7,0,5);
  strip(asphalt,[-216.23,-424.6],[-217.8,-413.4],6.4,0,.185,0xeeeeee,5);
  for(let side of [-1,1]){
   const x=-216.23+side*3.14;
   strip(paint,[x,-424.6],[x-1.56,-413.4],.104,0,.196,0xe9e9e9);
  }
  // The drive only cuts through the kerb. The turning wheels wear two arcs.
  const arc=(j,r)=>[-210.77-r*sin(j*PI/42),.201,-420.57-r*cos(j*PI/42)];
  for(let i=0;i<21;i++)for(const r of [4.92,6.64])
   quad(asphalt,arc(i,r),arc(i,r+.12),arc(i+1,r+.12),arc(i+1,r),i<3||i>17?0xe6e3df:0xdedbd8);
  box(-228.66,.14,-415.63,11.91,.98,.48,0xc79e89,brick,0,2.43);
  box(-228.66,1.12,-415.63,12.03,.083,.53,0xb8aa8f,cement,0,1.8);
  for(const x of [-232.13,-228.79,-225.45])hedge(x,-414.82,0,[3.43,1.19,1.14],.13);
  const yardSeed=seed;
  tree(-226.12,-413.12,12.14,true,true);
  tree(-163.4,-438.87,19.7,true,true);
  for(const x of [-143,-163.4]){
   deck(mulch,x,-449.48,4.69,2.22,.138,0xb59b82,0,2.21);
   deck(ao,x,-449.48,4.69,2.21,.146,0x26231c)
  }
  seed=yardSeed;
  // The last parking space ends before the mouth of the driveway.
  for(let i=0;i<5;i++)deck(asphalt,-219.7-i*1.28,-428.16,1.32,10.82,.152,0xf5f2ef,-.032,6);
  for(let i=0;i<7;i++){
   const x=-230.5+i*3;
   deck(paint,x,-398.5,.072,5.3,.122,0xe8e6dd);
   if(i!==2&&i<6)car(x+1.54,-398.5,PI,[1,2,0,3,0,1][i],.123)
  }
  const bars=new T.BoxGeometry(1,1,1),gateIron=new T.MeshStandardMaterial({color:0x2a2b29,metalness:.45,roughness:.42});
  for(const [z,signZ] of [[-432.59,1],[-424.01,-1]]){
   const w=abs(z+427.43)-.58,n=Math.ceil(w/.138);
   const gate=new T.InstancedMesh(bars,gateIron,n+4);
   let i=0;
   const rail=(h,u,a,b,c)=>gate.setMatrixAt(i++,new T.Matrix4().makeScale(a,b,c).setPosition(0,h,signZ*u));
   for(let k=0;k<=n;k++)rail(1,k*w/n,k%8?.031:.057,1.71,k%8?.031:.057);
   for(const h of [.34,1.53,1.77])rail(h,w/2,.046,.05,w);
   gate.position.set(-237,level(-237,z),z);gate.userData.swing=-signZ;
   gate.castShadow=true;gate.receiveShadow=true;scene.add(gate);greeneGate.push(gate)
  }
  lamp(-226.73,-434.75);
  deck(plazaBrick,-222.3,-438.97,14.5,10.12,.141,0xeaeaea,0,3.24);
  wall(wire,-226.6,-439.07,-226.6,-452.93,1.68,2.02,0xd5d4cd,.114);
  box(-226.76,.08,-446, .46,1.65,13.86,0xc0967f,brick,0,2.2);
  for(let j=0;j<=5;j++)tube([-226.6,1.58,-439.07-2.77*j],[-226.6,3.69,-439.07-2.77*j],.035,.033,0x9d9b91,metal);
  for(const z of [-433.18,-423.51])hedge(-234.83,z,0,[2.41,.84,1.52],.156);
  for(const x of [-225.2,-227.6])deck(paint,x,-428.09,.126,10.15,.171,0xe3e1dc,-.032);
  for(let x=-226;x>-541;x-=4){
   for(let s of [1,-1]){
    let z=-429+(x+455)*.003+s*7.34;
    if(s<0||x>-406)deck(plazaBrick,x,z,4,3.64,.137,0xf8f8f8,0,3.24);
    else if(x>-518)deck(grass,x,z,4,3.64,.138,0x85a86e,0,4);
    else deck(slab,x,z,4,3.64,.137,0xe2e2e2,0,2.63);
    deck(cement,x,z-s*1.79,4,.26,.168,x< -399&&s>0?0xe2c377:marble,0,1.5);
    if(s<0&&abs(x+360)>4&&abs(x+486)>5&&x!==-526){
     box(x,.1,z-2.14,4,1.27,.39,0xbda090,brick,0,1.97);
     box(x,1.37,z-2.14,4,.11,.51,0xbab39e,cement,0,1)
    }
   }
  }
  for(let j=0;j<14;j++){
   let x=-244-j*18.8;
   for(let s of [1,-1]){
    deck(plain,x,-429+s*4.95,13,.074,.073,0x93867b);
    deck(plain,x,-429+s*4.9,.77,.27,.077,0x4a423e);
    for(let k=0;k<6;k++)deck(plain,x-.3+k*.11,-429+s*4.9,.024,.23,.081,0x8f887a)
   }
  }
  for(let x of [-236,-253,-268,-287,-308,-326,-348,-372,-391,-405,-427,-444,-462,-479,-497,-517,-530]){
   tree(x,-442+rand()*1.83,13+rand()*8,true,true);
   pier(x,-438.25,.54,1.21);
   if(abs(x+360)>8)shrubs(x,-440,x-8,-440,.81,1.08)
  }
  // Set each entry on its own wall, including the deeply recessed quadrangle.
  for(let [x,face] of [[-281,-446.56],[-313.5,-460],[-345,-446.48],[-368,-448.59],[-414,-446.12],[-460,-448.59],[-504,-452.77]]){
   box(x,-.24,face+.41,4.84,3.98,1.45,0xd3bda4,cement,0,2.27);
   box(x,3.69,face+1.18,5.63,.45,2.76,0xe9dfce,cement,0,2.2);
   for(const side of [-1,1])tube([x+side*2,.02,face+2],[x+side*2,3.69,face+2],.18,.157,0xd6cbb8,cement,9);
   doors(x,face+1.16,0);strip(plazaBrick,[x,face+.8],[x,-438],2.9,0,.148,0xeaeaea,3.24)
  }
  for(let x of [-270,-279,-313,-342,-380,-399]){
   lamp(x,-418.1);
   place('park-bench',x-2,-417.8,0,1,.174)
  }
  // 1419 Greene. The raised planters sit between the walk and wall.
  for(const x of [-368,-383]){
   box(x,.11,-438.06,9.4,.47,1.04,0xb09784,brick,0,2.22);
   for(const sign of [-1,1])box(x+sign*4.61,.54,-438.06,.18,.068,1.061,0xd6ac82,brick,0,2.2);
   box(x,.54,-437.58,9.4,.064,.139,0xcfad92,brick,0,2.2);
   deck(mulch,x,-438.06,9.12,.91,.59,0xbbb4ab,0,2.45);
   hedge(x,-438.14,0,[3.88,.59,.54],.59)
  }
  for(let s of [-1,1]){
   const z=-429.1+s*5.4;
   pier(-394.5,z,.79,3.25);
   tube([-394.5,3.48,z],[-394.5,3.83,z],.185,.309,marble,plain,10);
   tube([-394.5,3.83,z],[-394.5,3.96,z],.309,.059,marble,plain,10)
  }
  pier(-394.5,-427.96,.73,3.11);
  // Russell House in August 2007. A deep, shaded two-storey base and a
  // projecting pale top floor, divided into banks of recessed strip windows.
  for(let i=0;i<35;i++)for(let j=0;j<6;j++){
   deck(plazaBrick,-393+4*i,-419.68+3.52*j,4,3.52,.159,0xf8f8f8,0,3.24)
  }
  for(let j=shrubSites.length-1;j>=0;j--){
   const {x,z}=shrubSites[j];
   if(x< -257&&x> -395&&z>-421.63&&z< -400.27)shrubSites.splice(j,1)
  }
  const front=-408.5,back=-406.98;
  const stone=(x,y,z,w,h,l,col=0xfdfdfd)=>box(x,y,z,w,h,l,col,limestone,0,2.8);
  box(-285.78,.09,back+4,24.96,4.77,8,0x373737,plain);
  // The east end of the lower lobby is screened by a brick seat wall and shrubs.
  box(-280.26,.146,-409.48,14.32,.95,1.38,0xac8d7d,brick,0,2.3);
  deck(mulch,-280.26,-409.48,14.13,1.2,1.11,0x9d8065,0,1.4);
  hedge(-280.26,-409.47,0,[6.9,.59,.91],1.12);
  tube([-273.18,1.27,-410.21],[-287.49,1.27,-410.21],.026,.026,0xc8c3b4,metal,6);
  for(let i=0;i<7;i++)tube([-273.18-i*2.385,1.1,-410.21],[-273.18-i*2.385,1.27,-410.21],.017,.017,0x979993,metal,6);
  // Five narrow lobby bays under four groups of strip windows. The full
  // vestibule is recessed from both side returns of the west facade.
  for(let j=0;j<5;j++){
   const x=-298.05+(j+.5)*4.93;
   wall(glass,x+2.423,back-.025,x-2.423,back-.025,.31,4.47,0x172228);
   for(const d of [-2.421,-1.21,0,1.21,2.421])box(x+d,.26,back-.1,.063,4.54,.116,0x3d3c33,metal);
   for(const h of [3.06,3.44,4.65])box(x,h,back-.11,4.91,.113,.17,0x38362d,metal)
  }
  for(let j=0;j<=5;j++)stone(-298.05+j*4.93,.12,back-.46,.37,4.63,.53,0xe8e8e8);
  stone(-285.71,4.7,front+4.49,26.18,.72,8.98);
  stone(-285.71,7.23,front+4.49,26.18,1.29,8.98);
  stone(-285.71,5.38,front+4.57,26.12,1.89,8.28);
  for(let j=0;j<4;j++){
   const x=-298.27+(j+.5)*5.77;
   wall(glass,x+2.742,front+.207,x-2.742,front+.207,5.42,1.81,0x2e3944);
   for(let k=-2;k<=2;k++)box(x+1.35*k,5.42,front+.166,.062,1.81,.09,0x353531,metal);
   for(let y of [5.42,7.16])box(x,y,front+.172,5.49,.07,.112,0x403e37,metal);
   stone(x-2.885,5.42,front+.26,.30,1.81,.52)
  }
  stone(-298.53,5.42,front+.28,.54,1.81,.56);
  stone(-273.97,5.42,front+.28,2.73,1.81,.56);
  for(const x of [-298.53,-272.91])stone(x,.13,front+1.28,.57,4.58,2.56);
  // The 199-degree view shows a short return, then full-height glass.
  stone(-301.83,3.81,-407.63,6.12,4.29,4.13);
  stone(-301.95,3.72,-408.31,5.76,.14,3.02,0xdcdcdc);
  box(-301.78,3.58,-409.71,5.61,.15,.121,0x49423c,metal);
  box(-301.83,.16,-407.72,6.04,3.66,.17,0x2b3131,glass);
  for(let i=0;i<6;i++)box(-304.68+1.14*i,.16,-407.847,.079,3.66,.087,0x3d3c37,metal);
  box(-301.83,2.76,-407.847,6.01,.114,.115,0x3d3c37,metal);
  stone(-299.49,.152,-408.17,1.48,4.16,2.99);
  stone(-304.65,.152,-410.27,.68,8.16,6.73);
  for(let x of [-301.04,-302.06,-303.08]){
   box(x,.19,-407.91,.069,2.54,.113,0x343834,metal);
   box(x,.19,-407.98,.067,.14,.121,0x9fa195,metal)
  }
  for(const x of [-301.91,-302.21])box(x,.98,-408.03,.047,.63,.081,0xc8c7ba,metal);
  // Tall glass follows the footprint setback on its two short edges.
  wall(glass,-304.99,-411.05,-310.27,-414.36,.21,8.04,0x19212a);
  for(let k=0;k<4;k++)box(-305.02-k*1.76,.154,-411.1-k*1.103,.106,8.19,.174,0x464641,metal);
  for(const x of [-310.24,-320.11])stone(x,.152,-412.1,.72,7.56,4.5);
  for(const x of [-310.24,-320.11])stone(x,.152,-414.46,.47,7.54,.52);
  wall(glass,-310.41,-414.36,-320.1,-414.36,.21,7.49,0x19212a);
  for(let k=0;k<6;k++)box(-310.37-k*1.9,.154,-414.45,.106,7.65,.174,0x464641,metal);
  box(-315.3,3.49,-414.44,9.57,.15,.191,0x464641,metal);
  // Pale sloping fascia and soffit return into the entrance.
  quad(limestone,[-304.28,8.24,-412.55],[-309.71,7.64,-415.86],[-309.71,8.91,-415.86],[-304.28,8.96,-412.55],0xeeeeee,2.27,.48,.84);
  quad(limestone,[-304.28,8.96,-412.55],[-309.71,8.91,-415.86],[-309.71,8.91,-406.98],[-304.28,8.96,-406.98],0xebebeb,2.27,2.78);
  stone(-307.49,8.24,-409.84,5.75,.31,6.61);
  quad(limestone,[-304.28,8.18,-406.98],[-304.28,8.18,-412.55],[-304.28,8.96,-412.55],[-304.28,8.96,-406.98],0xe6e6e6,1.99,.27);
  quad(limestone,[-309.71,7.64,-415.86],[-320.86,7.64,-415.86],[-320.86,8.47,-415.86],[-309.71,8.91,-415.86],0xeeeeee,3.96,.51,.84);
  for(const [x,h] of [[-309.71,8.91],[-320.86,8.47]])
   quad(limestone,[x,7.64,-409.22],[x,7.64,-415.86],[x,h,-415.86],[x,h,-409.22],0xededed,2.37,.61);
  quad(limestone,[-309.71,8.91,-415.86],[-320.86,8.47,-415.86],[-320.86,8.47,-409.22],[-309.71,8.91,-409.22],0xdedede,3.96,2.37);
  stone(-315.285,7.6,-412.52,11.14,.12,6.69);
  box(-316.16,.157,-415.97,5.79,.22,1.44,0xb39981,brick,0,1.16);
  deck(mulch,-316.16,-415.97,5.58,1.31,.385,0xb59177,0,1.06);
  hedge(-316.16,-415.97,0,[2.65,.51,1.1],.38);
  const enter=-291.11;
  for(const side of [-1,1]){
   stone(enter+side*1.47,.157,-409.38,.74,3.38,.84);
   box(enter+side*.956,.154,-408.842,.068,2.67,.196,0x433e37,metal);
   box(enter+side*.47,.169,-408.855,.91,2.41,.099,0x172023,metal);
   box(enter+side*.47,.369,-408.919,.79,2.07,.066,0x1f2b31,glass);
   for(const y of [.26,1.12,2.44])box(enter+side*.47,y,-408.963,.91,.076,.064,0x756d5a,metal);
   box(enter+side*.089,1.03,-409.05,.046,.54,.094,0xc1b693,metal);
   box(enter+side*1.86,.15,-409.63,.087,3.81,.106,0x4d483c,metal);
   box(enter+side*2.13,.16,-409.15,.345,1.47,.31,0xdfd7cb,cement,0,1.22);
   box(enter+side*2.13,1.63,-409.15,.231,.39,.22,0xffe9c7,light)
  }
  for(const y of [2.58,3.48])box(enter,y,-409.83,3.85,.097,.127,0x31332f,metal);
  for(const side of [-1,1])box(enter+side*1.86,2.57,-409.85,.097,1.44,.126,0x292b2c,metal);
  box(enter,2.57,-409.51,3.47,.16,1.57,0x373631,metal);
  box(enter,2.67,-409.72,3.54,.81,.26,0xede2ce,cement,0,2.47);
  sign('RUSSELL HOUSE',enter,3.07,-409.867,3.03,.53,PI,'#d6cab4','#473d2f','Georgia');
  for(let i=0;i<14;i++){
   const arch=(k,h)=>[enter+1.13*(k/7-1),h??2.34+.19*sin(PI*k/14),-409.9];
   quad(metal,arch(i),arch(i+1),arch(i+1,2.66),arch(i,2.66),0x514b41);
   tube(arch(i),arch(i+1),.039,.039,0x413f38,metal,6)
  }
  for(const x of [-277.31,-286.42]){
   box(x,.15,-411.83,.31,1.47,.31,0xcbc0ae,cement,0,1.3);
   box(x,1.62,-411.83,.19,.36,.19,0xffe8be,light)
  }
  box(-297.24,.16,-409.94,3.07,.56,.72,0xdedbd4,cement,0,2.77);
  stone(-297.24,.72,-409.94,3.16,.078,.81);
  for(const x of [-277.31,-286.42])deck(ao,x,-411.83,1.08,1.08,.172,0x312b24);
  for(const x of [-292.58,-289.64])deck(ao,x,-409.5,2.08,2.41,.172,0x312b24);
  // Narrow, continuous dark canopy to the right of the main doors.
  quad(metal,[-292.93,2.36,-409.36],[-298.63,2.36,-409.36],[-298.63,3.26,-407.26],[-292.93,3.26,-407.26],0x353431);
  box(-295.78,2.22,-409.36,5.71,.169,.154,0x363533,metal);
  for(const x of [-292.99,-298.56])box(x,.15,-409.31,.081,2.17,.089,0x353631,metal);
  lamp(-301.12,-419.71);
  // A brick apron and bench planting on the west side of the plaza.
  for(let x of [-324,-352,-374,-395]){
   box(x,.16,-413,9,.54,2.34,0x96735f,brick,0,2);
   shrubs(x+4,-413,x-4,-413,1.5,1)
  }
  for(let x of [-335,-346,-381])place('bicycle-parking-set',x,-415,0,1,.18);
  for(let i=0;i<8;i++){
   let z=-396+12*i;
   tree(-563.9,z,11+rand()*4,true,true);
   if(i%2===0)lamp(-547.88,z-4);
   if(i<6)car(-558.98,z+1,PI,i%5,.062)
  }
  for(let j=0;j<15;j++)tree(-509+rand()*14,-381+rand()*83,13+rand()*10,true,true);
  for(let i=0;i<11;i++)tree(-390-rand()*52,-392+rand()*66,13+rand()*8,true,true);
  // The reflecting pool is level even though the terrain falls away.
  const water=mat(null,0x405c60,{roughness:.135,metalness:.63});
  reflection(water);water.userData.skipCapture=true;
  // A shallow, tree-lined pool has a darker return than the car's sky probe.
  const poolShader=water.onBeforeCompile,fountainTime={value:0};
  water.customProgramCacheKey=()=>'greene-water';
  water.onBeforeCompile=shader=>{
   poolShader.call(water,shader);
   Object.assign(shader.uniforms,{waterClock:fountainTime,mirrorMap,mirrorVP,mirrorPlane});
   shader.fragmentShader=`
    uniform float waterClock;
    uniform sampler2D mirrorMap;
    uniform mat4 mirrorVP;
    uniform vec4 mirrorPlane;
    `+shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 world=cameraPosition-vViewPosition*mat3(viewMatrix);
     float r=length(world.xz+vec2(463.5,380.4));
     float wave=sin(14.*r-waterClock*4.)/(1.+.39*r);
     vec2 bend=vec2(cos(31.*world.z+sin(4.28*world.x+waterClock)),
         sin(21.*world.z+cos(1.5*world.x-waterClock*1.41)));
     vec3 sky=outgoingLight*vec3(.116,.196,.127);
     if(mirrorPlane.y>.99){
      vec4 clip=mirrorVP*vec4(world,1.);
      vec2 q=.5+.5*clip.xy/max(.001,clip.w)+vec2(.0015,.0011)*(bend+wave);
      vec2 edge=min(q,1.-q);
      float f=.021+.979*pow(1.-abs(dot(normal,normalize(vViewPosition))),5.);
      vec3 reflected=texture2D(mirrorMap,q).rgb;
      sky=mix(sky,reflected*vec3(.58,.71,.69)*f,smoothstep(.0,.042,min(edge.x,edge.y)));
     }
     outgoingLight=sky+vec3(.007,.021,.019)+max(0.,.045*wave+.002*bend.y);
     #include <opaque_fragment>`)
  };
  // West of the pool, the June 2012 panorama shows metered parallel parking.
  for(let k=0;k<6;k++){
   const x=-484.65-6.35*k,z=-425.22-.018*k;
   car(x,z,PI/2,[0,3,0,1,2,0][k],.068);
   deck(paint,x,z-1.18,6.37,.079,.091,0xece8dd);
   deck(paint,x+3.13,z,.079,2.29,.092,0xeee7dc);
   if(!(k%2)){
    tube([x+2.56,.14,-423.13],[x+2.56,1.15,-423.13],.037,.029,0x818177,metal);
    box(x+2.56,1.03,-423.13,.157,.237,.122,0x385b80,metal)
   }
  }
  for(let a of [-.117,.117])strip(paint,[-456,-429.13],[-546,-429.38],.099,a,.069,0xdabc6d);
  const waterZ=-363.5,jet=-380.4,base=level(-463.5,-395);
  mirrors.push({n:new V(0,1,0),p:new V(-463.5,base+.368,waterZ),w:14,h:31.5});
  for(let j=0;j<24;j++)deck(plazaBrick,-463.5,-408.65+j*4,40,4,.132,0xededed,0,3.24);
  const priorFoundation=foundation;
  foundation=base;
  box(-463.5,-2.76,waterZ,29.12,2.97,64.5,0xa89483,brick,0,2.4);
  deck(water,-463.5,waterZ,28,63,.368,0x859fa0);
  for(const s of [1,-1]){
   stone(-463.5+s*14.27,.21,waterZ,.61,.261,64.15,0xe8e8e8);
   stone(-463.5,.21,waterZ+s*31.78,28.13,.261,.57,0xe8e8e8);
   for(let i=0;i<11;i++){
    const z=waterZ-29.17+i*5.834;
    deck(plazaBrick,-463.5+17.27*s,z,5.41,5.834,.349,0xe9e9e9,0,3.24)
   }
   box(-463.5+19.91*s,-2.72,waterZ,.32,3.09,64.3,0x917966,brick,0,2.41)
  }
  foundation=priorFoundation;
  for(const s of [-1,1]){
   strip(plazaBrick,[-463.5+s*10,-423.28],[-463.5+s*10,-411.88],1.68,0,.154,0xf1f1f1,3.24);
   strip(plazaBrick,[-463.5+s*10,-399],[-463.5+s*69,-385],2.8,0,.14,0xf2f2f2,3.24);
   for(let j=0;j<6;j++){
    let x=-463.5+s*(21+rand()*2),z=-399+j*13;
    tree(x,z,12+rand()*5,true,true);lamp(x-s*1.39,z);
    place('park-bench',x-s*.73,z+4,-s*PI/2,1,.13)
   }
  }
  strip(pave,[-402,-410],[-544,-410],4.42,0,.152,marble,3.8);
  strip(pave,[-463,-317],[-463,-295],13,0,.14,marble,3);
  for(const [lo,hi] of [[-517,-474.5],[-472.5,-454.5],[-452.5,-429]]){
   const n=round((hi-lo)/2.82),sp=(hi-lo)/n;
   for(let k=0;k<=n;k++){
    const x=lo+sp*k;
    tube([x,.068,-412.56],[x,.88,-412.56],.057,.051,0x202624,metal,8);
    if(k<n)cable([x,.799,-412.56],[x+sp,.799,-412.56],.297,.013)
   }
  }
  lamp(-477.8,-414.4);
  const savedSeed=seed;
  tree(-480.38,-416.64,5.72,true,true);
  for(const x of [-481.9,-445.48]){
   const z=-405.6;
   tree(x,z,12.9,true,true);
   deck(mulch,x,z,6.45,5.49,.167,0x936b55,0,2.44);
   deck(ao,x,z,6.68,5.82,.173,0x1c1510)
  }
  seed=savedSeed;
  // Handrails in the low terrace leading down to the pool.
  for(const x of [-474,-469,-464,-459,-454]){
   tube([x,.135,-398.34],[x,1.02,-398.34],.038,.038,0xafaea6,metal,7);
   tube([x,1.02,-398.34],[x,.74,-395.68],.038,.038,0xc3bfb2,metal,7);
   tube([x,.74,-395.68],[x,.148,-395.68],.038,.038,0xc3bfb2,metal,7)
  }
  // Keep the lawn and roadside verge the same hue.
  for(let k=0;k<5;k++)deck(grass,-463.5,-422.16+2.22*k,18.4,2.22,.149,0x85a86e,0,3.81);
  for(let x=-489;x<-436;x+=4)tube([x,0,-301],[x,11,-301],.43,.39,marble);
  box(-463,10.72,-300,55,1.71,5,0xe2d8c4);
  // Ballistic jets with an aerated base and finer spray on the return arc.
  const spray=new T.BufferGeometry(),dots=[],phases=[];
  const nozzle=new V(-463.5,base+.37,jet);
  const pointSize=mobile?.103:.088;
  for(let j=0;j<105;j++){
   const a=j*2.39996,lift=rand(),span=rand(),tall=j<25;
   const crest=tall?4.71+lift*.48:.36+lift*2.46,r=tall?.16+.59*span:1.03+span*1.28+.28*lift;
   for(let k=0;k<45;k++){
    const t=(rand()+k)/45;
    dots.push(r*sin(a),crest,r*cos(a));phases.push(t)
   }
  }
  spray.setAttribute('position',new T.Float32BufferAttribute(dots,3));
  spray.setAttribute('phase',new T.Float32BufferAttribute(phases,1));
  const sprayMaterial=new T.ShaderMaterial({
   uniforms:{time:fountainTime,diameter:{value:pointSize}},transparent:true,depthWrite:false,
   vertexShader:`
    attribute float phase;
    uniform float time, diameter;
    varying float opacity;
    void main(){
     float t=fract(phase+time*1.1/sqrt(position.y));
     vec3 d=vec3(position.x*t,4.*position.y*t*(1.-t),position.z*t);
     d.x+=.23*t*t+.093*sin(phase*125.)*t;
     vec4 eye=modelViewMatrix*vec4(d,1.);
     gl_Position=projectionMatrix*eye;
     gl_PointSize=clamp(1500.*diameter/(-eye.z),3.1,8.7);
     opacity=(.051+.11*t)*smoothstep(0.,.47,d.y+.16);
    }`,
   fragmentShader:`
    varying float opacity;
    void main(){
     float fog=1.-smoothstep(.008,.5,length(gl_PointCoord-.5));
     gl_FragColor=vec4(.79,.91,1.,opacity*fog);
    }`
  });
  const mist=new T.Points(spray,sprayMaterial);mist.position.copy(nozzle);
  mist.onBeforeRender=()=>{fountainTime.value=elapsed};scene.add(mist);
  foundation=base;
  for(let j=0;j<5;j++)for(let k=0;k<31;k++){
   const p=i=>[-463.5+(j*.48+.42)*sin(i*PI*2/31),.379,jet+(j*.48+.42)*cos(i*PI*2/31)];
   tube(p(k),p(k+1),.006,.009,0x819495)
  }
  foundation=priorFoundation;
  // West of the pool, the six-column theatre portico seen in June 2012.
  const mid=-536.23,ivory=0xfaf8ef;
  // Pale portico steps above the sunlit plaza. Approximate the flux returning
  // from that apron to the vertical stone risers using their actual height.
  const stairStone=cement.clone();
  stairStone.customProgramCacheKey=()=>'portico-riser';
  stairStone.onBeforeCompile=shader=>{
   cement.onBeforeCompile(shader);
   shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>',`
    #include <aomap_fragment>
    vec3 upright=inverseTransformDirection(normal,viewMatrix);
    vec3 pt=cameraPosition-vViewPosition*mat3(viewMatrix);
    float bounce=(.055+.127*max(0.,-upright.z))/(1.+max(0.,pt.z+403.68)*.19);
    reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.96,.93,.90)*bounce;
   `)
  };
  foundation=level(mid,-399.5);
  box(mid,-.92,-378.6,21.22,14.44,31.4,0xe9d8bc,stucco,0,3.65);
  box(mid,.1,-396.44,21.44,2.98,4.54,0xc5bca9,cement,0,2.8);
  // Front and rear piers return into the portico, defining the plaster recess.
  for(const side of [1,-1]){
   const x=mid+side*9.31;
   stone(x,3.19,-394.44,.95,8.53,.41);
   stone(x,3.19,-394.44,1.15,.46,.57);
   stone(x,11.47,-394.44,1.26,.41,.68)
  }
  box(mid,3.07,-396.44,21.52,.125,4.72,0xe1d7c4,cement,0,2.46);
  for(let i=0;i<17;i++){
   const y=.175+(i+1)*3.02/17,z=-403.75+i*.302;
   box(mid,.148,z,17.31,y-.148,.303,0xe6e3d8,stairStone,0,2.81);
   for(let j=-4;j<=4;j++){
    const joint=mid+j*1.94;
    deck(plain,joint,z,.014,.294,y+.004,0x908775);
    wall(plain,joint+.007,z-.153,joint-.007,z-.153,y-.174,.172,0x8c8174)
   }
   box(mid,y-.043,z-.15,17.36,.043,.081,0xece6d8,stairStone,0,2.8)
  }
  for(const s of [-1,1]){
   box(mid+s*9.6,.16,-401.2,1.9,2.91,5,0xe2d8c3,stairStone,0,2.81);
   box(mid+s*9.6,3.07,-401.2,2.01,.115,5.1,0xe4d7c5,stairStone,0,2.8)
  }
  foundation=priorFoundation;
  grid(mid,-413.46,21.12,19.45,.181,1.75);
  // Keep randomly distributed understory off the concrete approach.
  for(let j=shrubSites.length-1;j>=0;j--){
   const p=shrubSites[j];
   if(p.x< -517&&p.x> -545&&p.z> -423&&p.z< -403||abs(p.x+525.87)<2.31&&p.z< -437&&p.z> -450)shrubSites.splice(j,1)
  }
  grid(-521.51,-413.39,8.34,19.51,.18,1.75);

  for(let k=0;k<11;k++)deck(paint,-525.82,-424.45-k*.978,3.04,.51,.104,0xeeede0);
  strip(plazaBrick,[-525.87,-434.83],[-525.87,-449.07],3.73,0,.146,0xeaeaea,3.24);
  foundation=level(mid,-399.5);
  for(let s of [-1,1])for(let u=0;u<5;u++){
   const z=-392.02+u*5.73;stone(mid+10.59*s,.02,z,.48,11.88,.57);
   stone(mid+10.66*s,11.69,z,.74,.31,.78)
  }
  foundation=priorFoundation;
  strip(pave,[-520.21,-413],[-520.21,-369.5],1.89,0,.18,0xdddcd3,2.8);
  lamp(-527.32,-420.66);
  hedge(-523.09,-403.21,0,[4.47,1.11,1.57],.13);
  deck(slab,-523.23,-403.21,4.46,1.71,.15,0xb1a590,0,1.8);
  // Low sign at the edge of the stairs, aligned beside the pedestrian approach.
  box(-539.72,.18,-404.71,.114,1.52,.15,0x712e3f,metal);
  box(-539.72,.48,-404.83,.97,1.52,.078,0x822d47);
  for(let i=0;i<4;i++)box(-539.72,.61+i*.31,-404.88,.67,.025,.04,0xd2bcaa,metal);
  for(const z of [-412.41,-414.4,-416.39,-418.38]){
   tube([-517.51,.088,z],[-517.51,1.07,z],.065,.059,0x252724,metal,8)
  }
  const lawnCentre=[-509,-405];
  for(let j=0;j<30;j++){
   const patch=(i,r)=>[lawnCentre[0]+r*cos(i*PI/15),.144,lawnCentre[1]+r*sin(i*PI/15)];
   quad(mulch,patch(j,3.67),patch(j+1,3.67),patch(j+1,0),patch(j,0),0xcfb093,.46,2.1)
  }
  foundation=level(mid,-399.5);
  for(let k=0;k<6;k++){
   const x=mid+(k-2.5)*3.7,z=-397.49;
   box(x,3.195,z,1.43,.154,1.43,ivory,plain);
   for(const [h,r,R,w] of [[3.349,.71,.667,.112],[3.461,.641,.544,.164],[3.625,.565,.519,.104],[11.15,.46,.557,.167],[11.317,.548,.71,.253],[11.57,.711,.646,.19]]){
    tube([x,h,z],[x,h+w,z],r,R,ivory,plain,24)
   }
   // Recessed flutes run vertically down tapered shafts.
   const n=60;
   const point=(j,t)=>{
    const a=2*PI*j/n,r=.525-.068*t-(j%3===1?.028:0);
    return [x+r*sin(a),3.725+t*7.428,z+r*cos(a)]
   };
   for(let j=0;j<n;j++)quad(plain,point(j,0),point(j+1,0),point(j+1,1),point(j,1),j%3===0?0xe6e2d9:ivory,1,1,.82);
   box(x,11.76,z,1.46,.173,1.46,ivory);
   for(const side of [-1,1]){
    const u=x+side*.47;
    tube([u,11.51,z-.46],[u,11.51,z-.713],.173,.164,ivory,plain,14);
    tube([u,11.51,z-.714],[u,11.51,z-.738],.109,.078,0xb3ab9d,plain,14);
    tube([u,11.51,z-.739],[u,11.51,z-.779],.059,.055,ivory,plain,14)
   }
  }
  for(const [h,w,t,d] of [[11.92,21.47,.27,5.21],[12.19,21.15,.58,5.02],[12.77,21.72,.174,5.49],[13.08,22.24,.225,5.86]]){
   box(mid,h,-396.58,w,t,d,ivory,plain)
  }
  for(let i=-31;i<=31;i++)box(mid+.343*i,12.944,-399.21,.159,.136,.36,ivory);
  const peak=17.34,zp=-399.11;
  quad(stucco,[mid+10.82,13.28,zp],[mid-10.82,13.28,zp],[mid,peak,zp],[mid,peak,zp],0xffefd4,5,1.43);
  for(const s of [-1,1]){
   const tip=mid+11.27*s;
   quad(plain,[tip,13.26,-399.75],[mid,peak+.16,-399.75],[mid,peak+.16,-393.3],[tip,13.26,-393.3],0x554f43);
   for(const [y,r,z] of [[0,.189,-399.64],[-.33,.095,-399.41],[-.69,.105,-399.36]]){
    tube([tip,13.26+y,z],[mid,peak+.16+y,z],r,r,ivory,plain,8)
   }
   for(let i=0;i<31;i++)box(mid+s*(i+.45)*.344,16.925-i*.130,-399.318,.144,.112,.42,ivory)
  }
  for(let j=0;j<28;j++){
   const at=(i,r,z)=>[mid+r*sin(i*PI/14),14.68+r*cos(i*PI/14),z];
   tube(at(j,.45,-399.23),at(j+1,.45,-399.23),.064,.064,ivory);
   quad(plain,at(j,.422,-399.14),at(j+1,.422,-399.14),[mid,14.55,-399.14],[mid,14.55,-399.14],0x766953)
  }
  box(mid,3.195,-394.38,3.66,4.91,.34,0xd8d0c2,cement,0,2.81);
  for(let s of [-1,1]){
   box(mid+.762*s,3.195,-394.61,1.49,3.74,.16,0xa5a699);
   box(mid+s*.14,4.35,-394.73,.049,.43,.08,silver,metal);
   const xp=mid+3.39*s;
   box(xp,3.39,-394.343,1.43,4.79,.073,0x695e45,metal);
   box(xp,3.45,-394.388,1.35,4.67,.043,s>0?0x87354a:0x375470);
   for(let y of [3.63,7.89])box(xp,y,-394.421,1.12,.037,.042,0xd3b794,metal);
   box(mid+s*1.76,3.19,-394.58,.28,4.81,.46,ivory);
   box(mid+s*1.76,7.92,-394.58,.43,.18,.53,ivory);
   for(const y of [3.59,5.18])box(mid+.79*s,y,-394.707,1.11,1.29,.071,0x9da39e)
  }
  sign('LONGSTREET',mid,7.74,-394.635,2.84,.412,PI,'#d8d0c2','#665e51','Georgia');
  sign('THEATRE',mid,7.25,-394.635,2.46,.412,PI,'#d8d0c2','#665e51','Georgia');
  sign('THEATRE',mid+3.39,7.59,-394.447,1.25,.37,PI,'#71384a','#e4dccc');
  sign('DANCE',mid-3.39,7.59,-394.447,1.25,.37,PI,'#375470','#e4dccc');
  for(const side of [-1,1])for(let j=0;j<8;j++){
   const w=.59+.29*cos(j*1.617);
   box(mid+side*3.39,7.16-j*.24,-394.455,w,.078,.042,j%3?0xb4ac9b:0x838272,plain)
  }
  box(mid,8.1,-394.61,4.18,.183,.79,ivory);
  quad(plain,[mid+2.1,8.28,-394.94],[mid-2.1,8.28,-394.94],[mid,8.92,-394.94],[mid,8.92,-394.94],0xcdc3ae);
  foundation=priorFoundation
 }
 greeneCenter();
 // Sumter, Sumwalt and Main
 parking(-665,-467,31,37);parking(-666,-495,29,19);
 strip(asphalt,[-674,-435],[-674,-462],5,0,.125,0xc5c3bc,5);
 for(let j=0;j<=11;j++){
  const x=-681.11+2.66*j;
  for(const z of [-441.88,-448.21]){
   if(x>-677&&x<-671)continue;
   deck(concrete,x,z,2.64,.16,.093,0xd3c8b5,0,1.96)
  }
 }
 utility(-572,-420,-681,-420,5);
 for(let [lo,hi] of [[-670,-650],[-685,-678]]){
  deck(asphalt,(lo+hi)/2,-445.92,hi-lo,7.1,.079,0xc8c5c0,0,4);
  for(let x=lo;x<hi-2.61;x+=2.84){
   deck(paint,x,-445.2,.076,5.28,.087,0xf2ead8);
   box(x+1.42,.085,-442.78,1.66,.14,.16,0xe7dac6,cement,0,2);
   if(round(x)%4!==0)car(x+1.42,-445.39,x%2<-.91?0:PI,abs(round(x))%5,.09);
  }
 }
 // Narrow apron joints and a planted strip lead to the parking entrances.
 for(const x of [-678.2,-650.1]){
  tube([x,.01,-441],[x,2.05,-441],.027,.024,0x878379,metal);
  sign('P',x,1.83,-440.952,.35,.47,0,'#eae5d8','#3e5044')
 }
 for(let j=0;j<6;j++){
  const x=-679.24+j*2.1;
  deck(slab,x,-436.95,2.085,3.26,.133,[0xe3dfd7,0xb8b2a7,0xc0b8ad,0xfaf6ed,0xcec6bd,0xd8d6cf][j]);
  deck(plain,x+1.046,-436.95,.016,3.26,.134,0x645e56)
 }
 // Keep the double wire poles on the grass rather than the road.
 for(let x of [-685.58,-683.98]){
  tube([x,0,-439.54],[x,9.04,-439.54],.134,.091,0x81715a,bark,10)
 }
 cable([-685.58,8.61,-439.54],[-716,7.68,-439],.44,.019);
 tube([-683.98,8.32,-439.54],[-681.26,.02,-441.23],.017,.017,0x918773,metal);
 // A short run of hedging separates the Wardlaw wall from the tree lawn.
 {
  const keep=seed;
  for(const x of [-623,-606,-591])shrubs(x+6,-444.89,x-6,-444.89,.83,1,.02);
  seed=keep
 }
 // Metered parking bays on both sides of Greene, with driveway clearances.
 const order=[0,1,3,0,2,1,0,4,3,2,1,0,2,3,0,1,3,2];
 for(let side of [-1,1])for(let j=0;j<18;j++){
  const x=-572.4-j*6.29,cz=-429.4+(x+555)*.00338,z=cz+side*4.18;
  if(side===-1&&abs(x+674)<6)continue;
  deck(paint,x,cz+side*3.028,6.32,.076,.061,0xf3f0eb,-.00338);
  for(let end of [-1,1])deck(paint,x+end*3.13,z,.084,2.13,.063,0xf3f1ec);
  let occupied=side>0?![2,8,12].includes(j):![4,10,14].includes(j);
  if(occupied)car(x+.182*sin(x),z+.062*cos(x),side*PI/2+.018*sin(x*.63),order[side>0?j:(j+10)%18],.063);
  if(j%2===0){
   const px=x-2.84,pz=cz+side*5.81;
   tube([px,.12,pz],[px,1.14,pz],.034,.03,0x797d78,metal);
   box(px,1.01,pz,.173,.248,.145,0x475157,metal);
   box(px,1.08,pz-side*.078,.114,.074,.022,0x263c46);
   tube([px,1.24,pz-.075],[px,1.24,pz+.075],.085,.085,0x606564,metal,12)
  }
 }
 for(let x=-583;x>-678;x-=6.12){
  if(x< -673||[-588,-627,-671].some(a=>abs(x-a)<4.87))continue;
  // Low stone sill and blue-grey panels sit directly under the windows.
  box(x,.02,-414.59,6.12,.67,.46,0x99978a,cement,0,1.73);
  box(x,.69,-414.6,6.12,.078,.51,0xb7b2a7,cement,0,1.62);
  for(let k=0;k<3;k++){
   const X=x-2.04+k*2.04;
   box(X,.762,-414.48,1.916,.61,.142,0x63797b,metal);
   box(X-.957,.77,-414.521,.273,2.25,.207,0xe7b7a2,brick,0,1.93)
  }
  deck(slab,x,-415.89,6.12,2.1,.135,0xe0ddd4);
  deck(plain,x+3.05,-415.89,.015,2.1,.137,0x76736d);
  // Preserve the random sequence used by the other blocks' vegetation.
  for(let j=0;j<7*87;j++)rand()
 }
 box(-630.4,.04,-413.36,105.9,11.92,1.44,0xe2a995,brick,0,2.89);
 box(-630.4,11.85,-413.42,106.51,.36,2.15,0xcdbcad,cement,0,2.32);
 for(const x of [-683.26,-577.56])box(x,.06,-413.21,.56,11.78,2.34,0xd8aa90,brick,0,2.8);
 for(let y of [.57,4.61,8.49]){
  box(-630.3,y,-414.15,105.2,2.43,.28,0x30424a,glass);
  box(-630.3,y-.077,-414.32,105.28,.145,.27,0xa39685,cement,0,2);
  for(let j=0;j<76;j++){
   let X=-682.46+1.38*j;
   box(X,y,-414.31,.056,2.48,.085,0xb1aca2,metal);
   if(j%7===2)box(X,y,-414.37,.46,2.52,.22,0xd4ac94,brick,0,2);
   if(j%5===1||j%7===0)box(X+.68,y+1.62,-414.31,1.28,.76,.04,0xbbaea0);
  }
  box(-630.3,y+1.56,-414.38,105.2,.052,.08,silver,metal)
 }
 for(let x of [-588,-627,-671]){
  grid(x,-416.75,3.61,8.5,.147,1.75);
  for(let j=0;j<4;j++)box(x,.161,-416+j*.59,4,.16*(j+1),.62,marble,cement,0,2);
  doors(x,-414.63,PI,.8,3.27,3.18);
  for(let s of [-1,1])tube([x+s*1.7,1.01,-416.3],[x+s*1.7,1.86,-414],.044,.044,rail,metal)
 }
 // Sparse narrow streetlight arms sit on the pavement's inner verge.
 for(let x of [-593.8,-637.4,-681]){
  tube([x,8.4,-420],[x,9.12,-422.61],.048,.038,0xa29e94,metal);
  tube([x,9.12,-422.61],[x,9.12,-423.49],.038,.042,0xa29e94,metal);
  box(x,8.98,-423.78,.35,.16,.88,0x969b98,metal)
 }
 sign('SUMWALT COLLEGE',-627,4.51,-414.82,9,.76,PI,'#661632');
 // Brick return, green spandrels and a stone plinth beside the west entrance.
 box(-679,.105,-414.56,8.68,.97,.73,0xbdc5c3,cement,0,1.8);
 for(let i=1;i<6;i++)box(-679,.122+i*.155,-414.936,8.68,.012,.025,0x565859);
 for(let i=0;i<4;i++){
  let x=-682.18+i*2.04;
  box(x,.99,-414.49,1.97,.53,.21,0x485e62,metal);
  box(x-.987,1.04,-414.59,.37,2.04,.21,0xf7d3b4,brick,0,2.5)
 }
 deck(mulch,-677.9,-418.31,8.89,2.67,.186,0xe8dbb7,0,1.53);
 for(let i=0;i<250;i++){
  let x=-677.91+4.32*sin(i*2.398),z=-418.31+1.24*cos(i*3.14682+i*i*.0211);
  deck(plain,x,z,.029+.014*sin(i),.082+.029*cos(i),.189+i*.000002,[0x997445,0x4c3827,0x624a30,0x856747][i%4],i*.391)
 }
 // Projecting bay behind the Wardlaw colonnade, tying back into the OSM footprint.
 box(-639,.016,-456.02,17.55,8.41,11.57,0xd7c5a4,stucco,0,3.92);
 box(-639,8.42,-456.02,17.93,.19,11.83,0xf3e9d7,cement,0,3.13);
 for(let j of [-6.4,-4.13,0,4.13,6.4]){
  for(let y of [1.13,4.58]){
   if(!j&&y<2)continue;
   let w=j?1.26:2.44;
   box(-639+j,y,-450.18,w+.18,2.24,.175,0xd9d3bf);
   box(-639+j,y+.076,-450.063,w,2.083,.097,0x374449,glass);
   box(-639+j,y+1.17,-450,w,.054,.079,0xc9c6b5);
   box(-639+j,y,-450.094,w+.34,.109,.41,0xece6d9)
  }
 }
 for(let j=0;j<5;j++){
  const z=-451.44-2.14*j;
  for(let y of [1.12,4.54]){
   box(-647.81,y,z,.173,2.24,1.41,0xded7c9);
   box(-647.913,y+.077,z,.086,2.085,1.25,0x384448,glass);
   box(-647.979,y+1.17,z,.064,.049,1.24,0xe4e3d9)
  }
 }
 // Wardlaw entrance colonnade, visible between parked cars.
 box(-639,.03,-449.01,17.61,.61,4.49,0xe3d9c5,cement,0,2.71);
 for(let j=0;j<4;j++)box(-639,.04,-445.27-.372*j,9.9,.146*(j+1),.397,0xe0d9c7,cement,0,1.7);
 for(let x of [-646.5,-643.5,-640.5,-637.5,-634.5,-631.5]){
  tube([x,.59,-447.44],[x,7.43,-447.44],.405,.328,0xf7f1de,plain,20);
  for(let y of [.58,7.14])box(x,y,-447.44,.96,.27,.96,0xf5eddc);
  deck(ao,x,-447.44,1.95,1.95,.652,0)
 }
 for(let j=0;j<3;j++)box(-639,7.41+j*.34,-448.81,17.85+j*.39,.347,4.92+j*.29,j===1?0xc9c1ac:0xf5f1e1,cement,0,3.6);
 doors(-639,-450.16,0,.65,3.61,3.12);
 for(let x of [-650,-631,-613,-598,-578]){
  if(!grove.some(t=>hypot(t.x-x,t.z+440.3)<4.4)){const keep=seed;tree(x,-440.3,6.15+.32*sin(x),true,true);seed=keep}
 }
 // Bedding joints and staggered stone courses under the long window band.
 for(let x=-583;x>-674;x-=6.12){
  if(x< -673||[-588,-627,-671].some(a=>abs(x-a)<4.87))continue;
  for(let i=0;i<4;i++){
   box(x,.177+i*.144,-414.835,6.11,.009,.028,0x575951);
   for(let j=0;j<10;j++)box(x-2.92+j*.612+(i%2)*.306,.039+i*.144,-414.835,.011,.133,.027,0x67675d)
  }
 }
 if(!grove.some(t=>hypot(t.x+675.5,t.z+418.44)<3.71)){
  const saved=seed;tree(-675.55,-418.44,13.94,true,true);seed=saved
 }
 {
  const x=-674.63;
  tube([x,.17,-419.32],[x,.59,-419.32],.015,.021,0x323a3e);
  tube([x,.586,-419.32],[x,.729,-419.32],.063,.051,0x2a73a2)
 }
 // Lots either side of the commercial stretch.
 strip(pave,[-710.07,-417],[-710,-422.33],1.95,0,.122,marble,2);
 strip(pave,[-710.07,-417],[-702,-417.6],1.95,0,.123,marble,2);
 parking(-750,-395,62,37);parking(-742,-461,62,29);parking(-816,-460,37,27);
 for(let [x,z] of [[-722,-405],[-779,-404],[-766,-451],[-802.44,-451]]){
  // Concrete driveway apron crosses the pavement without a dark rectangular
  // end floating above the kerb. Keep the sidewalk continuous through it.
  const north=z>-430,mid=-429.88+(x+697)*.42/176,sign=north?1:-1;
  const verge=mid+sign*8.69;
  strip(asphalt,[x,verge],[x,z],6,0,.127,0xd5d3ce,4.5);
  deck(pave,x,mid+sign*7.025,6.44,3.37,.14,0xf1ede4,0,6.6);
  for(let j=-1;j<=1;j++)deck(cement,x+j*2.06,mid+sign*5.57,2.047,.50,.147,0xc3bfb8,0,1.8);
  for(let s of [-1,1])strip(cement,[x+3.18*s,verge],[x+3.18*s,z],.31,0,.152,marble,1)
 }
 for(let x of [-711,-730,-737,-744,-751,-758,-766,-774,-788,-795,-801,-812,-819,-826]){
  for(let s of [-1,1]){
   if(x===-711||x<=-795||abs(x+779)<5||abs(x+766)<5&&s<0)continue;
   if(s>0?![-730,-744,-751,-766,-774,-788,-795,-819,-826].includes(x):![-744,-751,-758,-774,-788,-795,-812,-819,-826].includes(x)){
    car(x,-430+s*4.07+.066*sin(x),PI/2*s+.015*sin(x),abs(x+s)%5,.071);
   }
   for(let side of [-1,1]){
    deck(paint,x+side*3.04,-430+s*4.12,.085,2.18,.068,0xcfcac0);
    deck(paint,x+side*2.73,-430+s*3.03,.69,.088,.068,0xdad4c9)
   }
   const px=x-2.78,pz=-430+s*5.88;
   tube([px,.13,pz],[px,1.18,pz],.029,.026,0x8c8982,metal);
   box(px,1.03,pz,.16,.226,.14,0x697476,metal);
   box(px,1.11,pz-s*.074,.11,.062,.014,0x272724);
   tube([px,1.25,pz-.068],[px,1.25,pz+.068],.082,.082,0x848885,metal,10)
  }
 }
 const powerLine=[-716,-741,-762,-780,-810,-845];
 for(let j=0;j<5;j++){
  const x=powerLine[j];
  tube([x,.01,-439],[x,10.1,-439],.148,.099,0x998974,bark,10);
  box(x,9.5,-439,.121,.13,2.4,0x908268);
  for(let z of [-440,-439,-438]){
   tube([x,9.51,z],[x,9.85,z],.034,.038,0x534a40,metal,7);
   cable([x,9.82,z],[powerLine[j+1],9.82,z],.6+rand()*.54,.018)
  }
  cable([x,7.68,-439],[powerLine[j+1],7.68,-439],.49+rand()*.36,.023);
 }
 tube([-845,.01,-439],[-845,10.1,-439],.148,.099,0x998974,bark,10);
 box(-845,9.5,-439,.121,.13,2.4,0x908268);
 // Two transformer cans and staggered lower cables on existing utility poles.
 for(let i of [1,3,4]){
  const x=powerLine[i];
  for(let s of [-1,1]){
   const z=-439+s*.47;
   box(x,8.25,-439,.114,.157,1.01,0x5f5549,metal);
   tube([x,7.75,z],[x,8.54,z],.286,.293,0xa49f90,plain,12);
   tube([x,8.54,z],[x,8.62,z],.309,.309,0xc4b9a7,metal,12);
   tube([x,8.61,z],[x,8.86,z],.061,.059,0x584f3a,metal,7);
   cable([x,8.86,z],[x+.088,9.61,-439+s],.2,.014)
  }
 }
 for(let i=0;i<5;i++){
  const x=powerLine[i];
  for(let h of [6.51,6.79,7.16])cable([x,h,-439],[powerLine[i+1],h,-439],.32+.26*sin(h*8),.015)
 }
 // September 2025 view from 1109 Greene: west wall, lightbox and donation bin.
 foundation=level(-790,-452);
 box(-790,-.32,-452,17,5.38,15,new T.Color(0xfcfcf7).multiplyScalar(1.26),stucco,0,4);
 box(-790,4.98,-452,17.34,.164,15.36,0xbab7ac,cement,0,2);
 for(let j=0;j<10;j++){
  const edge=(x,k)=>[x,3.42+.995*cos(k*PI/20),-444.54+1.69*sin(k*PI/20)];
  quad(plain,edge(-798.26,j+1),edge(-781.74,j+1),edge(-781.74,j),edge(-798.26,j),0x6d5180,1,1,.92);
  for(let x of [-798.26,-781.74])quad(plain,edge(x,j+1),edge(x,j),[x,3.41,-444.54],[x,3.41,-444.54],0x40315e)
 }
 box(-790,3.07,-442.84,16.52,.36,.086,0x3d2e59);
 deck(plain,-790,-443.61,16.52,1.53,3.075,0x352940);
 for(let x of [-798.51,-781.49]){
  box(x,4.78,-452,.214,.18,15.16,0xd2d0c9);
  box(x,.02,-452,.083,.164,15.03,marble,cement,0,1.66)
 }
 for(let x of [-795.41,-789.89,-784.32]){
  box(x,.24,-444.38,3.8,2.83,.21,0x292c2b,metal);
  box(x,.33,-444.25,3.68,2.61,.066,0x354749,glass);
  box(x,.28,-444.19,3.65,.73,.06,0xabc5bf,plain);
  box(x,1.01,-444.13,3.67,.043,.083,0x393d3c,metal);
  box(x,.32,-444.16,.046,2.71,.049,0x292e30,metal)
 }
 doors(-784.32,-444.08,0,.25,3.05,2.56);
 sign('FedEx Office',-790,3.59,-442.766,5.16,.891,0,'#463566','#eee9e3');
 sign('FedEx Office',-781.31,3.81,-449.66,5.13,.91,PI/2,'#f0efe9','#453460');
 sign('FedEx Office',-798.62,3.6,-447.9,4.13,.79,-PI/2,'#f0efe9','#453460');
 box(-798.92,.076,-444.64,.71,1.27,1.04,0x72accb,plain);
 box(-798.92,1.34,-444.64,.76,.061,1.08,0xb0cddd,metal);
 box(-798.92,1.03,-444.11,.59,.15,.046,0x253746);
 sign('BOOKS',-798.92,.83,-444.08,.6,.173,0,'#deeff8','#40579b');
 foundation=null;
 deck(slab,-790,-443.1,17.55,2.97,.145,0xeae9df);
 for(let j=0;j<7;j++)deck(plain,-797.52+2.5*j,-443.11,.023,2.96,.148,0x645f55);
 deck(slab,-784.32,-440.19,2.08,2.96,.139,0xe5e2db);
 {
  const keep=seed;
  for(let x of [-711.1,-742.0,-786.1]){lamp(x,-419.33);lamp(x-1.03,-439.28)}
  for(let x of [-792.8,-781.3,-755.2,-815,-829,-839]){
   tree(x,-440.46,6.25+.27*sin(x),true,true);
  }
  for(let x of [-811,-822,-834])shrubs(x+4,-440.58,x-3,-440.58,.59,1,.04);
  seed=keep
 }
 // Side bays on the north lot align perpendicular to the white shop wall.
 deck(asphalt,-777.18,-457.72,8.34,28.3,.085,0xdcd6cf,0,4.3);
 for(let i=0;i<=9;i++){
  let z=-444.12-i*2.963;
  deck(paint,-778.14,z,5.24,.082,.095,i<2?0x638aa8:0xe3dacd);
  if(i>1&&i!==5&&i!==8&&i<9)car(-778.1,z-1.43,i%2===0?PI/2:-PI/2,(i+1)%5,.096);
 }
 for(let i=0;i<6;i++)deck(paint,-780.21+i*.781,-445.56,.081,2.29,.099,0x6487a1,-.413);
 for(let x of [-781,-775.5])deck(paint,x,-445.6,.076,2.91,.106,0x788c9c)
 

 for(let x of [-834,-827,-820,-813,-806])car(x,-481,0,abs(x)%5,.113);
 box(-821,.08,-488,35,5.36,15,0xb87d62,brick,0,2.5);
 box(-821,4.4,-488,37,1.62,17,0x7f3529);
 for(let j=0;j<11;j++)tree(-724-j*7.1,-360+(j%3)*4,12+rand()*4,true,true);
 // Dashed approach lane leading out of the north-side parking strip.
 for(let i=0;i<9;i++){
  for(let z of [-432.16,-433.52])deck(paint,-811.5-i*3,z,.96,.094,.073,0xede9e1);
 }
 for(let z of [-432.16,-433.52])deck(paint,-840,z,9,.094,.073,0xede9e1);
 deck(paint,-809.11,-432.84,2.6,.186,.075,0xede9e1);
 for(let side of [-1,1])deck(paint,-809.98,-432.84+side*.234,1.02,.16,.075,0xede9e1,-side*.49);

 for(let j=0;j<13;j++)box(-836+j*2.53,.43,-480.45,2.35,3,.17,0x34434b,glass);
 // 1109 Greene, Sept 2025. The two entry towers flank one large
 // traceried window. The white spire stands on the western tower.
 {
  const keep=seed,stone=0xf7e8cc,red=0xd6a18d,slate=0x49433f;
  const cx=-833.8,front=-410.37;
  // Dark leaded glazing. The regular office shading and venetian
  // blinds belong to the adjacent classroom blocks only.
  const leaded=mat(null,0xffffff,{roughness:.265,metalness:.38,envMapIntensity:1.29});
  for(const side of [-1,1]){
   const X=cx+side*5.36;
   grid(X,-416.57,2.87,10.26,.15,1.48);
   for(const i of [-1,1]){
    const a=X+i*2.97;
    box(a,.058,-420.53,3.12,.38,1.75,red,brick,0,2);
    box(a,.425,-420.53,3.17,.056,1.81,0xb88468,brick,0,1.8);
    const begin=shrubSites.length;
    shrubs(a+1.08,-420.61,a-1.08,-420.61,.91,1.37,.481);
    for(let j=begin;j<shrubSites.length;j++){
     const plant=shrubSites[j];plant.gain*=.65;plant.height*=1+.11*sin(j*3.7)
    }
   }
  }
  seed=keep;
  foundation=level(cx,-411);
  function lancet(x,z,w,y,h,door=false,rot=false){
   const r=w*.5,cap=r*1.32,sill=y+h-cap,frame=min(.186,w*.083);
   const q=(u,v,d=0)=>rot?[x+d,v,z+u]:[x+u,v,z-d];
   const edge=(s,t,d)=>q(s*r*(1-t*t),sill+cap*t,d);
   const material=door?plain:leaded,tint=door?0xa17149:0x374856;
   quad(material,q(-r,y),q(r,y),q(r,sill),q(-r,sill),tint,1,1,.55);
   for(let s of [-1,1]){
    tube(q(s*r,y,.071),edge(s,0,.071),frame,frame,stone,cement,8);
    for(let i=0;i<9;i++){
     let a=i/9,b=(i+1)/9;
     tube(edge(s,a,.071),edge(s,b,.071),frame,frame,stone,cement,8);
     quad(material,edge(s,a,0),edge(s,b,0),q(0,sill+b*cap),q(0,sill+a*cap),tint)
    }
    if(door){
     for(let j=1;j<5;j++)tube(q(s*r*j/5,y,.02),q(s*r*j/5,sill+cap*(1-Math.sqrt(j/5)),.02),.012,.012,0x392819);
     tube(q(s*.11,y+.87,.042),q(s*.11,y+1.18,.042),.031,.031,0x4c3f34,metal)
    }else{
     const jamb=w>3?.071:.031;
     if(w>3){
      tube(q(s*r*.51,y,.046),q(s*r*.51,sill+.6*cap,.046),jamb,jamb,stone,cement);
      for(let u of [-1,1]){
       const head=t=>q(s*r*(.51+u*.469*(1-t*t)),sill-.33+1.67*t,.056);
       for(let j=0;j<7;j++)tube(head(j/7),head((j+1)/7),.049,.049,stone,cement)
      }
     }
     for(let k=1;k<4;k++)tube(q(s*r*k/4,y,.022),q(s*r*k/4,sill+cap*Math.sqrt(1-k/4),.022),.012,.012,0x2f2924,metal,5)
    }
   }
   tube(q(0,y,.043),q(0,y+h,.043),door?.022:.041,door?.022:.041,door?slate:stone);
   if(!door){
    tube(q(-r,y,.047),q(r,y,.047),.089,.089,stone);
    for(let h=y+.64;h<sill;h+=.76)tube(q(-r,h,.018),q(r,h,.018),.016,.016,0x2d2722,metal,5)
   }
  }
  function gable(x,z,w,y,h,d){
   for(let s of [-1,1]){
    const a=x+s*w/2;
    quad(brick,[a,y,z],[x,y,z],[x,y+h,z],[x,y+h,z],red,4,3);
    tube([a,y,z-.1],[x,y+h,z-.1],.142,.142,stone);
    quad(plain,[a,y,z],[x,y+h,z],[x,y+h,z+d],[a,y,z+d],slate);
    for(let j=1;j<d;j++){
     const u=z+j;
     tube([a,y+.019,u],[x,y+h+.019,u],.021,.021,0x595550,metal,5)
    }
   }
  }
  box(cx,-.71,-399.13,15.51,10.57,22.48,red,brick,0,2.53);
  gable(cx,front-.03,15.89,9.86,6.11,25.2);
  lancet(cx,front-.085,3.91,1.76,8.08);
  box(cx,.12,front-.18,6.22,.91,.46,0xbcb09e,cement,0,1.48);
  box(cx,15.91,front,.55,.49,.53,slate);
  box(cx,16.38,front,.65,.086,.64,stone);
  for(let j=0;j<4;j++)box(cx,.16+j*.196,front-.42,6.23,.016,.046,0x756c5a);
  for(const s of [-1,1]){
   const X=cx+s*5.36,H=s<0?15.42:12.4;
   box(X,-.73,-409.3,4.73,H+.73,4.83,red,brick,0,2.22);
   for(const k of [-1,1]){
    box(X+k*2.15,.08,-411.67,.48,H-.08,.49,0xcf9d84,brick);
    for(const y of [4.66,9.11,H-.41])box(X+k*2.15,y,-411.67,.56,.211,.55,stone);
    lancet(X+k*.707,-411.77,1.09,6.46,3.53);
    if(s>0)lancet(X+2.43,-409.3+k*.77,1.08,6.46,3.53,false,true)
   }
   for(let j=0;j<5;j++){
    box(X,-.11,-414.02+.49*j,3.79,.341+j*.13,.5,0xc7b9a9,cement,0,2);
    box(X,.197+j*.13,-414.28+.49*j,3.8,.04,.044,0xded3bf)
   }
   lancet(X,-411.77,2.24,.733,4.28,true);
   box(X,H-.16,-409.3,4.94,.26,5.05,stone);
   box(X,H-.56,-409.3,4.89,.089,4.95,stone);
   if(s>0){
    lancet(X+2.43,-409.3,1.24,1.45,3.29,false,true);
    for(let i=0;i<6;i++)for(let j of [-1,1]){
     box(X-2+i*.8,H+.07,-409.3+j*2.19,.49,.42,.52,red,brick);
     box(X+j*2.14,H+.07,-411.29+i*.8,.49,.42,.52,red,brick)
    }
    tube([X,H+.08,-409.3],[X,H+2.03,-409.3],2.21,.11,0x696667,metal,4)
   }else{
    for(let k=0;k<4;k++)box(X,H+.1+.37*k,-409.3,5.1-.48*k,.4,5.1-.48*k,0xfff5e3);
    tube([X,H+1.58,-409.3],[X,H+4.63,-409.3],1.73,1.37,0xf9f4ea,plain,8);
    for(let j=0;j<8;j++){
     const t=j*PI/4;
     tube([X+1.71*sin(t),H+1.54,-409.3+1.71*cos(t)],[X+1.36*sin(t),H+4.77,-409.3+1.36*cos(t)],.123,.082,0xffffff)
    }
    tube([X,H+4.55,-409.3],[X,H+15.34,-409.3],1.42,.036,0xf5f5ee,plain,8);
    for(let j=0;j<8;j++){
     const a=(j+.5)*PI/4;
     tube([X+1.56*sin(a),H+1.96,-409.3+1.56*cos(a)],[X+1.34*sin(a),H+4.34,-409.3+1.34*cos(a)],.151,.112,0x666769,metal,8)
    }
    tube([X,H+15.34,-409.3],[X,H+15.92,-409.3],.054,.048,0x786843)
   }
  }
  box(-819.45,-.6,-404.83,9.73,6.41,8.28,red,brick,0,2.31);
  gable(-819.45,-409.03,9.85,5.81,2.4,10);
  lancet(-819.45,-409.07,2.14,.47,4.26,true);
  for(let s of [-1,1])lancet(-819.45+s*2.84,-409.07,1.27,.81,3.36);
  foundation=null;
  foundation=level(-811,-403);
  box(-807.87,5.46,-404.19,9.13,2.89,12.53,red,brick,0,2.24);
  box(-807.87,8.24,-404.19,9.75,.214,13.04,0x5a5652,metal);
  for(const x of [-810.81,-807.86,-804.91]){
   box(x,5.65,-410.57,1.43,2.11,.162,0x384b51,glass);
   for(const u of [-.754,0,.754])box(x+u,5.62,-410.71,.078,2.23,.073,0xf6ecd5);
   for(const v of [5.59,6.71,7.81])box(x,v,-410.71,1.58,.071,.113,0xf6ecd5)
  }
  foundation=null;
  // Two narrow evergreens flank the return behind the low side entrance.
  for(let x of [-822.91,-825.01]){
   const z=-410.34;
   tube([x,.06,z],[x,9.13,z],.121,.049,0x816545,bark);
   for(let j=0;j<7;j++){
    const t=j/6;
    shrubSites.push({x:x+.085*sin(j*2.43),y:level(x,z)+.62+t*8.51,z,width:1.26-.82*t**3,height:2.51-t*.77,angle:j*2.4,style:j%3,gain:.59})
   }
   deck(ao,x,z,1.67,1.81,.12,0x100908)
  }
  grid(-819.45,-415.52,2.47,12.94,.148,1.87);
  deck(brick,-822.65,-424.52,40.2,.26,.136,0xc9866b,0,1.56);
  for(let j=0;j<18;j++)deck(plain,-842.18+j*2.31,-423.14,.013,2.36,.117,0x83766a);
  for(let j=0;j<3;j++)box(-819.45,.107,-409.99+.334*j,2.46,.122*(j+1),.35,0xcfc4b0,cement,0,2);
  // The short hydrant is set into the grass beside the low brick edging.
  tube([-814.7,.043,-420.18],[-814.7,.672,-420.18],.122,.095,0xae2a24,metal,12);
  tube([-814.7,.671,-420.18],[-814.7,.816,-420.18],.137,.051,0xd04137,metal,12);
  tube([-814.89,.55,-420.18],[-814.51,.55,-420.18],.072,.072,0x8f2b23,metal,12);
  tube([-814.7,.55,-420.18],[-814.7,.55,-420.37],.076,.073,0x8f2b23,metal,12);
  box(-810.6,.01,-420.95,9.86,.41,.44,0xd59779,brick,0,1.52);
  deck(grass,-810.62,-418.37,9.84,4.81,.148,0x98ab74,0,3.47);
 }
 spanSignals(-555,-429,9,10,2);
 // Rebuilt Main crossing in September 2025 imagery. Long black arms curve
 // out from each verge, with paired signal heads over the road.
 for(const cross of [-697,-863])for(const s of [-1,1]){
  const main=cross===-697,x=cross+(main?10.72:18.92)*s,z=-430+(main?9.4:10.51)*s,iron=0x2d3235;
  tube([x,.07,z],[x,6.62,z],.181,.125,iron,metal,10);
  tube([x,.055,z],[x,.57,z],.29,.177,iron,metal,10);
  const arm=t=>[x,5.94+.82*(1-(1-t)**3),z-s*13.18*t];
  for(let i=0;i<8;i++)tube(arm(i/8),arm((i+1)/8),.102-.006*i,.096-.006*i,iron,metal,8);
  for(let t of [.61,.837]){
   let [a,h,b]=arm(t);hanging(a,h+.87,b,-s*PI/2,main?3:4)
  }
  sign(main?'Main St':'Assembly St',x-s*.13,6.57,z-4.61*s,main?1.83:2.42,.465,-s*PI/2,'#39785d')
 }
 for(const s of [-1,1])for(const e of [-1,1]){
  const x=-697+s*6,z=-429.89+e*5.4,r=3.71;
  const point=(k,R,y)=>[x+s*(r-R*cos(k*PI/30)),y,z+e*(r-R*sin(k*PI/30))];
  for(let i=0;i<15;i++){
   quad(asphalt,point(i,r,.149),point(i+1,r,.149),[x,.149,z],[x,.149,z],0xd9d7d4,.082,.621);
   quad(concrete,point(i,r,.171),point(i+1,r,.171),point(i+1,r-.22,.171),point(i,r-.22,.171),0xe8e4dc);
   quad(cement,point(i,r-.22,.153),point(i+1,r-.22,.153),point(i+1,.02,.153),point(i,.02,.153),0xeee6da,.14,1.76)
  }
  deck(brick,x+s*1.5,z+e*1.51,1.25,.61,.161,0xe78d73,s*e*.785,1.22);
  deck(plain,x+s*4.99,z-e*.35,.85,.41,.15,0x383536);
  for(let k=-4;k<5;k++)deck(metal,x+s*4.99+.087*k,z-e*.35,.036,.39,.154,0x827b70)
 }
 for(const s of [-1,1]){
  deck(asphalt,-697,-429.89+s*9.61,11.99,8.59,.13,0xd6d4d1,0,5.16);
  deck(asphalt,-697+s*10.14,-429.89,7.51,10.78,.13,0xdcdad7,0,4.83);
  deck(paint,-697+s*10.33,-430-s*2.24,.41,4.1,.157,0xeee9de);
  for(let i=0;i<11;i++)deck(paint,-697+s*8,-435+i,3.3,.5,.149,0xf4f0de)
 }
 deck(asphalt,-697,-429.89,12.82,10.8,.144,0xd8d6d4,0,5.4);
 for(let i=0;i<10;i++){
  deck(paint,-698.01,-434.48+i*1.031,2.13,.52,.161,0x88b45d);
  for(let s of [-1,1])deck(paint,-698.01+s*1.07,-434.48+i*1.031,.118,.521,.163,0xe8eee1)
 }
 deck(paint,-708.78,-427.97,1.87,3.46,.161,0x85b05b);
 for(let z of [-428.44,-427.46]){
  for(let i=0;i<16;i++)deck(paint,-708.78+.308*cos(i*PI/8),z+.308*sin(i*PI/8),.136,.047,.165,0xffffff,-PI/2-i*PI/8);
  deck(paint,-708.78,z,.077,.588,.166,0xffffff)
 }

 for(let j=-115;j<116;j+=7)for(let k of [-10,-5,5,10])deck(paint,-863+k,-430+j,.121,3.66,.14,0xe9e6df);
 for(let x of [-872,-868,-856,-851])for(let z of [-466,-474,-482,-396,-387,-378])if(rand()<.64)car(x,z,z<-430?0:PI,floor(rand()*5),.062);
 westCampus(grid,shrubs,doors,parking);
 for(let x of [-849.6,-877.43])for(let z of [-382,-354,-325,-298,-275]){
  tree(x,z,12+4*sin(z*.48),true,true);lamp(x,z+7.32)
 }
 for(let x of [-785,-794,-804])tree(x,-375+3*sin(x),13,true,true);
 for(let x of [-659,-669,-680])tree(x,-440.61,5.16+.65*sin(x),true,true)
}
function westCampus(grid,shrubs,doors,parking){
 const bone=0xe3ddcf,steel=0x8d9797,dark=0x393b3b,brown=0xb07c5e;
 // Use consistent local levels for the road, stair rise and courtyard.
 const street=level(-960,-417),plaza=street+4.18;
 for(let x=-882;x>-1023;x-=4){
  let z=-430.3+(x+873)*.004;
  deck(asphalt,x,z,4.03,12.2,.141,0xe0e0df,0,6);
  deck(cement,x,z,4.03,1.23,.153,0x797b7e,0,1.27);
  for(let k=0;k<10;k++)deck(plain,x-1.99+k*.4,z,.014,1.19,.156,0x555252);
  for(let k=-2;k<=2;k++)deck(plain,x,z+.298*k,4,.019,.159,0x525255);
  for(let s of [-1,1]){
   deck(paint,x,z+s*3.96,4,.112,.16,0xede8dd);
   if(x%8===-2)deck(paint,x,z+s*2.95,1.31,.112,.164,0xfaf4ea);
   deck(pave,x,z+s*10.23,4.01,8.22,.165,0xf6eee5,0,5.85);
   deck(brick,x,z+s*6.5,4.02,.58,.174,0xd39b7c,0,1.8);
   box(x,.133,z+s*6.09,4.04,.12,.24,0xe5ddce,cement,0,1.5);
   deck(plain,x,z+s*10.1,.019,7.49,.172,0x8e8076)
  }
 }
 for(let x of [-890,-913,-936,-960.61,-982,-1003]){
  if(x===-913)continue;
  let z=x===-960.61?-424.44:-424;
  tube([x,.21,z],[x,8.86,z],.089,.05,0x9eaaa8,metal);
  tube([x,8.82,z],[x,9.32,z-2.66],.052,.039,steel,metal);
  box(x,9.24,z-2.69,.31,.12,1.07,0x505655)
 }
 for(let x of [-911.7,-944.8,-975.8]){
  const z=-421.26;
  tube([x,.16,z],[x,4.34,z],.083,.048,0xc4cbce,metal,12);
  for(let a of [-1,1])tube([x,4.27,z],[x+.29*a,4.96,z],.04,.021,steel,metal);
  tube([x,4.89,z],[x,4.97,z],.26,.32,0xffffff,light,18);
  tube([x,4.97,z],[x,5.06,z],.32,.21,0xcfceca,metal,18);
 }
 // Glass wing facing the school with a light grid, retaining wall and corner steps.
 parking(-902,-462,31,26);
 strip(asphalt,[-926,-451],[-926,-461],7.42,0,.158,0xb1ada9,4);
 // North planting strip, the lamp and the verge between the apron and the lot.
 deck(grass,-907.27,-443.87,28.33,8.92,.185,0x96a66e,0,3.96);
 lamp(-919.28,-440.92);
 box(-919.04,2.34,-440.92,.59,1.32,.062,0x71213a);
 for(let y of [2.34,3.64])tube([-919.3,y,-440.92],[-918.66,y,-440.92],.024,.024,steel,metal);
 let floorEast=level(-931,-449);
 foundation=floorEast;
 box(-964,-6,-478,65,25,58,0xf2ede3,cement,0,4);
 box(-967,-5.7,-489,67,24.4,52,0xd2c9b6,stucco,0,4);
 for(let i=0;i<3;i++){
  let y=1+i*5.17;
  box(-957,y,-448.87,48,5.1,.44,0x88a6ad,glass);
  box(-931.43,y,-463.56,.39,5.1,28,0x91a8af,glass);
  box(-932.21,y,-448.98,2.12,5.1,.63,0x5f7f89,glass);
  for(let k=0;k<2;k++){
   box(-956,y+k*2.59,-448.56,50.3,.13,.23,bone,metal);
   box(-931.13,y+k*2.59,-463.4,.22,.13,29.6,bone,metal)
  }
 }
 for(let i=0;i<=20;i++)box(-981+i*2.49,.7,-448.59,.127,15.94,.26,bone,metal);
 for(let i=0;i<=12;i++)box(-931.14,.72,-448.73-2.48*i,.27,15.9,.127,bone,metal);
 box(-963.87,16.46,-477.74,65.99,2.61,58.74,0xede8e2,stucco,0,3);
 box(-963.83,19.12,-477.7,66.1,.22,58.91,0xf2ecdb);
 // Turn the stone parapet and gridded glazing around the Koger corner.
 for(let j=0;j<13;j++){
  const x=-995.8+5.23*j;
  box(x,16.64,-448.37,.036,2.42,.086,0x988878,metal)
 }
 for(let j=0;j<11;j++)box(-930.85,16.64,-450-j*5.28,.094,2.42,.041,0x988878,metal);
 for(const h of [1.01,6.16,11.33,16.38]){
  box(-956,h,-448.36,50.91,.21,.48,0xf3eee3,metal);
  box(-930.87,h,-463,.53,.21,29.7,0xf3eee3,metal)
 }
 for(const x of [-985.9,-990.92,-995.86])box(x,-3,-448.96,.097,19.52,.22,0xb4a794,cement,0,1.89);
 box(-959,-6,-446.5,50,6.92,4.56,0xeee9df,cement,0,3);
 box(-959,.89,-446.49,50.37,.195,4.81,0xf2ebdd,cement,0,1.93);
 for(let j=0;j<4;j++)box(-959,.87-j*1.19,-444.18,50,.058,.12,0x827963);
 // 1063 Greene. Centre rail divides the Koger stair; door leaves lie
 // behind the projecting stone head and the light metal jambs.
 for(let k=-1;k<=1;k++){
  const x=-939.9+2.25*k;
  box(x,1.09,-448.23,2.21,2.89,.13,0x253843,glass);
  for(const s of [-1,0,1]){
   box(x+s*1.1,1.09,-448.13,.063,2.93,.088,steel,metal);
   if(s)box(x+s*.131,1.86,-448.025,.042,.52,.059,bone,metal)
  }
  for(const y of [1.14,2.16,3.51,3.97])box(x,y,-448.13,2.22,.065,.106,steel,metal);
  box(x,4.03,-447.96,2.25,.18,1.09,bone,metal);
  box(x,4.009,-447.64,1.2,.036,.16,0xffefce,light)
 }
 const sx=-939.9;
 for(let j=0;j<9;j++)box(sx,-.76,-439.99-j*.47,5.4,.757+.121*(j+1),.49,0xe9dfd1,cement,0,1.7);
 for(const x of [sx-2.55,sx,sx+2.55]){
  const pt=(t,h)=>[x,.11+t*.98+h,-439.99-t*4.36];
  for(let k=0;k<=4;k++)tube(pt(k/4,-.11),pt(k/4,.98),.028,.03,dark,metal);
  for(const h of [.51,.98])tube(pt(0,h),pt(1,h),.035,.035,dark,metal)
 }
 for(let x of [-942.98,-950,-968,-979])shrubs(x,-446,x-4,-446,1.03,1.26,1.087);
 {
  const keep=seed;
  shrubs(-936.65,-445.18,-934.69,-445.18,.92,.93,1.087);
  seed=keep
 }
 foundation=null;
 // Make the driveway continuous from the kerb up to the crest and
 // down again to the parking lot, including its painted edge lines.
 for(const [a,b,h,k] of [[-437,-451,.193,.97],[-451,-461,.97,.158]]){
  for(const side of [-1,1]){
   const x=-925.86+side*3.67;
   quad(paint,[x-.088,h+.012,a],[x+.088,h+.012,a],[x+.088,k+.012,b],[x-.088,k+.012,b],0xe7ba49);
   quad(cement,[x,.099,a],[x,.099,b],[x,k,b],[x,h,a],0xd3c8b3)
  }
  quad(asphalt,[-929.53,h,a],[-922.19,h,a],[-922.19,k,b],[-929.53,k,b],0xe8e5df,1,2)
 }
 {
  const arrow=(x,z)=>[-924.27+x,.21+(-437-z)*.777/14,z];
  quad(paint,arrow(-.116,-446),arrow(.116,-446),arrow(.116,-443.5),arrow(-.116,-443.5),0xfbf7eb);
  for(const s of [-1,1])quad(paint,arrow(0,-442.48),arrow(0,-443.71),arrow(.79*s,-443.71),arrow(0,-442.48),0xfbf7eb)
 }
 for(let i=0;i<4;i++){
  let x=-987-i*6.12;
  for(let j=0;j<5;j++)box(x,.11,-443.8-j*.5,6.14,.17*(j+1),.53,0xe7d7c1,cement,0,1.5)
 }
 for(let [x,z,w,h] of [[-1088,-479,77,31],[-1100,-380,53,29],[-1189,-474,70,25],[-1167,-393,43,18]]){
  foundation=level(x,z);
  box(x,-4,z,w,h+4,48,0xbbae98,cement,0,5);
  for(let k=1;k<h-2;k+=3.41){
   box(x+w/2,k,z,.38,1.91,46,0x526777,glass);
   box(x,k,z+(z<-430?24:-24),w-2,1.91,.35,0x4d626a,glass)
  }
  foundation=null
 }
 // Street-front steps rise to a level forecourt. Treads meet the ramp used by the camera.
 for(let x=-897;x>-1012;x-=2){
  if(x< -951&&x> -967)continue;
  // Both sides of every joint share the same elevations. The street slopes,
  // the parapet crown does not follow the stepped terrain samples.
  for(const [z,depth,scale,tone] of [[-409.8,13.8,1,0xdfdcd9],[-416.72,.4,.7,0xd2d0c9]]){
   const point=(u,v,top)=>{
    const X=x+u,Z=z+depth*v*.5,grade=level(X,Z);
    return [X,top?max(.39,lerp(grade,plaza,scale)-grade+.129):.082,Z]
   };
   const A=point(-1,-1,true),B=point(1,-1,true),C=point(1,1,true),D=point(-1,1,true);
   quad(form,point(1,-1,false),point(-1,-1,false),A,B,tone,.82,(A[1]+B[1])*.204,.77);
   quad(form,A,D,C,B,tone,depth/2.45,.82);
   if(x===-951||x===-967||x===-897||x===-1011){
    const u=(x===-951||x===-1011)?-1:1;
    quad(form,point(u,-1,false),point(u,1,false),point(u,1,true),point(u,-1,true),tone,depth/2.45,A[1]/2.45)
   }
  }
  if((x<=-969&&x>=-1009||x<=-927&&x>=-949)&&x%4===-1){
   const height=plaza-level(x,-416.93),west=x<-965;
   for(let d of [-2,0]){
    const X=x+d,Z=-416.954;
    if(west){
     if((x+969)%8===0&&d===0){
      box(X+.92,.76,Z-.061,1.33,1.98,.09,0x477474,metal);
      box(X+.92,2.75,Z-.081,1.41,.09,.12,steel,metal)
     }
    }
    const p=(a,y)=>[X+a,.129+.7*(height-(a+d)*.077)+y,Z+.18];
    tube(p(0,-.17),p(0,1.14),.027,.027,steel,metal);
    if((x===-969||x===-929)&&!d)tube(p(2,-.17),p(2,1.14),.027,.027,steel,metal);
    for(let j=0;j<=5;j++)tube(p(0,.14+j*.202),p(2,.14+j*.202),j===5?.036:.012,j===5?.036:.012,steel,metal)
   }
  }
  if(x%4===-1){
   const keep=seed;
   shrubs(x+1.83,-417.64,x-2,-417.64,.94,1.04,.182);
   if(x===-969||x===-949)seed=keep
  }
 }
 foundation=street;
 for(let i=0;i<24;i++){
  let z=-417+i*13/24;let h=.15+4.18*(i+1)/24;
  // Continuous treads across the stair with sloped starter courses.
  let p=(x,Y,b)=>[x,Y+(x+960)*.077*(23-i)/23,z+b];
  quad(cement,p(-966,h,13/24),p(-952,h,13/24),p(-952,h,0),p(-966,h,0),0xc6bab0,14,.27);
  quad(cement,p(-966,h-.201,0),p(-952,h-.201,0),p(-952,h,0),p(-966,h,0),0xa19689,14,.13);
  quad(plain,p(-966,h+.006,.049),p(-952,h+.006,.049),p(-952,h+.006,0),p(-966,h+.006,0),0xbeb8ae);
 }
 for(let x of [-965.6,-962.7,-957.3,-952.4]){
  let adj=(x+960)*.077;
  for(let j=0;j<=6;j++){
   let y=lerp(adj,4.18,j/6),z=-416.8+j*2.1;
   tube([x,y,z],[x,y+1.21,z],.033,.032,dark,metal);
   if(j<6)for(let h of [.61,1.16])tube([x,y+h,z],[x,lerp(adj,4.18,(j+1)/6)+h,z+2.1],.038,.038,dark,metal)
  }
 }
 foundation=plaza;
 // Small planar cells let the eave volume cover the entry and colonnade independently.
 for(let i=0;i<39;i++)for(let j=0;j<24;j++)
  deck(courtPaver,-1010.5+i*3,-402.5+j*3,3,3,.122);
 
 box(-954,-7.92,-369,116,8,70,0xd2c9ba,cement,0,3);
 // Two lower wings and a bridge over the open entrance.
 for(let [x,w] of [[-994,34],[-915.5,39]]){
  box(x,0,-366,w,11.2,64,0x293c47,glass);
  for(let a=-w/2;a<=w/2;a+=1.84)box(x+a,.1,-398.17,.09,11.1,.16,steel,metal);
  box(x,4.83,-398.55,w,.44,1.48,bone,cement,0,2);
 }
 for(let j=0;j<33;j++){
  let z=-397.5+j*1.94;
  box(-976.91,.1,z,.19,11.08,.089,steel,metal);
  box(-935.13,.1,z,.19,11.08,.089,steel,metal)
 }
 for(let y of [1.08,3.56,5.09,8.43]){
  box(-976.86,y,-366,.24,.13,64,steel,metal);
  box(-935.14,y,-366,.24,.13,64,steel,metal)
 }
 for(let j=0;j<33;j++){
  let z=-397.5+j*1.94;
  box(-895.81,.13,z,.18,10.74,.101,0x929fa3,metal);
  if(j%4===0)box(-895.42,.12,z,.83,11.17,.58,bone,cement,0,2)
 }
 for(let y of [3.48,7.13,10.53])box(-895.75,y,-366,1.06,.29,64,bone,cement,0,2);
 for(let j=0;j<8;j++)box(-895.47,1.21,-396+j*7.7,.24,1.99,6.24,0x58656a,glass);
 // A continuous reveal around the two ends of the projecting brown volume.
 for(let side of [-1,1]){
  const x=-954+side*58.86;
  for(let k=0;k<14;k++)box(x,14.14,-408.06+1.8*k,.23,1.91,.078,0x403e3e,metal);
  for(let y of [11.78,15.98]){
   box(x-side*.29,y,-396.8,.43,2.46,24.24,0xf0fcff,copper,0,3.28);
   
  }
 }
 box(-954,5.1,-398.37,116,5.47,8.31,0x334d59,glass);
 // Horizontal silver cladding at the east end, separated by one glazing band.
 for(let y of [5.13,8.64]){
  box(-912,y,-402.86,31.6,1.91,.41,0xffffff,plain);
  for(let i=0;i<18;i++)box(-912,y+i*.106,-403.08,31.6,.024,.065,0xbdc4c0)
 }
 for(let x=-986;x<-927;x+=2.96){
  box(x,9.34,-402.598,1.12,.038,.072,0xfff4cf,light);
  box(x,8.77,-402.592,.73,.03,.073,0xfbeec6,light)
 }
 registerCover(-954,4.96,-398.37,116,8.49,0);
 box(-954,4.96,-398.37,116,.169,8.49,0xd2d0c7,form,0,2.46);
 for(let x=-979;x<-937;x+=3.4)box(x,4.926,-398.36,.18,.051,2,0xf9e3bc,light);
 for(let x=-1012;x<-895;x+=1.87)box(x,5.14,-402.59,.061,5.26,.108,steel,metal);
 for(let h of [5.01,5.58,9.85])box(-954,h,-402.67,116,.24,.33,bone,metal);
 box(-954,10.62,-396.7,117,1.24,24.8,0x957261,cement,0,3);
 box(-954,11.64,-396,117,6.61,24.9,0x425663,glass);
 for(let x=-1012;x<-895;x+=1.54)box(x,13.64,-408.55,.071,2.63,.16,0x514943);
 for(let y of [11.78,15.98]){
  box(-954,y,-396.8,117.66,2.46,24.32,0xf2ffff,copper,0,3.28);
  for(const z of [-409,-384.6])box(-954,y-.02,z,117.64,.065,.21,0x644940,metal);
 }
 for(let y of [11.61,14.24,15.88,18.42])box(-954,y,-408.93,117.84,.11,.53,0x563c32,metal);
 for(let i=0;i<46;i++)box(-1011.54+2.56*i,10.57,-405.88,.063,.065,6.42,0x634732,metal);
 for(let i=0;i<19;i++){
  let x=-1009.5+6.04*i;
  if(abs(x+960)<3)continue;
  tube([x,.07,-404.12],[x,11,-404.12],.355,.33,0xe7e5df,form,18);
  for(let y of [.144,10.31])tube([x,y,-404.12],[x,y+.24,-404.12],.398,.395,0xdad6ca,cement,14);
  deck(ao,x,-404.12,2.49,2.71,.184,0x000000);
  deck(ao,x,-404.12,1.73,1.73,.191,0x000000)
 }
 for(let x=-979;x<-935;x+=6.04){
  if(abs(x+960)<2.4)continue;
  tube([x,.13,-392.7],[x,10.66,-392.7],.333,.32,0xf8f7f0,form,20);
  deck(ao,x,-392.7,2,2,.156,0)
 }
 // A row of folded fabric flags hangs under the cantilever.
 let cloth=[0xc44943,0xf3e5c9,0x546dae,0xe9c760,0x40715e,0xd66b49,0xd7cebf,0xd3d8dc];
 for(let i=0;i<67;i++){
  let x=-993+i*.97;
  tube([x,10.68,-405.8],[x,10.68,-407.1],.026,.026,silverColor(),metal);
  for(let k=0;k<3;k++)for(let j=0;j<4;j++){
   let f=(a,b)=>[x+.103*a+.10*sin(b*1.91+i+a),10.61-b*.66,-405.83-.31*a+.086*b];
   quad(plain,f(j,k),f(j+1,k),f(j+1,k+1),f(j,k+1),new T.Color(cloth[(i*5+(i%3===0?j/2|0:k)+(i%4===1?3:0))%8]).multiplyScalar(1.46),1,1,.72)
  }
 }
 function silverColor(){return 0xa19787}
 // Keep the view of the glazed bridge clear above the main stair.
 // The open court has two oval palm beds, a bronze entry and visible upper galleries.
 const bronze=0x71554e;
 box(-981,-.1,-366,21,17,42,bronze,metal);
for(let z=-386.5;z<-345;z+=.82){
  const tone=new T.Color(bronze).multiplyScalar(1.07+.14*cos(z*15.63));
  box(-970.28,.15,z,.57,16.76,.812,tone,metal);
  box(-969.96,.15,z-.406,.071,16.76,.024,0x412f27,metal)
 }
 for(let x of [-970.14,-934.81]){
  let s=x<-960?1:-1;
  if(s<0)box(x+2.62,.03,-363,5,12,57,0x334b56,glass);
  for(let z=-389;z<-342;z+=2.1)if(s<0)box(x+.16*s,.1,z,.18,9.8,.086,bone,metal);
  if(s>0)continue;
  box(x+2.7*s,5.52,-364,5.72,.46,56,0xe7e5df,form,0,2);
  box(x+2.7*s,10.94,-364,6,.63,56,0x96745c,cement,0,2);
  for(let z=-389;z<=-340;z+=7){
   if(s<0&&z>-382&&z<-369)continue;
   deck(ao,x+s*5.19,z,1.54,1.54,.136,0);
   tube([x+s*5.19,.1,z],[x+s*5.19,11,z],.264,.254,0xe7e5df,form,14);
   deck(ao,x+s*5.19,z,2.7,2.7,.156,0)
  }
  // Deep copper sunshades have return faces and throw strip shadows on the
  // upper galleries. Keep an open eye-level band above the handrail.
  for(let y of [8.81,9.15,9.49,9.83,10.17,10.51,10.85]){
   box(x+s*5.66,y,-364,.58,.088,55.98,0xa55c39,metal);
   box(x+s*5.93,y,-364,.071,.14,55.98,0xcd8562,metal)
  }
  for(let j=0;j<=16;j++){
   const z=-391.87+j*3.48;
   box(x+s*5.55,7.11,z,.104,3.89,.099,0x775042,metal);
   box(x+s*4.72,5.385,z,1.36,.13,.25,0xded8c8,cement,0,1.76)
  }
  for(let y of [6.01,7.1])tube([x+s*5.48,y,-392],[x+s*5.48,y,-337],.038,.039,steel,metal);
  for(let z=-391;z<-337;z+=1.63)box(x+s*5.52,6,z,.059,1.1,.05,railColor(),metal)
 }
 function railColor(){return 0x535351}
 // Doors project out to the endpoint of the route.
 box(-970.24,0,-367,.16,4.78,15.17,0x514539,plain);
 box(-968.61,4.72,-367,3.6,11.98,24.53,bronze,metal);
 for(let z=-379;z<-354.8;z+=.84){
  box(-966.78,4.72,z,.057,11.99,.83,new T.Color(0x7b6058).multiplyScalar(1.12+.18*cos(z*31.4)),metal);
  box(-966.74,4.72,z+.41,.082,11.99,.022,0x473632,metal)
 }
 for(let side of [-1,1]){
  const z=-367+side*9.95;
  box(-968.63,.02,z,3.27,4.7,4.61,bronze,metal);
  box(-966.92,.17,z,.16,4.49,4.54,0x486270,glass);
  for(let y of [.16,1.15,2.19,3.41,4.61])box(-966.79,y,z,.137,.075,4.68,0xebe9df,metal);
  for(let j=-1.5;j<=1.5;j++)box(-966.79,.129,z+j*1.52,.121,4.59,.1,0xe9e5da,metal)
 }
 for(let x=-978;x<-938;x+=1.87){
  box(x,5.14,-394.13,.073,5.26,.148,steel,metal);
  for(let k=0;k<2;k++)box(x+.57,9.16+k*.6,-394.121,.86,.043,.12,0xfcf1d9,light)
 }
 for(let h of [5.01,5.58,9.85])box(-958,h,-394.07,40,.18,.31,bone,metal);
 for(let y of [2.19,3.41])box(-967.07,y,-367,.136,.081,15.1,0xf4efda);
 
 const vestibule=new T.MeshPhysicalMaterial({color:0xe5f4fc,roughness:.018,ior:1.52,thickness:.024,transmission:.94,side:T.DoubleSide,envMapIntensity:.13});
 vestibule.userData.door=true;glazing(vestibule,true);
 wall(vestibule,-967.17,-374.48,-967.17,-359.44,.17,4.57,0x8ab5cc);
 box(-968.6,.07,-367,2.71,.12,15.07,0x9d937f,cement,0,1.9);
 box(-968.68,4.61,-367,2.8,.12,15.1,0xc8c3b4);
 for(let j=0;j<9;j++){
  let z=-373.2+j*1.55;
  box(-968.39,4.55,z,2.1,.049,.176,0xffedce,light);
  box(-969.94,.21,z,.07,4.33,.083,0x846952)
 }
 box(-969.41,.2,-367,.86,1.12,5.2,0xad7e54,cement,0,2);
 box(-969.41,1.32,-367,1.1,.09,5.37,bone);
 sign('MOORE   •   INFORMATION',-969.8,2.6,-367,4.1,.42,PI/2,'#4b2525');
 for(let z of [-366.68,-367.32])box(-969.24,1.46,z,.11,.4,.52,0x252d33,metal);
 for(let z of [-374.4,-359.62])box(-968.6,.08,z,2.7,4.66,.24,bone,cement,0,2);
 for(let z=-374;z<=-360;z+=1.52){
  box(-967.12,.08,z,.16,4.74,.093,bone,metal);
  if(z< -360)box(-967.1,1.13,z+.77,.11,.069,1.42,steel,metal)
 }
 for(let y of [.17,3.26,4.63])box(-967.12,y,-367,.13,.129,15.09,bone,metal);
 box(-967.073,.23,-367,.071,3.04,.047,0x797974,metal);
 for(let z of [-367.19,-366.81]){
  tube([-966.94,.76,z],[-966.94,1.69,z],.032,.032,silverColor(),metal,10);
  for(let y of [.84,1.6])tube([-967.15,y,z],[-966.94,y,z],.03,.03,silverColor(),metal,8)
 }


 box(-952,0,-338,39,11.8,6,0x3f5258,glass);
 for(let y of [3.75,7.52,11.29]){
  box(-952,y,-341.68,39.4,.21,1.84,0xe6dccd,cement,0,2.43);
  box(-952,y+.17,-342.58,39.4,.178,.16,0x7c4937,metal)
 }
 for(let x of [-970.97,-963,-955,-947,-939,-933.19])tube([x,.14,-342.04],[x,11.46,-342.04],.187,.177,bone,cement,10);
 for(let j=0;j<20;j++){
  let x=-970+1.89*j;
  box(x,.14,-341.24,.108,11.73,.167,bone,metal)
 }
 for(let y of [3.8,7.6,11.4])box(-952,y,-341.23,39,.17,.25,bone,metal);
 // East gallery stair visible in the 2016 courtyard panorama.
 for(let j=0;j<34;j++){
  const z=-365.9-j*.67,y=.14+(j+1)*.158;
  box(-935.2,y-.27,z,3.68,.27,.681,0xd4d0c4,cement,0,2.56);
  if(j%3===0)tube([-937.09,y-.35,z],[-937.09,y+1.09,z],.037,.037,steel,metal);
 }
 for(let x of [-937.14,-933.31]){
  for(let i=0;i<11;i++)tube([x,.304+.104*i,-365.58],[x,5.6+.104*i,-388.54],.044,.044,i===10?steel:0x965937,metal);
  quad(plain,[x,-.34,-365.58],[x,4.96,-388.54],[x,5.59,-388.54],[x,.30,-365.58],0xe7e4da)
 }
 // Slender twisting metal sculpture on a low square stone plinth.
 box(-940.11,.13,-367.2,1.13,.49,1.02,0xc6beb4,cement,0,1.32);
 const ribbon=(t,d)=>[-940.11+.21*sin(t*8.9)+d*cos(t*15),.61+4.69*t,-367.2+.42*sin(t*6.98)+d*sin(t*15)];
 for(let j=0;j<20;j++){
  let t=j/20,T=t+.05,r=.145*(1.-.73*t);
  quad(metal,ribbon(t,-r),ribbon(t,r),ribbon(T,r),ribbon(T,-r),j%3===0?0x8d8984:0xe8e6de);
  tube(ribbon(t,r),ribbon(T,r),.02,.018,steel,metal)
 }
 for(let [x,z] of [[-954.71,-367.43],[-943.75,-374.75]]){
  for(let i=0;i<48;i++){
   const f=(k,r=1,y=.135)=>[x+4.27*r*sin(k*PI/24),y,z+5.59*r*cos(k*PI/24)];
   quad(gravel,f(i),f(i+1),[x,.135,z],[x,.135,z],0xf3f4ff,.62,3);
   quad(plain,f(i,1.006,.137),f(i+1,1.006,.137),f(i+1,.998,.137),f(i,.998,.137),0x676362);
  }
  for(let [a,b] of [[-2.3,.23],[-1,2.91],[.3,-1.87],[2.6,1.1],[2,-2.86],[-1.63,-3.06],[.91,3.63]])palm(x+a*(x>-950?.78:1),z+b,5.22+rand()*2.85)
 }
 for(let z of [-390,-354]){
  place('park-bench',-963,z,-PI/2,1,.145);deck(ao,-963,z,1.73,3.1,.151,0)
 }
 foundation=null;
 for(let j=0;j<3;j++)tree(-900-j*9,-418,5.6+rand()*1.6,true,true);
 {
  const keep=seed;
  for(let x of [-974.18,-982.51])tree(x,-418.84,5.51+sin(x),true,true);
  seed=keep
 }
 // A continuous curved bed under the palmettos joins the existing hedge.
 for(const [start,end] of [[-899,-946.8],[-970.39,-1005.34]]){
  const n=Math.ceil(start-end);
  const edge=(i,y,b)=>{
   const u=i/n,x=lerp(start,end,u),r=min(1,min(i,n-i)*.62);
   return [x,y,-417.13-r*(b+.19*sin(x*.51)+.12*cos(x*.82))]
  };
  for(let i=0;i<n;i++){
   quad(mulch,edge(i,.181,0),edge(i+1,.181,0),edge(i+1,.181,2.08),edge(i,.181,2.08),0xdcc3a8,.81,1.86);
   quad(cement,edge(i,.187,2.08),edge(i+1,.187,2.08),edge(i+1,.187,2.136),edge(i,.187,2.136),0x9b8870)
  }
 }
 // Low palmetto leaves along the base of the street-front retaining wall.
 for(let i=0;i<36;i++){
  const x=-900-i*2.94+.85*sin(2.37*i),z=-418.31+.48*cos(i*1.21);
  if(x< -946&&x>-974)continue;
  deck(ao,x,z,1.85,1.56,.193,0x110d09);
  for(let j=0;j<72;j++){
   const a=2.4*j+1.19*i,r=.4+1.18*rand(),h=(.79+1.54*rand())*(1.0+.27*cos(i*2.45));
   const f=(t,d,u=0)=>[x+r*t*cos(a)+d*sin(a),.181+h*t-.47*max(0,t-.71)*3.4+u,z+r*t*sin(a)-d*cos(a)];
   const color=pick([0x758a56,0x839864,0x38522e,0x536944,0x55734b]);
   quad(plain,f(0,0),f(.63,-.042),f(.72,0),f(.63,.042),color);
   for(let k=-2;k<=2;k++){
    const w=.046+.018*sin(j*31.8),top=1-.03*abs(k)+.057*sin(k*2.4+i);
    quad(plain,f(.56,0),f(.76,(k-.52)*w,-abs(k)*.034),f(top,k*w*1.74,-abs(k)*.078),f(.76,(k+.52)*w,-abs(k)*.034),color,1,1,.59)
   }
  }
 }
}

 function palm(x,z,h){
  const lean=x*.73+z*.79;
  const center=y=>[x+.39*cos(lean)*(y/h)**2,y,z+.31*sin(lean)*(y/h)**2];
  const [cx,,cz]=center(h);
  const radius=y=>.205-.049*(y/h)+.124*Math.exp(-2.4*y)+.053*Math.exp(-2*(h-y));
  if(x< -900){
   const n=18,rows=Math.ceil(h/.217);
   const trunk=(i,j,r)=>{
    const angle=i*2*PI/n,y=h*j/rows+.018*sin(3*angle+j*.79);
    const [a,,b]=center(y),rad=radius(y)*(r+.041*sin(5*angle+lean)+.019*sin(j*3.41+i));
    return [a+rad*cos(angle),y,b+rad*sin(angle)]
   };
   for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
    const a=trunk(i,j,1.032),b=trunk(i+1,j,1.032),c=trunk(i+1,j+1,.985),d=trunk(i,j+1,.985);
    const tone=new T.Color(0xf1e1cc).multiplyScalar(.97+.069*cos(j*.88+lean)+.045*sin(i*1.31));
    quad(bark,a,b,c,d,tone,1/n,.12,.73);
    const u=batch(bark,a[0],a[2]).uv;
    for(let k=0;k<8;k+=2){u[u.length+k-8]+=i/n;u[u.length+k-7]+=j*.12}
    quad(bark,d,c,trunk(i+1,j+1,1.032),trunk(i,j+1,1.032),0xc6a783,.09,.012,.88)
   }
  }else{
   for(let j=0;j<10;j++){
    const lo=h*j/10,hi=h*(j+1)/10;
    tube(center(lo),center(hi),radius(lo),radius(hi),0xe8c898,bark,14)
   }
   for(let y=.32;y<h;y+=.195+.034*sin(y*14+lean))tube(center(y),center(y+.086),radius(y)+.017,radius(y+.086),0xac9375,bark,12)
  }
  deck(ao,x,z,2.3,2.3,.171,0);
  // Fan segments share a petiole and a folded base, then split and droop.
  for(let j=0;j<33;j++){
   const a=2.39996*j+lean,tilt=1.24-j*.069+.082*cos(a*7),r=1.98+rand()*.91;
   const c=pick([0x677836,0x698140,0x43592d,0x344627,0x7e8e45,0x767c43]);
   const frond=(t,d,fold=0)=>{
    const along=r*t*cos(tilt)-.44*d*d,drop=(.43+.19*cos(a))*max(0,t-.56)**2*5;
    return [cx+cos(a)*along-sin(a)*d,h+r*t*sin(tilt)+.29*sin(PI*t)-drop-.35*abs(d)+fold,cz+sin(a)*along+cos(a)*d]
   };
   tube(frond(0,0),frond(.21,0),.063,.034,0x71643c,plain,6);
   tube(frond(.21,0),frond(.45,0),.034,.019,c,plain,5);
   for(let k=0;k<26;k++){
    const d=(k-12.5)*.078,length=.902+rand()*.19-.13*d*d;
    const shade=new T.Color(c).multiplyScalar(.91+.22*cos(k*PI)+.12*sin(a));
    const f=(t,u)=>frond(t,(d+u)*max(0,t-.42)*1.75,.046*cos(k*PI)*max(0,1-abs(t-.68)*4));
    const l=f(.713,-.039),m=f(.713,.039),tip=f(length,0);
    quad(plain,frond(.415,0),f(.554,-.039),l,m,shade,1,1,.73);
    quad(plain,l,tip,tip,m,shade,1,1,.89)
   }
  }
 }

