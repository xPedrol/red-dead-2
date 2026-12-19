import {sunset} from './sunset.js'
import {burnPhotos} from './photo-burn.js'
import {software} from './software.js'
import {finishSteel} from './steel.js'
import {createShot} from './shot.js'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {camp} from "./camp.js"
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],cl=x=>Math.max(0,Math.min(1,x)),mix=(a,b,t)=>a+(b-a)*t,ss=x=>(x=cl(x),x*x*(3-2*x)),range=(p,a,b)=>ss((p-a)/(b-a)),V=(...x)=>new T.Vector3(...x)
const art=$('#historia'),colt=$('#colt'),wall=$('.wall'),stage=$('.exhibit'),prints=all('.prints img'),bg=all('.scenery img'),marks=all('.marks button'),small=matchMedia('(max-width:1023px)'),reduced=matchMedia('(prefers-reduced-motion:reduce)')
const steps=[0,.166,.32,.406,.492,.578,.664,.75,.836,.973]
const names=['Conjunto','Vista aberta','Cano','Alavanca','Consola','Tambor','Armação','Madrepérola','Reunião','Final']
let render3d,loading=false,requested=false,now=0
function travel(el,p){let y=el.getBoundingClientRect().top+scrollY+(el.offsetHeight-el.firstElementChild.offsetHeight)*cl(p);if(window.main?.scroller)window.main.scroller.scrollTop(y);else scrollTo(0,y)}
const lines=steps.map((p,i)=>{let b=document.createElement('button');b.ariaLabel=names[i];b.title=names[i];b.onclick=()=>travel(colt,p||.035);$('.lines3d').append(b);return b})
marks.forEach((m,i)=>m.onclick=()=>travel(art,i/12))
function animate(){
 requested=false
 let r=art.getBoundingClientRect(),h=wall.offsetHeight
 if(r.top<innerHeight&&r.bottom>0){
 let t=cl(-r.top/(r.height-h))*12,idx=Math.min(12,Math.floor(t)),u=t-idx,k=u,a=mix(105,-25,k)
 wall.style.setProperty('--open',(0)+'%')
 let title=$('.wall h2');title.style.transform='translateY('+(-110*range(t,.04,.66))+'%)'
 prints.forEach((image,i)=>{let show=i===idx||i===idx+1;if(Math.abs(i-idx)<=2&&!image.dataset.prepared){image.dataset.prepared='yes';image.decode().catch(()=>{})}image.style.visibility=show?'visible':'hidden';if(show){image.style.clipPath='none';image.style.transform='translate3d(0,'+(i-idx-(idx<12?k:0))*99.93+'%,0)'}marks[i].style.setProperty('--fill',i<=idx?'100%':'0%')})
  $('.plate output').textContent=String(Math.min(13,idx+1+(k>.55?1:0))).padStart(2,'0')+' / 13'
 }
 let box=colt.getBoundingClientRect()
 if(box.top<innerHeight*6&&box.bottom>0&&!loading)loadModel()
 if(box.top>innerHeight||box.bottom<0)return
 const p=now=cl(-box.top/(box.height-stage.offsetHeight))
 let q=p*5
 bg.forEach((image,i)=>{let show=Math.abs(i-q)<=1.18;image.style.visibility=show?'visible':'hidden';if(show){image.style.opacity=1;image.style.transform='translate3d(0,'+((i-q)*86)+'%,0)';image.style.clipPath=i?'polygon(0 0,100% 12%,100% 100%,0 100%)':'none'}})
 lines.forEach((b,i)=>b.style.setProperty('--fill',100*cl((p-steps[i])/((steps[i+1]||1)-steps[i]))+'%'))
 $('.brand3d').style.opacity=.8*(1-range(p,.025,.125)+range(p,.917,.97))
 render3d?.(p)
}
function request(){if(!requested){requested=true;requestAnimationFrame(animate)}}
addEventListener('resize',request);addEventListener('scroll',request,{passive:true});animate()
async function loadModel(){
 loading=true
 const root=$('.model')
 root.setAttribute('aria-busy','true')
 for(let attempt=0;attempt<3;attempt++){
  try{
   await init(attempt===2)
   root.removeAttribute('aria-busy')
   request()
   return
  }catch(error){
   console.warn('Paterson',error)
   render3d=null
   stage.querySelector('.orbitHint')?.remove()
   if(attempt<2)await new Promise(resolve=>setTimeout(resolve,400*(attempt+1)))
  }
 }
 root.removeAttribute('aria-busy')
 const retry=document.createElement('button')
 retry.style.cssText='position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);background:#791008;color:white;padding:18px'
 retry.textContent='Recarregar modelo 3D'
 retry.onclick=()=>{retry.remove();loadModel()}
 root.replaceChildren(retry)
}
async function init(useSoftware){
 const root=$('.model')
 let renderer
 if(useSoftware)renderer=software()
 else try{
  const canvas=document.createElement('canvas')
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'})
  if(!context)throw new Error('WebGL unavailable')
  renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true})
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.16
 }catch{renderer=software()}
 // Preserve depth precision between the drum and its thin front inserts.
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(32,1,12,16000),rig=new T.Group()
 scene.add(rig)
 if(renderer.isWebGLRenderer){
  try{const pm=new T.PMREMGenerator(renderer),room=new RoomEnvironment()
  scene.environment=pm.fromScene(room,.03).texture;scene.environmentIntensity=1.22;room.dispose();pm.dispose()}catch{renderer=software()}
 }
 function light(c,n,x,y,z){const l=new T.DirectionalLight(c,n);l.position.set(x,y,z);scene.add(l)}
 light(0xffe4bb,2.1,-3,6,5);light(0xffab6b,3.7,2,4,-3);light(0xbbddff,1.45,4,-1,3)
 const raw=atob('__GLB__'),bytes=new Uint8Array(raw.length)
 for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
 let gltf
 try{gltf=await new GLTFLoader().parseAsync(bytes.buffer.slice(0),'')}
 catch(error){
  console.warn(error)
  const size=new DataView(bytes.buffer).getUint32(12,true)
  const data=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+size)))
  delete data.images;delete data.textures
  data.materials=data.materials.map(()=>({pbrMetallicRoughness:{baseColorFactor:[.38,.34,.31,1],metallicFactor:.7,roughnessFactor:.4}}))
  bytes.fill(32,20,20+size);bytes.set(new TextEncoder().encode(JSON.stringify(data)),20)
  gltf=await new GLTFLoader().parseAsync(bytes.buffer,'')
 }
 const parts=gltf.scene.children[0].children.slice()
 await finishSteel(gltf,parts,renderer.isWebGLRenderer)
 const groups=Array.from({length:6},()=>new T.Group())
 parts.forEach((mesh,i)=>{
 let j=i<=4?0:i>=6&&i<=9?1:i===5||i>=44&&i<=46?2:i>=10&&i<=22?3:i>=23&&i<=26||i>=38&&i<=43?4:5
 groups[j].add(mesh)
 })
 const centers=groups.map(g=>{let center=new T.Box3().setFromObject(g).getCenter(V());g.children.forEach(o=>o.position.sub(center));rig.add(g);return center.sub(V(603,-416,0))})
 const offsets=[[-145,70,-35],[-112,-142,170],[-38,4,-8],[35,88,78],[115,16,-25],[177,-71,57]]
 const turns=[[.1,-.3,.02],[-.3,.38,-.18],[.26,-.24,.2],[-.16,-.65,.14],[.17,.31,-.11],[-.28,-.18,.04]]
 const stations=[[-85,5,0],[31,-52,-340],[-36,21,-700],[34,0,-1080],[-24,42,-1460],[35,-42,-1880]]
 const close=[610,430,352,226,379,355],radii=[180,110,100,50,102,96]
 let W,H
 let yawUser=0,pitchUser=0,drag=null,manual=false,sway=0,tilt=0
 const hint=document.createElement('span');hint.className='orbitHint';hint.textContent='↔  Arraste para girar'
 stage.append(hint)
 function bind(){
  const canvas=renderer.domElement
  root.replaceChildren(canvas);root.dataset.engine=renderer.isWebGLRenderer?'webgl':'cpu'
  canvas.tabIndex=0;canvas.setAttribute('aria-label','Gire o Colt com o mouse ou as setas. Clique duas vezes para restaurar a vista.')
  canvas.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return
   drag={x:e.clientX,y:e.clientY,id:e.pointerId}
   manual=true
   try{canvas.setPointerCapture(e.pointerId)}catch{}
   canvas.classList.add('turning');hint.hidden=true
  }
  canvas.onpointermove=e=>{
   if(drag?.id!==e.pointerId)return
   let speed=5.4/Math.min(900,root.clientWidth)
   yawUser+=(e.clientX-drag.x)*speed;pitchUser+=(e.clientY-drag.y)*speed
   drag.x=e.clientX;drag.y=e.clientY;request()
  }
  canvas.onpointercancel=canvas.onlostpointercapture=canvas.onpointerup=()=>{drag=null;canvas.classList.remove('turning')}
  canvas.ondblclick=()=>{manual=false;yawUser=pitchUser=0;request()}
  canvas.onkeydown=e=>{
   if(!['ArrowRight','ArrowLeft','ArrowUp','ArrowDown','Home'].includes(e.key))return
   e.preventDefault()
   manual=e.key!=='Home';if(e.key==='Home')yawUser=pitchUser=0
   else if(e.key==='ArrowRight'||e.key==='ArrowLeft')yawUser+=e.key==='ArrowRight'?.18:-.18
   else pitchUser+=e.key==='ArrowDown'?.18:-.18
   hint.hidden=true;request()
  }
  canvas.addEventListener('webglcontextlost',()=>{if(renderer.domElement===canvas)fallback()},{once:true})
 }
 function fallback(){
  drag=null;renderer=software();W=0;bind();request()
 }
 bind()
 const userQ=new T.Quaternion(),rotation=new T.Euler(0,0,0,'YXZ')
 const assembled=.917
 const shot=createShot(stage,rig,cam,parts[3],reduced)
 render3d=p=>{
 if(W!==root.clientWidth||H!==root.clientHeight){W=root.clientWidth;H=root.clientHeight;renderer.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix()}
 let ratio=W/H,mobile=ratio<1,rot=mobile?.72:.16
 let split=range(p,.023,.168)*(1-range(p,.831,assembled)),fly=range(p,.168,.32)*(1-range(p,.75,.831))
 let track=cl((p-.32)/.43)*5,at=Math.min(4,Math.floor(track)),f=track-at
 f=.22*f+.78*ss(f)
 const index=at+f,whole=Math.max(1370,2040/ratio)*(1+split*.39)*(mobile?.93:1)
 const z0=mix(stations[at][2],stations[at+1][2],f)
 const baseDist=mix(close[at],close[at+1],f)*Math.max(1.08,1/ratio)*(mobile?1.52:1.32)
 let radius=baseDist*(1+.14*Math.sin(f*Math.PI))
 cam.position.set(0,0,mix(whole,z0+radius,fly));cam.lookAt(0,0,cam.position.z-300)
 rig.position.set(mobile?0:35*(1-fly),0,z0*fly)
 rig.rotation.set((.09*Math.cos(9*p))*(1-fly),mix(-.48,.41,range(p,0,.955))+.3*Math.sin(p*17)*(1-fly),mix(rot,-rot*.85,range(p,.12,.88))*(1-fly))
 groups.forEach((g,i)=>{
 const home=centers[i].clone().addScaledVector(V(...offsets[i]),split)
 const dist=i-index,side=(i%2?1:-1),target=V(...stations[i])
 target.x=target.x*.34+Math.sin(dist*1.6)*side*58
 target.y=target.y*.25-dist*Math.min(mobile?460:350,radius*.49)*(1-.26*Math.sin(f*Math.PI)**2)
 target.z=Math.max(-620,Math.min(385,target.z-z0))
 g.position.copy(home).lerp(target,fly)
 let [rx,ry,rz]=turns[i],pitch=.22*Math.sin(index*2+i*2),yaw=(i===3?-.52:ry)+.7*Math.sin((index-i)*2.6)
 g.rotation.set(mix(rx*split,pitch,fly),mix(ry*split,yaw,fly),mix(rz*split,(mobile?.49:.18)*side+.18*Math.sin(index*1.9),fly))
 const scale=1-fly*.78*range(Math.abs(dist),1.12,2.5)
 g.scale.setScalar(scale)
 })

 userQ.setFromEuler(rotation.set(pitchUser+tilt,yawUser+sway,0,'YXZ'))
 rig.quaternion.premultiply(new T.Quaternion().slerp(userQ,1-fly))
 if(fly>0)for(const g of groups)g.quaternion.premultiply(new T.Quaternion().slerp(userQ,fly))
 hint.style.opacity=String(1-range(p,.06,.14))
 shot.update(p,assembled,W,H)
 try{renderer.render(scene,cam)}catch(err){if(!renderer.isWebGLRenderer)throw err;fallback()}
 }
 render3d(now)
 let last=0,frame=0,phase=0
 function tick(t){
  frame=requestAnimationFrame(tick)
  if(t-last<(renderer.isWebGLRenderer?(shot.active?15:32):75))return
  const elapsed=Math.min(110,t-last);last=t
  const rect=colt.getBoundingClientRect()
  if(rect.bottom<=0||rect.top>=innerHeight)return
  if(now!==cl(-rect.top/(rect.height-stage.offsetHeight))){request();return}
  if(requested||(!shot.active&&(manual||reduced.matches)))return
  if(!manual&&!reduced.matches){
   phase+=elapsed*.001
   sway=.22*Math.sin(phase*.88);tilt=.065*Math.sin(phase*1.35)
  }
  render3d(now)
 }
 new IntersectionObserver(([entry])=>{
  cancelAnimationFrame(frame)
  if(entry.isIntersecting){request();frame=requestAnimationFrame(tick)}
 }).observe(colt)
}



