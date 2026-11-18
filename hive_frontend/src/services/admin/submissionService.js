import axiosClient from "../apiClient.js";

const API_ENDPOINTS = {
    // Admin
    LIST:            "/submission/list/",
    REQUEST_TYPES:   "/submission/request-types/",

    // Feedback
    FEEDBACK_SUBMIT: "/submission/feedback/submit/",
    FEEDBACK_LIST:   "/submission/feedback/list/",
    FEEDBACK_STATUS: (id) => `/submission/feedback/${id}/update-status/`,

    // Data Request
    REQUEST_SUBMIT:  "/submission/request/submit/",
    REQUEST_STATUS:  (id) => `/submission/request/${id}/update-status/`,

    // Flagged Content
    FLAG_STATUS:     (id) => `/submission/flag/${id}/update-status/`,

    // Account Appeal
    APPEAL_SUBMIT: "/submission/appeal/submit/",
    APPEAL_STATUS: (id) => `/submission/appeal/${id}/update-status/`,

    DETAIL: (kind, id) => `/submission/detail/${kind}/${id}/`,
};

const submissionService = {

    // ── Admin List ────────────────────────────────────────────────────────────

    getList: async (params = {}) => {
        try {
            const queryParams = new URLSearchParams();
            if (params.search)    queryParams.append("search",    params.search);
            if (params.type)      queryParams.append("type",      params.type);
            if (params.status)    queryParams.append("status",    params.status);
            if (params.date)      queryParams.append("date",      params.date);
            if (params.date_start) queryParams.append("date_start", params.date_start);
            if (params.date_end)   queryParams.append("date_end",   params.date_end);
            if (params.page_size) queryParams.append("page_size", params.page_size);
            if (params.page) queryParams.append("page", params.page);

            const response = await axiosClient.get(
                `${API_ENDPOINTS.LIST}?${queryParams.toString()}`
            );
            return response.data;
        } catch (error) {
            const errorMsg = error.response?.data?.error || error.message;
            console.error("Error fetching submissions list:", errorMsg);
            throw error;
        }
    },

    getRequestTypes: async () => {
        try {
            const response = await axiosClient.get(API_ENDPOINTS.REQUEST_TYPES);
            return response.data;
        } catch (error) {
            const errorMsg = error.response?.data?.error || error.message;
            console.error("Error fetching request types:", errorMsg);
            throw error;
        }
    },

    // ── Feedback ──────────────────────────────────────────────────────────────

    submitFeedback: async (payload) => {
        try {
            const response = await axiosClient.post(API_ENDPOINTS.FEEDBACK_SUBMIT, payload);
            return response.data;
        } catch (error) {
            const errorMsg = error.response?.data?.error || error.message;
            console.error("Error submitting feedback:", errorMsg);
            throw error;
        }
    },

    getPublicFeedback: async () => {
        try {
            const response = await axiosClient.get(API_ENDPOINTS.FEEDBACK_LIST);
            return response.data;
        } catch (error) {
            const errorMsg = error.response?.data?.error || error.message;
            console.error("Error fetching public feedback:", errorMsg);
            throw error;
        }
    },

    updateFeedbackStatus: async (id, newStatus) => {
        try {
            const response = await axiosClient.post(
                API_ENDPOINTS.FEEDBACK_STATUS(id),
                { status: newStatus }
            );
            return response.data;
        } catch (error) {
            const errorMsg = error.response?.data?.error || error.message;
            console.error(`Error updating feedback status ${id}:`, errorMsg);
            throw error;
        }
    },

    // ── Data Request ──────────────────────────────────────────────────────────

    submitDataRequest: async (payload) => {
        try {
            const response = await axiosClient.post(API_ENDPOINTS.REQUEST_SUBMIT, payload);
            return response.data;
        } catch (error) {
            const errorMsg = error.response?.data?.error || error.message;
            console.error("Error submitting data request:", errorMsg);
            throw error;
        }
    },

    updateDataRequestStatus: async (id, newStatus) => {
        try {
            const response = await axiosClient.post(
                API_ENDPOINTS.REQUEST_STATUS(id),
                { status: newStatus }
            );
            return response.data;
        } catch (error) {
            const errorMsg = error.response?.data?.error || error.message;
            console.error(`Error updating data request status ${id}:`, errorMsg);
            throw error;
        }
    },

    // ── Flagged Content ───────────────────────────────────────────────────────

    updateFlaggedContentStatus: async (id, newStatus, { removeContent = false } = {}) => {
        try {
            const response = await axiosClient.post(
                API_ENDPOINTS.FLAG_STATUS(id),
                { status: newStatus, remove_content: removeContent }
            );
            return response.data;
        } catch (error) {
            const errorMsg = error.response?.data?.error || error.message;
            console.error(`Error updating flagged content status ${id}:`, errorMsg);
            throw error;
        }
    },


    getDetail: async (kind, id) => {
        try {
            const response = await axiosClient.get(API_ENDPOINTS.DETAIL(kind, id));
            return response.data;
        } catch (error) {
            const errorMsg = error.response?.data?.error || error.message;
            console.error(`Error fetching ${kind} ${id}:`, errorMsg);
            throw error;
        }
    },

    submitAccountAppeal: async (payload) => {   // { email, message }
        try {
            const response = await axiosClient.post(API_ENDPOINTS.APPEAL_SUBMIT, payload);
            return response.data;
        } catch (error) {
            console.error("Error submitting appeal:", error.response?.data?.error || error.message);
            throw error;
        }
    },

    updateAppealStatus: async (id, newStatus, { reactivate = false } = {}) => {
        try {
            const response = await axiosClient.post(
                API_ENDPOINTS.APPEAL_STATUS(id),
                { status: newStatus, reactivate }
            );
            return response.data;
        } catch (error) {
            console.error(`Error updating appeal status ${id}:`, error.response?.data?.error || error.message);
            throw error;
        }
    },
};

export default submissionService;