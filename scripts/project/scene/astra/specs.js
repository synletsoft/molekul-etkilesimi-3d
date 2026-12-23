// Synlet molekul-etkilesimi. İndisler kaynak tanecik numaralarıyla aynıdır.
// Uzunluk ve yarıçaplar görsel birimlerdir. q, kutupluluk renkleri için
// şematik bir ağırlıktır. İyonlarda tam yükü temsil eder. Apolar türlerde
// sıfır, net dipol olmadığını belirtir. Bir bağın apolar olduğunu göstermez.
// Açılar NIST CCCBDB (deneysel veriler) ve düzgün dörtyüzlü geometrisinden.
// https://cccbdb.nist.gov/exp2x.asp?casno=7732185&charge=0   H2O
// https://cccbdb.nist.gov/exp2x.asp?casno=7783064&charge=0   H2S
// https://cccbdb.nist.gov/exp2x.asp?casno=7664417&charge=0   NH3
// https://cccbdb.nist.gov/exp2x.asp?casno=7719122&charge=0   PCl3
// https://cccbdb.nist.gov/exp2x.asp?casno=7803512&charge=0   PH3

const RAD=Math.PI/180;
const radii={H:.335, C:.535, O:.50, S:.595, F:.475, Cl:.575, Br:.62, N:.51, P:.595};
const rounded=n=>Math.round(n*1e7)/1e7;
const atom=(element,xyz,q=0,radius=radii[element])=>({element,xyz:xyz.map(rounded),radius,q:rounded(q)});

function molecule(id,formula,slug,name,type,geometry,angle,center,outer,coords,q=0,order=1) {
  const atoms=[atom(center,[0,0,0],q),...coords.map(p=>atom(outer,p,-q/coords.length))];
  const bonds=coords.map((_,i)=>[0,i+1,order]);
  return {id,formula,slug,name,type,geometry,angle,atoms,bonds};
}

function tetra(id,formula,slug,name,outer,d) {
  const t=d/Math.sqrt(3);
  const coords=[[t,t,t],[-t,t,-t],[t,-t,-t],[-t,-t,t]];
  return molecule(id,formula,slug,name,'apolar','Düzgün dörtyüzlü',109.47,'C',outer,coords);
}
function linear(id,formula,slug,name,outer,d) {
  return molecule(id,formula,slug,name,'apolar','Doğrusal',180,'C',outer,[[-d,0,0],[d,0,0]],0,2);
}
function ion(id,formula,slug,name,element,q,radius) {
  return {id,formula,slug,name,type:'ion',geometry:'Tek atomlu iyon',angle:null,
    atoms:[atom(element,[0,0,0],q,radius)],bonds:[]};
}
function bent(id,formula,slug,name,center,d,angle,q) {
  const x=d*Math.sin(angle*RAD/2), y=-d*Math.cos(angle*RAD/2);
  return molecule(id,formula,slug,name,'polar','Açısal',angle,center,'H',[[-x,y,0],[x,y,0]],q);
}
function halide(id,formula,slug,name,element,d,q) {
  const m=molecule(id,formula,slug,name,'polar','Doğrusal',null,element,'H',[[-d,0,0]],q);
  for(const a of m.atoms)a.xyz[0]=rounded(a.xyz[0]+d/2);
  return m;
}
function pyramid(id,formula,slug,name,center,outer,d,angle,q) {
  const z=-d*Math.sqrt((1+2*Math.cos(angle*RAD))/3);
  const r=Math.sqrt(d*d-z*z);
  const coords=[90,210,330].map(a=>[r*Math.cos(a*RAD),r*Math.sin(a*RAD),z]);
  return molecule(id,formula,slug,name,'polar','Üçgen piramit',angle,center,outer,coords,q);
}

