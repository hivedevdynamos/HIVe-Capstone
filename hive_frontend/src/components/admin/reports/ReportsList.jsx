import { useState, useEffect } from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { Search, ChevronLeft, ChevronRight, RotateCcw, SearchX } from "lucide-react";
import { DS, formatDate } from "../../../styles/adminDesignSystem";
import analyticsService from "../../../services/admin/analyticsReportsService";
import FilterSelect from "../shared/FilterSelect";
import ResponsiveTable from "../shared/ResponsiveTable";

// ── Constants ─────────────────────────────────────────────────────────────────

const PERIOD_BADGE = {
    monthly: "bg-[#dbeafe] text-[#1e40af] px-2 py-1 rounded-full text-xs font-semibold",
    half_yearly: "bg-[#f3e8ff] text-[#6b21a8] px-2 py-1 rounded-full text-xs font-semibold",
    yearly: "bg-[#dcfce7] text-[#166534] px-2 py-1 rounded-full text-xs font-semibold",
};

const PERIOD_OPTIONS = [
    { value: "",            label: "All Periods" },
    { value: "monthly",     label: "Monthly" },
    { value: "half_yearly", label: "Half-Yearly" },
    { value: "yearly",      label: "Yearly" },
];

const fieldLabel =
    "block text-[10px] font-semibold uppercase tracking-wide text-ink-muted mb-1";
const fieldInput =
    "w-full h-10 px-3 rounded-lg border border-line bg-white text-sm text-ink " +
    "focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand transition";

// ── Cell helpers ──────────────────────────────────────────────────────────────

const getPeriodKey = (periodName) =>
    periodName?.toLowerCase().replace(/[\s-]/g, "_") || "";

const periodBadge = (r) => (
    <span className={PERIOD_BADGE[getPeriodKey(r.period_name)] || PERIOD_BADGE.monthly}>
        {r.period_name}
    </span>
);

const dateRange = (r) =>
    `${formatDate(r.report_date_start)} - ${formatDate(r.report_date_end)}`;

function useDebounce(value, delay = 400) {
    const [debounced, setDebounced] = useState(value);
    useEffect(() => {
        const t = setTimeout(() => setDebounced(value), delay);
        return () => clearTimeout(t);
    }, [value, delay]);
    return debounced;
}

// ── Component ─────────────────────────────────────────────────────────────────

