import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, RotateCcw, Filter, ChevronLeft, ChevronRight } from "lucide-react";
import ActivityItem from "./ActivityItem.jsx";
import notifActivityService from "../../../services/admin/notifActivityService.js";

const ACTION_CHOICES = ["add", "update", "delete", "activate", "deactivate", "export"];

function AllActivities() {
    const [search, setSearch] = useState("");
    const [actionFilter, setActionFilter] = useState("");
    const [dateFilter, setDateFilter] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;

    const { data, isLoading, isError } = useQuery({
        queryKey: ["allActivityLogs", search, actionFilter, dateFilter, currentPage],
        queryFn: () => notifActivityService.getAllActivityLogs({
            search: search || undefined,
            action: actionFilter || undefined,
            date: dateFilter || undefined,
            page: currentPage,
            page_size: itemsPerPage,
        }),
    });

    const logs = data?.data?.logs || [];
    const total = data?.data?.total || 0;
    const totalPages = data?.data?.pages || 1;
    const startIndex = (currentPage - 1) * itemsPerPage;

    const handleReset = () => {
        setSearch("");
        setActionFilter("");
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
                        placeholder="Search logs..."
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

                    {/* Action */}
                    <select
                        value={actionFilter}
                        onChange={(e) => { setActionFilter(e.target.value); setCurrentPage(1); }}
                        className={selectClassName}
                    >
                        <option value="">All Actions</option>
                        {ACTION_CHOICES.map((action) => (
                            <option key={action} value={action}>
                                {action.charAt(0).toUpperCase() + action.slice(1)}
                            </option>
                        ))}
                    </select>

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
                            Loading activity logs...
                        </p>
                    ) : isError ? (
                        <p className="p-8 text-center text-sm text-red-500">
                            Failed to load activity logs.
                        </p>
                    ) : logs.length === 0 ? (
                        <p className="p-8 text-center text-sm text-[#999]">
                            No activity logs found.
                        </p>
                    ) : (
                        <>
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead>
                                        <tr className="bg-[#8BEB9E] text-[#333]">
                                            <th className="px-4 py-3 text-left text-sm font-semibold">ID</th>
                                            <th className="px-4 py-3 text-left text-sm font-semibold">NAME</th>
                                            <th className="px-4 py-3 text-left text-sm font-semibold">ACTION</th>
                                            <th className="px-4 py-3 text-left text-sm font-semibold">DESCRIPTION</th>
                                            <th className="px-4 py-3 text-left text-sm font-semibold">TIMESTAMP</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {logs.map((log) => (
                                            <ActivityItem
                                                key={log.log_id}
                                                log={log}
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

export default AllActivities;