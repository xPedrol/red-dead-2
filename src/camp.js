import * as T from 'three'
import {software} from './software.js'
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>(x=clamp(x),x*x*(3-2*x)),pi=Math.PI
let seed=1889
function rnd(){return (seed=seed*16807%2147483647)/2147483647}
function surface(w,h){let c=document.createElement('canvas');c.width=w;c.height=h;return c}
const field=Float32Array.from({length:65536},rnd)
export function noise(x,y){
 let a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b
 u=u*u*(3-2*u);v=v*v*(3-2*v)
 const p=(a+b*256)&65535
 return (field[p]*(1-u)+field[(p+1)&65535]*u)*(1-v)+(field[(p+256)&65535]*(1-u)+field[(p+257)&65535]*u)*v
}
function cloth(canvas){
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace
 return tex
}
export function fireTexture(){
 const W=156,H=172,canvas=surface(W,H),ctx=canvas.getContext('2d'),image=ctx.createImageData(W,H),d=image.data
 const tex=cloth(canvas);tex.generateMipmaps=false;tex.minFilter=T.LinearFilter
 function tick(time,flare){
  let t=time*2.65
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
   const at=(j*W+i)*4,y=(H-j)/H,x=i/W*2-1
   const a=noise(3*x+10,2.6*y-t),b=noise(6*x+114,5*y-t*1.4),c=noise(17*x,7*y-2.4*t)
   let warped=x+(a-.5)*(.17+.65*y)+(b-.5)*.15+Math.sin(t*.56)*y*.12
   let f=noise(6.7*warped+3,3.8*y-t*1.53)+.47*noise(15*warped,7*y-t*2.3)+.23*c
   let heat=(1-y)*1.58-Math.abs(warped)*(1.4-.37*y)+.89*(f-.95)+.35*(a-.4)-.21+flare*.19
   heat*=smooth((1-Math.abs(x))*6)*smooth((1-y)*7)*smooth(y*9)
   heat-=smooth((y-.64)/.35)*.35;let edge=smooth(heat*4)*smooth((1-y)*5)
   d[at]=255;d[at+1]=38+210*clamp(heat*1.28);d[at+2]=10+200*clamp((heat-.51)*1.6);d[at+3]=255*edge
  }
  ctx.putImageData(image,0,0);tex.needsUpdate=true
 }
 return {canvas,tex,tick}
}
function paper(){
 const w=640,h=430,c=surface(w,h),ctx=c.getContext('2d'),tex=cloth(c)
 let last='',grain=Array.from({length:6900},()=>[rnd()*w,rnd()*h,rnd()*2+.4])
 function tick(picture,i,burn){
  const key=i+'-'+Math.round(burn*200)
  if(last===key||!picture.naturalWidth)return
  last=key;ctx.globalCompositeOperation='source-over'
  ctx.fillStyle='#ecd8b0';ctx.fillRect(0,0,w,h)
  ctx.filter='sepia(48%) saturate(67%) contrast(115%)';ctx.drawImage(picture,17,17,w-34,h-56);ctx.filter='none'
  ctx.fillStyle='rgba(52,22,9,.16)'
  for(let [x,y,r] of grain)ctx.fillRect(x,y,r,r)
  let g=ctx.createRadialGradient(325,205,125,310,215,389);g.addColorStop(0,'#42231000');g.addColorStop(1,'#33140799');ctx.fillStyle=g;ctx.fillRect(0,0,w,h)
  ctx.fillStyle='#5a321e';ctx.font='italic 18px Georgia';ctx.fillText('1899',w-72,h-13)
  if(burn>0){
   const line=new Path2D()
   for(let x=-5;x<=w+5;x+=2){
    const y=h+73-burn*(h+182)+82*(noise(x*.014,i*4+burn*3)-.5)+37*(noise(x*.047,burn*7)-.5)+14*(rnd()-.5)-32*Math.cos(x*.021+burn*5)
    line.lineTo(x,y)
   }
   line.lineTo(w+8,h+160);line.lineTo(-8,h+160);line.closePath()
   ctx.lineJoin='round'
   for(let [width,color] of [[90,'#50220259'],[58,'#65250796'],[32,'#240e07'],[15,'#e44209'],[7,'#ffbe31'],[3,'#fff6aa']]){
    ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke(line)
   }
   ctx.globalCompositeOperation='destination-out';ctx.fillStyle='black';ctx.fill(line)
  }
  tex.needsUpdate=true
 }
 return {c,tex,tick}
}
function pitMaterial(wood,gpu){
 // The wood atlas keeps bark and cross sections on one mesh, including in software.
 const w=wood?768:512,h=512,c=surface(w,h),ctx=c.getContext('2d')
 const pixels=ctx.createImageData(w,h),heat=new Uint8Array(w*h)
 for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++,k++){
  const grit=field[(i+257*j)&65535]-.5
  let v,g,b
  if(!wood){
   const vein=noise(i*.026,j*.035),chip=noise(i*.13,j*.13)
   v=60+60*noise(i*.012,j*.009)+54*chip+50*grit+30*vein-62*Math.max(0,1-20*Math.abs(vein-.46))
   g=.91+.08*chip;b=.81+.14*vein
  }else if(i>=512){
   const x=(i-640)/122,y=(j-256)/244,d=Math.hypot(x,y)
   const radius=Math.hypot(x+.12,y-.09)+.08*noise(x*4,y*4)+.02*grit
   const split=Math.abs(Math.sin(Math.atan2(y-.09,x+.12)*5+.24*noise(i*.09,j*.05)))
   v=(155+45*grit+30*noise(i*.2,j*.1)-46*Math.pow(.5+.5*Math.sin(radius*57),5))
    *(1-.76*smooth((d-.76)*6))*(split<.16&&radius>.3+.43*noise(x*2,y*2)?.16:1)
   g=.67;b=.42
  }else{
   const x=i+16*noise(i*.022,j*.009)+4*noise(i*.08,j*.034)
   const ridge=noise(x*.061,j*.018),fiber=noise(x*.23,j*.042)
   const char=smooth((.37-Math.abs(j/512-.5)+.19*(noise(i*.03,j*.024)-.5))*6)
   const crack=1-smooth((ridge+.24*fiber-.36)*7)
   v=(54+85*ridge+54*fiber+55*grit)*(1-.81*crack)*(1-.65*char)
   g=.62+.27*char;b=.4+.42*char
   heat[k]=Math.min(255,420*char*crack*smooth((noise(i*.055,j*.052)-.4)*4))
  }
  const p=k*4
  pixels.data[p]=v;pixels.data[p+1]=v*g;pixels.data[p+2]=v*b;pixels.data[p+3]=255
 }
 ctx.putImageData(pixels,0,0)
 const map=cloth(c)
 map.anisotropy=4
 const mat=new T.MeshStandardMaterial({map,roughness:.98,color:gpu?0xffffff:0xbb8670,vertexColors:gpu})
 if(gpu){
  mat.bumpMap=map;mat.bumpScale=wood?.036:.023
  if(wood){
   for(let k=0;k<heat.length;k++)pixels.data.fill(heat[k],4*k,4*k+3)
   const embers=surface(w,h)
   embers.getContext('2d').putImageData(pixels,0,0)
   mat.emissiveMap=cloth(embers);mat.emissive.setHex(0xff4508);mat.emissiveIntensity=2
  }
 }
 return mat
}
function halo(){
 let c=surface(160,160),x=c.getContext('2d'),g=x.createRadialGradient(80,80,0,80,80,80)
 g.addColorStop(0,'#fff');g.addColorStop(.3,'#ffffff85');g.addColorStop(1,'#ffffff00');x.fillStyle=g;x.fillRect(0,0,160,160);return cloth(c)
}
export function camp(travel,startAt){
 const section=document.querySelector('#fogueira'),stage=section.firstElementChild,mount=stage.querySelector('.hearth-stage')
 const images=[...stage.querySelectorAll('.memories img')],hills=[...stage.querySelectorAll('.horizons img')]
 const woods=stage.querySelector('.woods'),legend=stage.querySelector('.legend')
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 // Reserve the final 1.6 screens for the dissolve, keeping all six cues in place.
 const photoShare=()=>reduce.matches?1:5.5/7.1
 let playing=false
 function playWoods(show){
  if(playing===show)return
  playing=show
  if(show)woods.play().catch(()=>{})
  else woods.pause()
 }
 const markers=images.map((_,i)=>{let el=document.createElement('button');el.ariaLabel='Fotografia '+(i+1);stage.querySelector('.campmarks').append(el);el.onclick=()=>travel(section,photoShare()*(i+.43)/6);return el})
 if(startAt==='fogueira'){const id=setInterval(()=>{if(window.main?.introFinished){clearInterval(id);travel(section,photoShare()*.068)}},80)}
 let lastIndex=-1,lastU=0,consumed=0,activeTime=0,draw,active=false,frame=0,previous=0,sx=0,sy=0,mx=0,my=0
 stage.addEventListener('pointermove',e=>{mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5})
 stage.addEventListener('pointerleave',()=>{mx=my=0})
 function update(t){
  if(!active)return
  frame=requestAnimationFrame(update)
  if(t-previous<30)return
  previous=t
  const r=section.getBoundingClientRect(),h=stage.offsetHeight,distance=(r.height-h)*photoShare()
  const p=clamp(-r.top/distance),q=p*(hills.length-1)
  const exit=reduce.matches?0:(-r.top-distance)/h
  playWoods(!reduce.matches&&exit>-.65&&exit<1.6)
  woods.style.opacity=smooth(exit/.72)
  mount.style.opacity=1-smooth((exit-.05)/.84)
  legend.style.opacity=1-smooth(exit/.22)
  legend.inert=exit>=.22
  if(exit>=.9)return
  const entrance=innerWidth<1024?1:smooth(p*20)
  stage.style.setProperty('--cutL',100-entrance*125+'%');stage.style.setProperty('--cutR',123-entrance*125+'%')
  hills.forEach((im,i)=>{
   let k=smooth((q-i+.78)/.58),left=100-k*127,right=126-k*127
   im.style.visibility=i===Math.floor(q)||i===Math.ceil(q)?'visible':'hidden'
   im.style.clipPath=i===0?'none':'polygon(0 '+left+'%,100% '+right+'%,100% 100%,0 100%)'
   im.style.transform='scale(1.13) translateY('+((i-q)*5)+'%)'
  })
  const at=Math.min(p*6,5.99999),index=Math.floor(at),u=at-index
  markers.forEach((b,i)=>b.style.setProperty('--fill',100*clamp(at-i)+'%'))
  sx+=(mx-sx)*.075;sy+=(my-sy)*.075
  if(!draw)draw=build(mount)
  if(index!==lastIndex||u<lastU-.0004||u<.51||reduce.matches){consumed=u;activeTime=t}
  else if(u>=.51&&t-activeTime>450){consumed=Math.min(.999,Math.max(consumed,lastU)+Math.min(65,t-(stage._emberTime||t))*.000155)}
  stage._emberTime=t;lastU=u;lastIndex=index
  draw(reduce.matches?1:t*.001,images[index],index,Math.max(u,consumed),p,reduce.matches?0:sx,reduce.matches?0:sy)
 }

 const io=new IntersectionObserver(([entry])=>{
  active=entry.isIntersecting
  cancelAnimationFrame(frame)
  if(active)frame=requestAnimationFrame(update)
  else playWoods(false)
 },{rootMargin:'120px'})
 io.observe(section)
}
function build(mount){
 let renderer
 try{const canvas=surface(2,2),context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'});if(!context)throw Error();renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true})}catch{renderer=software()}
 const gpu=!!renderer.isWebGLRenderer
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(43,1,.1,48),pit=new T.Group()
 scene.add(pit)
 mount.append(renderer.domElement)
 if(gpu)renderer.setPixelRatio(Math.min(1.5,devicePixelRatio))
 const stone=pitMaterial(false,gpu),wood=pitMaterial(true,gpu)
 // Preserve the original photo grain and spark sequence independently of texture generation.
 seed=1519881630
 const glow=halo(),flame=fireTexture(),photo=paper()
 const add=(geo,mat,to=pit)=>{let o=new T.Mesh(geo,mat);to.add(o);return o}
 function rock(r,detail,material){
  const geo=new T.DodecahedronGeometry(r,detail),attr=geo.attributes.position
  for(let i=0;i<attr.count;i++){
   const x=attr.getX(i),y=attr.getY(i),z=attr.getZ(i),s=.94+.14*Math.sin((x*5+y*8-z*3)/r)*Math.cos(3*z/r)
   attr.setXYZ(i,x*s,y*s,z*s)
  }
  geo.computeVertexNormals();return add(geo,material)
 }
 function boulder(r,id,small=false){
  const geo=new T.SphereGeometry(r,small?9:gpu?32:18,small?6:gpu?20:12)
  const {position:p,uv}=geo.attributes,colors=[],offset=id*13.71
  const tint=.48+.55*noise(offset,12)
  for(let i=0;i<p.count;i++){
   const x=p.getX(i)/r,y=p.getY(i)/r,z=p.getZ(i)/r
   const n=noise(offset+x*1.7+z,y*2-z),grain=noise(offset+6*x+2*y,5*z-3*y)
   const s=.75+.34*n+.13*grain
   const round=t=>Math.sign(t)*Math.pow(Math.abs(t),.78)
   p.setXYZ(i,r*s*round(x),r*s*round(y)+r*x*.13,r*s*round(z))
   const shade=tint*(.09+.91*smooth((y+.44)*1.1))*(.6+.55*grain)
   colors.push(shade,shade,shade*(.87+.25*n))
   uv.setXY(i,.45*uv.getX(i)+.52*noise(offset,1),.33*uv.getY(i)+.63*noise(offset,2))
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.computeVertexNormals()
  return add(geo,stone)
 }
 for(let i=0;i<23;i++){
  let a=i*2*pi/23,r=1.79+.16*rnd(),o=boulder(.205+rnd()*.129,i)
  o.position.set(Math.sin(a)*r,.03,Math.cos(a)*r*.87);o.scale.set(1.02+.25*noise(i,3),.46+.47*rnd(),.74+.34*noise(i,5));o.rotation.set(.3*rnd(),a,rnd()*.5)
 }
 for(let i=0;i<62;i++){
  const a=rnd()*pi*2,r=1.9+rnd()*.81,o=boulder(.026+rnd()*.082,i+23,true)
  o.position.set(r*Math.cos(a),-.075,r*.78*Math.sin(a));o.scale.set(1,.48,1)
 }
 const coalMats=[0x210e09,0x852005,0xff4300,0xff8708,0x481907].map(c=>new T.MeshStandardMaterial({
  map:stone.map,color:gpu?0x473730:c,roughness:1,emissive:c,emissiveMap:stone.map,emissiveIntensity:2.6
 }))
 const bed=add(new T.SphereGeometry(1,40,12),coalMats[0])
 bed.scale.set(1.74,.19,1.48);bed.position.y=-.09
 for(let i=0;i<116;i++){
  let a=i*2*pi/116,r=Math.sqrt(rnd())*1.43,o=rock(.075+rnd()*.16,0,coalMats[Math.floor(rnd()*5)])
  o.scale.y=.36+rnd()*.45;o.position.set(r*Math.cos(a),.055+rnd()*.11,r*Math.sin(a)*.89)
 }
 const axis=new T.Vector3(0,1,0)
 function log(a,b,r){
  const one=new T.Vector3(...a),two=new T.Vector3(...b),dir=two.clone().sub(one),length=dir.length()
  const geo=new T.CylinderGeometry(r*.81,r,length,gpu?44:20,gpu?32:14)
  const {position:pos,uv}=geo.attributes,colors=[],phase=one.x*19
  const sideCount=(geo.parameters.radialSegments+1)*(geo.parameters.heightSegments+1)
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),t=y/length
   const ridge=noise(x*23+phase+t,z*22+t*.6)
   const f=.87+.25*ridge+.06*Math.cos(30*z+phase)
   pos.setXYZ(i,x*f+.033*Math.sin(y*3+phase),y+.075*(noise(x*19+phase,z*19)-.5)+x*.18,z*f)
   const u=uv.getX(i),v=uv.getY(i)
   if(i<sideCount)uv.setXY(i,.003+.657*(one.x>0?u:1-u),v)
   else uv.setXY(i,.8333+(u-.5)*.317,.5+(v-.5)*.95)
   const value=(.54+.62*ridge)*(i<sideCount?1:1.55)
   colors.push(value,value,value)
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.computeVertexNormals()
  const o=add(geo,wood);o.position.copy(one).lerp(two,.5);o.quaternion.setFromUnitVectors(axis,dir.normalize())
 }
 log([-1.37,.23,.69],[1.31,.26,.91],.215)
 log([1.26,.21,-.98],[-1.21,.31,-.44],.235)
 log([.75,.37,1.14],[-.43,.73,-1.03],.2)
 log([-1.15,.38,.95],[.79,.82,-.6],.19)
 log([1.37,.46,.52],[-.38,.96,-.59],.155)
 log([-1.36,.41,-.7],[.19,1.03,.14],.18)
 log([-.1,.24,1.3],[.45,.81,-.24],.115)
 seed=1379005417 // Original spark distribution
 const light=new T.PointLight(0xff651a,15,6,2);light.position.set(.12,1.24,.18);pit.add(light)
 const rim=new T.DirectionalLight(0xb1c8ea,1.16);rim.position.set(-3,4,-3);scene.add(rim,new T.AmbientLight(0xffb884,.23))
 const fireballs=[],ash=[],objects=[]
 let sheet
 if(gpu){
  function flare(w,h,y,z,color,power){
   const mat=new T.SpriteMaterial({map:glow,color,opacity:power,blending:T.AdditiveBlending,depthWrite:false})
   const o=new T.Sprite(mat);o.position.set(0,y,z);o.scale.set(w,h,1);pit.add(o);return o
  }
  flare(6.4,4.7,1.2,-.5,0xff4810,.45)
  flare(4.8,2.8,.6,1.18,0xff3a03,.32)
  flare(2.4,2.1,.77,.88,0xff8411,.66)
  for(let [x,y,z,w,h,alpha] of [[0,1.65,-.54,3.4,3.38,.92],[-.48,1.18,.19,2.55,2.45,.96],[.49,1.25,.34,2.12,2.55,.88],[0,1.08,.91,1.78,1.65,.73]]){
   let mat=new T.MeshBasicMaterial({map:flame.tex,transparent:true,opacity:alpha,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending})
   let o=add(new T.PlaneGeometry(w,h),mat)
   o.position.set(x,y,z);o.renderOrder=3+fireballs.length;fireballs.push(o)
  }
  for(let i=0;i<64;i++){
   const o=flare(.045,.16,0,0,i%3?0xff670a:0xffc756,1)
   o.renderOrder=9;ash.push({o,x:rnd()-.5,z:rnd(),speed:.12+.47*rnd(),shift:rnd()})
  }
  sheet=add(new T.PlaneGeometry(1,1,36,18),new T.MeshBasicMaterial({map:photo.tex,side:T.DoubleSide,alphaTest:.32}),scene)
 }
 let width,height,overlay,ctx,last=-1
 if(!gpu){overlay=surface(1,1);mount.append(overlay);ctx=overlay.getContext('2d')}
 return (t,image,i,u,p,mx,my)=>{
  let resize=width!==mount.clientWidth||height!==mount.clientHeight
  if(resize){
   width=mount.clientWidth;height=mount.clientHeight;camera.aspect=width/height;camera.updateProjectionMatrix()
   renderer.setSize(width,height,false)
   if(!gpu){overlay.width=width;overlay.height=height}
  }
  const phone=width/height<.9,scale=phone?Math.min(1,1.28*width/height):1.05
  const burn=smooth((u-.49)/.45),fall=smooth(u/.69),hot=Math.sin(burn*pi)
  const flutter=Math.sin(8*u+i*1.7),side=i%2?1:-1
  const y=6.69-4.96*fall-.86*burn+(phone?-.53*fall:0)
  const x=side*(1-fall)*(.72+.63*flutter)*(phone?.46:1)+.09*Math.cos(7*u)
  const angle=side*(.15+.25*flutter)+burn*.4
  const size=phone?Math.min(2.38,4.25*width/height):2.48
  const wobble=1+.05*Math.sin(9*t)+.035*Math.cos(15*t)+.12*hot
  camera.position.set(mx*.84,3.34+my*.41,8.25-.32*Math.sin(p*pi));camera.lookAt(0,phone?1.64:1.82,0)
  pit.scale.setScalar(scale);pit.rotation.y=(p-.5)*.72+mx*.38
  light.intensity=13*wobble;light.position.x=.27*Math.cos(t*3)
  flame.tick(t,hot);photo.tick(image,i,burn)
  if(gpu){
   fireballs.forEach((o,j)=>{o.scale.y=1+Math.sin(t*4.6+2*j)*.08+.13*hot;o.scale.x=(j%2?-1:1)*wobble;o.rotation.z=.09*Math.cos(t*3+j*1.78);o.rotation.y=-pit.rotation.y+j*.045})
   ash.forEach(({o,x,z,speed,shift},j)=>{
    const phase=(shift+t*speed)%1
    o.position.set(x*(1+phase*1.85)+Math.sin(t*3+shift*51)*phase*.28,.62+phase*(2.15+speed*4.2),z*1.6-.5)
    o.material.opacity=Math.sin(pi*phase)*(.6+.52*Math.sin(shift*151+t*9))
    o.material.rotation=Math.sin(t+shift*75)*.48
   })
   sheet.visible=burn<.998
   sheet.position.set(x,y,.44);sheet.scale.set(size,size*.672,1);sheet.rotation.set(-.18+.22*Math.sin(9*u)+.68*burn,.46*Math.cos(i+u*8),angle)
   let pos=sheet.geometry.attributes.position
   for(let j=0;j<pos.count;j++){
    let xx=pos.getX(j),yy=pos.getY(j)
    pos.setZ(j,.065*Math.sin(xx*6+u*9)+burn*(xx*xx*1.24+.21*Math.cos(yy*7+xx*3)))
   }
   pos.needsUpdate=true
   renderer.render(scene,camera)
  }else{
   if(resize||Math.abs(last-p)>.012){renderer.render(scene,camera);last=p}
   ctx.clearRect(0,0,width,height)
   const fireY=height*(phone?.74:.77),sizeY=height*scale*.53
   ctx.save();ctx.translate(width/2+x*height*.155,height*(.5-(y-(phone?1.64:1.82))*.16));ctx.rotate(-angle)
   let w=size*height*.16
   if(burn<.998)ctx.drawImage(photo.c,-w*.5,-w*.335,w,w*.67)
   ctx.restore()
   ctx.save();ctx.globalCompositeOperation='lighter'
   const g=ctx.createRadialGradient(width/2,fireY-12,0,width/2,fireY-12,sizeY*.72)
   g.addColorStop(0,'rgba(255,91,8,.65)');g.addColorStop(1,'rgba(230,46,0,0)')
   ctx.fillStyle=g;ctx.fillRect(0,0,width,height);ctx.globalAlpha=.78
   ctx.drawImage(flame.canvas,(width-sizeY)*.5,fireY-sizeY*.88,sizeY,sizeY*.8)
   ctx.drawImage(flame.canvas,width*.5-sizeY*.27,fireY-sizeY*.62,sizeY*.64,sizeY*.62)
   ctx.restore()
  }
 }
}


