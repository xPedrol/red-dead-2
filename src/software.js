import * as T from 'three'
// CPU triangle rasterizer for browsers without a WebGL 2 context.
export function software(){
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d'),cache=new Map(),maps=new Map()
 let frame,z,w,h
 function resize(W,H){
  const scale=Math.min(1.25,Math.sqrt(690000/(W*H)))
  canvas.width=w=Math.round(W*scale);canvas.height=h=Math.round(H*scale)
  canvas.style.width='100%';canvas.style.height='100%'
  frame=ctx.createImageData(w,h);z=new Float64Array(w*h)
 }
 function prepare(mesh){
  let g=mesh.geometry,m=mesh.material,map=m.map,texture
  if(map&&!maps.has(map))try{
   let c=document.createElement('canvas'),a=c.getContext('2d')
   c.width=2048;c.height=Math.max(1,Math.round(map.image.height*2048/map.image.width))
   a.drawImage(map.image,0,0,c.width,c.height)
   maps.set(map,{w:c.width,h:c.height,data:a.getImageData(0,0,c.width,c.height).data})
  }catch{maps.set(map,null)}
  let pos=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv,col=m.color.clone().convertLinearToSRGB()
  return {pos,n,uv,idx:g.index?.array,tex:maps.get(map),col,metal:m.metalness,out:new Float32Array(pos.count*6)}
 }
 const point=new T.Vector3(),normal=new T.Vector3(),vp=new T.Matrix4(),mat=new T.Matrix4(),nm=new T.Matrix3()
 function render(scene,cam){
  scene.updateMatrixWorld();cam.updateMatrixWorld()
  vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
  z.fill(2);const buf=frame.data;buf.fill(0)
  scene.traverseVisible(mesh=>{
   if(!mesh.isMesh)return
   if(!cache.has(mesh))cache.set(mesh,prepare(mesh))
   const {pos,n,uv,idx,tex,col,metal,out:o}=cache.get(mesh)
   mat.multiplyMatrices(vp,mesh.matrixWorld);nm.getNormalMatrix(mesh.matrixWorld)
   for(let i=0;i<pos.count;i++){
    let k=i*6;point.fromBufferAttribute(pos,i).applyMatrix4(mat)
    o[k]=(point.x+1)*w*.5;o[k+1]=(1-point.y)*h*.5;o[k+2]=point.z
    normal.fromBufferAttribute(n,i).applyNormalMatrix(nm)
    let d=normal.y*.68-normal.x*.42+normal.z*.55
    o[k+3]=.51+.51*Math.max(0,d)+.22*Math.abs(normal.y)+metal*.51*Math.pow(Math.max(0,normal.z*.88+normal.y*.42-normal.x*.2),14)
    if(tex){o[k+4]=uv.getX(i);o[k+5]=uv.getY(i)}
   }
   for(let j=0,end=idx?idx.length:pos.count;j<end;j+=3){
    let a=(idx?idx[j]:j)*6,b=(idx?idx[j+1]:j+1)*6,c=(idx?idx[j+2]:j+2)*6
    const x=o[a],y=o[a+1],bx=o[b],by=o[b+1],cx=o[c],cy=o[c+1],dx=bx-x,dy=by-y,ex=cx-x,ey=cy-y,D=dx*ey-dy*ex
    if(D>=-.00001||o[a+2]>=1||o[b+2]>=1||o[c+2]>=1)continue
    const l=Math.max(0,Math.floor(Math.min(x,bx,cx))),r=Math.min(w-1,Math.ceil(Math.max(x,bx,cx))),u=Math.max(0,Math.floor(Math.min(y,by,cy))),v=Math.min(h-1,Math.ceil(Math.max(y,by,cy)))
    for(let yy=u;yy<=v;yy++)for(let xx=l;xx<=r;xx++){
     const B=((xx+.5-x)*ey-(yy+.5-y)*ex)/D,C=((yy+.5-y)*dx-(xx+.5-x)*dy)/D,A=1-B-C
     if(A<0||B<0||C<0)continue
     let id=yy*w+xx,depth=A*o[a+2]+B*o[b+2]+C*o[c+2]
     if(depth>=z[id])continue
     z[id]=depth
     const light=A*o[a+3]+B*o[b+3]+C*o[c+3],k=id*4
     let t=0
     if(tex)t=4*(Math.round(Math.min(1,Math.max(0,A*o[a+4]+B*o[b+4]+C*o[c+4]))*(tex.w-1))+tex.w*Math.round(Math.min(1,Math.max(0,A*o[a+5]+B*o[b+5]+C*o[c+5]))*(tex.h-1)))
     buf[k]=col.r*light*(tex?tex.data[t]:255)+9;buf[k+1]=col.g*light*(tex?tex.data[t+1]:250)+8;buf[k+2]=col.b*light*(tex?tex.data[t+2]:245)+8;buf[k+3]=255
    }
   }
  })
  ctx.putImageData(frame,0,0)
 }
 return {domElement:canvas,render,setSize:resize}
}

