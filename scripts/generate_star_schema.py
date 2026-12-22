"""Generate a synthetic 2-year retail star schema (2025-2026) with controlled raw-data quirks.

Outputs 4 CSV files into raw_data/ and writes the exact expected post-cleanup
reconciliation baseline into docs/reconciliation_baseline.md.
"""

from __future__ import annotations

import csv
import datetime as dt
import random
from collections import defaultdict
from pathlib import Path


REPO_ROOT = Path(__file__).resolve().parent.parent
RAW_DATA_DIR = REPO_ROOT / "raw_data"
DOCS_DIR = REPO_ROOT / "docs"

START_DATE = dt.date(2025, 1, 1)
END_DATE = dt.date(2026, 12, 31)
SEED = 20250101


def build_dim_date(start_date: dt.date, end_date: dt.date) -> list[dict[str, object]]:
    rows: list[dict[str, object]] = []
    cur = start_date
    while cur <= end_date:
        quarter_num = (cur.month - 1) // 3 + 1
        iso_year, iso_week, _ = cur.isocalendar()
        _ = iso_year
        rows.append(
            {
                "Date": cur.isoformat(),
                "Year": cur.year,
                "Quarter": f"Q{quarter_num}",
                "QuarterSort": quarter_num,
                "MonthNo": cur.month,
                "MonthName": cur.strftime("%B"),
                "YearMonth": cur.strftime("%Y-%m"),
                "WeekNo": iso_week,
                "IsWeekend": "True" if cur.weekday() >= 5 else "False",
                "DayName": cur.strftime("%A"),
            }
        )
        cur += dt.timedelta(days=1)
    return rows


def build_dim_store() -> tuple[list[dict[str, object]], int]:
    clean_stores = [
        ("S001", "Toronto Harbourfront Flagship", "East", "Ontario", "Toronto", "Flagship", 18500),
        ("S002", "Montreal Sainte-Catherine", "East", "Quebec", "Montreal", "Flagship", 16200),
        ("S003", "Ottawa Rideau Market", "East", "Ontario", "Ottawa", "Supermarket", 12400),
        ("S004", "Halifax Waterfront Outlet", "East", "Nova Scotia", "Halifax", "Outlet", 9800),
        ("S005", "Chicago Loop Flagship", "Central", "Illinois", "Chicago", "Flagship", 19200),
        ("S006", "Minneapolis North Loop", "Central", "Minnesota", "Minneapolis", "Supermarket", 13100),
        ("S007", "Winnipeg Forks Market", "Central", "Manitoba", "Winnipeg", "Supermarket", 11600),
        ("S008", "Detroit Riverfront Outlet", "Central", "Michigan", "Detroit", "Outlet", 10200),
        ("S009", "Vancouver Robson Flagship", "West", "British Columbia", "Vancouver", "Flagship", 17800),
        ("S010", "Calgary Chinook Market", "West", "Alberta", "Calgary", "Supermarket", 13900),
        ("S011", "Seattle Pike Place", "West", "Washington", "Seattle", "Supermarket", 14200),
        ("S012", "Portland Burnside Outlet", "West", "Oregon", "Portland", "Outlet", 9400),
    ]

    rows: list[dict[str, object]] = []
    whitespace_quirks = 0
    for idx, (sid, name, region, prov, city, fmt, sqft) in enumerate(clean_stores):
        # Inject intentional trailing/leading whitespace quirks on a few text fields
        if idx in (1, 5, 10):
            region = f"{region}  "
            whitespace_quirks += 1
        if idx in (3, 7):
            fmt = f" {fmt} "
            whitespace_quirks += 1
        rows.append(
            {
                "StoreID": sid,
                "StoreName": name,
                "Region": region,
                "ProvinceOrState": prov,
                "City": city,
                "StoreFormat": fmt,
                "SquareFeet": sqft,
            }
        )
    return rows, whitespace_quirks


