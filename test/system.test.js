import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  buildCampaignName, buildAdSetName, buildAdName,
  buildUtmUrl, currentYyyymm, LOOKER_FORMULAS,
} from '../src/naming.js';
import {
  validateToken, validateName, validateUrl,
  isValidSourceMedium, parseUtmParams, isMacro, isKnownCode,
} from '../src/validate.js';
import { PRODUCTS, CHANNELS } from '../src/dictionaries.js';
import { CATALOG } from '../src/catalog.js';

/* ---------------- name builders ---------------- */

test('builds the worked example campaign + ad names (B4)', () => {
  assert.equal(
    buildCampaignName({ platform: 'meta', funnel: 'tof', product: 'oudhindi', objective: 'sales', yyyymm: '202606' }),
    'meta_tof_oudhindi_sales_202606',
  );
  assert.equal(
    buildAdSetName({ audience: 'lkl3', placement: 'feed', geo: 'ksa' }),
    'lkl3_feed_ksa',
  );
  assert.equal(
    buildAdName({ product: 'oudhindi', creativetype: 'vid', angle: 'prb', version: 'v1' }),
    'oudhindi_vid_prb_v1',
  );
});

test('currentYyyymm formats as 6 digits', () => {
  assert.match(currentYyyymm(new Date('2026-06-03')), /^202606$/);
  assert.equal(currentYyyymm(new Date('2026-01-15')), '202601');
});

/* ---------------- token rules ---------------- */

test('token rule flags uppercase, spaces, arabic, symbols', () => {
  assert.equal(validateToken('oudhindi').valid, true);
  assert.equal(validateToken('OudHindi').valid, false);
  assert.equal(validateToken('oud hindi').valid, false);
  assert.equal(validateToken('العود').valid, false);
  assert.equal(validateToken('oud&hindi').valid, false);
  assert.equal(validateToken('').valid, false);
});

test('hyphen inside a segment is allowed', () => {
  assert.equal(validateToken('add-to-cart').valid, true);
  assert.equal(validateToken('int-oud').valid, true);
});

test('macros are accepted only when allowed', () => {
  assert.equal(validateToken('{{ad.name}}', { allowMacro: true }).valid, true);
  assert.equal(validateToken('__CID_NAME__', { allowMacro: true }).valid, true);
  assert.equal(validateToken('{creative}', { allowMacro: true }).valid, true);
  assert.equal(validateToken('{{ad.name}}').valid, false); // not allowed by default
});

/* ---------------- structured name validation ---------------- */

test('valid campaign / adset / ad names pass', () => {
  assert.equal(validateName('meta_tof_oudhindi_sales_202606', 'campaign').valid, true);
  assert.equal(validateName('lkl3_feed_ksa', 'adset').valid, true);
  assert.equal(validateName('oudhindi_vid_prb_v1', 'ad').valid, true);
});

test('unknown product code is rejected', () => {
  const r = validateName('meta_tof_oud_hindi_sales_202606', 'campaign');
  assert.equal(r.valid, false);
  // "oud" is not a registry product; also wrong segment count
  assert.ok(r.issues.some((i) => i.includes('not in the registry') || i.includes('segments')));
});

test('bad date and bad version are caught', () => {
  assert.ok(validateName('meta_tof_oudhindi_sales_2026', 'campaign').issues.some((i) => i.includes('yyyymm')));
  assert.ok(validateName('oudhindi_vid_prb_version1', 'ad').issues.some((i) => i.includes('version')));
});

test('version split-test and aspect-ratio variants are valid', () => {
  assert.equal(validateName('oudhindi_vid_prb_v1a', 'ad').valid, true);
  assert.equal(validateName('oudhindi_vid_prb_v2-9x16', 'ad').valid, true);
});

test('uppercase in a name fails (case fragmentation guard)', () => {
  assert.equal(validateName('oudhindi_VID_prb_v1', 'ad').valid, false);
});

/* ---------------- UTM builder ---------------- */

test('macro mode produces Meta live setup (A4)', () => {
  const { params } = buildUtmUrl({ baseUrl: 'https://alrsheedoud.com', channelKey: 'meta_paid', mode: 'macro' });
  assert.equal(params.utm_source, 'meta');
  assert.equal(params.utm_medium, 'paid_social');
  assert.equal(params.utm_campaign, '{{campaign.name}}');
  assert.equal(params.utm_term, '{{adset.name}}');
  assert.equal(params.utm_content, '{{ad.name}}');
  assert.equal(params.plc, '{{site_source_name}}');
});

test('macro braces are NOT url-encoded but real values ARE', () => {
  const macro = buildUtmUrl({ baseUrl: 'https://x.com', channelKey: 'tiktok_paid', mode: 'macro' });
  assert.ok(macro.url.includes('__CAMPAIGN_NAME__'));
  assert.ok(!macro.url.includes('%7B'));

  const manual = buildUtmUrl({
    baseUrl: 'https://x.com', channelKey: 'email', mode: 'manual',
    campaign: 'newsletter eid', // space should be encoded
  });
  assert.ok(manual.url.includes('newsletter%20eid') || manual.url.includes('newsletter+eid'));
});

