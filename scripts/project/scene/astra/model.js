// Astra tanecikleri. Aynı WebGL bağlamında atom ve bağlar birer temel geometriyi paylaşır.
import * as T from '../../vendor/three.bundle.min.js';
import { SPECS } from './specs.js';
import { makeCloud } from './cloud.js';

// Renkler özgün 2B oyunun atom renklerini izler. Fosfor pakette 0x7954ef (mor) idi; özgün çizimdeki çivit mavisine çekildi
// (karbonun moruyla karışmasın diye).
export const ELEMENTS={
 H:['Hidrojen',0xfff7e7],C:['Karbon',0x9352f6],S:['Kükürt',0xffb52d],
 O:['Oksijen',0xf93546],N:['Azot',0x269bed],P:['Fosfor',0x5560ee],
 F:['Flor',0xd15ae9],Cl:['Klor',0x78d331],Br:['Brom',0xff702d],
 Na:['Sodyum',0x1cbbef],K:['Potasyum',0xff842a],Mg:['Magnezyum',0xf43160]
};
const shapes=new Map(), mats=new Map(), signs=new Map();
let grain;
function texture(){
 if(grain)return grain;
 const n=128, pix=new Uint8Array(n*n*4);let seed=142;
 for(let i=0;i<n*n;i++){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   const v=104+(seed>>>26);
   pix.set([v,v,v,255],i*4);
 }
 grain=new T.DataTexture(pix,n,n);
 grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.repeat.set(3,2);
 grain.generateMipmaps=true;grain.minFilter=T.LinearMipmapLinearFilter;grain.magFilter=T.LinearFilter;grain.needsUpdate=true;return grain;
}
function shape(isAtom,cheap){
 const k=isAtom+'-'+cheap;
 if(!shapes.has(k))shapes.set(k,isAtom?new T.SphereGeometry(1,cheap?24:48,cheap?16:32):new T.CylinderGeometry(1,1,1,cheap?12:24));
 return shapes.get(k);
}
function finish(key,cheap){
 const k=key+'-'+cheap;if(mats.has(k))return mats.get(k);
 const bond=key==='bond';
 const base={color:bond?0xc4c5db:ELEMENTS[key][1],metalness:bond?.36:.045,roughness:bond?.29:.285};
 const m=cheap?new T.MeshStandardMaterial(base):new T.MeshPhysicalMaterial({...base,clearcoat:bond?.31:.63,clearcoatRoughness:.24,...(bond?{}:{bumpMap:texture(),bumpScale:.0018})});
 m.name=key;mats.set(k,m);return m;
}
function tag(text,dark){
 const k=text+dark;
 if(!signs.has(k)){
 const cvs=document.createElement('canvas'); cvs.width=384;cvs.height=192;
 const c=cvs.getContext('2d');
 c.font='bold 131px Arial, sans-serif';c.textBaseline='middle';c.textAlign='center';
 c.fillStyle=dark?'#191529':'#fff';c.shadowColor=dark?'#ffffff77':'#15082d80';c.shadowBlur=5;
 c.fillText(text,192,105,364);
 const map=new T.CanvasTexture(cvs); map.colorSpace=T.SRGBColorSpace;
 signs.set(k,new T.SpriteMaterial({map,transparent:true,depthWrite:false,toneMapped:false}));
 }
 const sprite=new T.Sprite(signs.get(k));sprite.renderOrder=8;return sprite;
}
const yAxis=new T.Vector3(0,1,0);
export function makeMolecule(id,{cloud=false,labels=false,cheap=false}={}){
 const spec=SPECS[id];
 if(!spec||spec.id!==id)throw new RangeError('Geçersiz tanecik kimliği');
 const root=new T.Group();root.name=spec.slug;root.userData={id,formula:spec.formula,type:spec.type};
 let hull=null;
 const atoms=[],bonds=[],sprites=[];
 const points=spec.atoms.map(a=>new T.Vector3(...a.xyz));
 spec.atoms.forEach(({radius,element,q},i)=>{
  const ball=new T.Mesh(shape(true,cheap),finish(element,cheap));
  ball.name='atom_'+i+'_'+element;ball.position.copy(points[i]);ball.scale.setScalar(radius);
  ball.castShadow=ball.receiveShadow=!cheap;ball.userData={index:i,element,q,kind:'atom'};root.add(ball);atoms.push(ball);
 });
 for(const [a,b,order] of spec.bonds){
  const line=points[b].clone().sub(points[a]),h=line.length();line.normalize();
  const side=new T.Vector3(-line.y,line.x,0).normalize();
  if(side.lengthSq()<.1)side.set(1,0,0);
  for(let k=0;k<order;k++){
   const shaft=new T.Mesh(shape(false,cheap),finish('bond',cheap));
   shaft.position.lerpVectors(points[a],points[b],.5).addScaledVector(side,(k-(order-1)*.5)*.226);
   const r=order>1?.076:.113;shaft.scale.set(r,h,r);shaft.quaternion.setFromUnitVectors(yAxis,line);
   shaft.name='bond_'+a+'_'+b+'_'+k;shaft.userData={kind:'bond',from:a,to:b,order};shaft.castShadow=shaft.receiveShadow=!cheap;
   root.add(shaft);bonds.push(shaft);
  }
 }
 const view=new T.Vector3(),tmp=new T.Vector3();
 function setLabels(v){
  if(v&&!sprites.length)spec.atoms.forEach(({element,radius},i)=>{
    const symbol=spec.type==='ion'?spec.formula:element;
    const sprite=tag(symbol,['S','H','Cl','Na','Br','K'].includes(element));
    const h=radius*(symbol.length>2?.83:1.07);
    sprite.scale.set(2*h,h,1);sprite.name='label_'+i;
    sprites.push(sprite);root.add(sprite);
  });
  sprites.forEach(s=>s.visible=!!v);
 }
 function setCloud(v){
   if(v&&spec.type!=='ion'&&!hull){hull=makeCloud(spec,{cheap});hull.name='cloud';root.add(hull)}
   if(hull)hull.visible=!!v;
 }
 function update(camera){
  if(!sprites[0]?.visible)return;
  camera.getWorldPosition(view);root.worldToLocal(view);
  sprites.forEach((s,i)=>s.position.copy(points[i]).addScaledVector(tmp.subVectors(view,points[i]).normalize(),spec.atoms[i].radius*1.008));
 }
 setCloud(cloud);setLabels(labels);
 return {root,atoms,bonds,spec,setCloud,setLabels,update,get cloud(){return hull}};
}
// Tüm örnekler sahneden çıkarıldıktan sonra, uygulama kapatılırken çağrılır.
export function disposeShared(){
 for(const cache of [shapes,mats,signs]){for(const item of cache.values()){item.map?.dispose();item.dispose()}cache.clear()}
 grain?.dispose(); grain=undefined;
}