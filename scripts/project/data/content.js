// Türkçe metinler. İçerik, Türkiye Yüzyılı Maarif Modeli 9. sınıf kimya programının 2. teması "Çeşitlilik" ile
// uyumludur (KİM.9.2.7: moleküller arası etkileşimleri sınıflandırabilme; ön koşul KİM.9.2.5: molekülleri polar ya da
// apolar olarak sınıflandırabilme). Öğrenci önce örüntüyü bulur, sonra genellemeye ve fikrin adına ulaşır.
import { CLASSES, SPECS, TYPES, WHY, chargeText, classTitle, formulaHtml, hbondOf, nounHtml, typeOf } from './particles.js';

export const SECTIONS = [
  { id: 'ogren', short: 'Öğren' },
  { id: 'uygula', short: 'Uygula' },
  { id: 'test', short: 'Test' },
];

/** Üç fikir: kural motorunun denetlediği kurallar, rozetler ve karnenin satırları. */
export const RULE_KEYS = ['tur', 'induk', 'ad'];

export const RULES = {
  tur: {
    ad: 'Tür ölçütü',
    kisa_ad: 'Tür',
    tanim: 'Tam yük taşıyan tanecik iyondur. Molekülde bağ dipolleri birbirini götürmüyorsa molekül polar, götürüyorsa apolardır.',
  },
  induk: {
    ad: 'İndüklenme',
    kisa_ad: 'İndüklenme',
    tanim: 'Kalıcı dipolü olmayan tanecikte komşunun yükü ya da dipolü geçici bir dipol oluşturur. İki apolar tanecikte bunu elektronların anlık kayması başlatır.',
  },
  ad: {
    ad: 'Adlandırma kuralı',
    kisa_ad: 'Ad',
    tanim: 'Etkileşim, iki taneciğin türüyle adlandırılır: iyon “iyon”, polar molekül “dipol”, apolar molekül “indüklenmiş dipol” olarak ada girer.',
  },
};

/** Henüz keşfedilmemiş bir fikrin rozetine dokununca görünen not. */
export const RULE_LOCKED = 'Bu fikri Öğren bölümünde kendin bulacaksın.';

/** Öğren bölümünün açılış adımı. */
export const HERO = {
  title: 'Tanecikler birbirini neden çeker?',
  text:
    '<p>Su damlası dağılmadan durur, tuz suda çözünür, kertenkele cama tutunur. Hepsinin ardında tanecikler arasındaki zayıf çekimler vardır.</p>' +
    '<p>Beş kısa adımda üç fikri kendin bul; sonra 13 tanecik çiftini türüne ve etkileşimine göre sınıflandır.</p>',
  action: 'Başla',
  foot: 'Sahneyi sürükleyerek döndürebilir, iki parmakla ya da fare tekerleğiyle yakınlaştırabilirsin. Bir taneciği tutup sürüklersen yalnızca o döner.',
};

/** Görünüm seçenekleri: Astra taneciklerinin açılıp kapanan katmanları. */
export const VIEWS = {
  baslik: 'Görünüm',
  symbols: 'Atom simgeleri',
  clouds: 'Yük bulutu',
  dipoles: 'Dipol okları',
};

/** Menü, başlıklar ve Hakkında sayfası. */
export const UI = {
  devam: 'Devam',
  oyna: 'Uygula’ya geç',
  gorunum: { acik: 'Açık görünüme geç', koyu: 'Koyu görünüme geç' },
  menu: {
    bastan: 'Baştan başla',
    ses: 'Ses',
    tam: 'Tam ekran',
    tamCik: 'Tam ekrandan çık',
    paylas: 'Paylaş',
    hakkinda: 'Hakkında',
  },
  paylasim: 'İki tanecik arasındaki etkileşimi türlerinden bul: moleküller arası etkileşim 3B oyunu.',
  hakkinda: {
    title: 'Moleküller Arası Etkileşim',
    lead: 'İki tanecik arasındaki etkileşimi tanecik türlerinden sınıflandırmak için üç boyutlu tanecik çifti.',
    program: 'Türkiye Yüzyılı Maarif Modeli, 9. sınıf kimya, 2. tema: Çeşitlilik',
    items: [
      ['KİM.9.2.7', 'Moleküller arası etkileşimleri sınıflandırabilme.'],
      ['KİM.9.2.5', 'Molekülleri polar ya da apolar olarak sınıflandırabilme.'],
    ],
    kavramlar: 'Polar molekül, apolar molekül, dipol, indüklenmiş dipol, dipol-dipol etkileşimi, London kuvveti, hidrojen bağı, van der Waals etkileşimi.',
    model: 'Modeller öğretim amaçlıdır: atom büyüklükleri ve bağ uzunlukları ölçekli değildir. Yük bulutu kısmi yüklerin yerini gösterir; bir hesap sonucu değildir.',
  },
};

