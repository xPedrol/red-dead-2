window.LocalPlayer=class{
constructor(v){this.element=this.v=v;v.muted=true}
on(k,f){this.v.addEventListener(k,f)}
async ready(){}
async setVolume(){}
async setCurrentTime(t){this.v.currentTime=t||3.3}
async getVideoWidth(){return 1920}
async getVideoHeight(){return 1080}
play(){return this.v.play()}
async pause(){this.v.pause()}
requestFullscreen(){return this.v.requestFullscreen()}
}
const menuButton=document.querySelector('.navbar__togglebar__toggle')
const menuPanel=document.getElementById('site-menu')
function syncMenu(){
 const open=!menuPanel.classList.contains('disable-all')&&!menuPanel.classList.contains('hide')
 menuButton.setAttribute('aria-expanded',String(open))
 if(!open&&menuPanel.contains(document.activeElement))menuButton.focus({preventScroll:true})
 menuPanel.inert=!open
}
new MutationObserver(syncMenu).observe(menuPanel,{attributes:true,attributeFilter:['class']})
syncMenu()
document.addEventListener('keydown',event=>{
 if(menuPanel.inert)return
 if(event.key==='Escape'){
  event.preventDefault()
  menuButton.click()
  menuButton.focus({preventScroll:true})
 }else if(event.key==='Tab'){
  const targets=[menuButton,...menuPanel.querySelectorAll('a[href]')]
  const index=targets.indexOf(document.activeElement)
  event.preventDefault()
  targets[(index+(event.shiftKey?-1:1)+targets.length)%targets.length].focus({preventScroll:true})
 }
})
const track=document.querySelector('audio'),button=document.querySelector('#music')
track.volume=.08;track.defaultPlaybackRate=.92;track.playbackRate=.92;track.preservesPitch=true
const musicGestures=new AbortController()
function startMusic(){
  track.play().catch(()=>{if(track.paused)button.textContent='♫ Som'})
}
// A roda do mouse pode rolar a página sem liberar áudio no navegador.
button.disabled=true
function onFirstScroll(){
  if(scrollY<=0)return
  window.removeEventListener('scroll',onFirstScroll)
  button.disabled=false
  startMusic()
}
window.addEventListener('scroll',onFirstScroll,{passive:true})
function unlockMusic(event){
  if(button.disabled)return
  if(button.contains(event.target)||!track.paused)return
  startMusic()
}
for(const type of ['pointerdown','touchend','keydown','click']){
  document.addEventListener(type,unlockMusic,{capture:true,passive:true,signal:musicGestures.signal})
}
button.onclick=()=>{
  musicGestures.abort()
  if(track.paused)startMusic()
  else track.pause()
}
track.onplay=()=>{
  musicGestures.abort()
  button.textContent='Ⅱ Pausar'
}
track.onpause=()=>button.textContent='♫ Som'
document.addEventListener('click',e=>{
const shot=e.target.closest('[data-art]');if(shot){e.preventDefault();e.stopImmediatePropagation();view(+shot.dataset.art,false);return}const a=e.target.closest('a[href^="#"]')
if(!a)return
e.preventDefault();e.stopImmediatePropagation()
const href=a.getAttribute('href')
if(a.classList.contains('contact__item')){
 const destination=document.querySelector(href)
 window.main.scroller.scrollTop(destination.getBoundingClientRect().top+scrollY)
 // Returning from Night can leave the gallery inert until the next scroll event.
 if(destination.inert)draw()
 destination.focus({preventScroll:true})
 return
}
const go=()=>{const el=document.querySelector(href);const y=el.getBoundingClientRect().top+scrollY;const target=y+(el.id==='colt'?innerHeight*.45:el.id==='fogueira'?innerHeight*.5:el.id==='historia'?0:el.matches('.cinema')?innerHeight*(innerWidth>=1024?1:1.27):0);if(target>y&&innerWidth>=1024&&!el.matches(".cinema,#historia,#colt,#fogueira")){window.main.scroller.scrollTop(y+60);setTimeout(()=>window.main.scroller.scrollTop(target),190)}else window.main.scroller.scrollTop(target)};if(a.closest('.navbar__wrapper')){document.querySelector('.navbar__togglebar__toggle').click();setTimeout(go,1250)}else go()
},true)