def build_dim_product() -> tuple[list[dict[str, object]], int, int]:
    # 24 products across 4 generic retail categories (6 each)
    # Every UPC_12 intentionally starts with '0' or '00' to test text preservation
    catalog = [
        ("P001", "001234567890", "Sparkling Citrus Water 12pk", "Beverages", "Sparkling Water", "NorthStream", 4.10, 9.99),
        ("P002", "001234567891", "Cold Brew Coffee Concentrate 32oz", "Beverages", "Coffee & Tea", "RoastCraft", 5.25, 12.49),
        ("P003", "002910482711", "Organic Green Tea 20ct", "Beverages", "Coffee & Tea", "LeafHaven", 2.15, 5.99),
        ("P004", "003847192044", "Pressed Apple Juice 64oz", "Beverages", "Juice", "OrchardVale", 2.80, 6.99),
        ("P005", "014729384751", "Electrolyte Hydration Mix 10ct", "Beverages", "Functional Drinks", "NorthStream", 6.40, 14.99),
        ("P006", "005839201948", "Ginger Kombucha 4pk", "Beverages", "Functional Drinks", "FermentCo", 4.85, 10.99),
        ("P007", "006192837465", "Sea Salt Kettle Chips 8oz", "Snacks", "Chips & Crisps", "CrispMill", 1.75, 4.49),
        ("P008", "007283940122", "Roasted Almonds Unsalted 16oz", "Snacks", "Nuts & Seeds", "TrailPeak", 4.90, 10.49),
        ("P009", "028374659102", "Dark Chocolate Granola Bars 6ct", "Snacks", "Bars", "TrailPeak", 2.40, 5.79),
        ("P010", "009182736455", "Aged Cheddar Popcorn 6oz", "Snacks", "Popcorn", "CrispMill", 1.65, 4.29),
        ("P011", "001928374611", "Spiced Chickpea Puffs 5oz", "Snacks", "Better-For-You", "PulseBite", 1.95, 4.99),
        ("P012", "034829104756", "Maple Pretzel Twists 12oz", "Snacks", "Pretzels", "HearthBake", 2.10, 5.29),
        ("P013", "004728193045", "Botanical Hand Soap 12oz", "Personal Care", "Bath & Body", "PureRoot", 2.60, 6.99),
        ("P014", "005619283740", "Daily Mineral Sunscreen SPF 50", "Personal Care", "Skin Care", "SunShield", 6.80, 16.99),
        ("P015", "049281736450", "Peppermint Lip Balm 3pk", "Personal Care", "Lip Care", "PureRoot", 2.20, 6.49),
        ("P016", "006728193401", "Gentle Oat Shampoo 16oz", "Personal Care", "Hair Care", "Botaniq", 4.30, 11.49),
        ("P017", "007819203412", "Bamboo Toothbrush 4pk", "Personal Care", "Oral Care", "BrightSmile", 3.10, 8.99),
        ("P018", "058392019283", "Sensitive Deodorant Stick", "Personal Care", "Deodorant", "PureRoot", 3.45, 9.49),
        ("P019", "008192837461", "Plant-Based Dish Liquid 24oz", "Household", "Kitchen Care", "CleanNest", 2.05, 5.49),
        ("P020", "009283746519", "Concentrated Laundry Detergent 64oz", "Household", "Laundry", "CleanNest", 6.50, 15.99),
        ("P021", "061928374652", "Recycled Paper Towels 6-Roll", "Household", "Paper Goods", "EcoFiber", 5.80, 13.49),
        ("P022", "001122334455", "Compostable Trash Bags 30ct", "Household", "Waste & Storage", "EcoFiber", 4.40, 10.99),
        ("P023", "002233445566", "Lavender Surface Cleaner 28oz", "Household", "Surface Care", "CleanNest", 2.30, 5.99),
        ("P024", "073344556677", "Unscented Dryer Sheets 120ct", "Household", "Laundry", "EcoFiber", 2.95, 7.49),
    ]

    rows: list[dict[str, object]] = []
    whitespace_quirks = 0
    leading_zero_upcs = 0
    for idx, (pid, upc, name, cat, subcat, brand, std_cost, _base_price) in enumerate(catalog):
        if upc.startswith("0"):
            leading_zero_upcs += 1
        # Inject trailing whitespace in a few Category / SubCategory values
        if idx in (0, 8, 15, 20):
            cat = f"{cat}  "
            whitespace_quirks += 1
        if idx in (4, 19):
            subcat = f"{subcat} "
            whitespace_quirks += 1
        rows.append(
            {
                "ProductID": pid,
                "UPC_12": upc,
                "ProductName": name,
                "Category": cat,
                "SubCategory": subcat,
                "Brand": brand,
                "StandardUnitCost": f"{std_cost:.2f}",
            }
        )
    return rows, whitespace_quirks, leading_zero_upcs


