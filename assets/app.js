/**
 * AL RSHEED OUD — UTM & Naming Studio (browser UI).
 * Imports the exact same logic the Node tests cover, so the tool can
 * never build a name it would later reject.
 */
import {
  CHANNELS, GA4_CHANNEL_RULES, PLATFORMS, PRODUCTS, FUNNELS, OBJECTIVES,
  AUDIENCES, PLACEMENTS, GEOS, CREATIVE_TYPES, ANGLES, GLOBAL_RULES,
} from '../src/dictionaries.js';
import {
  buildCampaignName, buildAdSetName, buildAdName, buildUtmUrl,
  currentYyyymm, LOOKER_FORMULAS,
} from '../src/naming.js';
import { validateName, validateUrl } from '../src/validate.js';

const $ = (id) => document.getElementById(id);
const el = (tag, attrs = {}, children = []) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') n.className = v;
    else if (k === 'html') n.innerHTML = v;
    else if (k === 'text') n.textContent = v;
    else if (v !== false && v != null) n.setAttribute(k, v);
  }
  for (const c of [].concat(children)) if (c) n.append(c);
  return n;
};

/** Fill a <select> from a dictionary. `labelFn` builds the option text. */
function fillSelect(sel, dict, labelFn) {
  sel.innerHTML = '';
  for (const key of Object.keys(dict)) {
    sel.append(el('option', { value: key }, labelFn(key, dict[key])));
  }
}

/* ------------------------------------------------------------------ */
/* Tabs                                                                */
/* ------------------------------------------------------------------ */
function initTabs() {
  const tabs = [...document.querySelectorAll('.tab')];
  const panels = [...document.querySelectorAll('.panel')];
  const show = (name) => {
    tabs.forEach((t) => t.classList.toggle('active', t.dataset.tab === name));
    panels.forEach((p) => (p.hidden = p.dataset.panel !== name));
    location.hash = name;
  };
  tabs.forEach((t) => t.addEventListener('click', () => show(t.dataset.tab)));
  const initial = (location.hash || '#name').slice(1);
  show(tabs.some((t) => t.dataset.tab === initial) ? initial : 'name');
  return { show };
}

/* ------------------------------------------------------------------ */
/* Copy + toast                                                        */
/* ------------------------------------------------------------------ */
let toastTimer;
function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.hidden = true), 1600);
}
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = el('textarea', { style: 'position:fixed;opacity:0' });
    ta.value = text; document.body.append(ta); ta.select();
    document.execCommand('copy'); ta.remove();
  }
  toast('Copied ✓');
}
function initCopyButtons() {
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-copy]');
    if (!btn) return;
    const node = $(btn.dataset.copy);
    const text = node.value !== undefined && node.value !== '' ? node.value : node.textContent;
    if (text) copyText(text);
  });
}

