import { useState, useEffect } from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { Search, ChevronLeft, ChevronRight, RotateCcw, SearchX } from "lucide-react";
import AdminCommUserDetail from "./AdminCommUserDetail.jsx";
import Breadcrumb from "../shared/Breadcrumb.jsx";
import FilterSelect from "../shared/FilterSelect.jsx";
import ResponsiveTable from "../shared/ResponsiveTable.jsx";
import UserAvatar from "../shared/UserAvatar.jsx";
import userManagementService from "../../../services/admin/userManagementService.js";
import { DS, USER_STATUS_DISPLAY, formatDate } from "../../../styles/adminDesignSystem.js";

// ── Constants ─────────────────────────────────────────────────────────────────

const STATUS_OPTIONS = [
    { value: "",            label: "All Status" },
    { value: "active",      label: "Active" },
    { value: "pending",     label: "Pending" },
    { value: "disabled",    label: "Disabled" },
    { value: "deactivated", label: "Deactivated" },
];

const SORT_OPTIONS = [
    { value: "-date_joined", label: "Newest First" },
    { value: "date_joined",  label: "Oldest First" },
    { value: "full_name",    label: "Name (A-Z)" },
    { value: "-full_name",   label: "Name (Z-A)" },
];

const DEFAULT_APPLIED = { status: "", sort: "-date_joined", dateStart: "", dateEnd: "" };

// Replace with DS.fieldLabel / DS.fieldInput once added to adminDesignSystem.js
const fieldLabel =
    "block text-[10px] font-semibold uppercase tracking-wide text-ink-muted mb-1";
const fieldInput =
    "w-full h-10 px-3 rounded-lg border border-line bg-white text-sm text-ink " +
    "focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand transition";

// ── Cell helpers ──────────────────────────────────────────────────────────────

const displayName = (u) => u.full_name || u.username;

const nameCell = (u) => (
    <div className="flex items-center gap-3 min-w-0">
        <UserAvatar name={displayName(u)} src={u.profile_pic} size="sm" />
        <span className="font-medium truncate">{displayName(u)}</span>
    </div>
);

