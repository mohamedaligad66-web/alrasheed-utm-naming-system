# AL RSHEED OUD — UTM &amp; Naming Studio

**متجر الرشيد للعود والعطور** · An operational tool that turns the UTM
governance & universal ad-naming convention into something media buyers and
analysts actually use every day — not a PDF you forget, but a builder, a
validator, and a single source of truth in one browser tab.

> **The one idea:** name your campaign / ad set / ad following the convention,
> and dynamic macros copy those exact names into the UTM string. The name you
> type once becomes the GA4 campaign, the Looker row, and the link's UTM — all
> byte-for-byte identical. This app makes typing it right the *easy* path.

---

## What it does

| Tool | For whom | What you get |
|------|----------|--------------|
| 🏷️ **Name Builder** | Media buyers | Pick from locked dropdowns → get the exact Campaign / Ad set / Ad names, live-validated. Copy and paste straight into Meta/Snap/TikTok/Google. |
| 🔗 **UTM Builder** | Media buyers | Source & medium auto-locked by channel. Macro mode for paste-into-platform, Manual mode for email/SMS/influencer links. Builds the full tagged URL. |
| ✅ **Validator** | Everyone | Paste any name or URL → pass/fail checklist against all 9 global rules + the registry. Pre-launch QA in two seconds. |
| 📚 **Registry** | Analysts | Browse/search every locked code — the single source of truth. Includes Arabic product names. |
| 📌 **Reference** | Everyone | The rules, the source×medium matrix, GA4 channel-group setup, and copy-ready Looker Studio formulas. |

The Name Builder and Validator share **the exact same logic** (`src/`), so the
tool can never generate a name it would later reject.

---

## Run it

It's a static site — no build step, no dependencies.

```bash
npm run serve        # → http://localhost:8080
```

(ES modules can't load over `file://`, so use the dev server or any static
host. To deploy, push to a host like GitHub Pages — see below.)

### Run the tests

```bash
npm test             # 25 unit tests over the naming + validation engine
```

---

## How the system works (the short version)

```
CAMPAIGN = platform _ funnel _ product _ objective _ yyyymm
AD SET   = audience _ placement _ geo
AD       = product _ type _ angle _ version      ← this IS utm_content

UTM      = utm_source(dict) + utm_medium(dict)
         + utm_campaign={{campaign.name}}
         + utm_term={{adset.name}}
         + utm_content={{ad.name}}

LOWERCASE · ASCII · NO SPACES · LOCK PRODUCT CODE · DON'T RENAME LIVE
```

- **`_` separates segments, `-` joins words inside a segment** (`add-to-cart`).
- **Source & medium come only from the matrix** — the UTM Builder won't let you
  free-type them.
- **The product code is identical** in the campaign name and the ad name, so a
  single Looker dimension reconciles product across every platform.

---

## Extending the system (governance)

A code is valid **only if it exists in the registry**. To add a new audience,
angle, funnel, etc.:

1. Add one row to the matching object in [`src/dictionaries.js`](src/dictionaries.js).
2. That's it — it now appears in the dropdowns, the registry, and is accepted
   by the validator everywhere. No other file changes.

This is what prevents `oudhindi` / `oud_hindi` / `hindioud` drift.

### Products: real catalog → family code

The Name Builder's product field searches the **real store catalog**
([`src/catalog.js`](src/catalog.js), generated from the store export). You pick
an actual product (Arabic or English, searchable), and the campaign/ad **name
uses its locked FAMILY code** — `oudhindi`, `mabkhara`, `dehnoud`, `giftset`,
`perfume`, `bundle`, `accessories`, `saffron`, `oudmoroccan`, `oudsailani`,
`oudkala`, `oudaryani`, `oudcambodi`, `oudnatural`.

This keeps UTMs and Looker clean (a handful of stable codes) while staying tied
to the products you actually sell. Oud is split by **type** (the most valuable
segmentation for the store); everything else rolls up to its category family.

**To refresh after catalog changes:** re-export products from the store and
regenerate `src/catalog.js`. Every catalog entry's family is checked against the
registry by the test suite, so a typo can't slip through.

### Pre-launch QA checklist (built into the Validator)

- [ ] All names lowercase, ASCII, no spaces, `_` between segments
- [ ] Product code matches the registry exactly (campaign name **and** ad name)
- [ ] `utm_source` + `utm_medium` from the matrix (not free-typed)
- [ ] Dynamic macros use the correct syntax for that platform
- [ ] Test one link — confirm GA4 Realtime shows the expected source/medium/campaign/content
- [ ] Snapchat/Email: UTM verified **before** launch (can't be edited after)

---

## Project layout

```
index.html              app shell
assets/
  styles.css            theme
  app.js                UI wiring (imports the shared logic below)
src/
  dictionaries.js       THE REGISTRY — every locked code lives here
  naming.js             name + UTM builders
  validate.js           the rule engine (token, name, URL validation)
test/
  system.test.js        25 unit tests
scripts/
  serve.js              zero-dep static dev server
```

---

## Deploy to GitHub Pages

A workflow is included at `.github/workflows/pages.yml`. Enable Pages
(Settings → Pages → Source: GitHub Actions) and every push to the default
branch publishes the studio. Because it's fully static, it also works on
Netlify, Vercel, Cloudflare Pages, or any S3 bucket.
