import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, ChevronLeft, ChevronRight, Filter, RotateCcw } from "lucide-react";
import { DS, formatDate } from "../../../styles/adminDesignSystem";
import analyticsService from "../../../services/admin/analyticsReportsService";

const PERIOD_BADGE = {
    monthly: "bg-[#dbeafe] text-[#1e40af] px-2 py-1 rounded-full text-xs font-semibold",
    half_yearly: "bg-[#f3e8ff] text-[#6b21a8] px-2 py-1 rounded-full text-xs font-semibold",
    yearly: "bg-[#dcfce7] text-[#166534] px-2 py-1 rounded-full text-xs font-semibold",
};

function useDebounce(value, delay = 400) {
    const [debounced, setDebounced] = useState(value);
    useEffect(() => {
        const t = setTimeout(() => setDebounced(value), delay);
        return () => clearTimeout(t);
    }, [value, delay]);
    return debounced;
}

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
        keepPreviousData: true,
        retry: 1,
    });

    const reports = response?.results || [];
    const totalPages = response?.total_pages || 1;
    const totalCount = response?.count || 0;
    const startIndex = (currentPage - 1) * itemsPerPage;

    const getPeriodKey = (periodName) =>
        periodName?.toLowerCase().replace(/[\s-]/g, "_") || "";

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
        <div className="space-y-4">

            {/* Search */}
            <div className={`${DS.searchWrapper}`}>
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8A1B1B] w-5 h-5" />
                <input
                    type="text"
                    placeholder="Search reports..."
                    value={search}
                    onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }}
                    className={DS.searchInput}
                />
            </div>

            {/* Filters */}
            <div className={DS.filterRow}>
                <Filter className={DS.filterIcon} />
                <input
                    type="date"
                    value={dateStart}
                    max={dateEnd || undefined}
                    onChange={(e) => setDateStart(e.target.value)}
                    className={DS.selectInput}
                    aria-label="Start date"
                />
                <input
                    type="date"
                    value={dateEnd}
                    min={dateStart || undefined}
                    onChange={(e) => setDateEnd(e.target.value)}
                    className={DS.selectInput}
                    aria-label="End date"
                />
                <select
                    value={periodFilter}
                    onChange={(e) => setPeriodFilter(e.target.value)}
                    className={DS.selectInput}
                >
                    <option value="">All Periods</option>
                    <option value="monthly">Monthly</option>
                    <option value="half_yearly">Half-Yearly</option>
                    <option value="yearly">Yearly</option>
                </select>
                <button
                    onClick={handleApply}
                    disabled={invalidRange}
                    className={`${DS.btnPrimary} disabled:opacity-50 disabled:cursor-not-allowed`}
                >
                    Apply
                </button>
                <button onClick={handleReset} className={DS.btnReset}>
                    <RotateCcw className="w-4 h-4" /> Reset
                </button>
                <div className={`${DS.countBadge} ml-auto`}>
                    Total Reports: <span className="font-bold">{totalCount}</span>
                </div>
            </div>

            {invalidRange && (
                <p className="text-xs text-[#8A1B1B]">Start date can't be later than end date.</p>
            )}

            {/* Table / states */}
            {isLoading ? (
                <p className={DS.tableLoading}>Loading reports...</p>
            ) : isError ? (
                <p className={DS.tableError}>Error loading reports.</p>
            ) : reports.length === 0 ? (
                <div className="border border-[#ead8d8] rounded-xl p-10 bg-white text-center">
                    <p className="text-sm font-semibold text-[#8A1B1B] mb-1">No reports found</p>
                    <p className="text-xs text-[#999]">
                        No reports match the selected search, period, or date range.
                        Try a different range or reset the filters. Reports are auto-generated
                        on the last day of each period.
                    </p>
                </div>
            ) : (
                <div className={DS.tableWrapper}>
                    <div className={DS.tableScroll}>
                        <table className={DS.table}>
                            <thead>
                                <tr className={DS.tableHeadRow}>
                                    {["#", "NAME", "PERIOD", "THREADS", "DATE GENERATED", "ACTIONS"].map((h) => (
                                        <th key={h} className={DS.tableHeadCell}>{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {reports.map((report, index) => {
                                    const sequentialNumber = startIndex + index + 1;
                                    return (
                                        <tr
                                            key={report.report_id}
                                            className={index % 2 === 0 ? DS.tableRowEven : DS.tableRowOdd}
                                        >
                                            <td className={DS.tableCell}>{sequentialNumber}</td>
                                            <td className={DS.tableCell}>
                                                {formatDate(report.report_date_start)} - {formatDate(report.report_date_end)}
                                            </td>
                                            <td className={DS.tableCell}>
                                                <span className={PERIOD_BADGE[getPeriodKey(report.period_name)] || PERIOD_BADGE.monthly}>
                                                    {report.period_name}
                                                </span>
                                            </td>
                                            <td className={DS.tableCellMuted}>{report.thread_count}</td>
                                            <td className={DS.tableCellMuted}>{formatDate(report.report_created_at)}</td>
                                            <td className={DS.tableCell}>
                                                <button
                                                    onClick={() => onViewReport(report, sequentialNumber)}
                                                    className={DS.btnView}
                                                >
                                                    View
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    <div className={DS.paginationWrapper}>
                        <span className={DS.paginationText}>
                            Showing {startIndex + 1}-{Math.min(startIndex + itemsPerPage, totalCount)} of {totalCount}
                        </span>
                        <div className="flex gap-2">
                            <button
                                onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                                disabled={currentPage === 1}
                                className={DS.paginationBtn}
                            >
                                <ChevronLeft className="w-5 h-5 text-[#8A1B1B]" />
                            </button>
                            <button
                                onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                                disabled={currentPage === totalPages}
                                className={DS.paginationBtn}
                            >
                                <ChevronRight className="w-5 h-5 text-[#8A1B1B]" />
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default ReportsList;