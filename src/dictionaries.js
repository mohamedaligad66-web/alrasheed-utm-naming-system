/**
 * AL RSHEED OUD — Naming Registry (single source of truth)
 * متجر الرشيد للعود والعطور
 *
 * Every code used anywhere in the system is born here and ONLY here.
 * A code is valid only if it exists in this file. Extending the system
 * = adding a row here, then it works everywhere (builder, validator, UI).
 *
 * This module is consumed unchanged by the browser app and the Node tests,
 * so the rules can never drift between "what the tool builds" and
 * "what the tool validates".
 */

/* ------------------------------------------------------------------ */
/* PART A — UTM dictionaries                                          */
/* ------------------------------------------------------------------ */

/**
 * Master Source x Medium matrix (A2). Keyed by a stable channel id.
 * `source` / `medium` are LOCKED — never free-typed in the UI.
 * `macros` holds the platform's dynamic auto-population tokens (A3).
 * `sourceFromNetwork: true` means the real network is the source
 * (generic organic social) and must be chosen by the user.
 */
export const CHANNELS = {
  meta_paid: {
    label: 'Meta (paid)',
    labelAr: 'ميتا (مدفوع)',
    source: 'meta',
    medium: 'paid_social',
    platformCode: 'meta',
    notes: 'One unified source for all Meta paid. Split FB vs IG via {{site_source_name}}.',
    macros: {
      campaign: '{{campaign.name}}',
      term: '{{adset.name}}',
      content: '{{ad.name}}',
      extra: { plc: '{{site_source_name}}' },
    },
  },
  facebook_organic: {
    label: 'Facebook (organic)',
    labelAr: 'فيسبوك (عضوي)',
    source: 'facebook',
    medium: 'organic_social',
    platformCode: 'org',
    notes: 'Unpaid posts / page links.',
  },
  instagram_organic: {
    label: 'Instagram (organic)',
    labelAr: 'انستقرام (عضوي)',
    source: 'instagram',
    medium: 'organic_social',
    platformCode: 'org',
    notes: 'Bio link, stories, unpaid posts.',
  },
  snapchat_paid: {
    label: 'Snapchat (paid)',
    labelAr: 'سناب شات (مدفوع)',
    source: 'snapchat',
    medium: 'paid_social',
    platformCode: 'sc',
    macros: {
      campaign: '{{campaign.name}}',
      term: '{{adSet.name}}',
      content: '{{ad.name}}',
    },
    notes: 'Creatives are immutable once bound to an ad — verify UTM before launch.',
  },
  tiktok_paid: {
    label: 'TikTok (paid)',
    labelAr: 'تيك توك (مدفوع)',
    source: 'tiktok',
    medium: 'paid_social',
    platformCode: 'tt',
    macros: {
      campaign: '__CAMPAIGN_NAME__',
      term: '__AID_NAME__',
      content: '__CID_NAME__',
      extra: { plc: '__PLACEMENT__' },
    },
    notes: 'DOUBLE underscores both sides; single underscore is ignored.',
  },
  tiktok_organic: {
    label: 'TikTok (organic)',
    labelAr: 'تيك توك (عضوي)',
    source: 'tiktok',
    medium: 'organic_social',
    platformCode: 'org',
    notes: 'Unpaid posts / bio link.',
  },
  google_search: {
    label: 'Google Ads — Search',
    labelAr: 'جوجل — بحث',
    source: 'google',
    medium: 'cpc',
    platformCode: 'gg',
    macros: {
      campaign: '{campaignid}',
      term: '{keyword}',
      content: '{creative}',
    },
    notes: 'Keep auto-tagging ON. → GA4 "Paid Search".',
  },
  google_shopping: {
    label: 'Google Ads — Shopping / PMax',
    labelAr: 'جوجل — تسوق / بيرفورمانس ماكس',
    source: 'google',
    medium: 'cpc',
    platformCode: 'gg',
    notes: 'Keep cpc; segment by campaign name.',
  },
  google_display: {
    label: 'Google Ads — Display / Demand Gen',
    labelAr: 'جوجل — عرض / ديماند جين',
    source: 'google',
    medium: 'display',
    platformCode: 'gg',
    notes: '→ GA4 "Display".',
  },
  youtube_paid: {
    label: 'YouTube (paid / Google Ads)',
    labelAr: 'يوتيوب (مدفوع)',
    source: 'youtube',
    medium: 'cpc',
    platformCode: 'yt',
    notes: '→ GA4 "Paid Video".',
  },
  youtube_organic: {
    label: 'YouTube (organic)',
    labelAr: 'يوتيوب (عضوي)',
    source: 'youtube',
    medium: 'organic_video',
    platformCode: 'yt',
    notes: 'Description / pinned links.',
  },
  email: {
    label: 'Email',
    labelAr: 'البريد الإلكتروني',
    source: 'email',
    medium: 'email',
    platformCode: 'em',
    notes: 'Optionally use ESP name as source (e.g. klaviyo).',
  },
  sms: {
    label: 'SMS',
    labelAr: 'رسائل نصية',
    source: 'sms',
    medium: 'sms',
    platformCode: 'sms',
    notes: 'Optionally provider name as source (e.g. unifonic).',
  },
  whatsapp: {
    label: 'WhatsApp',
    labelAr: 'واتساب',
    source: 'whatsapp',
    medium: 'messaging',
    platformCode: 'wa',
    notes: 'Broadcasts, catalog links, click-to-site. Lands in Unassigned without custom channel group.',
  },
  influencer: {
    label: 'Influencer',
    labelAr: 'مؤثرين',
    source: 'influencer',
    medium: 'influencer',
    platformCode: 'inf',
    notes: 'Add the handle in utm_campaign (e.g. inf_aljohara_202606).',
  },
  affiliate: {
    label: 'Affiliate',
    labelAr: 'شركاء العمولة',
    source: 'affiliate',
    medium: 'affiliate',
    platformCode: 'aff',
    notes: 'Add partner ID in utm_campaign.',
  },
  organic_generic: {
    label: 'Organic Social (generic)',
    labelAr: 'سوشيال عضوي (عام)',
    source: '', // chosen by user — the real network
    medium: 'organic_social',
    platformCode: 'org',
    sourceFromNetwork: true,
    networkOptions: ['instagram', 'tiktok', 'facebook', 'snapchat', 'youtube'],
    notes: 'Always name the real network as source.',
  },
};

