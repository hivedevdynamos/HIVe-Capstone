import { useState, useEffect } from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { Search, RotateCcw, ChevronLeft, ChevronRight, SearchX, Star } from "lucide-react";
import { DS, formatDate } from "../../../styles/adminDesignSystem.js";
import submissionService from "../../../services/admin/submissionService.js";
import SubmissionViewModal from "./SubmissionViewModal.jsx";
import FilterSelect from "../shared/FilterSelect";
import ResponsiveTable from "../shared/ResponsiveTable";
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
    appeal:   "Appeal",
};

const TYPE_BADGE = {
    feedback: "bg-[#f3d3d3] text-[#8A1B1B]",
    request:  "bg-[#cffafe] text-[#0e7490]",
    flagged:  "bg-[#fef3c7] text-[#92400e]",
    appeal:   "bg-[#f3e8ff] text-[#6b21a8]",
};

const TYPE_OPTIONS = [
    { value: "",         label: "All Types" },
    { value: "feedback", label: "Feedback" },
    { value: "request",  label: "Request" },
    { value: "flagged",  label: "Flagged" },
    { value: "appeal",   label: "Appeal" },
];

// Tab cards: one accent color per type (full class strings so Tailwind keeps them)
const TABS = [
    { key: "feedback", label: "Feedback",        active: "border-[#8A1B1B] bg-[#f3d3d3]/40", text: "text-[#8A1B1B]" },
    { key: "request",  label: "Request",         active: "border-[#0891B2] bg-[#cffafe]/40", text: "text-[#0e7490]" },
    { key: "flagged",  label: "Flagged Content", active: "border-[#9d5d1a] bg-[#fef3c7]/50", text: "text-[#92400e]" },
    { key: "appeal",   label: "Account Appeal",  active: "border-[#6B21A8] bg-[#f3e8ff]/50", text: "text-[#6b21a8]" },
];

const fieldLabel =
    "block text-[10px] font-semibold uppercase tracking-wide text-ink-muted mb-1";
const fieldInput =
    "w-full h-10 px-3 rounded-lg border border-line bg-white text-sm text-ink " +
    "focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand transition";

// ── Normalizer ────────────────────────────────────────────────────────────────

function normalizeSubmission(item) {
    return {
        ...item,
        email:       item.fd_email || item.req_email || item.appeal_email || item.flag_content_by || "Anonymous",
        status:      item.fd_status || item.req_status || item.appeal_status || item.flag_status,
        createdAt:   item.fd_created_at || item.req_created_at || item.appeal_created_at || item.flag_created_at,
        completedAt: item.fd_completed_at || item.req_completed_at || item.appeal_completed_at || item.flag_completed_at,
    };
}

const submissionKey = (item) =>
    `${item.type}-${item.fd_id || item.req_id || item.appeal_id || item.flag_id}`;

// ── Cell helpers ──────────────────────────────────────────────────────────────

