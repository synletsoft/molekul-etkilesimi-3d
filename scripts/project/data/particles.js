// Konunun verisi: 19 tanecik, üç tanecik türü, beş etkileşim sınıfı, kaynak oyunun 78 çifti ve yanıt anahtarı.
// Tanecikler (biçim, atomlar, renk ağırlıkları) ve çift listesi Astra paketindeki specs.js dosyasından gelir;
// kimlikler (0–18) özgün oyundaki tanecik numaralarıyla aynıdır. Bu dosya arayüzden ve sahneden habersizdir.
import { SPECS, PAIRS } from '../scene/astra/specs.js';

export { SPECS, PAIRS };

// ---------- tanecik türleri (sınıflandırmanın ölçütleri) ----------
/** Tür anahtarları: rafın ve tablonun sırası. */
export const TYPE_KEYS = ['iyon', 'polar', 'apolar'];
/** ad: tür etiketi; part: etkileşimin adına kattığı parça. */
export const TYPES = {
  iyon: { ad: 'İyon', kucuk: 'iyon', part: 'iyon', yuk: 'tam yük' },
  polar: { ad: 'Polar molekül', kucuk: 'polar molekül', part: 'dipol', yuk: 'kalıcı dipol' },
  apolar: { ad: 'Apolar molekül', kucuk: 'apolar molekül', part: 'induk', yuk: 'kalıcı dipolü yok' },
};
/** Etkileşim adının parçaları. */
export const PARTS = { iyon: 'iyon', dipol: 'dipol', induk: 'indüklenmiş dipol' };

const TYPE_OF_SPEC = { ion: 'iyon', polar: 'polar', apolar: 'apolar' };
/** Taneciğin türü: 'iyon' | 'polar' | 'apolar'. */
export const typeOf = (id) => TYPE_OF_SPEC[SPECS[id].type];

// ---------- etkileşim sınıfları (sıra, kaynak oyundaki yanıt kodlarıyla aynıdır: 0–4) ----------
const nb = '\u00a0– ';
export const CLASSES = [
  { parts: ['dipol', 'dipol'], ad: `dipol${nb}dipol`, kisa: 'Dipol – dipol' },
  { parts: ['iyon', 'dipol'], ad: `iyon${nb}dipol`, kisa: 'İyon – dipol' },
  { parts: ['induk', 'induk'], ad: `indüklenmiş dipol${nb}indüklenmiş dipol`, kisa: 'London kuvveti', london: true },
  { parts: ['iyon', 'induk'], ad: `iyon${nb}indüklenmiş dipol`, kisa: 'İyon – indüklenmiş dipol' },
  { parts: ['dipol', 'induk'], ad: `dipol${nb}indüklenmiş dipol`, kisa: 'Dipol – indüklenmiş dipol' },
];
export const CLASS_COUNT = CLASSES.length;
const cap = (s) => s.charAt(0).toLocaleUpperCase('tr') + s.slice(1);
/** Sınıfın adı, baş harfi büyük (etiket ve başlıklarda). */
export const classTitle = (k) => cap(CLASSES[k].ad);

// ---------- kaynak oyunun çiftleri ve yanıt anahtarı ----------
// Özgün 2B oyunun veri dosyası Construct projesindedir: Files/etkilesimData.json (78 kayıt, özgün sırasıyla).
// Oyun açılışta bu dosyayı okur (data/kaynak.js) ve SOURCE tablosunu onunla doldurur:
//   [sol tanecik, sağ tanecik, sol tür, sağ tür, etkileşim]
// Tür kodları özgün oyundaki gibidir: 0 apolar, 1 polar, 2 iyon; etkileşim kodları CLASSES sırasındadır (0–4).
// Kural motoru bu tabloyu kullanmaz; tablo, hangi çiftlerin sorulacağını ve sırasını belirler, anahtar sütunları da
// motorun sonucunu bağımsız olarak sınamaya yarar (configOf).
// Dosya okunana kadar (ve okunamazsa) tablo, tanecik paketindeki çift listesinden (specs.js, PAIRS) kurulur.
const SOURCE_TYPE = ['apolar', 'polar', 'iyon'];
const TYPE_CODE = { apolar: 0, polar: 1, iyon: 2 };
export const SOURCE = PAIRS.map(([a, b, e]) => [a, b, TYPE_CODE[typeOf(a)], TYPE_CODE[typeOf(b)], e]);
/** Kaynak çift sayısı. Setler (SETS) bu sayıya göre dizilmiştir; veri dosyası da bu kadar kayıt içermelidir. */
export const PAIR_COUNT = SOURCE.length;

