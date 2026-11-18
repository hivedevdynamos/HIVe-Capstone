import { useContext, useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { Search, RotateCcw, ChevronLeft, ChevronRight, CheckCheck, SearchX, X } from "lucide-react";
import NotificationTypeTag, { TYPE_GROUP_MAP } from "./NotificationTypeTag.jsx";
import FilterSelect from "../shared/FilterSelect.jsx";
import ResponsiveTable from "../shared/ResponsiveTable.jsx";
import notifActivityService from "../../../services/admin/notifActivityService.js";
import { DS, formatDate } from "../../../styles/adminDesignSystem.js";
import UserContext from "../../../UserContext.jsx";
import { useNavigate } from "react-router-dom";
import { goToNotif, getActor } from "../../../utils/notifNavigation.js";

// Built from TYPE_GROUP_MAP so the filter can't drift from the tags
const TYPE_GROUPS = Object.entries(TYPE_GROUP_MAP).reduce((acc, [type, group]) => {
    (acc[group] ||= []).push(type);
    return acc;
}, {});

const TYPE_OPTIONS = [
    { value: "", label: "All Types" },
    ...Object.keys(TYPE_GROUPS).map((g) => ({ value: g, label: g })),
];

// Shared filter-bar styles (see admin filter bar guide)
const fieldLabel =
    "block text-[10px] font-semibold uppercase tracking-wide text-ink-muted mb-1";

const fieldInput =
    "w-full h-10 px-3 rounded-lg border border-line bg-white text-sm text-ink " +
    "focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand transition";

// ── Cell helpers ──────────────────────────────────────────────────────────────

const eventCell = (n) => (
    <div className="flex items-start gap-2">
        {!n.notif_is_read && (
            <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand" />
        )}
        <span className="text-ink">{n.notif_message}</span>
    </div>
);

const actorCell = (n) => {
    const actor = getActor(n);
    return actor ? (
        <span className="font-medium text-brand">
            {actor.role && `${actor.role} `}{actor.name}
        </span>
    ) : (
        <span className="text-ink-faint italic">System</span>
    );
};

const timestampCell = (n) => (
    <span className="whitespace-nowrap">{formatDate(n.notif_created_at, true)}</span>
);

// Small debounce so we don't hit the API on every keystroke
function useDebounce(value, delay = 400) {
    const [debounced, setDebounced] = useState(value);
    useEffect(() => {
        const t = setTimeout(() => setDebounced(value), delay);
        return () => clearTimeout(t);
    }, [value, delay]);
    return debounced;
}

function AllNotifications() {
    const { user } = useContext(UserContext);
    const isSuperuser = Boolean(user?.is_superuser) &&
        (!user?.roles || user.roles.length === 0);

    const [search, setSearch]       = useState("");
    const [typeGroup, setTypeGroup] = useState("");              // draft ("" = all)
    const [dateStart, setDateStart] = useState("");            // draft
    const [dateEnd, setDateEnd]     = useState("");            // draft
    const [applied, setApplied]     = useState({
        typeGroup: "", dateStart: "", dateEnd: "",
    });
    const [unreadOnly, setUnreadOnly]   = useState(false);   // toggled by the Unread badge
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;
    const navigate    = useNavigate();
    const queryClient = useQueryClient();

    const debouncedSearch = useDebounce(search);
    const invalidRange = Boolean(dateStart && dateEnd && dateStart > dateEnd);

    const { data, isLoading, isError } = useQuery({
        queryKey: ["allNotifications", debouncedSearch, applied, unreadOnly, currentPage],
        queryFn: () => notifActivityService.getAllNotifications({
            search:     debouncedSearch   || undefined,
            type:       applied.typeGroup
                            ? TYPE_GROUPS[applied.typeGroup]?.join(",")
                            : undefined,
            is_read:    unreadOnly ? false : undefined,
            date_start: applied.dateStart || undefined,
            date_end:   applied.dateEnd   || undefined,
            page:       currentPage,
            page_size:  itemsPerPage,
        }),
        placeholderData: keepPreviousData,
    });

    const { mutate: markRead } = useMutation({
        mutationFn: notifActivityService.markNotificationRead,
        onMutate: (notifId) => {
            queryClient.setQueriesData({ queryKey: ["allNotifications"] }, (old) => {
                if (!old?.data) return old;
                const wasUnread = old.data.notifications?.some(
                    (n) => n.notif_id === notifId && !n.notif_is_read
                );
                return {
                    ...old,
                    data: {
                        ...old.data,
                        unread_count:
                            wasUnread && typeof old.data.unread_count === "number"
                                ? Math.max(old.data.unread_count - 1, 0)
                                : old.data.unread_count,
                        notifications: old.data.notifications.map((n) =>
                            n.notif_id === notifId ? { ...n, notif_is_read: true } : n
                        ),
                    },
                };
            });
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["bellNotifications"] });
        },
        onError: () => {
            queryClient.invalidateQueries({ queryKey: ["allNotifications"] });
        },
    });

    const { mutate: markAllRead } = useMutation({
        mutationFn: notifActivityService.markAllNotificationsRead,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["allNotifications"] });
            queryClient.invalidateQueries({ queryKey: ["bellNotifications"] });
        },
    });

    const handleNavigate = (notif) =>
        goToNotif(navigate, notif, isSuperuser ? null : markRead);

    const notifications = data?.data?.notifications || [];

    const total       = data?.data?.total  || 0;
    const unreadCount = data?.data?.unread_count;   // overall, ignores filters
    const totalPages = data?.data?.pages  || 1;
    const startIndex = (currentPage - 1) * itemsPerPage;

    const handleApply = () => {
        if (invalidRange) return;
        setApplied({ typeGroup, dateStart, dateEnd });
        setCurrentPage(1);
    };

    const handleToggleUnread = () => {
        setUnreadOnly((v) => !v);
        setCurrentPage(1);
    };

    const handleReset = () => {
        setSearch("");
        setUnreadOnly(false);
        setTypeGroup("");
        setDateStart("");
        setDateEnd("");
        setApplied({ typeGroup: "", dateStart: "", dateEnd: "" });
        setCurrentPage(1);
    };

    const markReadButton = (n) =>
        n.notif_is_read ? null : (
            <button
                onClick={(e) => {
                    e.stopPropagation(); // don't trigger row navigation
                    markRead(n.notif_id);
                }}
                className="shrink-0 rounded-md p-1.5 text-brand hover:bg-tint transition"
                title="Mark as read"
                aria-label="Mark as read"
            >
                <CheckCheck className="h-4 w-4" />
            </button>
        );

    // Read / unread shading + pointer when the notification has a link
    const rowClass = (n) =>
        `border-t border-line transition ${
            n.notif_is_read
                ? "bg-white hover:bg-[#FFF9F9]"
                : "bg-tint/60 hover:bg-tint"
        } ${n.notif_link ? "cursor-pointer" : ""}`;

    const cardClass = (n) =>
        `${n.notif_is_read ? "bg-white" : "bg-tint/60"} ${n.notif_link ? "cursor-pointer" : ""}`;

    const columns = [
        { header: "#",            cell: (_, n) => n },
        { header: "TYPE",         cell: (x) => <NotificationTypeTag notifType={x.notif_type} /> },
        { header: "EVENT",        cell: eventCell },
        { header: "PERFORMED BY", cell: actorCell },
        { header: "TIMESTAMP",    muted: true, cell: timestampCell },
        // Hidden for superuser, who can't mark notifications as read
        ...(isSuperuser ? [] : [{ header: "", cell: markReadButton }]),
    ];

    return (
        <div className={`${DS.pageWrapper} !pt-2 md:!pt-2`}>
            <div className={`${DS.innerWrapper} !pt-0 md:!pt-0`}>

                {/* Header row */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                        <div className={DS.countBadge}>
                            Total Notifications: <span className="font-bold">{total}</span>
                        </div>
                        {!isSuperuser && typeof unreadCount === "number" && (
                            <button
                                type="button"
                                onClick={handleToggleUnread}
                                aria-pressed={unreadOnly}
                                title={unreadOnly ? "Show all notifications" : "Show only unread notifications"}
                                className={`${DS.countBadge} inline-flex items-center gap-1.5 cursor-pointer transition
                                    ${unreadOnly
                                        ? "!bg-brand !text-white ring-2 ring-brand/30"
                                        : "hover:brightness-95"}`}
                            >
                                Total Unread Notifications:{" "}
                                <span className="font-bold">{unreadCount}</span>
                                {unreadOnly && <X className="w-3.5 h-3.5" />}
                            </button>
                        )}
                    </div>
                    {!isSuperuser && (
                        <button onClick={() => markAllRead()} className={DS.btnOutline}>
                            Mark all as read
                        </button>
                    )}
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
                                placeholder="Search notifications..."
                                value={search}
                                onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }}
                                className={`${fieldInput} pl-9`}
                                aria-label="Search notifications"
                            />
                        </div>

                        {/* From */}
                        <div>
                            <label htmlFor="notif-date-from" className={fieldLabel}>From</label>
                            <input
                                id="notif-date-from"
                                type="date"
                                value={dateStart}
                                max={dateEnd || undefined}
                                onChange={(e) => setDateStart(e.target.value)}
                                className={fieldInput}
                            />
                        </div>

                        {/* To */}
                        <div>
                            <label htmlFor="notif-date-to" className={fieldLabel}>To</label>
                            <input
                                id="notif-date-to"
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
                                value={typeGroup}
                                onChange={setTypeGroup}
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

                {/* Superuser notice */}
                {isSuperuser && (
                    <div className="bg-[#fef9c3] border border-[#fde68a] rounded-lg px-4 py-3">
                        <p className="text-xs text-[#854d0e]">
                            You are viewing as superuser — notifications are read-only.
                            Create a proper admin account to manage notifications.
                        </p>
                    </div>
                )}

                {/* Table / states */}
                {isLoading ? (
                    <p className={DS.tableLoading}>Loading notifications...</p>
                ) : isError ? (
                    <p className={DS.tableError}>Failed to load notifications.</p>
                ) : notifications.length === 0 ? (
                    <div className="border border-line rounded-2xl p-10 bg-white text-center">
                        <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-tint text-brand
                            flex items-center justify-center">
                            <SearchX className="w-7 h-7" />
                        </div>
                        <p className="text-sm font-semibold text-brand mb-1">
                            {unreadOnly ? "No unread notifications" : "No notifications found"}
                        </p>
                        <p className="text-xs text-ink-faint max-w-sm mx-auto">
                            {unreadOnly
                                ? "You're all caught up. Click the Unread badge again to see every notification."
                                : "No notifications match the selected search, type, or date range. Try a different range or reset the filters."}
                        </p>
                    </div>
                ) : (
                    <ResponsiveTable
                        rows={notifications}
                        getRowKey={(n) => n.notif_id}
                        startIndex={startIndex}
                        columns={columns}
                        onRowClick={handleNavigate}
                        getRowClass={rowClass}
                        getCardClass={cardClass}
                        card={{
                            eyebrow:  (_, n) => `#${n}`,
                            title:    eventCell,
                            subtitle: (x) => <NotificationTypeTag notifType={x.notif_type} />,
                            badge:    isSuperuser ? undefined : markReadButton,
                            meta: [
                                { label: "Performed by", render: actorCell },
                                { label: "When",         render: (x) => formatDate(x.notif_created_at, true) },
                            ],
                            metaCols: 2,
                        }}
                        footer={
                            <div className={DS.paginationWrapper}>
                                <span className={DS.paginationText}>
                                    Showing {startIndex + 1}-{Math.min(startIndex + itemsPerPage, total)} of {total}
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

export default AllNotifications;