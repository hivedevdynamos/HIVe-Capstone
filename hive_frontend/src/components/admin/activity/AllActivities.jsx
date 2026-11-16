import { useState, useEffect } from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { Search, RotateCcw, ChevronLeft, ChevronRight, SearchX } from "lucide-react";
import FilterSelect from "../shared/FilterSelect.jsx";
import ResponsiveTable from "../shared/ResponsiveTable.jsx";
import notifActivityService from "../../../services/admin/notifActivityService.js";
import { DS, formatDate } from "../../../styles/adminDesignSystem.js";

const ACTION_CHOICES = ["add", "update", "delete", "activate", "deactivate", "approve", "disapprove", "export"];

const ACTION_OPTIONS = [
    { value: "", label: "All Actions" },
    ...ACTION_CHOICES.map((a) => ({
        value: a,
        label: a.charAt(0).toUpperCase() + a.slice(1),
    })),
];

// Shared filter-bar styles (see admin filter bar guide)
const fieldLabel =
    "block text-[10px] font-semibold uppercase tracking-wide text-ink-muted mb-1";

const fieldInput =
    "w-full h-10 px-3 rounded-lg border border-line bg-white text-sm text-ink " +
    "focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand transition";

// ── Cell helpers ──────────────────────────────────────────────────────────────

const actorCell = (log) => (
    <div className="flex items-center gap-2">
        <div className="h-7 w-7 shrink-0 rounded-full bg-tint overflow-hidden flex items-center justify-center">
            {log.log_actor_avatar ? (
                <img
                    src={log.log_actor_avatar}
                    alt={log.log_actor_name}
                    className="w-full h-full object-cover"
                />
            ) : (
                <span className="text-xs font-bold text-brand">
                    {log.log_actor_name?.[0] || "S"}
                </span>
            )}
        </div>
        <span className="font-medium text-sm text-ink">{log.log_actor_name}</span>
    </div>
);

const actionBadge = (log) => (
    <span className={DS.activityAction[log.log_action] || DS.activityAction.update}>
        {log.log_action_display}
    </span>
);

const detailsText = (log) => {
    const d = log.log_details;
    if (!d) return "";
    return [
        d.entity_type
            ? `${d.entity_type.charAt(0).toUpperCase() + d.entity_type.slice(1)} user`
            : null,
        d.reason,
        d.email_sent !== undefined ? `Email ${d.email_sent ? "sent" : "not sent"}` : null,
    ].filter(Boolean).join(" · ");
};

const descriptionCell = (log) => {
    const details = detailsText(log);
    return (
        <>
            <p>{log.log_description}</p>
            {details && <p className="mt-0.5 text-xs text-ink-faint">{details}</p>}
        </>
    );
};

const timestampCell = (log) => (
    <span className="whitespace-nowrap">{formatDate(log.log_created_at, true)}</span>
);

function useDebounce(value, delay = 400) {
    const [debounced, setDebounced] = useState(value);
    useEffect(() => {
        const t = setTimeout(() => setDebounced(value), delay);
        return () => clearTimeout(t);
    }, [value, delay]);
    return debounced;
}

// ── Component ─────────────────────────────────────────────────────────────────

