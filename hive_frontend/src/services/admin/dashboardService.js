import axiosClient from "../apiClient.js";

const dashboardService = {
    getStats: async () => {
        try {
            const response = await axiosClient.get("/dashboard/stats/");
            return response.data;
        } catch (error) {
            const errorMsg = error.response?.data?.error || error.message;
            console.error("Error fetching dashboard stats:", errorMsg);
            throw error;
        }
    },
};

export default dashboardService;