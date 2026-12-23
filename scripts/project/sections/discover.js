// Öğren: öğrenci gösterimi izler, örüntüyü bulur ve genellemeye (fikrin adına) ulaşır.
// Maarif Modeli'ndeki tümevarımsal akış: gözlem -> örüntü -> genelleme -> kavram.
// İlk adım açılış ekranıdır; arkada tanecik çiftleri kendiliğinden yaklaşıp ayrılır.
import { sfx } from '../core/audio.js';
import { DISCOVER, HERO, RULE_KEYS, UI } from '../data/content.js';
import * as K from '../ui/kit.js';
import * as tw from '../core/tween.js';
import { EXAMPLES, buildTable, camOf, clearCaptions, createDemo, exampleItems, exampleOf, sync } from './common.js';

const KEYS = ['bulut', 'tur', 'induk', 'ad', 'hbag', 'ozet'];
/** Tahmin adımları: yanlış yanıtta da veri hemen gösterilir. */
const GUESS = ['induk', 'hbag'];
/** Etiketsiz sahne: bulutlar açık, boş yuvalar (soru işaretleri) kapalı. */
const BARE = { show: true, slots: false };

export function buildDiscover(app) {
  const { D, H } = app;
  const demo = createDemo(app, { sound: true, pace: 1.5 });
  const quiet = createDemo(app, { pace: 1.35 });
  const director = createDirector(app);
  const cam = camOf([0.1, 0.34, 1]);
  const total = KEYS.length + 1;
  const lockBadges = (all = false) => {
    for (const k of RULE_KEYS) H.lock(k, !all && !app.state.found[k]);
  };

  // Her adımın gösterimleri: ask = soru sorulurken, wrong = yanlış yanıtta bir kez, after = doğru yanıttan sonra.
  // Çiftlerin hepsi kaynak oyunun listesindendir (bazıları adla aynı sırada görünsün diye sağ–sol yer değiştirir).
  const SCRIPTS = {
    bulut: {
      ask(d) {
        d.pair(14, 14, { ...BARE, id: 'dd', label: 'İki hidrojen klorür molekülü' });
        d.wait(1.5);
        // soldaki molekülün kırmızı ucu, sağdakinin mavi ucuna
        d.pose({ L: -1, R: 1, near: 1 }, 0.2);
        d.link(true, 0.7);
        d.wait(2.6);
        d.link(false, 0.1);
        d.pose({ L: 0, R: 0, near: 0 }, 0.25);
        d.wait(1.1);
        // bu kez soldakinin mavi ucu, sağdakinin kırmızı ucuna
        d.pose({ L: 1, R: -1, near: 1 }, 0.2);
        d.link(true, 0.7);
        d.wait(2.6);
        d.link(false, 0.1);
        d.pose({ L: 0, R: 0, near: 0 }, 0.25);
        d.wait(0.9);
      },
      wrong(d) {
        d.pair(14, 14, { ...BARE, id: 'dd', label: 'Aynı renkli uçlar' });
        d.wait(0.9);
        d.pose({ L: -1, R: -1, near: -0.6 }, 0.2);
        d.note('E', 'Aynı yüklü uçlar birbirini iter', 2.6);
        d.wait(3.0);
        d.pose({ L: 1, R: 1, near: -0.6 }, 0.2);
        d.wait(2.4);
        d.pose({ L: 0, R: 0, near: 0 }, 0.2);
        d.wait(0.7);
      },
      after(d) {
        d.pair(14, 14, { ...BARE, id: 'dd', label: 'Zıt yükler birbirini çeker' });
        d.wait(0.8);
        d.meet(true, 0.2);
        d.note('E', 'Moleküller arası etkileşim', 3.0);
        d.wait(3.6);
        d.pair(11, 10, { ...BARE, id: 'id', label: 'Su ve sodyum iyonu' });
        d.wait(0.8);
        d.meet(true, 0.2);
        d.note('L', 'Kısmi eksi uç, artı yüklü iyona döner', 3.0);
        d.wait(3.6);
        d.pair(11, 6, { ...BARE, label: 'Su ve klorür iyonu' });
        d.wait(0.8);
        d.meet(true, 0.2);
        d.note('L', 'Kısmi artı uç, eksi yüklü iyona döner', 3.0);
        d.wait(3.6);
      },
    },
    tur: {
      ask(d) {
        for (const [a, b, label] of [
          [16, 3, 'Amonyak ve karbondioksit'],
          [11, 0, 'Su ve karbon tetraklorür'],
        ]) {
          d.pair(a, b, { ...BARE, dip: true, label });
          d.wait(1.3);
          d.spin('L', 1, 2.8);
          d.wait(3.2);
          d.spin('R', 1, 2.8);
          d.wait(3.4);
        }
      },
      wrong(d) {
        d.pair(16, 3, { ...BARE, dip: true, label: 'Karbondioksitin okları' });
        d.wait(0.8);
        d.note('R', 'İki ok da oksijene doğru: bağlar polar', 3.0);
        d.wait(3.4);
        d.note('R', 'Oklar eşit ve zıt yönlü', 2.8);
        d.spin('R', 0.5, 2.0);
        d.wait(3.2);
      },
      after(d) {
        d.pair(16, 3, { n: 0, dip: true, slots: 'tur', label: 'Polar ve apolar molekül' });
        d.fill(1, 1.0);
        d.note('L', 'Oklar birbirini götürmüyor: polar', 2.6);
        d.wait(3.0);
        d.fill(1, 0.4);
        d.note('R', 'Oklar birbirini götürüyor: apolar', 2.6);
        d.wait(3.2);
        d.pair(11, 10, { n: 0, dip: true, slots: 'tur', id: 'id', label: 'Polar molekül ve iyon' });
        d.fill(1, 1.0);
        d.wait(1.4);
        d.fill(1, 0.4);
        d.note('R', 'Tam yük taşıyor: iyon', 2.6);
        d.wait(3.2);
        d.pair(14, 3, { n: 1, dip: true, slots: 'tur', label: 'Tür ölçütüne aykırı etiket' });
        d.wrong({ slot: 'R', label: 'polar' }, 'Bağlar polar, molekül apolar', 2.8);
        d.fill(1, 0.5);
        d.wait(2.2);
      },
    },
    induk: {
      ask(d) {
        for (const [a, b, label] of [
          [2, 10, 'Metan ve sodyum iyonu'],
          [14, 2, 'Hidrojen klorür ve metan'],
        ]) {
          d.pair(a, b, { ...BARE, id: a === 14 ? 'di' : null, label });
          d.wait(1.5);
          d.meet(true, 0.2);
          d.wait(3.4);
          d.meet(false, 0.2);
          d.wait(1.9);
        }
      },
      after(d) {
        d.pair(2, 2, { ...BARE, id: 'll', label: 'İki metan molekülü' });
        d.wait(1.1);
        d.meet(true, 0.2);
        d.note('E', 'Anlık kayma, geçici dipol', 3.2);
        d.wait(6.4);
        d.meet(false, 0.2);
        d.wait(1.2);
        d.pair(2, 10, { n: 2, label: 'İndüklenmiş dipol' });
        d.fill(1, 0.9);
        d.note('L', 'Dipolü komşusu oluşturdu: indüklenmiş dipol', 3.2);
        d.wait(3.8);
        // indüklenmeye aykırı ad: metanın dipolü kalıcı değildir
        d.pair(14, 2, { n: 2, id: 'di', label: 'İndüklenmeye aykırı ad' });
        d.wrong({ slot: 'E', label: 0 }, 'Metanın dipolü kalıcı değil, indüklenmiş', 2.8);
        d.fill(1, 0.5);
        d.wait(2.6);
      },
    },
    ad: {
      ask(d) {
        for (const [id, a, b] of [
          ['dd', 14, 14],
          ['id', 10, 11],
          ['di', 14, 2],
          ['ii', 8, 0],
          ['ll', 2, 2],
        ]) {
          d.pair(a, b, { n: 0, id, label: 'Türler ve etkileşimin adı' });
          d.fill(2, 0.8);
          d.fill(1, 1.1);
          d.wait(2.8);
        }
        // tanecikler yer değiştirince ad değişmez
        d.pair(11, 10, { n: 0, label: 'Tanecikler yer değiştirdi' });
        d.fill(2, 0.8);
        d.fill(1, 1.1);
        d.note('E', 'Sıra değişti, ad aynı', 2.6);
        d.wait(3.0);
      },
      wrong(d) {
        d.pair(3, 3, { n: 0, label: 'Küçük, üç atomlu moleküller' });
        d.fill(3, 0.7);
        d.wait(2.4);
        d.pair(0, 0, { n: 0, label: 'Büyük, beş atomlu moleküller' });
        d.fill(3, 0.7);
        d.note('E', 'Büyüklük ve atom sayısı değişti, ad aynı', 2.8);
        d.wait(3.2);
      },
      after(d) {
        d.pair(11, 10, { n: 2, id: 'id', label: 'Adlandırma kuralına aykırı ad' });
        d.wrong({ slot: 'E', label: 0 }, 'Sodyum bir iyon: ada “iyon” olarak girer', 2.8);
        d.fill(1, 0.5);
        d.wait(2.6);
        d.pair(14, 14, { n: 2, id: 'dd', label: 'Adlandırma kuralına aykırı ad' });
        d.wrong({ slot: 'E', label: 1 }, 'İki tanecik de polar: adda “iyon” olmaz', 2.8);
        d.fill(1, 0.5);
        d.wait(2.6);
      },
    },
    hbag: {
      ask(d) {
        d.pair(12, 12, { n: 3, label: 'Hidrojen sülfür' });
        d.note('E', 'Hidrojen sülfür: −60 °C’ta kaynar', 3.4);
        d.wait(4.0);
        d.pair(11, 11, { n: 3, id: 'hb', label: 'Su' });
        d.note('E', 'Su: 100 °C’ta kaynar', 3.4);
        d.wait(4.0);
      },
      after(d) {
        for (const [a, text] of [
          [11, 'Hidrojen, oksijene bağlı'],
          [15, 'Hidrojen, flora bağlı'],
          [16, 'Hidrojen, azota bağlı'],
        ]) {
          d.pair(a, a, { n: 3, id: a === 11 ? 'hb' : null, label: 'Hidrojen bağı' });
          d.hb(true, 0.9);
          d.note('E', text, 3.0);
          d.wait(3.6);
        }
        d.pair(12, 12, { n: 3, label: 'Hidrojen bağı kurulmaz' });
        d.note('E', 'Hidrojen, kükürde bağlı: hidrojen bağı kurulmaz', 3.2);
        d.wait(3.8);
      },
    },
    ozet: {
      ask(d) {
        for (const e of EXAMPLES) {
          d.pair(e.pair[0], e.pair[1], { n: 3, id: e.id, delay: 0.4, label: 'Sınıflandırılmış çiftler' });
          if (e.hb) d.hb(true, 0.8);
          d.wait(3.2);
        }
      },
    },
  };

  const head = (ui, i) => {
    ui.head({ caption: 'Öğren', accessory: K.dots(total, i), onBack: i > 0 ? () => app.prev() : null });
    // ada: ‹ ⏯ › kümesi ve örnek menüsü
    H.nav(director.navOptions());
  };
  const title = (text, hero = false) => K.h('h1', hero ? 'title hero' : 'title', text);

  // ---------- açılış ----------
  const hero = {
    title: HERO.title,
    hero: true,
    cam: camOf([0.3, 0.4, 1]),
    enter(ui) {
      lockBadges();
      D.setPair(11, 10);
      D.setSlots(false);
      D.setShow({ symbols: true, clouds: true, dipoles: false }, true);
      D.setAll(true, true);
      sync(app);
      head(ui, 0);
      ui.peek(K.h('p', 'pk-title', HERO.title), { compactOnly: true });
      ui.body(title(HERO.title, true), K.h('div', 'prose', HERO.text), K.footnote(HERO.foot));
      ui.foot(K.button({ label: HERO.action, kind: 'prominent', id: 'c-basla', on: () => app.next() }));
      director.bind(quiet);
      quiet.loop((d) => {
        for (const [a, b, id] of [
          [11, 10, 'id'],
          [14, 14, 'dd'],
          [2, 10, null],
          [11, 11, 'hb'],
        ]) {
          d.pair(a, b, { ...BARE, id, delay: 0.5, label: 'Tanecikler yaklaşıyor' });
          d.wait(1.0);
          d.meet(true, 0.2);
          d.wait(3.6);
          d.meet(false, 0.2);
          d.wait(0.9);
        }
      });
    },
    exit() {
      quiet.stop();
      director.unbind();
    },
    update(dt) {
      quiet.update(dt);
    },
  };

  // ---------- soru adımları ----------
  function step(key, n) {
    const c = DISCOVER[key];
    const sc = SCRIPTS[key];
    let ui = null;
    let opts = null;
    let note = null;
    let cont = null;

    /** Yanıtın açıklaması panelde görünür kalır (uzun adımlarda sayfa açıklamaya kayar). */
    const reveal = () => requestAnimationFrame(() => note.el.scrollIntoView({ block: 'nearest', behavior: tw.isQuick() ? 'auto' : 'smooth' }));
    function showAnswered(m, scroll = true) {
      opts.mark(c.a, 'ok');
      opts.lock();
      note.set({ kind: m === c.no ? 'no' : 'ok', title: m.title, text: m.text + (c.after ? `<br>${c.after}` : '') });
      cont.className = 'btn prominent';
      if (scroll) reveal();
    }

    function answer(v) {
      if (app.state.found[key]) return;
      if (v === c.a) {
        app.state.found[key] = true;
        app.save();
        showAnswered(c.ok);
        sfx.play('kilit');
        D.shimmer();
        if (RULE_KEYS.includes(key)) H.lock(key, false, true);
        demo.loop(sc.after || sc.ask);
        return;
      }
      // yanlış yanıt: seçenek işaretlenir, karşı örnek bir kez oynar, soru açık kalır
      opts.mark(v, 'no');
      sfx.play('yanlis');
      if (GUESS.includes(key)) {
        // tahmin sorularında veri hemen gösterilir
        app.state.found[key] = true;
        app.save();
        showAnswered(c.no);
        if (RULE_KEYS.includes(key)) H.lock(key, false, true);
        demo.loop(sc.after || sc.ask);
      } else {
        note.set({ kind: 'no', ...c.no });
        reveal();
        if (sc.wrong) {
          demo.loop((d) => {
            sc.wrong(d);
            d.at(0.01, () => demo.loop(sc.ask));
          });
        } else {
          demo.restart();
        }
      }
    }

    return {
      title: c.title,
      cam,
      enter(u) {
        ui = u;
        lockBadges();
        opts = K.options(c.opts, answer);
        note = K.callout();
        cont = K.button({ label: UI.devam, kind: 'tinted', id: 'c-devam', on: () => app.next() });
        head(ui, n);
        ui.peek(K.h('p', 'pk-title', c.title), { compactOnly: true });
        ui.body(title(c.title), K.h('div', 'prose', c.text), K.h('p', 'q', c.q), opts.el, note.el);
        ui.foot(cont);
        director.bind(demo);
        if (app.state.found[key]) {
          showAnswered(c.ok, false);
          demo.loop(sc.after || sc.ask);
        } else {
          demo.loop(sc.ask);
        }
      },
      exit() {
        demo.stop();
        director.unbind();
        ui = null;
      },
      update(dt) {
        demo.update(dt);
      },
    };
  }

  // ---------- özet ----------
  let ozetTable = null;
  let ozetKey = '';
  const ozet = {
    title: DISCOVER.ozet.title,
    cam,
    enter(ui) {
      const c = DISCOVER.ozet;
      lockBadges(true);
      const tabs = c.card;
      const keys = [...Object.keys(tabs), 'tablo'];
      const table = buildTable();
      ozetTable = table;
      ozetKey = '';
      const box = K.h('div', 'tabbox');
      const show = (k) => {
        box.replaceChildren();
        if (k === 'tablo') {
          box.append(table.el, table.cap);
          return;
        }
        const t = tabs[k];
        if (t.lead) box.appendChild(K.h('p', 'lead', t.lead));
        const g = K.h('div', 'group text');
        for (const it of t.items) g.appendChild(K.h('div', 'row', `<span class="k">${it}</span>`));
        box.appendChild(g);
      };
      const seg = K.segmented(
        keys.map((k) => ({ v: k, label: k === 'tablo' ? 'Tablo' : tabs[k].title })),
        {
          value: keys[0],
          label: 'Özet',
          cls: 'inline',
          on: (k) => {
            seg.set(k);
            show(k);
          },
        },
      );
      show(keys[0]);
      head(ui, total - 1);
      ui.peek(K.h('p', 'pk-title', c.title), { compactOnly: true });
      ui.body(title(c.title), K.h('div', 'prose', c.text), seg.el, box);
      ui.foot(K.button({ label: UI.oyna, kind: 'prominent', id: 'c-oyna', on: () => app.go('uygula') }));
      requestAnimationFrame(() => seg.place());
      director.bind(demo);
      demo.loop(SCRIPTS.ozet.ask);
    },
    exit() {
      demo.stop();
      director.unbind();
      ozetTable = null;
    },
    update(dt) {
      demo.update(dt);
      // tablodaki kutu, sahnedeki çiftle birlikte işaretlenir
      const cfg = D.config();
      const key = `${cfg.L}|${cfg.R}|${cfg.E}`;
      if (ozetTable && key !== ozetKey) {
        ozetKey = key;
        ozetTable.update(D);
      }
    },
  };

  return {
    detent: 'medium',
    steps: [hero, ...KEYS.slice(0, -1).map((k, i) => step(k, i + 1)), ozet],
  };
}

