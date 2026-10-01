import axiosClient from "../apiClient.js";

const API_ENDPOINTS = {
  PUBLIC_AGE_GROUP_LATEST: "/doh_data/public/age-group/latest/",
};

const dohPublicService = {
  getLatestAgeGroupData: async () => {
    try {
      const response = await axiosClient.get(API_ENDPOINTS.PUBLIC_AGE_GROUP_LATEST);
      return response.data;
    } catch (error) {
      const errorMsg = error.response?.data?.error || error.message;
      console.error("Error fetching public age-group data:", errorMsg);
      throw error;
    }
  },
};

export default dohPublicService;
