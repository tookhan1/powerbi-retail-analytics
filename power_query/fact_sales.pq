// fact_sales.pq
// Paste into Power BI Desktop > Power Query Editor > New Blank Query > Advanced Editor.
// Prerequisite: a Text Parameter named `RawDataFolder`: a web address (default: this repo's raw_data on GitHub)
// or a local folder (e.g., C:\projects\pbi-retail\raw_data).

let
    // Read from GitHub when RawDataFolder is a web address, else from a local folder (trailing slash optional)
    IsWeb = Text.StartsWith(RawDataFolder, "http"),
    FileBytes = if IsWeb
        then Web.Contents(Text.TrimEnd(RawDataFolder, "/") & "/fact_sales.csv")
        else File.Contents(Text.TrimEnd(RawDataFolder, "\") & "\fact_sales.csv"),
    Source = Csv.Document(
        FileBytes,
        [Delimiter = ",", Encoding = 65001, QuoteStyle = QuoteStyle.Csv]
    ),
    PromotedHeaders = Table.PromoteHeaders(Source, [PromoteAllScalars = true]),

    // Enforce explicit types with en-US culture BEFORE any auto-detection strips IDs or misparses dates
    TypedColumns = Table.TransformColumnTypes(
        PromotedHeaders,
        {
            {"OrderID", type text},
            {"Date", type date},
            {"StoreID", type text},
            {"ProductID", type text},
            {"Channel", type text},
            {"Units", Int64.Type},
            {"UnitPrice", Currency.Type},
            {"UnitCost", Currency.Type},
            {"DiscountPct", type number},
            {"PromoFlag", type logical},
            {"GrossRevenue", Currency.Type},
            {"NetRevenue", Currency.Type},
            {"COGS", Currency.Type},
            {"GrossProfit", Currency.Type}
        },
        "en-US"
    ),

    // Trim IDs and normalize Channel casing + whitespace (fixes raw quirks like "online ", "FLAGSHIP", " SuperMarket")
    CleanedText = Table.TransformColumns(
        TypedColumns,
        {
            {"OrderID", each Text.Trim(_), type text},
            {"StoreID", each Text.Trim(_), type text},
            {"ProductID", each Text.Trim(_), type text},
            {"Channel", each Text.Proper(Text.Trim(_)), type text}
        }
    ),

    // Deduplicate exact duplicate rows injected in raw CSV
    DeduplicatedRows = Table.Distinct(CleanedText)
in
    DeduplicatedRows
