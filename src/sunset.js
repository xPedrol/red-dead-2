import {smoothstep} from 'three/src/math/MathUtils.js'

const ink='#060504'
const clamp=x=>Math.min(1,Math.max(0,x))
const ease=(x,a,b)=>smoothstep(x,a,b)

// Prepare both exposures once, before the scroll-driven dissolve.
function exposures(image,random){
  const sheet=document.createElement('canvas')
  sheet.width=image.naturalWidth
  sheet.height=image.naturalHeight
  const ctx=sheet.getContext('2d')
  ctx.drawImage(image,0,0)
  const pixels=ctx.getImageData(0,0,sheet.width,sheet.height), d=pixels.data
  const photo=document.createElement('canvas')
  photo.width=sheet.width
  photo.height=sheet.height
  // A bounded luminance pass brings out the silhouette without sharpening JPEG noise.
  const stride=sheet.width*4
  const source=d.slice()
  for(let i=2*stride;i<d.length-2*stride;i+=4){
    const k=i+1
    const mean=(source[k-8]+source[k+8]+source[k-2*stride]+source[k+2*stride])*.25
    const edge=source[k]-mean
    if(Math.abs(edge)<2)continue
    const detail=Math.max(-16,Math.min(16,edge*1.4))
    for(let c=0;c<3;c++)d[i+c]+=detail
  }
  photo.getContext('2d').putImageData(pixels,0,0)
  for(let i=0;i<d.length;i+=4){
    const grain=(random()+random()-1)*11
    const light=d[i+1]+grain*.28
    const sun=ease(light,218,251)
    const red=ease(light,92,196)*ease(d[i+2]+grain*.35,22,104)
    const fleck=random()<.002?55:0
    d[i]=9+red*190+sun*55+grain+fleck
    d[i+1]=6+red*21+sun*191+grain+fleck
    d[i+2]=5+red*8+sun*121+grain+fleck
  }
  ctx.putImageData(pixels,0,0)
  return {photo,poster:sheet}
}

// Project the two wings separately. The wrist trails the shoulder and
// the outer feathers fold back on the recovery stroke.
function wing(ctx,side,beat,power,bank,turn){
  const arm=.19+side*bank+power*Math.sin(beat)*.94
  const wrist=.09+side*bank+power*Math.sin(beat-.67)*1.13
  const fold=power*Math.max(0,Math.cos(beat))
  const reach=.61*Math.cos(arm)
  const lift=.61*Math.sin(arm)
  function point(span,chord){
    const outer=Math.max(0,span-.61)
    const inner=Math.min(1,span/.61)
    const depth=reach*inner+outer*Math.cos(wrist)*(1-.28*fold)
    const height=lift*inner+outer*Math.sin(wrist)
    return [chord+side*turn*depth+outer*fold*.56,
      -height+side*depth*.24]
  }
  ctx.beginPath()
  ctx.moveTo(-.23,-.06)
  ctx.quadraticCurveTo(...point(.31,-.22),...point(.61,-.29))
  ctx.quadraticCurveTo(...point(.89,-.31),...point(1.14,-.19))
  for(let i=0;i<6;i++){
    const x=-.19+i*.104, span=1.35-.021*(i-2)**2
    ctx.quadraticCurveTo(...point(span-.08,x+.03),...point(span,x+.106))
    ctx.lineTo(...point(1.09-i*.043,x+.088))
  }
  ctx.quadraticCurveTo(...point(.44,.41),.16,.06)
  ctx.fill()
}

function flock(ctx,birds,p,time,w,h){
  const visibility=ease(p,.02,.12)*(1-ease(p,.61,.77))
  if(!visibility)return
  for(const bird of birds){
    const {depth,phase,group}=bird
    // Forward flight continues even if the visitor stops scrolling.
    const u=(p*1.54+time*(.055+.07*group)-bird.delay+1)%1
    const x=w*(1.16-1.32*u)
    const rise=(.10+.085*group)*Math.exp(-((u-.5)**2)/.057)
    const y=h*(.47-.31*u+bird.y-rise+.044*Math.sin(5*u+group*4)+.012*Math.sin(time*1.3+phase))
    const size=Math.min(h,w*1.36)*depth*(.85+.38*u)
    if(x < -2*size||x>w+2*size)continue
    const beat=time*bird.speed+phase
    const power=ease(Math.sin(time*1.55+phase),-.74,.06)
    const bank=.24*Math.sin(6*u+phase)+.15*Math.sin(time*1.2+phase)
    const turn=.42+.18*Math.sin(phase+u*4)
    ctx.save()
    ctx.translate(x,y+size*.054*power*Math.sin(beat-.42))
    ctx.rotate(.12+.16*Math.cos(5*u+phase))
    ctx.scale(size,size)
    ctx.globalAlpha=visibility*(.69+.3*group)
    ctx.fillStyle=ink
    ctx.beginPath()
    ctx.moveTo(-.67,-.035)
    ctx.lineTo(-.54,-.087)
    ctx.bezierCurveTo(-.46,-.18,-.35,-.148,-.28,-.102)
    ctx.quadraticCurveTo(-.06,-.166,.22,-.046)
    ctx.lineTo(.61,-.098)
    ctx.quadraticCurveTo(.68,.035,.61,.142)
    ctx.lineTo(.21,.056)
    ctx.bezierCurveTo(.04,.092,-.12,.17,-.36,.032)
    ctx.lineTo(-.53,-.008)
    ctx.fill()
    wing(ctx,-1,beat,power,bank,turn)
    wing(ctx,1,beat,power,bank,turn)
    ctx.restore()
  }
}

