# AGENTS.md — powerbi-retail-analytics

## 1. Project Context
- Goal: Build a multi-page, BI-grade retail sales & profitability Power BI report using a clean Star Schema, Power Query (M), DAX time-intelligence, and plain-text Power BI Project (`.pbip` / `PBIR` / `TMDL`) source control.
- Data & Metrics Scope: 100% synthetic data only. Generic retail/BI KPIs ONLY (Revenue, Units, Gross Profit, Gross Margin %, AOV, Promo Lift %, YoY %, Rolling Moving Average, Store/Channel Mix). Do NOT use employer-specific or syndicated-data jargon (no `TDP`, `% ACV`, or proprietary schemas).

## 2. Non-Negotiable Data & Power BI Safety Rules
1. **Never edit `.pbix` binaries directly:** Visual layout and `.pbix` creation happen inside Power BI Desktop. External code edits target CSVs, `.pq` (M) scripts, `.dax` files, and plain-text `.pbip` / `TMDL` / `PBIR` files only.
2. **Save -> Close/Reload discipline:** Never edit `.tmdl` or `.pbir` files while Power BI Desktop has unsaved changes. Always keep `Auto date/time` turned OFF so hidden `LocalDateTable_*` objects don't break TMDL edits.
3. **Preserve IDs & barcodes as text:** Store Product SKUs, Store IDs, and 12-digit UPC barcodes as text strings (`str` in Python, `type text` in Power Query M) so leading zeros are never stripped.
4. **Immutable raw data & reconciliation:** Keep `raw_data/` separate from scripts and docs. Always log exact row counts and total Revenue / Gross Profit in Python/SQL so Power BI card totals can be reconciled to `$0.00` delta.
5. **Model edits allowed, reconciliation required:** You may change TMDL tables, relationships, lineageTags, measures and data sources. After any model change, refresh and confirm NetRevenue $195,895.61, GrossProfit $109,888.92, 10,180 rows and a $0.00 Reconciliation Delta.
6. **Short Windows paths & Git exclusions:** Keep folder/file names concise (under Windows' 260-char path limit). Exclude `**/.pbi/localSettings.json`, `**/.pbi/cache.abf`, `*.pbix`, `.venv/`, `.env`, and `~$*` in `.gitignore`.

## 3. Teaching Protocol ("Teacher Mode")
Every time you write/modify Python, Power Query (`M`), DAX, or TMDL code, end with:
1. **Topic Spotlight** (tag from: Coding Basics, Software Architecture, Version Control & GitHub, Privacy & Security, Containerization).
2. **Excel / BI Analogy:** Translate the logic into familiar spreadsheet terms (e.g., Star Schema = lookup tabs around one fact sheet; `SUMX` = row-by-row formula summed up; `CALCULATE` = dynamic `SUMIFS`).
3. **Silent Bug Prevented:** Call out 1–2 concrete choices/lines preventing hidden BI bugs.