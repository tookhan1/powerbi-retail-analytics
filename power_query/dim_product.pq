// dim_product.pq
// Paste into Power BI Desktop > Power Query Editor > New Blank Query > Advanced Editor.
// Prerequisite: a Text Parameter named `RawDataFolder`: a web address (default: this repo's raw_data on GitHub)
// or a local folder (e.g., C:\projects\pbi-retail\raw_data).

let
    // Read from GitHub when RawDataFolder is a web address, else from a local folder (trailing slash optional)
    IsWeb = Text.StartsWith(RawDataFolder, "http"),
    FileBytes = if IsWeb
        then Web.Contents(Text.TrimEnd(RawDataFolder, "/") & "/dim_product.csv")
        else File.Contents(Text.TrimEnd(RawDataFolder, "\") & "\dim_product.csv"),
    Source = Csv.Document(
        FileBytes,
        [Delimiter = ",", Encoding = 65001, QuoteStyle = QuoteStyle.Csv]
    ),
    PromotedHeaders = Table.PromoteHeaders(Source, [PromoteAllScalars = true]),

    // Force UPC_12 and ProductID to text immediately so leading zeros are never stripped
    TypedColumns = Table.TransformColumnTypes(
        PromotedHeaders,
        {
            {"ProductID", type text},
            {"UPC_12", type text},
            {"ProductName", type text},
            {"Category", type text},
            {"SubCategory", type text},
            {"Brand", type text},
            {"StandardUnitCost", Currency.Type}
        },
        "en-US"
    ),

    // Trim trailing/leading whitespace and pad UPC_12 to exactly 12 characters with leading zeros
    CleanedText = Table.TransformColumns(
        TypedColumns,
        {
            {"ProductID", each Text.Trim(_), type text},
            {"UPC_12", each Text.PadStart(Text.Trim(_), 12, "0"), type text},
            {"ProductName", each Text.Trim(_), type text},
            {"Category", each Text.Trim(_), type text},
            {"SubCategory", each Text.Trim(_), type text},
            {"Brand", each Text.Trim(_), type text}
        }
    ),

    // Guarantee dimension key uniqueness (1-side of star schema)
    DistinctProducts = Table.Distinct(CleanedText, {"ProductID"})
in
    DistinctProducts