const startAt=new URLSearchParams(location.search).get('ver')
if(['colt','luz'].includes(startAt)){
 const timer=setInterval(()=>{
 if(!window.main?.introFinished)return
 clearInterval(timer)
 travel(startAt==='colt'?colt:art,startAt==='colt'?.027:0)
 },80)
}


const mosaic=document.querySelector('#mosaico'),mount=mosaic.firstElementChild,cards=[...mount.querySelectorAll('button')]
const winds=[-1.2,.92,-.75,1.4,-1.05,.83],angles=[-3,2,-1,3,-2,1.8]
const skipMotion=matchMedia('(prefers-reduced-motion:reduce)')
let redraw=false
function movePhotos(){
 redraw=false
 const box=mosaic.getBoundingClientRect(),vh=mount.offsetHeight
 if(box.top>vh||box.bottom<0)return
 const q=Math.max(0,Math.min(1,-box.top/(box.height-vh)))
 const start=small.matches?1:range(q,0,.21)
 mount.style.clipPath='polygon(0 0,'+(start*127-23)+'% 0,'+(start*127-4)+'% 100%,0 100%)'
 cards.forEach((b,i)=>{
 let drift=skipMotion.matches?0:(q-.55)*winds[i]
 b.style.setProperty('--sway',drift*23+'vh')
 b.style.setProperty('--tilt',angles[i]*(.58+drift*1.9)+'deg')
 b.style.setProperty('--travel',-drift*12+'%')
 b.style.setProperty('--lens',1.18+Math.abs(drift)*.29)
 })
}
cards.forEach(b=>{
 
 b.onpointermove=e=>{
 if(skipMotion.matches||e.pointerType==='touch')return
 const r=b.getBoundingClientRect()
 b.style.setProperty('--x',((e.clientX-r.left)/r.width-.5)*-12+'%')
 b.style.setProperty('--y',((e.clientY-r.top)/r.height-.5)*-12+'%')
 }
})
burnPhotos(cards)
function photoScroll(){if(!redraw){redraw=true;requestAnimationFrame(movePhotos)}}
addEventListener('scroll',photoScroll,{passive:true});addEventListener('resize',photoScroll);movePhotos()
const sparks=document.createElement('div')
sparks.className='embers';sparks.ariaHidden='true';document.body.append(sparks)
let seed=1899
const random=()=>((seed=seed*16807%2147483647)/2147483647)
for(let i=0;i<(innerWidth<720?24:49);i++){
 const spark=document.createElement('i'),z=random(),dx=(random()-.42)*22
 spark.style.cssText='left:'+random()*100+'%;width:'+(1+z*1.9)+'px;height:'+(1.4+z*3.1)+'px;--wind:'+dx+'vw;--wobble:'+(dx*.5+(random()-.5)*9)+'vw;--light:'+(.45+z*.55)+';animation-duration:'+(6.2+random()*9)+'s;animation-delay:-'+random()*18+'s'
 sparks.append(spark)
}
if(startAt==='mosaico'){
 const timer=setInterval(()=>{if(window.main?.introFinished){clearInterval(timer);travel(mosaic,.54)}},80)
}



camp(travel,startAt)

sunset(startAt)