/** Tür tablosu: iki taneciğin türü (satır ve sütun) etkileşimin adını verir. */
export const TABLE = {
  baslik: 'Tür tablosu',
  not: 'Satır ve sütun iki taneciğin türüdür; kutu, etkileşimin adını verir.',
  iyonik: 'İyonik bağ',
  iyonikNot: 'güçlü etkileşim',
  london: 'London kuvveti',
  /** Çift listesinin başlığı: sınıfın adı ve çift sayısı. */
  ciftler: (ad, n) => `${ad} <span>${n} çift</span>`,
};

/** Keşif adımları: her biri bir gösterim, bir soru ve ulaşılan genelleme içerir. */
export const DISCOVER = {
  bulut: {
    title: 'Yük bulutu',
    text:
      '<p>Her taneciğin çevresinde bir yük bulutu var: kırmızı bölgede elektronlar daha yoğun, mavi bölgede daha seyrek.</p>' +
      '<p>İki hidrojen klorür molekülü birbirine yaklaşıyor. Hangi renkli uçların karşı karşıya geldiğine dikkat et.</p>',
    q: 'Moleküller birbirine hangi uçlarıyla yaklaşıyor?',
    opts: ['Aynı renkli uçlar karşı karşıya geliyor', 'Kırmızı uç, mavi uçla karşı karşıya geliyor', 'Uçların rengi yaklaşmayı etkilemiyor'],
    a: 1,
    ok: {
      title: 'Genellemen doğru',
      text: 'Kırmızı uç kısmi eksi (δ−), mavi uç kısmi artı (δ+) yüklüdür ve zıt yükler birbirini çeker. Tanecikler arasındaki bu çekime <b>moleküller arası etkileşim</b> denir.',
    },
    no: { title: 'Bir daha bak', text: 'Aynı renkli uçlar karşılaşınca moleküller birbirinden uzaklaşıyor. Hangi renkler yan yana gelince yaklaşıyorlar?' },
  },
  tur: {
    title: 'Polar mı, apolar mı?',
    text:
      '<p>Dört molekül ikişer ikişer geliyor. Hepsinde bağlar polar: oklar, elektronları daha çok çeken atomu gösteriyor.</p>' +
      '<p>Okların birbirini götürüp götürmediğine ve bulutun rengine bak.</p>',
    q: 'Bağları polar olduğu hâlde bazı moleküllerin bulutu neden tek renk?',
    opts: ['O moleküllerde yalnızca iki tür atom bulunduğu için', 'O moleküllerde bağlar aslında apolar olduğu için', 'O moleküllerde bağ dipolleri birbirini götürdüğü için'],
    a: 2,
    ok: {
      title: 'Genellemen doğru',
      text: 'Bağ dipolleri birbirini götürmüyorsa molekül <b>polar</b>, götürüyorsa <b>apolar</b>dır; tam yük taşıyan tanecik ise <b>iyon</b>dur. Bu ayrıma <b>tür ölçütü</b> diyeceğiz.',
    },
    no: { title: 'Oklara bak', text: 'Karbondioksitte iki ok da oksijene doğru: bağlar polar. Oklar aynı doğru üzerinde ve zıt yönlü; toplamları ne olur?' },
  },
  induk: {
    title: 'Kayan bulut',
    text:
      '<p>Metanın bulutu tek renk: kalıcı dipolü yok. Yanına önce bir sodyum iyonu, sonra bir hidrojen klorür molekülü yaklaşıyor.</p>' +
      '<p>Komşusu yaklaşınca ve uzaklaşınca metanın bulutuna ne olduğuna bak.</p>',
    q: 'Şimdi iki metan molekülünü yan yana düşün: yük de yok, kalıcı dipol de. Sence ne olur?',
    opts: [
      'Elektronların anlık kayması birinde geçici dipol, o da komşusunda dipol oluşturur',
      'Çekecek yük ve dipol bulunmadığı için moleküller birbirini hiç çekmez',
      'Biri ötekinden elektron alır; ikisi de iyona dönüşür ve birbirini çeker',
    ],
    a: 0,
    ok: {
      title: 'Doğru tahmin',
      text: 'Komşunun yükü ya da dipolü apolar taneciğin elektron bulutunu kaydırır; buna <b>indüklenme</b>, oluşan geçici dipole <b>indüklenmiş dipol</b> denir. İki apolar tanecikte bunu elektronların anlık kayması başlatır: <b>London kuvveti</b>.',
    },
    no: {
      title: 'Model başka söylüyor',
      text: 'İki metan molekülü de birbirini çekiyor: elektronların anlık kayması birinde geçici dipol oluşturuyor, o da komşusunda dipol oluşturuyor. Buna <b>indüklenme</b>, oluşan geçici dipole <b>indüklenmiş dipol</b>, bu çekime <b>London kuvveti</b> denir.',
    },
    after: 'London kuvveti bütün tanecikler arasında vardır; apolar tanecikler arasındaki tek etkileşim odur.',
  },
  ad: {
    title: 'Adı ne koyar?',
    text:
      '<p>Beş çift art arda geliyor. Her taneciğin altında türü, çiftin üstünde etkileşimin adı beliriyor.</p>' +
      '<p>Adın iki parçasını, alttaki iki türle karşılaştır.</p>',
    q: 'Etkileşimin adını ne belirliyor?',
    opts: [
      'Taneciklerin büyüklüğü: büyük taneciğin türü adın başına yazılır',
      'Taneciklerdeki atom sayısı: atomu çok olan tanecik “indüklenmiş dipol” olur',
      'İki taneciğin türü: iyon “iyon”, polar “dipol”, apolar “indüklenmiş dipol” olur',
    ],
    a: 2,
    ok: {
      title: 'Genellemen doğru',
      text: 'Her tanecik, türüne göre ada bir parça katar: iyon “iyon”, polar molekül “dipol”, apolar molekül “indüklenmiş dipol”. Bu genellemeye <b>adlandırma kuralı</b> diyeceğiz.',
    },
    no: { title: 'Etiketleri karşılaştır', text: 'Küçük, üç atomlu moleküller de büyük, beş atomlu moleküller de aynı adı alıyor. Her taneciğin altındaki türe ve adın parçalarına bak.' },
  },
  hbag: {
    title: 'Özel bir durum',
    text:
      '<p>Hidrojen sülfür ve su: ikisi de açısal, ikisi de polar. Adlandırma kuralına göre iki çiftte de etkileşim dipol – dipol.</p>' +
      '<p>Ama hidrojen sülfür −60 °C’ta, su 100 °C’ta kaynar. Moleküllerin birbirine bakan atomlarına dikkat et.</p>',
    q: 'Su molekülleri birbirini neden çok daha sıkı tutar?',
    opts: [
      'Suda hidrojen oksijene bağlıdır; komşu molekülün oksijeniyle daha güçlü bir etkileşim kurar',
      'Su molekülü hidrojen sülfürden daha ağırdır; ağır moleküller birbirini daha sıkı tutar',
      'Su molekülleri arasında iyonik bağ vardır; iyonik bağ dipol – dipol etkileşiminden güçlüdür',
    ],
    a: 0,
    ok: {
      title: 'Doğru tahmin',
      text: 'Hidrojen atomu F, O ya da N atomuna bağlıysa, komşu molekülün F, O ya da N atomuyla dipol – dipol etkileşiminden daha güçlü bir etkileşim kurar. Bu etkileşimin ayrı bir adı vardır: <b>hidrojen bağı</b>.',
    },
    no: {
      title: 'Veri başka söylüyor',
      text: 'Su molekülü hidrojen sülfürden daha hafiftir ve suda iyon yoktur. Fark, hidrojenin oksijene bağlı olmasından gelir: komşu molekülün oksijeniyle daha güçlü, ayrı adı olan bir etkileşim kurar: <b>hidrojen bağı</b>.',
    },
    after: 'Hidrojen florür ve amonyak molekülleri arasında da hidrojen bağı kurulur.',
  },
  ozet: {
    title: 'Özet',
    text: '<p>Üç fikir birlikte, iki tanecik arasındaki etkileşimi sınıflandırmaya yeter. Kurala uyan her etikette üç rozet de yeşil yanar.</p>',
    card: {
      fikir: {
        title: 'Fikirler',
        items: [
          '<b>Tür ölçütü:</b> tam yük taşıyan tanecik iyondur; molekülde bağ dipolleri birbirini götürmüyorsa molekül polar, götürüyorsa apolardır.',
          '<b>İndüklenme:</b> kalıcı dipolü olmayan tanecikte komşunun yükü ya da dipolü geçici bir dipol oluşturur; iki apolar tanecikte bunu elektronların anlık kayması başlatır.',
          '<b>Adlandırma kuralı:</b> iyon “iyon”, polar molekül “dipol”, apolar molekül “indüklenmiş dipol” olarak etkileşimin adına girer.',
        ],
      },
      yazim: {
        title: 'Yazım',
        lead: 'Molekül içindeki bağ düz çizgiyle, tanecikler arasındaki etkileşim noktalı çizgiyle gösterilir.',
        items: [
          '<b class="nw">H–Cl ··· H–Cl:</b> iki hidrojen klorür molekülü arasındaki dipol – dipol etkileşimi.',
          '<b>δ+ ve δ−:</b> kısmi artı ve kısmi eksi yük. Polar molekülde kalıcıdır, indüklenmiş dipolde geçicidir.',
          '<b>Na<sup>+</sup>, Cl<sup>−</sup>:</b> iyonun taşıdığı tam yük, formülün üst simgesinde yazar.',
        ],
      },
      kavram: {
        title: 'Kavramlar',
        items: [
          '<b>Dipol:</b> bir ucu kısmi artı, öteki ucu kısmi eksi yüklü tanecik.',
          '<b>London kuvveti:</b> indüklenmiş dipol – indüklenmiş dipol etkileşimi. Bütün tanecikler arasında vardır; apolar moleküller ve soy gaz atomları arasındaki tek etkileşimdir.',
          '<b>Hidrojen bağı:</b> hidrojeni F, O ya da N atomuna bağlı olan moleküller arasındaki güçlü etkileşim.',
          '<b>Van der Waals etkileşimleri:</b> London kuvveti, dipol – dipol ve dipol – indüklenmiş dipol etkileşimlerinin ortak adı.',
        ],
      },
    },
  },
};

