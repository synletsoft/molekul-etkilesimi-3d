// Tanecik çifti: kaidenin üstünde yan yana duran iki tanecik, yük bulutları, dipol okları, tür etiketleri ve
// aralarındaki etkileşim çizgisi. Tanecikler Astra paketinden gelir (astra/model.js); bu dosya onları oyunun
// durumuna bağlar. Durum üç etikettir: sol taneciğin türü, sağ taneciğin türü, etkileşimin adı.
// Kural denetimi rules.js içindedir; buradan check ve nextMove olarak dışa açılır.
import * as THREE from '../vendor/three.bundle.min.js';
import * as tw from '../core/tween.js';
import { SPECS, CLASSES, TYPES, typeOf, bondDipoles, hbondOf, formulaHtml, classTitle } from '../data/particles.js';
import { makeMolecule } from './astra/model.js';
import { check as ruleCheck, nextMove as ruleNext, emptyState, countOf, SLOTS } from './rules.js';
import { glowSprite, softDotTexture, PODIUM_TOP, PODIUM_R } from './environment.js';
import { PALETTES } from './palette.js';
import { makeLabel } from './stage.js';

/** Sahne ölçüleri (tek yerde): çiftin sığdığı genişlik, taneciklerin yüksekliği, aralıklar. */
export const G = {
  CY: 0.84, // taneciklerin merkez yüksekliği
  BOX_W: 4.5, // çiftin (bulutlarıyla) sığdırıldığı genişlik
  S_MAX: 0.6, // küçük çiftlerin büyütülme sınırı
  GAP: 0.95, // iki taneciğin bulutları arasındaki açıklık (ölçeksiz birim)
  GAP_NEAR: 0.3, // etkileşim kurulunca kalan açıklık
  PAD_MOL: 0.5, // molekül bulutunun atomlardan taşma payı
  PAD_ION: 0.36,
  TAG_DROP: 0.13, // tür etiketinin taneciğin altında durduğu uzaklık
  NAME_RISE: 0.2, // etkileşim adının çiftin üstünde durduğu uzaklık
  BEADS: 7, // etkileşim çizgisindeki boncuk sayısı
  // dörtyüzlü molekülde komşuya bakan taban atomunun yönü (önden komşuya doğru, radyan): sol 113°, sağ 105°.
  // Kamera sahnenin biraz sağında durduğu için sol molekül birkaç derece fazla döner; ikisi ekranda simetrik görünür.
  TETRA_AZ: { L: 1.97, R: 1.833 },
};

/** Çifti çerçeveleyen kamera kutusu: etiketler ve kaidenin üstü de içindedir. */
export const VIEW = {
  mode: 'normal',
  target: [0, 0.86, 0],
  box: [4.9, 3.0, 0.9],
  set() {},
};

const X = new THREE.Vector3(1, 0, 0);
const Y = new THREE.Vector3(0, 1, 0);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const SIDE = { L: 0, R: 1 };

