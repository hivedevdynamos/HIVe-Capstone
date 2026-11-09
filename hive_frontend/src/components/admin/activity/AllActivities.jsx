import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, RotateCcw, Filter, ChevronLeft, ChevronRight } from "lucide-react";
import ActivityItem from "./ActivityItem.jsx";
import notifActivityService from "../../../services/admin/notifActivityService.js";
import { DS } from "../../../styles/adminDesignSystem.js";

const ACTION_CHOICES = ["add", "update", "delete", "activate", "deactivate", "approve", "disapprove", "export"];

function useDebounce(value, delay = 400) {
    const [debounced, setDebounced] = useState(value);
    useEffect(() => {
        const t = setTimeout(() => setDebounced(value), delay);
        return () => clearTimeout(t);
    }, [value, delay]);
    return debounced;
}

function AllActivities() {
    const [actionFilter, setActionFilter] = useState("");   // draft
    const [search, setSearch]             = useState("");
    const [dateStart, setDateStart]       = useState("");
    const [dateEnd, setDateEnd]           = useState("");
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
        keepPreviousData: true,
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
                        value={actionFilter}
                        onChange={(e) => setActionFilter(e.target.value)}
                        className={DS.selectInput}
                    >
                        <option value="">All Actions</option>
                        {ACTION_CHOICES.map((a) => (
                            <option key={a} value={a}>
                                {a.charAt(0).toUpperCase() + a.slice(1)}
                            </option>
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
                </div>

                {invalidRange && (
                    <p className="text-xs text-[#8A1B1B]">Start date can't be later than end date.</p>
                )}

                {/* Table / states */}
                {isLoading ? (
                    <p className={DS.tableLoading}>Loading activity logs...</p>
                ) : isError ? (
                    <p className={DS.tableError}>Failed to load activity logs.</p>
                ) : logs.length === 0 ? (
                    <div className="border border-[#ead8d8] rounded-xl p-10 bg-white text-center">
                        <p className="text-sm font-semibold text-[#8A1B1B] mb-1">No activity logs found</p>
                        <p className="text-xs text-[#999]">
                            No logs match the selected search, action, or date range.
                            Try a different range or reset the filters.
                        </p>
                    </div>
                ) : (
                    <div className={DS.tableWrapper}>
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
                    </div>
                )}
            </div>
        </div>
    );
}

export default AllActivities;