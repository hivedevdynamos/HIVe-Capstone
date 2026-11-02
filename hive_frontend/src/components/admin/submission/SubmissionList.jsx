import { useState } from "react";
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
};

// Active tab styles — colorful per type, matching DS palette
const TAB_ACTIVE = {
    feedback: "border-b-2 border-[#8A1B1B] text-[#8A1B1B] font-bold",
    request:  "border-b-2 border-[#0891B2] text-[#0891B2] font-bold",
    flagged:  "border-b-2 border-[#9d5d1a] text-[#9d5d1a] font-bold",
};

const TAB_COUNT_COLOR = {
    feedback: "text-[#8A1B1B]",
    request:  "text-[#0891B2]",
    flagged:  "text-[#9d5d1a]",
};

// ── Normalizer ────────────────────────────────────────────────────────────────

function normalizeSubmission(item) {
    return {
        ...item,
        email:       item.fd_email      || item.req_email   || item.flag_content_by || "—",
        status:      item.fd_status     || item.req_status  || item.flag_status,
        createdAt:   item.fd_created_at || item.req_created_at  || item.flag_created_at,
        completedAt: item.fd_completed_at || item.req_completed_at || item.flag_completed_at,
    };
}

// ── Component ─────────────────────────────────────────────────────────────────

function SubmissionList() {
    const [deepLinkError, setDeepLinkError] = useState("");
    const [searchTerm, setSearchTerm]     = useState("");
    const [typeFilter, setTypeFilter]     = useState("");
    const [dateFilter, setDateFilter]     = useState("");
    const [currentPage, setCurrentPage]   = useState(1);
    const [activeTab, setActiveTab]       = useState("");  // "" = All (default)
    const [selectedItem, setSelectedItem] = useState(null);
    const [modalOpen, setModalOpen]       = useState(false);
    const itemsPerPage = 10;

    // Tab takes priority over dropdown type filter
    const effectiveType = activeTab || typeFilter;

    const { data: response, isLoading, isError, refetch } = useQuery({
        queryKey: ["submissionsList", searchTerm, effectiveType, dateFilter, currentPage],
        queryFn: () => submissionService.getList({
            search:    searchTerm    || undefined,
            type:      effectiveType || undefined,
            date:      dateFilter    || undefined,
            page:      currentPage,
            page_size: itemsPerPage,
        }),
        retry: 1,
    });

    const items      = (response?.results || []).map(normalizeSubmission);
    const totalPages = response?.total_pages || 1;
    const totalCount = response?.count       || 0;
    const summary    = response?.summary     || {};
    const startIndex = (currentPage - 1) * itemsPerPage;

    // ── Handlers ──────────────────────────────────────────────────────────────

    const handleReset = () => {
        setSearchTerm("");
        setTypeFilter("");
        setDateFilter("");
        setActiveTab("");
        setCurrentPage(1);
        refetch();
    };

    const handleView = (item) => {
        setSelectedItem(item);
        setModalOpen(true);
    };

    // Tabs are NOT toggleable — clicking active tab does nothing
    const handleTabChange = (tab) => {
        setActiveTab(tab);
        setTypeFilter("");
        setCurrentPage(1);
    };

    // Opens a submission from a notification link: /admin/submission?tab=feedback&id=12
    useNotifDeepLink(async ({ id, tab }) => {
        setDeepLinkError("");

        if (tab) {
            setActiveTab(tab);   // "feedback" | "request" | "flagged"
            setTypeFilter("");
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
    ];

    // ── Render ────────────────────────────────────────────────────────────────

    return (
        <div className={DS.pageWrapper}>
            <div className={DS.innerWrapper}>

               {/* Top: + Tabs (left) + Search & Filters (right) */}
                <div className="flex flex-row items-center gap-4 w-full">

                    {/* Left Side: Tabs (Now only takes the space it needs) */}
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
                                
                    {/* Right Side: Search + Filters (Takes all remaining space) */}
                    <div className="flex flex-col gap-2 flex-1 min-w-0">
                        
                        {/* Search (Removed w-full so it stretches naturally with the flex-1 parent) */}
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

                        {/* Filters (Date, Type, Reset inline) */}
                        <div className={DS.filterRow}>
                            <Filter className={DS.filterIcon} />
                            <input
                                type="date"
                                value={dateFilter}
                                onChange={(e) => { setDateFilter(e.target.value); setCurrentPage(1); }}
                                className={DS.selectInput}
                            />
                            <select
                                value={activeTab || typeFilter}
                                onChange={(e) => {
                                    setTypeFilter(e.target.value);
                                    setActiveTab("");
                                    setCurrentPage(1);
                                }}
                                className={DS.selectInput}
                            >
                                <option value="">All Types</option>
                                <option value="feedback">Feedback</option>
                                <option value="request">Request</option>
                                <option value="flagged">Flagged</option>
                            </select>
                            <button onClick={handleReset} className={DS.btnReset}>
                                <RotateCcw className="w-4 h-4" /> Reset
                            </button>
                        </div>
                    </div>
                </div>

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

                {/* Table */}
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
                                {isLoading ? (
                                    <tr>
                                        <td colSpan={7} className={DS.tableLoading}>
                                            Loading submissions...
                                        </td>
                                    </tr>
                                ) : isError ? (
                                    <tr>
                                        <td colSpan={7} className={DS.tableError}>
                                            Error loading submissions.
                                        </td>
                                    </tr>
                                ) : items.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className={DS.tableEmpty}>
                                            No submissions found.
                                        </td>
                                    </tr>
                                ) : (
                                    items.map((item, index) => (
                                        <tr
                                            key={`${item.type}-${item.fd_id || item.req_id || item.flag_id}`}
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
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination — always visible */}
                    <div className={DS.paginationWrapper}>
                        <span className={DS.paginationText}>
                            {totalCount === 0
                                ? "Showing 0 results"
                                : `Showing ${startIndex + 1}–${Math.min(startIndex + itemsPerPage, totalCount)} of ${totalCount}`
                            }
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