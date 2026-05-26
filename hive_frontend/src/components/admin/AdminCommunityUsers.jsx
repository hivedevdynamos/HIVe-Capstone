import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, ChevronLeft, ChevronRight, RotateCcw, Filter } from "lucide-react";
import AdminCommUserDetail from "./AdminCommUserDetail.jsx";
import communityUserService from "../../services/admin/communityUserService.js";

const STATUS_COLORS = {
	active: "bg-[#317C40] text-white",
	pending: "bg-[#9d5d1a] text-white",
	disabled: "bg-[#555555] text-white",
	deactivated: "bg-[#333333] text-white",
};

const STATUS_DISPLAY = {
	active: "Active",
	pending: "Pending",
	disabled: "Disabled",
	deactivated: "Deactivated",
};

// Sort options — value must match what backend expects
const SORT_OPTIONS = [
	{ value: "-date_joined", label: "Newest First" },
	{ value: "date_joined", label: "Oldest First" },
	{ value: "username", label: "Name (A-Z)" },
	{ value: "-username", label: "Name (Z-A)" },
];

function AdminCommunityUsers() {
	const [searchTerm, setSearchTerm] = useState("");
	const [statusFilter, setStatusFilter] = useState("All Status");
	const [sortBy, setSortBy] = useState("-date_joined");
	const [currentPage, setCurrentPage] = useState(1);
	const [selectedUserId, setSelectedUserId] = useState(null);
	const [isModalOpen, setIsModalOpen] = useState(false);
	const itemsPerPage = 10;

	const queryParams = {
		status: statusFilter !== "All Status" ? statusFilter : undefined,
		sort: sortBy,
	};

	const {
		data: response,
		isLoading,
		isError,
		refetch,
	} = useQuery({
		queryKey: ["communityUsers", statusFilter, sortBy, searchTerm, currentPage],
		queryFn: async () => {
			return await communityUserService.getAllCommunityUsers(queryParams);
		},
		retry: 1,
	});

	const users = response?.results || [];

	const filteredUsers = users.filter((user) => {
		const searchLower = searchTerm.toLowerCase();
		return (
			user.username.toLowerCase().includes(searchLower) ||
			user.email.toLowerCase().includes(searchLower) ||
			user.full_name.toLowerCase().includes(searchLower) ||
			user.contact_no?.toLowerCase().includes(searchLower)
		);
	});

	const startIndex = (currentPage - 1) * itemsPerPage;
	const endIndex = startIndex + itemsPerPage;
	const paginatedUsers = filteredUsers.slice(startIndex, endIndex);
	const totalPages = Math.ceil(filteredUsers.length / itemsPerPage);

	const handleReset = () => {
		setSearchTerm("");
		setStatusFilter("All Status");
		setSortBy("-date_joined");
		setCurrentPage(1);
		refetch();
	};

	const handleViewUser = (user) => {
		setSelectedUserId(user.user_id);
		setIsModalOpen(true);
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
	const selectClassName = "px-4 py-2 rounded-lg border border-[#ead8d8] bg-white text-[#333] cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#8A1B1B]";

	return (
		<>
			<div className="h-full bg-[#FFF9F9] p-4 md:p-6">
				<div className="max-w-7xl mx-auto">
					{/* Search and Filter Section */}
					<div className="mb-6 space-y-4">
						{/* Search Bar */}
						<div className="relative">
							<Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-[#8A1B1B] w-5 h-5" />
							<input
								type="text"
								placeholder="Search community accounts..."
								value={searchTerm}
								onChange={(e) => {
									setSearchTerm(e.target.value);
									setCurrentPage(1);
								}}
								className="w-full pl-10 pr-4 py-2 rounded-lg border border-[#ead8d8] bg-white text-[#333] placeholder-[#999] focus:outline-none focus:ring-2 focus:ring-[#8A1B1B]"
							/>
						</div>

						{/* Controls Row */}
						<div className="flex flex-wrap gap-3 items-center">
							<Filter className="text-[#8A1B1B] w-5 h-5" />

							{/* Total Count */}
							<div className="bg-[#f3d3d3] border border-[#ead8d8] px-4 py-2 rounded-lg">
								<span className="text-[#8A1B1B] font-semibold">
									Total Community Accounts:{" "}
									<span className="font-bold">{response?.count || 0}</span>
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
								<option value="disabled">Disabled</option>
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
								className="flex items-center gap-2 bg-[#8A1B1B] hover:bg-[#6d1515] text-white px-4 py-2 rounded-lg font-semibold transition"
							>
								<RotateCcw className="w-4 h-4" />
								Reset
							</button>
						</div>
					</div>

					{/* Table Section */}
					<div className="bg-white rounded-lg overflow-hidden shadow-md border border-[#ead8d8]">
						{isLoading ? (
							<div className="p-8 text-center">
								<p className="text-[#8A1B1B]">Loading community users...</p>
							</div>
						) : isError ? (
							<div className="p-8 text-center">
								<p className="text-red-600">Error loading community users</p>
							</div>
						) : paginatedUsers.length === 0 ? (
							<div className="p-8 text-center">
								<p className="text-[#8A1B1B]">No community users found</p>
							</div>
						) : (
							<>
								<div className="overflow-x-auto">
									<table className="w-full">
										<thead>
											<tr className="bg-[#8BEB9E] text-[#333]">
												<th className="px-4 py-3 text-left font-semibold">#</th>
												<th className="px-4 py-3 text-left font-semibold">NAME</th>
												<th className="px-4 py-3 text-left font-semibold">EMAIL</th>
												<th className="px-4 py-3 text-left font-semibold">DATE JOINED</th>
												<th className="px-4 py-3 text-left font-semibold">STATUS</th>
												<th className="px-4 py-3 text-left font-semibold">ACTIONS</th>
											</tr>
										</thead>
										<tbody>
											{paginatedUsers.map((user, index) => (
												<tr
													key={user.user_id}
													className={`border-t border-[#ead8d8] ${
														index % 2 === 0 ? "bg-[#E8F5E9]/50" : "bg-white"
													} hover:bg-[#E8F5E9]/70 transition`}
												>
													<td className="px-4 py-3 text-[#333]">{startIndex + index + 1}</td>
													{/* <td className="px-4 py-3 text-[#333]">{user.user_id}</td> */}
													<td className="px-4 py-3 text-[#333] font-medium">
														{user.full_name || user.username}
													</td>
													<td className="px-4 py-3 text-[#666]">{user.email}</td>
													<td className="px-4 py-3 text-[#666]">{formatDate(user.date_joined)}</td>
													<td className="px-4 py-3">
														<span
															className={`px-3 py-1 rounded-full text-xs font-semibold ${
																STATUS_COLORS[user.status] || "bg-gray-200 text-gray-800"
															}`}
														>
															{STATUS_DISPLAY[user.status] || user.status}
														</span>
													</td>
													<td className="px-4 py-3">
														<button
															onClick={() => handleViewUser(user)}
															className="bg-[#FF6B6B] hover:bg-[#ff5252] text-white px-3 py-1 rounded-full font-semibold text-xs transition"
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
								<div className="bg-[#FFF9F9] px-4 py-3 border-t border-[#ead8d8] flex items-center justify-between">
									<span className="text-[#666] text-sm">
										Showing {startIndex + 1}–{Math.min(endIndex, filteredUsers.length)} of{" "}
										{filteredUsers.length}
									</span>
									<div className="flex gap-2">
										<button
											onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
											disabled={currentPage === 1}
											className="p-1 rounded border border-[#ead8d8] hover:bg-[#f3d3d3] disabled:opacity-50 disabled:cursor-not-allowed transition"
										>
											<ChevronLeft className="w-5 h-5 text-[#8A1B1B]" />
										</button>
										<button
											onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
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

			<AdminCommUserDetail
				userId={selectedUserId}
				isOpen={isModalOpen}
				onClose={() => {
					setIsModalOpen(false);
					setSelectedUserId(null);
				}}
			/>
		</>
	);
}

export default AdminCommunityUsers;