// ---------- oyun iletileri ----------
const f = formulaHtml;
const tirnak = (s) => `“${s}”`;
const PART_AD = { iyon: 'iyon', dipol: 'dipol', induk: 'indüklenmiş dipol' };
const yuklu = (id) => `${chargeText(id)} yüklü`;

/** Tür etiketi yanlış konduğunda: somut neden ve taneciğin gerçek türü. */
function turNedeni(res) {
  const { id, truth, claim } = res;
  if (truth === 'iyon') return `${f(id)} tam yük taşır (${chargeText(id)}). Tam yük taşıyan tanecik iyondur.`;
  if (claim === 'iyon') return `${f(id)} molekülünün toplam yükü sıfırdır; tam yük taşımaz. ${truth === 'polar' ? 'Kalıcı dipolü olan polar bir moleküldür.' : 'Yük dağılımı dengeli, apolar bir moleküldür.'}`;
  return `${WHY[id]} ${truth === 'polar' ? 'Kalıcı dipolü var: polar molekül.' : 'Kalıcı dipolü yok: apolar molekül.'}`;
}
/** Etkileşimin adında yanlış düşen parça: hangi tanecik, neden, ada nasıl girmeli. */
function parcaNedeni(b) {
  const ad = tirnak(PART_AD[b.truth]);
  if (b.truth === 'induk' && b.claim === 'dipol') return `${nounHtml(b.id)} apolardır; kalıcı dipolü yoktur. Dipolü komşusunun etkisiyle oluşur: ada ${ad} olarak girer.`;
  if (b.truth === 'dipol' && b.claim === 'induk') return `${nounHtml(b.id)} polardır; dipolü kalıcıdır, indüklenmesi gerekmez. Ada ${ad} olarak girer.`;
  if (b.truth === 'iyon') return `${f(b.id)} bir iyondur; ada ${ad} olarak girer.`;
  return `${nounHtml(b.id)} iyon değildir; ${TYPES[typeOf(b.id)].kucuk} ada ${ad} olarak girer.`;
}
const IDEA_AYKIRI = { tur: 'Tür ölçütüne', induk: 'İndüklenmeye', ad: 'Adlandırma kuralına' };

