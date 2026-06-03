/**
 * Validation engine — enforces the Part A global rules and the Part B
 * structured codes. Pure functions, no DOM, shared by UI + tests.
 */

import {
  PLATFORMS, PRODUCTS, FUNNELS, OBJECTIVES, AUDIENCES,
  PLACEMENTS, GEOS, CREATIVE_TYPES, ANGLES, CHANNELS,
} from './dictionaries.js';

/** Characters explicitly banned by rule A1.4 (plus space). */
const FORBIDDEN_CHARS = ['&', '?', '=', '#', '%', '/', "'", '"', ' '];

/** A single token value (one segment, or a whole macro). */
export function validateToken(value, { allowMacro = false } = {}) {
  const issues = [];
  if (value === undefined || value === null || value === '') {
    issues.push('empty value');
    return { valid: false, issues };
  }
  // Macros (e.g. {{ad.name}}, __CID_NAME__, {creative}) legitimately
  // contain characters we otherwise ban, so skip char checks for them.
  if (isMacro(value)) {
    if (allowMacro) return { valid: true, issues, isMacro: true };
    issues.push('looks like a dynamic macro — not allowed as a literal value here');
    return { valid: false, issues, isMacro: true };
  }
  if (value !== value.toLowerCase()) {
    issues.push('contains uppercase — must be lowercase only');
  }
  // ASCII-only (rule A1.4). Anything > 0x7F (incl. Arabic) fails.
  if (/[^\x00-\x7F]/.test(value)) {
    issues.push('contains non-ASCII characters (Arabic/emoji)');
  }
  for (const ch of FORBIDDEN_CHARS) {
    if (value.includes(ch)) {
      issues.push(ch === ' ' ? 'contains a space' : `contains forbidden character "${ch}"`);
    }
  }
  return { valid: issues.length === 0, issues };
}

export function isMacro(value) {
  return (
    /\{\{.+?\}\}/.test(value) || // Meta / Snapchat
    /__[A-Z_]+__/.test(value) || // TikTok
    /\{[a-z]+\}/.test(value) // Google ValueTrack
  );
}

/** Build the dictionary lookups used by name validation. */
const DICTS = {
  platform: PLATFORMS,
  funnel: FUNNELS,
  product: PRODUCTS,
  objective: OBJECTIVES,
  audience: AUDIENCES,
  placement: PLACEMENTS,
  geo: GEOS,
  creativetype: CREATIVE_TYPES,
  angle: ANGLES,
};

export function isKnownCode(kind, code) {
  const dict = DICTS[kind];
  return !!dict && Object.prototype.hasOwnProperty.call(dict, code);
}

const YYYYMM = /^\d{6}$/;
const VERSION = /^v[0-9]+[a-z]?(-(9x16|1x1|4x5|16x9))?$/;

/**
 * Validate a structured NAME against its level's segment grammar.
 * level: 'campaign' | 'adset' | 'ad'
 * Returns { valid, issues[], parts{} }.
 */
