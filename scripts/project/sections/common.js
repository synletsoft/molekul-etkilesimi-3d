// Bölümlerin ortak yardımcıları: gösterge eşitleme, sahne içi kısa notlar, tür tablosu, örnek çiftler
// ve otomatik gösterim kuyruğu.
import * as tw from '../core/tween.js';
import { sfx } from '../core/audio.js';
import { makeLabel, removeDeep } from '../scene/stage.js';
import { VIEW } from '../scene/pair.js';
import { classOfParts } from '../scene/rules.js';
import { CLASSES, SOURCE, SPECS, TYPES, TYPE_KEYS, classTitle, findPair, formulaHtml, pairOf, typeOf } from '../data/particles.js';
import { RULE_KEYS, TABLE } from '../data/content.js';
import * as K from '../ui/kit.js';

/** Bütün adımların kullandığı kamera görüşü; dir ile farklı açılardan bakılır. Hedef ve kutu modelden okunur. */
export const camOf = (dir = [0.14, 0.4, 1]) => ({
  dir,
  get target() {
    return VIEW.target;
  },
  get box() {
    return VIEW.box;
  },
});

/** Hamle sayısı: bir çiftte üç etiket vardır. */
const MOVES = 3;

/**
 * Durum adasının içeriği: çiftin yazımı (iki formül, aralarında etkileşim noktaları) ve konan etiket sayısı.
 * Etkileşimin adı sahnede, çiftin üstünde yazar. unknown: bilerek yanlış etiketlenmiş çiftte sayı yerine soru işareti.
 */
export function dizHtml(D, unknown = false) {
  const c = D.config();
  const n = D.count();
  return `<span class="is-pair"><b>${formulaHtml(c.a)}</b><i>···</i><b>${formulaHtml(c.b)}</b></span><span class="is-cf">${unknown ? '?' : `${n} / ${MOVES}`}</span>`;
}

/** Modelin durumuna göre durum adasını ve rozetleri günceller. */
export function sync(app, { blink = [], lights = null } = {}) {
  const { D, H } = app;
  const n = D.count();
  H.setDiz(dizHtml(D));
  const st = n ? 'ok' : 'idle';
  H.lights(lights || Object.fromEntries(RULE_KEYS.map((k) => [k, st])), n ? blink : []);
  D.setAlert(false);
}

// ---------- sahne içi notlar ----------
const captions = new Set();
/** Bir yuvanın üstünde kısa süre görünen açıklama etiketi. secs 0 ise kaldırılana kadar durur. */
export function caption(app, slot, text, secs = 2.2, where = 'top', cls = 'tip') {
  const host = app.D.labelHost(slot, where);
  const l = makeLabel(text, cls);
  l.position.copy(host.pos);
  l.center.set(0.5, 1);
  host.parent.add(l);
  captions.add(l);
  if (secs) {
    tw.after(secs, () => {
      if (captions.delete(l)) removeDeep(l);
    });
  }
  return l;
}
/** Ekrandaki bütün açıklama etiketlerini kaldırır (adım, gösterim ya da çift değişince). */
export function clearCaptions() {
  for (const l of captions) removeDeep(l);
  captions.clear();
}

/** Adım değişirken modeli olağan görünüme döndürür: gösterime özgü katmanlar kapanır. */
export function resetView(app) {
  clearCaptions();
  tw.clearScope('view');
  app.D.setSlots(true);
  app.D.setAll(false, true);
}

// ---------- örnek çiftler: adadaki menü ve tür tablosu ----------
/** Her etkileşim sınıfı için kaynak oyundan bir örnek çift; sonuncusu özel durum (hidrojen bağı). */
export const EXAMPLES = [
  { id: 'dd', k: 0, pair: [14, 14] },
  { id: 'id', k: 1, pair: [11, 10] },
  { id: 'di', k: 4, pair: [14, 2] },
  { id: 'ii', k: 3, pair: [0, 8] },
  { id: 'll', k: 2, pair: [2, 2] },
  { id: 'hb', k: 0, pair: [11, 11], hb: true },
];
/** Adadaki örnek menüsünün satırları. */
export const exampleItems = () =>
  EXAMPLES.map((e) => ({
    id: e.id,
    glyph: `<span class="cm-g">${K.pairGlyph(typeOf(e.pair[0]), typeOf(e.pair[1]))}</span>`,
    title: e.hb ? 'Hidrojen bağı' : CLASSES[e.k].kisa,
    sub: `${formulaHtml(e.pair[0])} ve ${formulaHtml(e.pair[1])}`,
  }));
/** Sahnedeki çift örneklerden biriyse onun kimliği. */
export function exampleOf(D) {
  const [a, b] = D.pair();
  const e = EXAMPLES.find((x) => x.pair[0] === a && x.pair[1] === b);
  return e ? e.id : null;
}

