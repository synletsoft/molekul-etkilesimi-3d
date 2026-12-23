// Uygula: oyunun kendisi. Öğrenci raftaki etiketleri sahnedeki yuvalara sürükleyerek (ya da seçip yuvaya dokunarak)
// 13 tanecik çiftini sınıflandırır: önce iki taneciğin türü, sonra etkileşimin adı (çift başına üç etiket).
// Panelin özet satırında çift, adımlayıcı ve raf vardır; ayrıntılar (görünüm, tanecikler, tür tablosu) panel
// büyütülünce görünür. Tablodan ya da adadaki menüden bir örnek çift açılabilir; ilerleme bundan etkilenmez.
// Tabloda bir kutu seçilince o sınıfın bütün çiftleri adlarıyla listelenir; listeden seçilen çift sahneye gelir.
import * as tw from '../core/tween.js';
import { sfx, haptic } from '../core/audio.js';
import { PLAY, RULES, RULE_KEYS, TABLE, VIEWS, hbAtom } from '../data/content.js';
import { CLASSES, MOVES_PER_PAIR, PARTS, SETS, SET_COUNT, SET_LEN, SOURCE, SPECS, TOTAL, TYPES, TYPE_KEYS, findPair, formulaHtml, pairOf } from '../data/particles.js';
import * as K from '../ui/kit.js';
import { EXAMPLES, buildPairList, buildTable, camOf, caption, clearCaptions, dizHtml, exampleItems, exampleOf, pairsOfClass, sync } from './common.js';

/** Süreler ve eşikler (Standart Ek B). */
const T = {
  wrongHold: 2.8, // yanlış etiketin yuvada kalma süresi
  wrongBack: 0.4, // rafa dönüş
  fly: 0.34, // etiketin raftan yuvaya uçuşu
  special: 1.4, // özel durum canlandırması: addan sonra
  finish: 1.0, // bitiş kutlaması: son addan sonra
  idleHint: 9, // hamlesiz bekleme (ipucu için)
  streak: 2, // art arda hata sayısı (ipucu için)
};
/** Raftaki etkileşim adlarının sırası: tablodaki sırayla. */
const NAME_ORDER = [0, 1, 4, 3, 2];

const enc = (mv) => `${mv.slot}:${mv.label}`;
const dec = (s) => {
  const [slot, v] = String(s).split(':');
  return { slot, label: slot === 'E' ? Number(v) : v };
};
const cap = (s) => s.charAt(0).toLocaleUpperCase('tr') + s.slice(1);