/** Etkileşimin adı doğru konduğunda: bu çiftte çekimin nasıl kurulduğu. */
function adNedeni(pair) {
  const [a, b] = pair;
  const t = [typeOf(a), typeOf(b)];
  const of = (tur) => pair[t.indexOf(tur)];
  if (t[0] === 'polar' && t[1] === 'polar') return 'İkisi de polar. Birinin kısmi eksi yüklü ucu, ötekinin kısmi artı yüklü ucunu çeker.';
  if (t.includes('iyon') && t.includes('polar')) {
    const i = of('iyon');
    const arti = SPECS[i].atoms[0].q > 0;
    return `${f(i)} iyonu ${arti ? 'artı' : 'eksi'} yüklüdür; ${nounHtml(of('polar'))}nün kısmi ${arti ? 'eksi' : 'artı'} yüklü ucunu çeker.`;
  }
  if (t.includes('polar') && t.includes('apolar')) return `${nounHtml(of('polar'))}nün dipolü, apolar ${nounHtml(of('apolar'))}nün elektron bulutunu kaydırır; geçici bir dipol oluşur.`;
  if (t.includes('iyon') && t.includes('apolar')) return `${f(of('iyon'))} iyonunun yükü, apolar ${nounHtml(of('apolar'))}nün elektron bulutunu kaydırır; geçici bir dipol oluşur.`;
  return 'İkisi de apolar. Elektronların anlık kayması birinde geçici dipol oluşturur; o da komşusunda dipol oluşturur: London kuvveti.';
}
/** Bazı çiftlerde genel açıklamanın yerine geçen özel not (anlamlı duraklar). */
const OZEL = {
  '11-10': 'Su, kısmi eksi yüklü oksijen ucunu artı yüklü iyona çevirir. Yemek tuzu suda çözünürken iyonları su molekülleri böyle sarar.',
  '11-6': 'Su bu kez kısmi artı yüklü hidrojen ucunu çevirir: klorür iyonu eksi yüklüdür.',
  '3-3': 'Bağlar polar, molekül apolar. İki apolar molekül arasında yalnızca London kuvveti vardır.',
};