/** Bir sınıfın kaynak oyundaki çiftleri (tablodan gezinmek için). */
export const pairsOfClass = (k) => SOURCE.map((r, i) => i).filter((i) => SOURCE[i][4] === k);

/**
 * Tür tablosu: satır ve sütun iki taneciğin türü, kutu etkileşimin adıdır. onCell verilirse kutular düğmedir
 * (sahneye o sınıftan bir örnek çift gelir). update(D): çiftin kutusunu işaretler (iki tür de belirlenmişse).
 */
export function buildTable({ onCell = null } = {}) {
  const el = K.h('div', 'group tbl-box');
  const table = K.h('table', 'ttab');
  const cap = K.h('p', 'pt-cap', TABLE.not);
  const head = K.h('tr');
  head.appendChild(K.h('td'));
  for (const t of TYPE_KEYS) {
    const th = K.h('th', '', `${K.typeGlyph(t)}${TYPES[t].ad}`);
    th.scope = 'col';
    head.appendChild(th);
  }
  const thead = K.h('thead');
  thead.appendChild(head);
  const body = K.h('tbody');
  const cells = [];
  for (const r of TYPE_KEYS) {
    const tr = K.h('tr');
    const th = K.h('th', '', `${K.typeGlyph(r)}${TYPES[r].ad}`);
    th.scope = 'row';
    tr.appendChild(th);
    for (const c of TYPE_KEYS) {
      const k = classOfParts(TYPES[r].part, TYPES[c].part);
      const td = K.h('td');
      let cell;
      if (k === null) {
        // iki iyon arasındaki çekim iyonik bağdır: güçlü etkileşim, bu sınıflandırmanın dışında
        cell = K.h('div', 'tt-c none', `${TABLE.iyonik}<small>${TABLE.iyonikNot}</small>`);
      } else {
        const html = CLASSES[k].london ? `${classTitle(k)}<small>${TABLE.london}</small>` : classTitle(k);
        cell = K.h(onCell ? 'button' : 'div', 'tt-c', html);
        if (onCell) {
          cell.type = 'button';
          cell.setAttribute('aria-label', `${TYPES[r].ad} ile ${TYPES[c].kucuk}: ${classTitle(k).replace(/\u00a0/g, ' ')}. Örnek çifti göster`);
          cell.addEventListener('click', () => {
            sfx.play('click');
            onCell(k);
          });
        }
      }
      td.appendChild(cell);
      tr.appendChild(td);
      cells.push({ r, c, k, cell });
    }
    body.appendChild(tr);
  }
  table.append(thead, body);
  el.appendChild(table);
  return {
    el,
    cap,
    /** Çiftin kutusunu işaretler. on: yalnızca etkileşimin adı konduğunda işaretlenir. */
    update(D, baseText = TABLE.not) {
      const c = D.config();
      const mark = c.E !== null && c.L !== null && c.R !== null;
      for (const x of cells) x.cell.classList.toggle('cur', mark && ((x.r === c.L && x.c === c.R) || (x.r === c.R && x.c === c.L)));
      cap.innerHTML = baseText;
    },
  };
}

/**
 * Çift listesi: bir etkileşim sınıfının kaynak oyundaki bütün çiftleri, adlarıyla. Tür tablosunun altında durur.
 * Yalnızca sahnede örnek çift varken görünür: alıştırmadaki çiftin yanıtını ele vermez.
 * show(i): i sıralı kaynak çiftin sınıfını listeler ve o çifti işaretler; show(null) listeyi gizler.
 * reveal(anchor): listeyi panelin görünen alanına kaydırır; yer varsa anchor (tablo) da görünür kalır.
 */