/**
 * etkilesimData.json kayıtlarını SOURCE tablosuna yerleştirir.
 * Kayıt biçimi: { molekul1, molekul2, tur1, tur2, etkilesim } (hepsi tamsayı).
 * Biçim ya da kayıt sayısı uymuyorsa tablo değişmez. Dönen: { ok, neden? }.
 */
export function setSource(rows) {
  if (!Array.isArray(rows)) return { ok: false, neden: 'dosya bir kayıt listesi değil' };
  if (rows.length !== PAIR_COUNT) return { ok: false, neden: `${PAIR_COUNT} kayıt bekleniyordu, ${rows.length} kayıt var` };
  const out = [];
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i] || {};
    const v = [r.molekul1, r.molekul2, r.tur1, r.tur2, r.etkilesim];
    const ok = v.every(Number.isInteger) && v[0] >= 0 && v[0] < SPECS.length && v[1] >= 0 && v[1] < SPECS.length && v[2] >= 0 && v[2] <= 2 && v[3] >= 0 && v[3] <= 2 && v[4] >= 0 && v[4] < CLASS_COUNT;
    if (!ok) return { ok: false, neden: `${i + 1}. kayıt okunamadı` };
    out.push(v);
  }
  SOURCE.splice(0, SOURCE.length, ...out);
  return { ok: true };
}
const BUILTIN = SOURCE.map((r) => [...r]);
/** Tabloyu tanecik paketindeki çift listesine döndürür. */
export function resetSource() {
  SOURCE.splice(0, SOURCE.length, ...BUILTIN.map((r) => [...r]));
}
/** Tür adının kaynak dosyadaki kodu (0 apolar, 1 polar, 2 iyon). */
export const typeCode = (name) => TYPE_CODE[name];

/** i sıralı kaynak çiftinin tanecikleri: [sol, sağ]. */
export const pairOf = (i) => [SOURCE[i][0], SOURCE[i][1]];
/** Kaynak anahtara göre i sıralı çiftin ilk n hamleden sonraki durumu (hamle sırası: sol tür, sağ tür, ad). */
export function configOf(i, n = 3) {
  const [, , t1, t2, e] = SOURCE[i];
  return { L: n >= 1 ? SOURCE_TYPE[t1] : null, R: n >= 2 ? SOURCE_TYPE[t2] : null, E: n >= 3 ? e : null };
}
/** Kaynak anahtarda i sıralı çiftin tam yanıtı. */
export const answerOf = (i) => configOf(i, 3);
/** Verilen iki taneciğin kaynak listedeki sırası (soldaki–sağdaki ya da tersi); yoksa -1. */
export function findPair(a, b) {
  let k = SOURCE.findIndex((r) => r[0] === a && r[1] === b);
  if (k < 0) k = SOURCE.findIndex((r) => r[0] === b && r[1] === a);
  return k;
}

// ---------- dizi: 6 set × 13 çift = kaynaktaki 78 çiftin tamamı ----------
// 1. set öğretim sırasıyla elle dizildi: kalıcı dipoller, iyon ve dipol, apolar tanecik devrede, biçim tuzakları,
// en sonda hidrojen bağı. 2–6. setlerde kalan 65 çift sınıflara dengeli dağıtıldı ve karışık sıralandı.
export const SETS = [
  [28, 23, 11, 7, 32, 58, 63, 68, 44, 49, 62, 17, 0],
  [35, 4, 59, 46, 77, 34, 67, 1, 55, 19, 24, 70, 36],
  [22, 51, 39, 73, 2, 21, 66, 8, 43, 13, 52, 47, 41],
  [42, 10, 48, 75, 33, 76, 69, 5, 57, 25, 74, 60, 65],
  [12, 31, 20, 61, 16, 45, 71, 37, 15, 53, 6, 54, 14],
  [40, 64, 18, 56, 50, 27, 3, 29, 30, 72, 38, 9, 26],
];
export const SET_COUNT = SETS.length;
export const SET_LEN = SETS[0].length;
/** Bir çiftte üç hamle vardır: sol tür, sağ tür, etkileşimin adı. */
export const MOVES_PER_PAIR = 3;
export const TOTAL = SET_LEN * MOVES_PER_PAIR;

// ---------- hidrojen bağı (özel durum) ----------
// H atomu F, O ya da N atomuna bağlıysa komşu molekülün F, O ya da N atomuyla hidrojen bağı kurar.
const HB_ATOM = { 11: 'O', 15: 'F', 16: 'N' };
/** İki tanecik arasında hidrojen bağı kurulabiliyorsa bağı kuran atomun simgesi (soldaki molekül için); yoksa null. */
export const hbondOf = (a, b) => (HB_ATOM[a] && HB_ATOM[b] ? HB_ATOM[b] : null);