// A single aperture stays above the navigation through the cut to the opening.
function aperture(el,r){
  const radius=Math.max(0,r)
  el.style.background=radius===0?ink:
    'radial-gradient(circle at 50% 46%, transparent '+radius+'px, '+ink+' '+(radius+Math.min(18,radius*.06))+ 'px)'
}

export function sunset(startAt){
  const section=document.querySelector('#ocaso'), stage=section.firstElementChild
  const canvas=stage.querySelector('canvas'),ctx=canvas.getContext('2d')
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  const iris=document.createElement('div')
  iris.className='cinema-iris'
  iris.hidden=true
  document.body.append(iris)
  let seed=1899
  const random=()=> (seed=seed*16807%2147483647)/2147483647
  const birds=Array.from({length:28},(_,i)=>{
    const group=i<14?0:i<23?.5:1
    const depth=(.013+.039*group*group)*(.72+.59*random())
    return {group,depth,phase:random()*Math.PI*2,
      y:(random()-.5)*.21+.05*group,
      delay:group*.39+random()*.44,
      speed:(15+random()*6)*(1-.34*group)}
  })
  let flight=0
  const image=new Image()
  let layers,visible=false,frame=0,cutting=false,previous=0
  function request(){
    if(!frame&&visible&&!cutting&&!reduce.matches)frame=requestAnimationFrame(draw)
  }
  function backToStart(radius){
    cutting=true
    const start=performance.now()
    let opened
    function cut(t){
      if(!opened){
        aperture(iris,radius*(1-ease(t-start,0,260)))
        if(t-start>=260){
          if(window.main?.scroller)window.main.scroller.scrollTop(0)
          else window.scrollTo(0,0)
          const hero=document.querySelector('#inicio')
          hero.tabIndex=-1
          hero.focus({preventScroll:true})
          document.body.classList.remove('at-sunset')
          opened=t+120
        }
      }else{
        const u=ease(t-opened,0,1000)
        aperture(iris,Math.hypot(innerWidth,innerHeight)*.58*u)
        if(u>=1){
          iris.hidden=true
          cutting=false
          request()
          return
        }
      }
      requestAnimationFrame(cut)
    }
    requestAnimationFrame(cut)
  }
  function draw(t){
    frame=0
    if(!visible||reduce.matches||cutting)return
    const rect=section.getBoundingClientRect()
    const height=stage.offsetHeight
    const p=clamp(-rect.top/Math.max(1,rect.height-height))
    if(p<.88&&p>.02)request()
    if(t-previous<30&&frame)return
    if(p>.02&&p<.77)flight+=Math.min(65,t-previous)*.001
    previous=t
    if(!layers&&image.naturalWidth)layers=exposures(image,random)
    const scale=Math.min(devicePixelRatio,3,Math.sqrt(8294400/(stage.offsetWidth*height)))
    const w=Math.round(stage.offsetWidth*scale),h=Math.round(height*scale)
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    if(layers){
      const {photo,poster}=layers
      const portrait=w/h<.72
      const zoom=(1+(portrait?.055:.18)*ease(p,0,.85)+.39*ease(p,.68,1))*Math.max(w/poster.width,h/poster.height)
      const dw=poster.width*zoom,dh=poster.height*zoom
      const focus=ease(p,.72,.96)
      // Clamp both edges even as the iris moves towards the rider.
      const x=Math.max(w-dw,Math.min(0,w*.5-dw*(.525-.011*focus)))
      const y=Math.max(h-dh,Math.min(0,h*.46-dh*(.455-.145*focus)))
      ctx.imageSmoothingQuality='high'
      const mix=ease(p,.07,.54)
      if(mix<1)ctx.drawImage(photo,x,y,dw,dh)
      ctx.globalAlpha=mix
      if(mix>0)ctx.drawImage(poster,x,y,dw,dh)
      ctx.globalAlpha=1
      flock(ctx,birds,p,flight,w,h)
      const vignette=ctx.createRadialGradient(w*.5,h*.46,h*.13,w*.5,h*.46,Math.hypot(w,h)*.57)
      vignette.addColorStop(0,'#10060000')
      vignette.addColorStop(1,'#0c0302d9')
      ctx.fillStyle=vignette
      ctx.fillRect(0,0,w,h)
    }
    document.body.classList.toggle('at-sunset',p>.015)
    iris.hidden=p<=.56
    if(!iris.hidden){
      const radius=Math.hypot(innerWidth,innerHeight)*.58*(1-ease(p,.56,.93))+
        Math.min(innerWidth,innerHeight)*.19*(1-ease(p,.88,1))
      aperture(iris,radius)
      if(p>=.978)backToStart(radius)
    }
  }
  function sync(){
    section.classList.toggle('playing',!reduce.matches)
    if(!visible||reduce.matches){
      document.body.classList.remove('at-sunset')
      if(!cutting)iris.hidden=true
    }
    request()
  }
  image.onload=request
  image.src='ocaso.png'
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting
    sync()
  },{rootMargin:'250px'}).observe(section)
  addEventListener('scroll',request,{passive:true})
  addEventListener('resize',sync)
  reduce.addEventListener('change',sync)
  sync()
  if(startAt==='ocaso'){
    const timer=setInterval(()=>{
      if(!window.main?.introFinished)return
      clearInterval(timer)
      window.main.scroller.scrollTop(section.getBoundingClientRect().top+scrollY)
    },100)
  }
}
