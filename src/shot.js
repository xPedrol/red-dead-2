import * as T from 'three'
import {noise,fireTexture} from './camp.js'
import shotURL from './revolver.mp3'

// C-V, Revolver Gunshots (CC0), https://freesound.org/s/835200/
const sound=new Audio(shotURL)
function report(volume){
 if(document.querySelector('audio')?.paused)return
 sound.volume=volume
 sound.currentTime=0
 sound.play().catch(()=>{})
}

function smokeSprite(){
 const c=document.createElement('canvas'),n=192
 c.width=c.height=n
 const ctx=c.getContext('2d'),img=ctx.createImageData(n,n)
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=i/n,y=j/n,k=4*(j*n+i)
  const u=x+.18*noise(5*x,5*y),v=y+.15*noise(6*y,7*x)
  const f=noise(5*u,5*v)+.52*noise(12*u,12*v)+.26*noise(31*u,31*v)+.12*noise(67*u,67*v)
  const a=Math.max(0,1-2*Math.hypot(x-.5,y-.5))*Math.max(0,f-.52)
  img.data.set([142+70*f,138+70*f,132+70*f,Math.min(255,330*a)],k)
 }
 ctx.putImageData(img,0,0)
 return c
}

export function createShot(stage,rig,cam,muzzle,reduced){
 const layer=document.createElement('canvas'),ctx=layer.getContext('2d')
 layer.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none'
 layer.setAttribute('aria-hidden','true')
 layer.hidden=true
 stage.querySelector('.model').after(layer)
 const flash=fireTexture(),smoke=smokeSprite()
 const lamp=new T.PointLight(0xff9d46,0,760,2)
 rig.parent.add(lamp)
 const origin=new T.Vector3(),direction=new T.Vector3(),point=new T.Vector3()
 const grip=new T.Vector3(358,-80,0)
 let start=null,armed=false,particles=[]
 function stop(){
  start=null;lamp.intensity=0;layer.hidden=true
  layer.width=1;layer.height=1
 }
 function update(p,end,w,h){
  if(p<.8)armed=true
  if(start!==null&&(p<.87||p>=1))stop()
  if(armed&&p>=end){
   armed=false
   if(p>=1||document.hidden)return
   start=performance.now()
   // Capture the firing position before recoil. Smoke stays in world space.
   rig.updateMatrixWorld(true)
   new T.Box3().setFromObject(muzzle).getCenter(origin)
   direction.set(-1,0,0).transformDirection(muzzle.matrixWorld)
   lamp.position.copy(origin).addScaledVector(direction,44)
   particles=Array.from({length:48},()=>({
    speed:90+Math.random()*480,spread:Math.random()-.5,
    spin:Math.random()*6,life:.16+Math.random()*.34
   }))
   layer.hidden=false
   report(.36)
  }
  if(start===null)return
  const t=(performance.now()-start)/1000
  if(t>2.25){stop();return}
  const motion=reduced.matches?0:1
  const kick=motion*(1-Math.exp(-60*t))*Math.exp(-6*t)*Math.cos(7*t)
  const pivot=grip.clone().applyQuaternion(rig.quaternion)
  rig.rotateZ(-.21*kick)
  rig.position.add(pivot).sub(grip.clone().applyQuaternion(rig.quaternion))
  rig.position.addScaledVector(direction,-80*kick)
  const shake=motion*12*Math.exp(-16*t)
  cam.position.x+=shake*Math.sin(151*t)
  cam.position.y+=shake*Math.sin(97*t)
  cam.updateMatrixWorld()
  // A short flame followed by a longer exposure bloom, visible at low FPS.
  const flare=Math.max(0,1-t/.115)*(reduced.matches ? .22 : 1)
  const bloom=Math.max(0,1-Math.max(0,t-.055)/.255)**2
  lamp.intensity=bloom*(reduced.matches ? 42000 : 280000)
  const dpr=Math.min(1.5,devicePixelRatio)
  const width=Math.round(w*dpr),height=Math.round(h*dpr)
  if(layer.width!==width||layer.height!==height){layer.width=width;layer.height=height}
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h)
  const screen=v=>{
   point.copy(v).project(cam)
   return [(point.x+1)*w/2,(1-point.y)*h/2]
  }
  const [x,y]=screen(origin),[ax,ay]=screen(origin.clone().addScaledVector(direction,100))
  const scale=h*cam.projectionMatrix.elements[5]/(2*(cam.position.z-origin.z))
  const angle=Math.atan2(ay-y,ax-x),reach=Math.min(1,Math.hypot(ax-x,ay-y)/(100*scale))
  if(bloom>0&&!reduced.matches){
   ctx.save()
   ctx.globalAlpha=bloom
   const light=ctx.createRadialGradient(x,y,0,x,y,Math.hypot(w,h))
   light.addColorStop(0,'#fffef3')
   light.addColorStop(.075,'#fff6d5e6')
   light.addColorStop(.22,'#ffce8299')
   light.addColorStop(.52,'#ffa6504d')
   light.addColorStop(1,'#ffbf7314')
   ctx.fillStyle=light
   ctx.fillRect(0,0,w,h)
   ctx.restore()
  }
  ctx.save()
  ctx.translate(x,y);ctx.scale(scale,scale)
  for(const [i,q] of particles.entries()){
   if(i>=19)break
   const age=t-i*.009
   if(age<0)break
   const travel=q.speed*.56*(1-Math.exp(-4*age))*reach
   const size=32+Math.sqrt(age)*(118+q.speed*.19)
   ctx.save()
   ctx.translate(Math.cos(angle)*travel+age*32,Math.sin(angle)*travel+q.spread*size*.88-age*(80+q.spin*12))
   ctx.rotate(q.spin+age*q.spread*1.8)
   ctx.globalAlpha=.54*(1-t/2.25)**2
   ctx.drawImage(smoke,-size/2,-size/2,size,size)
   ctx.restore()
  }
  ctx.globalCompositeOperation='lighter'
  ctx.rotate(angle)
  if(flare>0){
   ctx.globalAlpha=flare
   const glow=ctx.createRadialGradient(0,0,1,0,0,330)
   glow.addColorStop(0,'#fff4bd');glow.addColorStop(.21,'#ff9e3299')
   glow.addColorStop(.58,'#ff620036');glow.addColorStop(1,'#ff500000')
   ctx.fillStyle=glow;ctx.fillRect(-330,-330,660,660)
   flash.tick(t*4,flare*.23)
   ctx.save();ctx.rotate(Math.PI/2)
   const length=(90+reach*185)*(.72+.28*flare)
   ctx.drawImage(flash.canvas,-83,-length+18,166,length)
   ctx.drawImage(flash.canvas,-52,-length*.76,104,length*.8)
   ctx.restore()
  }
  for(const q of particles){
   if(t>=q.life)continue
   const dist=q.speed*(1-Math.exp(-4*t))
   ctx.globalAlpha=(1-t/q.life)*(.3+motion*.7)
   ctx.strokeStyle=q.spin>3?'#ff9831':'#ffe4aa'
   ctx.lineWidth=1+q.spin*.25
   const px=dist*reach,py=dist*q.spread*.85
   ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px+q.speed*.046*reach,py+q.spread*12);ctx.stroke()
  }
  ctx.restore()
 }
 return {update,get active(){return start!==null}}
}
