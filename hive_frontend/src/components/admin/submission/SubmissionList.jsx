import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, Filter, RotateCcw, ChevronLeft, ChevronRight } from "lucide-react";
import { DS, formatDate } from "../../../styles/adminDesignSystem.js";
import submissionService from "../../../services/admin/submissionService.js";
import SubmissionViewModal from "./SubmissionViewModal.jsx";
import useNotifDeepLink from "../../../utils/useNotifDeepLink.js";

// ── Constants ─────────────────────────────────────────────────────────────────

const STATUS_BADGE = {
    pending:   "bg-[#9d5d1a] text-white px-3 py-1 rounded-full text-xs font-semibold",
    completed: "bg-[#317C40] text-white px-3 py-1 rounded-full text-xs font-semibold",
};

const TYPE_DISPLAY = {
    feedback: "Feedback",
    request:  "Request",
    flagged:  "Flagged",
    appeal: "Appeal",
};

// Active tab styles — colorful per type, matching DS palette
const TAB_ACTIVE = {
    feedback: "border-b-2 border-[#8A1B1B] text-[#8A1B1B] font-bold",
    request:  "border-b-2 border-[#0891B2] text-[#0891B2] font-bold",
    flagged:  "border-b-2 border-[#9d5d1a] text-[#9d5d1a] font-bold",
    appeal: "border-b-2 border-[#6B21A8] text-[#6B21A8] font-bold",
};

const TAB_COUNT_COLOR = {
    feedback: "text-[#8A1B1B]",
    request:  "text-[#0891B2]",
    flagged:  "text-[#9d5d1a]",
    appeal: "text-[#6B21A8]",
};

// ── Normalizer ────────────────────────────────────────────────────────────────


function normalizeSubmission(item) {
    return {
        ...item,
        email:       item.fd_email || item.req_email || item.appeal_email || item.flag_content_by || "—",
        status:      item.fd_status || item.req_status || item.appeal_status || item.flag_status,
        createdAt:   item.fd_created_at || item.req_created_at || item.appeal_created_at || item.flag_created_at,
        completedAt: item.fd_completed_at || item.req_completed_at || item.appeal_completed_at || item.flag_completed_at,
    };
}

function useDebounce(value, delay = 400) {
    const [debounced, setDebounced] = useState(value);
    useEffect(() => {
        const t = setTimeout(() => setDebounced(value), delay);
        return () => clearTimeout(t);
    }, [value, delay]);
    return debounced;
}

// ── Component ─────────────────────────────────────────────────────────────────

