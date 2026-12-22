# Report Spec — retail_analytics (LOCKED DRAFT, awaiting approval)

## Report identity
- Report name: retail_analytics
- Semantic model: retail_analytics.SemanticModel (local TMDL, reconciled: NetRevenue $195,895.61 · GrossProfit $109,888.92 · 10,180 rows · Δ $0.00)
- Audience: Hiring managers / BI recruiters reviewing a portfolio piece; secondarily retail leadership
- Primary purpose: Show the full retail story (performance → margin drivers → promo & time intelligence → SKU/store detail) with a visible data-quality proof
- Delivery target: Local PBIP only. No Fabric publish.

## Semantic model binding
- Entry mode: Local Model
- Model name: retail_analytics
- connectionString: byPath `../retail_analytics.SemanticModel` (already in `definition.pbir`, unchanged)

## User decisions and constraints
- Scope: 4 visible pages; page 4 is also the drill-through target (amended 2026-12-21 at user request: originally a hidden drill-through page per docs/build_guide.md Step 4)
- Page count: 4
- Interactivity: native page navigator in each visible page footer; drill-through on `dim_product[Category]` and `dim_store[StoreName]` into page 4 (also reachable from the navigator, with Category/Store slicers) with a Back button; per-page dropdown slicers; default cross-filter interactions
- Design direction: consistent 16:9 (1920×1080) theme, header band, footer QA badge, zero truncated titles/labels
- Publishing: no Fabric publish
- Tooling: `powerbi-report-author` CLI (`@microsoft/powerbi-report-authoring-cli`) + Desktop Bridge CLI (`@microsoft/powerbi-desktop-bridge-cli`) — **install only after user confirms**
- Model edit permissions: originally "do not change relationships, lineageTags, or measures unless a real bug is confirmed" (see Decision D1). Lifted 2026-12-22: the owner allows model changes, provided the totals still reconcile at $0.00 afterwards.
- Accessibility: WCAG AA text contrast, alt text on every data visual, color never the sole encoding
- Data caveats: 100% synthetic data; date range 2025-01-01 → 2026-12-31

## Decision D1 — YoY measures with no Year selected (needs your call)
With no Year filter, `SAMEPERIODLASTYEAR` over 2025–2026 returns only 2025, so:
`Revenue YoY %` = (195,895.61 − 93,266.52) / 93,266.52 = **+110.0%** (misleading), `Revenue PY` = $93,266.52.
- **D1-A (recommended):** minimal guard on `Revenue YoY $` → `IF ( HASONEVALUE ( dim_date[Year] ) && NOT ISBLANK ( _PriorRevenue ), ... )`. Same name, same lineageTag, same format; `Revenue YoY %` inherits it. Cards show blank ("—") until a single year is selected. Page 3 Year slicer defaults to 2026 so its KPI row is populated on open; Page 1 opens unfiltered so the headline reconciles to $195,895.61.
- D1-B: no model change; default Year = 2026 on Pages 1 and 3 (Page 1 headline then reads $102,629.09 on open).
- D1-C: leave as is.

## Narrative
- Core story: $195.9K net revenue at 56.10% gross margin, with every number traceable to a $0.00 reconciliation.
- Audience promise: in < 1 minute a reviewer sees KPIs, drivers, time intelligence, and drill-to-detail, plus proof the data is right.
- Key questions answered: How are we doing and where does revenue come from? Which products/formats drive margin? Are promos and trends lifting performance? What's behind a given category/store?

## Design identity
- Tone: "Retail Ledger" — calm corporate analytics; light neutral canvas, white tiles, navy anchor, one accent per measure
- Signature: navy header rule + measure-matched KPI accents + a teal "Reconciliation Δ $0.00" QA badge in every footer

