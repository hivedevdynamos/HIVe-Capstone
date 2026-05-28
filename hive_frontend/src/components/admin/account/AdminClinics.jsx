import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, ChevronLeft, ChevronRight, RotateCcw, Filter } from "lucide-react";
import AdminClinicDetail from "../AdminClinicDetail.jsx";
import userManagementService from "../../../services/admin/userManagementService.js";

const STATUS_COLORS = {
    active: "bg-[#2d5016] text-white",
    pending: "bg-[#9d5d1a] text-white",
    deactivated: "bg-[#333333] text-white",
};

const STATUS_DISPLAY = {
    active: "Active",
    pending: "Pending Approval",
    deactivated: "Deactivated",
};

// Sort options — value must match what backend expects
const SORT_OPTIONS = [
    { value: "-clinic_created_at", label: "Newest First" },
    { value: "clinic_created_at", label: "Oldest First" },
    { value: "clinic_name", label: "Name (A-Z)" },
    { value: "-clinic_name", label: "Name (Z-A)" },
];

function AdminClinics() {
    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState("All Status");
    const [sortBy, setSortBy] = useState("-clinic_created_at");
    const [currentPage, setCurrentPage] = useState(1);
    const [selectedClinicId, setSelectedClinicId] = useState(null);
    const [showDetailView, setShowDetailView] = useState(false);
    const itemsPerPage = 10;

    const queryParams = {
        status: statusFilter !== "All Status" ? statusFilter : undefined,
        sort: sortBy,
        search: searchTerm,
        page: currentPage,
        page_size: itemsPerPage,
    };

    const {
        data: response,
        isLoading,
        isError,
        refetch,
    } = useQuery({
        queryKey: ["clinics", statusFilter, sortBy, searchTerm, currentPage],
        queryFn: async () => {
            return await userManagementService.getAllClinics(queryParams);
        },
        retry: 1,
    });

    const paginatedClinics = response?.results || [];
    const totalPages = response?.total_pages || 1;
    const totalCount = response?.count || 0;
    const startIndex = (currentPage - 1) * itemsPerPage;

    const handleReset = () => {
        setSearchTerm("");
        setStatusFilter("All Status");
        setSortBy("-clinic_created_at");
        setCurrentPage(1);
        refetch();
    };

    const handleViewClinic = (clinic) => {
        setSelectedClinicId(clinic.clinic_id);
        setShowDetailView(true);
    };

    const handleBackToList = () => {
        setShowDetailView(false);
        setSelectedClinicId(null);
        refetch();
    };

    const formatDate = (dateString) => {
        if (!dateString) return "-";
        return new Date(dateString).toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
        });
    };

    // Shared select className to avoid repetition
    const selectClassName = "px-4 py-2 rounded-lg border border-[#dae8dd] bg-white text-[#333] cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#2d5016]";

    // If detail view is open, render the detail component
    if (showDetailView) {
        return (
            <AdminClinicDetail
                clinicId={selectedClinicId}
                onBack={handleBackToList}
            />
        );
    }

    return (
        <>
            <div className="h-full bg-[#FFF9F9] p-4 md:p-6">
                <div className="max-w-7xl mx-auto">
                    {/* Search and Filter Section */}
                    <div className="mb-6 space-y-4">
                        {/* Search Bar */}
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-[#2d5016] w-5 h-5" />
                            <input
                                type="text"
                                placeholder="Search clinics..."
                                value={searchTerm}
                                onChange={(e) => {
                                    setSearchTerm(e.target.value);
                                    setCurrentPage(1);
                                }}
                                className="w-full pl-10 pr-4 py-2 rounded-lg border border-[#dae8dd] bg-white text-[#333] placeholder-[#999] focus:outline-none focus:ring-2 focus:ring-[#2d5016]"
                            />
                        </div>

                        {/* Controls Row */}
                        <div className="flex flex-wrap gap-3 items-center">
                            <Filter className="text-[#2d5016] w-5 h-5 mr-2" />

                            {/* Total Count */}
                            <div className="bg-[#e8f3eb] border border-[#dae8dd] px-4 py-2 rounded-lg">
                                <span className="text-[#2d5016] font-semibold">
                                    Total Clinics:{" "}
                                    <span className="font-bold">{totalCount}</span>
                                </span>
                            </div>

                            {/* Status Filter */}
                            <select
                                value={statusFilter}
                                onChange={(e) => {
                                    setStatusFilter(e.target.value);
                                    setCurrentPage(1);
                                }}
                                className={selectClassName}
                            >
                                <option>All Status</option>
                                <option value="active">Active</option>
                                <option value="pending">Pending</option>
                                <option value="deactivated">Deactivated</option>
                            </select>

                            {/* Sort Dropdown */}
                            <select
                                value={sortBy}
                                onChange={(e) => {
                                    setSortBy(e.target.value);
                                    setCurrentPage(1);
                                }}
                                className={selectClassName}
                            >
                                {SORT_OPTIONS.map((option) => (
                                    <option key={option.value} value={option.value}>
                                        {option.label}
                                    </option>
                                ))}
                            </select>

                            {/* Reset Button */}
                            <button
                                onClick={handleReset}
                                className="flex items-center gap-2 bg-[#2d5016] hover:bg-[#1f3510] text-white px-4 py-2 rounded-lg font-semibold transition"
                            >
                                <RotateCcw className="w-4 h-4" />
                                Reset
                            </button>
                        </div>
                    </div>

                    {/* Table Section */}
                    <div className="bg-white rounded-lg overflow-hidden shadow-md border border-[#dae8dd]">
                        {isLoading ? (
                            <div className="p-8 text-center">
                                <p className="text-[#2d5016]">Loading clinics...</p>
                            </div>
                        ) : isError ? (
                            <div className="p-8 text-center">
                                <p className="text-red-600">Error loading clinics</p>
                            </div>
                        ) : paginatedClinics.length === 0 ? (
                            <div className="p-8 text-center">
                                <p className="text-[#2d5016]">No clinics found</p>
                            </div>
                        ) : (
                            <>
                                <div className="overflow-x-auto">
                                    <table className="w-full">
                                        <thead>
                                            <tr className="bg-[#8BEB9E] text-[#333]">
                                                <th className="px-4 py-3 text-left font-semibold">#</th>
                                                <th className="px-4 py-3 text-left font-semibold">CLINIC NAME</th>
                                                <th className="px-4 py-3 text-left font-semibold">OWNER</th>
                                                <th className="px-4 py-3 text-left font-semibold">CONTACT</th>
                                                <th className="px-4 py-3 text-left font-semibold">CREATED DATE</th>
                                                <th className="px-4 py-3 text-left font-semibold">STATUS</th>
                                                <th className="px-4 py-3 text-left font-semibold">ACTIONS</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {paginatedClinics.map((clinic, index) => (
                                                <tr
                                                    key={clinic.clinic_id}
                                                    className={`border-t border-[#dae8dd] ${index % 2 === 0 ? "bg-[#E8F5E9]/50" : "bg-white"
                                                        } hover:bg-[#E8F5E9]/70 transition`}
                                                >
                                                    <td className="px-4 py-3 text-[#333]">{startIndex + index + 1}</td>
                                                    <td className="px-4 py-3 text-[#333] font-medium">
                                                        {clinic.clinic_name}
                                                    </td>
                                                    <td className="px-4 py-3 text-[#333]">
                                                        {clinic.user_name || "-"}
                                                    </td>
                                                    <td className="px-4 py-3 text-[#666]">{clinic.clinic_contact_info || "-"}</td>
                                                    <td className="px-4 py-3 text-[#666]">{formatDate(clinic.clinic_created_at)}</td>
                                                    <td className="px-4 py-3">
                                                        <span
                                                            className={`px-3 py-1 rounded-full text-xs font-semibold ${STATUS_COLORS[clinic.clinic_status] || "bg-gray-200 text-gray-800"
                                                                }`}
                                                        >
                                                            {STATUS_DISPLAY[clinic.clinic_status] || clinic.clinic_status}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <button
                                                            onClick={() => handleViewClinic(clinic)}
                                                            className="bg-[#2d5016] hover:bg-[#1f3510] text-white px-3 py-1 rounded-full font-semibold text-xs transition"
                                                        >
                                                            View
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>

                                {/* Pagination */}
                                <div className="bg-[#FFF9F9] px-4 py-3 border-t border-[#dae8dd] flex items-center justify-between">
                                    <span className="text-[#666] text-sm">
                                        Showing {startIndex + 1}–{Math.min(startIndex + itemsPerPage, totalCount)} of{" "}
                                        {totalCount}
                                    </span>
                                    <div className="flex gap-2">
                                        <button
                                            onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                                            disabled={currentPage === 1}
                                            className="p-1 rounded border border-[#dae8dd] hover:bg-[#e8f3eb] disabled:opacity-50 disabled:cursor-not-allowed transition"
                                        >
                                            <ChevronLeft className="w-5 h-5 text-[#2d5016]" />
                                        </button>
                                        <button
                                            onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                                            disabled={currentPage === totalPages || totalPages === 0}
                                            className="p-1 rounded border border-[#dae8dd] hover:bg-[#e8f3eb] disabled:opacity-50 disabled:cursor-not-allowed transition"
                                        >
                                            <ChevronRight className="w-5 h-5 text-[#2d5016]" />
                                        </button>
                                    </div>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}

export default AdminClinics;