export function buildPairList({ onPick }) {
  const head = K.h('h4', 'gh pl-h', '');
  head.hidden = true;
  const el = K.h('div', 'group pl-box');
  el.setAttribute('role', 'group');
  el.hidden = true;
  let shown = null; // listelenen sınıf
  let btns = [];
  function show(i) {
    const on = i !== null && i !== undefined && i >= 0 && i < SOURCE.length;
    head.hidden = !on;
    el.hidden = !on;
    if (!on) return;
    const k = SOURCE[i][4];
    if (k !== shown) {
      shown = k;
      const list = pairsOfClass(k);
      head.innerHTML = TABLE.ciftler(CLASSES[k].kisa, list.length);
      el.setAttribute('aria-label', TABLE.ciftler(CLASSES[k].kisa, list.length).replace(/<[^>]+>/g, ''));
      btns = list.map((j) => {
        const [a, b] = pairOf(j);
        const btn = K.h('button', 'pl-c', `<b>${formulaHtml(a)}</b><i>···</i><b>${formulaHtml(b)}</b>`);
        btn.type = 'button';
        btn.dataset.i = j;
        btn.setAttribute('aria-label', `${SPECS[a].name} ve ${SPECS[b].name.toLocaleLowerCase('tr')}`);
        btn.addEventListener('click', () => {
          sfx.play('click');
          onPick(j);
        });
        return btn;
      });
      el.replaceChildren(...btns);
    }
    for (const b of btns) {
      const cur = Number(b.dataset.i) === i;
      b.classList.toggle('on', cur);
      if (cur) b.setAttribute('aria-current', 'true');
      else b.removeAttribute('aria-current');
    }
  }
  function reveal(anchor = null) {
    const sc = el.closest('#sh-body');
    if (!sc || el.hidden || !sc.clientHeight) return;
    const view = sc.getBoundingClientRect();
    const over = el.getBoundingClientRect().bottom + 10 - view.bottom;
    if (over <= 1) return; // liste zaten görünüyor
    const top = head.getBoundingClientRect().top - 8;
    const keep = anchor ? anchor.getBoundingClientRect().top - 8 : top;
    // tablo görünür kalırken listeden en az iki sıra görünmüyorsa (dar ekran) liste başa alınır
    const fits = view.height - (top - keep) >= 140;
    const by = Math.min(over, (fits ? keep : top) - view.top);
    if (by > 1) sc.scrollTo({ top: sc.scrollTop + by, behavior: tw.isQuick() ? 'auto' : 'smooth' });
  }
  return { head, el, show, reveal };
}

// ---------- otomatik gösterim ----------
/**
 * Zamanlanmış gösterim kuyruğu. Adımlar art arda eklenir, update(dt) ile oynar;
 * loop() verilirse kuyruk bitince yeniden kurulur. Hamle yapan adımlar oyunun kendi check ve nextMove
 * işlevleriyle oynar. sound: kural ihlali sesleri; chime: her etikette nota.
 */