/** Oyun iletileri. kind: 'ok' | 'no' | 'info'. Başlık kısa durur; açıklama panelde ve uyarıda görünür. */
export const PLAY = {
  basla: { kind: 'info', title: 'Bir tür etiketini taneciğe sürükle', text: 'İstersen etiketi seçip taneciğe dokun. Önce iki taneciğin türünü, sonra etkileşimin adını belirle.' },
  secildi: (slot, label) =>
    slot === 'E'
      ? { kind: 'info', title: `${tirnak(classTitle(label))} seçildi`, text: 'Şimdi çifte dokun.' }
      : { kind: 'info', title: `${tirnak(TYPES[label].ad)} seçildi`, text: 'Şimdi bir taneciğe dokun.' },
  dogru: (mv, pair) => {
    if (mv.slot === 'E') return { kind: 'ok', title: `${classTitle(mv.label)} etkileşimi`, text: OZEL[`${pair[0]}-${pair[1]}`] || adNedeni(pair) };
    const id = pair[mv.slot === 'L' ? 0 : 1];
    return { kind: 'ok', title: `${f(id)}: ${TYPES[mv.label].kucuk}`, text: WHY[id] };
  },
  aykiri: (res) => {
    if (res.slot !== 'E') return { kind: 'no', title: 'Tür ölçütüne aykırı', text: turNedeni(res) };
    const title = res.viol.length > 1 ? 'İndüklenmeye ve adlandırma kuralına aykırı' : `${IDEA_AYKIRI[res.viol[0]]} aykırı`;
    return { kind: 'no', title, text: res.bad.map(parcaNedeni).join(' ') };
  },
  dolu: { kind: 'info', title: 'Bu yuvada etiket var', text: 'Boş kalan yuvaya geç ya da − ile son etiketi geri al.' },
  once: { kind: 'info', title: 'Önce türler', text: 'Etkileşimin adı, iki taneciğin türü belirlenince konur.' },
  adSirasi: { kind: 'info', title: 'Şimdi etkileşimin adı', text: 'İki türü belirledin. Raftan etkileşimin adını seç ve çifte koy.' },
  hbag: (atom) => ({
    kind: 'info',
    title: 'Özel durum: hidrojen bağı',
    text: `Hidrojen, ${atom} atomuna bağlı. Komşu molekülün ${atom} atomuyla, dipol – dipol etkileşiminden daha güçlü ve ayrı adı olan bir etkileşim kurar.`,
  }),
  geri: (n) => (n ? { kind: 'info', title: 'Son etiket geri alındı', text: `Bu çiftte ${n} etiket yerinde.` } : { kind: 'info', title: 'Çift boş', text: 'İlk tür etiketini bir taneciğe koy.' }),
  onceki: (i) => ({ kind: 'info', title: `${i + 1}. çifte dönüldü`, text: 'Bu çiftin etiketleri yerinde. − ile son etiketi geri alabilirsin.' }),
  git: (pair, k) => ({ kind: 'info', title: 'Örnek çift', text: `Sahnede ${f(pair[0])} ve ${f(pair[1])} var: ${CLASSES[k].ad} etkileşimi.` }),
  yeni: (i) => ({ kind: 'info', title: `${i + 1}. çift`, text: 'Önce iki taneciğin türünü belirle.' }),
  surdur: { kind: 'info', title: 'Kaldığın yerden sürdür', text: 'Sıradaki etiketi yuvasına koy.' },
  bilgi: (id) => {
    const s = SPECS[id];
    const aci = s.angle ? `, bağ açısı ${s.angle.toLocaleString('tr-TR')}°` : '';
    return { kind: 'info', title: `${s.name} (${f(id)})`, text: typeOf(id) === 'iyon' ? `Tek atomlu, ${yuklu(id)} iyon.` : `${s.geometry}${aci}.` };
  },
  ipucu: { kind: 'info', title: 'İpucu', text: 'Rafta çerçevesi parlayan etiket, sıradaki hamle.' },
  hedef: { kind: 'info', title: 'İpucu', text: 'Çerçevesi parlayan yuva, etiketin konacağı yer.' },
  bitti: (n) => ({ kind: 'ok', title: `${n} çifti sınıflandırdın`, text: 'Her çiftte iki taneciğin türünü ve etkileşimin adını kurallara uygun belirledin.' }),
  bos: 'İlk etiketle birlikte sınıflandırma başlar.',
  tablo: 'Bir kutuya dokun: o sınıfın çiftleri listelenir. Listeden seçtiğin çift sahneye gelir.',
  klavye: 'Klavye: rafta ok tuşlarıyla etiket seç; Enter ile seçilen etiketi sıradaki boş yuvaya koy.',
  sonraki: 'Sıradaki çift',
  yeniSet: (n) => `Yeni çiftler (${n}. set)`,
  cift: (i, n) => `${i + 1}. çift / ${n}`,
};

