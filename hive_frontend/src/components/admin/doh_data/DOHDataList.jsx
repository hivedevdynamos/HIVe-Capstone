import { useState, useEffect } from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { Search, ChevronLeft, ChevronRight, RotateCcw, Plus } from "lucide-react";
import { DS, formatDate } from "../../../styles/adminDesignSystem.js";
import dohDataService from "../../../services/admin/dohDataService.js";
import useNotifDeepLink from "../../../utils/useNotifDeepLink.js";
import DOHDataTypeModal from "./DOHDataTypeModal.jsx";
import DOHDataForm from "./DOHDataForm.jsx";
import DOHDataView from "./DOHDataView.jsx";
import Breadcrumb from "../shared/Breadcrumb.jsx";
import FilterSelect from "../shared/FilterSelect.jsx";
import ResponsiveTable from "../shared/ResponsiveTable.jsx";

// ── Constants ─────────────────────────────────────────────────────────────────

const STATUS_DISPLAY = {
    active:   "Active",
    archived: "Archived",
};

const DOH_STATUS_BADGE = {
    active:   "bg-[#317C40] text-white px-3 py-1 rounded-full text-xs font-semibold",
    archived: "bg-[#555555] text-white px-3 py-1 rounded-full text-xs font-semibold",
};

const TYPE_BADGE = {
    province:  "inline-flex items-center bg-[#dbeafe] text-[#1e40af] px-2 py-1 rounded-full text-xs font-semibold",
    age_group: "inline-flex items-center bg-[#f3e8ff] text-[#6b21a8] px-2 py-1 rounded-full text-xs font-semibold",
};

const STATUS_OPTIONS = [
    { value: "",         label: "All Status" },
    { value: "active",   label: "Active" },
    { value: "archived", label: "Archived" },
];

const fieldLabel =
    "block text-[10px] font-semibold uppercase tracking-wide text-ink-muted mb-1";
const fieldInput =
    "w-full h-10 px-3 rounded-lg border border-line bg-white text-sm text-ink " +
    "focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand transition";

// ── Normalizer ────────────────────────────────────────────────────────────────

function normalizeDataset(dataset) {
    return {
        ...dataset,
        title:     dataset.case_prov_title      || dataset.case_ag_title,
        startDate: dataset.case_prov_start_date || dataset.case_ag_start_date,
        endDate:   dataset.case_prov_end_date   || dataset.case_ag_end_date,
        createdAt: dataset.case_prov_created_at || dataset.case_ag_created_at,
        status:    dataset.case_prov_status     || dataset.case_ag_status,
    };
}

function useDebounce(value, delay = 400) {
    const [debounced, setDebounced] = useState(value);
    useEffect(() => {
        const t = setTimeout(() => setDebounced(value), delay);
        return () => clearTimeout(t);
    }, [value, delay]);
    return debounced;
}

// ── Component ─────────────────────────────────────────────────────────────────

