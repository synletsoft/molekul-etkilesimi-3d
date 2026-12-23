// Test: sorular karıştırılır; her soruda sahne ilgili çifti (ya da bilerek yanlış etiketlenmiş çifti) gösterir,
// yanıttan sonra doğrusu canlandırılır. Sonuç bir halkayla verilir.
import * as tw from '../core/tween.js';
import { sfx } from '../core/audio.js';
import { SPECS } from '../data/particles.js';
import { QUIZ, QUIZ_LEN, QUIZ_TYPES, RULE_KEYS } from '../data/content.js';
import { SLOTS, emptyState, nextMove as ruleNext } from '../scene/rules.js';
import * as K from '../ui/kit.js';
import { camOf, caption, clearCaptions, dizHtml, sync } from './common.js';

/** Çiftin kurallara uygun tam durumu (kural motorundan). */
function truthOf(pair) {
  const st = emptyState();
  for (let i = 0; i < SLOTS.length; i++) {
    const mv = ruleNext(pair, st);
    if (!mv) break;
    st[mv.slot] = mv.label;
  }
  return st;
}

export function buildQuiz(app) {
  const { D, H } = app;
  let items = [];
  let idx = 0;
  let score = 0;
  let answered = false;
  let ui = null;
  let opts = null;
  let note = null;

  function setScene(set) {
    tw.clearScope('quiz');
    clearCaptions();
    D.setPair(set.pair[0], set.pair[1]);
    D.setSlots(true);
    D.setShow({ symbols: true, clouds: true, dipoles: false }, true);
    D.setAll(!!set.all, true);
    if (set.state) D.setup(set.state);
    else D.fillTo(set.n || 0);
    sync(app);
    if (set.hatali) {
      // bilerek yanlış etiketlenmiş çift: etiket sayısı yerine soru işareti görünür, rozetler beklemede kalır
      H.setDiz(dizHtml(D, true));
      H.lights(Object.fromEntries(RULE_KEYS.map((k) => [k, 'idle'])));
    }
  }

  /** Sıradaki etiketi kurala göre koyar (canlandırmalı). */
  function putNext() {
    const mv = D.nextMove();
    if (!mv) return;
    D.put(mv);
    tw.after(0.12, () => D.burst(mv.slot, true), 'quiz');
    sfx.play('etiket', D.count() - 1, mv.slot === 'E');
    sync(app, { blink: RULE_KEYS });
  }

  /** Yanıttan sonra doğrusu gösterilir: yanlış etiket kalkar, eksik etiket gelir, oklar ya da hidrojen bağı görünür. */
  function reveal(item) {
    const r = item.reveal;
    if (!r) return;
    const later = (sec, fn) => tw.after(sec, fn, 'quiz');
    later(0.9, () => {
      let t = 0;
      if (r.dip) {
        D.evidence(r.dip, true);
        t += 1.3;
      }
      if (r.fix) {
        // yanlış etiketler kalkar, yerlerine kurala uygun olanlar konur
        const truth = truthOf(D.pair());
        const cfg = D.config();
        const bad = SLOTS.filter((s) => cfg[s] !== null && cfg[s] !== truth[s]);
        const target = D.count();
        later(t, () => {
          for (const s of bad) D.unset(s);
          sfx.play('gerial');
          sync(app);
        });
        t += 0.8;
        for (let i = 0; i < bad.length; i++) {
          later(t, () => D.count() < target && putNext());
          t += 0.9;
        }
      }
      if (r.fill) {
        for (let i = D.count(); i < r.fill; i++) {
          later(t, putNext);
          t += 0.9;
        }
      }
      if (r.hb) {
        later(t + 0.3, () => {
          D.showHBond(true);
          sfx.play('sicra');
        });
        t += 1.2;
      }
      if (r.retreat) {
        // komşusu uzaklaşınca indüklenmiş dipol söner; yaklaşınca yeniden oluşur
        later(t, () => D.engage(false));
        later(t + 3.2, () => D.engage(true));
        t += 4.2;
      }
      if (r.note) later(t + 0.1, () => caption(app, r.note[0], r.note[1], 5));
    });
  }

  function ask() {
    answered = false;
    const it = items[idx];
    setScene(it.set);
    opts = K.options(it.opts, answer);
    note = K.callout();
    ui.head({ caption: `Soru ${idx + 1} / ${items.length}`, accessory: K.progress(idx, items.length) });
    ui.peek(K.h('p', 'pk-title', it.q), { compactOnly: true });
    ui.body(K.h('p', 'q big', it.q), opts.el, note.el);
    ui.foot();
  }

  function answer(v) {
    if (answered) return;
    answered = true;
    const it = items[idx];
    const ok = v === it.a;
    if (ok) {
      score++;
      sfx.play('dogru');
    } else {
      sfx.play('yanlis');
      opts.mark(v, 'no');
    }
    opts.mark(it.a, 'ok');
    opts.lock();
    // yanlış etiketlenmiş çiftlerde çiğnenen fikrin rozeti kırmızı yanar
    if (it.fikir) H.lights({ [it.fikir]: 'bad' }, [it.fikir]);
    note.set({ kind: ok ? 'ok' : 'no', title: ok ? 'Doğru' : `Doğru yanıt: ${it.opts[it.a]}`, text: it.why });
    const noteEl = note.el;
    requestAnimationFrame(() => noteEl.scrollIntoView({ block: 'nearest', behavior: tw.isQuick() ? 'auto' : 'smooth' }));
    reveal(it);
    const last = idx === items.length - 1;
    ui.head({ caption: `Soru ${idx + 1} / ${items.length}`, accessory: K.progress(idx + 1, items.length) });
    ui.foot(
      K.button({
        label: last ? 'Sonucu gör' : 'Sonraki soru',
        kind: 'prominent',
        id: 'c-nextq',
        on: () => {
          tw.clearScope('quiz');
          if (last) result();
          else {
            idx++;
            ask();
          }
        },
      }),
    );
    if (!ui.isSide() && ui.getDetent() === 'compact') ui.detent('medium');
  }

  function result() {
    setScene({ pair: [11, 11], n: 3 });
    D.showHBond(true, true);
    const n = items.length;
    let text = 'Öğren bölümündeki gösterimleri yeniden izle, sonra tekrar dene.';
    if (score >= Math.ceil(n * 0.85)) {
      text = 'Konuyu kavramışsın.';
      ui.celebrate();
      sfx.play('kutlama');
    } else if (score >= Math.ceil(n * 0.6)) {
      text = 'İyi gidiyorsun. Yanlış yaptığın soruların fikirlerine Öğren bölümünde bir kez daha göz at.';
    }
    const box = K.h('div', 'result');
    box.append(K.ring(score, n), K.h('h1', 'title', `${n} sorudan ${score} doğru`), K.h('p', 'lead', text));
    ui.head({ caption: 'Sonuç' });
    ui.peek(K.h('p', 'pk-title', `${n} sorudan ${score} doğru`), { compactOnly: true });
    ui.body(box);
    ui.foot(K.button({ label: 'Yeniden dene', kind: 'prominent', id: 'c-again', on: start }));
    answered = true;
  }

  const shuffle = (list) => {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  };
  function start() {
    // her türden bir soru kesin gelir; kalanlar havuzdan rastgele tamamlanır, sonra sıra karıştırılır
    const pool = shuffle(QUIZ.slice());
    const chosen = QUIZ_TYPES.map((t) => pool.find((q) => q.t === t)).filter(Boolean);
    for (const q of pool) if (chosen.length < QUIZ_LEN && !chosen.includes(q)) chosen.push(q);
    items = shuffle(chosen);
    idx = 0;
    score = 0;
    ask();
  }

  if (window.__TEST__) {
    app._quiz = (order) => {
      items = order.map((i) => QUIZ[i]);
      idx = 0;
      score = 0;
      ask();
    };
  }

  return {
    detent: 'medium',
    steps: [
      {
        title: 'Test',
        cam: camOf([0.1, 0.34, 1]),
        enter(u) {
          ui = u;
          for (const k of RULE_KEYS) H.lock(k, false);
          start();
        },
        exit() {
          tw.clearScope('quiz');
          clearCaptions();
          ui = null;
        },
        /** Yanıt verildikten sonra dokunulan taneciğin adı görünür. */
        tap(slot) {
          if (!answered || (slot !== 'L' && slot !== 'R')) return;
          const id = D.pair()[slot === 'L' ? 0 : 1];
          caption(app, slot, SPECS[id].name, 2);
        },
        update() {},
      },
    ],
  };
}