def generate_fact_sales(
    dim_date: list[dict[str, object]],
    dim_store: list[dict[str, object]],
    dim_product: list[dict[str, object]],
) -> tuple[list[dict[str, object]], list[dict[str, object]], dict[str, int]]:
    rng = random.Random(SEED)

    # Map base prices cleanly from product list
    base_prices = {
        "P001": 9.99, "P002": 12.49, "P003": 5.99, "P004": 6.99, "P005": 14.99, "P006": 10.99,
        "P007": 4.49, "P008": 10.49, "P009": 5.79, "P010": 4.29, "P011": 4.99, "P012": 5.29,
        "P013": 6.99, "P014": 16.99, "P015": 6.49, "P016": 11.49, "P017": 8.99, "P018": 9.49,
        "P019": 5.49, "P020": 15.99, "P021": 13.49, "P022": 10.99, "P023": 5.99, "P024": 7.49,
    }
    std_costs = {row["ProductID"]: float(row["StandardUnitCost"]) for row in dim_product}
    store_ids = [row["StoreID"] for row in dim_store]
    store_formats = {row["StoreID"]: str(row["StoreFormat"]).strip() for row in dim_store}
    product_ids = [row["ProductID"] for row in dim_product]

    channels = ["Online", "Flagship", "Supermarket", "Outlet"]
    channel_weights_by_format = {
        "Flagship": [0.22, 0.62, 0.10, 0.06],
        "Supermarket": [0.20, 0.08, 0.66, 0.06],
        "Outlet": [0.18, 0.05, 0.10, 0.67],
    }

    # Monthly seasonality multipliers (summer & Q4 holiday lift)
    month_multiplier = {
        1: 0.85, 2: 0.88, 3: 0.95, 4: 0.98, 5: 1.05, 6: 1.08,
        7: 1.12, 8: 1.10, 9: 1.00, 10: 1.04, 11: 1.22, 12: 1.35,
    }

    clean_rows: list[dict[str, object]] = []
    order_seq = 1

    for d_row in dim_date:
        date_str = str(d_row["Date"])
        year = int(d_row["Year"])
        month_no = int(d_row["MonthNo"])
        is_weekend = d_row["IsWeekend"] == "True"

        # ~13.7 rows/day average -> ~10,000 rows over 730 days
        year_growth = 1.08 if year == 2026 else 1.00
        weekend_lift = 1.22 if is_weekend else 0.93
        expected_orders = 12.6 * month_multiplier[month_no] * weekend_lift * year_growth
        # Poisson-like draw via sum of uniforms / jitter
        n_orders = max(6, int(round(expected_orders + rng.uniform(-2.5, 2.5))))

        for _ in range(n_orders):
            sid = rng.choice(store_ids)
            fmt = store_formats[sid]
            channel = rng.choices(channels, weights=channel_weights_by_format[fmt], k=1)[0]
            pid = rng.choice(product_ids)

            # Promo more frequent in Nov/Dec and on Outlet/Supermarket
            promo_prob = 0.24
            if month_no in (11, 12):
                promo_prob += 0.10
            if channel == "Outlet":
                promo_prob += 0.08
            is_promo = rng.random() < promo_prob

            if is_promo:
                units = rng.choices([2, 3, 4, 5, 6, 8], weights=[25, 28, 22, 13, 8, 4], k=1)[0]
                discount_pct = rng.choice([0.10, 0.15, 0.20, 0.25])
            else:
                units = rng.choices([1, 2, 3, 4], weights=[48, 32, 14, 6], k=1)[0]
                discount_pct = rng.choices([0.00, 0.05], weights=[90, 10], k=1)[0]

            # Slight channel price/cost realism (Outlet slightly lower list price; slight inflation in 2026)
            inflation = 1.03 if year == 2026 else 1.00
            channel_price_factor = 0.92 if channel == "Outlet" else (1.02 if channel == "Flagship" else 1.00)
            unit_price = round(base_prices[pid] * channel_price_factor * inflation, 2)
            unit_cost = round(std_costs[pid] * (1.02 if year == 2026 else 1.00), 2)

            gross_rev = round(units * unit_price, 2)
            net_rev = round(gross_rev * (1.0 - discount_pct), 2)
            cogs = round(units * unit_cost, 2)
            gross_profit = round(net_rev - cogs, 2)

            clean_rows.append(
                {
                    "OrderID": f"ORD-{year}-{order_seq:05d}",
                    "Date": date_str,
                    "StoreID": sid,
                    "ProductID": pid,
                    "Channel": channel,
                    "Units": units,
                    "UnitPrice": f"{unit_price:.2f}",
                    "UnitCost": f"{unit_cost:.2f}",
                    "DiscountPct": f"{discount_pct:.2f}",
                    "PromoFlag": "True" if is_promo else "False",
                    "GrossRevenue": f"{gross_rev:.2f}",
                    "NetRevenue": f"{net_rev:.2f}",
                    "COGS": f"{cogs:.2f}",
                    "GrossProfit": f"{gross_profit:.2f}",
                }
            )
            order_seq += 1

    # Build raw_rows with controlled quirks:
    # 1) Mixed casing / trailing spaces on Channel for ~18 rows
    # 2) Exactly 2 exact duplicate rows appended/inserted
    raw_rows = [dict(r) for r in clean_rows]
    casing_variants = ["online", "ONLINE", "flagship ", " SuperMarket", "outlet", "FLAGSHIP"]
    channel_quirk_indices = [12, 47, 105, 233, 512, 888, 1204, 1950, 2740, 3501, 4410, 5600, 6820, 7905, 8450]
    channel_quirks = 0
    for i, idx in enumerate(channel_quirk_indices):
        if idx < len(raw_rows):
            orig = str(raw_rows[idx]["Channel"])
            if orig == "Online":
                raw_rows[idx]["Channel"] = "online " if i % 2 == 0 else "ONLINE"
            elif orig == "Flagship":
                raw_rows[idx]["Channel"] = "flagship " if i % 2 == 0 else "FLAGSHIP"
            elif orig == "Supermarket":
                raw_rows[idx]["Channel"] = " SuperMarket" if i % 2 == 0 else "supermarket"
            else:
                raw_rows[idx]["Channel"] = "outlet " if i % 2 == 0 else "OUTLET"
            channel_quirks += 1
    _ = casing_variants

    # Inject 2 exact duplicate rows (matching the cleaned or raw row identically so Table.Distinct removes them)
    dup_indices = [150, 4200]
    for dup_i in dup_indices:
        raw_rows.append(dict(raw_rows[dup_i]))

    quirk_counts = {
        "channel_casing_whitespace_rows": channel_quirks,
        "exact_duplicate_rows": len(dup_indices),
    }
    return raw_rows, clean_rows, quirk_counts


