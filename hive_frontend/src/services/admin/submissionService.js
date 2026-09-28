import axiosClient from "../apiClient.js";

const API_ENDPOINTS = {
    // Admin
    LIST:                "/submissions/list/",
    REQUEST_TYPES:       "/submissions/request-types/",

    // Feedback
    FEEDBACK_SUBMIT:     "/submissions/feedback/submit/",
    FEEDBACK_STATUS:     (id) => `/submissions/feedback/${id}/update-status/`,

    // Data Request
    REQUEST_SUBMIT:      "/submissions/request/submit/",
    REQUEST_STATUS:      (id) => `/submissions/request/${id}/update-status/`,

    // Flagged Content
    FLAG_CONTENT:        "/submissions/flag/",
    FLAG_STATUS:         (id) => `/submissions/flag/${id}/update-status/`,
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
            if (params.page)      queryParams.append("page",      params.page);
            if (params.page_size) queryParams.append("page_size", params.page_size);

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

    flagContent: async (payload) => {
        try {
            const response = await axiosClient.post(API_ENDPOINTS.FLAG_CONTENT, payload);
            return response.data;
        } catch (error) {
            const errorMsg = error.response?.data?.error || error.message;
            console.error("Error flagging content:", errorMsg);
            throw error;
        }
    },

    updateFlaggedContentStatus: async (id, newStatus) => {
        try {
            const response = await axiosClient.post(
                API_ENDPOINTS.FLAG_STATUS(id),
                { status: newStatus }
            );
            return response.data;
        } catch (error) {
            const errorMsg = error.response?.data?.error || error.message;
            console.error(`Error updating flagged content status ${id}:`, errorMsg);
            throw error;
        }
    },
};

export default submissionService;