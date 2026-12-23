// Renkler göreli kutupluluğu gösterir. Bu zarf bir kuantum kimyası hesabı değildir.
// Izgara yalnızca üretimde örneklenir. Sahneye yüzey ve ince ağ olmak üzere iki nesne eklenir.
import * as T from '../../vendor/three.bundle.min.js';

const palette = [0x457aff, 0x2ecbff, 0x65ead9, 0xffda71, 0xff554d, 0xff375c].map(x=>new T.Color(x));
const silver = new T.Color(0xa4e6f5);
const axes = [1, 2, 4];
const edges = [[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];

export function makeCloud(spec, {cheap=false}={}) {
  const root = new T.Group();
  root.name = 'cloud';
  const {atoms, type} = spec;
  if (type === 'ion' || atoms.length < 2) return root;
  const polar = type === 'polar';
  const points = atoms.map(({xyz:[x,y,z], radius, q})=>({x,y,z,r:radius+.36, q:q||0}));
  const sources = points.slice();
  // Bu model kümesinde merkez atom, öteki atomlara toplam karesel uzaklığı en küçük olandır.
  const cost = a=>points.reduce((n,b)=>n+(a.x-b.x)**2+(a.y-b.y)**2+(a.z-b.z)**2,0);
  const hub = points.reduce((a,b)=>cost(a)<=cost(b)?a:b);
  for (const p of points) if (p !== hub) {
    sources.push({x:(hub.x+p.x)/2,y:(hub.y+p.y)/2,z:(hub.z+p.z)/2,r:.69*Math.max(hub.r,p.r)});
  }
  // Kompakt destekli yumuşak çekirdek. Tek bir atomun yarıçapında alan sıfır olur.
  function field(x,y,z){
    let f=1;
    for(const p of sources){
      const t=2-((x-p.x)**2+(y-p.y)**2+(z-p.z)**2)/(p.r*p.r);
      if(t>0)f-=t*t*t;
    }
    return f;
  }
  const step=cheap ? .237 : .169;
  const margin=step+.01;
  const min = key=>Math.min(...sources.map(p=>p[key]-1.42*p.r))-margin;
  const size = key=>2+Math.ceil((Math.max(...sources.map(p=>p[key]+1.42*p.r))-min(key))/step);
  const x0=min('x'),y0=min('y'),z0=min('z'), nx=size('x'),ny=size('y'),nz=size('z');
  const stride=[1,nx,nx*ny], count=nx*ny*nz;
  const values=new Float32Array(count), cells=new Int32Array(count);
  const off = Array.from({length:8},(_,i)=>(i&1)+((i>>1)&1)*nx+(i>>2)*nx*ny);
  for(let z=0,i=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)
    values[i++]=field(x0+x*step,y0+y*step,z0+z*step);

  // Surface nets. Birim küpün kenarlarındaki kesişmelerin ortalaması tek bir köşeye dönüşür.
  const xyz=[], faces=[], lines=[], signal=[];
  for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){
    const k=x+y*nx+z*nx*ny,inside=values[k]<0;
    let uniform=true;
    for(let n=1;n<8;n++)if((values[k+off[n]]<0)!==inside){uniform=false;break;}
    if(uniform)continue;
    let X=0,Y=0,Z=0,hits=0;
    for(const [i,j] of edges){
      const a=values[k+off[i]], b=values[k+off[j]];
      if((a<0)===(b<0))continue;
      const t=a/(a-b),d=i^j;
      X+=(i&1)+(d===1?t:0);Y+=((i>>1)&1)+(d===2?t:0);Z+=(i>>2)+(d===4?t:0);
      hits++;
    }
    X=x0+step*(x+X/hits);Y=y0+step*(y+Y/hits);Z=z0+step*(z+Z/hits);
    const a=cells[k]=xyz.length/3;
    xyz.push(X,Y,Z);
    if(polar){
      let v=0;
      for(const p of points) v+=p.q/((X-p.x)**2+(Y-p.y)**2+(Z-p.z)**2+.08);
      signal.push(v);
    }
    for(let dim=0;dim<3;dim++){
      if((values[k+off[axes[dim]]]<0)===inside)continue;
      const u=stride[(dim+1)%3],v=stride[(dim+2)%3];
      const b=cells[k-u],c=cells[k-u-v],d=cells[k-v];
      // Zıt sarımlı komşu yüzlerin paylaştığı çizgi bir kez çizilir.
      if(inside){faces.push(a,b,c,a,c,d); lines.push(a,b,b,c);}
      else {faces.push(a,c,b,a,d,c); lines.push(a,d,d,c);}
    }
  }
  const rgb=[], color=new T.Color();
  const neg=Math.max(1e-8,-Math.min(...signal)),pos=Math.max(1e-8,...signal);
  for(let i=0;i<xyz.length/3;i++){
    if(polar){
      const v=signal[i], s=T.MathUtils.clamp(v/(v<0?neg:pos)*1.46,-1,1);
      const u=(1-s)*.5*(palette.length-1),j=Math.min(Math.floor(u),palette.length-2);
      color.copy(palette[j]).lerp(palette[j+1],u-j);
    }else color.copy(silver);
    rgb.push(color.r,color.g,color.b);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  geo.setIndex(faces); geo.computeVertexNormals();
  const transparent={transparent:true,depthWrite:false,vertexColors:true,toneMapped:false};
  const surface=new T.MeshBasicMaterial({...transparent,opacity:polar ? .13 : .064});
  // Görüş açısı daraldıkça kenarı aydınlat. Orta kısımda semboller okunur kalsın.
  surface.onBeforeCompile=s=>{
    s.vertexShader='varying float rim;\n'+s.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\nrim=1.0-clamp(dot(normalize(normalMatrix*normal),normalize(-mvPosition.xyz)),0.0,1.0);');
    s.fragmentShader='varying float rim;\n'+s.fragmentShader.replace('#include <opaque_fragment>',
      'diffuseColor.a*=0.55+3.6*rim*rim;\n#include <opaque_fragment>');
  };
  const shell=new T.Mesh(geo,surface);
  const grid=new T.BufferGeometry();
  grid.setAttribute('position',geo.attributes.position);
  grid.setAttribute('color',geo.attributes.color);
  grid.setIndex(lines);
  const net=new T.LineSegments(grid,new T.LineBasicMaterial({...transparent,opacity:polar ? .27 : .14}));
  shell.name='cloud-surface'; net.name='cloud-grid';
  shell.raycast=net.raycast=()=>{};
  shell.renderOrder=1; net.renderOrder=2;
  root.add(shell,net);
  return root;
}