// ---------- yönetmen: adadaki ‹ ⏯ › kümesi ve örnek menüsü ----------
/**
 * Öğren gösterimlerini öğrencinin denetimine açar.
 * ⏯: gösterimi oynatır / durdurur. ‹ ›: gösterimin yaptığını elle yapar, etiket etiket geri ya da ileri
 * (gösterim durur; adadaki sayaç da etiketleri sayar: 2 / 3 gibi). Oynat'a basınca gösterim kaldığı yerden sürer.
 * Örnek menüsü: gösterimde o çiftin sahnesi varsa oraya geçer; yoksa çifti sınıflandırılmış gösterir.
 */
function createDirector(app) {
  const { D, H } = app;
  let d = null;
  let picked = false; // öğrenci menüden gösterimde olmayan bir çift seçti mi

  const refresh = () => H.playing(!!d && !d.isPaused());
  /** Sahne değişimi yarıda kaldıysa çift olağan boyutuna döner. */
  const settle = () => {
    tw.clearScope('demo');
    clearCaptions();
    const g = D.stageG;
    tw.kill(g.scale);
    g.scale.setScalar(1);
  };
  /** ‹ ›: gösterim durur; › sıradaki etiketi koyar, ‹ son etiketi geri alır. */
  const walk = (dir) => {
    if (!d) return;
    if (!d.isPaused()) d.setPaused(true);
    settle();
    D.setSlots(true);
    if (dir > 0) {
      const mv = D.nextMove();
      if (!mv) return;
      D.put(mv);
      tw.after(0.12, () => D.burst(mv.slot, true), 'demo');
      sfx.play('etiket', D.count() - 1, mv.slot === 'E');
    } else {
      const mv = D.removeLast();
      if (!mv) return;
      sfx.play('gerial');
    }
    sync(app, { blink: dir > 0 ? RULE_KEYS : [] });
  };
  const toggle = () => {
    if (!d) return;
    sfx.play('click');
    if (!d.isPaused()) {
      d.setPaused(true);
      return;
    }
    clearCaptions();
    d.setPaused(false);
    // gösterim kaldığı yerden sürer (elle konan etiketler yerinde kalır); menüden gösterimde olmayan bir çift
    // seçildiyse gösterimin kendi çifti, bulunduğu sahnenin başından geri gelir
    if (picked) d.seek(Math.max(0, d.scene()));
    picked = false;
  };
  window.addEventListener('keydown', (e) => {
    if (!d || e.key !== ' ' || e.metaKey || e.ctrlKey || e.altKey) return;
    const t = e.target;
    if (t && t.closest && t.closest('button, input, textarea, select, a, [role="menu"], [role="dialog"]')) return;
    e.preventDefault();
    toggle();
  });

  const api = {
    /** ‹ › ve klavye okları: etiket etiket gezinti. */
    step: walk,
    toggle,
    bind(demo) {
      d = demo;
      picked = false;
      d.onChange = refresh;
      d.setPaused(false);
      refresh();
    },
    unbind() {
      if (d) d.onChange = null;
      d = null;
    },
    navOptions: () => ({
      prev: () => walk(-1),
      next: () => walk(1),
      play: toggle,
      playing: () => !!d && !d.isPaused(),
      canPrev: true,
      canNext: true,
      labels: ['Son etiketi geri al', 'Sıradaki etiketi koy'],
      items: exampleItems,
      pick: (id) => api.pick(id),
      cur: () => exampleOf(D),
    }),
    /** Örnek seçimi: gösterimde o çiftin sahnesi varsa oraya geçer; yoksa çifti sınıflandırılmış gösterir ve durur. */
    pick(id) {
      if (!d) return;
      if (d.seekId(id)) {
        picked = false;
        return;
      }
      const e = EXAMPLES.find((x) => x.id === id);
      if (!e) return;
      d.setPaused(true);
      settle();
      D.setPair(e.pair[0], e.pair[1]);
      D.setSlots(true);
      D.setShow({ symbols: true, clouds: true, dipoles: false }, true);
      D.setAll(false, true);
      D.fillTo(3);
      if (e.hb) D.showHBond(true, true);
      picked = true;
      sync(app);
    },
    hide() {
      api.unbind();
    },
  };
  app.director = api;
  return api;
}
