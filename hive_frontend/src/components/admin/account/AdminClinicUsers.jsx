import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, ChevronLeft, ChevronRight, RotateCcw, Filter } from "lucide-react";
import AdminClinicUserDetail from "./AdminClinicUserDetail.jsx";
import AdminClinicDetail from "./AdminClinicDetail.jsx";
import Breadcrumb from "../shared/Breadcrumb.jsx";
import userManagementService from "../../../services/admin/userManagementService.js";
import useNotifDeepLink from "../../../utils/useNotifDeepLink.js";
import { DS, USER_STATUS_DISPLAY, formatDate } from "../../../styles/adminDesignSystem.js";

const SORT_OPTIONS = [
    { value: "-date_joined", label: "Newest First" },
    { value: "date_joined",  label: "Oldest First" },
    { value: "full_name",    label: "Name (A-Z)" },
    { value: "-full_name",   label: "Name (Z-A)" },
];

function useDebounce(value, delay = 400) {
    const [debounced, setDebounced] = useState(value);
    useEffect(() => {
        const t = setTimeout(() => setDebounced(value), delay);
        return () => clearTimeout(t);
    }, [value, delay]);
    return debounced;
}

function AdminClinicUsers() {
    const [searchTerm, setSearchTerm]         = useState("");
    const [statusFilter, setStatusFilter]     = useState("");                // draft
    const [sortBy, setSortBy]                 = useState("-date_joined");    // draft
    const [dateStart, setDateStart]           = useState("");                // draft
    const [dateEnd, setDateEnd]               = useState("");                // draft
    const [applied, setApplied]               = useState({
        status: "", sort: "-date_joined", dateStart: "", dateEnd: "",
    });
    const [currentPage, setCurrentPage]       = useState(1);
    const [selectedUserId, setSelectedUserId] = useState(null);
    const [selectedUserName, setSelectedUserName] = useState("");
    const [selectedClinicId, setSelectedClinicId] = useState(null);
    const [selectedClinicName, setSelectedClinicName] = useState("");
    const [clinicInitialTab, setClinicInitialTab] = useState("overview");
    const [deepLinkError, setDeepLinkError]       = useState("");
    const [view, setView] = useState("list"); // "list" | "userDetail" | "clinicDetail"
    const itemsPerPage = 10;

    const debouncedSearch = useDebounce(searchTerm);
    const invalidRange = Boolean(dateStart && dateEnd && dateStart > dateEnd);

    const { data: response, isLoading, isError } = useQuery({
        queryKey: ["clinicUsers", debouncedSearch, applied, currentPage],
        queryFn: () => userManagementService.getAllUsers("clinic", {
            status:     applied.status    || undefined,
            sort:       applied.sort,
            search:     debouncedSearch,
            date_start: applied.dateStart || undefined,
            date_end:   applied.dateEnd   || undefined,
            page:       currentPage,
            page_size:  itemsPerPage,
        }),
        keepPreviousData: true,
        retry: 1,
    });

    const paginatedUsers = response?.results || [];
    const totalPages     = response?.total_pages || 1;
    const totalCount     = response?.count || 0;
    const startIndex     = (currentPage - 1) * itemsPerPage;

    const handleApply = () => {
        if (invalidRange) return;
        setApplied({ status: statusFilter, sort: sortBy, dateStart, dateEnd });
        setCurrentPage(1);
    };

    const handleReset = () => {
        setSearchTerm("");
        setStatusFilter("");
        setSortBy("-date_joined");
        setDateStart("");
        setDateEnd("");
        setApplied({ status: "", sort: "-date_joined", dateStart: "", dateEnd: "" });
        setCurrentPage(1);
    };

    const handleViewUser = (user) => {
        setSelectedUserId(user.user_id);
        setSelectedUserName(user.full_name || user.username);
        setView("userDetail");
    };

    const handleViewClinic = (clinicId, clinicName) => {
        setSelectedClinicId(clinicId);
        setSelectedClinicName(clinicName);
        setView("clinicDetail");
    };

    const handleBackToList = () => {
        setView("list");
        setSelectedUserId(null);
        setSelectedUserName("");
        setSelectedClinicId(null);
        setSelectedClinicName("");
        setClinicInitialTab("overview");
    };

    const handleBackToUserDetail = () => {
        setSelectedClinicId(null);
        setSelectedClinicName("");
        setClinicInitialTab("overview");
        if (!selectedUserId) {          // opened by a link without an owner id
            handleBackToList();
            return;
        }
        setView("userDetail");
    };

    // /admin/accounts/clinic?kind=user&id=12
    // /admin/accounts/clinic?kind=clinic&id=5&user=12&tab=changes
    useNotifDeepLink(async ({ kind, id, user, tab }) => {
        if (!id) return;
        setDeepLinkError("");
        try {
            if (kind === "user") {
                const res = await userManagementService.getUserDetail(id, "clinic");
                const u = res.data;
                setSelectedUserId(u.user_id);
                setSelectedUserName(u.full_name || u.username);
                setView("userDetail");
            } else if (kind === "clinic") {
                const res = await userManagementService.getClinicDetail(id);
                const c = res.data;
                setSelectedClinicId(c.clinic_id);
                setSelectedClinicName(c.clinic_name);
                setSelectedUserId(user ? Number(user) : null);
                setSelectedUserName(c.user_name || "");
                setClinicInitialTab(tab || "overview");
                setView("clinicDetail");
            }
        } catch {
            setDeepLinkError("That record no longer exists or could not be loaded.");
        }
    });

    // ── Clinic Detail View ─────────────────────────────────────────────────────
    if (view === "clinicDetail") {
        return (
            <div className={DS.pageWrapper}>
                <div className={DS.innerWrapper}>
                    <Breadcrumb crumbs={[
                        { label: "Accounts",        onClick: handleBackToList },
                        { label: "Clinic",          onClick: handleBackToList },
                        { label: selectedUserName,  onClick: handleBackToUserDetail },
                        { label: selectedClinicName },
                    ]} />
                    <AdminClinicDetail
                        key={`${selectedClinicId}-${clinicInitialTab}`}
                        clinicId={selectedClinicId}
                        initialTab={clinicInitialTab}
                        onBack={handleBackToUserDetail}
                    />
                </div>
            </div>
        );
    }

    // ── User Detail View ───────────────────────────────────────────────────────
    if (view === "userDetail") {
        return (
            <div className={DS.pageWrapper}>
                <div className={DS.innerWrapper}>
                    <Breadcrumb crumbs={[
                        { label: "Accounts",       onClick: handleBackToList },
                        { label: "Clinic",         onClick: handleBackToList },
                        { label: selectedUserName },
                    ]} />
                    <AdminClinicUserDetail
                        userId={selectedUserId}
                        onBack={handleBackToList}
                        onViewClinic={handleViewClinic}
                    />
                </div>
            </div>
        );
    }

    // ── List View ──────────────────────────────────────────────────────────────
    return (
        <div className={DS.pageWrapper}>
            <div className={DS.innerWrapper}>

                <Breadcrumb crumbs={[
                    { label: "Accounts" },
                    { label: "Clinic" },
                ]} />

                {/* Search */}
                <div className={DS.searchWrapper}>
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8A1B1B] w-5 h-5" />
                    <input
                        type="text"
                        placeholder="Search clinic accounts..."
                        value={searchTerm}
                        onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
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
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className={DS.selectInput}
                    >
                        <option value="">All Status</option>
                        <option value="active">Active</option>
                        <option value="pending">Pending</option>
                        <option value="disabled">Disabled</option>
                        <option value="deactivated">Deactivated</option>
                    </select>
                    <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value)}
                        className={DS.selectInput}
                    >
                        {SORT_OPTIONS.map((o) => (
                            <option key={o.value} value={o.value}>{o.label}</option>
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
                    <div className={`${DS.countBadge} ml-auto`}>
                        Total Clinic Accounts: <span className="font-bold">{totalCount}</span>
                    </div>
                </div>

                {invalidRange && (
                    <p className="text-xs text-[#8A1B1B]">Start date can't be later than end date.</p>
                )}

                {deepLinkError && (
                    <div className="flex items-center justify-between rounded-lg border border-[#fde68a] bg-[#fef9c3] px-4 py-3">
                        <p className="text-xs text-[#854d0e]">{deepLinkError}</p>
                        <button
                            onClick={() => setDeepLinkError("")}
                            className="text-xs font-semibold text-[#854d0e] underline"
                        >
                            Dismiss
                        </button>
                    </div>
                )}

                {/* Table / states */}
                {isLoading ? (
                    <p className={DS.tableLoading}>Loading clinic users...</p>
                ) : isError ? (
                    <p className={DS.tableError}>Error loading clinic users.</p>
                ) : paginatedUsers.length === 0 ? (
                    <div className="border border-[#ead8d8] rounded-xl p-10 bg-white text-center">
                        <p className="text-sm font-semibold text-[#8A1B1B] mb-1">No clinic users found</p>
                        <p className="text-xs text-[#999]">
                            No accounts match the selected search, status, or date range.
                            Try a different range or reset the filters.
                        </p>
                    </div>
                ) : (
                    <div className={DS.tableWrapper}>
                        <div className={DS.tableScroll}>
                            <table className={DS.table}>
                                <thead>
                                    <tr className={DS.tableHeadRow}>
                                        {["#", "NAME", "NO. OF CLINICS", "CONTACT", "DATE JOINED", "STATUS", "ACTIONS"].map((h) => (
                                            <th key={h} className={DS.tableHeadCell}>{h}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {paginatedUsers.map((user, index) => (
                                        <tr
                                            key={user.user_id}
                                            className={index % 2 === 0 ? DS.tableRowEven : DS.tableRowOdd}
                                        >
                                            <td className={DS.tableCell}>{startIndex + index + 1}</td>
                                            <td className={`${DS.tableCell} font-medium`}>
                                                {user.full_name || user.username}
                                            </td>
                                            <td className={`${DS.tableCell} font-semibold`}>
                                                {user.clinics_count || 0}
                                            </td>
                                            <td className={DS.tableCellMuted}>
                                                {user.contact_no || "—"}
                                            </td>
                                            <td className={DS.tableCellMuted}>
                                                {formatDate(user.date_joined)}
                                            </td>
                                            <td className={DS.tableCell}>
                                                <span className={DS.userStatus[user.status] || DS.userStatus.disabled}>
                                                    {USER_STATUS_DISPLAY[user.status] || user.status}
                                                </span>
                                            </td>
                                            <td className={DS.tableCell}>
                                                <button
                                                    onClick={() => handleViewUser(user)}
                                                    className={DS.btnView}
                                                >
                                                    View
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <div className={DS.paginationWrapper}>
                            <span className={DS.paginationText}>
                                Showing {startIndex + 1}-{Math.min(startIndex + itemsPerPage, totalCount)} of {totalCount}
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

export default AdminClinicUsers;