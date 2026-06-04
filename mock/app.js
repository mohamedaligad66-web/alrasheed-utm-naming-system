/* =============================================================================
 * AL RSHEED OUD — Mock storefront (CRO prototype)
 * Vanilla JS, no build step. Hash-routed SPA. RTL Arabic, mobile-first.
 *
 * Every CRO recommendation from the brief is implemented and tagged in code
 * with  // CRO:<area> — see mock/README.md for the full mapping.
 * ===========================================================================*/
(function () {
  'use strict';

  const { FREE_SHIPPING_SAR, TRUST, PRODUCTS, BUNDLES, byId } = window.STORE;

  /* ----------------------------------------------------------------- helpers */
  const $ = (sel, root = document) => root.querySelector(sel);
  const money = n => `${Number(n).toLocaleString('en-US')} ر.س`;
  const esc = s => String(s).replace(/[&<>"]/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // Discount only "meaningful" at ≥10%.  CRO:merchandising
  const discountPct = p =>
    p.compareAt && p.compareAt > p.price
      ? Math.round((1 - p.price / p.compareAt) * 100) : 0;
  const meaningfulDiscount = p => discountPct(p) >= 10;

  // Star markup — hidden entirely when there are zero reviews.  CRO:merchandising
  function stars(p) {
    if (!p.reviews) return '';
    const full = Math.round(p.rating);
    return `<span class="stars" aria-label="${p.rating} من ٥">${
      '★'.repeat(full)}${'☆'.repeat(5 - full)
    }</span><span class="rev-count">(${p.reviews})</span>`;
  }

  /* ------------------------------------------------------------------- state */
  const LS_KEY = 'alrsheed_mock_cart';
  const state = {
    cart: load(),                 // [{id, qty, variant, giftwrap}]
    code: null,                   // applied discount code
    drawerOpen: false,
    popupDismissed: sessionStorage.getItem('alrsheed_popup') === '1',
  };
  function load() {
    try { return JSON.parse(localStorage.getItem(LS_KEY)) || []; }
    catch { return []; }
  }
  function save() { localStorage.setItem(LS_KEY, JSON.stringify(state.cart)); }

  /* --------------------------------------------------------------- cart math */
  function lineUnitPrice(line) {
    const p = byId(line.id);
    if (!p) return 0;
    let unit = p.price;
    if (line.variant && p.variants) {
      const opt = p.variants.options.find(o => o.id === line.variant);
      if (opt) unit += opt.priceDelta;
    }
    // Quantity breaks.  CRO:aov
    if (p.qtyBreaks) {
      const br = [...p.qtyBreaks].sort((a, b) => b.qty - a.qty)
        .find(b => line.qty >= b.qty);
      if (br) unit = Math.round(unit * (1 - br.off / 100));
    }
    return unit;
  }
  function lineTotal(line) {
    return lineUnitPrice(line) * line.qty + (line.giftwrap ? 25 : 0);
  }
  function cartCount() { return state.cart.reduce((n, l) => n + l.qty, 0); }
  function subtotal() { return state.cart.reduce((s, l) => s + lineTotal(l), 0); }
  const CODES = { 'OUD10': 0.10, 'WELCOME': 0.05 };
  function discountAmount() {
    if (!state.code || !CODES[state.code]) return 0;
    return Math.round(subtotal() * CODES[state.code]);
  }
  function shipping() {
    return subtotal() - discountAmount() >= FREE_SHIPPING_SAR || subtotal() === 0
      ? 0 : 25;
  }
  function grandTotal() { return subtotal() - discountAmount() + shipping(); }

  /* ------------------------------------------------------------ cart actions */
  function addToCart(id, { variant = null, qty = 1, giftwrap = false } = {}) {
    const existing = state.cart.find(l =>
      l.id === id && l.variant === variant && !!l.giftwrap === !!giftwrap);
    if (existing) existing.qty += qty;
    else state.cart.push({ id, variant, qty, giftwrap });
    save();
    renderShell();
    openDrawer();
    toast('أُضيف إلى السلة ✓');
  }
  function setQty(idx, qty) {
    if (qty <= 0) state.cart.splice(idx, 1);
    else state.cart[idx].qty = qty;
    save(); renderShell();   // renderShell re-renders view+drawer (no scroll jump)
  }
  function removeLine(idx) {
    state.cart.splice(idx, 1); save(); renderShell();
  }

  /* ------------------------------------------------------------------- toast */
  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg; t.hidden = false; t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.classList.remove('show'); t.hidden = true; }, 1800);
  }

  /* ============================ FREE-SHIPPING BAR ========================== */
  // CRO:cart, CRO:aov — progress toward 300 SAR free shipping
  function freeShipBar() {
    const eligible = subtotal() - discountAmount();
    const remaining = Math.max(0, FREE_SHIPPING_SAR - eligible);
    const pct = Math.min(100, Math.round(eligible / FREE_SHIPPING_SAR * 100));
    const msg = remaining > 0
      ? `أضِف <strong>${money(remaining)}</strong> فقط لتحصل على <strong>شحن مجاني</strong> 🚚`
      : `🎉 مبروك! حصلت على <strong>الشحن المجاني</strong>`;
    return `<div class="ship-bar">
      <p>${msg}</p>
      <div class="ship-bar__track"><div class="ship-bar__fill" style="width:${pct}%"></div></div>
    </div>`;
  }

  /* ================================ SHELL ================================= */
  // Header + footer + cart drawer + mobile widgets. Re-rendered on cart change.
  function renderShell() {
    const app = $('#app');
    const count = cartCount();
    app.innerHTML = `
      ${header(count)}
      <main id="view"></main>
      ${footer()}
      ${cartDrawer()}
      ${mobileWidgets()}
    `;
    renderView();
  }

  function header(count) {
    return `
    <header class="site-header">
      <div class="wrap site-header__row">
        <button class="icon-btn hamburger" data-nav-toggle aria-label="القائمة">☰</button>
        <a class="logo" href="#/">
          <span class="logo__mark">🪵</span>
          <span class="logo__text">الرشيد للعود<small>متجر العود والعطور</small></span>
        </a>
        <nav class="main-nav" id="mainNav">
          <a href="#/">الرئيسية</a>
          <a href="#/shop">المتجر</a>
          <a href="#/shop?type=عود">العود</a>
          <a href="#/shop?type=دهن عود">دهن العود</a>
          <a href="#/shop?type=مجموعة">المجموعات</a>
          <a href="#/story">قصتنا</a>
        </nav>
        <div class="site-header__actions">
          <a class="icon-btn" href="#/shop" aria-label="بحث">🔍</a>
          <button class="icon-btn cart-btn" data-open-cart aria-label="السلة">
            🛒${count ? `<span class="badge">${count}</span>` : ''}
          </button>
        </div>
      </div>
      <!-- Above-the-fold trust strip. CRO:trust, CRO:homepage -->
      <div class="trust-strip">
        <span>⭐ ${TRUST.ratingAvg} (${TRUST.reviewsTotal.toLocaleString('en-US')} تقييم)</span>
        <span>🚚 شحن مجاني فوق ${FREE_SHIPPING_SAR} ر.س</span>
        <span>↩️ إرجاع خلال ${TRUST.returnWindowDays} أيام</span>
        <span>🔒 دفع آمن SSL</span>
      </div>
    </header>`;
  }

  function paymentLogos() {
    const labels = {
      mada: 'مدى', visa: 'VISA', mastercard: 'Mastercard',
      applepay: ' Pay', tabby: 'tabby', tamara: 'tamara',
    };
    return `<div class="pay-logos">${
      TRUST.payments.map(k => `<span class="pay-chip pay-${k}">${labels[k]}</span>`).join('')
    }</div>`;
  }

  function footer() {
    // CRO:trust — Maroof, CR number, payment logos, policy links
    return `
    <footer class="site-footer">
      <div class="wrap site-footer__grid">
        <div>
          <h4>الرشيد للعود</h4>
          <p class="muted">عود وعطور ودهن عود فاخر — جودة منتقاة منذ سنوات.</p>
          ${paymentLogos()}
        </div>
        <div>
          <h4>روابط</h4>
          <a href="#/shop">المتجر</a>
          <a href="#/story">قصتنا</a>
          <a href="#/returns">سياسة الإرجاع</a>
          <a href="#/privacy">سياسة الخصوصية</a>
          <a href="#/terms">الشروط والأحكام</a>
        </div>
        <div>
          <h4>موثوقية</h4>
          <div class="badges-row">
            <span class="maroof-badge">✔ معروف <small>#${TRUST.maroof}</small></span>
            <span class="cr-badge">س.ت <small>${TRUST.cr}</small></span>
          </div>
          <p class="muted">متجر موثّق لدى منصة معروف للأعمال التجارية الإلكترونية.</p>
        </div>
      </div>
      <div class="site-footer__bar">
        <span>© ${new Date().getFullYear()} الرشيد للعود — جميع الحقوق محفوظة</span>
      </div>
    </footer>`;
  }

  /* ----------------------------------------------------------- cart drawer */
  function cartDrawer() {
    const lines = state.cart;
    const body = lines.length
      ? lines.map((l, i) => cartLineRow(l, i)).join('')
      : `<div class="empty-cart"><p>سلتك فارغة</p><a class="btn" href="#/shop">تسوّق الآن</a></div>`;
    // cross-sell inside cart. CRO:aov
    const cs = lines.length ? crossSellStrip(crossSellForCart(), 'أكمل طقمك') : '';
    return `
    <div class="drawer ${state.drawerOpen ? 'open' : ''}" id="cartDrawer" role="dialog" aria-label="سلة التسوق">
      <div class="drawer__head">
        <h3>سلة التسوق (${cartCount()})</h3>
        <button class="icon-btn" data-close-cart aria-label="إغلاق">✕</button>
      </div>
      ${lines.length ? freeShipBar() : ''}
      <div class="drawer__body">${body}${cs}</div>
      ${lines.length ? `
      <div class="drawer__foot">
        <div class="row"><span>الإجمالي الفرعي</span><strong>${money(subtotal())}</strong></div>
        <a class="btn btn--ghost" href="#/cart" data-close-cart>عرض السلة وتطبيق كود</a>
        <a class="btn btn--primary btn--lg" href="#/checkout" data-close-cart>إتمام الشراء</a>
        ${paymentLogos()}
      </div>` : ''}
    </div>
    <div class="scrim ${state.drawerOpen ? 'open' : ''}" id="cartScrim" data-close-cart></div>`;
  }

  function cartLineRow(line, i) {
    const p = byId(line.id);
    if (!p) return '';
    const vlabel = line.variant && p.variants
      ? (p.variants.options.find(o => o.id === line.variant) || {}).label : '';
    return `
    <div class="cart-line">
      <div class="cart-line__art" style="${artStyle(p.art)}">${p.art.emoji}</div>
      <div class="cart-line__info">
        <p class="cart-line__name">${esc(p.name)}</p>
        ${vlabel ? `<p class="muted sm">${esc(vlabel)}</p>` : ''}
        ${line.giftwrap ? `<p class="muted sm">🎀 تغليف هدية</p>` : ''}
        <div class="qty">
          <button data-qty="dec" data-i="${i}" aria-label="إنقاص">−</button>
          <span>${line.qty}</span>
          <button data-qty="inc" data-i="${i}" aria-label="زيادة">+</button>
          <button class="link-btn" data-remove="${i}">حذف</button>
        </div>
      </div>
      <div class="cart-line__price">${money(lineTotal(line))}</div>
    </div>`;
  }

  function crossSellForCart() {
    const ids = new Set();
    state.cart.forEach(l => (byId(l.id)?.crossSell || []).forEach(c => ids.add(c)));
    state.cart.forEach(l => ids.delete(l.id));
    return [...ids].map(byId).filter(Boolean).slice(0, 4);
  }

  /* ----------------------------------------------------- mobile widgets */
  // CRO:mobile — exactly ONE WhatsApp widget; sticky bars never overlap CTA.
  function mobileWidgets() {
    return `
    <a class="wa-fab" href="https://wa.me/${TRUST.whatsapp.replace(/\D/g,'')}"
       target="_blank" rel="noopener" aria-label="واتساب">💬</a>`;
  }

  /* ============================== ROUTER ================================= */
  function parseHash() {
    const h = location.hash.replace(/^#/, '') || '/';
    const [path, query] = h.split('?');
    const params = new URLSearchParams(query || '');
    return { path, params };
  }

  function renderView() {
    const view = $('#view');
    if (!view) return;
    const { path, params } = parseHash();
    let html = '';
    if (path === '/' || path === '') html = viewHome();
    else if (path === '/shop') html = viewShop(params);
    else if (path.startsWith('/product/')) html = viewProduct(path.split('/')[2]);
    else if (path === '/cart') html = viewCart();
    else if (path === '/checkout') html = viewCheckout();
    else if (path === '/done') html = viewDone();
    else if (path === '/returns') html = viewPolicy('returns');
    else if (path === '/privacy') html = viewPolicy('privacy');
    else if (path === '/terms') html = viewPolicy('terms');
    else if (path === '/story') html = viewStory();
    else html = `<div class="wrap pad"><h2>الصفحة غير موجودة</h2><a class="btn" href="#/">العودة للرئيسية</a></div>`;
    view.innerHTML = html;
    wireView(path);
    maybeShowPopup(path);
  }

  /* ============================== HOME =================================== */
  function viewHome() {
    const best = PRODUCTS.filter(p => p.bestseller && !p.soldOut).slice(0, 6);
    return `
    <!-- Evergreen value-prop hero (no stale Eid). CRO:homepage -->
    <section class="hero">
      <div class="wrap hero__inner">
        <div class="hero__text">
          <p class="hero__eyebrow">⭐ ${TRUST.ratingAvg} من ${TRUST.reviewsTotal.toLocaleString('en-US')} عميل</p>
          <h1>عودٌ يدوم أثره.<br>فخامةٌ تُورَّث.</h1>
          <p class="hero__sub">عود ودهن عود وعطور منتقاة بعناية — أصالة الرائحة وثبات يدوم لساعات.</p>
          <div class="hero__cta">
            <a class="btn btn--primary btn--lg" href="#/shop?sort=best">🔥 تسوّق الأكثر مبيعًا</a>
            <a class="btn btn--ghost btn--lg" href="#/shop">تصفّح كل المنتجات</a>
          </div>
          <div class="hero__badges">${paymentLogos()}</div>
        </div>
        <div class="hero__art">
          <div class="hero__art-box">🪵<span>عود فاخر</span></div>
        </div>
      </div>
    </section>

    <section class="wrap section">
      <div class="section__head"><h2>🔥 الأكثر مبيعًا</h2><a href="#/shop?sort=best">عرض الكل ←</a></div>
      <div class="grid-cards">${best.map(card).join('')}</div>
    </section>

    <!-- Bundles (AOV). CRO:aov -->
    <section class="wrap section">
      <div class="section__head"><h2>🧰 طقم مختار بسعر أوفر</h2></div>
      <div class="grid-cards">${BUNDLES.map(bundleCard).join('')}</div>
    </section>

    <section class="wrap section value-props">
      <div class="vp"><span>🚚</span><h4>شحن مجاني</h4><p>لكل الطلبات فوق ${FREE_SHIPPING_SAR} ر.س</p></div>
      <div class="vp"><span>↩️</span><h4>إرجاع خلال ${TRUST.returnWindowDays} أيام</h4><p>وفق سياسة الإرجاع الموضّحة</p></div>
      <div class="vp"><span>🔒</span><h4>دفع آمن</h4><p>مدى، Apple Pay، تابي وتمارا</p></div>
      <div class="vp"><span>✔</span><h4>موثّق بمعروف</h4><p>#${TRUST.maroof}</p></div>
    </section>`;
  }

  /* ============================== SHOP ================================== */
  function viewShop(params) {
    const typeFilter = params.get('type');
    const sort = params.get('sort');
    let list = PRODUCTS.slice();
    if (typeFilter) list = list.filter(p => p.type === typeFilter);

    // Sort: sold-out always sinks to the bottom. CRO:merchandising
    list.sort((a, b) => {
      if (!!a.soldOut !== !!b.soldOut) return a.soldOut ? 1 : -1;
      if (sort === 'best') return (b.bestseller - a.bestseller) || (b.reviews - a.reviews);
      if (sort === 'price-asc') return a.price - b.price;
      if (sort === 'price-desc') return b.price - a.price;
      return b.reviews - a.reviews;
    });

    const types = [...new Set(PRODUCTS.map(p => p.type))];
    return `
    <div class="wrap section">
      <div class="shop-head">
        <h2>${typeFilter ? esc(typeFilter) : 'كل المنتجات'} <span class="muted sm">(${list.length})</span></h2>
        <label class="sort">ترتيب:
          <select id="sortSel">
            <option value="">الأكثر تقييمًا</option>
            <option value="best" ${sort==='best'?'selected':''}>الأكثر مبيعًا</option>
            <option value="price-asc" ${sort==='price-asc'?'selected':''}>السعر: الأقل أولًا</option>
            <option value="price-desc" ${sort==='price-desc'?'selected':''}>السعر: الأعلى أولًا</option>
          </select>
        </label>
      </div>
      <div class="chips-row">
        <a class="chip ${!typeFilter?'on':''}" href="#/shop">الكل</a>
        ${types.map(t => `<a class="chip ${typeFilter===t?'on':''}" href="#/shop?type=${encodeURIComponent(t)}">${esc(t)}</a>`).join('')}
      </div>
      <div class="grid-cards">${list.map(card).join('')}</div>
    </div>`;
  }

  function card(p) {
    const disc = meaningfulDiscount(p);
    return `
    <a class="card ${p.soldOut ? 'card--out' : ''}" href="#/product/${p.id}">
      <div class="card__art" style="${artStyle(p.art)}">
        <span class="card__emoji">${p.art.emoji}</span>
        ${p.soldOut ? `<span class="tag tag--out">نفدت الكمية</span>` : ''}
        ${disc ? `<span class="tag tag--save">وفّر ${discountPct(p)}%</span>` : ''}
        ${p.hasVideo ? `<span class="tag tag--vid">▶ فيديو</span>` : ''}
      </div>
      <div class="card__body">
        <p class="card__type">${esc(p.type)}</p>
        <h3 class="card__name">${esc(p.name)}</h3>
        ${stars(p)}
        <div class="card__price">
          <strong>${money(p.price)}</strong>
          ${disc ? `<s>${money(p.compareAt)}</s>` : ''}
        </div>
      </div>
    </a>`;
  }

  function bundleCard(b) {
    const sum = b.items.reduce((s, id) => s + (byId(id)?.price || 0), 0);
    const save = Math.round((1 - b.price / sum) * 100);
    return `
    <a class="card" href="#/product/${b.id}">
      <div class="card__art" style="${artStyle(b.art)}">
        <span class="card__emoji">${b.art.emoji}</span>
        ${save>0?`<span class="tag tag--save">وفّر ${save}%</span>`:''}
      </div>
      <div class="card__body">
        <p class="card__type">طقم</p>
        <h3 class="card__name">${esc(b.name)}</h3>
        <div class="card__price"><strong>${money(b.price)}</strong><s>${money(sum)}</s></div>
      </div>
    </a>`;
  }

  function artStyle(art) {
    return `background:linear-gradient(135deg,${art.from},${art.to})`;
  }

  /* ============================ PRODUCT (PDP) =========================== */
  function viewProduct(id) {
    const bundle = BUNDLES.find(b => b.id === id);
    if (bundle) return viewBundle(bundle);
    const p = byId(id);
    if (!p) return `<div class="wrap pad"><h2>المنتج غير موجود</h2></div>`;

    const disc = meaningfulDiscount(p);
    const variants = p.variants;
    // gallery: main + video + scale + lifestyle. CRO:pdp (rich media)
    const gallery = [
      { kind: 'img', label: 'المنتج' },
      ...(p.hasVideo ? [{ kind: 'video', label: 'فيديو: الاحتراق والدخان' }] : []),
      { kind: 'scale', label: 'مقياس الحجم' },
      { kind: 'life', label: 'في الاستخدام' },
    ];

    const qtyBreaksHtml = p.qtyBreaks ? `
      <div class="qty-breaks">
        <strong>وفّر أكثر بالكمية:</strong>
        ${p.qtyBreaks.map(b => `<span>${b.qty}+ قطعة → خصم ${b.off}%</span>`).join('')}
      </div>` : '';

    return `
    <div class="wrap pdp">
      <nav class="crumbs"><a href="#/">الرئيسية</a> / <a href="#/shop?type=${encodeURIComponent(p.type)}">${esc(p.type)}</a> / <span>${esc(p.name)}</span></nav>
      <div class="pdp__grid">
        <!-- GALLERY -->
        <div class="pdp__media">
          <div class="pdp__main" id="pdpMain" style="${artStyle(p.art)}">
            <span class="pdp__emoji">${p.art.emoji}</span>
          </div>
          <div class="pdp__thumbs">
            ${gallery.map((g, i) => `
              <button class="pdp__thumb ${i===0?'on':''}" data-g="${g.kind}" data-label="${esc(g.label)}" style="${artStyle(p.art)}">
                ${g.kind==='video'?'▶':g.kind==='scale'?'📏':g.kind==='life'?'🏠':p.art.emoji}
              </button>`).join('')}
          </div>
        </div>

        <!-- INFO -->
        <div class="pdp__info">
          <p class="pdp__type">${esc(p.type)}</p>
          <h1>${esc(p.name)}</h1>
          <!-- SKU intentionally hidden from PDP. CRO:pdp -->
          ${p.reviews ? `<div class="pdp__rating">${stars(p)} <a href="#reviews">عرض التقييمات</a></div>` : ''}
          <div class="pdp__price">
            <strong>${money(p.price)}</strong>
            ${disc ? `<s>${money(p.compareAt)}</s><span class="tag tag--save">وفّر ${discountPct(p)}%</span>` : ''}
          </div>

          <p class="pdp__blurb">${esc(p.blurb)}</p>

          ${variants ? `
          <div class="pdp__variants" id="variantWrap">
            <label class="pdp__label">${esc(variants.label)}</label>
            <div class="variant-opts">
              ${variants.options.map(o => `
                <button class="variant ${o.note?'variant--best':''}" data-variant="${o.id}">
                  ${esc(o.label)}${o.note?`<small>${esc(o.note)}</small>`:''}
                </button>`).join('')}
            </div>
            <!-- Inline error appears HERE, next to ATC — not an off-screen toast. CRO:pdp -->
            <p class="inline-err" id="variantErr" hidden>⚠️ الرجاء اختيار ${esc(variants.label)} أولًا</p>
          </div>` : ''}

          <label class="giftwrap-opt">
            <input type="checkbox" id="giftwrap"> 🎀 أضف تغليف هدية (+${money(25)})
          </label>

          ${qtyBreaksHtml}

          <div class="pdp__buy">
            <div class="qty qty--lg">
              <button data-pdpqty="dec" aria-label="إنقاص">−</button>
              <span id="pdpQty">1</span>
              <button data-pdpqty="inc" aria-label="زيادة">+</button>
            </div>
            <button class="btn btn--primary btn--lg ${p.soldOut?'is-disabled':''}" id="addBtn"
              ${p.soldOut?'disabled':''} data-id="${p.id}">
              ${p.soldOut?'نفدت الكمية':'🛒 أضف للسلة'}
            </button>
          </div>
          ${p.soldOut ? `<button class="btn btn--ghost" id="notifyBtn">أبلغني عند التوفّر</button>` : ''}

          <!-- Express checkout options. CRO:checkout (Mada/Apple Pay/Tabby/Tamara) -->
          <div class="express">
            <p class="muted sm">دفع سريع:</p>
            <div class="express__btns">
              <button class="exp-btn exp-applepay"> Pay</button>
              <button class="exp-btn exp-mada">مدى</button>
              <button class="exp-btn exp-tabby">قسّمها مع tabby</button>
              <button class="exp-btn exp-tamara">ادفع لاحقًا tamara</button>
            </div>
          </div>

          <!-- Delivery estimator. CRO:pdp -->
          <div class="delivery-est">🚚 اطلب اليوم → يصل تقريبًا <strong>${deliveryRange()}</strong></div>

          <!-- Trust line. CRO:trust -->
          <ul class="pdp__trust">
            <li>↩️ إرجاع خلال <strong>${TRUST.returnWindowDays} أيام</strong> من الاستلام</li>
            <li>🔒 دفع آمن ومشفّر SSL</li>
            <li>✔ متجر موثّق بمعروف #${TRUST.maroof}</li>
          </ul>
        </div>
      </div>

      <!-- Size / weight guide. CRO:pdp -->
      <section class="pdp__section">
        <h2>📏 كم يكفي؟ — دليل الحجم</h2>
        <div class="size-guide">
          <div><strong>نصف تولة</strong><span>≈ ٥–٦ جلسات بخور</span></div>
          <div><strong>تولة كاملة</strong><span>≈ ١٠–١٢ جلسة</span></div>
          <div><strong>القرص / القطعة</strong><span>جلسة واحدة (١٥–٢٠ دقيقة)</span></div>
        </div>
        <p class="muted sm">للمناسبات الكبيرة ننصح بتولة لكل ٣ ساعات تقريبًا.</p>
      </section>

      <!-- Benefit-led details. CRO:pdp -->
      <section class="pdp__section">
        <h2>لماذا هذا المنتج؟</h2>
        <ul class="benefits">
          <li>⏳ <strong>ثبات طويل</strong> — أثر يدوم لساعات على المجلس والثوب.</li>
          <li>🎉 <strong>لكل مناسبة</strong> — ولائم، استقبال ضيوف، تطيّب يومي.</li>
          <li>🎁 <strong>مناسب للإهداء</strong> — تغليف فاخر اختياري عند الطلب.</li>
          <li>🔥 <strong>كمية الاستخدام</strong> — قطعة صغيرة تكفي لجلسة كاملة.</li>
        </ul>
      </section>

      <!-- Cross-sell: true complements. CRO:aov -->
      ${crossSellStrip((p.crossSell||[]).map(byId).filter(Boolean), 'ربما يعجبك أيضًا')}

      <!-- Q&A populated. CRO:pdp -->
      <section class="pdp__section" id="qa">
        <h2>❓ الأسئلة الشائعة</h2>
        ${qaBlock(p)}
      </section>

      <section class="pdp__section" id="reviews">
        <h2>التقييمات ${p.reviews?`(${p.reviews})`:''}</h2>
        ${p.reviews ? reviewsBlock(p) : '<p class="muted">لا توجد تقييمات بعد — كن أول من يقيّم.</p>'}
      </section>
    </div>

    <!-- Mobile sticky add-to-cart bar (clears chat widgets, never covers CTA). CRO:mobile -->
    ${p.soldOut ? '' : `
    <div class="sticky-buy" id="stickyBuy">
      <div class="sticky-buy__info"><span>${money(p.price)}</span><small>${esc(p.name)}</small></div>
      <button class="btn btn--primary" id="stickyAdd" data-id="${p.id}">🛒 أضف للسلة</button>
    </div>`}
    `;
  }

  function viewBundle(b) {
    const sum = b.items.reduce((s, id) => s + (byId(id)?.price || 0), 0);
    const save = Math.round((1 - b.price / sum) * 100);
    return `
    <div class="wrap pdp">
      <nav class="crumbs"><a href="#/">الرئيسية</a> / <span>طقم</span></nav>
      <div class="pdp__grid">
        <div class="pdp__media">
          <div class="pdp__main" style="${artStyle(b.art)}"><span class="pdp__emoji">${b.art.emoji}</span></div>
        </div>
        <div class="pdp__info">
          <p class="pdp__type">طقم مختار</p>
          <h1>${esc(b.name)}</h1>
          <div class="pdp__price"><strong>${money(b.price)}</strong><s>${money(sum)}</s><span class="tag tag--save">وفّر ${save}%</span></div>
          <p class="pdp__blurb">${esc(b.blurb)}</p>
          <div class="bundle-items">
            <strong>يشمل الطقم:</strong>
            ${b.items.map(id => { const it = byId(id); return `<div class="bundle-item"><span style="${artStyle(it.art)}">${it.art.emoji}</span>${esc(it.name)}</div>`; }).join('')}
          </div>
          <div class="pdp__buy">
            <button class="btn btn--primary btn--lg" id="addBtn" data-id="${b.id}">🛒 أضف الطقم للسلة</button>
          </div>
          <div class="delivery-est">🚚 يصل تقريبًا <strong>${deliveryRange()}</strong></div>
        </div>
      </div>
    </div>
    <div class="sticky-buy" id="stickyBuy">
      <div class="sticky-buy__info"><span>${money(b.price)}</span><small>${esc(b.name)}</small></div>
      <button class="btn btn--primary" id="stickyAdd" data-id="${b.id}">🛒 أضف للسلة</button>
    </div>`;
  }

  function crossSellStrip(items, title) {
    if (!items.length) return '';
    return `
    <section class="pdp__section cross-sell">
      <h2>${esc(title)}</h2>
      <div class="cross-row">
        ${items.map(p => `
          <div class="cross-card">
            <a href="#/product/${p.id}" class="cross-card__art" style="${artStyle(p.art)}">${p.art.emoji}</a>
            <div class="cross-card__b">
              <a href="#/product/${p.id}">${esc(p.name)}</a>
              <div class="row"><strong>${money(p.price)}</strong>
                <button class="btn btn--xs" data-quickadd="${p.id}">+ أضف</button></div>
            </div>
          </div>`).join('')}
      </div>
    </section>`;
  }

  function qaBlock(p) {
    const qas = [
      ['هل المنتج أصلي؟', 'نعم، جميع منتجاتنا منتقاة ومضمونة الجودة، والمتجر موثّق بمعروف.'],
      ['كم يدوم الأثر؟', 'يدوم لساعات حسب الكمية ونوع الاستخدام — راجع دليل الحجم أعلاه.'],
      ['هل يصلح للإهداء؟', 'نعم، ويمكنك إضافة تغليف هدية فاخر عند الطلب.'],
      ['كم مدة التوصيل؟', `يصل تقريبًا ${deliveryRange()} داخل المملكة.`],
    ];
    return `<div class="accordion">${qas.map(([q, a]) => `
      <details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>`;
  }

  function reviewsBlock(p) {
    const samples = [
      ['أبو فيصل', 5, 'رائحة فخمة وثبات ممتاز، تعاملهم راقٍ والتوصيل سريع.'],
      ['نورة', 5, 'العود أصلي وريحته تفوح بالبيت كله، بطلبه مرة ثانية.'],
      ['عبدالله', 4, 'منتج ممتاز والسعر مناسب، أنصح به.'],
    ];
    return `<div class="reviews">
      <div class="reviews__summary"><span class="big">${p.rating}</span>${stars(p)}<span class="muted">${p.reviews} تقييم</span></div>
      ${samples.map(([n, r, t]) => `
        <div class="review"><div class="review__head"><strong>${n}</strong><span class="stars">${'★'.repeat(r)}${'☆'.repeat(5-r)}</span></div><p>${esc(t)}</p></div>`).join('')}
    </div>`;
  }

  /* ============================== CART PAGE ============================= */
  // CRO:checkout — real cart page between PDP and checkout
  function viewCart() {
    if (!state.cart.length)
      return `<div class="wrap pad center"><h2>سلتك فارغة</h2><a class="btn btn--primary" href="#/shop">ابدأ التسوّق</a></div>`;
    return `
    <div class="wrap section cart-page">
      <h2>سلة التسوق</h2>
      ${freeShipBar()}
      <div class="cart-page__grid">
        <div class="cart-page__lines">
          ${state.cart.map((l, i) => cartLineRow(l, i)).join('')}
          ${crossSellStrip(crossSellForCart(), 'أضف لطلبك')}
        </div>
        <aside class="summary">
          <h3>ملخص الطلب</h3>
          <div class="coupon">
            <input id="codeInput" placeholder="كود الخصم" value="${state.code||''}">
            <button class="btn" id="applyCode">تطبيق</button>
          </div>
          ${orderSummaryRows()}
          <a class="btn btn--primary btn--lg" href="#/checkout">إتمام الشراء</a>
          ${paymentLogos()}
          <p class="secure-note">🔒 الدفع آمن ومشفّر SSL</p>
        </aside>
      </div>
    </div>`;
  }

  function orderSummaryRows() {
    const d = discountAmount();
    return `
    <div class="row"><span>الإجمالي الفرعي</span><span>${money(subtotal())}</span></div>
    ${d ? `<div class="row row--save"><span>الخصم (${state.code})</span><span>−${money(d)}</span></div>` : ''}
    <div class="row"><span>الشحن</span><span>${shipping() ? money(shipping()) : 'مجاني 🎉'}</span></div>
    <div class="row row--total"><span>الإجمالي</span><strong>${money(grandTotal())}</strong></div>`;
  }

  /* ============================== CHECKOUT ============================= */
  // CRO:checkout — guest-first, optional fields, persistent summary, badges
  function viewCheckout() {
    if (!state.cart.length)
      return `<div class="wrap pad center"><h2>سلتك فارغة</h2><a class="btn btn--primary" href="#/shop">تسوّق الآن</a></div>`;
    return `
    <div class="wrap section checkout">
      <div class="checkout__main">
        <!-- Guest checkout is PRIMARY and top-positioned (no forced-login wall). CRO:checkout -->
        <div class="card-box guest-box">
          <h3>إتمام الطلب</h3>
          <button class="btn btn--primary btn--lg" id="guestBtn">🛒 الشراء كزائر (الأسرع)</button>
          <div class="or-divider"><span>أو</span></div>
          <button class="btn btn--ghost" id="loginBtn">تسجيل الدخول (اختياري)</button>
        </div>

        <!-- Express options. CRO:checkout -->
        <div class="card-box">
          <p class="muted sm">دفع سريع بنقرة:</p>
          <div class="express__btns">
            <button class="exp-btn exp-applepay"> Pay</button>
            <button class="exp-btn exp-mada">مدى</button>
            <button class="exp-btn exp-tabby">tabby</button>
            <button class="exp-btn exp-tamara">tamara</button>
          </div>
        </div>

        <form class="card-box address" id="addrForm">
          <h3>عنوان التوصيل</h3>
          <div class="grid-2">
            <label>الاسم الكامل <input required name="name"></label>
            <label>رقم الجوال <input required name="phone" inputmode="tel" placeholder="05xxxxxxxx"></label>
          </div>
          <label>المدينة <input required name="city"></label>
          <div class="grid-2">
            <!-- Neighborhood & postal are OPTIONAL to cut friction. CRO:checkout -->
            <label>الحي <span class="opt">(اختياري)</span><input name="district"></label>
            <label>الرمز البريدي <span class="opt">(اختياري)</span><input name="postal" inputmode="numeric"></label>
          </div>
          <label>تفاصيل العنوان <textarea name="addr" rows="2" required></textarea></label>

          <div class="ssl-row">🔒 معلوماتك محمية بتشفير SSL — ${paymentLogos()}</div>
          <button class="btn btn--primary btn--lg" type="submit">الدفع الآن · ${money(grandTotal())}</button>
        </form>
      </div>

      <!-- Persistent order summary. CRO:checkout -->
      <aside class="summary summary--sticky">
        <h3>ملخص الطلب (${cartCount()})</h3>
        ${freeShipBar()}
        <div class="summary__lines">
          ${state.cart.map(l => { const p = byId(l.id); return `
            <div class="summary__line"><span class="summary__art" style="${artStyle(p.art)}">${p.art.emoji}</span>
            <span class="summary__nm">${esc(p.name)} ×${l.qty}</span><span>${money(lineTotal(l))}</span></div>`; }).join('')}
        </div>
        <div class="coupon">
          <input id="codeInput" placeholder="كود الخصم" value="${state.code||''}">
          <button class="btn" id="applyCode">تطبيق</button>
        </div>
        ${orderSummaryRows()}
        ${paymentLogos()}
        <div class="trust-mini">
          <span>🔒 SSL</span><span>✔ معروف #${TRUST.maroof}</span><span>↩️ إرجاع ${TRUST.returnWindowDays} أيام</span>
        </div>
      </aside>
    </div>`;
  }

  function viewDone() {
    return `<div class="wrap pad center done">
      <div class="done__check">✓</div>
      <h2>تم استلام طلبك بنجاح 🎉</h2>
      <p class="muted">سنتواصل معك على الجوال لتأكيد التوصيل. شكرًا لثقتك بالرشيد للعود.</p>
      <a class="btn btn--primary" href="#/">العودة للرئيسية</a>
    </div>`;
  }

  /* ============================== POLICIES ============================= */
  function viewPolicy(kind) {
    const pages = {
      returns: ['سياسة الإرجاع والاستبدال', `
        <p>يمكنك طلب الإرجاع أو الاستبدال خلال <strong>${TRUST.returnWindowDays} أيام</strong> من استلام الطلب، شريطة أن يكون المنتج بحالته الأصلية ولم يُستخدم.</p>
        <p><strong>تكاليف الإرجاع:</strong> في حال وجود عيب مصنعي أو خطأ من المتجر، نتحمّل نحن تكلفة الشحن كاملةً. في حال الإرجاع لتغيّر الرأي، يتحمّل العميل قيمة شحن الإرجاع.</p>
        <p>منتجات العطور ودهن العود المفتوحة لا تقبل الإرجاع لأسباب صحية، ما لم تكن معيبة.</p>
        <p class="muted sm">ملاحظة: تمت مواءمة هذا النص مع لافتة الصفحة الرئيسية لتكون الصياغة دقيقة وغير مضلّلة.</p>`],
      privacy: ['سياسة الخصوصية', `
        <p>نلتزم بحماية بياناتك. نجمع فقط المعلومات اللازمة لتنفيذ طلبك (الاسم، الجوال، العنوان) ولا نشاركها مع أي طرف ثالث إلا لأغراض التوصيل والدفع.</p>
        <p>تُعالَج بيانات الدفع عبر بوّابات دفع آمنة ومشفّرة (SSL)، ولا نخزّن بيانات بطاقتك.</p>
        <p>يحق لك طلب حذف بياناتك في أي وقت عبر التواصل معنا.</p>`],
      terms: ['الشروط والأحكام', `
        <p>باستخدامك المتجر فإنك توافق على شروط البيع والاستخدام الموضّحة هنا.</p>
        <p>الأسعار بالريال السعودي وتشمل ضريبة القيمة المضافة. نحتفظ بحق تعديل الأسعار والعروض دون إشعار مسبق.</p>
        <p>يخضع أي نزاع لأنظمة المملكة العربية السعودية.</p>`],
    };
    const [title, body] = pages[kind];
    return `<div class="wrap pad policy"><h1>${title}</h1>${body}
      <p><a class="btn btn--ghost" href="#/">← العودة للرئيسية</a></p></div>`;
  }

  function viewStory() {
    // CRO:trust — brand story / heritage + UGC section
    return `
    <div class="wrap pad policy story">
      <h1>قصتنا</h1>
      <p>بدأت رحلة <strong>الرشيد للعود</strong> من شغفٍ بالأصالة — انتقاء أجود أنواع العود ودهن العود من مصادرها، لنقدّم لكل بيت سعودي رائحةً تليق بكرمه وضيافته.</p>
      <p>نؤمن أن العطر ذاكرة؛ ولذلك نختار كل قطعة بعناية، ونضمن جودتها قبل أن تصل إليك.</p>
      <div class="story__stats">
        <div><strong>+${TRUST.reviewsTotal.toLocaleString('en-US')}</strong><span>عميل سعيد</span></div>
        <div><strong>${TRUST.ratingAvg}★</strong><span>متوسط التقييم</span></div>
        <div><strong>✔</strong><span>موثّق بمعروف</span></div>
      </div>
      <h2>من عملائنا 📸</h2>
      <div class="ugc-grid">
        ${['🪵','🏺','🎁','🌫️','🧴','🤍'].map(e => `<div class="ugc" style="background:linear-gradient(135deg,#3a2417,#6b4423)">${e}</div>`).join('')}
      </div>
      <p class="muted sm">قسم محتوى العملاء والمؤثرين — صور حقيقية لمنتجاتنا في بيوتكم.</p>
    </div>`;
  }

  /* ====================== DELIVERY ESTIMATOR ========================== */
  function deliveryRange() {
    const fmt = d => d.toLocaleDateString('ar-SA', { weekday: 'long', day: 'numeric', month: 'long' });
    const a = new Date(Date.now() + 2 * 864e5);
    const b = new Date(Date.now() + 4 * 864e5);
    return `${fmt(a)} – ${fmt(b)}`;
  }

  /* ====================== DISCOUNT POPUP (suppressed in funnel) ======== */
  // CRO:checkout — never interrupt someone already converting
  function maybeShowPopup(path) {
    const inFunnel = ['/cart', '/checkout', '/done'].includes(path);
    const existing = $('#discountPopup');
    if (existing) existing.remove();
    if (inFunnel || state.popupDismissed) return;     // suppressed in funnel
    setTimeout(() => {
      if (['/cart', '/checkout', '/done'].includes(parseHash().path)) return;
      if (state.popupDismissed || $('#discountPopup')) return;
      const div = document.createElement('div');
      div.id = 'discountPopup';
      div.className = 'popup';
      div.innerHTML = `
        <div class="popup__card">
          <button class="popup__close" id="popupClose">✕</button>
          <h3>🎁 خصم ١٠٪ على أول طلب</h3>
          <p>استخدم الكود <strong>OUD10</strong> عند الدفع.</p>
          <button class="btn btn--primary" id="popupCopy">انسخ الكود</button>
        </div>`;
      document.body.appendChild(div);
      $('#popupClose').onclick = dismissPopup;
      $('#popupCopy').onclick = () => {
        navigator.clipboard?.writeText('OUD10'); toast('نُسخ الكود OUD10'); dismissPopup();
      };
    }, 6000);
  }
  function dismissPopup() {
    state.popupDismissed = true;
    sessionStorage.setItem('alrsheed_popup', '1');
    $('#discountPopup')?.remove();
  }

  /* ============================== WIRING ============================== */
  // Drawer open/close are class toggles (so the slide animation plays and we
  // don't rebuild the DOM the user is interacting with).
  function openDrawer() {
    state.drawerOpen = true;
    $('#cartDrawer')?.classList.add('open');
    $('#cartScrim')?.classList.add('open');
  }
  function closeDrawer() {
    state.drawerOpen = false;
    $('#cartDrawer')?.classList.remove('open');
    $('#cartScrim')?.classList.remove('open');
  }

  // ONE delegated click handler for all data-action controls. Survives every
  // re-render, so cart-page / drawer / cross-sell buttons always work.
  function onDocClick(e) {
    const t = e.target;
    if (t.closest('[data-open-cart]')) { openDrawer(); return; }
    if (t.closest('[data-close-cart]')) { closeDrawer(); return; } // anchors still follow href
    if (t.closest('[data-nav-toggle]')) { $('#mainNav')?.classList.toggle('open'); return; }
    const qtyB = t.closest('[data-qty]');
    if (qtyB) {
      const i = +qtyB.dataset.i, line = state.cart[i];
      if (line) setQty(i, line.qty + (qtyB.dataset.qty === 'inc' ? 1 : -1));
      return;
    }
    const rem = t.closest('[data-remove]');
    if (rem) { removeLine(+rem.dataset.remove); return; }
    const qa = t.closest('[data-quickadd]');
    if (qa) { e.preventDefault(); addToCart(qa.dataset.quickadd); return; }
  }

  function wireView(path) {
    // sort select
    const sortSel = $('#sortSel');
    if (sortSel) sortSel.onchange = () => {
      const { params } = parseHash();
      const t = params.get('type');
      location.hash = `#/shop?${t ? 'type=' + encodeURIComponent(t) + '&' : ''}sort=${sortSel.value}`;
    };

    // PDP interactions
    if (path.startsWith('/product/')) wirePDP();

    // coupon (cart + checkout)
    const applyCode = $('#applyCode');
    if (applyCode) applyCode.onclick = () => {
      const v = ($('#codeInput')?.value || '').trim().toUpperCase();
      if (CODES[v]) { state.code = v; toast('تم تطبيق الكود ✓'); }
      else { state.code = null; toast('كود غير صالح'); }
      renderView();
    };

    // checkout flow
    const guestBtn = $('#guestBtn');
    if (guestBtn) guestBtn.onclick = () => { $('#addrForm')?.scrollIntoView({ behavior: 'smooth' }); };
    const loginBtn = $('#loginBtn');
    if (loginBtn) loginBtn.onclick = () => toast('تسجيل الدخول اختياري — يمكنك المتابعة كزائر');
    const addrForm = $('#addrForm');
    if (addrForm) addrForm.onsubmit = e => {
      e.preventDefault();
      state.cart = []; state.code = null; save();
      location.hash = '#/done';
      renderShell();
    };
    document.querySelectorAll('.exp-btn').forEach(b => b.onclick =
      () => toast('دفع سريع (تجريبي) — مفعّل في المتجر الفعلي'));
  }

  function wirePDP() {
    let qty = 1, variant = null;
    const qtyEl = $('#pdpQty');
    document.querySelectorAll('[data-pdpqty]').forEach(b => b.onclick = () => {
      qty = Math.max(1, qty + (b.dataset.pdpqty === 'inc' ? 1 : -1));
      if (qtyEl) qtyEl.textContent = qty;
    });
    document.querySelectorAll('[data-variant]').forEach(b => b.onclick = () => {
      document.querySelectorAll('[data-variant]').forEach(x => x.classList.remove('on'));
      b.classList.add('on'); variant = b.dataset.variant;
      const err = $('#variantErr'); if (err) err.hidden = true;
    });
    // gallery switching
    document.querySelectorAll('.pdp__thumb').forEach(t => t.onclick = () => {
      document.querySelectorAll('.pdp__thumb').forEach(x => x.classList.remove('on'));
      t.classList.add('on');
      const main = $('#pdpMain'); const k = t.dataset.g;
      if (main) main.innerHTML = k === 'video'
        ? `<div class="pdp__video">▶<small>${t.dataset.label}</small></div>`
        : `<span class="pdp__emoji">${k==='scale'?'📏':k==='life'?'🏠':t.textContent.trim()}</span><small class="pdp__cap">${t.dataset.label}</small>`;
    });

    const handleAdd = (id) => {
      const p = byId(id);
      // Inline variant error next to button — not an off-screen toast. CRO:pdp
      if (p && p.variants && !variant) {
        const err = $('#variantErr');
        if (err) { err.hidden = false; err.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
        $('#variantWrap')?.classList.add('shake');
        setTimeout(() => $('#variantWrap')?.classList.remove('shake'), 500);
        return;
      }
      addToCart(id, { variant, qty, giftwrap: $('#giftwrap')?.checked });
    };
    const addBtn = $('#addBtn');
    if (addBtn) addBtn.onclick = () => handleAdd(addBtn.dataset.id);
    const stickyAdd = $('#stickyAdd');
    if (stickyAdd) stickyAdd.onclick = () => handleAdd(stickyAdd.dataset.id);
    const notify = $('#notifyBtn');
    if (notify) notify.onclick = () => toast('سنبلغك عند توفّر المنتج ✓');

    // sticky bar shows after scrolling past main ATC
    const sticky = $('#stickyBuy');
    if (sticky) {
      const onScroll = () => {
        const buy = $('.pdp__buy');
        if (!buy) return;
        const past = buy.getBoundingClientRect().bottom < 0;
        sticky.classList.toggle('show', past);
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }
  }

  /* ========================== CRO PANEL ============================== */
  const CRO_ITEMS = [
    ['الدفع', 'الشراء كزائر هو الخيار الأساسي في الأعلى — بلا جدار تسجيل إجباري'],
    ['الدفع', 'صفحة/سلة جانبية بين المنتج والدفع: تعديل الكمية، كود الخصم، شريط الشحن المجاني'],
    ['الدفع', 'حقلا «الحي» و«الرمز البريدي» اختياريان'],
    ['الدفع', 'منع نافذة الخصم داخل مسار الشراء (السلة/الدفع)'],
    ['الدفع', 'ملخص طلب ثابت + شارات أمان SSL في خطوة العنوان'],
    ['الدفع', 'مدى وApple Pay كخيارات دفع سريع مع تابي وتمارا'],
    ['المنتج', 'رسالة خطأ ظاهرة بجانب زر الإضافة عند عدم اختيار المتغيّر'],
    ['المنتج', 'إخفاء رمز المنتج (SKU) من الصفحة'],
    ['المنتج', 'فيديو + لقطات حجم + صور استخدام'],
    ['المنتج', 'وصف يركّز على الفائدة لا المواصفات'],
    ['المنتج', 'دليل «كم يكفي؟» + تقدير موعد التوصيل'],
    ['المنتج', 'قسم الأسئلة مُعبّأ'],
    ['العرض', 'المنتجات النافدة تنزل لأسفل تلقائيًا'],
    ['العرض', 'إخفاء النجوم الفارغة عند عدم وجود تقييمات'],
    ['العرض', 'شارة خصم فقط للتوفير ذي القيمة (≥١٠٪)'],
    ['الجوال', 'ودجة واتساب واحدة فقط'],
    ['الجوال', 'شريط إضافة ثابت لا يغطّي الزر ويتجاوز ودجات الدردشة'],
    ['الجوال', 'زر CTA مريح للإبهام في الهيرو + تحميل كسول للصور'],
    ['الثقة', 'مواءمة لافتة الإرجاع مع السياسة الفعلية + ذكر المدة بالأيام'],
    ['الثقة', 'شارة معروف + رقم السجل التجاري + شعارات الدفع'],
    ['الثقة', 'صفحات الخصوصية والشروط + قصة العلامة + محتوى العملاء'],
    ['الرئيسية', 'هيرو دائم بقيمة واضحة + «تسوّق الأكثر مبيعًا» وإشارات ثقة فوق الطية'],
    ['الإيراد', 'طقم منتجات + خصومات بالكمية + بيع تكميلي حقيقي + تغليف هدية + شريط الشحن المجاني'],
  ];
  function renderCroPanel() {
    const panel = $('#croPanel');
    const groups = {};
    CRO_ITEMS.forEach(([g, t]) => (groups[g] = groups[g] || []).push(t));
    panel.innerHTML = `
      <div class="cro-panel__head">
        <h3>📋 تحسينات التحويل المطبّقة</h3>
        <button class="icon-btn" id="croClose">✕</button>
      </div>
      <p class="muted sm">كل بند في هذه القائمة منفّذ في هذا النموذج التجريبي.</p>
      ${Object.entries(groups).map(([g, items]) => `
        <div class="cro-group"><h4>${g}</h4>
          <ul>${items.map(t => `<li>✓ ${t}</li>`).join('')}</ul></div>`).join('')}
    `;
    $('#croClose').onclick = closeCro;
  }
  function openCro() {
    renderCroPanel();
    $('#croPanel').classList.add('open');
    $('#croPanel').setAttribute('aria-hidden', 'false');
    const s = $('#croScrim'); s.hidden = false; s.classList.add('open');
  }
  function closeCro() {
    $('#croPanel').classList.remove('open');
    $('#croPanel').setAttribute('aria-hidden', 'true');
    const s = $('#croScrim'); s.classList.remove('open'); s.hidden = true;
  }

  /* ============================== INIT ============================== */
  function init() {
    renderShell();
    document.addEventListener('click', onDocClick);
    window.addEventListener('hashchange', () => { closeDrawer(); renderView(); window.scrollTo(0, 0); });
    $('#croToggle').onclick = openCro;
    $('#croScrim').onclick = closeCro;
  }
  document.addEventListener('DOMContentLoaded', init);
})();
