# Power BI Desktop Build Guide (Phase 1)

Follow this click-by-click checklist in **Power BI Desktop** to build the Star Schema report from the generated CSVs and save it as a source-controlled Power BI Project (`.pbip`).

---

## Step 1: Turn OFF Auto Date/Time (Before Loading Data)

1. Open a blank Power BI Desktop file.
2. Go to **File > Options and settings > Options**.
3. Under **CURRENT FILE > Data Load**:
   - Uncheck **Auto date/time**.
4. *(Recommended)* Under **GLOBAL > Data Load**, also uncheck **Auto date/time for new files** so hidden `LocalDateTable_*` tables are never auto-generated in future models.
5. Click **OK**.

---

## Step 2: Create `RawDataFolder` Parameter & Load the 4 Power Query Scripts

1. On the **Home** ribbon, click **Transform data** to open Power Query Editor.
2. Create the folder parameter:
   - Click **Manage Parameters > New Parameter**.
   - **Name:** `RawDataFolder`
   - **Type:** `Text`
   - **Suggested Values:** `Any value`
   - **Current Value:** `C:\projects\pbi-retail\raw_data`
   - Click **OK**.
3. Load each of the 4 queries using the `.pq` files in [power_query/](file:///c:/projects/pbi-retail/power_query):
   - For each table (`fact_sales`, `dim_product`, `dim_store`, `dim_date`):
     1. Click **New Source > Blank Query**.
     2. Rename the query in the right-hand **Query Settings** pane (`fact_sales`, `dim_product`, `dim_store`, `dim_date`).
     3. Click **Home > Advanced Editor**, replace the default M code with the full contents of the matching `.pq` file, and click **Done**.
4. **Spot-check Power Query cleanup:**
   - In `dim_product`, confirm `UPC_12` has the `ABC` (Text) icon and retains leading zeros (e.g., `001234567890`).
   - In `fact_sales`, confirm `Channel` shows clean values (`Online`, `Flagship`, `Supermarket`, `Outlet`) and row count is **10,180** (2 exact duplicates removed from 10,182 raw rows).
   - In `dim_store` and `dim_product`, confirm trailing spaces on `Region`, `StoreFormat`, `Category`, and `SubCategory` are trimmed.
5. Click **Home > Close & Apply**.

---

## Step 3: Wire the Star Schema, Sort Columns, and Add Measures

Switch to **Model view** (left sidebar):

1. **Mark `dim_date` as Date Table:**
   - Select `dim_date` > **Table tools > Mark as date table > Mark as date table**.
   - Choose column `Date`, click **Save** / **OK**.
2. **Verify/Create 1-to-Many (`1:*`) Single-Direction Relationships:**
   - `dim_date[Date]` (`1`) $\rightarrow$ `fact_sales[Date]` (`*`), Cross-filter direction: **Single**, Active: **Yes**
   - `dim_product[ProductID]` (`1`) $\rightarrow$ `fact_sales[ProductID]` (`*`), Cross-filter direction: **Single**, Active: **Yes**
   - `dim_store[StoreID]` (`1`) $\rightarrow$ `fact_sales[StoreID]` (`*`), Cross-filter direction: **Single**, Active: **Yes**
3. **Hide Foreign Keys on `fact_sales`:**
   - In `fact_sales`, right-click `Date`, `StoreID`, and `ProductID` $\rightarrow$ **Hide in report view** (prevents accidental slicing on fact columns instead of dimensions).
4. **Set Sort-By Columns in `dim_date`:**
   - Switch to **Table view** (or stay in **Model view** > **Properties**).
   - Select `dim_date[MonthName]` $\rightarrow$ **Column tools > Sort by column > `MonthNo`**.
   - Select `dim_date[Quarter]` $\rightarrow$ **Column tools > Sort by column > `QuarterSort`**.
5. **Create Dedicated `_Measures` Table & Load DAX:**
   - Click **Home > Enter data**, name the table `_Measures`, click **Load**.
   - For each measure in [dax/measures.dax](file:///c:/projects/pbi-retail/dax/measures.dax):
     - Right-click `_Measures` > **New measure**, paste the DAX expression, assign its **Display folder** (`01 - Core KPIs`, `02 - Iterators & Lookup`, `03 - Time Intelligence`, `04 - Promo Diagnostics`, `05 - Audit & Reconciliation`), and set its **Format**.
   - Right-click `_Measures[Column1]` $\rightarrow$ **Hide** (once hidden, Power BI promotes `_Measures` to the top of the Data pane with a calculator icon).
6. **Reconcile to `$0.00`:**
   - Drop temporary cards on a scratch canvas for `Total Revenue` (`$195,895.61`), `Total Gross Profit` (`$109,888.92`), `Total Units` (`23,477`), `Order Count` (`10,180`), and `Reconciliation Delta` (`$0.00`).
   - Cross-check all year/channel subtotals against [docs/reconciliation_baseline.md](file:///c:/projects/pbi-retail/docs/reconciliation_baseline.md).

---

## Step 4: Build the 3 Report Pages

Use a clean 16:9 canvas with consistent top header bar, left/top slicer strip, and a subtle footer showing `Reconciliation Delta` (or keep a small QA badge).

### Page 1: `1. Executive Overview`
- **Slicers:** `dim_date[Year]`, `dim_date[Quarter]`, `dim_store[Region]`, `fact_sales[Channel]`
- **KPI Cards (Top Row):** `Total Revenue`, `Total Gross Profit`, `Gross Margin %`, `Average Order Value (AOV)`, `Revenue YoY %`
- **Visuals:**
  - **Line & Clustered Column Chart:** X-axis = `dim_date[MonthName]` (Legend = `dim_date[Year]`), Column Y-axis = `Total Revenue`, Line Y-axis = `Gross Margin %`
  - **Clustered Bar Chart:** Y-axis = `fact_sales[Channel]`, X-axis = `Total Revenue` & `Total Gross Profit`
  - **Clustered Bar / Map or Treemap:** `dim_store[Region]` / `dim_store[StoreName]` by `Total Revenue`

### Page 2: `2. Product & Margin Drivers`
- **Slicers:** `dim_product[Category]`, `dim_store[StoreFormat]`, `dim_date[Year]`
- **Visuals:**
  - **Matrix:** Rows = `dim_product[Category]` > `dim_product[SubCategory]` > `dim_product[ProductName]`; Values = `Total Revenue`, `Total Units`, `Total Gross Profit`, `Gross Margin %`, `Weighted Avg Unit Price`, `Avg Product Standard Cost` (enable conditional data bars on `Gross Margin %`)
  - **Scatter Chart:** Details = `dim_product[ProductName]`, Legend = `dim_product[Category]`, X-axis = `Total Units`, Y-axis = `Gross Margin %`, Size = `Total Revenue`
  - **Stacked Column Chart:** X-axis = `dim_store[StoreFormat]`, Legend = `dim_product[Category]`, Y-axis = `Total Gross Profit`
- **Drill-Through Setup:**
  - Add a hidden drill-through detail view (or configure drill-through fields `dim_product[Category]` and `dim_store[StoreName]` on a **Store & SKU Detail** drill-through page or Page 2 target) showing `UPC_12`, `Brand`, `Order Count`, `Promo Revenue Share %`, and order-level margin performance.

### Page 3: `3. Promo & Time-Intelligence Trends`
- **Slicers:** `dim_date[Year]`, `fact_sales[Channel]`, `dim_product[Category]`
- **KPI Cards (Top Row):** `YTD Revenue`, `Revenue PY`, `Revenue YoY $`, `Promo Revenue Share %`, `Promo Unit Lift %`
- **Visuals:**
  - **Line Chart (Daily Rolling Trend):** X-axis = `dim_date[Date]`, Values = `Total Revenue` (muted/thin) and `Revenue 30D Moving Avg` (bold accent)
  - **Clustered Column + Line Chart (YoY Comparison):** X-axis = `dim_date[YearMonth]`, Columns = `Total Revenue` & `Revenue PY`, Line = `Revenue YoY %`
  - **Clustered Bar Chart (Promo Basket Lift):** Y-axis = `fact_sales[Channel]`, X-axis = `Promo Avg Units per Order` vs `Non-Promo Avg Units per Order`

---

## Step 5: Save as `.pbip` & Export Deliverables

1. Save as Power BI Project directly inside `C:\projects\pbi-retail`:
   - **File > Save as**
   - Location: `C:\projects\pbi-retail`
   - **File name:** `retail_analytics`
   - **Save as type:** `Power BI project files (*.pbip)`
   - Click **Save**. This creates `retail_analytics.pbip`, `retail_analytics.SemanticModel/` (`TMDL`), and `retail_analytics.Report/` (`PBIR`).
2. Export static review artifacts:
   - **File > Export > Export to PDF** (save into `docs/exports/retail_analytics_report.pdf` or a local screenshots folder).
   - Take 1 screenshot per report page for visual QA.
3. Verify `.gitignore` excludes `**/.pbi/localSettings.json` and `**/.pbi/cache.abf` before committing to Git.
