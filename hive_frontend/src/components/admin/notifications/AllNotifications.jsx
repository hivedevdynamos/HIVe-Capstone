import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Search, RotateCcw, Filter, ChevronLeft, ChevronRight } from "lucide-react";
import NotificationItem from "./NotificationItem.jsx";
import notifActivityService from "../../../services/admin/notifActivityService.js";
import { DS } from "../../../styles/adminDesignSystem.js";

const TYPE_GROUPS = {
    Clinic:         ["clinic_registration", "clinic_user_approved", "clinic_user_disapproved"],
    Community:      ["flagged_content", "user_disabled", "user_enabled"],
    Report:         ["report_generated"],
    "Data Request": ["data_request"],
    Feedback:       ["feedback_submitted"],
    System:         ["ai_processing_completed", "ai_processing_failed"],
};

function AllNotifications() {
    const [search, setSearch]         = useState("");
    const [typeGroup, setTypeGroup]   = useState("All Types");
    const [dateFilter, setDateFilter] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;
    const queryClient  = useQueryClient();

    const { data, isLoading, isError } = useQuery({
        queryKey: ["allNotifications", search, typeGroup, dateFilter, currentPage],
        queryFn: () => notifActivityService.getAllNotifications({
            search:    search   || undefined,
            date:      dateFilter || undefined,
            page:      currentPage,
            page_size: itemsPerPage,
        }),
    });

    const { mutate: markRead } = useMutation({
        mutationFn: notifActivityService.markNotificationRead,
        onSuccess: () => {
            queryClient.invalidateQueries(["allNotifications"]);
            queryClient.invalidateQueries(["bellNotifications"]);
        },
    });

    const { mutate: markAllRead } = useMutation({
        mutationFn: notifActivityService.markAllNotificationsRead,
        onSuccess: () => {
            queryClient.invalidateQueries(["allNotifications"]);
            queryClient.invalidateQueries(["bellNotifications"]);
        },
    });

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
                    <button
                        onClick={() => markAllRead()}
                        className={DS.btnOutline}
                    >
                        Mark all as read
                    </button>
                    <button onClick={handleReset} className={DS.btnReset}>
                        <RotateCcw className="w-4 h-4" /> Reset
                    </button>
                </div>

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
                                            {["#", "TYPE", "EVENT", "PERFORMED BY", "TIMESTAMP", ""].map((h) => (
                                                <th key={h} className={DS.tableHeadCell}>{h}</th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {notifications.map((notif, index) => (
                                            <NotificationItem
                                                key={notif.notif_id}
                                                notification={notif}
                                                index = {index}
                                                startIndex = {startIndex}
                                                onMarkRead={markRead}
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