def write_csv(path: Path, fieldnames: list[str], rows: list[dict[str, object]]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)


def summarize_fact(rows: list[dict[str, object]]) -> dict[str, float | int]:
    total_units = sum(int(r["Units"]) for r in rows)
    total_gross_rev = round(sum(float(r["GrossRevenue"]) for r in rows), 2)
    total_net_rev = round(sum(float(r["NetRevenue"]) for r in rows), 2)
    total_cogs = round(sum(float(r["COGS"]) for r in rows), 2)
    total_gp = round(sum(float(r["GrossProfit"]) for r in rows), 2)
    return {
        "row_count": len(rows),
        "total_units": total_units,
        "gross_revenue": total_gross_rev,
        "net_revenue": total_net_rev,
        "cogs": total_cogs,
        "gross_profit": total_gp,
    }


def write_reconciliation_baseline(
    raw_stats: dict[str, float | int],
    clean_stats: dict[str, float | int],
    clean_rows: list[dict[str, object]],
    quirk_summary: dict[str, int],
) -> None:
    DOCS_DIR.mkdir(parents=True, exist_ok=True)

    by_year: dict[str, dict[str, float | int]] = defaultdict(
        lambda: {"rows": 0, "units": 0, "net_revenue": 0.0, "gross_profit": 0.0}
    )
    by_channel: dict[str, dict[str, float | int]] = defaultdict(
        lambda: {"rows": 0, "units": 0, "net_revenue": 0.0, "gross_profit": 0.0}
    )

    for r in clean_rows:
        yr = str(r["Date"])[:4]
        ch = str(r["Channel"])
        by_year[yr]["rows"] += 1
        by_year[yr]["units"] += int(r["Units"])
        by_year[yr]["net_revenue"] = round(float(by_year[yr]["net_revenue"]) + float(r["NetRevenue"]), 2)
        by_year[yr]["gross_profit"] = round(float(by_year[yr]["gross_profit"]) + float(r["GrossProfit"]), 2)

        by_channel[ch]["rows"] += 1
        by_channel[ch]["units"] += int(r["Units"])
        by_channel[ch]["net_revenue"] = round(float(by_channel[ch]["net_revenue"]) + float(r["NetRevenue"]), 2)
        by_channel[ch]["gross_profit"] = round(float(by_channel[ch]["gross_profit"]) + float(r["GrossProfit"]), 2)

    gross_margin_pct = (clean_stats["gross_profit"] / clean_stats["net_revenue"]) * 100.0
    aov = clean_stats["net_revenue"] / clean_stats["row_count"]

    lines = [
        "# Reconciliation Baseline (`powerbi-retail-analytics`)",
        "",
        "Generated automatically by `scripts/generate_star_schema.py` (deterministic seed `20250101`).",
        "Use these exact post-Power-Query figures to verify `$0.00` parity in Power BI Desktop.",
        "",
        "## 1. Raw vs. Cleaned Parity Summary",
        "",
        "| Metric | Raw CSV (`fact_sales.csv`) | Expected Cleaned (Post-M) | Expected PBI Delta |",
        "| --- | ---: | ---: | ---: |",
        f"| Fact Row Count | {raw_stats['row_count']:,} | {clean_stats['row_count']:,} | 0 |",
        f"| Total Units | {raw_stats['total_units']:,} | {clean_stats['total_units']:,} | 0 |",
        f"| Total GrossRevenue | ${raw_stats['gross_revenue']:,.2f} | ${clean_stats['gross_revenue']:,.2f} | $0.00 |",
        f"| Total NetRevenue | ${raw_stats['net_revenue']:,.2f} | ${clean_stats['net_revenue']:,.2f} | $0.00 |",
        f"| Total COGS | ${raw_stats['cogs']:,.2f} | ${clean_stats['cogs']:,.2f} | $0.00 |",
        f"| Total GrossProfit | ${raw_stats['gross_profit']:,.2f} | ${clean_stats['gross_profit']:,.2f} | $0.00 |",
        f"| Gross Margin % | — | {gross_margin_pct:.2f}% | 0.00% |",
        f"| Average Order Value (AOV) | — | ${aov:,.2f} | $0.00 |",
        "",
        "## 2. Exact DAX Reconciliation Constants",
        "",
        "Copy these exact unrounded/2-decimal constants into `[Reconciliation Delta]` in `dax/measures.dax`:",
        "",
        f"- **Expected Clean NetRevenue:** `{clean_stats['net_revenue']:.2f}`",
        f"- **Expected Clean GrossProfit:** `{clean_stats['gross_profit']:.2f}`",
        f"- **Expected Clean Row Count:** `{clean_stats['row_count']}`",
        f"- **Expected Clean Total Units:** `{clean_stats['total_units']}`",
        "",
        "## 3. Clean Breakdown by Year",
        "",
        "| Year | Orders | Units | NetRevenue | GrossProfit |",
        "| --- | ---: | ---: | ---: | ---: |",
    ]
    for yr in sorted(by_year):
        s = by_year[yr]
        lines.append(
            f"| {yr} | {s['rows']:,} | {s['units']:,} | ${s['net_revenue']:,.2f} | ${s['gross_profit']:,.2f} |"
        )

    lines.extend(
        [
            "",
            "## 4. Clean Breakdown by Channel",
            "",
            "| Channel | Orders | Units | NetRevenue | GrossProfit |",
            "| --- | ---: | ---: | ---: | ---: |",
        ]
    )
    for ch in sorted(by_channel):
        s = by_channel[ch]
        lines.append(
            f"| {ch} | {s['rows']:,} | {s['units']:,} | ${s['net_revenue']:,.2f} | ${s['gross_profit']:,.2f} |"
        )

    lines.extend(
        [
            "",
            "## 5. Injected Raw-Data Quirks (Cleaned by Power Query `.pq`)",
            "",
            f"- **Trailing/leading whitespace fields (`dim_store` + `dim_product`):** {quirk_summary['dim_whitespace']} values",
            f"- **Mixed-case / whitespace `Channel` rows (`fact_sales`):** {quirk_summary['channel_casing_whitespace_rows']} rows",
            f"- **Exact duplicate rows (`fact_sales`):** {quirk_summary['exact_duplicate_rows']} rows",
            f"- **Leading-zero 12-digit `UPC_12` strings (`dim_product`):** {quirk_summary['leading_zero_upcs']} of 24 SKUs",
            "",
        ]
    )

    (DOCS_DIR / "reconciliation_baseline.md").write_text("\n".join(lines), encoding="utf-8")