## Page plan
1. **1. Executive Overview** — Executive Summary, variant A (KPI strip + trend + channel + tall store ranking; 12 stores need a tall bar)
   - Slicers: Year, Quarter, Region, Channel (dropdowns, top-right)
   - KPIs: Total Revenue, Total Gross Profit, Gross Margin %, AOV, Revenue YoY %
   - Visuals: monthly Revenue columns by Year + Gross Margin % line; Revenue & GP by Channel bar; Revenue by Store bar colored by Region (drill-through source for StoreName)
2. **2. Product & Margin Drivers** — Analytical Canvas, variant B (dominant matrix + two side charts)
   - Slicers: Category, StoreFormat, Year
   - Visuals: Category › SubCategory › Product matrix with GM% data bars; Units vs GM% scatter (size = Revenue, legend = Category); GP by StoreFormat stacked by Category
3. **3. Promo & Time-Intelligence Trends** — Analytical Canvas, variant A (KPI strip + full-width daily trend + two comparisons)
   - Slicers: Year (single-select, default 2026 under D1-A/B), Channel, Category
   - KPIs: YTD Revenue, Revenue PY, Revenue YoY $, Promo Revenue Share %, Promo Unit Lift %
   - Visuals: daily Revenue (thin, muted) + 30D Moving Avg (bold); monthly Revenue vs PY columns + YoY % line; Promo vs Non-Promo avg units per order by Channel
4. **4. Store & SKU Detail** (visible + drill-through target) — Analytical detail
   - Drill-through fields: `dim_product[Category]`, `dim_store[StoreName]` (keep all filters on)
   - KPIs: Total Revenue, Order Count, Gross Margin %, Promo Revenue Share %
   - Visuals: SKU table (UPC_12 as text, Brand, Order Count, Promo Revenue Share %, margin); order-level table; Back button

## Design system summary
- Theme: custom `RetailLedger.json` built from the skill base theme; page bg `#F4F6F8`, tiles `#FFFFFF` with 1px `#DDE3EA` border, radius 8, visual headers hidden
- Color semantics: Revenue `#1F4E79` · Gross Profit `#2A9D8F` · GM% `#6A4C93` · PY / muted `#9AA5B1` · Promo `#E07A1F` vs Non-Promo `#9AA5B1`; Category (unique, fixed across pages): Beverages `#0072B2`, Household `#009E73`, Personal Care `#CC79A7`, Snacks `#E69F00`; Region: Central `#56B4E9`, East `#1F4E79`, West `#009E73`; QA badge teal `#2A9D8F` when Δ = 0, `#C0392B` otherwise
- Typography: Segoe UI Semibold (titles 20pt page / 12pt visual), Segoe UI (body 10pt, labels 9pt), card values 24pt
- Layout: 1920×1080, 12×12 grid, margin 32, gutter 24, snap 8; header band row 1, footer row 12
- No-truncation rules: visual titles ≤ 40 chars; card labels ≤ 22 chars; card min width 340px; store/product axis label width auto with ≥ 220px allowance; every page screenshot-reviewed for clipped text, ellipses, and overlap
- Accessibility: AA contrast on all text pairs; alt text (headline + structure) on every data visual; QA badge uses text + color

## Model requirements
- Existing measures: all 23 in `_Measures` used as-is
- New measures: none
- Changed measures: `Revenue YoY $` guard only if D1-A approved (lineageTag preserved)
- New calculated columns / relationships / sort columns: none (MonthName→MonthNo and Quarter→QuarterSort already set)

## Canonical design contract