const reel=document.querySelector('.player__video')
reel.addEventListener('loadedmetadata',()=>{if(!reel.currentTime)reel.currentTime=3.3})
const intro=document.querySelector('.hero__bg video')
intro.addEventListener('loadedmetadata',()=>{intro.currentTime=0},{once:true})
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)reel.pause()})


if(intro.readyState>=1)intro.currentTime=0
if(reel.readyState>=1)reel.currentTime=3.3
document.addEventListener('click',async event=>{
 const link=event.target.closest('a[href="trailer.mp4"]')
 if(!link||!document.fullscreenEnabled)return
 event.preventDefault()
 event.stopImmediatePropagation()
 try{
  await reel.requestFullscreen()
 }catch{
  location.assign(link.href)
  return
 }
 if(document.fullscreenElement!==reel)return
 try{
  await reel.play()
 }catch(error){
  if(error.name==='AbortError'||document.fullscreenElement!==reel)return
  location.assign(link.href)
 }
},true)





const pinnedPortraits=matchMedia('(prefers-reduced-motion:no-preference) and (min-width:1024px) and (min-height:600px), (prefers-reduced-motion:no-preference) and (min-width:1024px) and (min-aspect-ratio:3/2) and (min-height:475px)')
const cinema=[...document.querySelectorAll('.cinema')],clamp=t=>Math.max(0,Math.min(1,t)),smooth=t=>t*t*(3-2*t)
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
let ticking=false
function draw(){
 ticking=false
 for(const node of cinema){
 const box=node.getBoundingClientRect(),height=node.firstElementChild.offsetHeight
 if(node.id==='noite'&&box.top>height)node.previousElementSibling.removeAttribute('inert')
 if(box.top>height||box.bottom<0)continue
 let t=-box.top/height,wide=innerWidth>=1024,p=smooth(clamp(wide?t/.8:(t+.96)/1.01)),m=smooth(clamp(wide?(t-1.25)/.85:(t-1.35)/1.03)),tilt=node.id==='ouro'?-1:1
 // The wipe needs the final portrait to stay pinned behind the incoming video.
 if(node.id==='ouro'&&!pinnedPortraits.matches)p=1
 // Without a pinned backdrop the night frame must be visible as soon as it enters.
 if(node.id==='noite'&&(!wide||reduce))p=1
 let v=node.querySelector('video'),show=t<(wide?3.2:2.41)&&t>-.95&&box.bottom>0&&!reduce
 if(show&&v.paused)v.play().catch(()=>{})
 if(!show&&!v.paused)v.pause()
 let vars={in1:140-178*p-tilt*17,in2:140-178*p+tilt*17,lip:Math.sin(p*Math.PI)*9,a:-28+158*m+tilt*19,b:-28+158*m-tilt*19,line:Math.sin(m*Math.PI)*5}
 // Disable covered controls as the wipe crosses the gallery, including keyboard focus.
 if(node.id==='noite'){
  const covered=wide&&!reduce&&Math.min(vars.in1,vars.in2)<100
  node.previousElementSibling.toggleAttribute('inert',covered)
 }
 for(let key in vars)node.style.setProperty('--'+key,vars[key]+'%')
 node.style.setProperty('--mix',m);node.style.setProperty('--rise',(1-m)*100+'%')
 node.style.setProperty('--zoom',1+.07*clamp(wide?(t-.9)/1.6:(t-1.4)/2.3))
 }
}
function update(){if(!ticking){ticking=true;requestAnimationFrame(draw)}}
addEventListener('scroll',update,{passive:true});addEventListener('resize',update);draw()
const watch=new IntersectionObserver(entries=>entries.forEach(({target,isIntersecting})=>{
 if(isIntersecting&&!reduce)target.play().catch(()=>{});else target.pause()
}))
document.querySelectorAll('.cinema video,.hero__bg>figure>video').forEach(el=>watch.observe(el))
const viewer=document.querySelector('#viewer'),frames=[...document.querySelectorAll('[data-art]')];let current=0
let inMosaic=false;function view(i,fromMosaic=inMosaic){inMosaic=fromMosaic;const frames=inMosaic?[...document.querySelectorAll(".montage button")]:[...document.querySelectorAll("[data-art]")];
 current=(i+frames.length)%frames.length
 const frame=frames[current],image=viewer.querySelector('img')
 image.src=frame.querySelector('img').src;image.alt=inMosaic?frame.ariaLabel.slice(8):frame.querySelector('span').textContent.trim()
 viewer.querySelector('output').textContent=(current+1)+' / '+frames.length
 if(!viewer.open){
  const rect=frame.getBoundingClientRect()
  viewer.showModal()
  window.main.scroller.paused(true)
  if(!inMosaic&&!reduce){
   const x=rect.left+rect.width/2-innerWidth/2,y=rect.top+rect.height/2-innerHeight/2
   image.animate([
    {transform:'translate('+x+'px,'+y+'px) scale('+rect.width/innerWidth+') rotate('+frame.style.getPropertyValue('--angle')+')',filter:'sepia(1)'},
    {transform:'none',filter:'none'}
   ],{duration:530,easing:'cubic-bezier(.22,.7,.2,1)'})
  }
 }
}
viewer.querySelector('.prev').onclick=()=>view(current-1)
viewer.querySelector('.next').onclick=()=>view(current+1)
viewer.querySelector('.exit').onclick=()=>viewer.close()
viewer.onclose=()=>window.main.scroller.paused(false)
viewer.onkeydown=e=>{if(e.key==='ArrowRight')view(current+1);if(e.key==='ArrowLeft')view(current-1)}
let startX=0
viewer.ontouchstart=e=>startX=e.touches[0].clientX
viewer.ontouchend=e=>{let dx=e.changedTouches[0].clientX-startX;if(Math.abs(dx)>55)view(current-Math.sign(dx))}