function ReportsList({ onViewReport }) {
    const [search, setSearch]             = useState("");
    const [periodFilter, setPeriodFilter] = useState("");   // draft
    const [dateStart, setDateStart]       = useState("");   // draft
    const [dateEnd, setDateEnd]           = useState("");   // draft
    const [applied, setApplied]           = useState({ period: "", dateStart: "", dateEnd: "" });
    const [currentPage, setCurrentPage]   = useState(1);
    const itemsPerPage = 10;

    const debouncedSearch = useDebounce(search);
    const invalidRange = Boolean(dateStart && dateEnd && dateStart > dateEnd);

    const { data: response, isLoading, isError } = useQuery({
        queryKey: ["reports", debouncedSearch, applied, currentPage],
        queryFn: () => analyticsService.getAllReports({
            search:    debouncedSearch   || undefined,
            period:    applied.period    || undefined,
            dateStart: applied.dateStart || undefined,
            dateEnd:   applied.dateEnd   || undefined,
            page:      currentPage,
            pageSize:  itemsPerPage,
        }),
        placeholderData: keepPreviousData,
        retry: 1,
    });

    const reports = response?.results || [];
    const totalPages = response?.total_pages || 1;
    const totalCount = response?.count || 0;
    const startIndex = (currentPage - 1) * itemsPerPage;

    const handleApply = () => {
        if (invalidRange) return;
        setApplied({ period: periodFilter, dateStart, dateEnd });
        setCurrentPage(1);
    };

    const handleReset = () => {
        setSearch("");
        setPeriodFilter("");
        setDateStart("");
        setDateEnd("");
        setApplied({ period: "", dateStart: "", dateEnd: "" });
        setCurrentPage(1);
    };

    return (
        <div className="space-y-5">

            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                {/* <h1 className="text-2xl font-bold text-brand">Reports</h1> */}
                <div className={DS.countBadge}>
                    Total Reports: <span className="font-bold">{totalCount}</span>
                </div>
            </div>

            {/* Filter card */}
            <div className="bg-white border border-line rounded-xl p-3 sm:p-4 shadow-sm">
                <div className="grid grid-cols-2 sm:grid-cols-3
                    xl:grid-cols-[minmax(220px,1fr)_150px_150px_150px_auto]
                    gap-x-2.5 gap-y-2.5 items-end">

                    {/* Search */}
                    <div className="col-span-2 sm:col-span-3 xl:col-span-1 relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-brand w-4 h-4" />
                        <input
                            type="text"
                            placeholder="Search reports..."
                            value={search}
                            onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }}
                            className={`${fieldInput} pl-9`}
                            aria-label="Search reports"
                        />
                    </div>

                    {/* From */}
                    <div>
                        <label className={fieldLabel}>From</label>
                        <input
                            type="date"
                            value={dateStart}
                            max={dateEnd || undefined}
                            onChange={(e) => setDateStart(e.target.value)}
                            className={fieldInput}
                        />
                    </div>

                    {/* To */}
                    <div>
                        <label className={fieldLabel}>To</label>
                        <input
                            type="date"
                            value={dateEnd}
                            min={dateStart || undefined}
                            onChange={(e) => setDateEnd(e.target.value)}
                            className={fieldInput}
                        />
                    </div>

                    {/* Period */}
                    <div className="col-span-2 sm:col-span-1">
                        <label className={fieldLabel}>Period</label>
                        <FilterSelect
                            value={periodFilter}
                            onChange={setPeriodFilter}
                            options={PERIOD_OPTIONS}
                            ariaLabel="Period"
                        />
                    </div>

                    {/* Actions */}
                    <div className="col-span-2 sm:col-span-3 xl:col-span-1 flex gap-2 sm:justify-end">
                        <button
                            onClick={handleApply}
                            disabled={invalidRange}
                            className="flex-1 sm:flex-none h-10 px-5 rounded-lg bg-brand text-white
                                text-sm font-semibold hover:bg-brand-dark transition
                                disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Apply
                        </button>
                        <button
                            onClick={handleReset}
                            className="flex-1 sm:flex-none h-10 px-4 rounded-lg border border-brand
                                text-brand text-sm font-semibold hover:bg-tint transition
                                inline-flex items-center justify-center gap-1.5"
                        >
                            <RotateCcw className="w-4 h-4" /> Reset
                        </button>
                    </div>
                </div>

                {invalidRange && (
                    <p className="text-xs text-brand font-medium mt-2">
                        Start date can't be later than end date.
                    </p>
                )}
            </div>

            {/* Table / states */}
            {isLoading ? (
                <p className={DS.tableLoading}>Loading reports...</p>
            ) : isError ? (
                <p className={DS.tableError}>Error loading reports.</p>
            ) : reports.length === 0 ? (
                <div className="border border-line rounded-2xl p-10 bg-white text-center">
                    <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-tint text-brand
                        flex items-center justify-center">
                        <SearchX className="w-7 h-7" />
                    </div>
                    <p className="text-sm font-semibold text-brand mb-1">No reports found</p>
                    <p className="text-xs text-ink-faint max-w-sm mx-auto">
                        No reports match the selected search, period, or date range.
                        Try a different range or reset the filters. Reports are
                        auto-generated on the last day of each period.
                    </p>
                </div>
            ) : (
                <ResponsiveTable
                    rows={reports}
                    getRowKey={(r) => r.report_id}
                    startIndex={startIndex}
                    columns={[
                        { header: "#",              cell: (_, n) => n },
                        { header: "REPORT PERIOD",  cell: dateRange },
                        { header: "PERIOD",         cell: periodBadge },
                        { header: "THREAD",        muted: true, cell: (r) => r.thread_count },
                        { header: "DATE GENERATED", muted: true, cell: (r) => formatDate(r.report_created_at) },
                    ]}
                    action={{
                        label: "View",
                        mobileLabel: "View Report",
                        onClick: (r) => {
                            const n = startIndex + reports.indexOf(r) + 1;
                            onViewReport(r, n);
                        },
                    }}
                    card={{
                        eyebrow: (_, n) => `#${n}`,
                        title:   dateRange,
                        badge:   periodBadge,
                        metaCols: 2,
                        meta: [
                            { label: "Threads",   render: (r) => r.thread_count },
                            { label: "Generated", render: (r) => formatDate(r.report_created_at) },
                        ],
                    }}
                    footer={
                        <div className={DS.paginationWrapper}>
                            <span className={DS.paginationText}>
                                Showing {startIndex + 1}-{Math.min(startIndex + itemsPerPage, totalCount)} of {totalCount}
                            </span>
                            <div className="flex gap-2">
                                <button
                                    onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                                    disabled={currentPage === 1}
                                    className={DS.paginationBtn}
                                    aria-label="Previous page"
                                >
                                    <ChevronLeft className="w-5 h-5 text-brand" />
                                </button>
                                <button
                                    onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                                    disabled={currentPage === totalPages}
                                    className={DS.paginationBtn}
                                    aria-label="Next page"
                                >
                                    <ChevronRight className="w-5 h-5 text-brand" />
                                </button>
                            </div>
                        </div>
                    }
                />
            )}
        </div>
    );
}

export default ReportsList;