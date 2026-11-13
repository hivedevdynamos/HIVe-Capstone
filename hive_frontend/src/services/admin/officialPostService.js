
import axiosClient from "../apiClient.js";

const API_ENDPOINTS = {
    LIST: "/official_posts/list/",
    CREATE: "/official_posts/create/",

    SECTIONS_ACTIVE: "/official_posts/sections/active/",
    SECTIONS_CREATE: "/official_posts/sections/create/",

    UPDATE: (id) => `/official_posts/${id}/update/`,
    UPDATE_LINES: (id) => `/official_posts/${id}/update-lines/`,
    TOGGLE_STATUS: (id) => `/official_posts/${id}/toggle-status/`,
};

const officialPostService = {

    // GET OFFICIAL POSTS
    getList: async () => {
        try {
            const response = await axiosClient.get(
                API_ENDPOINTS.LIST
            );

            return response.data;
        } catch (error) {
            const errorMsg =
                error.response?.data?.error || error.message;

            console.error("Error fetching official posts:", errorMsg);
            throw error;
        }
    },

    // GET ACTIVE OFFICIAL POST SECTIONS
    getSections: async () => {
        try {
            const response = await axiosClient.get(
                API_ENDPOINTS.SECTIONS_ACTIVE
            );

            return response.data;
        } catch (error) {
            const errorMsg =
                error.response?.data?.error || error.message;

            console.error(
                "Error fetching official post sections:",
                errorMsg
            );

            throw error;
        }
    },

    // CREATE OFFICIAL POST SECTION
    createSection: async (sectionName) => {
        try {
            const response = await axiosClient.post(
                API_ENDPOINTS.SECTIONS_CREATE,
                {
                    offsection_name: sectionName,
                }
            );

            return response.data;
        } catch (error) {
            const errorMsg =
                error.response?.data?.error || error.message;

            console.error(
                "Error creating official post section:",
                errorMsg
            );

            throw error;
        }
    },

    // CREATE OFFICIAL POST
    createPost: async (postData) => {
        try {
            const response = await axiosClient.post(
                API_ENDPOINTS.CREATE,
                postData
            );

            return response.data;
        } catch (error) {
            const errorMsg =
                error.response?.data?.error || error.message;

            console.error("Error creating official post:", errorMsg);
            throw error;
        }
    },

    // UPDATE OFFICIAL POST
    updatePost: async (id, postData) => {
        try {
            const response = await axiosClient.patch(
                API_ENDPOINTS.UPDATE(id),
                postData
            );

            return response.data;
        } catch (error) {
            const errorMsg =
                error.response?.data?.error || error.message;

            console.error(`Error updating post ${id}:`, errorMsg);
            throw error;
        }
    },

    // UPDATE OFFICIAL POST LINES
    updateLines: async (id, lines) => {
        try {
            const response = await axiosClient.post(
                API_ENDPOINTS.UPDATE_LINES(id),
                { lines }
            );

            return response.data;
        } catch (error) {
            const errorMsg =
                error.response?.data?.error || error.message;

            console.error(
                `Error updating lines for post ${id}:`,
                errorMsg
            );

            throw error;
        }
    },

    // TOGGLE OFFICIAL POST STATUS
    toggleStatus: async (id) => {
        try {
            const response = await axiosClient.post(
                API_ENDPOINTS.TOGGLE_STATUS(id)
            );

            return response.data;
        } catch (error) {
            const errorMsg =
                error.response?.data?.error || error.message;

            console.error(
                `Error toggling post ${id}:`,
                errorMsg
            );

            throw error;
        }
    },
};

export default officialPostService;