export function validateName(name, level) {
  const issues = [];
  // First: the token-level character rules apply to the whole string.
  const tok = validateToken(name);
  if (!tok.valid) issues.push(...tok.issues);

  const segments = name.split('_');
  const parts = {};

  if (level === 'campaign') {
    // {platform}_{funnel}_{product}_{objective}_{yyyymm}
    if (segments.length !== 5) {
      issues.push(`campaign name needs 5 segments (platform_funnel_product_objective_yyyymm), got ${segments.length}`);
    }
    const [platform, funnel, product, objective, date] = segments;
    parts.platform = platform; parts.funnel = funnel; parts.product = product;
    parts.objective = objective; parts.yyyymm = date;
    checkCode(issues, 'platform', platform);
    checkCode(issues, 'funnel', funnel);
    checkCode(issues, 'product', product);
    checkCode(issues, 'objective', objective);
    if (date !== undefined && !YYYYMM.test(date)) {
      issues.push(`date segment "${date}" is not yyyymm (6 digits)`);
    }
  } else if (level === 'adset') {
    // {audience}_{placement}_{geo}
    if (segments.length !== 3) {
      issues.push(`ad set name needs 3 segments (audience_placement_geo), got ${segments.length}`);
    }
    const [audience, placement, geo] = segments;
    parts.audience = audience; parts.placement = placement; parts.geo = geo;
    checkCode(issues, 'audience', audience);
    checkCode(issues, 'placement', placement);
    checkCode(issues, 'geo', geo);
  } else if (level === 'ad') {
    // {product}_{creativetype}_{angle}_{version}
    if (segments.length !== 4) {
      issues.push(`ad name needs 4 segments (product_type_angle_version), got ${segments.length}`);
    }
    const [product, type, angle, version] = segments;
    parts.product = product; parts.creativetype = type; parts.angle = angle; parts.version = version;
    checkCode(issues, 'product', product);
    checkCode(issues, 'creativetype', type);
    checkCode(issues, 'angle', angle);
    if (version !== undefined && !VERSION.test(version)) {
      issues.push(`version "${version}" is not valid (use v1, v2, v1a, v1b, optionally -9x16/-1x1/-4x5)`);
    }
  } else {
    issues.push(`unknown level "${level}"`);
  }

  return { valid: issues.length === 0, issues, parts };
}

function checkCode(issues, kind, code) {
  if (code === undefined) return; // missing-segment error already reported
  if (!isKnownCode(kind, code)) {
    issues.push(`${kind} code "${code}" is not in the registry`);
  }
}

/**
 * Validate a full tagged URL or raw UTM query string.
 * Checks: required params present, source+medium come from the matrix,
 * and every value passes the token rules (macros allowed).
 */
export function validateUrl(input) {
  const issues = [];
  const params = parseUtmParams(input);

  const required = ['utm_source', 'utm_medium', 'utm_campaign'];
  for (const key of required) {
    if (!params[key]) issues.push(`missing ${key}`);
  }

  // Token rules on every utm value (macros permitted).
  for (const [key, value] of Object.entries(params)) {
    if (!key.startsWith('utm_')) continue;
    const r = validateToken(value, { allowMacro: true });
    if (!r.valid) {
      for (const i of r.issues) issues.push(`${key}: ${i}`);
    }
  }

  // source + medium must be a real pair from the matrix (skip when macro'd).
  const source = params.utm_source;
  const medium = params.utm_medium;
  if (source && medium && !isMacro(source) && !isMacro(medium)) {
    if (!isValidSourceMedium(source, medium)) {
      issues.push(`source/medium "${source}/${medium}" is not a recognised pair from the A2 matrix`);
    }
  }

  return { valid: issues.length === 0, issues, params };
}

/** True if (source, medium) appears together in the channel matrix. */
export function isValidSourceMedium(source, medium) {
  return Object.values(CHANNELS).some((c) => {
    if (c.medium !== medium) return false;
    if (c.sourceFromNetwork) return (c.networkOptions || []).includes(source);
    return c.source === source;
  });
}

/** Parse a URL or bare query string into a {param: value} map (decoded). */
export function parseUtmParams(input) {
  const out = {};
  let query = String(input).trim();
  const qIndex = query.indexOf('?');
  if (qIndex >= 0) query = query.slice(qIndex + 1);
  query = query.split('#')[0];
  for (const pair of query.split('&')) {
    if (!pair) continue;
    const eq = pair.indexOf('=');
    const key = eq >= 0 ? pair.slice(0, eq) : pair;
    const val = eq >= 0 ? pair.slice(eq + 1) : '';
    try {
      out[decodeURIComponent(key)] = decodeURIComponent(val.replace(/\+/g, ' '));
    } catch {
      out[key] = val; // keep raw if it won't decode (e.g. stray %)
    }
  }
  return out;
}