/* ------------------------------------------------------------------ */
/* Name Builder                                                        */
/* ------------------------------------------------------------------ */
function initNameBuilder(nav) {
  const withName = (k, o) => `${k} — ${o.en || o.label || o}`;
  fillSelect($('n_platform'), PLATFORMS, (k, v) => `${k} — ${v}`);
  fillSelect($('n_funnel'), FUNNELS, withName);
  fillSelect($('n_product'), PRODUCTS, (k, v) => `${k} — ${v.en}`);
  fillSelect($('n_objective'), OBJECTIVES, (k, v) => `${k} — ${v}`);
  fillSelect($('n_audience'), AUDIENCES, (k, v) => `${k} — ${v}`);
  fillSelect($('n_placement'), PLACEMENTS, (k, v) => `${k} — ${v}`);
  fillSelect($('n_geo'), GEOS, (k, v) => `${k} — ${v}`);
  fillSelect($('n_ad_product'), PRODUCTS, (k, v) => `${k} — ${v.en}`);
  fillSelect($('n_type'), CREATIVE_TYPES, (k, v) => `${k} — ${v}`);
  fillSelect($('n_angle'), ANGLES, (k, v) => `${k} — ${v}`);

  $('n_yyyymm').value = currentYyyymm();
  // sensible defaults that reproduce the worked example
  $('n_product').value = 'oudhindi';
  $('n_ad_product').value = 'oudhindi';
  $('n_audience').value = 'lkl3';

  const ids = ['n_platform', 'n_funnel', 'n_product', 'n_objective', 'n_yyyymm',
    'n_audience', 'n_placement', 'n_geo', 'n_ad_product', 'n_type', 'n_angle', 'n_version'];

  function render() {
    const campaign = buildCampaignName({
      platform: $('n_platform').value, funnel: $('n_funnel').value,
      product: $('n_product').value, objective: $('n_objective').value, yyyymm: $('n_yyyymm').value,
    });
    const adset = buildAdSetName({
      audience: $('n_audience').value, placement: $('n_placement').value, geo: $('n_geo').value,
    });
    const ad = buildAdName({
      product: $('n_ad_product').value, creativetype: $('n_type').value,
      angle: $('n_angle').value, version: $('n_version').value.trim().toLowerCase(),
    });
    $('out_campaign').textContent = campaign;
    $('out_adset').textContent = adset;
    $('out_ad').textContent = ad;

    // Validate all three and surface a single status line.
    const checks = [
      ['Campaign', validateName(campaign, 'campaign')],
      ['Ad set', validateName(adset, 'adset')],
      ['Ad', validateName(ad, 'ad')],
    ];
    const allIssues = checks.flatMap(([label, r]) => r.issues.map((i) => `${label}: ${i}`));
    const box = $('name_status');
    if (allIssues.length === 0) {
      box.className = 'callout ok';
      box.textContent = '✓ All three names are valid and registry-compliant. Safe to launch.';
    } else {
      box.className = 'callout bad';
      box.innerHTML = '✗ ' + allIssues.join('<br>✗ ');
    }

    // Product-sync reminder (B3): campaign product must equal ad product.
    const syncBox = $('ad_product_sync');
    if ($('n_product').value !== $('n_ad_product').value) {
      syncBox.textContent = `⚠ Campaign product is "${$('n_product').value}" but ad product is "${$('n_ad_product').value}" — B3 says they must match.`;
    } else {
      syncBox.textContent = '';
    }
  }

  ids.forEach((id) => $(id).addEventListener('input', render));
  // keep the two product pickers in sync when the campaign one changes
  $('n_product').addEventListener('change', () => { $('n_ad_product').value = $('n_product').value; render(); });

  $('name_to_utm').addEventListener('click', () => {
    window.__prefillUtm = {
      campaign: $('out_campaign').textContent,
      term: $('out_adset').textContent,
      content: $('out_ad').textContent,
      platformCode: $('n_platform').value,
    };
    nav.show('utm');
    window.dispatchEvent(new CustomEvent('utm-prefill'));
  });

  render();
}

/* ------------------------------------------------------------------ */
/* UTM Builder                                                         */
/* ------------------------------------------------------------------ */
function initUtmBuilder() {
  fillSelect($('u_channel'), CHANNELS, (k, v) => v.label);

  // network-source picker (only for organic_generic)
  const srcSel = $('u_source');
  srcSel.innerHTML = '';
  (CHANNELS.organic_generic.networkOptions || []).forEach((n) => srcSel.append(el('option', { value: n }, n)));

  function currentMode() {
    return document.querySelector('input[name="u_mode"]:checked').value;
  }

  function render() {
    const channelKey = $('u_channel').value;
    const channel = CHANNELS[channelKey];
    const mode = currentMode();

    // channel meta line
    const src = channel.sourceFromNetwork ? '(network)' : channel.source;
    $('u_channel_meta').innerHTML =
      `<code>utm_source=${src}</code> · <code>utm_medium=${channel.medium}</code>` +
      (channel.notes ? `<br><span class="muted">${channel.notes}</span>` : '');

    // show network source only when needed
    $('u_source_wrap').hidden = !channel.sourceFromNetwork;

    // macro mode only makes sense where the platform has macros
    const macroRadio = document.querySelector('input[name="u_mode"][value="macro"]');
    const hasMacros = !!channel.macros;
    macroRadio.disabled = !hasMacros;
    let effectiveMode = mode;
    if (mode === 'macro' && !hasMacros) {
      document.querySelector('input[name="u_mode"][value="manual"]').checked = true;
      effectiveMode = 'manual';
    }
    $('u_manual_fields').style.display = effectiveMode === 'manual' ? '' : 'none';

    const built = buildUtmUrl({
      baseUrl: $('u_base').value,
      channelKey,
      source: srcSel.value,
      mode: effectiveMode,
      campaign: $('u_campaign').value,
      term: $('u_term').value,
      content: $('u_content').value,
    });

    $('u_url').value = built.url;
    $('u_query').textContent = built.query;

    // breakdown table
    const tbl = $('u_breakdown');
    tbl.innerHTML = '';
    for (const [k, v] of Object.entries(built.params)) {
      tbl.append(el('tr', {}, [el('td', { text: k }), el('td', { text: v })]));
    }

    // validate (only meaningful in manual mode; macros are inherently valid)
    const status = $('u_status');
    if (effectiveMode === 'macro') {
      status.className = 'callout warn';
      status.innerHTML = '⚙ Macro mode — paste this into the platform\'s URL/tracking field. The platform fills the real names at click-time.';
    } else {
      const r = validateUrl(built.url || built.query);
      if (r.valid) {
        status.className = 'callout ok';
        status.textContent = '✓ Valid — source/medium from the matrix, all values clean.';
      } else {
        status.className = 'callout bad';
        status.innerHTML = '✗ ' + r.issues.join('<br>✗ ');
      }
    }
  }

  ['u_channel', 'u_base', 'u_campaign', 'u_term', 'u_content', 'u_source'].forEach((id) =>
    $(id).addEventListener('input', render));
  document.querySelectorAll('input[name="u_mode"]').forEach((r) => r.addEventListener('change', render));

  // receive prefill from Name Builder
  window.addEventListener('utm-prefill', () => {
    const p = window.__prefillUtm;
    if (!p) return;
    // map platform code → best channel
    const match = Object.entries(CHANNELS).find(([, c]) => c.platformCode === p.platformCode && !c.sourceFromNetwork);
    if (match) $('u_channel').value = match[0];
    document.querySelector('input[name="u_mode"][value="manual"]').checked = true;
    $('u_campaign').value = p.campaign;
    $('u_term').value = p.term;
    $('u_content').value = p.content;
    render();
  });

  $('u_base').value = 'https://alrsheedoud.com';
  render();
}

