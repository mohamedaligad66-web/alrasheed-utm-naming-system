/* =============================================================================
 * AL RSHEED OUD — Mock storefront data
 * متجر الرشيد للعود والعطور — بيانات المتجر التجريبي
 *
 * Curated from the real store catalog families (see ../src/catalog.js).
 * Prices/ratings are illustrative — this is a CRO prototype, not the live store.
 * Images are CSS placeholders (emoji + gradient) because the mock ships no
 * binary assets; swap `art` for real photo/video URLs on the live site.
 * ===========================================================================*/
(function () {
  'use strict';

  // Free-shipping threshold used across cart + checkout nudges.
  const FREE_SHIPPING_SAR = 300;

  // Store-wide trust facts surfaced above the fold + in the footer/checkout.
  const TRUST = {
    maroof: '1234567',                 // Maroof authentication number (demo)
    cr: '4030XXXXXX',                  // Commercial registration number (demo)
    returnWindowDays: 7,               // honest return window, stated on PDP
    reviewsTotal: 4128,
    ratingAvg: 4.8,
    whatsapp: '+966500000000',
    payments: ['mada', 'visa', 'mastercard', 'applepay', 'tabby', 'tamara'],
  };

  /* Each product:
   *  id, name(ar), family, type, price, compareAt(optional → discount),
   *  soldOut, rating, reviews, bestseller, art {emoji, from, to},
   *  hasVideo, blurb(benefit-led), variants[], crossSell[ids], qtyBreaks[]
   */
  const PRODUCTS = [
    {
      id: 'oudhindi-double',
      name: 'عود هندي دبل سوبر — معتّق',
      family: 'oudhindi', type: 'عود',
      price: 480, compareAt: 600,
      soldOut: false, rating: 4.9, reviews: 312, bestseller: true,
      art: { emoji: '🪵', from: '#3a2417', to: '#6b4423' }, hasVideo: true,
      blurb: 'دخان كثيف يدوم لساعات وأثر يعلق بالمجلس بعد انتهاء المناسبة. قِطَع مُنتقاة يدويًا، تكفي التولة الواحدة لأكثر من ١٠ جلسات. اختيار أهل الذوق للولائم والمناسبات الكبرى.',
      variants: {
        label: 'الوزن',
        options: [
          { id: 'half', label: 'نصف تولة', priceDelta: 0 },
          { id: 'one',  label: 'تولة كاملة', priceDelta: 230 },
          { id: 'three', label: '٣ تولات', priceDelta: 690, note: 'الأوفر' },
        ],
      },
      qtyBreaks: [ { qty: 2, off: 5 }, { qty: 3, off: 10 } ],
      crossSell: ['charcoal-xl', 'tongs-gold', 'mabkhara-resin'],
    },
    {
      id: 'oudhindi-super',
      name: 'عود هندي سوبر — درجة أولى',
      family: 'oudhindi', type: 'عود',
      price: 320, compareAt: 360,
      soldOut: false, rating: 4.7, reviews: 198, bestseller: true,
      art: { emoji: '🪵', from: '#4a2c19', to: '#7a4a26' }, hasVideo: true,
      blurb: 'رائحة هندية صريحة بحلاوة خفيفة، مناسبة للاستخدام اليومي وتطييب المفارش. يشتعل بسرعة على الفحم ويعطي دخانًا متوازنًا لا يخنق المجلس.',
      variants: {
        label: 'الوزن',
        options: [
          { id: 'half', label: 'نصف تولة', priceDelta: 0 },
          { id: 'one',  label: 'تولة كاملة', priceDelta: 150 },
        ],
      },
      qtyBreaks: [ { qty: 3, off: 10 } ],
      crossSell: ['charcoal-sm', 'tongs-gold', 'silica'],
    },
    {
      id: 'oud-moroccan',
      name: 'عود مغربي كمبودي محسّن',
      family: 'oudmoroccan', type: 'عود',
      price: 260,
      soldOut: false, rating: 4.6, reviews: 87, bestseller: false,
      art: { emoji: '🪵', from: '#2e2013', to: '#5c3d22' }, hasVideo: false,
      blurb: 'نفحة وردية دافئة تميل للحلاوة، الأنسب للتطيّب الشخصي والدواوين النسائية. ثبات عالٍ على الثوب وأثر راقٍ يلفت دون مبالغة.',
      variants: {
        label: 'الوزن',
        options: [
          { id: 'half', label: 'نصف تولة', priceDelta: 0 },
          { id: 'one',  label: 'تولة كاملة', priceDelta: 130 },
        ],
      },
      qtyBreaks: [ { qty: 2, off: 8 } ],
      crossSell: ['charcoal-sm', 'mabkhara-haili'],
    },
    {
      id: 'oud-natural',
      name: 'عود طبيعي كمبودي — مزرعة',
      family: 'oudnatural', type: 'عود',
      price: 540, compareAt: 560, // trivial ~4% → badge should be suppressed
      soldOut: false, rating: 4.8, reviews: 64, bestseller: false,
      art: { emoji: '🪵', from: '#332112', to: '#664420' }, hasVideo: true,
      blurb: 'عود طبيعي غير محسّن لمن يبحث عن الأصالة الكاملة. رائحة هادئة تتطور على مهل من خشبية إلى حلوة، تكفي القطعة الصغيرة لجلسة طويلة.',
      variants: {
        label: 'الوزن',
        options: [
          { id: 'half', label: 'نصف تولة', priceDelta: 0 },
          { id: 'one',  label: 'تولة كاملة', priceDelta: 260 },
        ],
      },
      crossSell: ['charcoal-xl', 'tongs-gold'],
    },
    {
      id: 'dehn-sheikh',
      name: 'دهن عود الشيخ — ربع تولة',
      family: 'dehnoud', type: 'دهن عود',
      price: 390, compareAt: 460,
      soldOut: false, rating: 4.9, reviews: 221, bestseller: true,
      art: { emoji: '🧴', from: '#4d1f0a', to: '#8a4a18' }, hasVideo: false,
      blurb: 'دهن عود صافٍ معتّق، مسحة واحدة تكفي ليوم كامل. فخامة هادئة لا تُنسى، الهدية المثالية لمن يقدّر النفائس.',
      variants: {
        label: 'الحجم',
        options: [
          { id: 'q', label: 'ربع تولة', priceDelta: 0 },
          { id: 'h', label: 'نصف تولة', priceDelta: 360 },
        ],
      },
      crossSell: ['perfume-ambar', 'giftset-royal'],
    },
    {
      id: 'dehn-malaysi',
      name: 'دهن عود ماليزي ترنقانو — ربع تولة',
      family: 'dehnoud', type: 'دهن عود',
      price: 350,
      soldOut: false, rating: 4.7, reviews: 119, bestseller: false,
      art: { emoji: '🧴', from: '#3a1808', to: '#73380f' }, hasVideo: false,
      blurb: 'دهن ماليزي بنفحة خشبية صافية وثبات لافت. يفتح هادئًا ثم يتطور لحلاوة راقية تدوم على الثوب طوال السهرة.',
      crossSell: ['perfume-ambar', 'giftset-royal'],
    },
    {
      id: 'mabkhara-resin',
      name: 'مبخرة ريزن فاخرة — أزرق سماوي',
      family: 'mabkhara', type: 'مبخرة',
      price: 145, compareAt: 190,
      soldOut: false, rating: 4.5, reviews: 73, bestseller: true,
      art: { emoji: '🏺', from: '#0e3a5c', to: '#1f6fa0' }, hasVideo: false,
      blurb: 'مبخرة ريزن أنيقة تتحمّل الحرارة وتُبرز جمال المجلس. قاعدة ثابتة وتصميم عصري يناسب الإهداء والديكور معًا.',
      crossSell: ['charcoal-sm', 'tongs-gold', 'oudhindi-super'],
    },
    {
      id: 'mabkhara-haili',
      name: 'مبخرة حائلية بقمور ألمانية — ذهبي',
      family: 'mabkhara', type: 'مبخرة',
      price: 230,
      soldOut: false, rating: 4.6, reviews: 41, bestseller: false,
      art: { emoji: '🏺', from: '#5c3d0e', to: '#b5851f' }, hasVideo: false,
      blurb: 'مبخرة حائلية بصناعة متقنة ولمسة ذهبية تليق بالمجالس الكبيرة. متينة وثقيلة بثبات يمنع الانقلاب.',
      crossSell: ['charcoal-xl', 'tongs-gold', 'oudhindi-double'],
    },
    {
      id: 'perfume-ambar',
      name: 'عطر عنبر — ٥٠ مل',
      family: 'perfume', type: 'عطر',
      price: 180, compareAt: 210,
      soldOut: false, rating: 4.7, reviews: 156, bestseller: true,
      art: { emoji: '🌫️', from: '#5e3b0e', to: '#c79a3a' }, hasVideo: false,
      blurb: 'عنبر دافئ بقاعدة مسكية، فوّاح وثابت لساعات. بخّة واحدة على الياقة تكفي ليوم كامل من الأثر الراقي.',
      crossSell: ['dehn-sheikh', 'giftset-royal'],
    },
    {
      id: 'perfume-musk',
      name: 'مسك أصيل — ٣٠ مل',
      family: 'perfume', type: 'عطر',
      price: 120,
      soldOut: true, rating: 4.8, reviews: 203, bestseller: false,
      art: { emoji: '🤍', from: '#7a7a7a', to: '#cfcfcf' }, hasVideo: false,
      blurb: 'مسك أبيض نقي بنعومة عالية، مثالي للمناسبات والتطيّب اليومي. ثبات ممتاز دون ثقل على الحواس.',
      crossSell: ['perfume-ambar', 'dehn-sheikh'],
    },
    {
      id: 'giftset-royal',
      name: 'مجموعة رويال عود — هدية فاخرة',
      family: 'giftset', type: 'مجموعة',
      price: 420, compareAt: 520,
      soldOut: false, rating: 4.9, reviews: 98, bestseller: true,
      art: { emoji: '🎁', from: '#3a0e2e', to: '#8a1f63' }, hasVideo: false,
      blurb: 'مجموعة متكاملة في علبة فخمة جاهزة للإهداء: عود + دهن + معطر. تجربة هدية لا تحتاج لأي إضافة — تفتحها فتبهر.',
      crossSell: ['giftwrap', 'perfume-ambar'],
    },
    {
      id: 'giftset-aseel',
      name: 'مجموعة أصيل VIP',
      family: 'giftset', type: 'مجموعة',
      price: 690,
      soldOut: false, rating: 5.0, reviews: 37, bestseller: false,
      art: { emoji: '🎁', from: '#1a2e0e', to: '#3f7a1f' }, hasVideo: false,
      blurb: 'أرقى مجموعاتنا لأصحاب الذوق الرفيع. تشكيلة مختارة من العود والدهن في تغليف ملكي، الهدية التي يُذكر صاحبها بها.',
      crossSell: ['giftwrap', 'dehn-sheikh'],
    },
    // ---- Accessories (cross-sell / consumables) ----
    {
      id: 'charcoal-xl',
      name: 'فحم الجود سريع الاشتعال — كبير ٨٠ قرص',
      family: 'accessories', type: 'فحم',
      price: 35,
      soldOut: false, rating: 4.6, reviews: 142, bestseller: false,
      art: { emoji: '⚫', from: '#1a1a1a', to: '#444' }, hasVideo: false,
      blurb: 'فحم سريع الاشتعال بدخان خفيف وبدون شرر، يشتعل خلال ثوانٍ. القرص الواحد يكفي لجلسة كاملة.',
      qtyBreaks: [ { qty: 2, off: 10 }, { qty: 4, off: 20 } ],
      crossSell: ['tongs-gold', 'silica'],
    },
    {
      id: 'charcoal-sm',
      name: 'فحم الجود سريع الاشتعال — صغير ٤٠ قرص',
      family: 'accessories', type: 'فحم',
      price: 20,
      soldOut: false, rating: 4.5, reviews: 96, bestseller: false,
      art: { emoji: '⚫', from: '#222', to: '#555' }, hasVideo: false,
      blurb: 'الحجم العملي للاستخدام اليومي. اشتعال سريع ودخان نظيف، مثالي للمباخر الصغيرة.',
      qtyBreaks: [ { qty: 3, off: 12 }, { qty: 5, off: 20 } ],
      crossSell: ['tongs-gold', 'silica'],
    },
    {
      id: 'tongs-gold',
      name: 'ملقط نجدي ذهبي',
      family: 'accessories', type: 'ملحقات',
      price: 45,
      soldOut: false, rating: 4.7, reviews: 58, bestseller: false,
      art: { emoji: '🤏', from: '#5c4a0e', to: '#b8961f' }, hasVideo: false,
      blurb: 'ملقط أنيق يحمي يدك من الحرارة ويضيف لمسة فخمة لطقس البخور. مقبض مريح وقبضة ثابتة.',
      crossSell: ['charcoal-xl'],
    },
    {
      id: 'silica',
      name: 'حبيبات السيليكا — حافظة الرطوبة',
      family: 'accessories', type: 'ملحقات',
      price: 15,
      soldOut: false, rating: 4.4, reviews: 33, bestseller: false,
      art: { emoji: '💎', from: '#2a4a5c', to: '#5a8fa0' }, hasVideo: false,
      blurb: 'تحافظ على العود جافًا وتمنع تكتّل الفحم. ضعها في علبة العود لتطيل عمره وتحفظ رائحته.',
      crossSell: ['charcoal-sm'],
    },
    {
      id: 'giftwrap',
      name: 'تغليف هدية فاخر',
      family: 'accessories', type: 'خدمة',
      price: 25,
      soldOut: false, rating: 4.9, reviews: 71, bestseller: false,
      art: { emoji: '🎀', from: '#5c0e2e', to: '#a01f5a' }, hasVideo: false,
      blurb: 'علبة فاخرة + شريط + بطاقة إهداء بخط اليد. أضفها لأي منتج لتصل الهدية جاهزة للإبهار.',
      crossSell: [],
    },
    {
      id: 'saffron-pure',
      name: 'زعفران فاخر — نخبة',
      family: 'saffron', type: 'زعفران',
      price: 95, compareAt: 120,
      soldOut: false, rating: 4.8, reviews: 64, bestseller: false,
      art: { emoji: '🌺', from: '#6b1f0e', to: '#c44a1f' }, hasVideo: false,
      blurb: 'خيوط زعفران حمراء طويلة بلون ونكهة قويين. كمية صغيرة تكفي لإبراز طعم القهوة والطبخ.',
      crossSell: ['perfume-ambar'],
    },
  ];

  // Curated bundles (AOV play) — built on top of real products.
  const BUNDLES = [
    {
      id: 'bundle-starter',
      name: 'طقم البداية: عود + مبخرة + فحم',
      items: ['oudhindi-super', 'mabkhara-resin', 'charcoal-sm'],
      price: 320, // vs sum ≈ 360
      art: { emoji: '🧰', from: '#2e1a0e', to: '#7a4a1f' },
      blurb: 'كل ما تحتاجه لتبدأ طقس البخور في بيتك — بسعر أوفر من شرائها منفصلة.',
    },
    {
      id: 'bundle-gift',
      name: 'طقم الإهداء: دهن + عطر + تغليف',
      items: ['dehn-sheikh', 'perfume-ambar', 'giftwrap'],
      price: 540, // vs sum ≈ 595
      art: { emoji: '🎁', from: '#3a0e2e', to: '#8a1f63' },
      blurb: 'هدية متكاملة تصل جاهزة للإبهار — وفّر مقابل الطقم الكامل.',
    },
  ];

  window.STORE = {
    FREE_SHIPPING_SAR,
    TRUST,
    PRODUCTS,
    BUNDLES,
    byId(id) { return PRODUCTS.find(p => p.id === id) || BUNDLES.find(b => b.id === id); },
  };
})();
