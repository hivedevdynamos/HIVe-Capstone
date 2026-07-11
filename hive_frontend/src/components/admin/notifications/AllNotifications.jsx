import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Search, RotateCcw, Filter, ChevronLeft, ChevronRight } from "lucide-react";
import NotificationItem from "./NotificationItem.jsx";
import notifActivityService from "../../../services/admin/notifActivityService.js";

// Filter groups → maps to backend notif_type values
const TYPE_GROUPS = {
    Clinic:           ["clinic_registration", "clinic_user_approved", "clinic_user_disapproved"],
    Community:        ["flagged_content", "user_disabled", "user_enabled"],
    Report:           ["report_generated"],
    "Data Request":   ["data_request"],
    Feedback:         ["feedback_submitted"],
    System:           ["ai_processing_completed", "ai_processing_failed"],
};

function AllNotifications() {
    const [search, setSearch] = useState("");
    const [typeGroup, setTypeGroup] = useState("All Types");
    const [dateFilter, setDateFilter] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;
    const queryClient = useQueryClient();

    // Build query params — if a group is selected, send all its types
    const buildParams = () => {
        const params = {
            page: currentPage,
            page_size: itemsPerPage,
        };
        if (search) params.search = search;
        if (dateFilter) params.date = dateFilter;
        // Backend filters by single type — we'll handle group filtering client-side
        return params;
    };

    const { data, isLoading, isError } = useQuery({
        queryKey: ["allNotifications", search, typeGroup, dateFilter, currentPage],
        queryFn: () => notifActivityService.getAllNotifications(buildParams()),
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

    // Client-side group filter on top of backend results
    const rawNotifications = data?.data?.notifications || [];
    const notifications = typeGroup === "All Types"
        ? rawNotifications
        : rawNotifications.filter((n) =>
            TYPE_GROUPS[typeGroup]?.includes(n.notif_type)
        );

    const total = data?.data?.total || 0;
    const totalPages = data?.data?.pages || 1;
    const startIndex = (currentPage - 1) * itemsPerPage;

    const handleReset = () => {
        setSearch("");
        setTypeGroup("All Types");
        setDateFilter("");
        setCurrentPage(1);
    };

    const selectClassName =
        "px-4 py-2 rounded-lg border border-[#ead8d8] bg-white text-[#333] cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#8A1B1B] text-sm";

    return (
        <div className="h-full bg-[#FFF9F9] p-4 md:p-6">
            <div className="max-w-7xl mx-auto space-y-6">

                {/* Search */}
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8A1B1B] w-5 h-5" />
                    <input
                        type="text"
                        placeholder="Search notifications..."
                        value={search}
                        onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }}
                        className="w-full pl-10 pr-4 py-2 rounded-lg border border-[#ead8d8] bg-white text-[#333] placeholder-[#999] focus:outline-none focus:ring-2 focus:ring-[#8A1B1B] text-sm"
                    />
                </div>

                {/* Filters */}
                <div className="flex flex-wrap gap-3 items-center">
                    <Filter className="text-[#8A1B1B] w-5 h-5" />

                    {/* Date */}
                    <input
                        type="date"
                        value={dateFilter}
                        onChange={(e) => { setDateFilter(e.target.value); setCurrentPage(1); }}
                        className={selectClassName}
                    />

                    {/* Type Group */}
                    <select
                        value={typeGroup}
                        onChange={(e) => { setTypeGroup(e.target.value); setCurrentPage(1); }}
                        className={selectClassName}
                    >
                        <option>All Types</option>
                        {Object.keys(TYPE_GROUPS).map((group) => (
                            <option key={group} value={group}>{group}</option>
                        ))}
                    </select>

                    {/* Mark all read */}
                    <button
                        onClick={() => markAllRead()}
                        className="px-4 py-2 rounded-lg border border-[#8A1B1B] text-[#8A1B1B] text-sm font-semibold hover:bg-[#f3d3d3] transition"
                    >
                        Mark all as read
                    </button>

                    {/* Reset */}
                    <button
                        onClick={handleReset}
                        className="flex items-center gap-2 bg-[#8A1B1B] hover:bg-[#6d1515] text-white px-4 py-2 rounded-lg text-sm font-semibold transition"
                    >
                        <RotateCcw className="w-4 h-4" />
                        Reset
                    </button>
                </div>

                {/* Table */}
                <div className="bg-white rounded-xl overflow-hidden shadow-sm border border-[#ead8d8]">
                    {isLoading ? (
                        <p className="p-8 text-center text-sm text-[#999]">
                            Loading notifications...
                        </p>
                    ) : isError ? (
                        <p className="p-8 text-center text-sm text-red-500">
                            Failed to load notifications.
                        </p>
                    ) : notifications.length === 0 ? (
                        <p className="p-8 text-center text-sm text-[#999]">
                            No notifications found.
                        </p>
                    ) : (
                        <>
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead>
                                        <tr className="bg-[#8BEB9E] text-[#333]">
                                            <th className="px-4 py-3 text-left text-sm font-semibold">ID</th>
                                            <th className="px-4 py-3 text-left text-sm font-semibold">TYPE</th>
                                            <th className="px-4 py-3 text-left text-sm font-semibold">MESSAGE</th>
                                            <th className="px-4 py-3 text-left text-sm font-semibold">TIMESTAMP</th>
                                            <th className="px-4 py-3 text-left text-sm font-semibold"></th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {notifications.map((notif) => (
                                            <NotificationItem
                                                key={notif.notif_id}
                                                notification={notif}
                                                onMarkRead={markRead}
                                                showId={true}
                                            />
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            {/* Pagination */}
                            <div className="bg-[#FFF9F9] px-4 py-3 border-t border-[#ead8d8] flex items-center justify-between">
                                <span className="text-[#666] text-sm">
                                    Showing {startIndex + 1}–{Math.min(startIndex + itemsPerPage, total)} of {total}
                                </span>
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                                        disabled={currentPage === 1}
                                        className="p-1 rounded border border-[#ead8d8] hover:bg-[#f3d3d3] disabled:opacity-50 disabled:cursor-not-allowed transition"
                                    >
                                        <ChevronLeft className="w-5 h-5 text-[#8A1B1B]" />
                                    </button>
                                    <button
                                        onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                                        disabled={currentPage === totalPages || totalPages === 0}
                                        className="p-1 rounded border border-[#ead8d8] hover:bg-[#f3d3d3] disabled:opacity-50 disabled:cursor-not-allowed transition"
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