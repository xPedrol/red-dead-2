import {noise,fireTexture} from './camp.js'
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let flame,flameTime=-100
// Burn lives in the frame's coordinate system, independently of image parallax.
export function burnPhotos(cards){
 const tip=document.createElement('span')
 tip.className='burn-tip';tip.textContent='Acenda';tip.ariaHidden='true'
 document.body.append(tip)
 const lighter=new Image(48,56)
 lighter.src='lighter.svg';lighter.alt='';lighter.className='lighting-cursor'
 document.body.append(lighter)
 let active,flick
 function resetLighter(){
  flick?.cancel();flick=null
  active?.classList.remove('lighting')
  lighter.style.display='none'
 }
 function hideTip(){resetLighter();active=null;tip.classList.remove('visible')}
 function place(e){
  lighter.style.left=(e.clientX-18)+'px'
  lighter.style.top=(e.clientY-5)+'px'
 }
 function light(card,e){
  if(active!==card||!e.detail||reduced.matches||!lighter.naturalWidth)return
  resetLighter()
  place(e)
  card.classList.add('lighting')
  tip.classList.remove('visible')
  lighter.style.display='block'
  flick=lighter.animate([
   {transform:'none'},
   {transform:'translateY(3px) rotate(8deg)',offset:.14},
   {transform:'rotate(-32deg) scale(1.12)',filter:'drop-shadow(0 -3px 5px #ff9529)',offset:.36},
   {transform:'rotate(-24deg) scale(1.06)',offset:.58},
   {transform:'rotate(4deg)',offset:.85},
   {transform:'none'}
  ],{duration:480,easing:'ease-in-out'})
  flick.onfinish=()=>{resetLighter();tip.classList.add('visible')}
 }
 function aim(e){
  if(e.pointerType!=='mouse'||e.currentTarget.querySelector('.burn-paper').style.opacity==='0')return
  active=e.currentTarget
  const x=Math.max(42,Math.min(innerWidth-42,e.clientX+6))
  tip.style.transform='translate3d('+x+'px,'+(e.clientY<50?e.clientY+77:e.clientY-28)+'px,0) translate(-50%,-50%)'
  if(flick)place(e)
  else tip.classList.add('visible')
 }
 addEventListener('blur',hideTip)
 for(const card of cards){
  card.addEventListener('pointerenter',aim)
  card.addEventListener('pointermove',aim)
  card.addEventListener('pointerleave',hideTip)
  card.addEventListener('pointercancel',hideTip)
 }
 const ns='http://www.w3.org/2000/svg';
 cards.forEach((card,index)=>{
  card.onclick=null;card.setAttribute('aria-label','Acender fogo em '+card.getAttribute('aria-label').replace('Ampliar ',''));
  const img=card.querySelector('img'),paper=document.createElement('span'),canvas=document.createElement('canvas');
  paper.className='burn-paper';img.before(paper);paper.append(img);canvas.className='burn-edge';canvas.ariaHidden='true';paper.append(canvas);
  const svg=document.createElementNS(ns,'svg');svg.setAttribute('width','0');svg.setAttribute('height','0');svg.style.position='absolute';
  svg.innerHTML=`<defs><mask id="photo-burn-${index}" maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse" style="mask-type:luminance"><rect width="100%" height="100%" fill="white"/><path fill="black"/></mask></defs>`;
  card.append(svg);paper.style.mask=`url(#photo-burn-${index})`;
  const path=svg.querySelector('path'),ctx=canvas.getContext('2d'),holes=[];
  const probes=[[0,0],[100,0],[0,100]].map(([x,y])=>{const p=document.createElement('i');p.style.cssText=`position:absolute;left:${x}%;top:${y}%;width:0;height:0;pointer-events:none`;card.append(p);return p});
  let visible=false,raf=0,last=0,w=0,h=0;
  const size=()=>{w=card.clientWidth;h=card.clientHeight;canvas.width=Math.ceil(w);canvas.height=Math.ceil(h)};new ResizeObserver(size).observe(card);size();
  function point(e){const [o,a,b]=probes.map(p=>p.getBoundingClientRect()),ax=a.x-o.x,ay=a.y-o.y,bx=b.x-o.x,by=b.y-o.y,det=ax*by-ay*bx,dx=e.clientX-o.x,dy=e.clientY-o.y;return e.detail===0?[.5,.5]:[(dx*by-dy*bx)/det,(dy*ax-dx*ay)/det]}
  function ignite(x,y,age){
   if(!flame)return
   const t=age/650
   ctx.save()
   ctx.globalAlpha=Math.min(1,(1-t)*3)
   const size=35+16*Math.sin(t*Math.PI)
   ctx.drawImage(flame.canvas,x-size*.5,y-size+4,size,size)
   // Brief sparks rise from the paper even if the pointer moves away.
   const u=(age-65)/320
   if(u>0&&u<1){
    ctx.globalAlpha=1-u*u
    for(let i=0;i<8;i++){
     const dx=(noise(i*7,3)-.5)*70,dy=20+noise(i,7)*35
     ctx.fillStyle=i%2?'#ffb443':'#fff2ae'
     ctx.fillRect(x+dx*u,y-dy*u+16*u*u,1.6,3-u)
    }
   }
   ctx.restore()
  }
  function render(now){
   raf=0;if(!visible)return
   const fresh=now-holes.at(-1).at<650
   if(!fresh&&now-last<48){raf=requestAnimationFrame(render);return}
   last=now;ctx.clearRect(0,0,w,h)
   const cut=new Path2D(),tips=[],ignitions=[]
   let d='',finished=false
   for(const {x,y,at,seed} of holes){
    const age=Math.max(0,now-at),cx=x*w,cy=y*h
    const r=5+Math.max(0,age-420)*.0018
    if(r>Math.hypot(w,h)*1.55){finished=true;break}
    const count=Math.max(64,Math.ceil(r*4)),heat=Math.min(1,age/2600)
    for(let j=0;j<count;j++){
     const a=j*Math.PI*2/count,u=Math.cos(a),v=Math.sin(a)
     // Sample the paper at the advancing front. Fine fibres stay fixed as the scorch spreads.
     const X=seed+u*r,Y=seed+v*r
     const coarse=noise(X*.023,Y*.023)-.5,medium=noise(X*.095,Y*.095)-.5
     const rough=Math.min(1,r/65)*43*coarse+Math.min(1,r/22)*16*medium+4.7*(noise(X*.57,Y*.57)-.5)
     const radius=Math.max(3,r+rough+Math.max(0,-v)*.23*(r-5))
     const px=cx+u*radius,py=cy+v*radius
     if(j)cut.lineTo(px,py);else cut.moveTo(px,py)
     d+=(j?'L':'M')+px.toFixed(2)+' '+py.toFixed(2)
     if(j%5===0&&px>0&&py>0&&px<w&&py<h){
      const hot=noise(X*.086+seed,Y*.086+now*.00095)
      tips.push([px,py,hot,heat,u,v])
     }
    }
    cut.closePath();d+='Z'
    if(age<650&&!reduced.matches)ignitions.push([cx,cy,age])
   }
   if(finished){if(active===card)hideTip();paper.style.opacity=0;return}
   path.setAttribute('d',d)
   ctx.lineJoin='round'
   const strength=Math.min(1,(now-holes[0].at)/3600)
   for(const [width,color] of [[51,'#5520000d'],[43,'#55200012'],[36,'#5420001d'],[30,'#6123002c'],[25,'#62280337'],[20,'#41190052'],[16,'#37150780'],[13,'#281109ab'],[10,'#180b07ef'],[7,'#120c09'],[3,'#a62907']]){
    ctx.strokeStyle=color;ctx.lineWidth=width*(.42+.58*strength);ctx.stroke(cut)
   }
   if(!reduced.matches&&now-flameTime>45){
    flame ||= fireTexture();flame.tick(now*.00072,.45);flameTime=now
   }
   for(const [x,y,f,k,u,v] of tips){
    const glow=2+f*12*k
    const g=ctx.createRadialGradient(x,y,0,x,y,glow)
    g.addColorStop(0,'#fff5ab');g.addColorStop(.13,'#ffac25');g.addColorStop(.36,'#f43a03bb');g.addColorStop(1,'#ee310000')
    ctx.globalAlpha=.18+f*.82;ctx.fillStyle=g;ctx.fillRect(x-glow,y-glow,2*glow,2*glow)
    ctx.fillStyle=f>.55?'#ffdc7f':'#ff560d';ctx.fillRect(x-.8,y-.8,1.7,1.7)
    ctx.fillStyle='#2b1009';ctx.fillRect(x+u*(3+f*8),y+v*(3+f*8),1,1)
    if(f>.63&&k>.1&&flame&&!reduced.matches){
     const z=(f-.61)*108*k
     ctx.globalAlpha=.65*k;ctx.drawImage(flame.canvas,x-z*.5,y-z*.95,z,z*1.1)
    }
   }
   ctx.globalAlpha=1
   for(const ignition of ignitions)ignite(...ignition)
   raf=requestAnimationFrame(render)
  }
  new IntersectionObserver(([entry])=>{
   visible=entry.isIntersecting
   if(visible&&holes.length&&!raf)raf=requestAnimationFrame(render)
  }).observe(card)
  card.addEventListener('click',e=>{
   const [x,y]=point(e)
   if(x<0||x>1||y<0||y>1||paper.style.opacity==='0')return
   const at=performance.now()
   holes.push({x,y,at,seed:Math.random()*240})
   card.style.background='transparent'
   visible=true;cancelAnimationFrame(raf);render(at)
   light(card,e)
  })
 })
}