```yaml
Design Brief:
  generated_by: powerbi-report-cli
  contract_version: 1
  mode: greenfield
  design_identity:
    tone: "Retail Ledger: calm corporate analytics, light neutral canvas, white bordered tiles, navy anchor, one accent per measure"
    signature: "Navy header rule + measure-matched KPI accents + teal Reconciliation Delta QA badge in every footer"
  archetype: Executive Summary
  navigation_model: page_navigator
  color_map:
    - { measure: "_Measures[Total Revenue]", color: "#1F4E79", tint: "#DCE6F1" }
    - { measure: "_Measures[Total Gross Profit]", color: "#2A9D8F", tint: "#D9F0EE" }
    - { measure: "_Measures[Gross Margin %]", color: "#6A4C93", tint: "#E8E1F1" }
    - { measure: "_Measures[Average Order Value (AOV)]", color: "#1F4E79", tint: "#DCE6F1" }
    - { measure: "_Measures[Revenue YoY %]", color: "#6A4C93", tint: "#E8E1F1" }
    - { measure: "_Measures[Revenue PY]", color: "#9AA5B1", tint: "#EEF1F4" }
    - { measure: "_Measures[Revenue YoY $]", color: "#1F4E79", tint: "#DCE6F1" }
    - { measure: "_Measures[YTD Revenue]", color: "#1F4E79", tint: "#DCE6F1" }
    - { measure: "_Measures[Revenue 30D Moving Avg]", color: "#0B2E4F", tint: "#DCE6F1" }
    - { measure: "_Measures[Promo Revenue Share %]", color: "#E07A1F", tint: "#FBE9D9" }
    - { measure: "_Measures[Promo Unit Lift %]", color: "#E07A1F", tint: "#FBE9D9" }
    - { measure: "_Measures[Promo Avg Units per Order]", color: "#E07A1F", tint: "#FBE9D9" }
    - { measure: "_Measures[Non-Promo Avg Units per Order]", color: "#9AA5B1", tint: "#EEF1F4" }
    - { measure: "_Measures[Total Units]", color: "#1F4E79", tint: "#DCE6F1" }
    - { measure: "_Measures[Order Count]", color: "#1F4E79", tint: "#DCE6F1" }
    - { measure: "_Measures[Reconciliation Delta]", color: "#2A9D8F", tint: "#D9F0EE" }
  category_colors:
    dim_product[Category]: { Beverages: "#0072B2", Household: "#009E73", "Personal Care": "#CC79A7", Snacks: "#E69F00" }
    dim_store[Region]: { Central: "#56B4E9", East: "#1F4E79", West: "#009E73" }
  pages:
    - name: "1. Executive Overview"
      role: landing
      archetype: Executive
      layout_variant: A
      variant_rationale: "12 stores with long names need a tall ranked bar, so the right column is a full-height ranking beside a stacked trend and channel pair."
      navigation:
        - { element: page_navigator, action: PageNavigation, label: "Report pages" }
      page_background: "#F4F6F8"
      layout_summary: "Navy-ruled header with title left and four dropdown slicers right; 5-card KPI strip; monthly combo trend over channel bar on the left; tall store ranking on the right; footer with page navigator and QA badge."
      layout_contract:
        canvas: { width: 1920, height: 1080, margin: 32, gutter: 24, snap: 8 }
        grid:
          columns: 12
          rows: 12
          regions:
            bg_header:  [1,  1, 13,  2]
            header:     [1,  1,  7,  2]
            filters:    [7,  1, 13,  2]
            kpis:       [1,  2, 13,  4]
            trend:      [1,  4,  8,  8]
            channel:    [1,  8,  8, 12]
            stores:     [8,  4, 13, 12]
            footer_nav: [1, 12, 10, 13]
            footer_qa:  [10, 12, 13, 13]
        placements:
          - { id: header_band, region: bg_header, kind: shape, purpose: "White header band with 3px navy bottom rule (non-data background)." }
          - { id: page_title, region: header, kind: textbox, text: "Executive Overview · Net Revenue, Margin & Channel Mix", purpose: "Anchor the page story." }
          - { id: year_slicer, region: filters, kind: slicer, field_bindings: "dim_date[Year]", slicer_type: dropdown, slot: 1, of: 4 }
          - { id: quarter_slicer, region: filters, kind: slicer, field_bindings: "dim_date[Quarter]", slicer_type: dropdown, slot: 2, of: 4 }
          - { id: region_slicer, region: filters, kind: slicer, field_bindings: "dim_store[Region]", slicer_type: dropdown, slot: 3, of: 4 }
          - { id: channel_slicer, region: filters, kind: slicer, field_bindings: "fact_sales[Channel]", slicer_type: dropdown, slot: 4, of: 4 }
          - { id: kpi_revenue, region: kpis, kind: cardVisual, purpose: "What is net revenue?", field_bindings: "_Measures[Total Revenue]", label: "Net Revenue", color_strategy: measure_match, slot: 1, of: 5 }
          - { id: kpi_gp, region: kpis, kind: cardVisual, purpose: "What is gross profit?", field_bindings: "_Measures[Total Gross Profit]", label: "Gross Profit", color_strategy: measure_match, slot: 2, of: 5 }
          - { id: kpi_gm, region: kpis, kind: cardVisual, purpose: "What is gross margin?", field_bindings: "_Measures[Gross Margin %]", label: "Gross Margin %", color_strategy: measure_match, slot: 3, of: 5 }
          - { id: kpi_aov, region: kpis, kind: cardVisual, purpose: "What is the average order value?", field_bindings: "_Measures[Average Order Value (AOV)]", label: "Avg Order Value", color_strategy: measure_match, slot: 4, of: 5 }
          - { id: kpi_yoy, region: kpis, kind: cardVisual, purpose: "Is revenue growing vs prior year?", field_bindings: "_Measures[Revenue YoY %]", label: "Revenue YoY %", color_strategy: measure_match, insight_basis: "Prior-year comparison; blank until one Year is selected (D1-A).", slot: 5, of: 5 }
          - id: monthly_trend
            region: trend
            kind: lineClusteredColumnComboChart
            title: "Monthly Net Revenue & Gross Margin %"
            purpose: "How do revenue and margin move by month, year over year?"
            field_bindings: { Category: "dim_date[MonthName]", Series: "dim_date[Year]", ColumnY: "_Measures[Total Revenue]", LineY: "_Measures[Gross Margin %]" }
            sort_policy: natural_order
            color_strategy: measure_match
            comparison_basis: "2025 vs 2026 columns per month"
          - id: channel_bar
            region: channel
            kind: clusteredBarChart
            title: "Net Revenue & Gross Profit by Channel"
            purpose: "Which channels contribute the most revenue and profit?"
            field_bindings: { Category: "fact_sales[Channel]", Y: ["_Measures[Total Revenue]", "_Measures[Total Gross Profit]"] }
            sort_policy: value_desc
            color_strategy: measure_match
          - id: store_ranking
            region: stores
            kind: barChart
            title: "Net Revenue by Store (color = Region)"
            purpose: "Which stores and regions drive revenue? (drill-through source for StoreName)"
            field_bindings: { Category: "dim_store[StoreName]", Series: "dim_store[Region]", Y: "_Measures[Total Revenue]" }
            sort_policy: value_desc
            color_strategy: unique
          - { id: page_nav, region: footer_nav, kind: pageNavigator, purpose: "Move between the three visible pages." }
          - { id: qa_badge, region: footer_qa, kind: cardVisual, field_bindings: "_Measures[Reconciliation Delta]", label: "Reconciliation Δ", color_strategy: semantic, insight_basis: "Loaded NetRevenue minus verified baseline $195,895.61; teal when $0.00, red otherwise." }
        space_audit:
          content_cell_count: 132
          placed_cell_count: 132
          empty_cell_pct: 0
          unplaced_regions: []
          largest_region: { name: stores, pct_of_content: 30 }
          balance_rationale: "KPI strip, two stacked 7-column charts for month-name labels, and a tall 5-column store ranking sized for 12 long store names; footer carries navigation and QA, so no dead band."
    - name: "2. Product & Margin Drivers"
      role: detail
      archetype: Analytical
      layout_variant: B
      variant_rationale: "A 3-level hierarchy with 6 value columns needs a dominant wide matrix; scatter and format mix are supporting views."
      navigation:
        - { element: page_navigator, action: PageNavigation, label: "Report pages" }
      page_background: "#F4F6F8"
      layout_summary: "Header with three slicers; dominant matrix left; scatter top-right; stacked column bottom-right; footer nav + QA."
      layout_contract:
        canvas: { width: 1920, height: 1080, margin: 32, gutter: 24, snap: 8 }
        grid:
          columns: 12
          rows: 12
          regions:
            bg_header:  [1,  1, 13,  2]
            header:     [1,  1,  8,  2]
            filters:    [8,  1, 13,  2]
            matrix:     [1,  2,  8, 12]
            scatter:    [8,  2, 13,  7]
            formats:    [8,  7, 13, 12]
            footer_nav: [1, 12, 10, 13]
            footer_qa:  [10, 12, 13, 13]
        placements:
          - { id: header_band, region: bg_header, kind: shape, purpose: "Header band background (non-data)." }
          - { id: page_title, region: header, kind: textbox, text: "Product & Margin Drivers · Which SKUs and Formats Earn the Margin", purpose: "Anchor the page story." }
          - { id: category_slicer, region: filters, kind: slicer, field_bindings: "dim_product[Category]", slicer_type: dropdown, slot: 1, of: 3 }
          - { id: format_slicer, region: filters, kind: slicer, field_bindings: "dim_store[StoreFormat]", slicer_type: dropdown, slot: 2, of: 3 }
          - { id: year_slicer, region: filters, kind: slicer, field_bindings: "dim_date[Year]", slicer_type: dropdown, slot: 3, of: 3 }
          - id: product_matrix
            region: matrix
            kind: pivotTable
            title: "Category › SubCategory › Product Performance"
            purpose: "Which categories and SKUs drive revenue, units, and margin?"
            field_bindings: { Rows: ["dim_product[Category]", "dim_product[SubCategory]", "dim_product[ProductName]"], Values: ["_Measures[Total Revenue]", "_Measures[Total Units]", "_Measures[Total Gross Profit]", "_Measures[Gross Margin %]", "_Measures[Weighted Avg Unit Price]", "_Measures[Avg Product Standard Cost]"] }
            sort_policy: value_desc
            color_strategy: measure_match
            conditional_formatting: "Data bars on Gross Margin % (#6A4C93)"
          - id: margin_scatter
            region: scatter
            kind: scatterChart
            title: "Units vs Gross Margin % by Product"
            purpose: "Which products combine volume with high margin?"
            field_bindings: { Details: "dim_product[ProductName]", Series: "dim_product[Category]", X: "_Measures[Total Units]", Y: "_Measures[Gross Margin %]", Size: "_Measures[Total Revenue]" }
            color_strategy: unique
          - id: format_mix
            region: formats
            kind: columnChart
            title: "Gross Profit by Store Format & Category"
            purpose: "How does profit mix differ by store format?"
            field_bindings: { Category: "dim_store[StoreFormat]", Series: "dim_product[Category]", Y: "_Measures[Total Gross Profit]" }
            sort_policy: value_desc
            color_strategy: unique
          - { id: page_nav, region: footer_nav, kind: pageNavigator, purpose: "Move between pages." }
          - { id: qa_badge, region: footer_qa, kind: cardVisual, field_bindings: "_Measures[Reconciliation Delta]", label: "Reconciliation Δ", color_strategy: semantic, insight_basis: "Same QA badge as page 1." }
        space_audit:
          content_cell_count: 132
          placed_cell_count: 132
          empty_cell_pct: 0
          unplaced_regions: []
          largest_region: { name: matrix, pct_of_content: 53 }
          balance_rationale: "Matrix is the page's primary evidence (6 value columns + 3-level hierarchy need ~1,100px width); scatter and format mix keep 5x5 cells each, above the 3x3 floor."
    - name: "3. Promo & Time-Intelligence Trends"
      role: detail
      archetype: Analytical
      layout_variant: A
      variant_rationale: "A 730-day daily series needs full width; the YoY and promo comparisons share the bottom row."
      navigation:
        - { element: page_navigator, action: PageNavigation, label: "Report pages" }
      page_background: "#F4F6F8"
      layout_summary: "Header with three slicers; 5-card KPI strip; full-width daily trend; YoY combo (wide) and promo basket bar (narrow) below; footer nav + QA."
      layout_contract:
        canvas: { width: 1920, height: 1080, margin: 32, gutter: 24, snap: 8 }
        grid:
          columns: 12
          rows: 12
          regions:
            bg_header:  [1,  1, 13,  2]
            header:     [1,  1,  8,  2]
            filters:    [8,  1, 13,  2]
            kpis:       [1,  2, 13,  4]
            daily:      [1,  4, 13,  8]
            yoy:        [1,  8,  9, 12]
            promo:      [9,  8, 13, 12]
            footer_nav: [1, 12, 10, 13]
            footer_qa:  [10, 12, 13, 13]
        placements:
          - { id: header_band, region: bg_header, kind: shape, purpose: "Header band background (non-data)." }
          - { id: page_title, region: header, kind: textbox, text: "Promo & Time Intelligence · Trend, YoY and Promo Basket Lift", purpose: "Anchor the page story." }
          - { id: year_slicer, region: filters, kind: slicer, field_bindings: "dim_date[Year]", slicer_type: dropdown, single_select: true, default_selection: 2026, slot: 1, of: 3 }
          - { id: channel_slicer, region: filters, kind: slicer, field_bindings: "fact_sales[Channel]", slicer_type: dropdown, slot: 2, of: 3 }
          - { id: category_slicer, region: filters, kind: slicer, field_bindings: "dim_product[Category]", slicer_type: dropdown, slot: 3, of: 3 }
          - { id: kpi_ytd, region: kpis, kind: cardVisual, purpose: "Revenue year-to-date?", field_bindings: "_Measures[YTD Revenue]", label: "YTD Revenue", color_strategy: measure_match, slot: 1, of: 5 }
          - { id: kpi_py, region: kpis, kind: cardVisual, purpose: "Prior-year revenue?", field_bindings: "_Measures[Revenue PY]", label: "Revenue PY", color_strategy: measure_match, slot: 2, of: 5 }
          - { id: kpi_yoy_abs, region: kpis, kind: cardVisual, purpose: "Absolute YoY change?", field_bindings: "_Measures[Revenue YoY $]", label: "Revenue YoY $", color_strategy: measure_match, insight_basis: "Delta vs prior year.", slot: 3, of: 5 }
          - { id: kpi_promo_share, region: kpis, kind: cardVisual, purpose: "Share of revenue on promo?", field_bindings: "_Measures[Promo Revenue Share %]", label: "Promo Revenue Share", color_strategy: measure_match, slot: 4, of: 5 }
          - { id: kpi_lift, region: kpis, kind: cardVisual, purpose: "Do promos lift basket size?", field_bindings: "_Measures[Promo Unit Lift %]", label: "Promo Unit Lift %", color_strategy: measure_match, insight_basis: "Promo vs non-promo units per order.", slot: 5, of: 5 }
          - id: daily_trend
            region: daily
            kind: lineChart
            title: "Daily Net Revenue vs 30-Day Moving Average"
            purpose: "What is the underlying revenue trend once daily noise is smoothed?"
            field_bindings: { Category: "dim_date[Date]", Y: ["_Measures[Total Revenue]", "_Measures[Revenue 30D Moving Avg]"] }
            sort_policy: natural_order
            color_strategy: measure_match
            styling: "Total Revenue 1px #B8C7D9; 30D Moving Avg 3px #0B2E4F"
          - id: yoy_combo
            region: yoy
            kind: lineClusteredColumnComboChart
            title: "Monthly Revenue vs Prior Year"
            purpose: "Which months grew vs prior year?"
            field_bindings: { Category: "dim_date[YearMonth]", ColumnY: ["_Measures[Total Revenue]", "_Measures[Revenue PY]"], LineY: "_Measures[Revenue YoY %]" }
            sort_policy: category_asc
            color_strategy: measure_match
            comparison_basis: "Same month prior year"
          - id: promo_basket
            region: promo
            kind: clusteredBarChart
            title: "Avg Units per Order: Promo vs Non-Promo"
            purpose: "Does promo increase basket size in each channel?"
            field_bindings: { Category: "fact_sales[Channel]", Y: ["_Measures[Promo Avg Units per Order]", "_Measures[Non-Promo Avg Units per Order]"] }
            sort_policy: value_desc
            color_strategy: measure_match
          - { id: page_nav, region: footer_nav, kind: pageNavigator, purpose: "Move between pages." }
          - { id: qa_badge, region: footer_qa, kind: cardVisual, field_bindings: "_Measures[Reconciliation Delta]", label: "Reconciliation Δ", color_strategy: semantic, insight_basis: "Same QA badge as page 1." }
        space_audit:
          content_cell_count: 132
          placed_cell_count: 132
          empty_cell_pct: 0
          unplaced_regions: []
          largest_region: { name: daily, pct_of_content: 36 }
          balance_rationale: "Full-width daily series earns the most space; YoY combo gets 8 columns so 24 YearMonth labels stay legible; promo bar has only 4 categories."
    - name: "4. Store & SKU Detail"
      role: drillthrough
      hidden: false
      drillthrough_fields: ["dim_product[Category]", "dim_store[StoreName]"]
      keep_all_filters: true
      archetype: Analytical
      layout_variant: A
      variant_rationale: "Drill-through detail: compact KPI context, then SKU-level and order-level tables of equal weight."
      navigation:
        - { element: page_navigator, placement: footer, pages: ["1. Executive Overview", "2. Product & Margin Drivers", "3. Promo & Time-Intelligence Trends", "4. Store & SKU Detail"] }
        - { element: button, action: Back, label: "← Back" }
      page_background: "#F4F6F8"
      layout_summary: "Header with title, Category + Store slicers and Back button; 4 KPI cards; SKU table; order-level table; footer page navigator + QA."
      layout_contract:
        canvas: { width: 1920, height: 1080, margin: 32, gutter: 24, snap: 8 }
        grid:
          columns: 12
          rows: 12
          regions:
            bg_header:   [1,  1, 13,  2]
            header:      [1,  1,  7,  2]
            filters:     [7,  1, 11,  2]
            nav:         [11, 1, 13,  2]
            kpis:        [1,  2, 13,  4]
            sku_table:   [1,  4, 13,  8]
            order_table: [1,  8, 13, 12]
            footer_nav:  [1, 12, 10, 13]
            footer_qa:   [10, 12, 13, 13]
        placements:
          - { id: header_band, region: bg_header, kind: shape, purpose: "Header band background (non-data)." }
          - { id: page_title, region: header, kind: textbox, text: "Store & SKU Detail · SKU and Order-Level Margin", subtitle: "Pick a Category / Store above, or right-click › Drill through on pages 1–2 · synthetic data", purpose: "Explain both entry routes." }
          - { id: category_slicer, region: filters, kind: slicer, field_bindings: "dim_product[Category]", slot: 1, of: 2 }
          - { id: store_slicer, region: filters, kind: slicer, field_bindings: "dim_store[StoreName]", label: "Store", slot: 2, of: 2 }
          - { id: back_button, region: nav, kind: actionButton, action: Back, label: "← Back" }
          - { id: kpi_revenue, region: kpis, kind: cardVisual, field_bindings: "_Measures[Total Revenue]", label: "Net Revenue", purpose: "Revenue in drill context?", color_strategy: measure_match, slot: 1, of: 4 }
          - { id: kpi_orders, region: kpis, kind: cardVisual, field_bindings: "_Measures[Order Count]", label: "Orders", purpose: "Order volume?", color_strategy: measure_match, slot: 2, of: 4 }
          - { id: kpi_gm, region: kpis, kind: cardVisual, field_bindings: "_Measures[Gross Margin %]", label: "Gross Margin %", purpose: "Margin in drill context?", color_strategy: measure_match, slot: 3, of: 4 }
          - { id: kpi_promo_share, region: kpis, kind: cardVisual, field_bindings: "_Measures[Promo Revenue Share %]", label: "Promo Revenue Share", purpose: "Promo dependence?", color_strategy: measure_match, slot: 4, of: 4 }
          - id: sku_table
            region: sku_table
            kind: tableEx
            title: "SKU Performance"
            purpose: "Which SKUs drive revenue and margin in this context?"
            field_bindings: ["dim_product[ProductName]", "dim_product[UPC_12]", "dim_product[Brand]", "dim_product[SubCategory]", "_Measures[Order Count]", "_Measures[Total Units]", "_Measures[Total Revenue]", "_Measures[Total Gross Profit]", "_Measures[Gross Margin %]", "_Measures[Promo Revenue Share %]"]
            sort_policy: value_desc
            color_strategy: measure_match
          - id: order_table
            region: order_table
            kind: tableEx
            title: "Order-Level Margin"
            purpose: "Which individual orders earn or erode margin?"
            field_bindings: ["fact_sales[OrderID]", "dim_date[Date]", "dim_store[StoreName]", "dim_product[ProductName]", "fact_sales[Channel]", "fact_sales[PromoFlag]", "_Measures[Total Units]", "_Measures[Total Revenue]", "_Measures[Total Gross Profit]", "_Measures[Gross Margin %]"]
            sort_policy: value_desc
            color_strategy: none
          - { id: page_nav, region: footer_nav, kind: pageNavigator, purpose: "Same 4-tab navigator as pages 1–3." }
          - { id: qa_badge, region: footer_qa, kind: cardVisual, field_bindings: "_Measures[Reconciliation Delta]", label: "Reconciliation Δ", color_strategy: semantic, insight_basis: "Same QA badge as page 1." }
        space_audit:
          content_cell_count: 132
          placed_cell_count: 132
          empty_cell_pct: 0
          unplaced_regions: []
          largest_region: { name: sku_table, pct_of_content: 36 }
          balance_rationale: "Two equal 4-row tables (SKU then order grain) under a compact KPI strip; footer carries the page navigator and QA badge."
  interaction_pattern:
    drill_targets: ["Store & SKU Detail"]
    cross_filter_rules: "Default Filter between data visuals; QA badge and page navigator excluded from interactions"
  accessibility:
    alt_text_strategy: "headline + chart structure for every data visual"
    contrast_notes: "All text on #FFFFFF / #F4F6F8 meets AA (navy #1F4E79, body #252423); muted #9AA5B1 used only for data marks, never for text"
  theme:
    base: "references/design/assets/base.json adapted as RetailLedger.json"
    user_overrides: "Keep the existing Fluent2 base theme registered; RetailLedger is added as the custom theme"
```

## Implementation notes
- Model changes: none, except the `Revenue YoY $` guard if D1-A is approved (same lineageTag; re-verify $195,895.61 / $109,888.92 / 10,180 / Δ $0.00 afterwards)
- PBIR/report authoring: replace the blank default "Page 1" with the 4 pages; add `RetailLedger.json` custom theme; author with `powerbi-report-author` (metadata + validation), not hand-guessed schemas
- Validation: `powerbi-report-author` structural validation after each page batch; JSON parse; `definition.pbir` byPath unchanged
- Desktop screenshot verification: open/reload `retail_analytics.pbip` in Power BI Desktop via Desktop Bridge; screenshot each page (all 4 pages are visible, so --all-pages covers page 4); fix clipped titles/labels and overlaps; save screenshots to `docs/screenshots/`
- README: recruiter-ready `README.md` using only verified baseline figures from `docs/reconciliation_baseline.md`
- Publishing boundary: no Fabric publish
- Risks: Desktop must have no unsaved changes before file edits (AGENTS.md rule 2); new CLIs need your install approval
