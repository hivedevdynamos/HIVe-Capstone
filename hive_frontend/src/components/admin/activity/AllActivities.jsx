import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, RotateCcw, Filter, ChevronLeft, ChevronRight } from "lucide-react";
import ActivityItem from "./ActivityItem.jsx";
import notifActivityService from "../../../services/admin/notifActivityService.js";
import { DS } from "../../../styles/adminDesignSystem.js";

const ACTION_CHOICES = ["add", "update", "delete", "activate", "deactivate", "approve", "disapprove", "export"];

function AllActivities() {
    const [search, setSearch]           = useState("");
    const [actionFilter, setActionFilter] = useState("");
    const [dateFilter, setDateFilter]   = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;

    const { data, isLoading, isError } = useQuery({
        queryKey: ["allActivityLogs", search, actionFilter, dateFilter, currentPage],
        queryFn: () => notifActivityService.getAllActivityLogs({
            search:    search        || undefined,
            action:    actionFilter  || undefined,
            date:      dateFilter    || undefined,
            page:      currentPage,
            page_size: itemsPerPage,
        }),
    });

    const logs       = data?.data?.logs  || [];
    const total      = data?.data?.total || 0;
    const totalPages = data?.data?.pages || 1;
    const startIndex = (currentPage - 1) * itemsPerPage;

    const handleReset = () => {
        setSearch("");
        setActionFilter("");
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
                        placeholder="Search logs..."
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
                        value={actionFilter}
                        onChange={(e) => { setActionFilter(e.target.value); setCurrentPage(1); }}
                        className={DS.selectInput}
                    >
                        <option value="">All Actions</option>
                        {ACTION_CHOICES.map((a) => (
                            <option key={a} value={a}>
                                {a.charAt(0).toUpperCase() + a.slice(1)}
                            </option>
                        ))}
                    </select>
                    <button onClick={handleReset} className={DS.btnReset}>
                        <RotateCcw className="w-4 h-4" /> Reset
                    </button>
                </div>

                {/* Table */}
                <div className={DS.tableWrapper}>
                    {isLoading ? (
                        <p className={DS.tableLoading}>Loading activity logs...</p>
                    ) : isError ? (
                        <p className={DS.tableError}>Failed to load activity logs.</p>
                    ) : logs.length === 0 ? (
                        <p className={DS.tableEmpty}>No activity logs found.</p>
                    ) : (
                        <>
                            <div className={DS.tableScroll}>
                                <table className={DS.table}>
                                    <thead>
                                        <tr className={DS.tableHeadRow}>
                                            {["#", "ACTOR", "ACTION", "DESCRIPTION", "TIMESTAMP"].map((h) => (
                                                <th key={h} className={DS.tableHeadCell}>{h}</th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {logs.map((log, index) => (
                                            <ActivityItem
                                                key={log.log_id}
                                                log={log}
                                                index={index}
                                                startIndex={startIndex}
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

export default AllActivities;