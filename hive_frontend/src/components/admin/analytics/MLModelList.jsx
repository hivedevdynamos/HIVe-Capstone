import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, ChevronLeft, ChevronRight, Filter, RotateCcw } from "lucide-react";
import { DS, formatDate } from "../../../styles/adminDesignSystem";
import analyticsService from "../../../services/admin/analyticsReportsService";
import MLModelDetail from "./MLModelDetail";

const STATUS_BADGE = {
    active: "bg-[#317C40] text-white px-3 py-1 rounded-full text-xs font-semibold",
    inactive: "bg-[#555] text-white px-3 py-1 rounded-full text-xs font-semibold",
};

function MLModelList({ onBack }) {
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [selectedModel, setSelectedModel] = useState(null);
    const itemsPerPage = 10;

    const { data: response, isLoading, isError } = useQuery({
        queryKey: ["mlModels", search, statusFilter, currentPage],
        queryFn: () => analyticsService.getAllMlModels({
            search: search || undefined,
            status: statusFilter || undefined,
            page: currentPage,
            pageSize: itemsPerPage,
        }),
        retry: 1,
    });

    const models = response?.results || [];
    const totalPages = response?.total_pages || 1;
    const totalCount = response?.count || 0;
    const startIndex = (currentPage - 1) * itemsPerPage;

    const handleReset = () => {
        setSearch(""); setStatusFilter(""); setCurrentPage(1);
    };

    return (
        <>
            <div className="space-y-4">

                {/* Header */}
                <div className="flex items-center justify-between">
                    <h1 className="text-2xl font-bold text-[#8A1B1B]">AI Model Versions</h1>
                    {/* <button onClick={onBack} className={DS.btnOutline}>← Back</button> */}
                </div>

                {/* Search + Filters */}
                <div className="flex gap-3 items-center">
                    <div className={`${DS.searchWrapper} flex-1`}>
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8A1B1B] w-5 h-5" />
                        <input
                            type="text"
                            placeholder="Search by version..."
                            value={search}
                            onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }}
                            className={DS.searchInput}
                        />
                    </div>
                </div>

                <div className={DS.filterRow}>
                    <Filter className={DS.filterIcon} />
                    <select
                        value={statusFilter}
                        onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
                        className={DS.selectInput}
                    >
                        <option value="">All Status</option>
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                    </select>
                    <button onClick={handleReset} className={DS.btnReset}>
                        <RotateCcw className="w-4 h-4" /> Reset
                    </button>
                    <div className={`${DS.countBadge} ml-auto`}>
                        Total Models: <span className="font-bold">{totalCount}</span>
                    </div>
                </div>

                {/* Table */}
                <div className={DS.tableWrapper}>
                    {isLoading ? (
                        <p className={DS.tableLoading}>Loading models...</p>
                    ) : isError ? (
                        <p className={DS.tableError}>Error loading models.</p>
                    ) : models.length === 0 ? (
                        <p className={DS.tableEmpty}>No models found.</p>
                    ) : (
                        <>
                            <div className={DS.tableScroll}>
                                <table className={DS.table}>
                                    <thead>
                                        <tr className={DS.tableHeadRow}>
                                            {["ID", "NAME", "VERSION", "DATA USED", "DEPLOYED DATE", "STATUS", "ACTIONS"].map((h) => (
                                                <th key={h} className={DS.tableHeadCell}>{h}</th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {models.map((model, index) => (
                                            <tr
                                                key={model.ml_model_id}
                                                className={index % 2 === 0 ? DS.tableRowEven : DS.tableRowOdd}
                                            >
                                                <td className={DS.tableCell}>{startIndex + index + 1}</td>
                                                <td className={DS.tableCell}>Ordinal Logistic Regression</td>
                                                <td className={DS.tableCell}>{model.ml_model_ver_no}</td>
                                                <td className={DS.tableCellMuted}>
                                                    <span className="capitalize">{model.ml_model_data_used}</span>
                                                </td>
                                                <td className={DS.tableCellMuted}>
                                                    {formatDate(model.ml_model_deployed_at)}
                                                </td>
                                                <td className={DS.tableCell}>
                                                    <span className={STATUS_BADGE[model.status] || STATUS_BADGE.inactive}>
                                                        {model.status === "active" ? "Active" : "Inactive"}
                                                    </span>
                                                </td>
                                                <td className={DS.tableCell}>
                                                    <button
                                                        onClick={() => setSelectedModel(model)}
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

                            {/* Pagination */}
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
                                        disabled={currentPage === totalPages}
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

            {/* Model Detail Modal */}
            {selectedModel && (
                <MLModelDetail
                    model={selectedModel}
                    onClose={() => setSelectedModel(null)}
                />
            )}
        </>
    );
}

export default MLModelList;