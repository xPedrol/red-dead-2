import * as T from 'three'
import colorURL from './steel.jpg'
import roughnessURL from './steel-roughness.jpg'

// Atlas quadrants: brushed steel, drum face, raised discs, dark recesses.
// The original side-view UVs collapse on end faces. Project each triangle
// onto its widest plane, keeping the grain fixed to the part as it turns.
function project(geometry,disc,angle){
 const g=geometry.index?geometry.toNonIndexed():geometry.clone()
 g.computeBoundingBox()
 const {min,max}=g.boundingBox
 const cos=Math.cos(angle),sin=Math.sin(angle)
 const pos=g.attributes.position,uv=new T.BufferAttribute(new Float32Array(pos.count*2),2)
 const points=[new T.Vector3(),new T.Vector3(),new T.Vector3()],normal=new T.Vector3()
 for(let i=0;i<pos.count;i+=3){
  points.forEach((v,k)=>v.fromBufferAttribute(pos,i+k))
  T.Triangle.getNormal(...points,normal)
  const x=Math.abs(normal.x),y=Math.abs(normal.y),z=Math.abs(normal.z)
  const end=x>=y&&x>=z
  const tile=end?disc:0
  const u=end?'y':'x',v=!end&&z>y?'y':'z'
  const scale=tile?Math.max(max.y-min.y,max.z-min.z):Math.max(max[u]-min[u],max[v]-min[v])
  const span=Math.max(scale,.001)*1.016
  points.forEach((p,k)=>{
   const du=(p[u]-(min[u]+max[u])/2)/span
   const dv=(p[v]-(min[v]+max[v])/2)/span
   const a=.5+(tile?du*cos-dv*sin:du)
   const b=.5+(tile?du*sin+dv*cos:dv)
   uv.setXY(i+k,((tile%2)+a)/2,(Math.floor(tile/2)+b)/2)
  })
 }
 g.setAttribute('uv',uv)
 return g
}

export async function finishSteel(gltf,parts,gpu){
 const loader=new T.TextureLoader()
 const [map,roughnessMap]=await Promise.all([colorURL,gpu&&roughnessURL].map(async url=>{
  if(!url)return null
  const texture=await loader.loadAsync(url).catch(()=>null)
  if(texture){texture.flipY=false;texture.anisotropy=4}
  return texture
 }))
 if(!map)return
 map.colorSpace=T.SRGBColorSpace
 const steel=new T.MeshStandardMaterial({map,metalness:.76,roughness:roughnessMap ? .82 : .46,
  roughnessMap,bumpMap:roughnessMap,bumpScale:-.035})
 // Recesses stay in shadow even when the studio lights face the drum.
 const recess=new T.MeshBasicMaterial({map,color:0xb9b9b9,toneMapped:false})
 parts.forEach((part,i)=>part.traverse(mesh=>{
  if(!mesh.isMesh||mesh.material.map)return
  const id=gltf.parser.associations.get(mesh.material)?.materials
  // Leave the original engraving, pearl, trim, screws and muzzle intact.
  if(i>27||!(id===2||(id===4&&i>=14&&i<=22)))return
  const tile=i===10?1:i>=13&&i<=22?(id===4?3:2):0
  // First disc sits on -Y. Align the five contact shadows and vary disc wear.
  mesh.geometry=project(mesh.geometry,tile,tile===1?Math.PI:i*1.17)
  mesh.material=tile===3?recess:steel
 }))
}