function AllActivities() {
    const [actionFilter, setActionFilter] = useState("");   // draft
    const [search, setSearch]             = useState("");
    const [dateStart, setDateStart]       = useState("");   // draft
    const [dateEnd, setDateEnd]           = useState("");   // draft
    const [applied, setApplied]           = useState({ action: "", dateStart: "", dateEnd: "" });
    const [currentPage, setCurrentPage]   = useState(1);
    const itemsPerPage = 10;

    const debouncedSearch = useDebounce(search);
    const invalidRange = Boolean(dateStart && dateEnd && dateStart > dateEnd);

    const { data, isLoading, isError } = useQuery({
        queryKey: ["allActivityLogs", debouncedSearch, applied, currentPage],
        queryFn: () => notifActivityService.getAllActivityLogs({
            search:     debouncedSearch   || undefined,
            action:     applied.action    || undefined,
            date_start: applied.dateStart || undefined,
            date_end:   applied.dateEnd   || undefined,
            page:       currentPage,
            page_size:  itemsPerPage,
        }),
        placeholderData: keepPreviousData,
    });

    const logs       = data?.data?.logs  || [];
    const total      = data?.data?.total || 0;
    const totalPages = data?.data?.pages || 1;
    const startIndex = (currentPage - 1) * itemsPerPage;

    const handleApply = () => {
        if (invalidRange) return;
        setApplied({ action: actionFilter, dateStart, dateEnd });
        setCurrentPage(1);
    };

    const handleReset = () => {
        setSearch("");
        setActionFilter("");
        setDateStart("");
        setDateEnd("");
        setApplied({ action: "", dateStart: "", dateEnd: "" });
        setCurrentPage(1);
    };

    return (
        <div className={`${DS.pageWrapper} !pt-0 md:!pt-0`}>
            <div className={`${DS.innerWrapper} !pt-0 md:!pt-0`}>

                {/* Header row */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className={DS.countBadge}>
                        Total Logs: <span className="font-bold">{total}</span>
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
                                placeholder="Search logs..."
                                value={search}
                                onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }}
                                className={`${fieldInput} pl-9`}
                                aria-label="Search logs"
                            />
                        </div>

                        {/* From */}
                        <div>
                            <label htmlFor="activity-date-from" className={fieldLabel}>From</label>
                            <input
                                id="activity-date-from"
                                type="date"
                                value={dateStart}
                                max={dateEnd || undefined}
                                onChange={(e) => setDateStart(e.target.value)}
                                className={fieldInput}
                            />
                        </div>

                        {/* To */}
                        <div>
                            <label htmlFor="activity-date-to" className={fieldLabel}>To</label>
                            <input
                                id="activity-date-to"
                                type="date"
                                value={dateEnd}
                                min={dateStart || undefined}
                                onChange={(e) => setDateEnd(e.target.value)}
                                className={fieldInput}
                            />
                        </div>

                        {/* Action */}
                        <div className="col-span-2 sm:col-span-1">
                            <label className={fieldLabel}>Action</label>
                            <FilterSelect
                                value={actionFilter}
                                onChange={setActionFilter}
                                options={ACTION_OPTIONS}
                                ariaLabel="Action"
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
                    <p className={DS.tableLoading}>Loading activity logs...</p>
                ) : isError ? (
                    <p className={DS.tableError}>Failed to load activity logs.</p>
                ) : logs.length === 0 ? (
                    <div className="border border-line rounded-2xl p-10 bg-white text-center">
                        <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-tint text-brand
                            flex items-center justify-center">
                            <SearchX className="w-7 h-7" />
                        </div>
                        <p className="text-sm font-semibold text-brand mb-1">No activity logs found</p>
                        <p className="text-xs text-ink-faint max-w-sm mx-auto">
                            No logs match the selected search, action, or date range.
                            Try a different range or reset the filters.
                        </p>
                    </div>
                ) : (
                    <ResponsiveTable
                        rows={logs}
                        getRowKey={(l) => l.log_id}
                        startIndex={startIndex}
                        columns={[
                            { header: "#",           cell: (_, n) => n },
                            { header: "ACTOR",       cell: actorCell },
                            { header: "ACTION",      cell: actionBadge },
                            { header: "DESCRIPTION", cell: descriptionCell },
                            { header: "TIMESTAMP",   muted: true, cell: timestampCell },
                        ]}
                        card={{
                            eyebrow: (_, n) => `#${n}`,
                            title:   descriptionCell,
                            badge:   actionBadge,
                            meta: [
                                { label: "Actor", render: actorCell },
                                { label: "When",  render: (l) => formatDate(l.log_created_at, true) },
                            ],
                            metaCols: 2,
                        }}
                        footer={
                            <div className={DS.paginationWrapper}>
                                <span className={DS.paginationText}>
                                    Showing {startIndex + 1}–{Math.min(startIndex + itemsPerPage, total)} of {total}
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
        </div>
    );
}

export default AllActivities;