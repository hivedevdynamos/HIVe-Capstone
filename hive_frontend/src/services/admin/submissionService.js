import axiosClient from "../apiClient.js";

const API_ENDPOINTS = {
    LIST: "/submission/list/",
    REQUEST_TYPES: "/submission/request-types/",

    FEEDBACK_SUBMIT: "/submission/feedback/submit/",
    FEEDBACK_STATUS: (id) =>
        `/submission/feedback/${id}/update-status/`,

    REQUEST_SUBMIT: "/submission/request/submit/",
    REQUEST_STATUS: (id) =>
        `/submission/request/${id}/update-status/`,

    FLAG_CONTENT: "/submission/flag/",
    FLAG_STATUS: (id) =>
        `/submission/flag/${id}/update-status/`,

    COMMUNITY_REPORTS: "/public_hive/admin/community-reports/",
    COMMUNITY_REPORT_STATUS: (id) =>
        `/public_hive/admin/community-reports/${id}/update-status/`,

    FEEDBACK_LIST: "/submission/feedback/list/",
};

const submissionService = {
    // ── Admin List ────────────────────────────────────────────────────────────
    getList: async (params = {}) => {
        try {
            if (params.type === "flagged") {
                const response = await axiosClient.get(
                    API_ENDPOINTS.COMMUNITY_REPORTS
                );

                const data = response.data;

                let reports = (data.reports || []).map((report) => ({
                    ...report,
                    type: "flagged",
                    id: report.id,
                    flag_id: report.id,
                    flag_status: report.status,
                    flag_created_at: report.submitted_at,
                    flag_completed_at: report.completed_at,
                    flag_content_by: report.submitted_by,
                    flag_display_name: report.submitted_by,
                    flag_count: 1,
                    flag_content_type: report.content_type,
                    flag_object_id: report.post_id,
                    reason: report.reason,
                    details: report.details,
                    post_content: report.post_content,
                    post_title: report.post_title,
                    reviewed_by: report.reviewed_by,
                }));

                if (params.search) {
                    const search = String(params.search).toLowerCase();

                    reports = reports.filter((report) =>
                        [
                            report.flag_id,
                            report.flag_content_by,
                            report.flag_content_type,
                            report.reason,
                            report.details,
                            report.post_title,
                            report.post_content,
                        ]
                            .filter((value) => value != null)
                            .some((value) =>
                                String(value).toLowerCase().includes(search)
                            )
                    );
                }

                if (params.date) {
                    reports = reports.filter((report) =>
                        String(report.flag_created_at || "").startsWith(
                            params.date
                        )
                    );
                }

                if (params.status) {
                    reports = reports.filter(
                        (report) => report.flag_status === params.status
                    );
                }

                reports.sort(
                    (a, b) =>
                        new Date(b.flag_created_at || 0) -
                        new Date(a.flag_created_at || 0)
                );

                const total = reports.length;
                const pageSize = Number(params.page_size) || 10;
                const page = Number(params.page) || 1;
                const start = (page - 1) * pageSize;

                return {
                    results: reports.slice(start, start + pageSize),
                    count: total,
                    total_pages: Math.max(
                        1,
                        Math.ceil(total / pageSize)
                    ),
                    summary: {
                        flagged: {
                            total: data.total ?? total,
                            pending: data.pending ?? 0,
                        },
                    },
                };
            }

            const queryParams = new URLSearchParams();

            if (params.search) queryParams.append("search", params.search);
            if (params.type) queryParams.append("type", params.type);
            if (params.status) queryParams.append("status", params.status);
            if (params.date) queryParams.append("date", params.date);
            if (params.page) queryParams.append("page", params.page);
            if (params.page_size) {
                queryParams.append("page_size", params.page_size);
            }

            const query = queryParams.toString();
            const url = query
                ? `${API_ENDPOINTS.LIST}?${query}`
                : API_ENDPOINTS.LIST;

            const response = await axiosClient.get(url);
            return response.data;
        } catch (error) {
            const errorMsg =
                error.response?.data?.message ||
                error.response?.data?.error ||
                error.message;

            console.error("Error fetching submissions:", errorMsg);
            throw error;
        }
    },

    getRequestTypes: async () => {
        const response = await axiosClient.get(
            API_ENDPOINTS.REQUEST_TYPES
        );
        return response.data;
    },

    submitFeedback: async (payload) => {
        const response = await axiosClient.post(
            API_ENDPOINTS.FEEDBACK_SUBMIT,
            payload
        );
        return response.data;
    },

    updateFeedbackStatus: async (id, newStatus) => {
        const response = await axiosClient.post(
            API_ENDPOINTS.FEEDBACK_STATUS(id),
            { status: newStatus }
        );
        return response.data;
    },

    submitDataRequest: async (payload) => {
        const response = await axiosClient.post(
            API_ENDPOINTS.REQUEST_SUBMIT,
            payload
        );
        return response.data;
    },

    updateDataRequestStatus: async (id, newStatus) => {
        const response = await axiosClient.post(
            API_ENDPOINTS.REQUEST_STATUS(id),
            { status: newStatus }
        );
        return response.data;
    },

    flagContent: async (payload) => {
        const response = await axiosClient.post(
            API_ENDPOINTS.FLAG_CONTENT,
            payload
        );
        return response.data;
    },

    updateFlaggedContentStatus: async (id, newStatus) => {
        const response = await axiosClient.post(
            API_ENDPOINTS.FLAG_STATUS(id),
            { status: newStatus }
        );
        return response.data;
    },

    updateCommunityReportStatus: async (id, newStatus) => {
        const response = await axiosClient.post(
            API_ENDPOINTS.COMMUNITY_REPORT_STATUS(id),
            { status: newStatus }
        );
        return response.data;
    },

    getPublicFeedback: async () => {
    const response = await axiosClient.get(API_ENDPOINTS.FEEDBACK_LIST);
    return response.data;
    },
};

export default submissionService;