export function buildPlay(app) {
  const { D, H } = app;
  const st = { sel: null, hint: null, busy: false, finished: false, streak: 0, idle: 0 };
  const view = { symbols: true, clouds: true, dipoles: false };
  const cycle = {}; // her sınıfta en son gösterilen örneğin listedeki sırası (tablodaki kutu sıradakini getirir)
  let ui = null;
  let active = false;
  const hist = () => app.state.hist;
  const ci = () => app.state.pair;
  const si = () => app.state.set;
  const peeking = () => app.state.peek !== null && app.state.peek !== undefined;
  const srcIndex = () => (peeking() ? app.state.peek : SETS[si()][ci()]);
  const pairNow = () => pairOf(srcIndex());
  const pairDone = () => hist().length >= (ci() + 1) * MOVES_PER_PAIR;
  const allDone = () => hist().length >= TOTAL;
  const usable = () => active && !st.busy;
  const stage = () => (D.has('L') && D.has('R') ? 'E' : 'T');

  // ---------- özet satırı: çiftin simgesi, ad ve durum, adımlayıcı; altında raf ----------
  const tile = K.h('div', 'el-tile');
  const name = K.h('b', 'pk-name');
  const status = K.h('span', 'pk-status'); // son geri bildirim: sayfa küçükken görünür
  const where = K.h('span', 'pk-place'); // çiftin sırası ve etiket sayısı: sayfa açıkken görünür
  const txt = K.h('div', 'pk-txt');
  txt.append(name, status, where);
  const step = K.stepper({ onMinus: () => undo(), onPlus: () => autoStep(), minusLabel: 'Son etiketi geri al', plusLabel: 'Sıradaki etiketi koy' });
  const peekRow = K.h('div', 'pk-row');
  peekRow.append(tile, txt, step.el);
  const raf = K.h('div', 'raf');
  raf.setAttribute('role', 'toolbar');
  raf.setAttribute('aria-label', 'Etiket rafı');
  const nextBtn = K.button({ label: PLAY.sonraki, kind: 'prominent', id: 'c-sonraki', on: () => (peeking() ? leavePeek() : nextPair()) });
  nextBtn.hidden = true;
  const peek = K.h('div', 'pk-play');
  peek.append(peekRow, raf, nextBtn);

  // ---------- ayrıntılar ----------
  const note = K.callout();
  note.el.removeAttribute('aria-live'); // oyunda geri bildirim tek bir canlı bölgeden okunur (ui.announce)
  const rA = K.row('');
  const rB = K.row('');
  const rE = K.row('Etkileşim');
  rE.el.classList.add('long');
  const rH = K.row('Hidrojen bağı');
  const karne = K.h('div', 'karne');
  karne.hidden = true;
  const toQuiz = K.button({ label: 'Teste geç', kind: 'prominent', id: 'c-teste', on: () => app.go('test') });
  const switches = K.group(
    K.switchRow({ label: VIEWS.symbols, value: view.symbols, id: 'sw-simge', on: (v) => setView({ symbols: v }) }),
    K.switchRow({ label: VIEWS.clouds, value: view.clouds, id: 'sw-bulut', on: (v) => setView({ clouds: v }) }),
    K.switchRow({ label: VIEWS.dipoles, value: view.dipoles, id: 'sw-dipol', on: (v) => setView({ dipoles: v }) }),
  );
  const table = buildTable({ onCell: (k) => browse(k) });
  const plist = buildPairList({ onPick: (i) => showExample(i) });

  function setView(next) {
    Object.assign(view, next);
    D.setShow(view);
  }

  // ---------- raf: tür etiketleri ve etkileşim adları (bir kez kurulur) ----------
  const chips = { T: {}, E: {} };
  for (const t of TYPE_KEYS) {
    const b = K.h('button', 'chip', `${K.typeGlyph(t)}<span>${TYPES[t].ad}</span>`);
    b.type = 'button';
    b.dataset.kind = 'T';
    b.dataset.v = t;
    chips.T[t] = b;
    raf.appendChild(b);
  }
  for (const k of NAME_ORDER) {
    const [p, q] = CLASSES[k].parts;
    const b = K.h('button', 'chip name', `<span>${cap(PARTS[p])} –</span><span>${PARTS[q]}</span>${CLASSES[k].london ? `<small>${TABLE.london}</small>` : ''}`);
    b.type = 'button';
    b.dataset.kind = 'E';
    b.dataset.v = k;
    b.setAttribute('aria-label', `${cap(PARTS[p])} – ${PARTS[q]}${CLASSES[k].london ? ` (${TABLE.london})` : ''}`);
    chips.E[k] = b;
    raf.appendChild(b);
  }
  const chipOf = (kind, v) => chips[kind][v];
  const kindOf = (slot) => (slot === 'E' ? 'E' : 'T');
  function drawRaf() {
    const now = stage();
    raf.classList.toggle('names', now === 'E');
    let tab = null;
    for (const kind of ['T', 'E']) {
      for (const v in chips[kind]) {
        const b = chips[kind][v];
        const on = kind === now;
        b.hidden = !on;
        const sel = !!st.sel && st.sel.kind === kind && String(st.sel.v) === String(v);
        b.classList.toggle('sel', sel);
        b.classList.toggle('hint', on && !!st.hint && st.hint.kind === kind && String(st.hint.v) === String(v));
        b.setAttribute('aria-pressed', sel ? 'true' : 'false');
        b.tabIndex = -1;
        if (on && (!tab || sel)) tab = b;
      }
    }
    if (tab) tab.tabIndex = 0;
  }
  /** Raftaki etiketin ekrandaki ortası: etiket buradan yola çıkar ve kural dışıysa buraya döner. */
  function chipPoint(kind, v) {
    const b = chipOf(kind, v);
    if (!b || b.hidden || raf.hidden || !b.offsetWidth) return null;
    const r = b.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  // ---------- uçan etiket ----------
  const ghosts = new Set();
  function makeGhost(kind, v) {
    const g = chipOf(kind, v).cloneNode(true);
    g.hidden = false;
    g.className = `chip ${kind === 'E' ? 'name ' : ''}chip-ghost`;
    g.removeAttribute('id');
    g.tabIndex = -1;
    g.setAttribute('aria-hidden', 'true');
    (document.getElementById('stage') || document.body).appendChild(g);
    ghosts.add(g);
    return g;
  }
  const dropGhost = (g) => {
    ghosts.delete(g);
    g.remove();
  };
  const moveGhost = (g, x, y, s = 1) => {
    g.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${s})`;
  };
  /** Etiketi a noktasından b noktasına uçurur; varınca done çalışır. */
  function fly(kind, v, a, b, done, fade = false) {
    if (!a || !b || tw.isQuick()) {
      done();
      return;
    }
    const g = makeGhost(kind, v);
    g.classList.add('fly');
    const p = { x: a.x, y: a.y, k: 0 };
    moveGhost(g, p.x, p.y, 1);
    tw.to(p, { x: b.x, y: b.y, k: 1 }, {
      dur: fade ? T.wrongBack : T.fly,
      ease: tw.ease.cubicInOut,
      scope: 'play',
      onUpdate: () => {
        moveGhost(g, p.x, p.y, 1 - 0.3 * p.k);
        if (fade) g.style.opacity = String(1 - 0.7 * p.k);
      },
      onDone: () => {
        dropGhost(g);
        done();
      },
    });
  }

  // ---------- göstergeler ----------
  function readouts() {
    const [a, b] = pairNow();
    const c = D.config();
    const n = D.count();
    tile.innerHTML = K.pairGlyph(c.L, c.R);
    name.innerHTML = `${formulaHtml(a)} ve ${formulaHtml(b)}`;
    where.textContent = peeking() ? 'Örnek çift' : `${PLAY.cift(ci(), SET_LEN)} · ${n} / ${MOVES_PER_PAIR} etiket`;
    rA.el.firstChild.innerHTML = `<b>${formulaHtml(a)}</b> ${SPECS[a].name}`;
    rA.v.textContent = SPECS[a].geometry;
    rB.el.firstChild.innerHTML = `<b>${formulaHtml(b)}</b> ${SPECS[b].name}`;
    rB.v.textContent = SPECS[b].geometry;
    rE.v.textContent = c.E === null ? '–' : CLASSES[c.E].kisa;
    rH.v.textContent = c.E === null ? '–' : hbAtom([a, b]) ? 'Kurulur' : 'Kurulmaz';
    const done = pairDone() || peeking();
    step.minus.disabled = st.busy || peeking() || (!hist().length && ci() === 0);
    step.plus.disabled = st.busy || done;
    raf.hidden = done;
    nextBtn.hidden = !done || (allDone() && !peeking());
    nextBtn.querySelector('span').textContent = peeking() ? (allDone() ? 'Karneye dön' : 'Sıradaki çifte dön') : PLAY.sonraki;
    drawRaf();
    table.update(D, PLAY.tablo);
    plist.show(peeking() ? app.state.peek : null);
  }
  function refresh(blink = []) {
    sync(app, { blink });
    readouts();
  }
  /** Geri bildirim: özet satırı, ayrıntı kutusu ve (kural ihlalinde) sahnedeki uyarı. where: uyarının yeri. */
  function say(m, hold = 0, where = '') {
    if (!m) return;
    note.set(m);
    status.innerHTML = m.kind === 'ok' ? m.text : m.title;
    status.dataset.kind = m.kind;
    H.alert(m.kind === 'no' ? m : null, hold, where);
    if (ui) ui.announce(`${m.title}. ${m.text}`.replace(/<[^>]+>/g, ''));
  }

  /** Geçerli çifti kayıtlı hamlelerle anında kurar (geri alma, bölüme dönüş, çift değişimi). */
  function loadPair() {
    tw.clearScope('info');
    clearCaptions();
    const [a, b] = pairNow();
    D.setPair(a, b);
    D.setShow(view, true);
    if (peeking()) {
      D.fillTo(MOVES_PER_PAIR);
    } else {
      for (const s of hist().slice(ci() * MOVES_PER_PAIR, (ci() + 1) * MOVES_PER_PAIR)) D.put(dec(s), true);
    }
    if (D.has('E') && hbAtom([a, b])) D.showHBond(true, true);
    D.hint(null);
    refresh();
  }

  function setHint(h) {
    st.hint = h;
    drawRaf();
    const b = h && chipOf(h.kind, h.v);
    if (b && b.scrollIntoView && raf.scrollWidth > raf.clientWidth + 2) b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: tw.isQuick() ? 'auto' : 'smooth' });
  }
  function choose(sel, quiet = false) {
    st.idle = 0;
    st.sel = sel;
    drawRaf();
    if (sel && !quiet) {
      sfx.play('sec');
      say(PLAY.secildi(sel.kind === 'E' ? 'E' : 'L', sel.v));
    }
  }

  // Dar ekranda oyun alanını büyütmek için sayfa ilk hamlede kendiliğinden küçülür.
  function makeRoom() {
    if (ui && !ui.isSide() && ui.getDetent() !== 'compact') ui.detent('compact');
  }

  /** İki hatadan sonra: sıradaki doğru etiket rafta, yuvası sahnede işaretlenir. */
  function showHint() {
    const mv = D.nextMove();
    if (!mv) return;
    setHint({ kind: kindOf(mv.slot), v: mv.label });
    D.hint(mv.slot);
    sfx.play('ipucu');
    say(PLAY.ipucu);
  }

  function showKarne(on) {
    karne.hidden = !on;
    if (ui) ui.foot(on || allDone() ? toQuiz : null); // set tamamsa (örnekten dönülse bile) sıradaki iş test
    if (!on) return;
    const e = app.state.errs;
    const total = RULE_KEYS.reduce((a, k) => a + e[k], 0);
    const g = K.group(
      ...RULE_KEYS.map((k) => {
        const r = K.row(RULES[k].ad, e[k] ? `${e[k]} hata` : 'Hatasız');
        r.el.classList.toggle('on', !e[k]);
        return r.el;
      }),
    );
    const parts = [K.heading('Karne'), g, K.footnote(total ? 'Hata yaptığın fikri Öğren bölümünde yeniden izleyebilirsin.' : 'Tek bir kuralı bile çiğnemedin.')];
    if (si() < SET_COUNT - 1) {
      const more = K.button({ label: PLAY.yeniSet(si() + 2), kind: 'tinted', id: 'c-yeniset', on: () => nextSet() });
      more.style.width = '100%';
      more.style.marginTop = '12px';
      parts.push(more);
    }
    karne.replaceChildren(...parts);
  }

  function finish() {
    ui && ui.celebrate();
    sfx.play('kutlama');
    st.finished = true;
    say(PLAY.bitti(SET_LEN));
    showKarne(true);
    if (ui && !ui.isSide()) ui.detent('medium');
  }

  /** Çiftin üçüncü etiketi de kondu: özel durum varsa adıyla anılır; son çiftse oyun biter. */
  function completePair() {
    const hb = hbAtom(pairNow());
    D.shimmer();
    if (hb) {
      tw.after(T.special, () => {
        D.showHBond(true);
        sfx.play('sicra');
        say(PLAY.hbag(hb));
      }, 'play');
    }
    if (allDone()) tw.after(hb ? T.special + 2.8 : T.finish, finish, 'play');
  }

  /** Kabul edilen etiketi yuvasına koyar. */
  function accept(mv) {
    D.put(mv);
    tw.after(0.1, () => D.burst(mv.slot, true), 'play');
    hist().push(enc(mv));
    st.streak = 0;
    st.hint = null;
    D.hint(null);
    if (mv.slot === 'E') sfx.play('dogru');
    sfx.play('etiket', D.count() - 1, mv.slot === 'E');
    haptic(8);
    say(PLAY.dogru(mv, pairNow()));
    refresh(RULE_KEYS);
    if (mv.slot === 'E') completePair();
    else if (stage() === 'E') tw.after(1.6, () => !st.busy && stage() === 'E' && !D.has('E') && status.dataset.kind === 'ok' && (status.innerHTML = PLAY.adSirasi.title), 'play');
    app.save();
  }

  /** Kurala aykırı etiket: yuvada kalır, model kanıtı gösterir, sonra rafa döner. Göstergeler son geçerli durumda kalır. */
  function reject(mv, res) {
    st.busy = true;
    const valid = dizHtml(D);
    const rec = D.tryWrong(mv, res);
    tw.after(0.1, () => D.burst(mv.slot, false), 'play');
    const lights = {};
    res.viol.forEach((k) => {
      lights[k] = 'bad';
      app.state.errs[k]++;
    });
    H.lights(lights, res.viol);
    H.setDiz(valid, true);
    D.setAlert(true);
    sfx.play('yanlis');
    haptic([16, 60, 16]);
    // yanlış tür etiketi taneciğin altında, yanlış ad çiftin üstünde durur: uyarı öbür yana açılır
    say(PLAY.aykiri(res), 0, mv.slot === 'E' ? '' : 'up');
    readouts();
    const kind = kindOf(mv.slot);
    const chip = chipOf(kind, mv.label);
    chip.classList.add('away');
    st.streak++;
    tw.after(T.wrongHold, () => {
      sfx.play('geri');
      const from = D.tagPoint(mv.slot);
      D.returnWrong(rec);
      fly(kind, mv.label, from, chipPoint(kind, mv.label), () => {
        chip.classList.remove('away');
        st.busy = false;
        H.alert(null);
        refresh();
        if (st.streak >= T.streak) showHint();
      }, true);
    }, 'play');
    app.save();
  }

  /**
   * Etiketi yuvaya koymayı dener: doğruysa kalır, kural dışıysa açıklamayla rafa geri döner.
   * from: etiketin yola çıktığı ekran noktası (raftan); null ise etiket yuvada belirir (bırakma, sınama).
   */
  function place(label, slot, from = null) {
    if (!usable() || peeking()) return false;
    st.idle = 0;
    tw.clearScope('info');
    if (pairDone()) {
      say(allDone() ? PLAY.bitti(SET_LEN) : PLAY.dogru({ slot: 'E', label: D.config().E }, pairNow()));
      return false;
    }
    const mv = { slot, label };
    const res = D.check(mv);
    choose(null, true);
    if (res.wait) {
      say(PLAY.once);
      return false;
    }
    if (res.full) {
      sfx.play('dolu');
      say(PLAY.dolu);
      return false;
    }
    const kind = kindOf(slot);
    if (res.ok) {
      if (from) {
        st.busy = true;
        fly(kind, label, from, D.tagPoint(slot), () => {
          st.busy = false;
          accept(mv);
        });
        readouts();
      } else accept(mv);
      return true;
    }
    if (from) {
      st.busy = true;
      fly(kind, label, from, D.tagPoint(slot), () => reject(mv, res));
      readouts();
    } else reject(mv, res);
    return false;
  }

  function undo() {
    if (st.busy || peeking()) return;
    const h = hist();
    let back = false;
    if (h.length > ci() * MOVES_PER_PAIR) h.pop();
    else if (ci() > 0) {
      app.state.pair--; // boş çiftten bir önceki (tamamlanmış) çifte dönülür
      back = true;
    } else return;
    tw.clearScope('play');
    Object.assign(st, { finished: false, streak: 0, hint: null, sel: null });
    loadPair();
    sfx.play('gerial');
    say(back ? PLAY.onceki(ci()) : PLAY.geri(D.count()));
    showKarne(false);
    app.save();
  }

  /** Sıradaki çifte geçer (etiketler boş gelir). */
  function nextPair() {
    if (st.busy || !pairDone() || allDone()) return;
    tw.clearScope('play');
    app.state.pair++;
    Object.assign(st, { streak: 0, hint: null, sel: null, idle: 0 });
    loadPair();
    sfx.play('gecis');
    say(PLAY.yeni(ci()));
    app.save();
  }

  /** Sonraki 13 çiftlik sete geçer; karne sıfırlanır. */
  function nextSet() {
    if (st.busy || si() >= SET_COUNT - 1) return;
    tw.clearScope('play');
    app.state.set++;
    app.state.pair = 0;
    app.state.hist = [];
    app.state.peek = null;
    app.state.errs = Object.fromEntries(RULE_KEYS.map((k) => [k, 0]));
    Object.assign(st, { finished: false, streak: 0, hint: null, sel: null, idle: 0 });
    loadPair();
    showKarne(false);
    sfx.play('gecis');
    say(PLAY.yeni(0));
    if (ui && !ui.isSide()) ui.detent('compact');
    app.save();
  }

  /** Sahneye bir örnek çifti, sınıflandırılmış olarak getirir (tablodan, çift listesinden ya da adadaki menüden). İlerleme değişmez. */
  function showExample(i) {
    if (st.busy) return false;
    tw.clearScope('play');
    app.state.peek = i;
    cycle[SOURCE[i][4]] = pairsOfClass(SOURCE[i][4]).indexOf(i);
    Object.assign(st, { streak: 0, hint: null, sel: null });
    loadPair();
    sfx.play('gecis');
    D.shimmer();
    say(PLAY.git(pairNow(), SOURCE[i][4]));
    showKarne(false);
    app.save();
    return true;
  }
  function leavePeek() {
    if (st.busy) return;
    app.state.peek = null;
    loadPair();
    sfx.play('gecis');
    showKarne(st.finished && allDone());
    say(allDone() ? PLAY.bitti(SET_LEN) : hist().length ? PLAY.surdur : PLAY.basla);
    app.save();
  }
  /** Tablodaki kutu: o sınıftan sıradaki kaynak çift gelir ve sınıfın çift listesi görünür. */
  function browse(k) {
    const list = pairsOfClass(k);
    const next = ((cycle[k] === undefined ? -1 : cycle[k]) + 1) % list.length;
    if (showExample(list[next])) plist.reveal(table.el);
  }

  function reset(quiet = false) {
    tw.clearScope('play');
    app.state.hist = [];
    app.state.pair = 0;
    app.state.set = 0;
    app.state.peek = null;
    app.state.errs = Object.fromEntries(RULE_KEYS.map((k) => [k, 0]));
    Object.assign(st, { busy: false, finished: false, streak: 0, hint: null, sel: null, idle: 0 });
    for (const g of [...ghosts]) dropGhost(g);
    H.alert(null);
    if (active) {
      loadPair();
      showKarne(false);
      if (!quiet) say(PLAY.basla);
    }
    app.save();
  }

  /** Sıradaki etiketi kurala göre koyar (adımlayıcının + düğmesi). */
  function autoStep() {
    if (st.busy || pairDone() || peeking()) return;
    const mv = D.nextMove();
    if (mv) place(mv.label, mv.slot, chipPoint(kindOf(mv.slot), mv.label));
  }

  /** Seçili etiketi verilen yuvaya (yoksa sıradaki boş yuvaya) koyar. */
  function placeSelected(slot = null) {
    const sel = st.sel;
    if (!sel) return;
    let target = sel.kind === 'E' ? 'E' : slot;
    if (sel.kind === 'T' && (target === null || target === 'E')) target = ['L', 'R'].find((s) => !D.has(s)) || 'L';
    makeRoom();
    place(sel.kind === 'E' ? Number(sel.v) : sel.v, target, chipPoint(sel.kind, sel.v));
  }

  // ---------- raf: seçme, sürükleme, klavye (raf bir kez kurulur; yalnızca bu bölüm açıkken etkindir) ----------
  let drag = null;
  let dragEnd = 0;
  raf.addEventListener('click', (e) => {
    const b = e.target.closest('.chip');
    if (!b || b.disabled || !usable() || performance.now() - dragEnd < 350) return;
    const sel = { kind: b.dataset.kind, v: b.dataset.v };
    // seçili etikete ikinci kez basılınca (klavyede ikinci Enter) etiket sıradaki boş yuvaya konur
    if (st.sel && st.sel.kind === sel.kind && String(st.sel.v) === String(sel.v)) placeSelected();
    else choose(sel);
  });
  raf.addEventListener('keydown', (e) => {
    const keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    const list = [...raf.querySelectorAll('.chip')].filter((b) => !b.hidden && !b.disabled);
    if (!list.length) return;
    let i = list.indexOf(document.activeElement);
    if (e.key === 'Home') i = 0;
    else if (e.key === 'End') i = list.length - 1;
    else if (keys[e.key]) i = (i + keys[e.key] + list.length) % list.length;
    else return;
    e.preventDefault();
    e.stopPropagation();
    for (const b of list) b.tabIndex = -1;
    list[i].tabIndex = 0;
    list[i].focus();
  });
  raf.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    const b = e.target.closest('.chip');
    if (!b || b.disabled || !usable()) return;
    drag = { kind: b.dataset.kind, v: b.dataset.v, chip: b, id: e.pointerId, x: e.clientX, y: e.clientY, type: e.pointerType, moved: false, ghost: null, over: null };
  });
  const openSlots = (kind) => (kind === 'E' ? (D.has('E') ? [] : ['E']) : ['L', 'R'].filter((s) => !D.has(s)));
  window.addEventListener('pointermove', (e) => {
    const d = drag;
    if (!d || e.pointerId !== d.id) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.moved) {
      if (Math.hypot(dx, dy) < 8) return;
      // dokunmatik ekranda raf yatay kayar; etiket ancak sahneye doğru çekilince taşınır
      if (d.type !== 'mouse' && raf.scrollWidth > raf.clientWidth + 2 && Math.abs(dx) > Math.abs(dy)) {
        drag = null;
        return;
      }
      d.moved = true;
      choose({ kind: d.kind, v: d.v }, true);
      sfx.play('al');
      makeRoom();
      d.ghost = makeGhost(d.kind, d.v);
      d.chip.classList.add('away');
    }
    const over = D.slotAt(e.clientX, e.clientY, openSlots(d.kind));
    if (over !== d.over) {
      d.over = over;
      D.hover(over);
      if (over) sfx.play('ustunde');
    }
    moveGhost(d.ghost, e.clientX, e.clientY - 26, d.over ? 1.08 : 1);
  });
  function endDrag(e, cancelled) {
    const d = drag;
    if (!d || (e && e.pointerId !== d.id)) return;
    drag = null;
    if (!d.moved) return; // sıradan dokunuş: seçimi click olayı yapar
    dragEnd = performance.now();
    D.hover(null);
    d.chip.classList.remove('away');
    const g = d.ghost;
    if (d.over && !cancelled && usable() && e) {
      dropGhost(g);
      sfx.play('birak');
      place(d.kind === 'E' ? Number(d.v) : d.v, d.over, null);
      return;
    }
    // yuvanın dışına bırakıldı: etiket rafa geri döner
    sfx.play('geri');
    choose(null, true);
    const r = d.chip.getBoundingClientRect();
    g.classList.add('back');
    moveGhost(g, r.left + r.width / 2, r.top + r.height / 2, 0.7);
    setTimeout(() => dropGhost(g), 300);
  }
  window.addEventListener('pointerup', (e) => endDrag(e, false));
  window.addEventListener('pointercancel', (e) => endDrag(e, true));

  if (window.__TEST__) {
    app._place = (slot, label) => place(label, slot, null);
    app._next = nextPair;
    app._undo = undo;
    app._auto = autoStep;
    app._browse = browse;
    app._example = showExample;
    app._leave = leavePeek;
    app._nextSet = nextSet;
    app._choose = choose;
  }

  return {
    reset,
    detent: 'compact',
    steps: [
      {
        title: 'Uygula',
        cam: camOf([0.14, 0.4, 1]),
        enter(u) {
          ui = u;
          active = true;
          for (const k of RULE_KEYS) H.lock(k, false);
          // adadaki örnek menüsü: seçilen sınıftan bir çift, sınıflandırılmış olarak gelir
          H.nav({
            items: exampleItems,
            pick: (id) => {
              const e = EXAMPLES.find((x) => x.id === id);
              if (e) showExample(findPair(e.pair[0], e.pair[1]));
            },
            cur: () => (peeking() ? exampleOf(D) : null),
          });
          ui.head();
          ui.peek(peek);
          ui.body(
            note.el,
            karne,
            K.heading(VIEWS.baslik),
            switches,
            K.heading('Tanecikler'),
            K.group(rA.el, rB.el, rE.el, rH.el),
            K.heading(TABLE.baslik),
            table.el,
            table.cap,
            plist.head,
            plist.el,
            K.footnote(PLAY.klavye, 'kbd'),
          );
          loadPair();
          showKarne(st.finished && !peeking());
          say(peeking() ? PLAY.git(pairNow(), SOURCE[app.state.peek][4]) : hist().length ? (allDone() ? PLAY.bitti(SET_LEN) : PLAY.surdur) : PLAY.basla);
        },
        exit() {
          active = false;
          tw.clearScope('play');
          tw.clearScope('info');
          for (const g of [...ghosts]) dropGhost(g);
          drag = null;
          for (const kind of ['T', 'E']) for (const v in chips[kind]) chips[kind][v].classList.remove('away');
          Object.assign(st, { busy: false, sel: null, hint: null });
          H.alert(null);
          D.hover(null);
          D.hint(null);
          ui = null;
        },
        /** Sahneye dokunuş: seçili etiket varsa dokunulan yuvaya konur, yoksa taneciğin adı ve biçimi yazar. */
        tap(key) {
          if (!usable()) return;
          if (st.sel) {
            placeSelected(key);
          } else if (key === 'L' || key === 'R') {
            const id = pairNow()[key === 'L' ? 0 : 1];
            say(PLAY.bilgi(id));
            tw.clearScope('info');
            clearCaptions();
            caption(app, key, SPECS[id].name, 2.4);
          }
        },
        update(dt) {
          // çiftin başında bir süre hamle gelmezse ilk yuva işaretlenir
          if (!st.busy && !peeking() && D.count() === 0 && !st.hint && !st.sel && !pairDone()) {
            st.idle += dt;
            if (st.idle > T.idleHint) {
              st.idle = 0;
              D.hint('L');
            }
          }
        },
      },
    ],
  };
}