const typeBadge = (item) => (
    <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold
        ${TYPE_BADGE[item.type] || "bg-[#f1f5f9] text-[#475569]"}`}>
        {TYPE_DISPLAY[item.type] || item.type}
    </span>
);

const statusBadge = (item) => (
    <span className={STATUS_BADGE[item.status] || STATUS_BADGE.pending}>
        {item.status === "completed" ? "Completed" : "Pending"}
    </span>
);

const emailCell = (item) => <span className="break-all">{item.email}</span>;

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
        placeholderData: keepPreviousData,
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
            setActiveTab(tab);   // "feedback" | "request" | "flagged" | "appeal"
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

    // ── Render ────────────────────────────────────────────────────────────────

    return (
        <div className={DS.pageWrapper}>
            <div className={DS.innerWrapper}>

                {/* Header */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    {/* <h1 className="text-2xl font-bold text-brand">Submissions</h1> */}
                    <div className={DS.countBadge}>
                        Total Submissions: <span className="font-bold">{totalCount}</span>
                    </div>
                </div>

                {/* Type tabs (2x2 on phones, one row on wide screens) */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
                    {TABS.map((tab) => {
                        const s        = summary[tab.key] || {};
                        const isActive = activeTab === tab.key;
                        return (
                            <button
                                key={tab.key}
                                onClick={() => handleTabChange(tab.key)}
                                aria-pressed={isActive}
                                className={`rounded-xl border p-3 text-left transition shadow-sm
                                    ${isActive
                                        ? `${tab.active} border-2`
                                        : "bg-white border-line hover:border-brand/40"}`}
                            >
                                <p className={`text-sm font-bold ${tab.text}`}>
                                    {tab.label}
                                </p>
                                <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-ink-muted">
                                    <span>
                                        Total{" "}
                                        <span className={`font-semibold ${tab.text}`}>
                                            {s.total ?? "—"}
                                        </span>
                                    </span>
                                    <span>
                                        Pending{" "}
                                        <span className={`font-semibold ${tab.text}`}>
                                            {s.pending ?? "—"}
                                        </span>
                                    </span>
                                    {tab.key === "feedback" && s.avg_rating != null && (
                                        <span
                                            className="inline-flex items-center gap-1"
                                            title={`Average of ${s.rated_count} rated feedback`}
                                        >
                                            <Star className="w-3 h-3 fill-[#F59E0B] text-[#F59E0B]" />
                                            <span className={`font-semibold ${tab.text}`}>{s.avg_rating}</span>
                                            avg
                                        </span>
                                    )}
                                </div>
                            </button>
                        );
                    })}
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
                                placeholder="Search submissions..."
                                value={searchTerm}
                                onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                                className={`${fieldInput} pl-9`}
                                aria-label="Search submissions"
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

                        {/* Type */}
                        <div className="col-span-2 sm:col-span-1">
                            <label className={fieldLabel}>Type</label>
                            <FilterSelect
                                value={typeFilter}
                                onChange={setTypeFilter}
                                options={TYPE_OPTIONS}
                                ariaLabel="Type"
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

                {deepLinkError && (
                    <div className="flex items-center justify-between gap-3 rounded-lg border border-[#fde68a] bg-[#fef9c3] px-4 py-3">
                        <p className="text-xs text-[#854d0e]">{deepLinkError}</p>
                        <button
                            onClick={() => setDeepLinkError("")}
                            className="text-xs font-semibold text-[#854d0e] underline shrink-0"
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
                    <div className="border border-line rounded-2xl p-10 bg-white text-center">
                        <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-tint text-brand
                            flex items-center justify-center">
                            <SearchX className="w-7 h-7" />
                        </div>
                        <p className="text-sm font-semibold text-brand mb-1">No submissions found</p>
                        <p className="text-xs text-ink-faint max-w-sm mx-auto">
                            No submissions match the selected search, type, or date range.
                            Try a different range or reset the filters.
                        </p>
                    </div>
                ) : (
                    <ResponsiveTable
                        rows={items}
                        getRowKey={submissionKey}
                        startIndex={startIndex}
                        columns={[
                            { header: "ID",           cell: (_, n) => n },
                            { header: "TYPE",         cell: typeBadge },
                            { header: "SUBMITTED BY", muted: true, cell: emailCell },
                            { header: "SUBMITTED AT", muted: true, cell: (i) => formatDate(i.createdAt) },
                            { header: "COMPLETED AT", muted: true, cell: (i) => (i.completedAt ? formatDate(i.completedAt) : "—") },
                            { header: "STATUS",       cell: statusBadge },
                        ]}
                        action={{
                            label: "View",
                            mobileLabel: "View Details",
                            onClick: handleView,
                        }}
                        card={{
                            eyebrow:  (_, n) => `#${n}`,
                            title:    emailCell,
                            subtitle: typeBadge,
                            badge:    statusBadge,
                            metaCols: 2,
                            meta: [
                                { label: "Submitted", render: (i) => formatDate(i.createdAt) },
                                { label: "Completed", render: (i) => (i.completedAt ? formatDate(i.completedAt) : "—") },
                            ],
                        }}
                        footer={
                            <div className={DS.paginationWrapper}>
                                <span className={DS.paginationText}>
                                    Showing {startIndex + 1}–{Math.min(startIndex + itemsPerPage, totalCount)} of {totalCount}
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
                                        disabled={currentPage === totalPages || totalPages === 0}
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