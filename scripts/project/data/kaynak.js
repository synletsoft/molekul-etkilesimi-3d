// Kaynak verinin okunması: özgün 2B oyunun veri dosyası (Files/etkilesimData.json) oyunun çift tablosuna
// yerleştirilir ve yanıt anahtarı kural motoruyla karşılaştırılır.
//   - Dosya okunamaz ya da biçimi uymazsa oyun, tanecik paketindeki çift listesiyle sürer.
//   - Bir kaydın anahtarı (tur1, tur2, etkilesim) kural motorunun çözümünden farklıysa oyun kural motorunu
//     izler; tablodaki anahtar da ona göre düzeltilir (listeler ve örnekler kurallarla tutarlı kalsın diye).
// Her iki durumda da uyarı tarayıcı konsoluna yazılır.
import { SOURCE, SPECS, resetSource, setSource, typeCode } from './particles.js';
import { solve } from '../scene/rules.js';

/**
 * @param rows etkilesimData.json içeriği (kayıt listesi) ya da okunamadıysa null
 * @returns {{ kaynak: 'dosya' | 'gomulu', cift: number, uyarilar: string[] }}
 */
export function kaynagiYukle(rows) {
  const uyarilar = [];
  let kaynak = 'gomulu';
  if (rows == null) {
    uyarilar.push('Dosya okunamadı; tanecik paketindeki çift listesi kullanılıyor.');
  } else {
    const r = setSource(rows);
    let neden = r.ok ? '' : r.neden;
    if (r.ok) {
      // iki iyon arasındaki çekim beş sınıfın dışındadır; böyle bir çift oyunda adlandırılamaz
      const k = SOURCE.findIndex(([a, b]) => solve([a, b]).E === null);
      if (k >= 0) {
        neden = `${k + 1}. kayıt (${SPECS[SOURCE[k][0]].formula} – ${SPECS[SOURCE[k][1]].formula}) iki iyondan oluşuyor`;
        resetSource();
      }
    }
    if (neden) uyarilar.push(`Dosya kullanılamadı (${neden}); tanecik paketindeki çift listesi kullanılıyor.`);
    else kaynak = 'dosya';
  }
  // yanıt anahtarı ↔ kural motoru
  SOURCE.forEach((row, i) => {
    const [a, b, t1, t2, e] = row;
    const c = solve([a, b]);
    const beklenen = [typeCode(c.L), typeCode(c.R), c.E];
    if (t1 !== beklenen[0] || t2 !== beklenen[1] || e !== beklenen[2]) {
      uyarilar.push(`${i + 1}. kayıt (${SPECS[a].formula} – ${SPECS[b].formula}): anahtar [${t1}, ${t2}, ${e}], kurallara göre [${beklenen.join(', ')}]. Kurallar izleniyor.`);
      row[2] = beklenen[0];
      row[3] = beklenen[1];
      row[4] = beklenen[2];
    }
  });
  return { kaynak, cift: SOURCE.length, uyarilar };
}