/* ------------------------------------------------------------------ */
/* Validator                                                           */
/* ------------------------------------------------------------------ */
function initValidator() {
  function run() {
    const kind = $('v_kind').value;
    const input = $('v_input').value.trim();
    const box = $('v_result');
    if (!input) { box.innerHTML = '<p class="muted">Paste something first.</p>'; return; }

    const result = kind === 'url' ? validateUrl(input) : validateName(input, kind);
    box.innerHTML = '';
    const head = el('div', {
      class: 'result-head ' + (result.valid ? 'ok' : 'bad'),
      text: result.valid ? '✓ PASS — ready to launch' : `✗ ${result.issues.length} issue(s) found`,
    });
    box.append(head);

    if (result.valid) {
      box.append(el('p', { class: 'muted', text: 'Every rule checked out. Lock the name and go.' }));
    } else {
      result.issues.forEach((issue) => {
        box.append(el('div', { class: 'result-line' }, [
          el('span', { class: 'badge bad', text: 'FIX' }),
          el('span', { text: issue }),
        ]));
      });
    }

    // show parsed parts / params for context
    const detail = result.parts || result.params;
    if (detail && Object.keys(detail).length) {
      const tbl = el('table', { class: 'kv' });
      for (const [k, v] of Object.entries(detail)) {
        if (v === undefined) continue;
        tbl.append(el('tr', {}, [el('td', { text: k }), el('td', { text: String(v) })]));
      }
      box.append(tbl);
    }
  }
  $('v_run').addEventListener('click', run);
  $('v_input').addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) run(); });
  document.querySelectorAll('.chip[data-ex]').forEach((c) =>
    c.addEventListener('click', () => {
      $('v_input').value = c.dataset.ex;
      $('v_kind').value = c.dataset.ex.includes('utm_') ? 'url' : 'ad';
      run();
    }));
}

/* ------------------------------------------------------------------ */
/* Registry                                                            */
/* ------------------------------------------------------------------ */
function regTable(title, rows) {
  const wrap = el('div', { class: 'reg-table' });
  wrap.append(el('h3', { text: title }));
  const t = el('table');
  t.append(el('tr', {}, [el('th', { text: 'Code' }), el('th', { text: 'Meaning' }), el('th', { text: 'Arabic' })]));
  for (const [code, meaning, ar] of rows) {
    t.append(el('tr', { class: 'reg-row', 'data-q': `${code} ${meaning} ${ar || ''}`.toLowerCase() }, [
      el('td', { html: `<code>${code}</code>` }),
      el('td', { text: meaning }),
      el('td', { class: 'ar', text: ar || '' }),
    ]));
  }
  wrap.append(t);
  return wrap;
}