const statusBadge = (u) => (
    <span className={DS.userStatus[u.status] || DS.userStatus.disabled}>
        {USER_STATUS_DISPLAY[u.status] || u.status}
    </span>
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

function AdminCommunityUsers() {
    const [search, setSearch]             = useState("");
    const [statusFilter, setStatusFilter] = useState("");                // draft
    const [sortBy, setSortBy]             = useState("-date_joined");    // draft
    const [dateStart, setDateStart]       = useState("");                // draft
    const [dateEnd, setDateEnd]           = useState("");                // draft
    const [applied, setApplied]           = useState(DEFAULT_APPLIED);
    const [currentPage, setCurrentPage]   = useState(1);
    const [selectedUserId, setSelectedUserId]     = useState(null);
    const [selectedUserName, setSelectedUserName] = useState("");
    const [showDetailView, setShowDetailView]     = useState(false);
    const itemsPerPage = 10;

    const debouncedSearch = useDebounce(search);
    const invalidRange = Boolean(dateStart && dateEnd && dateStart > dateEnd);

    const { data: response, isLoading, isError } = useQuery({
        queryKey: ["communityUsers", debouncedSearch, applied, currentPage],
        queryFn: () => userManagementService.getAllUsers("community", {
            status:     applied.status    || undefined,
            sort:       applied.sort,
            search:     debouncedSearch   || undefined,
            date_start: applied.dateStart || undefined,
            date_end:   applied.dateEnd   || undefined,
            page:       currentPage,
            page_size:  itemsPerPage,
        }),
        placeholderData: keepPreviousData,
        retry: 1,
    });

    const users      = response?.results || [];
    const totalPages = response?.total_pages || 1;
    const totalCount = response?.count || 0;
    const startIndex = (currentPage - 1) * itemsPerPage;

    const handleApply = () => {
        if (invalidRange) return;
        setApplied({ status: statusFilter, sort: sortBy, dateStart, dateEnd });
        setCurrentPage(1);
    };

    const handleReset = () => {
        setSearch("");
        setStatusFilter("");
        setSortBy("-date_joined");
        setDateStart("");
        setDateEnd("");
        setApplied(DEFAULT_APPLIED);
        setCurrentPage(1);
    };

    const handleViewUser = (user) => {
        setSelectedUserId(user.user_id);
        setSelectedUserName(displayName(user));
        setShowDetailView(true);
    };

    const handleBackToList = () => {
        setShowDetailView(false);
        setSelectedUserId(null);
        setSelectedUserName("");
    };

    if (showDetailView) {
        return (
            <div className={DS.pageWrapper}>
                <div className={DS.innerWrapper}>
                    <Breadcrumb crumbs={[
                        { label: "Accounts",  onClick: handleBackToList },
                        { label: "Community", onClick: handleBackToList },
                        { label: selectedUserName },
                    ]} />
                    <AdminCommUserDetail
                        userId={selectedUserId}
                        onBack={handleBackToList}
                    />
                </div>
            </div>
        );
    }

    return (
        <div className={DS.pageWrapper}>
            <div className={DS.innerWrapper}>

                <Breadcrumb crumbs={[
                    { label: "Accounts" },
                    { label: "Community" },
                ]} />

                {/* Header row: count badge */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h1 className="text-2xl font-bold text-brand">Community Users</h1>
                    <div className={DS.countBadge}>
                        Total Community Accounts: <span className="font-bold">{totalCount}</span>
                    </div>
                </div>

                {/* Filter card */}
                <div className="bg-white border border-line rounded-xl p-3 sm:p-4 shadow-sm">
                    <div className="grid grid-cols-2 sm:grid-cols-4
                        xl:grid-cols-[minmax(220px,1fr)_150px_150px_150px_150px_auto]
                        gap-x-2.5 gap-y-2.5 items-end">

                        {/* Search */}
                        <div className="col-span-2 sm:col-span-4 xl:col-span-1 relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-brand w-4 h-4" />
                            <input
                                type="text"
                                placeholder="Search by name, email, username, or phone..."
                                value={search}
                                onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }}
                                className={`${fieldInput} pl-9`}
                                aria-label="Search community accounts"
                            />
                        </div>

                        {/* From */}
                        <div>
                            <label className={fieldLabel}>From</label>
                            <input
                                type="date"
                                value={dateStart}
                                max={dateEnd || undefined}
                                onChange={(e) => setDateStart(e.target.value)}
                                className={fieldInput}
                            />
                        </div>

                        {/* To */}
                        <div>
                            <label className={fieldLabel}>To</label>
                            <input
                                type="date"
                                value={dateEnd}
                                min={dateStart || undefined}
                                onChange={(e) => setDateEnd(e.target.value)}
                                className={fieldInput}
                            />
                        </div>

                        {/* Status */}
                        <div>
                            <label className={fieldLabel}>Status</label>
                            <FilterSelect
                                value={statusFilter}
                                onChange={setStatusFilter}
                                options={STATUS_OPTIONS}
                                ariaLabel="Status"
                            />
                        </div>

                        {/* Sort */}
                        <div>
                            <label className={fieldLabel}>Sort By</label>
                            <FilterSelect
                                value={sortBy}
                                onChange={setSortBy}
                                options={SORT_OPTIONS}
                                ariaLabel="Sort by"
                            />
                        </div>

                        {/* Actions */}
                        <div className="col-span-2 sm:col-span-4 xl:col-span-1 flex gap-2 sm:justify-end">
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
                    <p className={DS.tableLoading}>Loading community users...</p>
                ) : isError ? (
                    <p className={DS.tableError}>Error loading community users.</p>
                ) : users.length === 0 ? (
                    <div className="border border-line rounded-2xl p-10 bg-white text-center">
                        <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-tint text-brand
                            flex items-center justify-center">
                            <SearchX className="w-7 h-7" />
                        </div>
                        <p className="text-sm font-semibold text-brand mb-1">No community users found</p>
                        <p className="text-xs text-ink-faint max-w-sm mx-auto">
                            No accounts match the selected search, status, or date range.
                            Try a different range or reset the filters.
                        </p>
                    </div>
                ) : (
                    <ResponsiveTable
                        rows={users}
                        getRowKey={(u) => u.user_id}
                        startIndex={startIndex}
                        columns={[
                            { header: "#",           cell: (_, n) => n },
                            { header: "NAME",        cell: nameCell },
                            { header: "EMAIL",       muted: true, cell: (u) => u.email },
                            { header: "DATE JOINED", muted: true, cell: (u) => formatDate(u.date_joined) },
                            { header: "STATUS",      cell: statusBadge },
                        ]}
                        action={{
                            label: "View",
                            mobileLabel: "View Details",
                            onClick: handleViewUser,
                        }}
                        card={{
                            eyebrow:  (_, n) => `#${n}`,
                            title:    nameCell,
                            badge:    statusBadge,
                            metaCols: 2,
                            meta: [
                                { label: "Date Joined", render: (u) => formatDate(u.date_joined) },
                                { label: "Email",       render: (u) => <span className="break-all">{u.email}</span> },
                            ],
                        }}
                        footer={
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
                                        <ChevronLeft className="w-5 h-5 text-brand" />
                                    </button>
                                    <button
                                        onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                                        disabled={currentPage === totalPages}
                                        className={DS.paginationBtn}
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

export default AdminCommunityUsers;