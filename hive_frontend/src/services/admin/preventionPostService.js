import axiosClient from "../apiClient.js";

// All prevention routes live under the same /official_posts/ prefix (see urls.py)
const API_ENDPOINTS = {
    LIST: "/official_posts/prevention/list/",
    CREATE: "/official_posts/prevention/create/",
    UPDATE: (id) => `/official_posts/prevention/${id}/update/`,
    UPDATE_LINES: (id) => `/official_posts/prevention/${id}/update-lines/`,
    TOGGLE_STATUS: (id) => `/official_posts/prevention/${id}/toggle-status/`,

    SECTIONS: "/official_posts/prevention/sections/",
    SECTION_CREATE: "/official_posts/prevention/sections/create/",
    SECTION_UPDATE: (id) => `/official_posts/prevention/sections/${id}/update/`,
    SECTION_TOGGLE: (id) =>
        `/official_posts/prevention/sections/${id}/toggle-status/`,
};

const preventionPostService = {

    /* ------------------------------ POSTS ------------------------------ */

    getList: async () => {
        const response = await axiosClient.get(API_ENDPOINTS.LIST);
        return response.data;
    },

    createPost: async (postData) => {
        const response = await axiosClient.post(API_ENDPOINTS.CREATE, postData);
        return response.data;
    },

    updatePost: async (id, postData) => {
        const response = await axiosClient.patch(
            API_ENDPOINTS.UPDATE(id),
            postData
        );
        return response.data;
    },

    updateLines: async (id, lines) => {
        const response = await axiosClient.post(
            API_ENDPOINTS.UPDATE_LINES(id),
            { lines }
        );
        return response.data;
    },

    toggleStatus: async (id) => {
        const response = await axiosClient.post(API_ENDPOINTS.TOGGLE_STATUS(id));
        return response.data;
    },

    /* ---------------------------- SECTIONS ----------------------------- */

    getSections: async () => {
        const response = await axiosClient.get(API_ENDPOINTS.SECTIONS);
        return response.data;
    },

    createSection: async (name) => {
        const response = await axiosClient.post(API_ENDPOINTS.SECTION_CREATE, {
            prevsection_name: name,
        });
        return response.data;
    },

    updateSection: async (id, name) => {
        const response = await axiosClient.patch(
            API_ENDPOINTS.SECTION_UPDATE(id),
            { prevsection_name: name }
        );
        return response.data;
    },

    toggleSectionStatus: async (id) => {
        const response = await axiosClient.post(API_ENDPOINTS.SECTION_TOGGLE(id));
        return response.data;
    },
};

export default preventionPostService;
