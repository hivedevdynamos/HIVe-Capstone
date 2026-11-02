import { useContext, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Search, RotateCcw, Filter, ChevronLeft, ChevronRight } from "lucide-react";
import NotificationItem from "./NotificationItem.jsx";
import notifActivityService from "../../../services/admin/notifActivityService.js";
import { DS } from "../../../styles/adminDesignSystem.js";
import UserContext from "../../../UserContext.jsx";
import { useNavigate } from "react-router-dom";
import { goToNotif } from "../../../utils/notifNavigation.js";

const TYPE_GROUPS = {
    Clinic: [
        "clinic_registration",
        "clinic_user_approved",
        "clinic_user_disapproved",
        "clinic_user_verified",
    ],
    Community:      ["flagged_content", "user_disabled", "user_enabled"],
    "Public Data":  ["doh_data_added", "doh_data_updated", "doh_data_archived", "doh_data_reactivated"],
    Report:         ["report_generated"],
    "Data Request": ["data_request"],
    Feedback:       ["feedback_submitted"],
    System:         ["ai_processing_completed", "ai_processing_failed"],
};

function AllNotifications() {
    const { user }        = useContext(UserContext);
    const isSuperuser = Boolean(user?.is_superuser) && 
    (!user?.roles || user.roles.length === 0);
    const [search, setSearch]           = useState("");
    const [typeGroup, setTypeGroup]     = useState("All Types");
    const [dateFilter, setDateFilter]   = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;
    const navigate = useNavigate();
    const queryClient  = useQueryClient();

    const { data, isLoading, isError } = useQuery({
        queryKey: ["allNotifications", search, typeGroup, dateFilter, currentPage],
        queryFn: () => notifActivityService.getAllNotifications({
            search:    search     || undefined,
            date:      dateFilter || undefined,
            page:      currentPage,
            page_size: itemsPerPage,
        }),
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
            queryClient.invalidateQueries(["allNotifications"]);
            queryClient.invalidateQueries(["bellNotifications"]);
        },
    });

    const handleNavigate = (notif) =>
        goToNotif(navigate, notif, isSuperuser ? null : markRead);

    const rawNotifications = data?.data?.notifications || [];
    const notifications    = typeGroup === "All Types"
        ? rawNotifications
        : rawNotifications.filter((n) => TYPE_GROUPS[typeGroup]?.includes(n.notif_type));

    const total      = data?.data?.total  || 0;
    const totalPages = data?.data?.pages  || 1;
    const startIndex = (currentPage - 1) * itemsPerPage;

    const handleReset = () => {
        setSearch("");
        setTypeGroup("All Types");
        setDateFilter("");
        setCurrentPage(1);
    };

    // Table headers — hide last column for superuser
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
                        value={dateFilter}
                        onChange={(e) => { setDateFilter(e.target.value); setCurrentPage(1); }}
                        className={DS.selectInput}
                    />
                    <select
                        value={typeGroup}
                        onChange={(e) => { setTypeGroup(e.target.value); setCurrentPage(1); }}
                        className={DS.selectInput}
                    >
                        <option>All Types</option>
                        {Object.keys(TYPE_GROUPS).map((g) => (
                            <option key={g} value={g}>{g}</option>
                        ))}
                    </select>
                    {/* Hide mark all for superuser */}
                    {!isSuperuser && (
                        <button
                            onClick={() => markAllRead()}
                            className={DS.btnOutline}
                        >
                            Mark all as read
                        </button>
                    )}
                    <button onClick={handleReset} className={DS.btnReset}>
                        <RotateCcw className="w-4 h-4" /> Reset
                    </button>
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

                {/* Table */}
                <div className={DS.tableWrapper}>
                    {isLoading ? (
                        <p className={DS.tableLoading}>Loading notifications...</p>
                    ) : isError ? (
                        <p className={DS.tableError}>Failed to load notifications.</p>
                    ) : notifications.length === 0 ? (
                        <p className={DS.tableEmpty}>No notifications found.</p>
                    ) : (
                        <>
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
                                    Showing {startIndex + 1}–{Math.min(startIndex + itemsPerPage, total)} of {total}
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
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}

export default AllNotifications;