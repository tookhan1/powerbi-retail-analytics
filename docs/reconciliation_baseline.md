# Reconciliation Baseline (`powerbi-retail-analytics`)

Generated automatically by `scripts/generate_star_schema.py` (deterministic seed `20250101`).
Use these exact post-Power-Query figures to verify `$0.00` parity in Power BI Desktop.

## 1. Raw vs. Cleaned Parity Summary

| Metric | Raw CSV (`fact_sales.csv`) | Expected Cleaned (Post-M) | Expected PBI Delta |
| --- | ---: | ---: | ---: |
| Fact Row Count | 10,182 | 10,180 | 0 |
| Total Units | 23,482 | 23,477 | 0 |
| Total GrossRevenue | $212,913.42 | $212,881.43 | $0.00 |
| Total NetRevenue | $195,927.60 | $195,895.61 | $0.00 |
| Total COGS | $86,019.39 | $86,006.69 | $0.00 |
| Total GrossProfit | $109,908.21 | $109,888.92 | $0.00 |
| Gross Margin % | — | 56.10% | 0.00% |
| Average Order Value (AOV) | — | $19.24 | $0.00 |

## 2. Exact DAX Reconciliation Constants

Copy these exact unrounded/2-decimal constants into `[Reconciliation Delta]` in `dax/measures.dax`:

- **Expected Clean NetRevenue:** `195895.61`
- **Expected Clean GrossProfit:** `109888.92`
- **Expected Clean Row Count:** `10180`
- **Expected Clean Total Units:** `23477`

## 3. Clean Breakdown by Year

| Year | Orders | Units | NetRevenue | GrossProfit |
| --- | ---: | ---: | ---: | ---: |
| 2025 | 4,911 | 11,371 | $93,266.52 | $52,312.87 |
| 2026 | 5,269 | 12,106 | $102,629.09 | $57,576.05 |

## 4. Clean Breakdown by Channel

| Channel | Orders | Units | NetRevenue | GrossProfit |
| --- | ---: | ---: | ---: | ---: |
| Flagship | 2,512 | 5,722 | $49,462.06 | $28,552.22 |
| Online | 2,072 | 4,768 | $40,426.47 | $22,941.38 |
| Outlet | 2,154 | 5,278 | $40,302.81 | $21,040.11 |
| Supermarket | 3,442 | 7,709 | $65,704.27 | $37,355.21 |

## 5. Injected Raw-Data Quirks (Cleaned by Power Query `.pq`)

- **Trailing/leading whitespace fields (`dim_store` + `dim_product`):** 11 values
- **Mixed-case / whitespace `Channel` rows (`fact_sales`):** 15 rows
- **Exact duplicate rows (`fact_sales`):** 2 rows
- **Leading-zero 12-digit `UPC_12` strings (`dim_product`):** 24 of 24 SKUs