// ---------- yazım ----------
const SUB = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9' };
const SUP = { '⁺': '+', '⁻': '−', '²': '2', '³': '3' };
/** Formülün HTML yazımı: alt ve üst simgeler etiketle verilir (yazı tipinde her zaman bulunmayan simgeler yerine). */
export function formulaHtml(id) {
  let out = '';
  let sup = '';
  for (const ch of SPECS[id].formula) {
    if (SUB[ch]) out += `<sub>${SUB[ch]}</sub>`;
    else if (SUP[ch]) sup += SUP[ch];
    else out += ch;
  }
  return sup ? `${out}<sup>${sup}</sup>` : out;
}
/** Formülün düz yazımı (ekran okuyucu ve bildirim metinleri için). */
export const formulaText = (id) => SPECS[id].formula;
/** "H₂O molekülü", "Na⁺ iyonu": ek, formüle değil ada gelir. */
export const nounHtml = (id) => `${formulaHtml(id)} ${typeOf(id) === 'iyon' ? 'iyonu' : 'molekülü'}`;
/** İyonun yükü: "+1", "−1", "+2". */
export function chargeText(id) {
  const q = SPECS[id].atoms[0].q;
  return `${q > 0 ? '+' : '−'}${Math.abs(q)}`;
}

// ---------- polarlığın nedeni (tür etiketi doğru konduğunda ve yanlış konduğunda söylenir) ----------
/** Her tanecik için: biçim ve yük dağılımının nedeni, tek cümleyle. */
export const WHY = {
  0: 'Düzgün dörtyüzlü. Dört C–Cl bağının dipolleri birbirini götürür.',
  1: 'Düzgün dörtyüzlü. Dört C–F bağının dipolleri birbirini götürür.',
  2: 'Düzgün dörtyüzlü. Dört C–H bağının dipolleri birbirini götürür.',
  3: 'Doğrusal. İki C=O bağının dipolleri eşit ve zıt yönlüdür; birbirini götürür.',
  4: 'Doğrusal ve iki yanı aynı. Yük dağılımı dengelidir.',
  5: 'Tek atomlu; −1 yük taşır.',
  6: 'Tek atomlu; −1 yük taşır.',
  7: 'Tek atomlu; −1 yük taşır.',
  8: 'Tek atomlu; +1 yük taşır.',
  9: 'Tek atomlu; +2 yük taşır.',
  10: 'Tek atomlu; +1 yük taşır.',
  11: 'Açısal. İki O–H bağının dipolleri birbirini götürmez: O ucu kısmi eksi, H uçları kısmi artı yüklüdür.',
  12: 'Açısal. İki S–H bağının dipolleri birbirini götürmez: S ucu kısmi eksi, H uçları kısmi artı yüklüdür.',
  13: 'İki farklı atom. Elektronları Br atomu daha çok çeker: Br ucu kısmi eksi, H ucu kısmi artı yüklüdür.',
  14: 'İki farklı atom. Elektronları Cl atomu daha çok çeker: Cl ucu kısmi eksi, H ucu kısmi artı yüklüdür.',
  15: 'İki farklı atom. Elektronları F atomu daha çok çeker: F ucu kısmi eksi, H ucu kısmi artı yüklüdür.',
  16: 'Üçgen piramit. Üç N–H bağının dipolleri birbirini götürmez: N ucu kısmi eksi, H uçları kısmi artı yüklüdür.',
  17: 'Üçgen piramit. Üç P–Cl bağının dipolleri birbirini götürmez: Cl uçları kısmi eksi, P ucu kısmi artı yüklüdür.',
  18: 'Üçgen piramit. Merkez atomdaki ortaklanmamış elektron çifti yük dağılımını dengesiz kılar.',
};

// ---------- bağ dipolleri (dipol oklarının yönü ve boyu) ----------
// Pauling elektronegatiflik değerleri. Ok, elektronegatifliği yüksek olan atoma doğru çizilir;
// boyu farkla orantılıdır. Fark 0,1'in altındaysa bağ apolar sayılır ve ok çizilmez (C–S, P–H).
export const EN = { H: 2.2, C: 2.55, N: 3.04, O: 3.44, F: 3.98, P: 2.19, S: 2.58, Cl: 3.16, Br: 2.96 };
/** Molekülün bağ dipolleri: [{ from, to, k }] (atom sıraları; k: 0..1 göreli büyüklük). */
export function bondDipoles(id) {
  const s = SPECS[id];
  const out = [];
  for (const [a, b] of s.bonds) {
    const d = EN[s.atoms[b].element] - EN[s.atoms[a].element];
    if (Math.abs(d) < 0.1) continue;
    out.push(d > 0 ? { from: a, to: b, k: Math.min(1, Math.abs(d) / 1.8) } : { from: b, to: a, k: Math.min(1, Math.abs(d) / 1.8) });
  }
  return out;
}
