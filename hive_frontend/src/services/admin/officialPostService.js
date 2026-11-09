
import axiosClient from "../apiClient.js";

const API_ENDPOINTS = {
    LIST: "/official_posts/list/",
    UPDATE_LINES: (id) => `/official_posts/${id}/update-lines/`,
    TOGGLE_STATUS: (id) => `/official_posts/${id}/toggle-status/`,
};

const officialPostService = {

    getList: async () => {
        try {
            const response = await axiosClient.get(API_ENDPOINTS.LIST);
            return response.data;
        } catch (error) {
            const errorMsg = error.response?.data?.error || error.message;
            console.error("Error fetching official posts:", errorMsg);
            throw error;
        }
    },

    updateLines: async (id, lines) => {
        try {
            const response = await axiosClient.post(
                API_ENDPOINTS.UPDATE_LINES(id),
                { lines }
            );
            return response.data;
        } catch (error) {
            const errorMsg = error.response?.data?.error || error.message;
            console.error(`Error updating lines for post ${id}:`, errorMsg);
            throw error;
        }
    },

    toggleStatus: async (id) => {
        try {
            const response = await axiosClient.post(
                API_ENDPOINTS.TOGGLE_STATUS(id)
            );
            return response.data;
        } catch (error) {
            const errorMsg = error.response?.data?.error || error.message;
            console.error(`Error toggling status for post ${id}:`, errorMsg);
            throw error;
        }
    },
};

export default officialPostService;