function DOHDataList() {
    const [searchTerm, setSearchTerm]     = useState("");
    const [statusFilter, setStatusFilter] = useState("");   // draft
    const [dateStart, setDateStart]       = useState("");   // draft
    const [dateEnd, setDateEnd]           = useState("");   // draft
    const [applied, setApplied]           = useState({ status: "", dateStart: "", dateEnd: "" });
    const [currentPage, setCurrentPage]         = useState(1);
    const [showTypeModal, setShowTypeModal]     = useState(false);
    const [view, setView]                       = useState("list"); // "list" | "add" | "edit" | "view"
    const [selectedDataset, setSelectedDataset] = useState(null);
    const [selectedType, setSelectedType]       = useState(null); // "province" | "age_group"
    const [deepLinkError, setDeepLinkError] = useState("");
    const itemsPerPage = 10;
    const debouncedSearch = useDebounce(searchTerm); 
    const invalidRange = Boolean(dateStart && dateEnd && dateStart > dateEnd);

    const { data: response, isLoading, isError, refetch } = useQuery({
        queryKey: ["dohDataList", debouncedSearch, applied, currentPage],
        queryFn: () => dohDataService.getList({
            search:     debouncedSearch   || undefined,
            status:     applied.status    || undefined,
            date_start: applied.dateStart || undefined,
            date_end:   applied.dateEnd   || undefined,
            page:       currentPage,
            page_size:  itemsPerPage,
        }),
        placeholderData: keepPreviousData,
        retry: 1,
    });

    // Normalize raw results into unified shape
    const datasets   = (response?.results || []).map(normalizeDataset);
    const totalPages = response?.total_pages || 1;
    const totalCount = response?.count       || 0;
    const startIndex = (currentPage - 1) * itemsPerPage;

    // ── Handlers ──────────────────────────────────────────────────────────────

    const handleApply = () => {
        if (invalidRange) return;
        setApplied({ status: statusFilter, dateStart, dateEnd });
        setCurrentPage(1);
    };

    const handleReset = () => {
        setSearchTerm("");
        setStatusFilter("");
        setDateStart("");
        setDateEnd("");
        setApplied({ status: "", dateStart: "", dateEnd: "" });
        setCurrentPage(1);
    };

    const handleTypeSelected = (type) => {
        setSelectedType(type);
        setSelectedDataset(null);
        setShowTypeModal(false);
        setView("add");
    };

    const handleViewDataset = (dataset) => {
        setSelectedDataset(dataset);
        setSelectedType(dataset.type);
        setView("view");
    };

    const handleEditDataset = (dataset) => {
        setSelectedDataset(dataset);
        setSelectedType(dataset.type);
        setView("edit");
    };

    const handleReactivateDataset = async () => {
        try {
            if (selectedType === "province") {
                await dohDataService.reactivateProvinceData(selectedDataset.case_prov_id);
            } else {
                await dohDataService.reactivateAgeGroupData(selectedDataset.case_ag_id);
            }
            handleBackToList();
        } catch (err) {
            console.error("Failed to reactivate dataset:", err);
        }
    };

    const handleBackToList = () => {
        setView("list");
        setSelectedDataset(null);
        setSelectedType(null);
        refetch();
    };

    // /admin/data?id=3&kind=province  |  /admin/data?id=2&kind=age_group
    useNotifDeepLink(async ({ id, kind }) => {
        if (!id || !["province", "age_group"].includes(kind)) return;
        setDeepLinkError("");
        try {
            const res = kind === "province"
                ? await dohDataService.getProvinceDetail(id)
                : await dohDataService.getAgeGroupDetail(id);

            // The detail endpoint has no `type` field (only the list adds it), and
            // handleEditDataset reads dataset.type, so attach it here.
            setSelectedDataset(normalizeDataset({ ...res.data, type: kind }));
            setSelectedType(kind);
            setView("view");
        } catch {
            setDeepLinkError("That dataset no longer exists or could not be loaded.");
        }
    });

    // ── Add View ──────────────────────────────────────────────────────────────
    if (view === "add") {
        return (
            <div className={DS.pageWrapper}>
                <div className={DS.innerWrapper}>
                    <Breadcrumb crumbs={[
                        { label: "DOH Data", onClick: handleBackToList },
                        { label: "Add Data" },
                    ]} />
                    <DOHDataForm
                        type={selectedType}
                        onBack={handleBackToList}
                        onSuccess={handleBackToList}
                    />
                </div>
            </div>
        );
    }

    // ── Edit View ─────────────────────────────────────────────────────────────
    if (view === "edit") {
        return (
            <div className={DS.pageWrapper}>
                <div className={DS.innerWrapper}>
                    <Breadcrumb crumbs={[
                        { label: "DOH Data",                onClick: handleBackToList },
                        { label: selectedDataset?.title || "Edit Data" },
                    ]} />
                    <DOHDataForm
                        type={selectedType}
                        dataset={selectedDataset}
                        onBack={handleBackToList}
                        onSuccess={handleBackToList}
                    />
                </div>
            </div>
        );
    }

    // ── View/Chart View ───────────────────────────────────────────────────────
    if (view === "view") {
        return (
            <div className={DS.pageWrapper}>
                <div className={DS.innerWrapper}>
                    <Breadcrumb crumbs={[
                        { label: "DOH Data",                onClick: handleBackToList },
                        { label: selectedDataset?.title || "View Data" },
                    ]} />
                    <DOHDataView
                        dataset={selectedDataset}
                        type={selectedType}
                        onBack={handleBackToList}
                        onEdit={() => handleEditDataset(selectedDataset)}
                        onReactivate={handleReactivateDataset}
                    />
                </div>
            </div>
        );
    }

    const statusBadge = (d) => (
                        <span className={DOH_STATUS_BADGE[d.status] || DOH_STATUS_BADGE.archived}>
                            {STATUS_DISPLAY[d.status] || d.status}
                        </span>
                    );

    const typeBadge = (d) => (
        <span className={TYPE_BADGE[d.type]}>
            {d.type === "province" ? "Province" : "Age Group"}
        </span>
    );

    // ── List View ─────────────────────────────────────────────────────────────
    return (
        <div className={DS.pageWrapper}>
            <div className={DS.innerWrapper}>

                {/* <Breadcrumb crumbs={[
                    { label: "DOH Data" },
                ]} /> */}

                {/* Header: count + Add */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className={DS.countBadge}>
                        Total Datasets: <span className="font-bold">{totalCount}</span>
                    </div>
                    <button onClick={() => setShowTypeModal(true)} className={DS.btnPrimary}>
                        <Plus className="w-4 h-4" /> Add Dataset
                    </button>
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
                                placeholder="Search public data..."
                                value={searchTerm}
                                onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                                className={`${fieldInput} pl-9`}
                                aria-label="Search public data"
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
                        <div className="col-span-2 sm:col-span-1">
                            <label className={fieldLabel}>Status</label>
                            <FilterSelect
                                value={statusFilter}
                                onChange={setStatusFilter}
                                options={STATUS_OPTIONS}
                                ariaLabel="Status"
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

                {/* Table */}
                {isLoading ? (
                    <p className={DS.tableLoading}>Loading datasets...</p>
                ) : isError ? (
                    <p className={DS.tableError}>Error loading datasets.</p>
                ) : datasets.length === 0 ? (
                    <div className="border border-[#ead8d8] rounded-xl p-10 bg-white text-center">
                        <p className="text-sm font-semibold text-[#8A1B1B] mb-1">No datasets found</p>
                        <p className="text-xs text-[#999]">
                            No datasets match the selected search, status, or date range.
                            Try a different range or reset the filters.
                        </p>
                    </div>
                ) : (
                    <ResponsiveTable
                        rows={datasets}
                        getRowKey={(d) => `${d.type}-${d.case_prov_id ?? d.case_ag_id}`}
                        startIndex={startIndex}
                        columns={[
                            { header: "ID", cell: (_, n) => n },
                            {
                                header: "TYPE",
                                cell: (d) => (
                                    <div className="space-y-1">
                                        <p className="font-medium">{d.title}</p>
                                        {typeBadge(d)}
                                    </div>
                                ),
                            },
                            { header: "REGION",     muted: true, cell: () => "Region 7" },
                            { header: "START DATE", muted: true, cell: (d) => formatDate(d.startDate) },
                            { header: "END DATE",   muted: true, cell: (d) => formatDate(d.endDate) },
                            { header: "DATE ADDED", muted: true, cell: (d) => formatDate(d.createdAt) },
                            { header: "STATUS",     cell: statusBadge },
                        ]}
                        action={{ label: "View", mobileLabel: "View Details", onClick: handleViewDataset }}
                        card={{
                            eyebrow:  (_, n) => `#${n}`,
                            title:    (d) => d.title,
                            subtitle: typeBadge,
                            badge:    statusBadge,
                            metaCols: 2,
                            meta: [
                                { label: "Region",     render: () => "Region 7" },
                                { label: "Start",      render: (d) => formatDate(d.startDate) },
                                { label: "End",        render: (d) => formatDate(d.endDate) },
                                { label: "Date Added", render: (d) => formatDate(d.createdAt) },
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
                        }
                    />
                    
                )}
            </div>

            {/* Type Picker Modal */}
            <DOHDataTypeModal
                isOpen={showTypeModal}
                onClose={() => setShowTypeModal(false)}
                onSelect={handleTypeSelected}
            />
        </div>
    );
}

export default DOHDataList;