/** GA4 custom channel group rules (A5) — for the reference screen. */
export const GA4_CHANNEL_RULES = [
  { channel: 'Influencer', condition: 'medium = influencer' },
  { channel: 'WhatsApp / Messaging', condition: 'medium = messaging OR source = whatsapp' },
  { channel: 'Organic Social', condition: 'medium = organic_social' },
  { channel: 'Paid Social', condition: 'medium = paid_social' },
  { channel: 'Paid Search', condition: 'medium = cpc AND source = google' },
  { channel: 'Email', condition: 'medium = email' },
  { channel: 'SMS', condition: 'medium = sms' },
  { channel: 'Affiliate', condition: 'medium = affiliate' },
];

/* ------------------------------------------------------------------ */
/* PART B — Naming dictionaries                                       */
/* ------------------------------------------------------------------ */

/** Platform codes (B2). */
export const PLATFORMS = {
  meta: 'Meta (FB/IG paid)',
  sc: 'Snapchat',
  tt: 'TikTok',
  gg: 'Google Ads (Search/Shopping/PMax)',
  yt: 'YouTube',
  em: 'Email',
  sms: 'SMS',
  wa: 'WhatsApp',
  inf: 'Influencer',
  aff: 'Affiliate',
  org: 'Organic social',
};

/**
 * Product codes — LOCKED. Identical in every system. Never re-spell.
 * Built from the live al rsheed oud catalog. Arabic → locked ASCII.
 */
export const PRODUCTS = {
  oudhindi: { en: 'Indian Oud', ar: 'العود الهندي' },
  oudsailani: { en: 'Ceylon / Sailani Oud', ar: 'العود السيلاني' },
  oudaryani: { en: 'Aryani Oud', ar: 'العود الارياني' },
  oudkala: { en: 'Kalamantan Oud', ar: 'عود كلمنتان طبيعي' },
  oudmoroccan: { en: 'Moroccan Asqoun Oud', ar: 'العود المروكي الاصقون' },
  oudcambodi: { en: 'Cambodian Oud', ar: 'العود الكمبودي' },
  oudnatural: { en: 'Natural Oud (unspecified type)', ar: 'العود الطبيعي' },
  oudenhanced: { en: 'Enhanced/Treated Oud', ar: 'العود المحسّن' },
  dehnoud: { en: 'Dehn Al Oud (oud oil)', ar: 'دهن العود' },
  dehndiwan: { en: 'Mukhallat Al-Diwan oil', ar: 'مخلط الديوان (دهن)' },
  musk: { en: 'Musk', ar: 'المسك' },
  aseel: { en: 'Aseel (musk crystal set)', ar: 'مجموعة أصيل' },
  perfume: { en: 'Perfumes (spray, general)', ar: 'العطور' },
  perfthari: { en: 'Thari Oud perfume', ar: 'عطر ثري عود' },
  bakhoor: { en: 'Bakhoor / incense', ar: 'البخور' },
  mabkhara: { en: 'Mabkhara (incense burner)', ar: 'مباخر' },
  saffron: { en: 'Saffron', ar: 'الزعفران' },
  accessories: { en: 'Accessories & charcoal', ar: 'اكسسوارات و فحم' },
  giftset: { en: 'Luxury gift set', ar: 'هدايا فاخرة' },
  bundle: { en: 'Bundle / offer', ar: 'العروض' },
};

