import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, ChevronLeft, ChevronRight, Filter, RotateCcw } from "lucide-react";
import { DS, formatDate } from "../../../styles/adminDesignSystem";
import analyticsService from "../../../services/admin/analyticsReportsService";

const PERIOD_BADGE = {
    monthly: "bg-[#dbeafe] text-[#1e40af] px-2 py-1 rounded-full text-xs font-semibold",
    half_yearly: "bg-[#f3e8ff] text-[#6b21a8] px-2 py-1 rounded-full text-xs font-semibold",
    yearly: "bg-[#dcfce7] text-[#166534] px-2 py-1 rounded-full text-xs font-semibold",
};

const PERIOD_LABEL = {
    monthly: "Monthly",
    half_yearly: "Half-Yearly",
    yearly: "Yearly",
};

function ReportsList({ onViewReport }) {
    const [search, setSearch] = useState("");
    const [periodFilter, setPeriodFilter] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;

    const { data: response, isLoading, isError } = useQuery({
        queryKey: ["reports", search, periodFilter, currentPage],
        queryFn: () => analyticsService.getAllReports({
            search: search || undefined,
            period: periodFilter || undefined,
            page: currentPage,
            pageSize: itemsPerPage,
        }),
        retry: 1,
    });

    const reports = response?.results || [];
    const totalPages = response?.total_pages || 1;
    const totalCount = response?.count || 0;
    const startIndex = (currentPage - 1) * itemsPerPage;
    const getPeriodKey = (periodName) =>
            periodName?.toLowerCase().replace(/[\s-]/g, "_") || "";

    const handleReset = () => {
        setSearch(""); setPeriodFilter(""); setCurrentPage(1);
    };

    return (
        <div className="space-y-4">

            {/* Header */}
            {/* <div>
                <h1 className="text-2xl font-bold text-[#8A1B1B]">Reports</h1>
                <p className="text-sm text-[#666] mt-1">
                    Automatically generated periodic behavioral risk reports.
                </p>
            </div> */}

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
                <select
                    value={periodFilter}
                    onChange={(e) => { setPeriodFilter(e.target.value); setCurrentPage(1); }}
                    className={DS.selectInput}
                >
                    <option value="">All Periods</option>
                    <option value="monthly">Monthly</option>
                    <option value="half_yearly">Half-Yearly</option>
                    <option value="yearly">Yearly</option>
                </select>
                <button onClick={handleReset} className={DS.btnReset}>
                    <RotateCcw className="w-4 h-4" /> Reset
                </button>
                <div className={`${DS.countBadge} ml-auto`}>
                    Total Reports: <span className="font-bold">{totalCount}</span>
                </div>
            </div>

            {/* Table */}
            <div className={DS.tableWrapper}>
                {isLoading ? (
                    <p className={DS.tableLoading}>Loading reports...</p>
                ) : isError ? (
                    <p className={DS.tableError}>Error loading reports.</p>
                ) : reports.length === 0 ? (
                    <p className={DS.tableEmpty}>No reports found. Reports are auto-generated on the last day of each period.</p>
                ) : (
                    <>
                        <div className={DS.tableScroll}>
                            <table className={DS.table}>
                                <thead>
                                    <tr className={DS.tableHeadRow}>
                                        {["ID", "NAME", "PERIOD", "THREADS", "DATE GENERATED", "ACTIONS"].map((h) => (
                                            <th key={h} className={DS.tableHeadCell}>{h}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {reports.map((report, index) => (
                                        <tr
                                            key={report.report_id}
                                            className={index % 2 === 0 ? DS.tableRowEven : DS.tableRowOdd}
                                        >
                                            <td className={DS.tableCell}>{startIndex + index + 1}</td>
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
                                                    onClick={() => onViewReport(report)}
                                                    className={DS.btnView}
                                                >
                                                    View
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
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
                    </>
                )}
            </div>
        </div>
    );
}

export default ReportsList;