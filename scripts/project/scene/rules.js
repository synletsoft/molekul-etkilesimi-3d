// Kural motoru: bir hamlenin fikirlere uyup uymadığını yalnızca check, sıradaki doğru hamleyi yalnızca nextMove söyler.
// Oyun, gösterimler, ipucu, otomatik adım ve sınamalar hep bu iki işlevi kullanır; kural başka hiçbir yerde yazılmaz.
// Çizimden habersizdir (sınamada tek başına da çalışır); model (pair.js) durumu tutar ve bu işlevleri dışa açar.
//
// Durum: { L, R, E } — sol taneciğin türü, sağ taneciğin türü ('iyon' | 'polar' | 'apolar') ve etkileşimin
// sınıfı (0–4); konmamış etiket null. Hamle: { slot: 'L' | 'R' | 'E', label }.
// Üç fikir:
//   tur   Tür ölçütü: tam yük taşıyan tanecik iyondur; molekül, kalıcı dipolü varsa polar, yoksa apolardır.
//   induk İndüklenme: kalıcı dipolü olmayan taneciğin dipolü geçicidir, komşusunun etkisiyle oluşur.
//   ad    Adlandırma kuralı: iyon "iyon", polar molekül "dipol", apolar molekül "indüklenmiş dipol" olarak ada girer.
import { CLASSES, TYPES, typeOf } from '../data/particles.js';

export const SLOTS = ['L', 'R', 'E'];
export const emptyState = () => ({ L: null, R: null, E: null });
export const countOf = (st) => SLOTS.reduce((n, s) => n + (st[s] !== null ? 1 : 0), 0);

/** Taneciğin etkileşimin adına kattığı parça: 'iyon' | 'dipol' | 'induk'. */
const partOf = (id) => TYPES[typeOf(id)].part;

/** İki parçadan oluşan adın sınıfı (0–4); iki iyon arasındaki çekim bu sınıflandırmanın dışındadır: null. */
export function classOfParts(p, q) {
  const k = CLASSES.findIndex((c) => (c.parts[0] === p && c.parts[1] === q) || (c.parts[0] === q && c.parts[1] === p));
  return k < 0 ? null : k;
}
/** İki taneciğin türünden etkileşimin sınıfı. */
export const classOf = (a, b) => classOfParts(partOf(a), partOf(b));

/**
 * Seçilen adın iki parçasını taneciklere en çok eşleşme verecek biçimde dağıtır.
 * Dönen: [{ side, id, truth, claim }] — yalnızca yanlış düşen parçalar.
 */
function misnamed(pair, k) {
  const truth = [partOf(pair[0]), partOf(pair[1])];
  const [p, q] = CLASSES[k].parts;
  const orders = [
    [p, q],
    [q, p],
  ];
  let best = null;
  for (const claim of orders) {
    const bad = [];
    claim.forEach((c, i) => {
      if (c !== truth[i]) bad.push({ side: i === 0 ? 'L' : 'R', id: pair[i], truth: truth[i], claim: c });
    });
    if (!best || bad.length < best.length) best = bad;
  }
  return best;
}

/** Yanlış düşen bir parçanın çiğnediği fikir: kalıcı dipol ile indüklenmiş dipolün karıştırılması → induk; öteki → ad. */
const ideaOfPart = (b) => ((b.truth === 'induk' && b.claim === 'dipol') || (b.truth === 'dipol' && b.claim === 'induk') ? 'induk' : 'ad');

/**
 * Hamle fikirlere uyuyor mu?
 *   { ok: true }                         uyuyor
 *   { full: true }                       bu yuvada zaten etiket var
 *   { wait: true }                       etkileşimin adı, iki tür de belirlenmeden konamaz (hamle sayılmaz)
 *   { viol: [fikir…], slot, … }          aykırı; tür etiketinde { id, truth, claim }, adda { bad: [{ side, id, truth, claim }] }
 */
export function check(pair, st, mv) {
  if (!mv || !SLOTS.includes(mv.slot)) return { wait: true };
  if (st[mv.slot] !== null) return { full: true };
  if (mv.slot !== 'E') {
    const id = pair[mv.slot === 'L' ? 0 : 1];
    const truth = typeOf(id);
    if (!TYPES[mv.label]) return { wait: true };
    if (mv.label === truth) return { ok: true };
    return { viol: ['tur'], slot: mv.slot, id, truth, claim: mv.label };
  }
  if (st.L === null || st.R === null) return { wait: true };
  if (!CLASSES[mv.label]) return { wait: true };
  const bad = misnamed(pair, mv.label);
  if (!bad.length) return { ok: true };
  const viol = [];
  for (const b of bad) {
    const idea = ideaOfPart(b);
    b.idea = idea;
    if (!viol.includes(idea)) viol.push(idea);
  }
  // rozetlerin sırası: tur, induk, ad
  viol.sort((x, y) => ['tur', 'induk', 'ad'].indexOf(x) - ['tur', 'induk', 'ad'].indexOf(y));
  return { viol, slot: 'E', bad };
}

/** Kurallara uygun sıradaki hamle: önce sol tür, sonra sağ tür, sonra etkileşimin adı. Çift tamamsa null. */
export function nextMove(pair, st) {
  if (st.L === null) return { slot: 'L', label: typeOf(pair[0]) };
  if (st.R === null) return { slot: 'R', label: typeOf(pair[1]) };
  if (st.E === null) {
    const k = classOf(pair[0], pair[1]);
    return k === null ? null : { slot: 'E', label: k };
  }
  return null;
}

/** Kurallara göre çiftin tam çözümü: sıradaki doğru hamleler art arda uygulanır. Dönen: { L, R, E }. */
export function solve(pair) {
  const st = emptyState();
  for (let mv = nextMove(pair, st); mv; mv = nextMove(pair, st)) st[mv.slot] = mv.label;
  return st;
}
