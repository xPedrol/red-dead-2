(()=>{
const map=document.querySelector('#mapa')
const $=s=>map.querySelector(s)
const field=$('.terrain'),paper=$('.paper'),stage=$('.frontier')
const states={'New Hanover':85,'West Elizabeth':250,Lemoyne:45,Ambarino:0,'New Austin':0}
// Coordinates in the 1000 × 750 reference chart, in order along the trail.
const towns=[
 ['Valentine','New Hanover',593,248,'Saloon de Smithfield · Currais'],
 ['Colter','Ambarino',472,90,'Vila abandonada · Lago Isabella'],
 ['Strawberry','West Elizabeth',468,345,'Serraria · Lago Owanjila'],
 ['Blackwater','West Elizabeth',539,415,'Porto · Great Plains'],
 ['Tumbleweed','New Austin',177,561,'Mansão · Gabinete do xerife'],
 ['Armadillo','New Austin',340,521,'Estação · Twin Rocks'],
 ['Rhodes','Lemoyne',730,420,'Banco · Mansão Braithwaite'],
 ['Saint Denis','Lemoyne',860,408,'Mercado · Théâtre Râleur'],
 ['Lagras','Lemoyne',829,358,'Loja de iscas · Bayou Nwa'],
 ['Annesburg','New Hanover',855,187,'Mina de carvão · Rio Lannahechee']
]
const icons=[
 'M3 6l5 3h8l5-3-1 6-4 2-2 6h-4l-2-6-4-2Z M10 12h.1m4 0h.1',
 'M2 19l8-15 5 10 3-5 5 10Z M7 10l3 2 2-2',
 'M12 2L5 12h3l-4 6h16l-4-6h3Z M12 18v4',
 'M12 9v12M7 12h10M3 14q1 6 9 7 8-1 9-7M9 6a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
 'M12 2l3 7 7 .5-5.5 5 2 7-6.5-4-6.5 4 2-7-5.5-5 7-.5Z',
 'M12 21V5q0-4-3-1v10M9 12H5V8M12 16h5q3 0 3-3V8',
 'M3 10l9-7 9 7M5 9v12h14V9M10 21v-8h4v8',
 'M2 9l10-6 10 6ZM5 11v7m5-7v7m4-7v7m5-7v7M2 21h20',
 'M3 12q7-10 15 0-8 10-15 0Zm15 0 4-5v10Z M8 12h.1',
 'M4 21 18 5M9 4q8-1 12 10M3 14Q7 3 15 4M6 6l14 15'
]
const stops=[1,0,7,3,5],honor=[62,48,59,28,43]
const roads=[
 'M472 90 Q502 85 508 119 T537 149 L551 177 Q574 182 565 208 T593 248',
 'M593 248 Q612 240 628 260 L652 273 Q671 294 700 289 T743 304 L756 327 Q780 318 797 359 T834 388 L860 408',
 'M860 408 L819 421 Q795 438 768 414 L730 420 Q715 402 704 367 T680 329 Q664 320 640 329 L600 322 Q578 320 560 305 L537 302 Q520 312 529 330 L513 348 Q489 358 512 386 L539 415',
 'M539 415 L511 420 Q495 434 499 454 T477 476 L439 476 Q421 484 410 505 L375 502 Q356 506 340 521'
]
const reduced=matchMedia('(prefers-reduced-motion:reduce)')
const clamp=(x,min=0,max=1)=>Math.min(max,Math.max(min,x))
const mix=(a,b,t)=>a+(b-a)*t
function smooth(v,a,b){const t=clamp((v-a)/(b-a));return t*t*(3-2*t)}
const route=document.createElementNS('http://www.w3.org/2000/svg','svg')
route.setAttribute('viewBox','0 0 1000 750')
route.classList.add('route')
route.innerHTML=roads.map(d=>'<path d="'+d+'" pathLength="1"/>').join('')
paper.append(route)
const cover=document.querySelector('#gangue .album')
const landscape=$('.landscape'),stamp=$('.wanted'),back=$('.atlas-return'),tip=$('.atlas-help')
const photos=towns.map(([name])=>'atlas/'+name.toLowerCase().replace(' ','')+'.jpg')
const pins=towns.map(([name],i)=>{
 const pin=document.createElement('button')
 pin.className='place'
 pin.setAttribute('aria-label',name)
 pin.innerHTML='<svg viewBox="0 0 24 24"><path d="'+icons[i]+'"/></svg><span>'+name+'</span>'
 pin.onclick=()=>explore(i)
 $('.pins').append(pin)
 return pin
})
let w,h,cam,drag,free=null,chosen=-1,current=-1,frame=0,anchor=0
function display(i){
 if(current===i)return
 current=i
 const [name,state,,,sites]=towns[i]
 $('.landscape img').src=photos[i]
 $('.destination small').textContent=state
 $('.destination h3').textContent=name
 $('.destination p').textContent=sites
 $('.wanted span').textContent='$'+states[state]
}
function paint(camera,focus){
 cam=camera
 const {cx,cy,z}=cam,x=w/2-cx*z,y=h/2-cy*z
 paper.style.transform='translate3d('+x+'px,'+y+'px,0) scale('+z+')'
 pins.forEach((pin,i)=>{
  const px=x+towns[i][2]*z,py=y+towns[i][3]*z
  pin.style.transform='translate3d('+px+'px,'+py+'px,0)'
  pin.classList.toggle('active',focus===i)
  const crowded=stage.classList.contains('opening')&&(w/h<.92?py<h*.42:px<w*.46)
  pin.hidden=crowded||(w/h>=.92&&px>w*.855&&py<h*.26)||px<12||px>w-12||py<12||py>h-12
  pin.tabIndex=pin.hidden?-1:0
 })
}
function reveal(layer,value){
 layer.style.visibility=value<.001?'hidden':'visible'
 layer.style.maskPosition=(100-100*value)+'% 50%'
 layer.style.opacity=clamp(value*5)
}
function redraw(){
 frame=0
 const r=map.getBoundingClientRect()
 if(r.bottom<0||r.top>innerHeight)return
 w=stage.clientWidth;h=stage.clientHeight
 const phone=w/h<.92
 const t=reduced.matches?0:clamp(-r.top/Math.max(1,r.height-h))*6.25
 const n=clamp(Math.floor(t-.55),0,4),u=t-.55-n
 const start={cx:phone?634:550,cy:phone?147:314,z:phone?Math.max(w/520,h/860):Math.max(w/690,h/490)}
 const overview={cx:517,cy:332,z:Math.min(w/1000,h/750)}
 const zoom=Math.max(w/385,h/270)
 const stop=i=>({cx:towns[i][2],cy:towns[i][3],z:zoom})
 function between(a,b,k){
  return {cx:mix(a.cx,b.cx,k),cy:mix(a.cy,b.cy,k),z:mix(a.z,b.z,k)*(1-.29*Math.sin(Math.PI*k))}
 }
 const arrive=smooth(u,0,.39)
 const finish=smooth(t,5.55,6.03)
 let camera=between(n?stop(stops[n-1]):start,stop(stops[n]),arrive)
 if(finish)camera=between(camera,overview,finish)
 const title=free?0:1-smooth(t,.12,.55)
 $('.outlaw').style.opacity=title
 $('.outlaw').style.transform='translateX('+(-18*(1-title))+'%)'
 stage.classList.toggle('opening',title>.35)
 const index=chosen>=0?chosen:stops[n]
 stage.classList.toggle('exploring',!!free)
 const photo=free?Number(chosen>=0):smooth(u,.38,.61)*(1-smooth(u,.81,.999))
 if(photo>0||u>.1)display(index)
 reveal(landscape,photo)
 $('.landscape img').style.transform='scale('+(free?1:1.08-.08*clamp(u))+')'
 const impact=free?photo:smooth(u,.18,.25)*(1-smooth(u,.71,.86))
 stamp.style.opacity=states[towns[index][1]]?impact:0
 stamp.style.transform='rotate(-11deg) scale('+(1+.6*(1-impact))+')'
 $('.punctures').style.opacity=states[towns[index][1]]?smooth(impact,.8,1)*(1-photo):0
 const score=mix(honor[Math.max(n-1,0)],honor[n],arrive)
 $('.reputation').style.opacity=free?1:smooth(t,.65,1)*(1-finish)
 $('.reputation i').style.left=score+'%'
 $('.reputation [role=meter]').setAttribute('aria-valuenow',Math.round(score))
 const ink=smooth(t,6.02,6.25)
 cover.style.setProperty('--sweep',(100-100*ink)+'%')
 tip.style.opacity=title
 $('.atlas-next').style.opacity=1-ink
 $('.atlas-next').inert=ink>0
 back.textContent=chosen>=0?'×  Voltar ao mapa':'↩  Retomar viagem'
 $('.compass').style.opacity=1-photo
 field.inert=photo>0||ink>0
 if(field.inert)drag=null
 back.hidden=!free
 paint(free||camera,free?chosen:t>.55&&t<5.65?index:-1)
 Array.from(route.children).forEach((path,i)=>{
  path.style.strokeDashoffset=1-smooth(t,i+1.53,i+1.94)
 })
}
function request(){if(!frame)frame=requestAnimationFrame(redraw)}
function explore(i=-1){
 anchor=scrollY
 chosen=i
 free={...cam}
 stage.classList.toggle('manual-photo',i>=0)
 redraw()
 if(i>=0)back.focus({preventScroll:true})
}
function resume(){
 free=null;chosen=-1;drag=null
 stage.classList.remove('manual-photo')
 redraw()
}
function returnToMap(){
 const marker=pins[chosen]
 if(marker){
  chosen=-1
  stage.classList.remove('manual-photo')
  redraw()
 }else resume()
 const target=marker&&!marker.hidden?marker:field
 target.focus({preventScroll:true})
}
back.onclick=returnToMap
function move(x,y){
 if(!free)explore()
 free.cx=clamp(x,0,1000);free.cy=clamp(y,0,750)
 request()
}
field.onpointerdown=e=>{
 if(!e.isPrimary||e.button||e.target.closest('button'))return
 drag={x:e.clientX,y:e.clientY,camera:{...cam}}
 field.setPointerCapture(e.pointerId)
}
field.onpointermove=e=>{
 if(!drag||!e.isPrimary||field.inert)return
 const {x,y,camera}=drag
 if(Math.hypot(x-e.clientX,y-e.clientY)<4)return
 move(camera.cx+(x-e.clientX)/camera.z,camera.cy+(y-e.clientY)/camera.z)
}
field.onlostpointercapture=()=>drag=null
map.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&free){e.preventDefault();returnToMap();return}
 if(!field.contains(e.target))return
 if(['+','=','-'].includes(e.key)){
  if(!free)explore()
  free.z=clamp(free.z*(e.key==='-'?.77:1.3),Math.min(w/1000,h/750),7)
  request()
 }else if(e.key.startsWith('Arrow')){
  move(cam.cx+((e.key==='ArrowRight')-(e.key==='ArrowLeft'))*90/cam.z,
       cam.cy+((e.key==='ArrowDown')-(e.key==='ArrowUp'))*90/cam.z)
 }else return
 e.preventDefault()
})
addEventListener('scroll',()=>{
 if(free&&Math.abs(scrollY-anchor)>8)resume()
 else request()
},{passive:true})
new ResizeObserver(request).observe(stage)
reduced.addEventListener('change',request)
const preview=new URLSearchParams(location.search).get('ver')
if(preview==='mapa'||preview==='retratos'){
 const timer=setInterval(()=>{
  if(!window.main?.introFinished)return
  clearInterval(timer)
  const start=preview==='retratos'?cover.parentElement:map
  const lead=preview==='retratos'&&!reduced.matches?stage.clientHeight*.55:0
  window.main.scroller.scrollTop(start.getBoundingClientRect().top+scrollY-lead)
 },80)
}
})()
