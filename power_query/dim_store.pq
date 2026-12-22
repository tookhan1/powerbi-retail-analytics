// dim_store.pq
// Paste into Power BI Desktop > Power Query Editor > New Blank Query > Advanced Editor.
// Prerequisite: a Text Parameter named `RawDataFolder`: a web address (default: this repo's raw_data on GitHub)
// or a local folder (e.g., C:\projects\pbi-retail\raw_data).

let
    // Read from GitHub when RawDataFolder is a web address, else from a local folder (trailing slash optional)
    IsWeb = Text.StartsWith(RawDataFolder, "http"),
    FileBytes = if IsWeb
        then Web.Contents(Text.TrimEnd(RawDataFolder, "/") & "/dim_store.csv")
        else File.Contents(Text.TrimEnd(RawDataFolder, "\") & "\dim_store.csv"),
    Source = Csv.Document(
        FileBytes,
        [Delimiter = ",", Encoding = 65001, QuoteStyle = QuoteStyle.Csv]
    ),
    PromotedHeaders = Table.PromoteHeaders(Source, [PromoteAllScalars = true]),

    TypedColumns = Table.TransformColumnTypes(
        PromotedHeaders,
        {
            {"StoreID", type text},
            {"StoreName", type text},
            {"Region", type text},
            {"ProvinceOrState", type text},
            {"City", type text},
            {"StoreFormat", type text},
            {"SquareFeet", Int64.Type}
        },
        "en-US"
    ),

    // Trim whitespace quirks on Region, StoreFormat, and other text attributes
    CleanedText = Table.TransformColumns(
        TypedColumns,
        {
            {"StoreID", each Text.Trim(_), type text},
            {"StoreName", each Text.Trim(_), type text},
            {"Region", each Text.Trim(_), type text},
            {"ProvinceOrState", each Text.Trim(_), type text},
            {"City", each Text.Trim(_), type text},
            {"StoreFormat", each Text.Trim(_), type text}
        }
    ),

    // Guarantee dimension key uniqueness (1-side of star schema)
    DistinctStores = Table.Distinct(CleanedText, {"StoreID"})
in
    DistinctStores
