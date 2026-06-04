# الرشيد للعود — نموذج المتجر التجريبي (CRO Prototype)

A **virtual mock storefront** for متجر الرشيد للعود والعطور, built to *see and
test* the conversion-rate (CRO) improvements **before** touching the live
`alrsheedoud.com`. It is fully self-contained — no build step, no dependencies,
no backend, no real payments.

> This mock is intentionally separate from the UTM/Naming Studio in the repo
> root. It lives entirely under `mock/` and changes nothing about that tool.

## Run it

Just open the file in a browser:

```
mock/index.html      ← double-click, or
npm run serve        ← then visit http://localhost:8080/mock/
```

Click **📋 لوحة التحسينات** (top banner) to see a live checklist of every CRO
item implemented. Resize the window (or use device toolbar) to test the mobile
behaviours.

## What to try

- **Add to cart without picking a weight** → inline error appears *next to the
  button* (not an off-screen toast).
- **Open the cart drawer / cart page** → free-shipping progress bar toward 300 ر.س,
  quantity edits, discount code (`OUD10` = 10%, `WELCOME` = 5%), cross-sell.
- **Go to checkout** → "الشراء كزائر" is the primary top button, الحي/الرمز البريدي
  are optional, persistent order summary + SSL/payment badges, and the discount
  popup is suppressed while you're in the funnel.
- **Browse the shop** → sold-out items sink to the bottom; only ≥10% discounts
  show a badge; products with no reviews show no empty stars.
- **On mobile** → one WhatsApp widget, a sticky add-to-cart bar that appears
  after scrolling and never overlaps the chat widget.

## CRO recommendation → where it lives

| Area | Recommendation | Implemented in |
|------|----------------|----------------|
| Checkout | Guest checkout primary, no forced-login wall | `app.js` `viewCheckout()` |
| Checkout | Cart page/drawer between PDP & checkout | `viewCart()`, `cartDrawer()` |
| Checkout | الحي / الرمز البريدي optional | `viewCheckout()` address form |
| Checkout | Suppress discount popup inside funnel | `maybeShowPopup()` |
| Checkout | Persistent summary + SSL badges | `summary--sticky`, `.ssl-row` |
| Checkout | Mada/Apple Pay + Tabby/Tamara express | `.express`, `paymentLogos()` |
| PDP | Inline variant error by the ATC button | `wirePDP()` `#variantErr` |
| PDP | Hide internal SKU | `viewProduct()` (no SKU rendered) |
| PDP | Video / scale / lifestyle media | `pdp__thumbs`, gallery |
| PDP | Benefit-led copy | `blurb` + `.benefits` |
| PDP | Size guide + delivery estimator | `.size-guide`, `deliveryRange()` |
| PDP | Populated Q&A | `qaBlock()` |
| Merch | Sold-out sink to bottom | `viewShop()` sort |
| Merch | Hide empty-star ratings | `stars()` |
| Merch | Discount badge only ≥10% | `meaningfulDiscount()` |
| Mobile | Single WhatsApp widget | `mobileWidgets()` |
| Mobile | Sticky ATC clears widgets, never covers CTA | `.sticky-buy`, `.wa-fab` |
| Mobile | Thumb-friendly hero CTA + lazy images | `.hero__cta` (CSS placeholders are lightweight) |
| Trust | Returns banner matches policy + window in days | `.value-props`, `viewPolicy('returns')` |
| Trust | Maroof + CR number + payment logos | `footer()` |
| Trust | Privacy / Terms / brand story / UGC | `viewPolicy()`, `viewStory()` |
| Home | Evergreen value-prop hero + bestseller CTA | `viewHome()` `.hero` |
| Home | Trust signals above the fold | `.trust-strip` |
| AOV | Bundles | `BUNDLES`, `viewBundle()` |
| AOV | Quantity breaks | `lineUnitPrice()`, `.qty-breaks` |
| AOV | True complementary cross-sell | `crossSell`, `crossSellStrip()` |
| AOV | Gift-wrap upsell | `.giftwrap-opt` |
| AOV | Free-shipping nudge in cart | `freeShipBar()` |

## Notes for the live build

- Product images here are CSS/emoji placeholders so the mock ships zero binary
  assets. Swap the `art` fields in `data.js` for real photo/video URLs.
- Prices, ratings, Maroof/CR numbers are illustrative placeholders.
- This is front-end only — no real cart persistence beyond `localStorage`, no
  payment processing.
