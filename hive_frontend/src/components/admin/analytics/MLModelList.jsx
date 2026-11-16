import { useState, useEffect } from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { Search, ChevronLeft, ChevronRight, RotateCcw, SearchX } from "lucide-react";
import { DS, formatDate } from "../../../styles/adminDesignSystem";
import analyticsService from "../../../services/admin/analyticsReportsService";
import MLModelDetail from "./MLModelDetail";
import FilterSelect from "../shared/FilterSelect";

const STATUS_BADGE = {
    active: "bg-[#317C40] text-white px-3 py-1 rounded-full text-xs font-semibold",
    inactive: "bg-[#555] text-white px-3 py-1 rounded-full text-xs font-semibold",
};

const STATUS_OPTIONS = [
    { value: "",         label: "All Status" },
    { value: "active",   label: "Active" },
    { value: "inactive", label: "Inactive" },
];

const fieldLabel =
    "block text-[10px] font-semibold uppercase tracking-wide text-ink-muted mb-1";
const fieldInput =
    "w-full h-10 px-3 rounded-lg border border-line bg-white text-sm text-ink " +
    "focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand transition";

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
        placeholderData: keepPreviousData,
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
            <div className="space-y-5">

                {/* Header */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h1 className="text-2xl font-bold text-brand">AI Model Versions</h1>
                    <div className={DS.countBadge}>
                        Total Models: <span className="font-bold">{totalCount}</span>
                    </div>
                </div>

                {/* Filter card */}
                <div className="bg-white border border-line rounded-xl p-3 sm:p-4 shadow-sm">
                    <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-[minmax(220px,1fr)_150px_150px_150px_auto]
                        gap-x-2.5 gap-y-2.5 items-end">

                        {/* Search */}
                        <div className="col-span-2 sm:col-span-3 xl:col-span-1 relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-brand w-4 h-4" />
                            <input
                                type="text"
                                placeholder="Search by version or data used..."
                                value={search}
                                onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }}
                                className={`${fieldInput} pl-9`}
                                aria-label="Search models"
                            />
                        </div>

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

                        <div className="col-span-2 sm:col-span-1">
                            <label className={fieldLabel}>Status</label>
                            <FilterSelect
                                value={statusFilter}
                                onChange={setStatusFilter}
                                options={STATUS_OPTIONS}
                                ariaLabel="Status"
                            />
                        </div>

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
                    <p className={DS.tableLoading}>Loading models...</p>
                ) : isError ? (
                    <p className={DS.tableError}>Error loading models.</p>
                ) : models.length === 0 ? (
                    <div className="border border-line rounded-2xl p-10 bg-white text-center">
                        <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-tint text-brand
                            flex items-center justify-center">
                            <SearchX className="w-7 h-7" />
                        </div>
                        <p className="text-sm font-semibold text-brand mb-1">No models found</p>
                        <p className="text-xs text-ink-faint max-w-sm mx-auto">
                            No models match the selected search, status, or date range.
                            Try a different range or reset the filters.
                        </p>
                    </div>
                ) : (
                    <div className={DS.tableWrapper}>

                        {/* Mobile: card list */}
                        <div className="md:hidden divide-y divide-line">
                            {models.map((model, index) => (
                                <div key={model.ml_model_id} className="p-4 space-y-3">
                                    <div className="flex items-start justify-between gap-3">
                                        <div>
                                            <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-faint">
                                                #{startIndex + index + 1}
                                            </p>
                                            <p className="text-sm font-bold text-ink leading-snug">
                                                Ordinal Logistic Regression
                                            </p>
                                        </div>
                                        <span className={STATUS_BADGE[model.status] || STATUS_BADGE.inactive}>
                                            {model.status === "active" ? "Active" : "Inactive"}
                                        </span>
                                    </div>

                                    <div className="grid grid-cols-3 gap-2 text-xs">
                                        <div>
                                            <p className="text-ink-faint uppercase tracking-wide text-[10px] font-semibold">Version</p>
                                            <p className="text-ink font-semibold mt-0.5">{model.ml_model_ver_no}</p>
                                        </div>
                                        <div>
                                            <p className="text-ink-faint uppercase tracking-wide text-[10px] font-semibold">Data</p>
                                            <p className="text-ink-muted mt-0.5 capitalize">{model.ml_model_data_used}</p>
                                        </div>
                                        <div>
                                            <p className="text-ink-faint uppercase tracking-wide text-[10px] font-semibold">Deployed</p>
                                            <p className="text-ink-muted mt-0.5">{formatDate(model.ml_model_deployed_at)}</p>
                                        </div>
                                    </div>

                                    <button
                                        onClick={() => setSelectedModel(model)}
                                        className="w-full h-10 rounded-xl bg-tint text-brand text-sm font-semibold
                                            hover:bg-tint-hover transition"
                                    >
                                        View Details
                                    </button>
                                </div>
                            ))}
                        </div>

                        {/* Desktop / tablet: table */}
                        <div className={`${DS.tableScroll} hidden md:block`}>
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
                                    <ChevronLeft className="w-5 h-5 text-brand" />
                                </button>
                                <button
                                    onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                                    disabled={currentPage === totalPages}
                                    className={DS.paginationBtn}
                                >
                                    <ChevronRight className="w-5 h-5 text-brand" />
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