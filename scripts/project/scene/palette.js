// Sahnenin iki görünümü: koyu laboratuvar stüdyosu ve inci beyazı stüdyo.
// Arayüzün renkleri style.css içindedir; buradaki değerler yalnızca 3B sahneyi boyar.
// Renklerin anlamı iki görünümde de aynıdır ve özgün oyunun renk kodundan gelir:
//   - atomların renkleri Astra paketindedir (scene/astra/model.js) ve iki görünümde aynıdır;
//   - yük bulutu: kırmızı = kısmi eksi (δ−), mavi = kısmi artı (δ+), gümüş = dengeli (apolar);
//   - yeşil ve kırmızı parıltı = kural durumu, kehribar = eylem ve çekim çizgisi.
// Koyu görünümün ışıkları Astra atlasındaki ışık dengesidir (ana 1,93 · dolgu 0,52 · kenar 1,47 · ortam 0,44 · pozlama 0,92).

/** Yük bulutunun renk dizisi: artıdan (mavi) eksiye (kırmızı). Koyu görünümdeki değerler Astra paketindekilerdir. */
const RAMP_DARK = [0x457aff, 0x2ecbff, 0x65ead9, 0xffda71, 0xff554d, 0xff375c];
// açık zeminde çizgiler okunaklı kalsın diye tonlar koyu ve doygundur
const RAMP_LIGHT = [0x1f55e6, 0x0a8fd6, 0x0fa89a, 0xd89a00, 0xea3a2e, 0xd91a47];

export const PALETTES = {
  // ---------- koyu: ışık ekleyen parıltılar ----------
  dark: {
    lights: {
      hemi: [0xe6e4ff, 0x2a2740, 0.73],
      key: [0xfff1de, 1.93],
      fill: [0xa9bcff, 0.52],
      rim: [0xe6bdff, 1.47],
      env: 0.44,
      exposure: 0.92,
    },
    env: {
      light: 0,
      deep: 0x0a0a11, // fonun üstü
      haze: 0x1a1a29, // ufuk
      cool: 0x7f86ff, // ışık havuzu: çift sınıflandırılmamışken
      warm: 0xffb85c, // ışık havuzu: etkileşim kurulunca
      alert: 0xff5446,
      floor: 0x12121b,
      line: 0xb9b4ff, // zemindeki etkileşim ağı
      shade: [0.5, 0.5, 0.5], // kaidenin temas gölgesi (çarpan)
      side: { color: 0x1c1b28, roughness: 0.36, metalness: 0.5, pearl: 0 },
      top: { roughness: 0.62, metalness: 0.1, pearl: 0 },
      strip: 0xffb43b,
      stripAlert: 0xff5446,
      tex: {
        base: ['#1d1c2a', '#171621', '#101018'],
        inlay: '#ffb43b',
        ring: 'rgba(255,255,255,0.2)',
        rings: 'rgba(255,255,255,0.055)',
        text: 'rgba(255,255,255,0.46)',
      },
    },
    pair: {
      ok: 0x32d74b,
      no: 0xff453a,
      tint: 0xffb43b,
      cloud: { ramp: RAMP_DARK, silver: 0xa4e6f5, surf: [0.13, 0.064], net: [0.27, 0.14], ion: [0.11, 0.24] },
      dipole: { bond: 0xffffff, net: 0xffb43b, opacity: 0.94 },
      link: { color: 0xffc35c, hb: 0xfff0c2, opacity: 0.95 },
      blob: { color: 0x05050a, opacity: 0.5 },
      gauge: { on: 0xffb43b, off: 0x4a4862, alert: 0xff5446, offOpacity: 0.5 },
      flash: 0xffffff,
      shimmer: 0xffc46b,
    },
  },

  // ---------- açık: gölgeyle derinlik, doygun renkler ----------
  light: {
    lights: {
      hemi: [0xffffff, 0xd9d8e6, 1.0],
      key: [0xfffaf2, 2.0],
      fill: [0xdfe6ff, 0.5],
      rim: [0xffffff, 0.8],
      env: 0.7,
      exposure: 0.96,
    },
    env: {
      light: 1,
      deep: 0xd9dbe7,
      haze: 0xf3f2f1,
      cool: 0xcdd1f6,
      warm: 0xffd7a0,
      alert: 0xff9c90,
      floor: 0xf0efee,
      line: 0x8086a8,
      shade: [0.72, 0.73, 0.8],
      // sedef: ince film girişimi, eğik bakışta çok hafif renk oyunu (yalnızca yüksek ve orta kalitede)
      side: { color: 0xecebef, roughness: 0.26, metalness: 0.06, pearl: 0.85 },
      top: { roughness: 0.42, metalness: 0.02, pearl: 0.85 },
      strip: 0xf5a623,
      stripAlert: 0xff5446,
      tex: {
        base: ['#f2f1f4', '#eae9ef', '#dedee8'],
        inlay: '#f2a41f',
        ring: 'rgba(40,42,74,0.2)',
        rings: 'rgba(40,42,74,0.07)',
        text: 'rgba(40,42,74,0.62)',
      },
    },
    pair: {
      ok: 0x22b14c,
      no: 0xe5352b,
      tint: 0xf59a00,
      cloud: { ramp: RAMP_LIGHT, silver: 0x6c8496, surf: [0.13, 0.085], net: [0.3, 0.22], ion: [0.12, 0.3] },
      dipole: { bond: 0x23232b, net: 0xe08600, opacity: 0.92 },
      link: { color: 0xc27100, hb: 0x8f4c00, opacity: 0.95 },
      blob: { color: 0x3c3f66, opacity: 0.24 },
      gauge: { on: 0xf59a00, off: 0xb9bccf, alert: 0xe5352b, offOpacity: 0.6 },
      flash: 0xffffff,
      shimmer: 0xf59a00,
    },
  },
};
