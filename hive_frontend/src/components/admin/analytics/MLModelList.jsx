import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, ChevronLeft, ChevronRight, Filter, RotateCcw } from "lucide-react";
import { DS, formatDate } from "../../../styles/adminDesignSystem";
import analyticsService from "../../../services/admin/analyticsReportsService";
import MLModelDetail from "./MLModelDetail";

const STATUS_BADGE = {
    active: "bg-[#317C40] text-white px-3 py-1 rounded-full text-xs font-semibold",
    inactive: "bg-[#555] text-white px-3 py-1 rounded-full text-xs font-semibold",
};

function useDebounce(value, delay = 400) {
    const [debounced, setDebounced] = useState(value);
    useEffect(() => {
        const t = setTimeout(() => setDebounced(value), delay);
        return () => clearTimeout(t);
    }, [value, delay]);
    return debounced;
}

function MLModelList({ onBack }) {
    const [search, setSearch]             = useState("");
    const [statusFilter, setStatusFilter] = useState("");   // draft
    const [dateStart, setDateStart]       = useState("");   // draft
    const [dateEnd, setDateEnd]           = useState("");   // draft
    const [applied, setApplied]           = useState({ status: "", dateStart: "", dateEnd: "" });
    const [currentPage, setCurrentPage]   = useState(1);
    const [selectedModel, setSelectedModel] = useState(null);
    const itemsPerPage = 10;

    const debouncedSearch = useDebounce(search);
    const invalidRange = Boolean(dateStart && dateEnd && dateStart > dateEnd);

    const { data: response, isLoading, isError } = useQuery({
        queryKey: ["mlModels", debouncedSearch, applied, currentPage],
        queryFn: () => analyticsService.getAllMlModels({
            search:    debouncedSearch   || undefined,
            status:    applied.status    || undefined,
            dateStart: applied.dateStart || undefined,
            dateEnd:   applied.dateEnd   || undefined,
            page:      currentPage,
            pageSize:  itemsPerPage,
        }),
        keepPreviousData: true,
        retry: 1,
    });

    const models = response?.results || [];
    const totalPages = response?.total_pages || 1;
    const totalCount = response?.count || 0;
    const startIndex = (currentPage - 1) * itemsPerPage;

    const handleApply = () => {
        if (invalidRange) return;
        setApplied({ status: statusFilter, dateStart, dateEnd });
        setCurrentPage(1);
    };

    const handleReset = () => {
        setSearch("");
        setStatusFilter("");
        setDateStart("");
        setDateEnd("");
        setApplied({ status: "", dateStart: "", dateEnd: "" });
        setCurrentPage(1);
    };

    return (
        <>
            <div className="space-y-4">

                {/* Header */}
                <div className="flex items-center justify-between">
                    <h1 className="text-2xl font-bold text-[#8A1B1B]">AI Model Versions</h1>
                    {/* <button onClick={onBack} className={DS.btnOutline}>← Back</button> */}
                </div>

                {/* Search */}
                <div className="flex gap-3 items-center">
                    <div className={`${DS.searchWrapper} flex-1`}>
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8A1B1B] w-5 h-5" />
                        <input
                            type="text"
                            placeholder="Search by version or data used..."
                            value={search}
                            onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }}
                            className={DS.searchInput}
                        />
                    </div>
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
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className={DS.selectInput}
                    >
                        <option value="">All Status</option>
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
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
                        Total Models: <span className="font-bold">{totalCount}</span>
                    </div>
                </div>

                {invalidRange && (
                    <p className="text-xs text-[#8A1B1B]">Start date can't be later than end date.</p>
                )}

                {/* Table / states */}
                {isLoading ? (
                    <p className={DS.tableLoading}>Loading models...</p>
                ) : isError ? (
                    <p className={DS.tableError}>Error loading models.</p>
                ) : models.length === 0 ? (
                    <div className="border border-[#ead8d8] rounded-xl p-10 bg-white text-center">
                        <p className="text-sm font-semibold text-[#8A1B1B] mb-1">No models found</p>
                        <p className="text-xs text-[#999]">
                            No models match the selected search, status, or date range.
                            Try a different range or reset the filters.
                        </p>
                    </div>
                ) : (
                    <div className={DS.tableWrapper}>
                        <div className={DS.tableScroll}>
                            <table className={DS.table}>
                                <thead>
                                    <tr className={DS.tableHeadRow}>
                                        {["ID", "NAME", "VERSION", "DATA USED", "DEPLOYED DATE", "STATUS", "ACTIONS"].map((h) => (
                                            <th key={h} className={DS.tableHeadCell}>{h}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {models.map((model, index) => (
                                        <tr
                                            key={model.ml_model_id}
                                            className={index % 2 === 0 ? DS.tableRowEven : DS.tableRowOdd}
                                        >
                                            <td className={DS.tableCell}>{startIndex + index + 1}</td>
                                            <td className={DS.tableCell}>Ordinal Logistic Regression</td>
                                            <td className={DS.tableCell}>{model.ml_model_ver_no}</td>
                                            <td className={DS.tableCellMuted}>
                                                <span className="capitalize">{model.ml_model_data_used}</span>
                                            </td>
                                            <td className={DS.tableCellMuted}>
                                                {formatDate(model.ml_model_deployed_at)}
                                            </td>
                                            <td className={DS.tableCell}>
                                                <span className={STATUS_BADGE[model.status] || STATUS_BADGE.inactive}>
                                                    {model.status === "active" ? "Active" : "Inactive"}
                                                </span>
                                            </td>
                                            <td className={DS.tableCell}>
                                                <button
                                                    onClick={() => setSelectedModel(model)}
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
                    </div>
                )}
            </div>

            {/* Model Detail Modal */}
            {selectedModel && (
                <MLModelDetail
                    model={selectedModel}
                    onClose={() => setSelectedModel(null)}
                />
            )}
        </>
    );
}

export default MLModelList;