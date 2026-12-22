// dim_date.pq
// Paste into Power BI Desktop > Power Query Editor > New Blank Query > Advanced Editor.
// Prerequisite: a Text Parameter named `RawDataFolder`: a web address (default: this repo's raw_data on GitHub)
// or a local folder (e.g., C:\projects\pbi-retail\raw_data).

let
    // Read from GitHub when RawDataFolder is a web address, else from a local folder (trailing slash optional)
    IsWeb = Text.StartsWith(RawDataFolder, "http"),
    FileBytes = if IsWeb
        then Web.Contents(Text.TrimEnd(RawDataFolder, "/") & "/dim_date.csv")
        else File.Contents(Text.TrimEnd(RawDataFolder, "\") & "\dim_date.csv"),
    Source = Csv.Document(
        FileBytes,
        [Delimiter = ",", Encoding = 65001, QuoteStyle = QuoteStyle.Csv]
    ),
    PromotedHeaders = Table.PromoteHeaders(Source, [PromoteAllScalars = true]),

    TypedColumns = Table.TransformColumnTypes(
        PromotedHeaders,
        {
            {"Date", type date},
            {"Year", Int64.Type},
            {"Quarter", type text},
            {"QuarterSort", Int64.Type},
            {"MonthNo", Int64.Type},
            {"MonthName", type text},
            {"YearMonth", type text},
            {"WeekNo", Int64.Type},
            {"IsWeekend", type logical},
            {"DayName", type text}
        },
        "en-US"
    ),

    SortedDates = Table.Sort(TypedColumns, {{"Date", Order.Ascending}}),
    DistinctDates = Table.Distinct(SortedDates, {"Date"})
in
    DistinctDates