/** Bir çiftte hidrojen bağı kurulabiliyorsa bağı kuran atomun simgesi. */
export const hbAtom = (pair) => hbondOf(pair[0], pair[1]);

/**
 * Test soruları. set: soru sorulurken çiftin durumu; reveal: yanıttan sonra canlandırılan durum.
 * set.pair: [sol, sağ] tanecik (kaynak oyundaki çiftlerden); set.n: kurallara uygun ilk n etiket;
 * set.state: verilen etiketler (bilerek yanlış kurulmuş çift); set.all: bulutlar etiketsiz de görünür.
 * reveal.fix: yanlış etiket kaldırılır, doğrusu konur; fill: n etikete tamamlanır; hb: hidrojen bağı vurgulanır;
 * retreat: tanecikler uzaklaşır; dip: verilen taneciğin dipol okları; note: [yuva, metin].
 * fikir: yanıtla birlikte kırmızı yanan rozet (bilerek yanlış kurulmuş çiftlerde).
 * t: sorunun türü (tanı, tahmin, uygulama, gösterim dönüştürme, aktarım); her testte beş türün hepsi sorulur.
 */
export const QUIZ = [
  // tanı: her fikir için bir tane
  {
    t: 'tani',
    q: 'Bu çiftte bir tür etiketi yanlış. Çift hangi fikre aykırı?',
    opts: ['Tür ölçütü', 'İndüklenme', 'Adlandırma kuralı'],
    a: 0,
    why: 'Karbondioksit doğrusaldır; iki C=O bağının dipolleri birbirini götürür. Kalıcı dipolü yoktur: apolar bir moleküldür.',
    set: { pair: [14, 3], state: { L: 'polar', R: 'polar' }, hatali: true },
    fikir: 'tur',
    reveal: { dip: 'R', fix: true },
  },
  {
    t: 'tani',
    q: 'Tür etiketleri doğru, ama etkileşimin adı yanlış. Doğru ad hangisi?',
    opts: ['İyon – dipol', 'Dipol – indüklenmiş dipol', 'İndüklenmiş dipol – indüklenmiş dipol'],
    a: 1,
    why: 'Metan apolardır; kalıcı dipolü yoktur. Suyun dipolü onda geçici bir dipol oluşturur: metan ada “indüklenmiş dipol” olarak girer.',
    set: { pair: [11, 2], state: { L: 'polar', R: 'apolar', E: 0 }, hatali: true },
    fikir: 'induk',
    reveal: { fix: true },
  },
  {
    t: 'tani',
    q: 'Bu çiftte hangi etiket yanlış?',
    opts: ['Soldaki tür etiketi', 'Sağdaki tür etiketi', 'Etkileşimin adı'],
    a: 2,
    why: 'Sodyum tam yük taşıyan bir iyondur ve ada “iyon” olarak girer. Doğru ad iyon – dipol olur.',
    set: { pair: [11, 10], state: { L: 'polar', R: 'iyon', E: 0 }, hatali: true },
    fikir: 'ad',
    reveal: { fix: true },
  },
  // tahmin
  {
    t: 'tahmin',
    q: 'Klorür iyonu eksi yüklü. Su molekülü ona hangi ucunu çevirir?',
    opts: ['Kısmi artı yüklü hidrojen ucunu', 'Kısmi eksi yüklü oksijen ucunu', 'Hangi ucunu çevirdiği fark etmez'],
    a: 0,
    why: 'Zıt yükler birbirini çeker. Eksi yüklü iyona, suyun kısmi artı yüklü hidrojen ucu döner.',
    set: { pair: [11, 6], n: 2 },
    reveal: { fill: 3 },
  },
  {
    t: 'tahmin',
    q: 'Sodyum iyonu metanın bulutunu kutuplamış. İyon uzaklaşırsa metanın bulutu nasıl görünür?',
    opts: ['Kırmızı ve mavi uçları olduğu gibi kalır', 'Yeniden tek renge döner', 'Tamamı maviye döner'],
    a: 1,
    why: 'Metanın dipolü indüklenmiştir, yani geçicidir. Onu oluşturan iyon uzaklaşınca yük dağılımı yeniden dengelenir.',
    set: { pair: [2, 10], n: 3 },
    reveal: { retreat: true },
  },
  // uygulama
  {
    t: 'uygulama',
    q: 'Sahnedeki iki hidrojen florür molekülü, türlerine göre dipol – dipol etkileşimiyle bir arada. Bu çifti bir hidrojen klorür çiftinden ayıran nedir?',
    opts: [
      'Hidrojen flora bağlı olduğu için aralarında hidrojen bağı kurulur',
      'Hidrojen florür apolar olduğu için aralarında yalnızca London kuvveti vardır',
      'Flor bir iyon olduğu için etkileşim iyon – dipol olur',
    ],
    a: 0,
    why: 'Hidrojen atomu F, O ya da N atomuna bağlıysa komşu molekülle hidrojen bağı kurar. Klor bu atomlardan biri değildir.',
    set: { pair: [15, 15], n: 3 },
    reveal: { hb: true },
  },
  {
    t: 'uygulama',
    q: 'Karbondioksitin bağları polar. Sahnedeki iki karbondioksit molekülü arasındaki etkileşim hangisidir?',
    opts: ['Dipol – dipol', 'Dipol – indüklenmiş dipol', 'İndüklenmiş dipol – indüklenmiş dipol'],
    a: 2,
    why: 'Bağlar polar olsa da molekül doğrusaldır ve bağ dipolleri birbirini götürür. İki apolar molekül arasında London kuvveti vardır.',
    set: { pair: [3, 3], n: 2 },
    reveal: { dip: 'L', fill: 3 },
  },
  // gösterim dönüştürme
  {
    t: 'gosterim',
    q: 'Bulutlara bak: soldaki iki renkli, sağdaki tek renk. Bu çift tür tablosunda hangi kutuya düşer?',
    opts: ['Polar molekül ile polar molekül', 'Polar molekül ile apolar molekül', 'Apolar molekül ile apolar molekül'],
    a: 1,
    why: 'İki renkli bulut kalıcı dipolü, tek renkli bulut dengeli yük dağılımını gösterir. Etkileşim dipol – indüklenmiş dipol olur.',
    set: { pair: [16, 3], n: 0, all: true },
    reveal: { fill: 3 },
  },
  {
    t: 'gosterim',
    q: 'Sahnedeki çift <span class="nw">“H–Cl ··· H–Cl”</span> biçiminde yazılır. Noktalar neyi gösterir?',
    opts: ['Hidrojen ile klor arasındaki kovalent bağı', 'İki molekül arasındaki etkileşimi', 'Bir molekülden ötekine geçen elektronları'],
    a: 1,
    why: 'Düz çizgi molekül içindeki bağı, noktalı çizgi iki molekül arasındaki etkileşimi gösterir. Sahnedeki boncuk dizisi de bu etkileşimdir.',
    set: { pair: [14, 14], n: 3 },
    reveal: { note: ['E', 'Moleküller arası etkileşim'] },
  },
  // aktarım
  {
    t: 'aktarim',
    q: 'Yemek tuzu suda çözünürken su molekülleri Na<sup>+</sup> ve Cl<sup>−</sup> iyonlarını sarar. Sahnedeki çiftten yola çık: bu sarmada etkili olan etkileşim hangisidir?',
    opts: ['İyon – dipol', 'Dipol – dipol', 'İyon – indüklenmiş dipol'],
    a: 0,
    why: 'Su polar bir moleküldür; iyon ise tam yük taşır. Suyun kısmi yüklü ucu zıt yüklü iyona döner: iyon – dipol etkileşimi.',
    set: { pair: [11, 10], n: 2 },
    reveal: { fill: 3 },
  },
  {
    t: 'aktarim',
    q: 'Sahnede K<sup>+</sup> iyonu apolar bir molekülle etkileşiyor. Soy gaz atomları da apolar moleküller gibi davranır. K<sup>+</sup> iyonu ile bir argon atomu arasındaki etkileşim hangisi olur?',
    opts: ['İyon – dipol', 'İyon – indüklenmiş dipol', 'İndüklenmiş dipol – indüklenmiş dipol'],
    a: 1,
    why: 'Argon atomunun kalıcı dipolü yoktur; iyonun yükü onda geçici bir dipol oluşturur. Sahnedeki çift de aynı sınıftandır.',
    set: { pair: [0, 8], n: 2 },
    reveal: { fill: 3, note: ['L', 'Kalıcı dipolü yok: dipolü indüklenir'] },
  },
];

export const QUIZ_LEN = 8;
/** Soru türleri: her testte her türden en az bir soru bulunur. */
export const QUIZ_TYPES = ['tani', 'tahmin', 'uygulama', 'gosterim', 'aktarim'];
