import * as T from 'three';

// Evergreen shrubs. Shared meshes keep the same branch directions and height
// at each distance. Even the distant silhouettes are solid volumes.
function shrubForm(variant,detail){
 let seed=932761+variant*743;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const {sin,cos,sqrt,PI}=Math,V=T.Vector3;
 const pos=[],colors=[],index=[],uv=[];
 function vert(p,c,gain=1){
  uv.push(0,0);colors.push(c.r*gain,c.g*gain,c.b*gain);pos.push(p.x,p.y,p.z);return pos.length/3-1
 }
 function stem(a,b,r){
  const n=b.clone().sub(a).normalize(),v=new V(n.z,0,-n.x).normalize(),w=n.clone().cross(v);
  const c=new T.Color(0x63432c),k=pos.length/3;
  for(let j=0;j<4;j++){
   let off=v.clone().multiplyScalar(cos(j*PI/2)*r).addScaledVector(w,sin(j*PI/2)*r);
   vert(a.clone().add(off),c,.52);vert(b.clone().addScaledVector(off,.3),c,.88);
   const i=k+2*j,l=k+2*((j+1)%4);index.push(i,l,l+1,i,l+1,i+1)
  }
 }
 const core=new T.IcosahedronGeometry(1,detail===0?1:2).attributes.position;
 const dark=new T.Color([0x32431f,0x273e1c,0x3c4a1f][variant]);
 for(let i=0;i<core.count;i++){
  const x=core.getX(i),y=core.getY(i),z=core.getZ(i);
  let wobble=1+.16*sin(9*x+variant)*cos(6*z-3*y)+.1*cos(13*z+y*7);
  index.push(vert(new V(x*.32*wobble,.437+y*.347*wobble,z*.32*wobble),dark,(.87+.46*y)*wobble))
 }
 const shoots=detail===2?155:detail===1?85:34;
 const palette=[0x617f34,0x4b752f,0x708434];
 for(let i=0;i<shoots;i++){
  let az=i*2.39996+variant+.14*sin(i*13),y=.5+.435*sin(i*1.764+.1*variant);
  let r=sqrt(1-((y-.51)*1.87)**2)*(.505+.064*sin(az*5+y*9)+.037*cos(i*17));
  let tip=new V(cos(az)*r,y+.03*sin(i*83),sin(az)*r);
  let fork=new V(tip.x*.51,.12+.45*y,tip.z*.51);
  if(detail>0){
   if(i%3===0)stem(new V(.05*cos(i),0,.05*sin(i)),fork,.012);
   stem(fork,tip,.006)
  }
  // Leaves spiral up a shoot. Two halves meet at the raised midrib and
  // curl down at the tip. The two sides catch different amounts of sky.
  let count=detail===2?12:detail===1?8:5;
  for(let j=0;j<count;j++){
   let t=1-j*.71/count;
   let a=az+j*2.39996+i*1.41+random()*.47,lean=.32+random()*.78-.29*(1-y);
   const len=(.088+.069*random())*(detail===2?1:detail===1?1.21:1.47);
   const half=len*(.194+.094*random());
   let center=fork.clone().lerp(tip,t);
   const dir=new V(cos(a)*cos(lean),sin(lean),sin(a)*cos(lean));
   let v=new V(-sin(a),0,cos(a)).applyAxisAngle(dir,random()*1.37-.685);
   const point=(u,w,h)=>{let p=center.clone().addScaledVector(dir,u*len).addScaledVector(v,w*half);p.y+=h*len;return p};
   const c=new T.Color(palette[variant]).multiplyScalar((.25+.75*y)*(.54+random()*.57)*(.46+.75*t));
   if(j===0||j===2)c.lerp(new T.Color(0x97a546),.24*y);
   let k=vert(center,c,.48);
   vert(point(.38,-1,-.005),c,.77);vert(point(.43,0,.08),c,1.16);vert(point(.41,1,.02),c,.86);
   vert(point(.77,-.71,-.06),c);vert(point(.76,.68,-.08),c,.93);vert(point(1,0,-.21),c,1.03);
   uv.splice(uv.length-14,14,.5,.01,0,.38,.5,.43,1,.41,.145,.77,.84,.76,.5,1);
   index.push(k,k+1,k+2,k,k+2,k+3,k+1,k+4,k+2,k+2,k+5,k+3,k+4,k+6,k+2,k+2,k+6,k+5)
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();return g
}
export function buildShrubs(scene,plants){
 const mat=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.74});
 mat.shadowSide=T.DoubleSide;mat.userData.skipCapture=true;
 // Use the actual leaf coordinates for the midrib and secondary veins.
 // Suppress smaller structures when projected below a pixel.
 mat.onBeforeCompile=s=>{
  s.vertexShader='varying vec2 blade;\n'+s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n blade=uv;');
  s.fragmentShader='varying vec2 blade;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float width=length(fwidth(blade));
   float x=abs(blade.x-.5);
   float ridge=1.-smoothstep(.01,.023+width*.55,x);
   float vein=1.-smoothstep(.01,.09+width,abs(fract((blade.y-x*.45)*8.)-.5));
   float detail=(1.-smoothstep(.029,.18,width))*step(.002,blade.y);
   diffuseColor.rgb*=1.+detail*(.34*ridge+.103*vein+.068*sin(blade.x*71.+blade.y*28.));
  `)
 };
 const tiles=new Map(),forms=new Map(),groups=[],temp=new T.Object3D();
 for(let row of plants){
  const {x,z,style}=row,key=[Math.floor(x/16),Math.floor(z/16),style].join();
  if(!tiles.has(key))tiles.set(key,[]);
  tiles.get(key).push(row)
 }
 for(let list of tiles.values()){
  const style=list[0].style;
  let lods=[];
  for(let d=0;d<3;d++){
   const key=style*3+d;
   if(!forms.has(key))forms.set(key,shrubForm(style,d));
   const obj=new T.InstancedMesh(forms.get(key),mat,list.length);
   list.forEach(({x,y,z,height,width,angle,gain},i)=>{
    temp.position.set(x,y,z);temp.rotation.y=angle;temp.scale.set(width,height,width*.926);temp.updateMatrix();
    obj.setMatrixAt(i,temp.matrix);obj.setColorAt(i,new T.Color(gain,gain,gain))
   });
   obj.castShadow=d>0;obj.receiveShadow=true;obj.visible=false;scene.add(obj);lods.push(obj)
  }
  groups.push({lods,list})
 }
 return function showShrubs(x,z,near,medium){
  for(const {list,lods} of groups){
   let r=1e6;
   for(const p of list)r=Math.min(r,(x-p.x)**2+(z-p.z)**2);
   const d=r<near*near?2:r<medium*medium?1:r<135*135?0:-1;
   for(let i=0;i<3;i++)lods[i].visible=i===d
  }
 }
}