test('manual mode assembles the canonical template', () => {
  const { url } = buildUtmUrl({
    baseUrl: 'https://alrsheedoud.com/p', channelKey: 'snapchat_paid', mode: 'manual',
    campaign: 'sc_bof_dehnoud_sales_202606', term: 'rtg-web_story_ksa', content: 'dehnoud_crs_off_v2',
  });
  assert.ok(url.startsWith('https://alrsheedoud.com/p?'));
  assert.ok(url.includes('utm_source=snapchat'));
  assert.ok(url.includes('utm_medium=paid_social'));
  assert.ok(url.includes('utm_content=dehnoud_crs_off_v2'));
});

test('organic generic requires a network source', () => {
  const { params } = buildUtmUrl({
    baseUrl: 'https://x.com', channelKey: 'organic_generic', mode: 'manual',
    source: 'tiktok', campaign: 'bio_link_202606', content: 'mabkhara_vid_edu_v1',
  });
  assert.equal(params.utm_source, 'tiktok');
  assert.equal(params.utm_medium, 'organic_social');
});

test('extra query on baseUrl uses & not ?', () => {
  const { url } = buildUtmUrl({ baseUrl: 'https://x.com/p?ref=a', channelKey: 'sms', mode: 'manual', campaign: 'flash_sale_202606' });
  assert.ok(url.includes('?ref=a&utm_source=sms'));
});

/* ---------------- url validation ---------------- */

test('round-trips a built url through the validator', () => {
  const { url } = buildUtmUrl({
    baseUrl: 'https://alrsheedoud.com', channelKey: 'meta_paid', mode: 'manual',
    campaign: 'meta_tof_oudhindi_sales_202606', term: 'lkl3_feed_ksa', content: 'oudhindi_vid_prb_v1',
  });
  const r = validateUrl(url);
  assert.equal(r.valid, true, r.issues.join('; '));
});

test('validator catches a free-typed bad source/medium', () => {
  const r = validateUrl('https://x.com?utm_source=Meta&utm_medium=social&utm_campaign=test');
  assert.equal(r.valid, false);
  assert.ok(r.issues.some((i) => i.includes('matrix') || i.toLowerCase().includes('uppercase')));
});

test('validator flags missing required params', () => {
  const r = validateUrl('https://x.com?utm_source=meta');
  assert.ok(r.issues.includes('missing utm_medium'));
  assert.ok(r.issues.includes('missing utm_campaign'));
});

test('source/medium matrix membership', () => {
  assert.equal(isValidSourceMedium('meta', 'paid_social'), true);
  assert.equal(isValidSourceMedium('google', 'cpc'), true);
  assert.equal(isValidSourceMedium('tiktok', 'organic_social'), true);
  assert.equal(isValidSourceMedium('meta', 'cpc'), false);
});

test('parseUtmParams decodes and ignores fragment', () => {
  const p = parseUtmParams('https://x.com/p?utm_source=meta&utm_campaign=a%20b#frag');
  assert.equal(p.utm_source, 'meta');
  assert.equal(p.utm_campaign, 'a b');
});

/* ---------------- registry integrity ---------------- */

test('every channel macro set targets a real platform', () => {
  for (const [key, c] of Object.entries(CHANNELS)) {
    assert.ok(c.medium, `${key} missing medium`);
    if (!c.sourceFromNetwork) assert.ok(c.source, `${key} missing source`);
  }
});

test('product registry has no spaces/uppercase in any code (B2 lock)', () => {
  for (const code of Object.keys(PRODUCTS)) {
    assert.equal(validateToken(code).valid, true, `bad product code ${code}`);
  }
});

test('isKnownCode resolves registry membership', () => {
  assert.equal(isKnownCode('product', 'oudhindi'), true);
  assert.equal(isKnownCode('product', 'nope'), false);
  assert.equal(isKnownCode('angle', 'prb'), true);
});

test('LOOKER_FORMULAS extract the right tokens conceptually', () => {
  assert.ok(LOOKER_FORMULAS['Product (from utm_content)'].includes('REGEXP_EXTRACT'));
  assert.equal(Object.keys(LOOKER_FORMULAS).length, 6);
});

/* ---------------- real catalog integrity ---------------- */

test('catalog is non-empty and well-formed', () => {
  assert.ok(CATALOG.length > 100, `expected a real catalog, got ${CATALOG.length}`);
  for (const p of CATALOG) {
    assert.ok(p.ar || p.en, 'product needs a name');
    assert.ok(typeof p.family === 'string' && p.family, 'product needs a family');
  }
});

test('every catalog family resolves to a real family code in the registry', () => {
  for (const p of CATALOG) {
    assert.ok(isKnownCode('product', p.family),
      `catalog product "${p.ar || p.en}" maps to unknown family "${p.family}"`);
  }
});

test('every catalog family produces a valid campaign + ad name', () => {
  const families = [...new Set(CATALOG.map((p) => p.family))];
  for (const fam of families) {
    const c = buildCampaignName({ platform: 'meta', funnel: 'tof', product: fam, objective: 'sales', yyyymm: '202606' });
    const ad = buildAdName({ product: fam, creativetype: 'vid', angle: 'prb', version: 'v1' });
    assert.equal(validateName(c, 'campaign').valid, true, `bad campaign for ${fam}: ${c}`);
    assert.equal(validateName(ad, 'ad').valid, true, `bad ad for ${fam}: ${ad}`);
  }
});

test('isMacro detects all three platform syntaxes', () => {
  assert.equal(isMacro('{{campaign.name}}'), true);
  assert.equal(isMacro('__AID_NAME__'), true);
  assert.equal(isMacro('{campaignid}'), true);
  assert.equal(isMacro('meta_tof_oudhindi_sales_202606'), false);
});
