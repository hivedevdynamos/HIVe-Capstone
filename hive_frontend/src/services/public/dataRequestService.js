import axiosClient from "../apiClient.js";

const API_ENDPOINTS = {
    CREATE: "/submission/request/submit/",
};

const dataRequestService = {
    createRequest: async (requestData) => {
        try {
            const response = await axiosClient.post(
                API_ENDPOINTS.CREATE,
                requestData
            );

            return response.data;
        } catch (error) {
            const errorMsg =
                error.response?.data?.error ||
                error.response?.data?.detail ||
                error.message;

            console.error(
                "Error submitting DOH data request:",
                errorMsg
            );

            throw error;
        }
    },
};

export default dataRequestService;