window.showPhoto=i=>view(i,true);
const album=document.querySelector('#gangue')
const leaves=[...album.querySelectorAll('.leaf')]
const stillAlbum=matchMedia('(prefers-reduced-motion: reduce)')
const portraitAlbum=matchMedia('(max-aspect-ratio: 1/1)')
const ink=document.createElement('div')
ink.className='ink'
album.firstElementChild.append(ink)
const inkTexture=new Image()
inkTexture.src='css/ink.png'
const supportsInk=CSS.supports('mask-image','url(ink.png)')
const clampProgress=value=>Math.max(0,Math.min(1,value))
let currentLeaf=-1
let exposure
function selectLeaf(page){
 if(page===currentLeaf)return
 exposure?.cancel()
 exposure=null
 leaves[currentLeaf]?.classList.remove('open')
 leaves[currentLeaf]?.style.removeProperty('--caption')
 const oldNext=leaves[currentLeaf+1]
 if(oldNext){
  oldNext.classList.remove('develop')
  oldNext.style.removeProperty('opacity')
  oldNext.style.removeProperty('--caption')
 }
 currentLeaf=page
 leaves[page]?.classList.add('open')
 const next=leaves[page+1]
 const developing=page>=0&&!!next
 album.classList.toggle('inking',developing&&supportsInk&&!!inkTexture.naturalWidth)
 if(!developing)return
 next.classList.add('develop')
 // A paused timeline interpolates the photographic filters only when scrolled.
 exposure=next.querySelector('figure').animate([
  {filter:'grayscale(1) sepia(.85) contrast(1.15) brightness(.85)'},
  {filter:'grayscale(.52) sepia(.36) contrast(1.08) brightness(1)',offset:.5},
  {filter:'none'}
 ],{duration:1000,fill:'both'})
 exposure.pause()
}
const book=album.firstElementChild
function turnPage(){
 const bounds=album.getBoundingClientRect()
 const approaching=!stillAlbum.matches&&bounds.top>0
 book.classList.toggle('arriving',approaching)
 book.style.translate=approaching?'0 '+(-Math.min(bounds.top,innerHeight))+'px':''
 if(stillAlbum.matches)return selectLeaf(-1)
 if(bounds.bottom<0||bounds.top>innerHeight)return
 // Exclude the extra screen used by the diagonal wipe into the golden hour.
 const distance=bounds.height-book.offsetHeight-(pinnedPortraits.matches?innerHeight:0)
 if(distance<1)return selectLeaf(-1)
 // Keep the original spacing and the extra half-step on the last portrait.
 const position=clampProgress(-bounds.top/distance)*(leaves.length-.5)
 const page=Math.floor(position)
 const progress=position-page
 selectLeaf(page)
 leaves[page].style.setProperty('--focus',1+.04*(1-progress))
 const next=leaves[page+1]
 if(!next)return
 next.style.setProperty('--focus',1.04+.05*(1-progress))
 if(album.classList.contains('inking')){
  // Align the pigment with the cut so both textures move as one.
  const sweep=(100-100*clampProgress((progress-.06)/.88))+'% 50%'
  ink.style.backgroundPosition=sweep
  next.style.maskPosition=sweep
  // The lower mobile caption is the last part crossed by the diagonal brush.
  const captionStart=portraitAlbum.matches ? .78 : .57
  leaves[page].style.setProperty('--caption',clampProgress(1-progress/.2))
  next.style.setProperty('--caption',clampProgress((progress-captionStart)/.14))
 }else{
  next.style.opacity=progress
 }
 exposure.currentTime=1000*clampProgress((progress-.48)/.46)
}
inkTexture.onload=()=>{
 selectLeaf(-1)
 turnPage()
}
album.classList.add('bound')
addEventListener('scroll',turnPage,{passive:true})
addEventListener('resize',turnPage)
stillAlbum.addEventListener('change',turnPage)
pinnedPortraits.addEventListener('change',()=>{turnPage();draw()})
turnPage()

