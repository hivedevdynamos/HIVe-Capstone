import { useContext, useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Search, RotateCcw, Filter, ChevronLeft, ChevronRight } from "lucide-react";
import NotificationItem from "./NotificationItem.jsx";
import notifActivityService from "../../../services/admin/notifActivityService.js";
import { DS } from "../../../styles/adminDesignSystem.js";
import UserContext from "../../../UserContext.jsx";
import { useNavigate } from "react-router-dom";
import { goToNotif } from "../../../utils/notifNavigation.js";
import { TYPE_GROUP_MAP } from "./NotificationTypeTag.jsx";

// Built from TYPE_GROUP_MAP so the filter can't drift from the tags
const TYPE_GROUPS = Object.entries(TYPE_GROUP_MAP).reduce((acc, [type, group]) => {
    (acc[group] ||= []).push(type);
    return acc;
}, {});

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
    const [typeGroup, setTypeGroup] = useState("All Types");   // draft
    const [dateStart, setDateStart] = useState("");            // draft
    const [dateEnd, setDateEnd]     = useState("");            // draft
    const [applied, setApplied]     = useState({
        typeGroup: "All Types", dateStart: "", dateEnd: "",
    });
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;
    const navigate    = useNavigate();
    const queryClient = useQueryClient();

    const debouncedSearch = useDebounce(search);
    const invalidRange = Boolean(dateStart && dateEnd && dateStart > dateEnd);

    const { data, isLoading, isError } = useQuery({
        queryKey: ["allNotifications", debouncedSearch, applied, currentPage],
        queryFn: () => notifActivityService.getAllNotifications({
            search:     debouncedSearch   || undefined,
            type:       applied.typeGroup === "All Types"
                            ? undefined
                            : TYPE_GROUPS[applied.typeGroup]?.join(","),
            date_start: applied.dateStart || undefined,
            date_end:   applied.dateEnd   || undefined,
            page:       currentPage,
            page_size:  itemsPerPage,
        }),
        keepPreviousData: true,
    });

    const { mutate: markRead } = useMutation({
        mutationFn: notifActivityService.markNotificationRead,
        onMutate: (notifId) => {
            queryClient.setQueriesData({ queryKey: ["allNotifications"] }, (old) => {
                if (!old?.data) return old;
                return {
                    ...old,
                    data: {
                        ...old.data,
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

    const total      = data?.data?.total  || 0;
    const totalPages = data?.data?.pages  || 1;
    const startIndex = (currentPage - 1) * itemsPerPage;

    const handleApply = () => {
        if (invalidRange) return;
        setApplied({ typeGroup, dateStart, dateEnd });
        setCurrentPage(1);
    };

    const handleReset = () => {
        setSearch("");
        setTypeGroup("All Types");
        setDateStart("");
        setDateEnd("");
        setApplied({ typeGroup: "All Types", dateStart: "", dateEnd: "" });
        setCurrentPage(1);
    };

    const headers = isSuperuser
        ? ["#", "TYPE", "EVENT", "PERFORMED BY", "TIMESTAMP"]
        : ["#", "TYPE", "EVENT", "PERFORMED BY", "TIMESTAMP", ""];

    return (
        <div className={DS.pageWrapper}>
            <div className={DS.innerWrapper}>

                {/* Search */}
                <div className={DS.searchWrapper}>
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8A1B1B] w-5 h-5" />
                    <input
                        type="text"
                        placeholder="Search notifications..."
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
                        value={typeGroup}
                        onChange={(e) => setTypeGroup(e.target.value)}
                        className={DS.selectInput}
                    >
                        <option>All Types</option>
                        {Object.keys(TYPE_GROUPS).map((g) => (
                            <option key={g} value={g}>{g}</option>
                        ))}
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
                    {!isSuperuser && (
                        <button onClick={() => markAllRead()} className={`${DS.btnOutline} ml-auto`}>
                            Mark all as read
                        </button>
                    )}
                </div>

                {invalidRange && (
                    <p className="text-xs text-[#8A1B1B]">Start date can't be later than end date.</p>
                )}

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
                    <div className="border border-[#ead8d8] rounded-xl p-10 bg-white text-center">
                        <p className="text-sm font-semibold text-[#8A1B1B] mb-1">No notifications found</p>
                        <p className="text-xs text-[#999]">
                            No notifications match the selected search or date range.
                            Try a different range or reset the filters.
                        </p>
                    </div>
                ) : (
                    <div className={DS.tableWrapper}>
                        <div className={DS.tableScroll}>
                            <table className={DS.table}>
                                <thead>
                                    <tr className={DS.tableHeadRow}>
                                        {headers.map((h) => (
                                            <th key={h} className={DS.tableHeadCell}>{h}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {notifications.map((notif, index) => (
                                        <NotificationItem
                                            key={notif.notif_id}
                                            notification={notif}
                                            index={index}
                                            startIndex={startIndex}
                                            onMarkRead={isSuperuser ? null : markRead}
                                            onNavigate={handleNavigate}
                                            showId={true}
                                        />
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <div className={DS.paginationWrapper}>
                            <span className={DS.paginationText}>
                                Showing {startIndex + 1}-{Math.min(startIndex + itemsPerPage, total)} of {total}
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
        </div>
    );
}

export default AllNotifications;