export function createPair(ctx, { env = null, theme = 'dark' } = {}) {
  const cheap = ctx.quality.cheap;
  let Pal = PALETTES[theme].pair;
  const group = new THREE.Group();
  group.name = 'tanecik-cifti';
  // iki taneciği taşıyan grup: çift değişirken küçülüp büyür
  const stageG = new THREE.Group();
  stageG.position.y = G.CY;
  group.add(stageG);

  // çift, kendi merkezinin sağına soluna dönülerek incelenir; arkasına geçilmez (sol, solda kalır)
  ctx.controls.minAzimuthAngle = -1.05;
  ctx.controls.maxAzimuthAngle = 1.05;
  ctx.controls.minPolarAngle = 0.6;
  ctx.controls.maxPolarAngle = 1.5;

  // ---------- durum ----------
  let ids = [14, 14];
  let st = emptyState();
  let order = []; // etiketlerin konma sırası (geri alma için)
  let scale = 0.5;
  const near = { k: 0 }; // 0: ayrı, 1: etkileşim kurulmuş
  const show = { symbols: true, clouds: true, dipoles: false };
  let all = false; // gösterimlerde: türü belirlenmemiş taneciğin bulutu da görünür
  let slots = true; // boş yuvalar (soru işaretleri): true hepsi, 'tur' yalnızca tür yuvaları, false hiçbiri (gösterimlerde)
  let alert = false;
  let london = null; // London canlandırmasının saati
  const cache = new Map();
  const recs = { L: null, R: null };
  const api = { onTap: null };

  // ---------- renk yardımcıları ----------
  const ramp = [];
  const silver = new THREE.Color();
  const tmpC = new THREE.Color();
  const loadPalette = () => {
    ramp.length = 0;
    for (const hex of Pal.cloud.ramp) ramp.push(new THREE.Color(hex));
    silver.set(Pal.cloud.silver);
  };
  loadPalette();
  /** s: +1 kısmi artı (mavi) … −1 kısmi eksi (kırmızı). */
  const rampAt = (s, out) => {
    const u = (1 - clamp(s, -1, 1)) * 0.5 * (ramp.length - 1);
    const j = Math.min(Math.floor(u), ramp.length - 2);
    return out.copy(ramp[j]).lerp(ramp[j + 1], u - j);
  };

  // ---------- ok (dipol) ----------
  const arrowMats = {};
  const arrowMat = (key) => {
    if (!arrowMats[key]) arrowMats[key] = new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
    return arrowMats[key];
  };
  const paintArrows = () => {
    const d = Pal.dipole;
    arrowMat('bond').color.set(d.bond);
    arrowMat('bond').opacity = d.opacity;
    arrowMat('net').color.set(d.net);
    arrowMat('net').opacity = d.opacity;
    // çevre çizgisi: açık renkli atomların üstünde ok kaybolmasın
    arrowMat('halo').color.set(d.bond === 0xffffff ? 0x14131f : 0xffffff);
    arrowMat('halo').opacity = 0.5;
  };
  paintArrows();
  const shaftGeo = new THREE.CylinderGeometry(1, 1, 1, cheap ? 8 : 14);
  const headGeo = new THREE.ConeGeometry(1, 1, cheap ? 10 : 18);
  /** a noktasından b noktasına ok. Kök, okun kuyruğundadır; boyu y ölçeğiyle büyür. */
  function makeArrow(a, b, r, kind) {
    const root = new THREE.Group();
    const dir = b.clone().sub(a);
    const len = dir.length();
    dir.normalize();
    root.position.copy(a);
    root.quaternion.setFromUnitVectors(Y, dir);
    const head = Math.min(len * 0.48, r * 4.6);
    const add = (mat, grow, order) => {
      const shaft = new THREE.Mesh(shaftGeo, mat);
      shaft.scale.set(r * grow, len - head, r * grow);
      shaft.position.y = (len - head) / 2;
      const cone = new THREE.Mesh(headGeo, mat);
      cone.scale.set(r * 2.7 * grow, head * (grow > 1 ? 1.12 : 1), r * 2.7 * grow);
      cone.position.y = len - head / 2;
      for (const m of [shaft, cone]) {
        m.renderOrder = order;
        m.raycast = () => {};
        root.add(m);
      }
    };
    add(arrowMat('halo'), 1.5, 6);
    add(arrowMat(kind), 1, 7);
    root.scale.set(1, 0.001, 1);
    root.visible = false;
    return root;
  }

  // ---------- tanecik ----------
  const rimPatch = (mat) => {
    // bulutun kenarı parlar, ortası saydam kalır (Astra bulutundaki ayar)
    mat.onBeforeCompile = (s) => {
      s.vertexShader = 'varying float rim;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nrim=1.0-clamp(dot(normalize(normalMatrix*normal),normalize(-mvPosition.xyz)),0.0,1.0);');
      s.fragmentShader = 'varying float rim;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'diffuseColor.a*=0.55+3.6*rim*rim;\n#include <opaque_fragment>');
    };
    return mat;
  };

  /** İyonun yük bulutu: tek renkli küre kabuğu (katyon mavi, anyon kırmızı). Astra iyonlara bulut çizmez. */
  function ionShell(rec) {
    const r = rec.spec.atoms[0].radius + G.PAD_ION * 0.92;
    const root = new THREE.Group();
    const transparent = { transparent: true, depthWrite: false, toneMapped: false };
    const shell = new THREE.Mesh(new THREE.SphereGeometry(r, cheap ? 20 : 36, cheap ? 14 : 24), rimPatch(new THREE.MeshBasicMaterial({ ...transparent })));
    // enlem ve boylam çizgilerinden ince ağ
    const pts = [];
    const ring = (fn, n = 40) => {
      for (let i = 0; i < n; i++) pts.push(...fn((i / n) * Math.PI * 2), ...fn(((i + 1) / n) * Math.PI * 2));
    };
    const LAT = cheap ? 5 : 7;
    for (let k = 1; k < LAT; k++) {
      const y = r * Math.cos((k / LAT) * Math.PI);
      const rr = r * Math.sin((k / LAT) * Math.PI);
      ring((a) => [rr * Math.cos(a), y, rr * Math.sin(a)]);
    }
    const LON = cheap ? 6 : 10;
    for (let k = 0; k < LON; k++) {
      const p = (k / LON) * Math.PI;
      ring((a) => [r * Math.sin(a) * Math.cos(p), r * Math.cos(a), r * Math.sin(a) * Math.sin(p)]);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const net = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ ...transparent }));
    shell.raycast = net.raycast = () => {};
    shell.renderOrder = 1;
    net.renderOrder = 2;
    root.add(shell, net);
    root.visible = false;
    rec.m.root.add(root);
    return { root, shell, net, ion: true };
  }

  /** Molekülün Astra bulutunu oyunun boyamasına bağlar: kalıcı işaret (kutupluluk) köşe köşe saklanır. */
  function molCloud(rec) {
    rec.m.setCloud(true);
    const hull = rec.m.cloud;
    const shell = hull.children[0];
    const net = hull.children[1];
    const pos = shell.geometry.attributes.position;
    const col = shell.geometry.attributes.color;
    const n = pos.count;
    const sig = new Float32Array(n);
    if (rec.spec.type === 'polar') {
      // astra/cloud.js ile aynı hesap: atomların göreli ağırlıklarından köşedeki işaret
      const atoms = rec.spec.atoms;
      let neg = 1e-8;
      let plus = 1e-8;
      for (let i = 0; i < n; i++) {
        let v = 0;
        for (const a of atoms) v += (a.q || 0) / ((pos.getX(i) - a.xyz[0]) ** 2 + (pos.getY(i) - a.xyz[1]) ** 2 + (pos.getZ(i) - a.xyz[2]) ** 2 + 0.08);
        sig[i] = v;
        neg = Math.max(neg, -v);
        plus = Math.max(plus, v);
      }
      for (let i = 0; i < n; i++) sig[i] = clamp((sig[i] / (sig[i] < 0 ? neg : plus)) * 1.46, -1, 1);
    }
    hull.visible = false;
    return { root: hull, shell, net, pos, col, sig, n, ion: false };
  }

  /** Bulutu etkin görünümün renkleriyle ve (apolar tanecikte) indüklenen geçici dipolle boyar. */
  function paint(rec) {
    const C = rec.cloud;
    if (!C) return;
    const P = Pal.cloud;
    if (C.ion) {
      const c = rec.spec.atoms[0].q > 0 ? ramp[0] : ramp[ramp.length - 1];
      C.shell.material.color.copy(c);
      C.net.material.color.copy(c);
      C.shell.material.opacity = P.ion[0] * rec.cloudK;
      C.net.material.opacity = P.ion[1] * rec.cloudK;
      return;
    }
    const polar = rec.spec.type === 'polar';
    C.shell.material.opacity = P.surf[polar ? 0 : 1] * rec.cloudK * (1 + 0.9 * rec.ind.k);
    C.net.material.opacity = P.net[polar ? 0 : 1] * rec.cloudK * (1 + 0.7 * rec.ind.k);
    const k = rec.ind.k;
    const d = rec.ind.local;
    const R = rec.extent + 0.3;
    for (let i = 0; i < C.n; i++) {
      if (polar) rampAt(C.sig[i], tmpC);
      else {
        tmpC.copy(silver);
        if (k > 0.002) {
          // d: yerel koordinatta kısmi eksi yükün toplandığı yön; uçlar renklenir, orta gümüş kalır
          const t = ((C.pos.getX(i) - rec.c.x) * d.x + (C.pos.getY(i) - rec.c.y) * d.y + (C.pos.getZ(i) - rec.c.z) * d.z) / R;
          const s = clamp(-t * 1.35, -1, 1);
          tmpC.lerp(rampAt(s, _c2), Math.min(1, Math.pow(Math.abs(s), 0.8) * k));
        }
      }
      C.col.setXYZ(i, tmpC.r, tmpC.g, tmpC.b);
    }
    C.col.needsUpdate = true;
  }
  const _c2 = new THREE.Color();

  function build(side, id) {
    const m = makeMolecule(id, { cheap, labels: true });
    const spec = m.spec;
    const box = new THREE.Box3();
    for (const ball of m.atoms) box.union(new THREE.Box3().setFromCenterAndSize(ball.position, ball.scale.clone().multiplyScalar(2)));
    const c = box.getCenter(new THREE.Vector3());
    const extent = Math.max(...m.atoms.map((b) => b.position.distanceTo(c) + b.scale.x));
    m.root.position.copy(c).negate();
    const pivot = new THREE.Group(); // kullanıcının ve oyunun döndürdüğü grup (dönme merkezi: taneciğin ortası)
    pivot.add(m.root);
    // olağan duruş: üçgen piramit moleküller tepe atomu yukarıda, bir uç atomu önde durur
    // (paketteki önden görünüşte piramit düz bir üçgen gibi okunur)
    const rest = new THREE.Quaternion();
    if (spec.type === 'polar' && spec.atoms.length === 4) {
      const base = new THREE.Vector3();
      for (const a of spec.atoms.slice(1)) base.add(new THREE.Vector3(...a.xyz));
      base.multiplyScalar(1 / 3);
      rest.setFromUnitVectors(new THREE.Vector3(...spec.atoms[0].xyz).sub(base).normalize(), Y);
      rest.premultiply(new THREE.Quaternion().setFromAxisAngle(Y, Math.PI));
    }
    // düzgün dörtyüzlü moleküller özgün oyundaki çizimler gibi durur: bir atom tepede, üçü tabanda.
    // Taban atomlarından biri komşuya bakar (etkileşim çizgisi ona değer), biri öne, biri arkaya düşer.
    if (spec.type === 'apolar' && spec.atoms.length === 5) {
      rest.setFromUnitVectors(new THREE.Vector3(...spec.atoms[1].xyz).normalize(), Y);
      const b = new THREE.Vector3(...spec.atoms[2].xyz).applyQuaternion(rest);
      const turn = (side === 'L' ? 1 : -1) * G.TETRA_AZ[side] - Math.atan2(b.x, b.z);
      rest.premultiply(new THREE.Quaternion().setFromAxisAngle(Y, turn));
    }
    // komşuya en yakın atom (olağan duruşta): polar olmayan tanecikte etkileşim çizgisi bu atoma değer
    let near = 0;
    let nearV = -Infinity;
    spec.atoms.forEach((a, i) => {
      const v = new THREE.Vector3(...a.xyz).sub(c).applyQuaternion(rest).x * (side === 'L' ? 1 : -1) + a.radius;
      if (v > nearV + 1e-6) {
        nearV = v;
        near = i;
      }
    });
    const holder = new THREE.Group(); // yer ve ölçek
    holder.add(pivot);
    // dokunma alanı: atomların arasına denk gelen dokunuş da taneciği tutar
    const proxy = new THREE.Mesh(new THREE.SphereGeometry(extent * 0.96, 14, 10), new THREE.MeshBasicMaterial({ visible: false }));
    pivot.add(proxy);
    const rec = {
      side,
      id,
      m,
      spec,
      c,
      extent,
      R: extent + (spec.type === 'ion' ? G.PAD_ION : G.PAD_MOL),
      pivot,
      rest,
      near,
      holder,
      proxy,
      cloud: null,
      cloudK: 0,
      cloudOn: false,
      reveal: false, // yanlış etikette kanıt olarak bulut ve oklar gösterilir
      ind: { k: 0, world: new THREE.Vector3(1, 0, 0), local: new THREE.Vector3(1, 0, 0) },
      dip: null,
      dipOn: false,
      deltas: null,
      indLabels: null,
      pop: { k: 1 },
      facing: null, // etkileşim kurulduğunda dönülen yön
    };
    ctx.drag(proxy, {
      spin: true,
      handle: () => pivot,
      onTap: () => api.onTap && api.onTap(side),
      onStart: () => tw.kill(rec.spinK),
      onSpin: () => refreshInduced(rec),
      onEnd: () => settle(rec),
    });
    rec.spinK = { k: 0 };
    return rec;
  }
  const getRec = (side, id) => {
    const key = `${side}:${id}`;
    if (!cache.has(key)) cache.set(key, build(side, id));
    return cache.get(key);
  };

  /** Kullanıcı taneciği bıraktığında: etkileşim kuruluysa tanecik yüklü ucunu yeniden komşusuna çevirir. */
  function settle(rec) {
    if (st.E === null || !rec.facing) return;
    turnTo(rec, rec.facing, 0.5);
  }
  function turnTo(rec, q, dur) {
    tw.kill(rec.spinK);
    if (dur <= 0 || tw.isQuick()) {
      rec.pivot.quaternion.copy(q);
      refreshInduced(rec);
      return;
    }
    const from = rec.pivot.quaternion.clone();
    rec.spinK.k = 0;
    tw.to(rec.spinK, { k: 1 }, {
      dur,
      ease: tw.ease.cubicInOut,
      onUpdate: () => {
        rec.pivot.quaternion.slerpQuaternions(from, q, rec.spinK.k);
        refreshInduced(rec);
      },
    });
  }
  /** İndüklenen dipolün yönü sahnede sabittir; tanecik dönünce yerel karşılığı yeniden hesaplanır. */
  function refreshInduced(rec) {
    if (rec.spec.type !== 'apolar') return;
    rec.ind.local.copy(rec.ind.world).applyQuaternion(_q.copy(rec.pivot.quaternion).invert());
    if (rec.ind.k > 0.002) paint(rec);
  }
  const _q = new THREE.Quaternion();

  // ---------- yüklü uçlar ----------
  /** Taneciğin, verilen işaretteki ucu: yerel yön ve merkezden yüzeye uzaklık. İyon ve apolar tanecikte uç her yöndür. */
  function siteOf(rec, sign) {
    const s = rec.spec;
    if (s.type !== 'polar') return { dir: null, reach: rec.extent, atom: 0 };
    const i = s.atoms.findIndex((a) => (sign < 0 ? a.q < 0 : a.q > 0));
    const a = s.atoms[i];
    const p = new THREE.Vector3(...a.xyz).sub(rec.c);
    return { dir: p.clone().normalize(), reach: p.length() + a.radius, atom: i };
  }
  /**
   * Etkileşim kurulduğunda taneciklerin birbirine çevirdiği uçlar.
   * sign: tanecik komşusuna hangi yüklü ucunu çeviriyor (+1 artı, −1 eksi, 0 belirsiz);
   * ind: apolar tanecikte komşuya bakan yüzde oluşan yük (+1 / −1), yoksa 0.
   */
  function plan() {
    const t = [typeOf(ids[0]), typeOf(ids[1])];
    const q = ids.map((id) => (typeOf(id) === 'iyon' ? Math.sign(SPECS[id].atoms[0].q) : 0));
    const out = { L: { sign: 0, ind: 0 }, R: { sign: 0, ind: 0 }, london: false, hb: hbondOf(ids[0], ids[1]) };
    const S = ['L', 'R'];
    if (t[0] === 'polar' && t[1] === 'polar') {
      out.L.sign = -1;
      out.R.sign = 1;
    } else if (t.includes('iyon') && t.includes('polar')) {
      const i = t.indexOf('iyon');
      out[S[i]].sign = q[i];
      out[S[1 - i]].sign = -q[i];
    } else if (t.includes('polar') && t.includes('apolar')) {
      const i = t.indexOf('polar');
      // özgün oyundaki dizilişle aynı (gameE olay sayfası, BagHizala): soldaki polar molekül kısmi eksi ucunu,
      // sağdaki polar molekül kısmi artı ucunu komşusuna çevirir; apolar taneciğin yakın yüzünde zıt yük birikir
      const s = i === 0 ? -1 : 1;
      out[S[i]].sign = s;
      out[S[1 - i]].ind = -s;
    } else if (t.includes('iyon') && t.includes('apolar')) {
      const i = t.indexOf('iyon');
      out[S[i]].sign = q[i];
      out[S[1 - i]].ind = -q[i];
    } else if (t[0] === 'apolar' && t[1] === 'apolar') {
      out.london = true;
    }
    return out;
  }

  // ---------- etiketler (HTML) ----------
  const tags = {};
  for (const s of SLOTS) {
    const l = makeLabel('', s === 'E' ? 'tag name' : 'tag');
    l.element.dataset.slot = s;
    l.element.dataset.state = 'empty';
    l.center.set(0.5, s === 'E' ? 1 : 0);
    l.element.addEventListener('click', () => api.onTap && api.onTap(s));
    group.add(l);
    tags[s] = l;
  }
  const tagMode = { L: null, R: null, E: null }; // geçici durum: { state, label } (yanlış etiket, ipucu)
  let hintSlot = null;
  let overSlot = null;
  const typeChip = (key) => `<span class="tt"><i class="tg ${key}"></i>${TYPES[key].kucuk}</span>`;
  function drawTags() {
    for (const s of SLOTS) {
      const el = tags[s].element;
      const mode = tagMode[s];
      const val = mode ? mode.label : st[s];
      let state = val === null ? 'empty' : 'ok';
      if (mode) state = mode.state;
      if (s === 'E') {
        // etkileşimin adı: iki tür de belirlenince yuva açılır
        const open = st.L !== null && st.R !== null;
        tags[s].visible = (slots === true && open) || !!mode || val !== null;
        el.innerHTML = val === null ? '<span class="tq">?</span>' : `<span class="tn">${classTitle(val)}</span>`;
        el.setAttribute('aria-label', val === null ? 'Etkileşimin adı: boş' : `Etkileşimin adı: ${classTitle(val).replace(/\u00a0/g, ' ')}`);
      } else {
        const id = ids[SIDE[s]];
        el.innerHTML = `<b class="tf">${formulaHtml(id)}</b>` + (val === null ? (slots || mode ? '<span class="tt tq">?</span>' : '') : typeChip(val));
        el.classList.toggle('bare', val === null && !slots && !mode);
        el.setAttribute('aria-label', `${SPECS[id].name}: ${val === null ? 'türü belirlenmedi' : TYPES[val].kucuk}`);
      }
      if (state === 'empty' && hintSlot === s) state = 'hint';
      el.dataset.state = state;
      el.classList.toggle('over', overSlot === s);
      el.setAttribute('role', 'button');
    }
  }

  // δ işaretleri: polar molekülde atomların yanında (kalıcı), apolar tanecikte uçlarda (geçici)
  function deltasOf(rec) {
    if (rec.deltas) return rec.deltas;
    rec.deltas = [];
    if (rec.spec.type !== 'polar') return rec.deltas;
    const atoms = rec.spec.atoms;
    atoms.forEach((a, i) => {
      if (!a.q) return;
      const p = new THREE.Vector3(...a.xyz);
      let out = p.clone().sub(rec.c);
      if (out.length() < 0.25) {
        // merkezdeki atom: öteki atomların tersine doğru
        out.set(0, 0, 0);
        atoms.forEach((b, j) => j !== i && out.add(new THREE.Vector3(...b.xyz).sub(p)));
        out.negate();
      }
      out.normalize();
      const l = makeLabel(`<span>${a.q < 0 ? 'δ−' : 'δ+'}</span>`, `dl ${a.q < 0 ? 'neg' : 'pos'}`);
      l.position.copy(p).addScaledVector(out, a.radius + 0.34);
      l.visible = false;
      l.userData.atom = i;
      rec.m.root.add(l);
      rec.deltas.push(l);
    });
    return rec.deltas;
  }
  function indLabelsOf(rec) {
    if (rec.indLabels) return rec.indLabels;
    const mk = (cls, text) => {
      const l = makeLabel(text, `dl ind ${cls}`);
      l.visible = false;
      rec.holder.add(l);
      return l;
    };
    rec.indLabels = { neg: mk('neg', 'δ−'), pos: mk('pos', 'δ+') };
    return rec.indLabels;
  }

  // ---------- dipol okları ----------
  function dipolesOf(rec) {
    if (rec.dip) return rec.dip;
    const g = new THREE.Group();
    const s = rec.spec;
    const bonds = [];
    for (const d of bondDipoles(rec.id)) {
      const A = s.atoms[d.from];
      const B = s.atoms[d.to];
      const pa = new THREE.Vector3(...A.xyz);
      const pb = new THREE.Vector3(...B.xyz);
      const dir = pb.clone().sub(pa).normalize();
      let a = pa.clone().addScaledVector(dir, A.radius * 0.86);
      let b = pb.clone().addScaledVector(dir, -B.radius * 0.86);
      if (a.distanceTo(b) < 0.42) {
        a = pa.clone().addScaledVector(dir, A.radius * 0.5);
        b = pb.clone().addScaledVector(dir, -B.radius * 0.5);
      }
      const arrow = makeArrow(a, b, 0.05 + 0.03 * d.k, 'bond');
      g.add(arrow);
      bonds.push(arrow);
    }
    let net = null;
    if (s.type === 'polar') {
      // net dipol: kısmi artı uçtan kısmi eksi uca doğru; boyu, atomların göreli ağırlıklarından hesaplanan büyüklükle artar
      const mu = new THREE.Vector3();
      for (const a of s.atoms) mu.addScaledVector(new THREE.Vector3(...a.xyz).sub(rec.c), a.q || 0);
      const mag = mu.length();
      const n = mu.clone().normalize().negate();
      const L = 0.85 + 1.0 * Math.min(1, mag / 0.65);
      // ders kitabındaki gibi molekülün yanında durur (bağ oklarının ve atom simgelerinin üstüne binmez):
      // dipol yataysa molekülün üstünde, dikeyse komşusuna bakmayan yanında
      // (yön, taneciğin olağan duruşunda sahneye göre seçilir, sonra taneciğin kendi eksenlerine çevrilir)
      const nr = n.clone().applyQuaternion(rec.rest);
      const off = Math.abs(nr.y) < 0.8 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(rec.side === 'L' ? -1 : 1, 0, 0);
      off.addScaledVector(nr, -off.dot(nr)).normalize().applyQuaternion(rec.rest.clone().invert());
      let reach = 0;
      for (const a of s.atoms) reach = Math.max(reach, new THREE.Vector3(...a.xyz).sub(rec.c).dot(off) + a.radius);
      const base = rec.c.clone().addScaledVector(off, reach + 0.3);
      net = makeArrow(base.clone().addScaledVector(n, -L / 2), base.clone().addScaledVector(n, L / 2), 0.075, 'net');
      g.add(net);
    }
    rec.m.root.add(g);
    rec.dip = { g, bonds, net };
    return rec.dip;
  }
  /** Okları gösterir ya da gizler. withNet: net dipol oku da (yalnızca türü bilinen ya da kanıt gösterilen tanecikte). */
  function setDipoles(rec, on, withNet = true, instant = false) {
    if (rec.spec.type === 'ion') return;
    if (!on && !rec.dip) return;
    const D = dipolesOf(rec);
    const list = [...D.bonds, ...(D.net ? [D.net] : [])];
    list.forEach((a, i) => {
      const want = on && (a !== D.net || withNet);
      tw.kill(a.scale);
      if (want) {
        a.visible = true;
        if (instant || tw.isQuick()) a.scale.y = 1;
        else tw.to(a.scale, { y: 1 }, { dur: 0.36, delay: (a === D.net ? 0.22 + D.bonds.length * 0.06 : i * 0.06), ease: tw.ease.cubicOut });
      } else if (instant || tw.isQuick() || !a.visible) {
        a.visible = false;
        a.scale.y = 0.001;
      } else {
        tw.to(a.scale, { y: 0.001 }, { dur: 0.2, ease: tw.ease.quadIn, onDone: () => (a.visible = false) });
      }
    });
    rec.dipOn = on;
  }

  // ---------- etkileşim çizgisi ----------
  const beadMat = new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true });
  const beadGeo = new THREE.SphereGeometry(1, cheap ? 8 : 14, cheap ? 6 : 10);
  const beads = [];
  for (let i = 0; i < G.BEADS; i++) {
    const b = new THREE.Mesh(beadGeo, beadMat);
    b.raycast = () => {};
    b.visible = false;
    b.renderOrder = 5;
    group.add(b);
    beads.push(b);
  }
  const link = { k: 0, hb: 0 };
  const hbLabel = makeLabel('hidrojen bağı', 'tip hb');
  hbLabel.visible = false;
  hbLabel.center.set(0.5, 0);
  group.add(hbLabel);

  // ---------- kaide: temas gölgeleri ve üç dilimli ilerleme halkası ----------
  const blobs = {};
  for (const s of ['L', 'R']) {
    const b = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: softDotTexture(), transparent: true, depthWrite: false, toneMapped: false }));
    b.rotation.x = -Math.PI / 2;
    b.position.y = PODIUM_TOP + 0.004;
    b.renderOrder = -1;
    b.raycast = () => {};
    group.add(b);
    blobs[s] = b;
  }
  const arcs = {};
  const ARC = { L: Math.PI, R: 0, E: -Math.PI / 2 };
  for (const s of SLOTS) {
    const w = s === 'E' ? 1.1 : 1.5;
    const m = new THREE.Mesh(new THREE.RingGeometry(PODIUM_R * 0.776, PODIUM_R * 0.822, 48, 1, ARC[s] - w / 2, w), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false }));
    m.rotation.x = -Math.PI / 2;
    m.position.y = PODIUM_TOP + 0.003;
    m.raycast = () => {};
    group.add(m);
    arcs[s] = m;
  }
  const arcBad = { L: false, R: false, E: false };
  function paintArcs() {
    const P = Pal.gauge;
    for (const s of SLOTS) {
      const on = st[s] !== null;
      const mat = arcs[s].material;
      mat.color.set(arcBad[s] ? P.alert : on ? P.on : P.off);
      mat.opacity = arcBad[s] || on ? 1 : P.offOpacity;
    }
  }

  // ---------- yerleşim ----------
  const posOf = { L: new THREE.Vector3(), R: new THREE.Vector3() };
  function place() {
    const L = recs.L;
    const R = recs.R;
    if (!L || !R) return;
    scale = Math.min(G.S_MAX, G.BOX_W / (2 * L.R + 2 * R.R + G.GAP));
    const gap = G.GAP + (G.GAP_NEAR - G.GAP) * near.k;
    const W = (2 * L.R + 2 * R.R + gap) * scale;
    L.holder.position.set(-W / 2 + L.R * scale, 0, 0);
    R.holder.position.set(W / 2 - R.R * scale, 0, 0);
    for (const r of [L, R]) {
      r.holder.scale.setScalar(scale * r.pop.k);
      posOf[r.side].copy(r.holder.position);
      posOf[r.side].y += G.CY;
      const b = blobs[r.side];
      b.position.x = r.holder.position.x;
      b.scale.setScalar(r.R * scale * 2.5);
    }
    // etiketler: iki tür etiketi aynı hizada, etkileşimin adı çiftin üstünde ortada
    const rMax = Math.max(L.extent, R.extent) * scale;
    const W0 = (2 * L.R + 2 * R.R + G.GAP) * scale;
    tags.L.position.set(-W0 / 2 + L.R * scale, G.CY - rMax - G.TAG_DROP, 0);
    tags.R.position.set(W0 / 2 - R.R * scale, G.CY - rMax - G.TAG_DROP, 0);
    tags.E.position.set(0, G.CY + rMax + G.NAME_RISE, 0);
    placeLink();
  }
  /**
   * Taneciğin komşusuna değdiği atom (etkileşim kurulmuş duruşta): polar molekülde komşuya çevrilen yüklü uç,
   * öteki taneciklerde komşuya en yakın atom. out: atomun merkezi (çiftin koordinatlarında); dönen değer: yarıçapı.
   */
  const _cq = new THREE.Quaternion();
  function contactOf(rec, sign, out) {
    let i = rec.near;
    _cq.copy(rec.rest);
    if (rec.spec.type === 'polar' && sign) {
      const site = siteOf(rec, sign);
      i = site.atom;
      _cq.setFromUnitVectors(site.dir, rec.side === 'L' ? X : _nx);
    }
    const a = rec.spec.atoms[i];
    out.set(a.xyz[0], a.xyz[1], a.xyz[2]).sub(rec.c).applyQuaternion(_cq).multiplyScalar(scale);
    out.x += rec.holder.position.x;
    out.y += G.CY;
    return a.radius * scale;
  }
  /** Çizginin uçları: iki taneciğin birbirine değen atomlarının yüzeyleri (özgün oyundaki gibi çizgi iki taneciğe de değer). */
  const endA = new THREE.Vector3();
  const endB = new THREE.Vector3();
  const _dir = new THREE.Vector3();
  function placeLink() {
    const L = recs.L;
    const R = recs.R;
    const pl = plan();
    const rA = contactOf(L, pl.L.sign, endA);
    const rB = contactOf(R, pl.R.sign, endB);
    _dir.subVectors(endB, endA).normalize();
    endA.addScaledVector(_dir, rA);
    endB.addScaledVector(_dir, -rB);
    const n = beads.length;
    const size = 0.034 * (1 + 0.45 * link.hb);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      const b = beads[i];
      b.position.lerpVectors(endA, endB, t);
      // çizgi iki uçtan ortaya doğru kurulur
      const edge = 1 - Math.abs(t - 0.5) * 2;
      const vis = clamp((link.k * 1.25 - edge) * 4, 0, 1);
      b.visible = vis > 0.01;
      b.scale.setScalar(size * (0.4 + 0.6 * vis));
    }
    hbLabel.position.set((endA.x + endB.x) / 2, (endA.y + endB.y) / 2 - 0.2, 0);
  }
  const paintLink = () => {
    beadMat.color.set(Pal.link.color).lerp(_c2.set(Pal.link.hb), link.hb);
    beadMat.opacity = Pal.link.opacity;
  };

  // ---------- görünürlük ----------
  /** Bulutun, okların ve δ işaretlerinin durumunu etiketlerden ve görünüm seçeneklerinden türetir. */
  function applyLayers(instant = false) {
    for (const s of ['L', 'R']) {
      const rec = recs[s];
      if (!rec) continue;
      rec.m.setLabels(show.symbols);
      const typed = st[s] !== null;
      const wantCloud = show.clouds && (typed || rec.reveal || all);
      setCloud(rec, wantCloud, instant);
      const wantDip = rec.reveal || show.dipoles;
      // net dipol oku ancak türü belirlenen (ya da kanıtı gösterilen) tanecikte görünür: toplamı önce öğrenci düşünür
      setDipoles(rec, wantDip, typed || rec.reveal, instant);
      const dl = wantCloud && rec.spec.type === 'polar';
      if (dl || rec.deltas) {
        // etkileşim kuruluyken komşuya bakan atomun işareti çizginin üstüne kaldırılır
        const site = st.E !== null && plan()[s].sign ? siteOf(rec, plan()[s].sign).atom : -1;
        for (const l of deltasOf(rec)) {
          l.visible = dl;
          l.element.classList.toggle('site', l.userData.atom === site);
        }
      }
    }
    drawTags();
    paintArcs();
  }
  function setCloud(rec, on, instant = false) {
    if (on && !rec.cloud) {
      rec.cloud = rec.spec.type === 'ion' ? ionShell(rec) : molCloud(rec);
      rec.cloudK = 0;
    }
    if (!rec.cloud || rec.cloudOn === on) {
      if (rec.cloud && instant) {
        tw.kill(rec);
        rec.cloudK = on ? 1 : 0;
        rec.cloud.root.visible = on;
        paint(rec);
      }
      return;
    }
    rec.cloudOn = on;
    tw.kill(rec);
    if (on) rec.cloud.root.visible = true;
    if (instant || tw.isQuick()) {
      rec.cloudK = on ? 1 : 0;
      rec.cloud.root.visible = on;
      paint(rec);
      return;
    }
    tw.to(rec, { cloudK: on ? 1 : 0 }, {
      dur: on ? 0.45 : 0.25,
      ease: tw.ease.quadOut,
      onUpdate: () => paint(rec),
      onDone: () => {
        if (!on) rec.cloud.root.visible = false;
      },
    });
  }

  /** Apolar tanecikte geçici dipol: k 0..1, sign: komşuya bakan yüzdeki yük (−1 eksi, +1 artı). */
  function induce(rec, k, sign, dur = 0.6) {
    if (rec.spec.type !== 'apolar') return;
    const toward = rec.side === 'L' ? 1 : -1; // komşunun yönü (x)
    // world: kısmi eksi yükün toplandığı yön
    rec.ind.world.set(sign < 0 ? toward : -toward, 0, 0);
    refreshInduced(rec);
    const labels = indLabelsOf(rec);
    const x = rec.extent * 0.92;
    labels.neg.position.set(rec.ind.world.x * x, rec.extent * 0.62, 0);
    labels.pos.position.set(-rec.ind.world.x * x, rec.extent * 0.62, 0);
    tw.kill(rec.ind);
    const done = () => {
      const vis = rec.ind.k > 0.5 && rec.cloudOn;
      labels.neg.visible = labels.pos.visible = vis;
    };
    if (dur <= 0 || tw.isQuick()) {
      rec.ind.k = k;
      paint(rec);
      done();
      return;
    }
    if (k < rec.ind.k) labels.neg.visible = labels.pos.visible = false;
    tw.to(rec.ind, { k }, { dur, ease: tw.ease.sineInOut, onUpdate: () => paint(rec), onDone: done });
  }

  /** Etkileşimi kurar ya da çözer: tanecikler yüklü uçlarını çevirir, yaklaşır, çizgi kurulur, bulut kutuplanır. */
  function engage(on, instant = false) {
    const pl = plan();
    london = null;
    for (const s of ['L', 'R']) {
      const rec = recs[s];
      if (on) {
        const sign = pl[s].sign;
        const site = sign ? siteOf(rec, sign) : null;
        const target = rec.rest.clone();
        if (site && site.dir) target.setFromUnitVectors(site.dir, s === 'L' ? X : _nx);
        rec.facing = target;
        turnTo(rec, target, instant ? 0 : 0.7);
        if (pl[s].ind) induce(rec, 1, pl[s].ind, instant ? 0 : 0.8);
      } else {
        rec.facing = null;
        turnTo(rec, rec.rest, instant ? 0 : 0.5);
        induce(rec, 0, -1, instant ? 0 : 0.35);
      }
    }
    const hb = on && pl.hb ? 1 : 0;
    tw.kill(near);
    tw.kill(link);
    const upd = () => {
      place();
      paintLink();
    };
    if (instant || tw.isQuick()) {
      near.k = on ? 1 : 0;
      link.k = on ? 1 : 0;
      link.hb = 0;
      upd();
    } else {
      tw.to(near, { k: on ? 1 : 0 }, { dur: on ? 0.8 : 0.5, ease: tw.ease.cubicInOut, onUpdate: upd });
      tw.to(link, { k: on ? 1 : 0, hb: 0 }, { dur: on ? 0.5 : 0.2, delay: on ? 0.55 : 0, ease: tw.ease.quadOut, onUpdate: upd });
    }
    hbLabel.visible = false;
    if (on && pl.london) london = { t: instant ? 1.2 : -0.9, flip: 1 };
    void hb;
  }
  const _nx = new THREE.Vector3(-1, 0, 0);

  /** Özel durum: hidrojen bağı. Çizgi kalınlaşır ve adı yazılır. */
  function showHBond(on = true, instant = false) {
    tw.kill(link);
    const upd = () => {
      placeLink();
      paintLink();
    };
    const to = on ? 1 : 0;
    if (instant || tw.isQuick()) {
      link.k = st.E !== null ? 1 : link.k;
      link.hb = to;
      upd();
    } else tw.to(link, { hb: to, k: st.E !== null ? 1 : link.k }, { dur: 0.8, ease: tw.ease.cubicInOut, onUpdate: upd });
    hbLabel.visible = on;
  }

  // London kuvveti: elektronların anlık kayması bir tanecikte geçici dipol oluşturur, o da komşusunda dipol indükler;
  // sonra söner ve ters yönde yeniden oluşur.
  function tickLondon(dt) {
    if (!london) return;
    const L = recs.L;
    const R = recs.R;
    const before = london.t;
    london.t += dt;
    const T = 4.2;
    const ph = ((london.t % T) + T) % T;
    if (london.t < 0) return;
    const cyc = Math.floor(london.t / T);
    const flip = cyc % 2 === 0 ? 1 : -1;
    // 0–0,6 sn: ilk tanecik; 0,35–0,95: komşusu; 2,6–3,3: ikisi de söner
    const first = flip > 0 ? L : R;
    const second = flip > 0 ? R : L;
    const up = (a, b) => clamp((ph - a) / (b - a), 0, 1);
    const k1 = Math.min(up(0, 0.6), 1 - up(2.6, 3.3));
    const k2 = Math.min(up(0.35, 0.95), 1 - up(2.6, 3.3));
    // ilk tanecikte eksi yük komşuya doğru kayar; komşunun yakın yüzünde artı yük oluşur
    for (const [rec, k, sign] of [
      [first, k1, -1],
      [second, k2, 1],
    ]) {
      const toward = rec.side === 'L' ? 1 : -1;
      rec.ind.world.set(sign < 0 ? toward : -toward, 0, 0);
      rec.ind.local.copy(rec.ind.world).applyQuaternion(_q.copy(rec.pivot.quaternion).invert());
      if (Math.abs(rec.ind.k - k) > 0.004 || before < 0) {
        rec.ind.k = k;
        paint(rec);
      }
      const labels = indLabelsOf(rec);
      const x = rec.extent * 0.92;
      labels.neg.position.set(rec.ind.world.x * x, rec.extent * 0.62, 0);
      labels.pos.position.set(-rec.ind.world.x * x, rec.extent * 0.62, 0);
      labels.neg.visible = labels.pos.visible = k > 0.55 && rec.cloudOn;
    }
  }

  // ---------- çift ----------
  function detach(rec) {
    if (!rec) return;
    tw.kill(rec);
    tw.kill(rec.ind);
    tw.kill(rec.spinK);
    tw.kill(rec.pop);
    rec.holder.traverse((o) => {
      if (o.isCSS2DObject && o.element && o.element.parentNode) o.element.parentNode.removeChild(o.element);
    });
    stageG.remove(rec.holder);
  }
  /** Sahneye yeni bir çift getirir; etiketler boşalır. */
  function setPair(a, b) {
    detach(recs.L);
    detach(recs.R);
    ids = [a, b];
    st = emptyState();
    order = [];
    for (const s of SLOTS) {
      tagMode[s] = null;
      arcBad[s] = false;
    }
    hintSlot = overSlot = null;
    alert = false;
    london = null;
    recs.L = getRec('L', a);
    recs.R = getRec('R', b);
    for (const rec of [recs.L, recs.R]) {
      rec.pivot.quaternion.copy(rec.rest);
      rec.reveal = false;
      rec.facing = null;
      rec.pop.k = 1;
      rec.ind.k = 0;
      if (rec.indLabels) rec.indLabels.neg.visible = rec.indLabels.pos.visible = false;
      rec.cloudOn = false;
      rec.cloudK = 0;
      if (rec.cloud) {
        rec.cloud.root.visible = false;
        paint(rec);
      }
      if (rec.dip) setDipoles(rec, false, true, true);
      stageG.add(rec.holder);
    }
    tw.kill(near);
    tw.kill(link);
    near.k = 0;
    link.k = 0;
    link.hb = 0;
    hbLabel.visible = false;
    place();
    paintLink();
    applyLayers(true);
  }

  // ---------- durum işlemleri ----------
  const check = (mv) => ruleCheck(ids, st, mv);
  const nextMove = () => ruleNext(ids, st);
  const count = () => countOf(st);

  /** Kabul edilen hamleyi uygular. */
  function put(mv, instant = false) {
    st[mv.slot] = mv.label;
    order.push(mv.slot);
    tagMode[mv.slot] = null;
    if (hintSlot === mv.slot) hintSlot = null;
    if (mv.slot === 'E') engage(true, instant);
    applyLayers(instant);
    if (!instant) pulse(mv.slot);
  }
  /** Son hamleyi geri alır; alınan hamleyi döndürür. */
  function removeLast(instant = false) {
    const slot = order.pop();
    if (!slot) return null;
    const mv = { slot, label: st[slot] };
    st[slot] = null;
    if (slot === 'E') engage(false, instant);
    applyLayers(instant);
    return mv;
  }
  /** Verilen yuvadaki etiketi kaldırır (testte yanlış etiketin düzeltilmesi). */
  function unset(slot, instant = false) {
    if (st[slot] === null) return;
    st[slot] = null;
    order = order.filter((s) => s !== slot);
    if (slot === 'E') engage(false, instant);
    applyLayers(instant);
  }
  function clear() {
    setPair(ids[0], ids[1]);
  }
  /** Çifti, kurallara uygun ilk n hamleyle anında kurar. */
  function fillTo(n) {
    clear();
    for (let i = 0; i < n; i++) {
      const mv = nextMove();
      if (!mv) break;
      put(mv, true);
    }
  }
  /** Verilen etiketleri kural denetimi olmadan koyar (testte bilerek yanlış kurulmuş çift). */
  function setup(state) {
    clear();
    for (const s of SLOTS) {
      if (state[s] === undefined || state[s] === null) continue;
      st[s] = state[s];
      order.push(s);
    }
    applyLayers(true);
  }

  /** Kurala aykırı etiketi yuvada gösterir; kanıtı (bulut, oklar) açar. Dönen kayıt returnWrong'a verilir. */
  function tryWrong(mv, res) {
    tagMode[mv.slot] = { state: 'bad', label: mv.label };
    const flagged = [];
    if (mv.slot === 'E') {
      for (const b of res.bad || []) {
        arcBad[b.side] = true;
        flagged.push(b.side);
        tagMode[b.side] = { state: 'flag', label: st[b.side] };
        const rec = recs[b.side];
        if (rec.spec.type !== 'ion') {
          rec.reveal = true;
        }
      }
      arcBad.E = true;
    } else {
      arcBad[mv.slot] = true;
      recs[mv.slot].reveal = true;
    }
    applyLayers();
    return { slot: mv.slot, flagged };
  }
  function returnWrong(rec) {
    if (!rec) return;
    tagMode[rec.slot] = null;
    arcBad[rec.slot] = false;
    for (const s of rec.flagged) {
      tagMode[s] = null;
      arcBad[s] = false;
      recs[s].reveal = false;
    }
    if (rec.slot !== 'E') recs[rec.slot].reveal = false;
    applyLayers();
  }

  // ---------- vurgular ----------
  /** Etiket yerine oturduğunda taneciğin kısa esnemesi. */
  function pulse(slot) {
    const list = slot === 'E' ? [recs.L, recs.R] : [recs[slot]];
    for (const rec of list) {
      tw.kill(rec.pop);
      tw.fromTo(rec.pop, { k: 1.07 }, { k: 1 }, { dur: 0.5, ease: tw.ease.backOut, onUpdate: place });
    }
  }
  /** Hamle sonucu parıltısı: yeşil (uyuldu) ya da kırmızı (çiğnendi). */
  function burst(slot, ok) {
    if (tw.isQuick()) return;
    const at = slot === 'E' ? new THREE.Vector3(0, G.CY, 0) : posOf[slot].clone();
    const size = (slot === 'E' ? 2.6 : recs[slot].R * scale * 2.6) * (ok ? 1 : 1.1);
    const s = glowSprite(ok ? Pal.ok : Pal.no, size * 0.6, 0);
    s.position.copy(at);
    s.renderOrder = 4;
    s.raycast = () => {};
    group.add(s);
    const k = { v: 0 };
    tw.to(k, { v: 1 }, {
      dur: 0.7,
      ease: tw.ease.quadOut,
      onUpdate: () => {
        s.scale.setScalar(size * (0.6 + 0.7 * k.v));
        s.material.opacity = 0.5 * Math.sin(Math.PI * Math.min(1, k.v * 1.1));
      },
      onDone: () => {
        group.remove(s);
        s.material.dispose();
      },
    });
  }
  /** Çift tamamlandığında sahneden geçen ışıltı. */
  function shimmer() {
    if (tw.isQuick()) return;
    const s = glowSprite(Pal.shimmer, 3.2, 0);
    s.position.set(-2.6, G.CY, 0.4);
    s.raycast = () => {};
    group.add(s);
    const k = { v: 0 };
    tw.to(k, { v: 1 }, {
      dur: 1.0,
      ease: tw.ease.sineInOut,
      onUpdate: () => {
        s.position.x = -2.6 + 5.2 * k.v;
        s.material.opacity = 0.34 * Math.sin(Math.PI * k.v);
      },
      onDone: () => {
        group.remove(s);
        s.material.dispose();
      },
    });
  }
  /** Sürüklenen etiket yuvanın üstündeyken yuva ve tanecik öne çıkar. */
  function hover(slot) {
    if (overSlot === slot) return;
    overSlot = slot;
    for (const s of ['L', 'R']) {
      const rec = recs[s];
      const want = slot === s || slot === 'E' ? 1.05 : 1;
      tw.kill(rec.pop);
      tw.to(rec.pop, { k: want }, { dur: 0.18, onUpdate: place });
    }
    drawTags();
  }
  function hint(slot) {
    hintSlot = slot;
    drawTags();
  }

  // ---------- ekran ----------
  const _v = new THREE.Vector3();
  /** Yuvanın ekrandaki hedefi: tür yuvası için taneciğin çevresi, ad yuvası için çiftin tamamı. */
  function screenTarget(slot) {
    if (slot === 'E') {
      const [x0, y0] = ctx.toScreen(_v.set(posOf.L.x - recs.L.R * scale, G.CY, 0));
      const [x1] = ctx.toScreen(_v.set(posOf.R.x + recs.R.R * scale, G.CY, 0));
      return { x: (x0 + x1) / 2, y: y0, rx: Math.abs(x1 - x0) / 2 + 10, ry: Math.abs(x1 - x0) * 0.3 + 30 };
    }
    const rec = recs[slot];
    const [x, y] = ctx.toScreen(posOf[slot]);
    const [ex] = ctx.toScreen(_v.copy(posOf[slot]).setX(posOf[slot].x + rec.R * scale));
    const r = Math.max(40, Math.abs(ex - x) * 1.08);
    return { x, y, rx: r, ry: r * 1.25 };
  }
  /** Verilen ekran noktasındaki yuva: açık (boş) yuvalardan en yakını ya da null. open: aranacak yuvalar. */
  function slotAt(x, y, open) {
    let best = null;
    let bestK = 1;
    for (const s of open) {
      const t = screenTarget(s);
      let k = Math.hypot((x - t.x) / t.rx, (y - t.y) / t.ry);
      // etiketin kendisi de hedeftir
      const r = tags[s].element.getBoundingClientRect();
      if (r.width && x >= r.left - 8 && x <= r.right + 8 && y >= r.top - 8 && y <= r.bottom + 8) k = Math.min(k, 0.2);
      if (k < bestK) {
        bestK = k;
        best = s;
      }
    }
    return best;
  }
  /** Yuvadaki etiketin ekrandaki ortası (uçan etiketin varış noktası). */
  function tagPoint(slot) {
    const r = tags[slot].element.getBoundingClientRect();
    if (r.width) return { x: r.left + r.width / 2, y: r.top + r.height * (slot === 'E' ? 0.5 : 0.7) };
    const [x, y] = ctx.toScreen(tags[slot].position);
    return { x, y };
  }
  /**
   * Açıklama etiketlerinin bağlanacağı yer. where: 'top' (taneciğin üstü) | 'mid' (iki taneciğin arası).
   * Etkileşimin adı görünüyorsa notlar onun bir üst satırına konur (adın üstüne binmez).
   */
  function labelHost(slot, where = 'top') {
    const mid = slot === 'E' || where === 'mid';
    const pos = mid
      ? new THREE.Vector3(0, G.CY + Math.max(recs.L.R, recs.R.R) * scale * 0.72, 0)
      : new THREE.Vector3(posOf[slot].x, G.CY + recs[slot].R * scale * 0.86 + 0.06, 0);
    if (tags.E.visible) {
      // etiketin ekrandaki yüksekliği sahne birimine çevrilir
      const h = tags.E.element.getBoundingClientRect().height || 38;
      const [, y0] = ctx.toScreen(_v.copy(tags.E.position));
      const [, y1] = ctx.toScreen(_v.copy(tags.E.position).setY(tags.E.position.y + 1));
      pos.y = Math.max(pos.y, tags.E.position.y + (h + 8) / Math.max(1, Math.abs(y1 - y0)));
    }
    return { parent: group, pos };
  }

  // ---------- görünüm seçenekleri ve gösterim yardımcıları ----------
  function setShow(next, instant = false) {
    Object.assign(show, next);
    applyLayers(instant);
  }
  /** Gösterimlerde bulutlar tür etiketinden bağımsız açılır. */
  function setAll(on, instant = false) {
    all = !!on;
    applyLayers(instant);
  }
  /** Boş yuvaların (soru işaretlerinin) görünürlüğü: true | 'tur' (ad yuvası kapalı) | false (yalnızca formül kalır). */
  function setSlots(on) {
    slots = on === 'tur' ? 'tur' : !!on;
    drawTags();
  }
  /** Bir taneciğin kanıtını (bulut ve oklar) açar ya da kapatır. */
  function evidence(side, on) {
    recs[side].reveal = !!on;
    applyLayers();
  }
  /**
   * Gösterim duruşu: tanecikleri verilen uçlarıyla birbirine çevirir ve yaklaştırır ya da uzaklaştırır.
   * o: { L: işaret, R: işaret, near: 0..1, dur }. İşaret: +1 artı uç, −1 eksi uç, 0 olağan duruş.
   */
  function pose({ L = 0, R = 0, near: nk = 0, dur = 0.8 } = {}) {
    const want = { L, R };
    for (const s of ['L', 'R']) {
      const rec = recs[s];
      const site = want[s] ? siteOf(rec, want[s]) : null;
      const q = rec.rest.clone();
      if (site && site.dir) q.setFromUnitVectors(site.dir, s === 'L' ? X : _nx);
      turnTo(rec, q, dur);
    }
    tw.kill(near);
    if (dur <= 0 || tw.isQuick()) {
      near.k = nk;
      place();
    } else tw.to(near, { k: nk }, { dur, ease: tw.ease.cubicInOut, onUpdate: place });
  }
  /** Gösterimde çizgiyi açar ya da kapatır. */
  function setLink(on, dur = 0.5) {
    tw.kill(link);
    const upd = () => {
      placeLink();
      paintLink();
    };
    if (dur <= 0 || tw.isQuick()) {
      link.k = on ? 1 : 0;
      upd();
    } else tw.to(link, { k: on ? 1 : 0 }, { dur, ease: tw.ease.quadOut, onUpdate: upd });
  }
  /** Gösterimde bir taneciği kendi ekseninde döndürür (biçimi her yandan görünsün diye). */
  function spin(side, turns = 1, dur = 2.4) {
    const rec = recs[side];
    const from = rec.pivot.quaternion.clone();
    tw.kill(rec.spinK);
    rec.spinK.k = 0;
    if (tw.isQuick()) return;
    tw.to(rec.spinK, { k: 1 }, {
      dur,
      ease: tw.ease.sineInOut,
      onUpdate: () => {
        rec.pivot.quaternion.copy(from).premultiply(_q.setFromAxisAngle(Y, rec.spinK.k * turns * Math.PI * 2));
        refreshInduced(rec);
      },
    });
  }

  function setAlert(on) {
    alert = !!on;
  }

  function setTheme(name) {
    Pal = PALETTES[name].pair;
    loadPalette();
    paintArrows();
    paintLink();
    for (const s of ['L', 'R']) {
      const m = blobs[s].material;
      m.color.set(Pal.blob.color);
      m.opacity = Pal.blob.opacity;
    }
    for (const rec of cache.values()) paint(rec);
    paintArcs();
    update(0);
  }

  // Atom simgeleri ekrana koşut düzlemlerdir. Tanecik görüş ekseninden uzaktayken (yan panel sahneyi kaydırır)
  // simgenin bir kenarı kürenin içine girer; simge, bakış açısı büyüdükçe yüzeyden biraz daha yükseltilir.
  const _cw = new THREE.Vector3();
  const _fw = new THREE.Vector3();
  const _aw = new THREE.Vector3();
  const _lc = new THREE.Vector3();
  function liftSymbols(rec) {
    if (!show.symbols) return;
    const root = rec.m.root;
    if (!rec.syms) {
      rec.syms = rec.spec.atoms.map((a, i) => ({ sprite: root.getObjectByName(`label_${i}`), p: new THREE.Vector3(...a.xyz), r: a.radius }));
      if (rec.syms.some((x) => !x.sprite)) {
        rec.syms = null;
        return;
      }
    }
    ctx.camera.getWorldPosition(_cw);
    ctx.camera.getWorldDirection(_fw);
    _lc.copy(_cw);
    root.worldToLocal(_lc);
    for (const x of rec.syms) {
      _aw.copy(x.p);
      root.localToWorld(_aw);
      const cos = _aw.sub(_cw).normalize().dot(_fw); // görüş ekseni ile atoma bakış arasındaki açının kosinüsü
      const sin2 = Math.max(0, 1 - cos * cos);
      x.sprite.position.copy(x.p).addScaledVector(_v.subVectors(_lc, x.p).normalize(), x.r * (1.012 + 0.6 * sin2));
    }
  }

  function update(dt) {
    tickLondon(dt);
    for (const s of ['L', 'R']) {
      const rec = recs[s];
      if (!rec) continue;
      // simgeler atomun kameraya bakan yüzüne konur; bunun için taneciğin güncel dönüşümü gerekir
      rec.holder.updateWorldMatrix(true, true);
      rec.m.update(ctx.camera);
      liftSymbols(rec);
    }
    if (env) env.setEnergy(count() / SLOTS.length, alert);
  }

  setPair(ids[0], ids[1]);
  setTheme(theme);

  Object.assign(api, {
    group,
    stageG,
    recs,
    // durum ve kural motoru
    pair: () => ids.slice(),
    setPair,
    count,
    config: () => ({ a: ids[0], b: ids[1], ...st }),
    has: (slot) => st[slot] !== null,
    check,
    nextMove,
    put,
    removeLast,
    unset,
    clear,
    fillTo,
    setup,
    tryWrong,
    returnWrong,
    // etkileşim ve özel durum
    plan,
    engage,
    showHBond,
    induce: (side, k, sign, dur) => induce(recs[side], k, sign, dur),
    pose,
    setLink,
    spin,
    // görünüm
    show: () => ({ ...show }),
    setShow,
    setAll,
    setSlots,
    evidence,
    // vurgular
    hover,
    hint,
    burst,
    shimmer,
    setAlert,
    // ekran
    screenTarget,
    slotAt,
    tagPoint,
    labelHost,
    setTheme,
    update,
  });
  void CLASSES;
  return api;
}