export function createDemo(app, { sound = false, chime = false, pace = 1 } = {}) {
  const { D, H } = app;
  let queue = [];
  let all = []; // bir turun bütün adımları (sahneye atlamak için)
  let scenes = []; // { t, id, label }: her çift değişimi bir sahne başlatır
  let t = 0;
  let clock = 0;
  let builder = null;
  let paused = false;
  let lastScene = -2;
  const P = pace;
  const at = (delay, fn) => {
    t += delay * P;
    queue.push({ t, fn });
  };
  const sceneAt = () => {
    let k = -1;
    for (let i = 0; i < scenes.length; i++) if (scenes[i].t <= clock + 1e-6) k = i;
    return k;
  };
  const changed = () => api.onChange && api.onChange(api);
  const api = {
    at,
    wait: (sec) => at(sec, () => {}),
    /**
     * Sahneye bir çift getirir: kurallara uygun ilk n etiketle. Her çağrı bir sahne başlatır.
     * Eski çift küçülerek çekilir, yenisi yumuşakça büyüyerek gelir. show: bulutlar etiketsiz de görünür;
     * dip: dipol okları; slots: boş yuvalar (soru işaretleri) görünür.
     */
    pair(a, b, { n = 0, show = false, dip = false, slots = true, delay = 0.3, label = '', id = null } = {}) {
      at(delay, () => {
        tw.clearScope('demo');
        clearCaptions();
        const g = D.stageG;
        tw.kill(g.scale);
        tw.to(g.scale, { x: 0.82, y: 0.82, z: 0.82 }, { dur: 0.42, ease: tw.ease.cubicIn, scope: 'demo' });
      });
      scenes.push({ t, id: id || `${a}-${b}`, label });
      const swap = () => {
        D.setPair(a, b);
        D.setSlots(slots);
        D.setAll(show, true);
        D.setShow({ symbols: true, clouds: true, dipoles: dip }, true);
        for (let i = 0; i < n; i++) {
          const mv = D.nextMove();
          if (mv) D.put(mv, true);
        }
        sync(app);
        const g = D.stageG;
        tw.kill(g.scale);
        tw.fromTo(g.scale, { x: 0.82, y: 0.82, z: 0.82 }, { x: 1, y: 1, z: 1 }, { dur: 0.7, ease: tw.ease.cubicOut });
      };
      t += 0.44;
      queue.push({ t, fn: swap });
      return api;
    },
    /** Kurallara uygun sıradaki n etiketi koyar. */
    fill(n = 1, gap = 0.9, { blink = true } = {}) {
      for (let i = 0; i < n; i++) {
        at(gap, () => {
          const mv = D.nextMove();
          if (!mv) return;
          D.put(mv);
          tw.after(0.12, () => D.burst(mv.slot, true), 'demo');
          if (chime) sfx.play('etiket', D.count() - 1, mv.slot === 'E');
          sync(app, { blink: blink ? RULE_KEYS : [] });
        });
      }
      return api;
    },
    /** Kural dışı bir etiket dener: rozet kırmızı yanar, etiket kısa süre durur ve geri alınır. */
    wrong(mv, text, hold = 2.6) {
      let rec = null;
      at(0.7, () => {
        const res = D.check(mv);
        if (!res.viol) return;
        const valid = dizHtml(D);
        rec = D.tryWrong(mv, res);
        tw.after(0.12, () => D.burst(mv.slot, false), 'demo');
        const st = {};
        res.viol.forEach((k) => (st[k] = 'bad'));
        H.lights(st, res.viol);
        H.setDiz(valid, true);
        D.setAlert(true);
        if (sound) sfx.play('yanlis');
        if (text) tw.after(0.5, () => caption(app, mv.slot, text, (hold - 0.5) * P), 'demo');
      });
      at(hold, () => {
        if (!rec) return;
        D.returnWrong(rec);
        sync(app);
      });
      at(0.6, () => {});
      return api;
    },
    /** Tanecikler yüklü uçlarını birbirine çevirip yaklaşır (ya da ayrılır); apolar taneciğin bulutu kutuplanır. */
    meet(on = true, delay = 0.5) {
      at(delay, () => D.engage(on));
      return api;
    },
    /** Gösterim duruşu: { L, R, near }. Aynı işaretli uçlar karşılaştırılabilir. */
    pose(o, delay = 0.5) {
      at(delay, () => D.pose(o));
      return api;
    },
    link(on = true, delay = 0.3) {
      at(delay, () => D.setLink(on));
      return api;
    },
    /** Bulutlar ve dipol okları. */
    show(o, delay = 0.4) {
      at(delay, () => {
        if ('all' in o) D.setAll(o.all);
        if ('dipoles' in o) D.setShow({ dipoles: o.dipoles });
      });
      return api;
    },
    hb(on = true, delay = 1.0) {
      at(delay, () => {
        D.showHBond(on);
        if (on && sound) sfx.play('sicra');
      });
      return api;
    },
    spin(side, turns = 1, dur = 2.6, delay = 0.2) {
      at(delay, () => D.spin(side, turns, dur * P));
      return api;
    },
    note(slot, text, secs = 2.2, where = 'top') {
      at(0.05, () => caption(app, slot, text, secs * P, where));
      return api;
    },
    /** Kuyruğu sıfırlayıp build(api) ile yeniden kurar; bittiğinde baştan oynatır. */
    loop(build) {
      builder = build;
      api.restart();
    },
    restart() {
      tw.clearScope('demo');
      clearCaptions();
      queue = [];
      scenes = [];
      t = clock;
      if (builder) {
        builder(api);
        at(0.01, () => api.restart());
      }
      all = queue.slice();
      lastScene = -2;
      changed();
    },
    stop() {
      tw.clearScope('demo');
      tw.clearScope('view');
      clearCaptions();
      builder = null;
      queue = [];
      scenes = [];
      const g = D.stageG;
      tw.kill(g.scale);
      g.scale.setScalar(1);
      changed();
    },
    /** Gösterimi k. sahnenin başından oynatır. */
    seek(k) {
      const s = scenes[k];
      if (!s) return;
      tw.clearScope('demo');
      clock = s.t - 1e-4;
      queue = all.filter((it) => it.t >= s.t - 1e-6);
      if (paused) {
        // durdurulmuşken: sahnenin çifti gelir, gösterim kendiliğinden ilerlemez
        const end = s.t + 0.45;
        while (queue.length && queue[0].t <= end) queue.shift().fn();
        clock = end;
      }
      lastScene = -2;
      changed();
    },
    /** id kimlikli sahneye geçer; bu gösterimde yoksa false. */
    seekId(id) {
      const k = scenes.findIndex((s) => s.id === id);
      if (k < 0) return false;
      api.seek(k);
      return true;
    },
    setPaused(p) {
      paused = !!p;
      changed();
    },
    isPaused: () => paused,
    scenes: () => scenes,
    scene: () => sceneAt(),
    onChange: null,
    update(dt) {
      if (paused) return;
      clock += dt;
      while (queue.length && queue[0].t <= clock) queue.shift().fn();
      const k = sceneAt();
      if (k !== lastScene) {
        lastScene = k;
        changed();
      }
    },
  };
  return api;
}

/** Kaynak oyundaki çiftin sırası; gösterimlerde kullanılan çiftlerin hepsi kaynak listedendir. */
export const sourceIndex = (a, b) => findPair(a, b);
export { pairOf, SPECS };