function setupDarkroom(){
 const section=document.querySelector('#diario')
 const rail=section.querySelector('.negatives')
 const line=rail.firstElementChild
 const lamp=section.querySelector('.lamp')
 const count=section.querySelector('b')
 const native=matchMedia('(max-width:1023px),(prefers-reduced-motion:reduce)')
 const last=frames.length-1
 let index=-1,step,travel
 function measure(){
  step=frames[1].offsetLeft-frames[0].offsetLeft
  travel=section.nextElementSibling.getBoundingClientRect().top-section.getBoundingClientRect().top-section.firstElementChild.offsetHeight
  render()
 }
 function render(){
  const box=section.getBoundingClientRect()
  if(box.top>innerHeight||box.bottom<0)return
  if(!step||(!native.matches&&!travel))return
  const position=native.matches?rail.scrollLeft/step:clamp(-box.top/travel)*last
  line.style.transform=native.matches?'':'translate3d('+(-position*step)+'px,0,0)'
  section.style.setProperty('--entry',reduce?0:clamp(box.top/innerHeight))
  const next=Math.round(position)
  if(next!==index){
   frames[index]?.classList.remove('current')
   index=next
   frames[index]?.classList.add('current')
   count.textContent=String(index+1).padStart(2,'0')
  }
 }
 function select(i){
  const target=(i+frames.length)%frames.length
  if(native.matches)rail.scrollTo({left:target*step,behavior:reduce?'instant':'smooth'})
  else window.main.scroller.scrollTop(section.getBoundingClientRect().top+scrollY+travel*target/last)
 }
 section.querySelectorAll('.lab-nav button').forEach((btn,i)=>btn.onclick=()=>select(index+(i?1:-1)))
 const expose=new IntersectionObserver(entries=>{
  for(const entry of entries)if(entry.isIntersecting){
   entry.target.classList.add('exposed')
   expose.unobserve(entry.target)
  }
 },{threshold:.12})
 frames.forEach((photo,i)=>{
  expose.observe(photo)
  photo.onfocus=()=>{if(photo.matches(':focus-visible')&&!viewer.open&&index!==i)select(i)}
 })
 if(!reduce){
  let pointerFrame=0
  lamp.parentElement.onpointermove=e=>{
   if(e.pointerType==='touch')return
   cancelAnimationFrame(pointerFrame)
   pointerFrame=requestAnimationFrame(()=>{
    const y=e.clientY-lamp.getBoundingClientRect().top
    lamp.style.setProperty('--x',e.clientX+'px')
    lamp.style.setProperty('--y',y+'px')
   })
  }
  lamp.parentElement.onpointerleave=()=>{
   cancelAnimationFrame(pointerFrame)
   lamp.removeAttribute('style')
  }
  for(let i=0;i<42;i++){
   const mote=document.createElement('i')
   const size=1+Math.random()*2
   mote.style.cssText='width:'+size+'px;height:'+size+'px;left:'+Math.random()*100+'%;top:'+Math.random()*100+'%'
   lamp.append(mote)
   mote.animate([{opacity:0},{opacity:.65,offset:.5},{opacity:0,transform:'translate(35px,-14vh)'}],
    {duration:6000+Math.random()*7000,delay:-Math.random()*12000,iterations:Infinity})
  }
 }
 addEventListener('scroll',render,{passive:true})
 rail.addEventListener('scroll',render,{passive:true})
 addEventListener('resize',measure)
 new ResizeObserver(measure).observe(line)
 native.addEventListener('change',measure)
 measure()
}
setupDarkroom()