function initRegistry() {
  const root = $('registry_tables');
  root.append(regTable('Product codes — LOCKED',
    Object.entries(PRODUCTS).map(([k, v]) => [k, v.en, v.ar])));
  root.append(regTable('Platform codes', Object.entries(PLATFORMS).map(([k, v]) => [k, v, ''])));
  root.append(regTable('Funnel stages', Object.entries(FUNNELS).map(([k, v]) => [k, `${v.en} — ${v.use}`, ''])));
  root.append(regTable('Objectives', Object.entries(OBJECTIVES).map(([k, v]) => [k, v, ''])));
  root.append(regTable('Audiences (ad-set)', Object.entries(AUDIENCES).map(([k, v]) => [k, v, ''])));
  root.append(regTable('Placements', Object.entries(PLACEMENTS).map(([k, v]) => [k, v, ''])));
  root.append(regTable('Geo', Object.entries(GEOS).map(([k, v]) => [k, v, ''])));
  root.append(regTable('Creative types', Object.entries(CREATIVE_TYPES).map(([k, v]) => [k, v, ''])));
  root.append(regTable('Creative angles', Object.entries(ANGLES).map(([k, v]) => [k, v, ''])));

  $('reg_search').addEventListener('input', (e) => {
    const q = e.target.value.trim().toLowerCase();
    document.querySelectorAll('.reg-row').forEach((r) => {
      r.hidden = q && !r.dataset.q.includes(q);
    });
  });
}

/* ------------------------------------------------------------------ */
/* Reference                                                           */
/* ------------------------------------------------------------------ */
function initReference() {
  const root = $('reference_content');

  // global rules
  const rules = el('div', { class: 'ref-table' });
  rules.append(el('h3', { text: 'The 9 global rules (non-negotiable)' }));
  const rt = el('table');
  rt.append(el('tr', {}, [el('th', { text: '#' }), el('th', { text: 'Rule' }), el('th', { text: 'Why' })]));
  GLOBAL_RULES.forEach((r, i) => rt.append(el('tr', {}, [
    el('td', { text: String(i + 1) }), el('td', { text: r.rule }), el('td', { class: 'muted', text: r.why }),
  ])));
  rules.append(rt);
  root.append(rules);

  // source/medium matrix
  const matrix = el('div', { class: 'ref-table' });
  matrix.append(el('h3', { text: 'Source × Medium matrix (A2)' }));
  const mt = el('table');
  mt.append(el('tr', {}, [el('th', { text: 'Channel' }), el('th', { text: 'utm_source' }), el('th', { text: 'utm_medium' }), el('th', { text: 'Notes' })]));
  for (const c of Object.values(CHANNELS)) {
    mt.append(el('tr', {}, [
      el('td', { text: c.label }),
      el('td', { html: `<code>${c.sourceFromNetwork ? '(network)' : c.source}</code>` }),
      el('td', { html: `<code>${c.medium}</code>` }),
      el('td', { class: 'muted', text: c.notes || '' }),
    ]));
  }
  matrix.append(mt);
  root.append(matrix);

  // GA4 channel rules
  const ga4 = el('div', { class: 'ref-table' });
  ga4.append(el('h3', { text: 'GA4 custom channel group rules (A5)' }));
  const gt = el('table');
  gt.append(el('tr', {}, [el('th', { text: 'Channel' }), el('th', { text: 'Condition (in order)' })]));
  GA4_CHANNEL_RULES.forEach((r) => gt.append(el('tr', {}, [el('td', { text: r.channel }), el('td', { html: `<code>${r.condition}</code>` })])));
  ga4.append(gt);
  root.append(ga4);

  // Looker formulas
  const looker = el('div', { class: 'ref-table' });
  looker.append(el('h3', { text: 'Looker Studio calculated fields (B4)' }));
  const lt = el('table');
  lt.append(el('tr', {}, [el('th', { text: 'Field' }), el('th', { text: 'Formula' })]));
  for (const [name, formula] of Object.entries(LOOKER_FORMULAS)) {
    const row = el('tr', {}, [el('td', { text: name }), el('td', {}, el('code', { text: formula }))]);
    row.lastChild.style.cursor = 'pointer';
    row.lastChild.title = 'Click to copy';
    row.lastChild.addEventListener('click', () => copyText(formula));
    lt.append(row);
  }
  looker.append(lt);
  root.append(looker);

  // cheat sheet
  const cheat = el('div', { class: 'ref-table' });
  cheat.append(el('h3', { text: 'Quick-reference cheat (pin above your monitor)' }));
  cheat.append(el('div', { class: 'pre', text:
`CAMPAIGN = platform _ funnel _ product _ objective _ yyyymm
AD SET   = audience _ placement _ geo
AD       = product _ type _ angle _ version      <- this is utm_content

UTM      = utm_source(dict) + utm_medium(dict)
         + utm_campaign={{campaign.name}}
         + utm_term={{adset.name}}
         + utm_content={{ad.name}}

LOWERCASE . ASCII . NO SPACES . LOCK PRODUCT CODE . DON'T RENAME LIVE` }));
  root.append(cheat);
}

/* ------------------------------------------------------------------ */
/* Boot                                                                */
/* ------------------------------------------------------------------ */
const nav = initTabs();
initCopyButtons();
initNameBuilder(nav);
initUtmBuilder();
initValidator();
initRegistry();
initReference();
