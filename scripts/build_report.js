#!/usr/bin/env node
/*
 * build_report.js — deterministic PBIR generator for retail_analytics.Report
 *
 * Implements the approved Design Brief in _brief/report-spec.md:
 *   1. Executive Overview | 2. Product & Margin Drivers |
 *   3. Promo & Time-Intelligence Trends | Store & SKU Detail (hidden drill-through)
 *
 * Re-runnable: IDs are SHA-1 derived from stable keys, so regenerating produces
 * identical files (clean git diffs). Only touches retail_analytics.Report/.
 * Run from repo root:  node scripts/build_report.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..');
const REPORT = path.join(ROOT, 'retail_analytics.Report');
const DEF = path.join(REPORT, 'definition');
const PAGES_DIR = path.join(DEF, 'pages');

const VC_SCHEMA = 'https://developer.microsoft.com/json-schemas/fabric/item/report/definition/visualContainer/2.9.0/schema.json';
const PAGE_SCHEMA = 'https://developer.microsoft.com/json-schemas/fabric/item/report/definition/page/2.2.0/schema.json';

// ---------- ids ----------
const hex = (key, n) => crypto.createHash('sha1').update(key).digest('hex').slice(0, n);
const vid = (page, key) => hex(`visual:${page}:${key}`, 20);
const pid = (key) => hex(`page:${key}`, 20);
const fid = (key) => 'Filter' + hex(`filter:${key}`, 24);

// ---------- expression helpers ----------
const lit = (v) => ({ expr: { Literal: { Value: v } } });
const str = (s) => lit(`'${String(s).replace(/'/g, "''")}'`);
const num = (n) => lit(`${n}D`);
const int = (n) => lit(`${n}L`);
const bool = (b) => lit(b ? 'true' : 'false');
const solid = (hexColor) => ({ solid: { color: str(hexColor) } });
const M = '_Measures';
const colF = (t, c) => ({ Column: { Expression: { SourceRef: { Entity: t } }, Property: c } });
const measF = (m) => ({ Measure: { Expression: { SourceRef: { Entity: M } }, Property: m } });
const projCol = (t, c, displayName) => ({ field: colF(t, c), queryRef: `${t}.${c}`, nativeQueryRef: c, ...(displayName ? { displayName } : {}) });
const projM = (m, displayName) => ({ field: measF(m), queryRef: `${M}.${m}`, nativeQueryRef: m, ...(displayName ? { displayName } : {}) });
const qr = (m) => `${M}.${m}`;

// ---------- design tokens (from Design Brief) ----------
const C = {
  page: '#F4F6F8', tile: '#FFFFFF', border: '#DDE3EA', text: '#252423', sub: '#605E5C',
  navy: '#1F4E79', navyDark: '#0B2E4F', teal: '#2A9D8F', purple: '#6A4C93', grey: '#9AA5B1',
  greyLight: '#B8C7D9', orange: '#E07A1F', red: '#C0392B',
};
const MEASURE_COLOR = {
  'Total Revenue': C.navy, 'Total Gross Profit': C.teal, 'Gross Margin %': C.purple,
  'Average Order Value (AOV)': C.navy, 'Revenue YoY %': C.purple, 'Revenue PY': C.grey,
  'Revenue YoY $': C.navy, 'YTD Revenue': C.navy, 'Revenue 30D Moving Avg': C.navyDark,
  'Promo Revenue Share %': C.orange, 'Promo Unit Lift %': C.orange,
  'Promo Avg Units per Order': C.orange, 'Non-Promo Avg Units per Order': C.grey,
  'Total Units': C.navy, 'Order Count': C.navy,
};
const CATEGORY_COLOR = { Beverages: '#0072B2', Household: '#009E73', 'Personal Care': '#CC79A7', Snacks: '#E69F00' };
const REGION_COLOR = { Central: '#56B4E9', East: '#1F4E79', West: '#009E73' };
const YEAR_COLOR = { 2025: C.grey, 2026: C.navy };

// ---------- grid (1920x1080, 12x12, margin 32, gutter 24, snap 8) ----------
const W = 1920, H = 1080, MARGIN = 32, GUT = 24;
const CW = (W - 2 * MARGIN - 11 * GUT) / 12;
const RH = (H - 2 * MARGIN - 11 * GUT) / 12;
const snap = (v) => Math.round(v / 8) * 8;
function region([c1, r1, c2, r2]) {
  const x1 = snap(MARGIN + (c1 - 1) * (CW + GUT));
  const x2 = snap(MARGIN + (c2 - 1) * (CW + GUT) - GUT);
  const y1 = snap(MARGIN + (r1 - 1) * (RH + GUT));
  const y2 = snap(MARGIN + (r2 - 1) * (RH + GUT) - GUT);
  return { x: x1, y: y1, width: x2 - x1, height: y2 - y1 };
}
// divide a rect into `of` slots along its longer axis, gutter between
function slot(rect, i, of, gutter = GUT) {
  if (rect.width >= rect.height) {
    const w = (rect.width - (of - 1) * gutter) / of;
    const x1 = snap(rect.x + (i - 1) * (w + gutter));
    const x2 = i === of ? rect.x + rect.width : snap(rect.x + (i - 1) * (w + gutter) + w);
    return { ...rect, x: x1, width: x2 - x1 };
  }
  const h = (rect.height - (of - 1) * gutter) / of;
  const y1 = snap(rect.y + (i - 1) * (h + gutter));
  const y2 = i === of ? rect.y + rect.height : snap(rect.y + (i - 1) * (h + gutter) + h);
  return { ...rect, y: y1, height: y2 - y1 };
}

// ---------- shared container formatting ----------
function tileVCO({ title, alt, padding = 12 }) {
  const o = {
    background: [{ properties: { show: bool(true), color: solid(C.tile), transparency: num(0) } }],
    border: [{ properties: { show: bool(true), color: solid(C.border), radius: num(8), width: num(1) } }],
    dropShadow: [{ properties: { show: bool(false) } }],
    visualHeader: [{ properties: { show: bool(false) } }],
    padding: [{ properties: { top: num(padding), bottom: num(padding), left: num(padding), right: num(padding) } }],
  };
  if (title) {
    o.subTitle = [{ properties: { show: bool(false) } }];
    o.title = [{ properties: {
      show: bool(true), text: str(title), fontSize: num(12), fontFamily: str('Segoe UI Semibold'),
      fontColor: solid(C.text), titleWrap: bool(false),
    } }];
  } else {
    o.title = [{ properties: { show: bool(false) } }];
  }
  if (alt) o.general = [{ properties: { altText: str(alt) } }];
  return o;
}
const noChromeVCO = (pad = 0) => ({
  background: [{ properties: { show: bool(false) } }],
  border: [{ properties: { show: bool(false) } }],
  dropShadow: [{ properties: { show: bool(false) } }],
  visualHeader: [{ properties: { show: bool(false) } }],
  title: [{ properties: { show: bool(false) } }],
  padding: [{ properties: { top: num(pad), bottom: num(pad), left: num(pad), right: num(pad) } }],
});

// ---------- visual builders ----------
let Z = 0;
function container(page, key, rect, visual, extra = {}) {
  Z += 1000;
  return {
    $schema: VC_SCHEMA,
    name: vid(page, key),
    position: { x: rect.x, y: rect.y, z: extra.z ?? Z, height: rect.height, width: rect.width, tabOrder: extra.tabOrder ?? Z },
    visual,
    ...(extra.top || {}),
  };
}

function shapeRect(page, key, rect, fill, z) {
  return container(page, key, rect, {
    visualType: 'shape',
    objects: {
      shape: [{ properties: { tileShape: str('rectangle') } }],
      fill: [{ properties: { fillColor: solid(fill), transparency: num(0) }, selector: { id: 'default' } }],
      outline: [{ properties: { show: bool(false) }, selector: { id: 'default' } }],
    },
    visualContainerObjects: noChromeVCO(0),
  }, { z, tabOrder: z });
}

function headerBand(page) {
  return [
    shapeRect(page, 'header_band', { x: 0, y: 0, width: W, height: 108 }, C.tile, 0),
    shapeRect(page, 'header_rule', { x: 0, y: 108, width: W, height: 4 }, C.navy, 1),
  ];
}

function titleBox(page, rect, title, subtitle) {
  return container(page, 'page_title', rect, {
    visualType: 'textbox',
    objects: { general: [{ properties: { paragraphs: [
      { textRuns: [{ value: title, textStyle: { fontFamily: 'Segoe UI Semibold', fontSize: '24px', color: C.navy } }], horizontalTextAlignment: 'left' },
      { textRuns: [{ value: subtitle, textStyle: { fontFamily: 'Segoe UI', fontSize: '12px', color: C.sub } }], horizontalTextAlignment: 'left' },
    ] } }] },
    visualContainerObjects: noChromeVCO(0),
  });
}

function textNote(page, key, rect, text) {
  return container(page, key, rect, {
    visualType: 'textbox',
    objects: { general: [{ properties: { paragraphs: [
      { textRuns: [{ value: text, textStyle: { fontFamily: 'Segoe UI', fontSize: '12px', color: C.sub } }], horizontalTextAlignment: 'left' },
    ] } }] },
    visualContainerObjects: noChromeVCO(0),
  });
}

function slicer(page, key, rect, table, column, header, opts = {}) {
  const objects = {
    data: [{ properties: { mode: str('Dropdown') } }],
    header: [{ properties: { show: bool(true), text: str(header) } }],
  };
  if (opts.singleSelect) {
    objects.selection = [{ properties: { singleSelect: bool(true), strictSingleSelect: bool(true) } }];
  }
  if (opts.defaultValue !== undefined) {
    objects.general = [{ properties: { filter: { filter: {
      Version: 2,
      From: [{ Name: 'd', Entity: table, Type: 0 }],
      Where: [{ Condition: { In: {
        Expressions: [{ Column: { Expression: { SourceRef: { Source: 'd' } }, Property: column } }],
        Values: [[{ Literal: { Value: opts.defaultValue } }]],
      } } }],
    } } } }];
  }
  // Dropdown needs 60px chrome + 8/8 padding = 76 -> 80px. The header band
  // (white, 0-108px) is taller than grid row 1, so slicers sit at y=24..104.
  rect = { ...rect, y: 24, height: 80 };
  return container(page, key, rect, {
    visualType: 'slicer',
    query: { queryState: { Values: { projections: [projCol(table, column)] } } },
    objects,
    visualContainerObjects: {
      background: [{ properties: { show: bool(false) } }],
      border: [{ properties: { show: bool(false) } }],
      visualHeader: [{ properties: { show: bool(false) } }],
      padding: [{ properties: { top: num(8), bottom: num(8), left: num(0), right: num(0) } }],
      general: [{ properties: { altText: str(`${header} filter`) } }],
    },
  });
}

function card(page, key, rect, measure, label, opts = {}) {
  const value = opts.valueSize ?? 26;
  const labelSize = opts.labelSize ?? 12;
  const valueColor = opts.valueColor ?? solid(C.text);
  const objects = {
    value: [{ properties: { fontSize: num(value), fontColor: valueColor, bold: bool(true), labelDisplayUnits: str('1'), ...(opts.blankAs ? { showBlankAs: str(opts.blankAs) } : {}) }, selector: { id: 'default' } }],
    label: [{ properties: { show: bool(true), fontSize: num(labelSize), fontColor: solid(C.sub) }, selector: { id: 'default' } }],
    padding: [{ properties: { paddingUniform: num(opts.innerPad ?? 8) }, selector: { id: 'default' } }],
    layout: [{ properties: { paddingUniform: num(0) }, selector: { id: 'default' } }],
  };
  if (opts.accent !== false) {
    objects.accentBar = [{ properties: { show: bool(true), position: str('Left'), color: solid(MEASURE_COLOR[measure] || C.navy), width: num(4) }, selector: { id: 'default' } }];
  }
  const vco = tileVCO({ alt: opts.alt || `${label} KPI card`, padding: opts.vcoPad ?? 8 });
  vco.spacing = [{ properties: { customizeSpacing: bool(true), verticalSpacing: num(2) }, selector: { id: 'default' } }];
  return container(page, key, rect, {
    visualType: 'cardVisual',
    query: { queryState: { Data: { projections: [projM(measure, label)] } } },
    objects,
    visualContainerObjects: vco,
  });
}

function qaBadge(page, rect) {
  const m = measF('Reconciliation Delta');
  const cmp = (kind, color) => ({ Condition: { Comparison: { ComparisonKind: kind, Left: m, Right: { Literal: { Value: '0D' } } } }, Value: { Literal: { Value: `'${color}'` } } });
  const conditional = { solid: { color: { expr: { Conditional: { Cases: [cmp(0, C.teal), cmp(1, C.red), cmp(3, C.red)] } } } } };
  return card(page, 'qa_badge', rect, 'Reconciliation Delta', 'Reconciliation Δ vs baseline', {
    valueSize: 14, labelSize: 9, valueColor: conditional, accent: false, innerPad: 4, vcoPad: 4,
    alt: 'QA badge: loaded net revenue minus verified baseline of $195,895.61; teal when $0.00',
  });
}

function pageNav(page, rect) {
  return container(page, 'page_nav', rect, {
    visualType: 'pageNavigator',
    objects: {
      pages: [{ properties: { showHiddenPages: bool(false), showTooltipPages: bool(false) } }],
      layout: [{ properties: { orientation: lit('0D'), cellPadding: int(8) } }],
      shape: [
        { properties: { tileShape: str('rectangleRounded'), roundEdge: int(6) } },
        { properties: { tileShape: str('rectangleRounded') }, selector: { id: 'default' } },
      ],
      fill: [
        { properties: { show: bool(true) } },
        { properties: { fillColor: solid(C.tile) }, selector: { id: 'default' } },
        { properties: { fillColor: solid(C.navy) }, selector: { id: 'selected' } },
        { properties: { fillColor: solid('#DCE6F1') }, selector: { id: 'hover' } },
      ],
      text: [
        { properties: { show: bool(true) } },
        { properties: { fontSize: num(10), fontFamily: str('Segoe UI Semibold'), fontColor: solid(C.navy) }, selector: { id: 'default' } },
        { properties: { fontColor: solid('#FFFFFF') }, selector: { id: 'selected' } },
      ],
      outline: [
        { properties: { show: bool(true) } },
        { properties: { lineColor: solid(C.border) }, selector: { id: 'default' } },
      ],
    },
    visualContainerObjects: { ...noChromeVCO(0), general: [{ properties: { altText: str('Page navigation') } }] },
  });
}

function backButton(page, rect) {
  return container(page, 'back_button', rect, {
    visualType: 'actionButton',
    objects: {
      text: [
        { properties: { show: bool(true) } },
        { properties: { text: str('← Back'), fontSize: num(12), fontFamily: str('Segoe UI Semibold'), fontColor: solid('#FFFFFF'), horizontalAlignment: str('center') }, selector: { id: 'default' } },
      ],
      icon: [
        { properties: { show: bool(false) } },
        { properties: { shapeType: str('back'), placement: str('left') }, selector: { id: 'default' } },
      ],
      fill: [
        { properties: { show: bool(true) } },
        { properties: { fillColor: solid(C.navy) }, selector: { id: 'default' } },
      ],
      outline: [{ properties: { show: bool(false) } }],
      shape: [
        { properties: { tileShape: str('rectangleRounded'), roundEdge: int(8) } },
        { properties: { tileShape: str('rectangleRounded') }, selector: { id: 'default' } },
      ],
    },
    visualContainerObjects: {
      background: [{ properties: { show: bool(false) } }],
      border: [{ properties: { show: bool(false) } }],
      visualLink: [{ properties: { show: bool(true), type: str('Back'), tooltip: str('Return to the previous page') } }],
      general: [{ properties: { altText: str('Back to previous page') } }],
    },
    drillFilterOtherVisuals: true,
  }, { top: { howCreated: 'InsertVisualButton' } });
}

const fillByMeasure = (measures) => measures.map((m) => ({ properties: { fill: solid(MEASURE_COLOR[m]) }, selector: { metadata: qr(m) } }));
const fillByValue = (table, column, map, numeric = false) => Object.entries(map).map(([v, color]) => ({
  properties: { fill: solid(color) },
  selector: { data: [{ scopeId: { Comparison: { ComparisonKind: 0, Left: colF(table, column), Right: { Literal: { Value: numeric ? `${v}L` : `'${v}'` } } } } }] },
}));
const sortBy = (field, direction) => ({ sort: [{ field, direction }], isDefaultSort: true });
const labelsK = (show, precision = 1) => [{ properties: { show: bool(show), fontSize: num(9), labelDisplayUnits: num(1000), labelPrecision: int(precision), color: solid(C.text) } }];
const axisFont = { fontSize: num(9), labelColor: solid(C.sub) };
const legend = (show = true) => [{ properties: { show: bool(show), position: str('Top'), fontSize: num(9), labelColor: solid(C.sub) } }];

// ================= PAGES =================
const P1 = pid('executive_overview');
const P2 = pid('product_margin');
const P3 = pid('promo_time');
const P4 = pid('store_sku_detail');

const SUB = 'Synthetic retail data · Jan 2025 – Dec 2026 · Net revenue reconciled to source at $0.00';

function footer(page, nav = true) {
  const out = [qaBadge(page, region([10, 12, 13, 13]))];
  if (nav) out.unshift(pageNav(page, region([1, 12, 10, 13])));
  return out;
}

// ---- Page 1: Executive Overview ----
function page1() {
  Z = 0; const p = P1;
  const v = [...headerBand(p)];
  v.push(titleBox(p, region([1, 1, 7, 2]), 'Executive Overview · Net Revenue, Margin & Channel Mix', SUB));
  const f = region([7, 1, 13, 2]);
  v.push(slicer(p, 'year_slicer', slot(f, 1, 4), 'dim_date', 'Year', 'Year'));
  v.push(slicer(p, 'quarter_slicer', slot(f, 2, 4), 'dim_date', 'Quarter', 'Quarter'));
  v.push(slicer(p, 'region_slicer', slot(f, 3, 4), 'dim_store', 'Region', 'Region'));
  v.push(slicer(p, 'channel_slicer', slot(f, 4, 4), 'fact_sales', 'Channel', 'Channel'));
  const k = region([1, 2, 13, 4]);
  [['Total Revenue', 'Net Revenue'], ['Total Gross Profit', 'Gross Profit'], ['Gross Margin %', 'Gross Margin %'],
    ['Average Order Value (AOV)', 'Avg Order Value'], ['Revenue YoY %', 'Revenue YoY % (pick 1 year)']]
    .forEach(([m, l], i) => v.push(card(p, `kpi_${i}`, slot(k, i + 1, 5), m, l, i === 4 ? { blankAs: '—' } : {})));

  // monthly combo
  v.push(container(p, 'monthly_trend', region([1, 4, 8, 8]), {
    visualType: 'lineClusteredColumnComboChart',
    query: {
      queryState: {
        Category: { projections: [projCol('dim_date', 'MonthName', 'Month')] },
        Series: { projections: [projCol('dim_date', 'Year')] },
        Y: { projections: [projM('Total Revenue', 'Net Revenue')] },
        Y2: { projections: [projM('Gross Margin %')] },
      },
      sortDefinition: sortBy(colF('dim_date', 'MonthName'), 'Ascending'),
    },
    objects: {
      dataPoint: [...fillByValue('dim_date', 'Year', YEAR_COLOR, true), ...fillByMeasure(['Gross Margin %'])],
      lineStyles: [{ properties: { strokeWidth: num(3), showMarker: bool(true), markerSize: num(4) } }],
      labels: [{ properties: { show: bool(false) } }],
      legend: legend(true),
      categoryAxis: [{ properties: { ...axisFont, showAxisTitle: bool(false), concatenateLabels: bool(false) } }],
      valueAxis: [{ properties: { ...axisFont, show: bool(true), showAxisTitle: bool(false), labelDisplayUnits: num(1000), gridlineShow: bool(true), gridlineColor: solid('#EEF1F4'), secShow: bool(true) } }],
    },
    visualContainerObjects: tileVCO({ title: 'Monthly Net Revenue & Gross Margin %', alt: 'Combo chart: monthly net revenue columns for 2025 and 2026 with gross margin percent line.' }),
  }));

  // channel bar
  v.push(container(p, 'channel_bar', region([1, 8, 8, 12]), {
    visualType: 'clusteredBarChart',
    query: {
      queryState: {
        Category: { projections: [projCol('fact_sales', 'Channel')] },
        Y: { projections: [projM('Total Revenue', 'Net Revenue'), projM('Total Gross Profit', 'Gross Profit')] },
      },
      sortDefinition: sortBy(measF('Total Revenue'), 'Descending'),
    },
    objects: {
      dataPoint: fillByMeasure(['Total Revenue', 'Total Gross Profit']),
      labels: labelsK(true),
      legend: legend(true),
      categoryAxis: [{ properties: { ...axisFont, fontSize: num(10) } }],
    },
    visualContainerObjects: tileVCO({ title: 'Net Revenue & Gross Profit by Channel', alt: 'Clustered bar chart: net revenue and gross profit for each sales channel, sorted by revenue.' }),
  }));

  // store ranking (stacked bar, legend = region -> one segment per store)
  v.push(container(p, 'store_ranking', region([8, 4, 13, 12]), {
    visualType: 'barChart',
    query: {
      queryState: {
        Category: { projections: [projCol('dim_store', 'StoreName', 'Store')] },
        Series: { projections: [projCol('dim_store', 'Region')] },
        Y: { projections: [projM('Total Revenue', 'Net Revenue')] },
      },
      sortDefinition: sortBy(measF('Total Revenue'), 'Descending'),
    },
    objects: {
      dataPoint: fillByValue('dim_store', 'Region', REGION_COLOR),
      // stacked bar: one Region segment per store, so the stack total == store value.
      // Segment labels sit inside dark bars; totals render outside in dark text.
      labels: [{ properties: { show: bool(false) } }],
      totals: [{ properties: { show: bool(true), fontSize: num(9), labelDisplayUnits: num(1000), labelPrecision: int(1), color: solid(C.text) } }],
      legend: legend(true),
      categoryAxis: [{ properties: { ...axisFont, fontSize: num(10), maxMarginFactor: int(50) } }],
    },
    visualContainerObjects: tileVCO({ title: 'Net Revenue by Store (color = Region)', alt: 'Bar chart: net revenue for each of 12 stores, colored by region, sorted descending. Right-click a store to drill through.' }),
  }));
  v.push(...footer(p));
  return { name: P1, displayName: '1. Executive Overview', visuals: v };
}

// ---- Page 2: Product & Margin Drivers ----
function page2() {
  Z = 0; const p = P2;
  const v = [...headerBand(p)];
  v.push(titleBox(p, region([1, 1, 8, 2]), 'Product & Margin Drivers · Which SKUs and Formats Earn the Margin', SUB));
  const f = region([8, 1, 13, 2]);
  v.push(slicer(p, 'category_slicer', slot(f, 1, 3), 'dim_product', 'Category', 'Category'));
  v.push(slicer(p, 'format_slicer', slot(f, 2, 3), 'dim_store', 'StoreFormat', 'Store Format'));
  v.push(slicer(p, 'year_slicer', slot(f, 3, 3), 'dim_date', 'Year', 'Year'));

  const values = [['Total Revenue', 'Net Revenue'], ['Total Units', 'Units'], ['Total Gross Profit', 'Gross Profit'],
    ['Gross Margin %', 'GM %'], ['Weighted Avg Unit Price', 'Avg Unit Price'], ['Avg Product Standard Cost', 'Avg Std Cost']];
  const catExpr = colF('dim_product', 'Category');
  v.push(container(p, 'product_matrix', region([1, 2, 8, 12]), {
    visualType: 'pivotTable',
    query: {
      queryState: {
        // active = levels shown on open (Desktop's "Expand to next level"): Category + SubCategory on, Product off
        Rows: { projections: [
          { ...projCol('dim_product', 'Category'), active: true },
          { ...projCol('dim_product', 'SubCategory'), active: true },
          { ...projCol('dim_product', 'ProductName', 'Product'), active: false },
        ] },
        Values: { projections: values.map(([m, l]) => projM(m, l)) },
      },
      sortDefinition: sortBy(measF('Total Revenue'), 'Descending'),
    },
    expansionStates: [{
      roles: ['Rows'],
      levels: [
        // one entry per hierarchy level (all 3) or Desktop discards the state
        // Category level has no isCollapsed => every Category expanded (format Desktop writes for Expand > Entire level)
        { queryRefs: ['dim_product.Category'], identityKeys: [catExpr], isPinned: true },
        { queryRefs: ['dim_product.SubCategory'], isCollapsed: true, identityKeys: [colF('dim_product', 'SubCategory')], isPinned: true },
        { queryRefs: ['dim_product.ProductName'], isCollapsed: true, identityKeys: [colF('dim_product', 'ProductName')], isPinned: true },
      ],
      root: {},
    }],
    objects: {
      columnHeaders: [{ properties: { columnAdjustment: str('growToFit'), autoSizeColumnWidth: bool(true), fontSize: num(10), wordWrap: bool(true) } }],
      rowHeaders: [{ properties: { fontSize: num(10), stepped: bool(true), showExpandCollapseButtons: bool(true), wordWrap: bool(false) } }],
      values: [{ properties: { fontSize: num(10) } }],
      columnFormatting: [{
        properties: { dataBars: {
          positiveColor: solid('#D9CCEB'), negativeColor: solid(C.red), axisColor: solid('#999999'),
          reverseDirection: bool(false), hideText: bool(false),
        } },
        selector: { metadata: qr('Gross Margin %') },
      }],
    },
    visualContainerObjects: tileVCO({ title: 'Category › SubCategory › Product Performance', alt: 'Matrix: revenue, units, gross profit, gross margin percent with data bars, average unit price and standard cost by category, subcategory and product. Right-click a category to drill through.' }),
  }));

  v.push(container(p, 'margin_scatter', region([8, 2, 13, 7]), {
    visualType: 'scatterChart',
    query: { queryState: {
      Category: { projections: [projCol('dim_product', 'ProductName', 'Product')] },
      Series: { projections: [projCol('dim_product', 'Category')] },
      X: { projections: [projM('Total Units', 'Units')] },
      Y: { projections: [projM('Gross Margin %', 'GM %')] },
      Size: { projections: [projM('Total Revenue', 'Net Revenue')] },
    } },
    objects: {
      dataPoint: fillByValue('dim_product', 'Category', CATEGORY_COLOR),
      legend: legend(true),
      categoryAxis: [{ properties: { ...axisFont, showAxisTitle: bool(true), titleText: str('Units'), titleFontSize: num(9) } }],
      valueAxis: [{ properties: { ...axisFont, showAxisTitle: bool(true), titleText: str('Gross Margin %'), titleFontSize: num(9) } }],
    },
    visualContainerObjects: tileVCO({ title: 'Units vs Gross Margin % by Product', alt: 'Scatter chart: one bubble per product, units sold on X, gross margin percent on Y, bubble size is revenue, colored by category.' }),
  }));

  v.push(container(p, 'format_mix', region([8, 7, 13, 12]), {
    visualType: 'columnChart',
    query: {
      queryState: {
        Category: { projections: [projCol('dim_store', 'StoreFormat', 'Store Format')] },
        Series: { projections: [projCol('dim_product', 'Category')] },
        Y: { projections: [projM('Total Gross Profit', 'Gross Profit')] },
      },
      sortDefinition: sortBy(measF('Total Gross Profit'), 'Descending'),
    },
    objects: {
      dataPoint: fillByValue('dim_product', 'Category', CATEGORY_COLOR),
      labels: [{ properties: { show: bool(false) } }],
      legend: legend(true),
      categoryAxis: [{ properties: { ...axisFont, fontSize: num(10) } }],
      valueAxis: [{ properties: { ...axisFont, show: bool(true), labelDisplayUnits: num(1000), gridlineShow: bool(true), gridlineColor: solid('#EEF1F4') } }],
    },
    visualContainerObjects: tileVCO({ title: 'Gross Profit by Store Format & Category', alt: 'Stacked column chart: gross profit by store format, stacked by product category.' }),
  }));
  v.push(...footer(p));
  return { name: P2, displayName: '2. Product & Margin Drivers', visuals: v };
}

// ---- Page 3: Promo & Time-Intelligence Trends ----
function page3() {
  Z = 0; const p = P3;
  const v = [...headerBand(p)];
  v.push(titleBox(p, region([1, 1, 8, 2]), 'Promo & Time Intelligence · Trend, YoY and Promo Basket Lift', SUB));
  const f = region([8, 1, 13, 2]);
  v.push(slicer(p, 'year_slicer', slot(f, 1, 3), 'dim_date', 'Year', 'Year (single)', { singleSelect: true, defaultValue: '2026L' }));
  v.push(slicer(p, 'channel_slicer', slot(f, 2, 3), 'fact_sales', 'Channel', 'Channel'));
  v.push(slicer(p, 'category_slicer', slot(f, 3, 3), 'dim_product', 'Category', 'Category'));
  const k = region([1, 2, 13, 4]);
  [['YTD Revenue', 'YTD Revenue'], ['Revenue PY', 'Revenue PY'], ['Revenue YoY $', 'Revenue YoY $'],
    ['Promo Revenue Share %', 'Promo Revenue Share'], ['Promo Unit Lift %', 'Promo Unit Lift %']]
    .forEach(([m, l], i) => v.push(card(p, `kpi_${i}`, slot(k, i + 1, 5), m, l, { blankAs: '—' })));

  v.push(container(p, 'daily_trend', region([1, 4, 13, 8]), {
    visualType: 'lineChart',
    query: {
      queryState: {
        Category: { projections: [projCol('dim_date', 'Date')] },
        Y: { projections: [projM('Total Revenue', 'Daily Net Revenue'), projM('Revenue 30D Moving Avg', '30-Day Moving Avg')] },
      },
      sortDefinition: sortBy(colF('dim_date', 'Date'), 'Ascending'),
    },
    objects: {
      dataPoint: [
        { properties: { fill: solid(C.greyLight) }, selector: { metadata: qr('Total Revenue') } },
        { properties: { fill: solid(C.navyDark) }, selector: { metadata: qr('Revenue 30D Moving Avg') } },
      ],
      lineStyles: [
        { properties: { lineChartType: str('linear'), areaShow: bool(false), showMarker: bool(false) } },
        { properties: { strokeWidth: num(1) }, selector: { metadata: qr('Total Revenue') } },
        { properties: { strokeWidth: num(3) }, selector: { metadata: qr('Revenue 30D Moving Avg') } },
      ],
      labels: [{ properties: { show: bool(false) } }],
      legend: legend(true),
      categoryAxis: [{ properties: { ...axisFont, axisType: str('Scalar') } }],
      valueAxis: [{ properties: { ...axisFont, show: bool(true), labelDisplayUnits: num(1), gridlineShow: bool(true), gridlineColor: solid('#EEF1F4') } }],
    },
    visualContainerObjects: tileVCO({ title: 'Daily Net Revenue vs 30-Day Moving Average', alt: 'Line chart: daily net revenue as a thin light line and its 30-day moving average as a bold dark line across the selected period.' }),
  }));

  v.push(container(p, 'yoy_combo', region([1, 8, 9, 12]), {
    visualType: 'lineClusteredColumnComboChart',
    query: {
      queryState: {
        Category: { projections: [projCol('dim_date', 'YearMonth', 'Month')] },
        Y: { projections: [projM('Total Revenue', 'Net Revenue'), projM('Revenue PY')] },
        Y2: { projections: [projM('Revenue YoY %')] },
      },
      sortDefinition: sortBy(colF('dim_date', 'YearMonth'), 'Ascending'),
    },
    objects: {
      dataPoint: fillByMeasure(['Total Revenue', 'Revenue PY', 'Revenue YoY %']),
      lineStyles: [{ properties: { strokeWidth: num(3), showMarker: bool(true), markerSize: num(4) } }],
      labels: [{ properties: { show: bool(false) } }],
      legend: legend(true),
      categoryAxis: [{ properties: { ...axisFont, concatenateLabels: bool(false) } }],
      valueAxis: [{ properties: { ...axisFont, show: bool(true), labelDisplayUnits: num(1000), gridlineShow: bool(true), gridlineColor: solid('#EEF1F4'), secShow: bool(true) } }],
    },
    visualContainerObjects: tileVCO({ title: 'Monthly Net Revenue vs Prior Year', alt: 'Combo chart: monthly net revenue and prior-year revenue columns with year-over-year percent line.' }),
  }));

  v.push(container(p, 'promo_basket', region([9, 8, 13, 12]), {
    visualType: 'clusteredBarChart',
    query: {
      queryState: {
        Category: { projections: [projCol('fact_sales', 'Channel')] },
        Y: { projections: [projM('Promo Avg Units per Order', 'Promo'), projM('Non-Promo Avg Units per Order', 'Non-Promo')] },
      },
      sortDefinition: sortBy(measF('Promo Avg Units per Order'), 'Descending'),
    },
    objects: {
      dataPoint: fillByMeasure(['Promo Avg Units per Order', 'Non-Promo Avg Units per Order']),
      labels: [{ properties: { show: bool(true), fontSize: num(9), labelPrecision: int(2), color: solid(C.text) } }],
      legend: legend(true),
      categoryAxis: [{ properties: { ...axisFont, fontSize: num(10) } }],
    },
    visualContainerObjects: tileVCO({ title: 'Avg Units per Order: Promo vs Non-Promo', alt: 'Clustered bar chart: average units per order on promo versus non-promo orders for each channel.' }),
  }));
  v.push(...footer(p));
  return { name: P3, displayName: '3. Promo & Time-Intelligence Trends', visuals: v };
}

// ---- Page 4: Store & SKU Detail (visible page + drill-through target) ----
function page4() {
  Z = 0; const p = P4;
  const v = [...headerBand(p)];
  v.push(titleBox(p, region([1, 1, 7, 2]), 'Store & SKU Detail · SKU and Order-Level Margin', 'Pick a Category / Store above, or right-click › Drill through on pages 1–2 · synthetic data'));
  const f = region([7, 1, 11, 2]);
  v.push(slicer(p, 'category_slicer', slot(f, 1, 2), 'dim_product', 'Category', 'Category'));
  v.push(slicer(p, 'store_slicer', slot(f, 2, 2), 'dim_store', 'StoreName', 'Store'));
  const nav = region([11, 1, 13, 2]);
  v.push(backButton(p, { x: nav.x + nav.width - 160, y: nav.y + 8, width: 160, height: 48 }));
  const k = region([1, 2, 13, 4]);
  [['Total Revenue', 'Net Revenue'], ['Order Count', 'Orders'], ['Gross Margin %', 'Gross Margin %'], ['Promo Revenue Share %', 'Promo Revenue Share']]
    .forEach(([m, l], i) => v.push(card(p, `kpi_${i}`, slot(k, i + 1, 4), m, l)));

  const tableObjects = (sortMeasure) => ({
    columnHeaders: [{ properties: { columnAdjustment: str('growToFit'), autoSizeColumnWidth: bool(true), fontSize: num(10), wordWrap: bool(true) } }],
    values: [{ properties: { fontSize: num(10) } }],
  });
  v.push(container(p, 'sku_table', region([1, 4, 13, 8]), {
    visualType: 'tableEx',
    query: {
      queryState: { Values: { projections: [
        projCol('dim_product', 'ProductName', 'Product'), projCol('dim_product', 'UPC_12', 'UPC (12-digit)'),
        projCol('dim_product', 'Brand'), projCol('dim_product', 'SubCategory'),
        projM('Order Count', 'Orders'), projM('Total Units', 'Units'), projM('Total Revenue', 'Net Revenue'),
        projM('Total Gross Profit', 'Gross Profit'), projM('Gross Margin %', 'GM %'), projM('Promo Revenue Share %', 'Promo Share'),
      ] } },
      sortDefinition: sortBy(measF('Total Revenue'), 'Descending'),
    },
    objects: tableObjects(),
    visualContainerObjects: tileVCO({ title: 'SKU Performance', alt: 'Table: product, 12-digit UPC, brand, subcategory, orders, units, net revenue, gross profit, gross margin percent and promo share for the drill-through selection.' }),
  }));
  v.push(container(p, 'order_table', region([1, 8, 13, 12]), {
    visualType: 'tableEx',
    query: {
      queryState: { Values: { projections: [
        projCol('fact_sales', 'OrderID', 'Order ID'), projCol('dim_date', 'Date'), projCol('dim_store', 'StoreName', 'Store'),
        projCol('dim_product', 'ProductName', 'Product'), projCol('fact_sales', 'Channel'), projCol('fact_sales', 'PromoFlag', 'Promo'),
        projM('Total Units', 'Units'), projM('Total Revenue', 'Net Revenue'), projM('Total Gross Profit', 'Gross Profit'), projM('Gross Margin %', 'GM %'),
      ] } },
      sortDefinition: sortBy(measF('Total Revenue'), 'Descending'),
    },
    objects: tableObjects(),
    visualContainerObjects: tileVCO({ title: 'Order-Level Margin', alt: 'Table: one row per order line with date, store, product, channel, promo flag, units, net revenue, gross profit and gross margin percent.' }),
  }));
  v.push(...footer(p));

  const fCat = fid('drill_category'), fStore = fid('drill_store');
  const drillFilter = (name, t, c) => ({ name, field: colF(t, c), type: 'Categorical', howCreated: 'Drillthrough' });
  return {
    name: P4, displayName: '4. Store & SKU Detail', visuals: v,
    extra: {
      filterConfig: { filters: [drillFilter(fCat, 'dim_product', 'Category'), drillFilter(fStore, 'dim_store', 'StoreName')] },
      pageBinding: {
        name: 'Pod', type: 'Drillthrough', acceptsFilterContext: 'Default',
        parameters: [
          { name: 'Param_' + fCat, boundFilter: fCat, fieldExpr: colF('dim_product', 'Category') },
          { name: 'Param_' + fStore, boundFilter: fStore, fieldExpr: colF('dim_store', 'StoreName') },
        ],
      },
    },
  };
}

// ================= THEME =================
function buildTheme(themeFile) {
  return {
    $schema: 'https://raw.githubusercontent.com/microsoft/powerbi-desktop-samples/main/Report%20Theme%20JSON%20Schema/reportThemeSchema-2.153.json',
    name: themeFile,
    dataColors: ['#0072B2', '#009E73', '#CC79A7', '#E69F00', C.navy, C.teal, C.purple, C.orange],
    good: C.teal, neutral: '#D9B300', bad: C.red,
    maximum: C.navy, center: '#D9B300', minimum: '#DCE6F1', null: '#FF7F48',
    background: C.tile, foreground: C.text, tableAccent: C.navy,
    textClasses: {
      callout: { fontSize: 26, fontFace: 'Segoe UI Semibold', color: C.text },
      title: { fontSize: 12, fontFace: 'Segoe UI Semibold', color: C.text },
      header: { fontSize: 12, fontFace: 'Segoe UI Semibold', color: C.text },
      label: { fontSize: 10, fontFace: 'Segoe UI', color: C.text },
    },
    visualStyles: {
      '*': { '*': {
        border: [{ show: true, color: { solid: { color: C.border } }, radius: 8 }],
        dropShadow: [{ show: false }],
        padding: [{ top: 8, bottom: 8, left: 8, right: 8 }],
        visualHeader: [{ show: false }],
        categoryAxis: [{ gridlineStyle: 'dotted', gridlineColor: { solid: { color: '#EEF1F4' } } }],
        valueAxis: [{ gridlineStyle: 'dotted', gridlineColor: { solid: { color: '#EEF1F4' } } }],
      } },
      page: { '*': {
        background: [{ color: { solid: { color: C.page } }, transparency: 0 }],
        outspace: [{ color: { solid: { color: C.page } } }],
      } },
      tableEx: { '*': {
        columnHeaders: [{ autoSizeColumnWidth: true, columnAdjustment: 'growToFit', backColor: { solid: { color: '#EEF1F4' } }, fontColor: { solid: { color: C.text } }, bold: true }],
        values: [{ backColorPrimary: { solid: { color: '#FFFFFF' } }, backColorSecondary: { solid: { color: '#F8FAFB' } }, fontColorPrimary: { solid: { color: C.text } }, fontColorSecondary: { solid: { color: C.text } } }],
      } },
      pivotTable: { '*': {
        columnHeaders: [{ autoSizeColumnWidth: true, columnAdjustment: 'growToFit', backColor: { solid: { color: '#EEF1F4' } }, fontColor: { solid: { color: C.text } }, bold: true }],
        values: [{ backColorPrimary: { solid: { color: '#FFFFFF' } }, backColorSecondary: { solid: { color: '#F8FAFB' } }, fontColorPrimary: { solid: { color: C.text } }, fontColorSecondary: { solid: { color: C.text } } }],
      } },
      cardVisual: { '*': {
        value: [{ bold: true, $id: 'default' }],
        label: [{ show: true, $id: 'default' }],
        cardCalloutArea: [{ paddingUniform: 0 }],
        title: [{ show: false }],
      } },
      textbox: { '*': { padding: [{ top: 0, bottom: 0, left: 0, right: 0 }], background: [{ show: false }], border: [{ show: false }] } },
      slicer: { '*': {
        header: [{ fontFamily: 'Segoe UI Semibold', textSize: 10, fontColor: { solid: { color: C.text } }, outlineStyle: 0 }],
        items: [{ fontFamily: 'Segoe UI', textSize: 10, fontColor: { solid: { color: C.text } }, outlineStyle: 0, padding: 2 }],
      } },
    },
  };
}

// ================= WRITE =================
function writeJSON(file, obj) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(obj, null, 2) + '\n');
}

function ensureSchema(file, url) {
  const j = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (j.$schema === url) return;
  const { $schema, ...rest } = j;
  fs.writeFileSync(file, JSON.stringify({ $schema: url, ...rest }, null, 2) + '\n');
}

function main() {
  // theme (cache-busted name; stable when content is unchanged)
  const themeProbe = JSON.stringify(buildTheme('X'));
  const themeFile = `RetailLedger-${hex(themeProbe, 8)}.json`;
  const rrDir = path.join(REPORT, 'StaticResources', 'RegisteredResources');
  if (fs.existsSync(rrDir)) for (const f of fs.readdirSync(rrDir)) if (/^RetailLedger-.*\.json$/.test(f)) fs.unlinkSync(path.join(rrDir, f));
  writeJSON(path.join(rrDir, themeFile), buildTheme(themeFile));

  const reportPath = path.join(DEF, 'report.json');
  const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
  const base = report.themeCollection.baseTheme;
  report.themeCollection.customTheme = { name: themeFile, reportVersionAtImport: base.reportVersionAtImport, type: 'RegisteredResources' };
  report.resourcePackages = report.resourcePackages.filter((r) => r.type !== 'RegisteredResources');
  report.resourcePackages.push({ name: 'RegisteredResources', type: 'RegisteredResources', items: [{ name: themeFile, path: themeFile, type: 'CustomTheme' }] });
  writeJSON(reportPath, report);

  // pages: wipe generated + default page dirs, then write
  const pages = [page1(), page2(), page3(), page4()];
  for (const d of fs.readdirSync(PAGES_DIR)) {
    const full = path.join(PAGES_DIR, d);
    if (fs.statSync(full).isDirectory()) fs.rmSync(full, { recursive: true, force: true });
  }
  for (const pg of pages) {
    const dir = path.join(PAGES_DIR, pg.name);
    writeJSON(path.join(dir, 'page.json'), {
      $schema: PAGE_SCHEMA, name: pg.name, displayName: pg.displayName, displayOption: 'FitToPage',
      height: H, width: W,
      ...(pg.extra || {}),
      ...(pg.hidden ? { visibility: 'HiddenInViewMode' } : {}),
      objects: { background: [{ properties: { color: solid(C.page), transparency: num(0) } }], outspace: [{ properties: { color: solid(C.page) } }] },
    });
    for (const vis of pg.visuals) writeJSON(path.join(dir, 'visuals', vis.name, 'visual.json'), vis);
  }
  writeJSON(path.join(PAGES_DIR, 'pages.json'), {
    $schema: 'https://developer.microsoft.com/json-schemas/fabric/item/report/definition/pagesMetadata/1.1.0/schema.json',
    pageOrder: pages.map((p) => p.name), activePageName: P1,
  });
  // Power BI Desktop drops "$schema" from these two shell files when it saves; restore it (other keys untouched).
  ensureSchema(path.join(ROOT, 'retail_analytics.pbip'), 'https://developer.microsoft.com/json-schemas/fabric/pbip/pbipProperties/1.0.0/schema.json');
  ensureSchema(path.join(ROOT, 'retail_analytics.Report', 'definition.pbir'), 'https://developer.microsoft.com/json-schemas/fabric/item/report/definitionProperties/2.0.0/schema.json');
  console.log(JSON.stringify({ theme: themeFile, pages: pages.map((p) => ({ id: p.name, name: p.displayName, visuals: p.visuals.length })) }, null, 2));
}
main();
