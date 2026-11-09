import axiosClient from "../apiClient.js";

const API_ENDPOINTS = {
    // Combined
    LIST:              "/doh_data/list/",

    // Province
    PROVINCE_ADD:      "/doh_data/province/add/",
    PROVINCE_DETAIL:   (id) => `/doh_data/province/${id}/`,
    PROVINCE_UPDATE:   (id) => `/doh_data/province/${id}/update/`,
    PROVINCE_ARCHIVE:  (id) => `/doh_data/province/${id}/archive/`,
    PROVINCE_REACTIVATE:  (id) => `/doh_data/province/${id}/reactivate/`,

    // Age Group
    AGE_GROUP_ADD:     "/doh_data/age_group/add/",
    AGE_GROUP_DETAIL:  (id) => `/doh_data/age_group/${id}/`,
    AGE_GROUP_UPDATE:  (id) => `/doh_data/age_group/${id}/update/`,
    AGE_GROUP_ARCHIVE: (id) => `/doh_data/age_group/${id}/archive/`,
    AGE_GROUP_REACTIVATE: (id) => `/doh_data/age_group/${id}/reactivate/`,
};

const dohDataService = {

    // ── Combined List ─────────────────────────────────────────────────────────

    getList: async (params = {}) => {
        try {
            const queryParams = new URLSearchParams();
            if (params.search)    queryParams.append("search",    params.search);
            if (params.status)    queryParams.append("status",    params.status);
            if (params.date_start) queryParams.append("date_start", params.date_start);
            if (params.date_end)   queryParams.append("date_end",   params.date_end);
            if (params.page)      queryParams.append("page",      params.page);
            if (params.page_size) queryParams.append("page_size", params.page_size);

            const response = await axiosClient.get(
                `${API_ENDPOINTS.LIST}?${queryParams.toString()}`
            );
            return response.data;
        } catch (error) {
            const errorMsg = error.response?.data?.error || error.message;
            console.error("Error fetching DOH data list:", errorMsg);
            throw error;
        }
    },

    // ── Province ──────────────────────────────────────────────────────────────

    addProvinceData: async (formData) => {
        try {
            const response = await axiosClient.post(
                API_ENDPOINTS.PROVINCE_ADD,
                formData,
                { headers: { "Content-Type": "multipart/form-data" } }
            );
            return response.data;
        } catch (error) {
            const errorMsg = error.response?.data?.error || error.message;
            console.error("Error adding province data:", errorMsg);
            throw error;
        }
    },

    getProvinceDetail: async (id) => {
        try {
            const response = await axiosClient.get(API_ENDPOINTS.PROVINCE_DETAIL(id));
            return response.data;
        } catch (error) {
            const errorMsg = error.response?.data?.error || error.message;
            console.error(`Error fetching province detail ${id}:`, errorMsg);
            throw error;
        }
    },

    updateProvinceData: async (id, formData) => {
        try {
            const response = await axiosClient.put(
                API_ENDPOINTS.PROVINCE_UPDATE(id),
                formData,
                { headers: { "Content-Type": "multipart/form-data" } }
            );
            return response.data;
        } catch (error) {
            const errorMsg = error.response?.data?.error || error.message;
            console.error(`Error updating province data ${id}:`, errorMsg);
            throw error;
        }
    },

    archiveProvinceData: async (id) => {
        try {
            const response = await axiosClient.post(API_ENDPOINTS.PROVINCE_ARCHIVE(id));
            return response.data;
        } catch (error) {
            const errorMsg = error.response?.data?.error || error.message;
            console.error(`Error archiving province data ${id}:`, errorMsg);
            throw error;
        }
    },

    // ── Age Group ─────────────────────────────────────────────────────────────

    addAgeGroupData: async (formData) => {
        try {
            const response = await axiosClient.post(
                API_ENDPOINTS.AGE_GROUP_ADD,
                formData,
                { headers: { "Content-Type": "multipart/form-data" } }
            );
            return response.data;
        } catch (error) {
            const errorMsg = error.response?.data?.error || error.message;
            console.error("Error adding age group data:", errorMsg);
            throw error;
        }
    },

    getAgeGroupDetail: async (id) => {
        try {
            const response = await axiosClient.get(API_ENDPOINTS.AGE_GROUP_DETAIL(id));
            return response.data;
        } catch (error) {
            const errorMsg = error.response?.data?.error || error.message;
            console.error(`Error fetching age group detail ${id}:`, errorMsg);
            throw error;
        }
    },

    updateAgeGroupData: async (id, formData) => {
        try {
            const response = await axiosClient.put(
                API_ENDPOINTS.AGE_GROUP_UPDATE(id),
                formData,
                { headers: { "Content-Type": "multipart/form-data" } }
            );
            return response.data;
        } catch (error) {
            const errorMsg = error.response?.data?.error || error.message;
            console.error(`Error updating age group data ${id}:`, errorMsg);
            throw error;
        }
    },

    archiveAgeGroupData: async (id) => {
        try {
            const response = await axiosClient.post(API_ENDPOINTS.AGE_GROUP_ARCHIVE(id));
            return response.data;
        } catch (error) {
            const errorMsg = error.response?.data?.error || error.message;
            console.error(`Error archiving age group data ${id}:`, errorMsg);
            throw error;
        }
    },

    reactivateProvinceData: async (id) => {
        try {
            const response = await axiosClient.post(API_ENDPOINTS.PROVINCE_REACTIVATE(id));
            return response.data;
        } catch (error) {
            const errorMsg = error.response?.data?.error || error.message;
            console.error(`Error reactivating province data ${id}:`, errorMsg);
            throw error;
        }
    },

    reactivateAgeGroupData: async (id) => {
        try {
            const response = await axiosClient.post(API_ENDPOINTS.AGE_GROUP_REACTIVATE(id));
            return response.data;
        } catch (error) {
            const errorMsg = error.response?.data?.error || error.message;
            console.error(`Error reactivating age group data ${id}:`, errorMsg);
            throw error;
        }
    },
};

export default dohDataService;