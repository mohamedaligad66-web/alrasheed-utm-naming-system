/**
 * Name & UTM builders. Pure functions, shared by UI + tests.
 * Build the three level names per the B1 grammar, and assemble the
 * canonical tagged URL per A4.
 */

import { CHANNELS } from './dictionaries.js';

const clean = (s) => String(s ?? '').trim();

/** CAMPAIGN level → {platform}_{funnel}_{product}_{objective}_{yyyymm} */
export function buildCampaignName({ platform, funnel, product, objective, yyyymm }) {
  return [platform, funnel, product, objective, yyyymm].map(clean).join('_');
}

/** AD SET / GROUP → {audience}_{placement}_{geo} */
export function buildAdSetName({ audience, placement, geo }) {
  return [audience, placement, geo].map(clean).join('_');
}

/** AD level → {product}_{creativetype}_{angle}_{version}  (= utm_content) */
export function buildAdName({ product, creativetype, angle, version }) {
  return [product, creativetype, angle, version].map(clean).join('_');
}

/** Current year+month as yyyymm, e.g. 202606. */
export function currentYyyymm(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}${m}`;
}

/**
 * Build a full tagged URL.
 *
 * @param {object} o
 * @param {string} o.baseUrl    landing page (website only!)
 * @param {string} o.channelKey key into CHANNELS (locks source+medium)
 * @param {string} [o.source]   override source (needed for organic_generic)
 * @param {'macro'|'manual'} o.mode
 *   - 'macro'  → campaign/term/content filled with the platform's macros
 *   - 'manual' → use the literal campaign/term/content you pass in
 * @param {string} [o.campaign]
 * @param {string} [o.term]
 * @param {string} [o.content]
 * @returns {{ url:string, query:string, params:object, channel:object }}
 */
export function buildUtmUrl(o) {
  const channel = CHANNELS[o.channelKey];
  if (!channel) throw new Error(`unknown channel "${o.channelKey}"`);

  const source = channel.sourceFromNetwork ? clean(o.source) : channel.source;
  const params = {
    utm_source: source,
    utm_medium: channel.medium,
  };

  if (o.mode === 'macro' && channel.macros) {
    params.utm_campaign = channel.macros.campaign;
    if (channel.macros.term) params.utm_term = channel.macros.term;
    if (channel.macros.content) params.utm_content = channel.macros.content;
    Object.assign(params, channel.macros.extra || {});
  } else {
    if (clean(o.campaign)) params.utm_campaign = clean(o.campaign);
    if (clean(o.term)) params.utm_term = clean(o.term);
    if (clean(o.content)) params.utm_content = clean(o.content);
  }

  const query = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== '')
    .map(([k, v]) => `${k}=${encodeForUtm(v)}`)
    .join('&');

  const base = clean(o.baseUrl);
  let url = query;
  if (base) {
    const sep = base.includes('?') ? '&' : '?';
    url = `${base}${sep}${query}`;
  }

  return { url, query, params, channel };
}

/**
 * Encode a UTM value WITHOUT mangling macro braces. Platforms expect the
 * macros raw, but a real literal value still must be URL-safe.
 */
function encodeForUtm(value) {
  if (
    /\{\{.+?\}\}/.test(value) ||
    /__[A-Z_]+__/.test(value) ||
    /\{[a-z]+\}/.test(value)
  ) {
    return value; // leave macros untouched
  }
  return encodeURIComponent(value);
}

/**
 * Looker Studio calculated fields (B4) — handy to copy straight into a
 * report. Returned as label → formula pairs.
 */
export const LOOKER_FORMULAS = {
  'Product (from utm_content)': "REGEXP_EXTRACT(utm_content, '^([^_]+)')",
  'Creative Type (from utm_content)': "REGEXP_EXTRACT(utm_content, '^[^_]+_([^_]+)')",
  'Angle (from utm_content)': "REGEXP_EXTRACT(utm_content, '^[^_]+_[^_]+_([^_]+)')",
  'Version (from utm_content)': "REGEXP_EXTRACT(utm_content, '_(v[0-9a-z]+)$')",
  'Platform (from utm_campaign)': "REGEXP_EXTRACT(utm_campaign, '^([^_]+)')",
  'Funnel (from utm_campaign)': "REGEXP_EXTRACT(utm_campaign, '^[^_]+_([^_]+)')",
};