/** Funnel stage codes. */
export const FUNNELS = {
  tof: { en: 'Top of funnel', use: 'Cold prospecting, awareness' },
  mof: { en: 'Mid funnel', use: 'Engagers, video viewers, traffic' },
  bof: { en: 'Bottom of funnel', use: 'Retargeting, add-to-cart, abandoned' },
  ret: { en: 'Retention', use: 'Existing customers, cross-sell, win-back' },
};

/**
 * Objective codes (the {objective} segment of the campaign name).
 * The spec uses `sales` and `awr`; these are the common set.
 */
export const OBJECTIVES = {
  sales: 'Sales / conversions',
  awr: 'Awareness / reach',
  leads: 'Lead generation',
  traffic: 'Traffic / link clicks',
  eng: 'Engagement',
  catalog: 'Catalog / DPA sales',
};

/** Audience codes (ad-set level). */
export const AUDIENCES = {
  br: 'Broad / no targeting',
  'int-oud': 'Interest: oud/perfume',
  'int-luxury': 'Interest: luxury/gifting',
  lkl1: 'Lookalike 1%',
  lkl3: 'Lookalike 3%',
  'rtg-web': 'Site visitors (retargeting)',
  'rtg-atc': 'Add-to-cart, no purchase',
  'rtg-vv': 'Video viewers',
  'rtg-eng': 'Social engagers',
  crm: 'Customer list / CRM',
  vip: 'High-value / VIP',
  'geo-riyadh': 'Geo: Riyadh',
  'geo-dmm': 'Geo: Dammam branch',
  'geo-ksa': 'Geo: all KSA',
};

/** Placement codes (ad-set level). */
export const PLACEMENTS = {
  feed: 'Feed',
  story: 'Stories / vertical',
  reels: 'Reels',
  explore: 'Explore',
  search: 'Search',
  display: 'Display network',
  pmax: 'Performance Max',
  all: 'All / automatic placements',
};

/** Geo codes (ad-set level). */
export const GEOS = {
  ksa: 'All Saudi Arabia',
  riyadh: 'Riyadh',
  dmm: 'Dammam',
  jeddah: 'Jeddah',
  gulf: 'GCC / Gulf',
};

/** Creative TYPE codes. */
export const CREATIVE_TYPES = {
  vid: 'Video',
  ugc: 'UGC',
  img: 'Image (static)',
  crs: 'Carousel',
  inf: 'Influencer creative',
  sto: 'Story / vertical',
  col: 'Collection / catalog (DPA)',
  gif: 'GIF / motion',
};

/** Creative ANGLE codes. */
export const ANGLES = {
  prb: 'Problem',
  ben: 'Benefit',
  off: 'Offer / discount',
  soc: 'Social proof',
  cmp: 'Comparison',
  urg: 'Urgency / scarcity',
  tst: 'Testimonial / review',
  gft: 'Gifting (Eid, weddings, occasions)',
  her: 'Heritage / authenticity (natural-oud story)',
  lux: 'Luxury / prestige',
  unb: 'Unboxing',
};

/** The 9 global non-negotiable rules (A1), for the reference screen. */
export const GLOBAL_RULES = [
  { rule: 'lowercase only', why: 'GA4 is case-sensitive: Meta and meta become two separate sources.' },
  { rule: 'No spaces — word separator = hyphen "-"', why: 'Spaces become %20 and break reports.' },
  { rule: '"_" separates segments; "-" joins words inside one segment', why: 'Lets you split codes back into columns in Looker.' },
  { rule: 'ASCII only — no Arabic, emoji, or & ? = # % / \' "', why: 'Arabic and symbols corrupt the URL and the GA4 row.' },
  { rule: 'utm_source and utm_medium come ONLY from the fixed dictionary', why: 'This controls your GA4 channel grouping.' },
  { rule: 'utm_campaign / content / term follow the structured codes', why: 'Keeps product/funnel/creative consistent across channels.' },
  { rule: 'Never rename a live campaign/ad — lock the name before launch', why: 'Renaming fractures GA4 + Looker history into two rows.' },
  { rule: 'UTMs go on links to the website ONLY', why: 'Internal/app-store UTMs overwrite the real source and destroy attribution.' },
  { rule: 'Prefer dynamic macros over hand-typing UTMs', why: 'Eliminates typos and keeps platform name = UTM value.' },
];