function SubmissionList() {
    const [deepLinkError, setDeepLinkError] = useState("");
    const [searchTerm, setSearchTerm]     = useState("");
    const [typeFilter, setTypeFilter]     = useState("");   // draft (dropdown)
    const [dateStart, setDateStart]       = useState("");   // draft
    const [dateEnd, setDateEnd]           = useState("");   // draft
    const [applied, setApplied]           = useState({ dateStart: "", dateEnd: "" });
    const [currentPage, setCurrentPage]   = useState(1);
    const [activeTab, setActiveTab]       = useState("");   // applied type: "" = All
    const [selectedItem, setSelectedItem] = useState(null);
    const [modalOpen, setModalOpen]       = useState(false);
    const itemsPerPage = 10;

    const debouncedSearch = useDebounce(searchTerm);
    const invalidRange = Boolean(dateStart && dateEnd && dateStart > dateEnd);

    const { data: response, isLoading, isError, refetch } = useQuery({
        queryKey: ["submissionsList", debouncedSearch, activeTab, applied, currentPage],
        queryFn: () => submissionService.getList({
            search:     debouncedSearch   || undefined,
            type:       activeTab         || undefined,
            date_start: applied.dateStart || undefined,
            date_end:   applied.dateEnd   || undefined,
            page:       currentPage,
            page_size:  itemsPerPage,
        }),
        keepPreviousData: true,
        retry: 1,
    });

    const items      = (response?.results || []).map(normalizeSubmission);
    const totalPages = response?.total_pages || 1;
    const totalCount = response?.count       || 0;
    const summary    = response?.summary     || {};
    const startIndex = (currentPage - 1) * itemsPerPage;

    // ── Handlers ──────────────────────────────────────────────────────────────

    const handleApply = () => {
        if (invalidRange) return;
        setActiveTab(typeFilter);          // dropdown choice becomes the active tab
        setApplied({ dateStart, dateEnd });
        setCurrentPage(1);
    };

    const handleReset = () => {
        setSearchTerm("");
        setTypeFilter("");
        setDateStart("");
        setDateEnd("");
        setActiveTab("");
        setApplied({ dateStart: "", dateEnd: "" });
        setCurrentPage(1);
    };

    const handleView = (item) => {
        setSelectedItem(item);
        setModalOpen(true);
    };

    // Tabs apply immediately and keep the dropdown in sync
    const handleTabChange = (tab) => {
        setActiveTab(tab);
        setTypeFilter(tab);
        setCurrentPage(1);
    };

    // Opens a submission from a notification link: /admin/submission?tab=feedback&id=12
    useNotifDeepLink(async ({ id, tab }) => {
        setDeepLinkError("");

        if (tab) {
            setActiveTab(tab);   // "feedback" | "request" | "flagged"
            setTypeFilter(tab);
            setCurrentPage(1);
        }
        if (!id || !tab) return;

        try {
            const res = await submissionService.getDetail(tab, id);
            handleView(normalizeSubmission(res.data));   // opens SubmissionViewModal
        } catch {
            setDeepLinkError("That submission no longer exists or could not be loaded.");
        }
    });

    // ── Tabs config ───────────────────────────────────────────────────────────

    const tabs = [
        { key: "feedback", label: "Feedback" },
        { key: "request",  label: "Request"  },
        { key: "flagged",  label: "Flagged Content" },
        { key: "appeal",   label: "Account Appeal" },
    ];

    // ── Render ────────────────────────────────────────────────────────────────

    return (
        <div className={DS.pageWrapper}>
            <div className={DS.innerWrapper}>

               {/* Top: Tabs (left) + Search & Filters (right) */}
                <div className="flex flex-row items-center gap-4 w-full">

                    {/* Left Side: Tabs */}
                    <div className="bg-[#f3d3d3]/40 border border-[#ead8d8] rounded-xl px-5 py-3 flex gap-6 flex-shrink-0">
                        {tabs.map((tab) => {
                            const s        = summary[tab.key] || {};
                            const isActive = activeTab === tab.key;
                            return (
                                <button
                                    key={tab.key}
                                    onClick={() => handleTabChange(tab.key)}
                                    className={`pb-1 text-sm text-left transition ${
                                        isActive
                                            ? TAB_ACTIVE[tab.key]
                                            : "text-[#666] font-semibold hover:text-[#8A1B1B]"
                                    }`}
                                >
                                    <span className={isActive ? TAB_COUNT_COLOR[tab.key] : ""}>
                                        {tab.label}
                                    </span>
                                    <div className="flex flex-col text-xs font-normal text-[#666] mt-0.5 leading-tight">
                                        <span>
                                            Total:{" "}
                                            <span className={`font-semibold ${isActive ? TAB_COUNT_COLOR[tab.key] : ""}`}>
                                                {s.total ?? "—"}
                                            </span>
                                        </span>
                                        <span>
                                            Pending:{" "}
                                            <span className={`font-semibold ${isActive ? TAB_COUNT_COLOR[tab.key] : ""}`}>
                                                {s.pending ?? "—"}
                                            </span>
                                        </span>
                                    </div>
                                </button>
                            );
                        })}
                    </div>

                    {/* Right Side: Search + Filters */}
                    <div className="flex flex-col gap-2 flex-1 min-w-0">

                        {/* Search */}
                        <div className={DS.searchWrapper}>
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8A1B1B] w-4 h-4" />
                            <input
                                type="text"
                                placeholder="Search submissions..."
                                value={searchTerm}
                                onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                                className={DS.searchInput}
                            />
                        </div>

                        {/* Filters */}
                        <div className={`${DS.filterRow} flex-wrap`}>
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
                                value={typeFilter}
                                onChange={(e) => setTypeFilter(e.target.value)}
                                className={DS.selectInput}
                            >
                                <option value="">All Types</option>
                                <option value="feedback">Feedback</option>
                                <option value="request">Request</option>
                                <option value="flagged">Flagged</option>
                                <option value="appeal">Appeal</option>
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
                        </div>
                    </div>
                </div>

                {invalidRange && (
                    <p className="text-xs text-[#8A1B1B]">Start date can't be later than end date.</p>
                )}

                {deepLinkError && (
                    <div className="flex items-center justify-between rounded-lg border border-[#fde68a] bg-[#fef9c3] px-4 py-3">
                        <p className="text-xs text-[#854d0e]">{deepLinkError}</p>
                        <button
                            onClick={() => setDeepLinkError("")}
                            className="text-xs font-semibold text-[#854d0e] underline"
                        >
                            Dismiss
                        </button>
                    </div>
                )}

                {/* Table / states */}
                {isLoading ? (
                    <p className={DS.tableLoading}>Loading submissions...</p>
                ) : isError ? (
                    <p className={DS.tableError}>Error loading submissions.</p>
                ) : items.length === 0 ? (
                    <div className="border border-[#ead8d8] rounded-xl p-10 bg-white text-center">
                        <p className="text-sm font-semibold text-[#8A1B1B] mb-1">No submissions found</p>
                        <p className="text-xs text-[#999]">
                            No submissions match the selected search, type, or date range.
                            Try a different range or reset the filters.
                        </p>
                    </div>
                ) : (
                    <div className={DS.tableWrapper}>
                        <div className={DS.tableScroll}>
                            <table className={DS.table}>
                                <thead>
                                    <tr className={DS.tableHeadRow}>
                                        {["ID", "TYPE", "SUBMITTED BY", "SUBMITTED AT", "COMPLETED AT", "STATUS", "ACTIONS"].map((h) => (
                                            <th key={h} className={DS.tableHeadCell}>{h}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {items.map((item, index) => (
                                        <tr
                                            key={`${item.type}-${item.fd_id || item.req_id || item.appeal_id || item.flag_id}`}
                                            className={index % 2 === 0 ? DS.tableRowEven : DS.tableRowOdd}
                                        >
                                            <td className={DS.tableCell}>{startIndex + index + 1}</td>
                                            <td className={DS.tableCell}>
                                                {TYPE_DISPLAY[item.type] || item.type}
                                            </td>
                                            <td className={DS.tableCellMuted}>{item.email}</td>
                                            <td className={DS.tableCellMuted}>{formatDate(item.createdAt)}</td>
                                            <td className={DS.tableCellMuted}>
                                                {item.completedAt ? formatDate(item.completedAt) : "—"}
                                            </td>
                                            <td className={DS.tableCell}>
                                                <span className={STATUS_BADGE[item.status] || STATUS_BADGE.pending}>
                                                    {item.status === "completed" ? "Completed" : "Pending"}
                                                </span>
                                            </td>
                                            <td className={DS.tableCell}>
                                                <button
                                                    onClick={() => handleView(item)}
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
                                Showing {startIndex + 1}–{Math.min(startIndex + itemsPerPage, totalCount)} of {totalCount}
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
                                    disabled={currentPage === totalPages || totalPages === 0}
                                    className={DS.paginationBtn}
                                >
                                    <ChevronRight className="w-5 h-5 text-[#8A1B1B]" />
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* View Modal */}
            <SubmissionViewModal
                isOpen={modalOpen}
                item={selectedItem}
                onClose={() => { setModalOpen(false); setSelectedItem(null); }}
                onSaved={refetch}
            />
        </div>
    );
}

export default SubmissionList;