export const SPECS=[
  tetra(0,'CCl₄','ccl4','Karbon tetraklorür','Cl',1.67),
  tetra(1,'CF₄','cf4','Karbon tetraflorür','F',1.49),
  tetra(2,'CH₄','ch4','Metan','H',1.27),
  linear(3,'CO₂','co2','Karbondioksit','O',1.32),
  linear(4,'CS₂','cs2','Karbon disülfür','S',1.52),
  ion(5,'Br⁻','br-minus','Bromür iyonu','Br',-1,1.15),
  ion(6,'Cl⁻','cl-minus','Klorür iyonu','Cl',-1,1.09),
  ion(7,'F⁻','f-minus','Florür iyonu','F',-1,.95),
  ion(8,'K⁺','k-plus','Potasyum iyonu','K',1,.98),
  ion(9,'Mg²⁺','mg-2plus','Magnezyum iyonu','Mg',2,.77),
  ion(10,'Na⁺','na-plus','Sodyum iyonu','Na',1,.85),
  bent(11,'H₂O','h2o','Su','O',1.16,104.48,-.82),
  bent(12,'H₂S','h2s','Hidrojen sülfür','S',1.34,92.11,-.40),
  halide(13,'HBr','hbr','Hidrojen bromür','Br',1.44,-.24),
  halide(14,'HCl','hcl','Hidrojen klorür','Cl',1.34,-.36),
  halide(15,'HF','hf','Hidrojen florür','F',1.14,-.57),
  pyramid(16,'NH₃','nh3','Amonyak','N','H',1.24,106.67,-.78),
  pyramid(17,'PCl₃','pcl3','Fosfor triklorür','P','Cl',1.68,100.1,.60),
  // PH3 için zayıf net dipolün yönü gösterilir. Atomik yük tahmini değildir.
  pyramid(18,'PH₃','ph3','Fosfin','P','H',1.39,93.3,-.15),
];

// Orijinal beşli alıştırma sınıflandırması. Listelenen etkileşim
// çiftte bulunan tek etkileşim anlamına gelmez. Örneğin su–su için
// hidrojen bağı ayrıca belirtilebilir, alıştırma anahtarı korunmuştur.
export const INTERACTIONS=[
  'Dipol – dipol',
  'İyon – dipol',
  'İndüklenmiş dipol – indüklenmiş dipol',
  'İyon – indüklenmiş dipol',
  'Dipol – indüklenmiş dipol',
];

// [sol tanecik, sağ tanecik, etkileşim]. Özgün sırada 78 farklı çift.
// https://synletsoft.github.io/molekul-etkilesimi/etkilesimData.json
export const PAIRS=[
  [11,11,0], [11,17,0], [11,0,4], [11,2,4], [11,4,4], [11,18,0],
  [11,5,1], [11,6,1], [11,7,1], [11,8,1], [11,9,1], [11,10,1],
  [12,12,0], [12,17,0], [12,1,4], [12,2,4], [12,4,4], [12,18,0],
  [12,5,1], [12,9,1], [12,10,1], [13,13,0], [13,14,0], [13,15,0],
  [13,17,0], [13,2,4], [13,4,4], [13,18,0], [14,14,0], [14,17,0],
  [14,0,4], [14,1,4], [14,2,4], [14,3,4], [14,4,4], [14,18,0],
  [15,15,0], [15,17,0], [15,2,4], [15,3,4], [15,18,0], [16,16,0],
  [16,17,0], [16,2,4], [16,3,4], [16,18,0], [17,0,4], [17,2,4],
  [17,3,4], [17,5,1], [17,8,1], [17,9,1], [0,0,2], [0,1,2],
  [0,2,2], [0,4,2], [0,18,4], [0,7,3], [0,8,3], [1,2,2],
  [1,3,2], [1,6,3], [1,9,3], [2,2,2], [2,3,2], [2,18,4],
  [2,6,3], [2,10,3], [3,3,2], [4,4,2], [4,18,4], [4,5,3],
  [4,8,3], [4,9,3], [18,18,0], [18,5,1], [18,9,1], [18,10,1],
];