def main() -> None:
    dim_date = build_dim_date(START_DATE, END_DATE)
    dim_store, store_ws = build_dim_store()
    dim_product, prod_ws, leading_zero_upcs = build_dim_product()
    raw_fact, clean_fact, fact_quirks = generate_fact_sales(dim_date, dim_store, dim_product)

    write_csv(
        RAW_DATA_DIR / "dim_date.csv",
        ["Date", "Year", "Quarter", "QuarterSort", "MonthNo", "MonthName", "YearMonth", "WeekNo", "IsWeekend", "DayName"],
        dim_date,
    )
    write_csv(
        RAW_DATA_DIR / "dim_store.csv",
        ["StoreID", "StoreName", "Region", "ProvinceOrState", "City", "StoreFormat", "SquareFeet"],
        dim_store,
    )
    write_csv(
        RAW_DATA_DIR / "dim_product.csv",
        ["ProductID", "UPC_12", "ProductName", "Category", "SubCategory", "Brand", "StandardUnitCost"],
        dim_product,
    )
    write_csv(
        RAW_DATA_DIR / "fact_sales.csv",
        [
            "OrderID", "Date", "StoreID", "ProductID", "Channel", "Units",
            "UnitPrice", "UnitCost", "DiscountPct", "PromoFlag",
            "GrossRevenue", "NetRevenue", "COGS", "GrossProfit",
        ],
        raw_fact,
    )

    raw_stats = summarize_fact(raw_fact)
    clean_stats = summarize_fact(clean_fact)
    quirk_summary = {
        "dim_whitespace": store_ws + prod_ws,
        "channel_casing_whitespace_rows": fact_quirks["channel_casing_whitespace_rows"],
        "exact_duplicate_rows": fact_quirks["exact_duplicate_rows"],
        "leading_zero_upcs": leading_zero_upcs,
    }
    write_reconciliation_baseline(raw_stats, clean_stats, clean_fact, quirk_summary)

    raw_net = f"${raw_stats['net_revenue']:,.2f}"
    clean_net = f"${clean_stats['net_revenue']:,.2f}"
    raw_gp = f"${raw_stats['gross_profit']:,.2f}"
    clean_gp = f"${clean_stats['gross_profit']:,.2f}"

    print("=== RECONCILIATION AUDIT ===")
    print(f"{'Metric':<28} {'Raw CSV':>16} {'Cleaned Expect':>16} {'PBI Target Delta':>18}")
    print("-" * 80)
    print(f"{'Fact Row Count':<28} {raw_stats['row_count']:>16,} {clean_stats['row_count']:>16,} {'0':>18}")
    print(f"{'Total Units':<28} {raw_stats['total_units']:>16,} {clean_stats['total_units']:>16,} {'0':>18}")
    print(f"{'Total NetRevenue':<28} {raw_net:>16} {clean_net:>16} {'$0.00':>18}")
    print(f"{'Total GrossProfit':<28} {raw_gp:>16} {clean_gp:>16} {'$0.00':>18}")
    print("-" * 80)
    print(
        "Quirks injected -> "
        f"dim whitespace: {quirk_summary['dim_whitespace']}, "
        f"mixed-case/space Channel: {quirk_summary['channel_casing_whitespace_rows']}, "
        f"exact dup rows: {quirk_summary['exact_duplicate_rows']}, "
        f"leading-zero UPCs: {quirk_summary['leading_zero_upcs']}/24"
    )
    print(f"Baseline written to: {DOCS_DIR / 'reconciliation_baseline.md'}")


if __name__ == "__main__":
    main()
