import axiosClient from "../apiClient.js";

const API_ENDPOINTS = {
    GET_ALL_USERS: "/admin_account/users/",
    GET_USER_DETAIL: (userId) => `/admin_account/users/${userId}/`,
    DISABLE_USER: (userId) => `/admin_account/users/${userId}/disable/`,
    ENABLE_USER: (userId) => `/admin_account/users/${userId}/enable/`,
};

export const communityUserService = {
    /**
     * Get all community users with optional filters, search, sorting, and pagination.
     * @param {Object} params - Query parameters
     * @param {string} [params.status]    - Filter by status (active, pending, suspended, disabled, deactivated)
     * @param {string} [params.sort]      - Sort field (name, date_joined) — prefix with '-' for descending
     * @param {string} [params.search]    - Search by name or email (partial match)
     * @param {number} [params.page]      - Page number (default: 1)
     * @param {number} [params.page_size] - Results per page (default: 10, max: 100)
     * @returns {Promise<{ count: number, total_pages: number, current_page: number, page_size: number, results: Array }>}
     */
    getAllCommunityUsers: async (params = {}) => {
        try {
            const queryParams = new URLSearchParams();

            queryParams.append("user_type", "community");

            if (params.status && params.status !== "all") {
                queryParams.append("status", params.status.toLowerCase());
            }

            if (params.sort) {
                queryParams.append("sort", params.sort);
            }

            if (params.search && params.search.trim() !== "") {
                queryParams.append("search", params.search.trim());
            }

            if (params.page) {
                queryParams.append("page", params.page);
            }

            if (params.page_size) {
                queryParams.append("page_size", params.page_size);
            }

            const response = await axiosClient.get(
                `${API_ENDPOINTS.GET_ALL_USERS}?${queryParams.toString()}`
            );

            return response.data;
        } catch (error) {
            const errorMsg =
                error.response?.status === 403
                    ? "You do not have admin permissions to access this resource"
                    : error.response?.data?.error || error.message;
            console.error("Error fetching community users:", errorMsg);
            throw error;
        }
    },

    /**
     * Get a specific community user's details.
     * @param {number} userId - The ID of the community user
     * @returns {Promise} Response with user data
     */
    getCommunityUserDetail: async (userId) => {
        try {
            const queryParams = new URLSearchParams("user_type=community");
            const response = await axiosClient.get(
                `${API_ENDPOINTS.GET_USER_DETAIL(userId)}?${queryParams.toString()}`
            );
            return response.data;
        } catch (error) {
            const errorMsg =
                error.response?.status === 403
                    ? "You do not have admin permissions to view this user"
                    : error.response?.data?.error || error.message;
            console.error(`Error fetching community user ${userId}:`, errorMsg);
            throw error;
        }
    },

    /**
     * Disable a community user.
     * @param {number} userId - The ID of the community user to disable
     * @returns {Promise} Response with updated user data
     */
    disableCommunityUser: async (userId) => {
        try {
            const queryParams = new URLSearchParams("user_type=community");
            const response = await axiosClient.post(
                `${API_ENDPOINTS.DISABLE_USER(userId)}?${queryParams.toString()}`
            );
            return response.data;
        } catch (error) {
            const errorMsg =
                error.response?.status === 403
                    ? "You do not have admin permissions to disable users"
                    : error.response?.data?.error || error.message;
            console.error(`Error disabling community user ${userId}:`, errorMsg);
            throw error;
        }
    },

    /**
     * Enable a disabled community user.
     * @param {number} userId - The ID of the community user to enable
     * @returns {Promise} Response with updated user data
     */
    enableCommunityUser: async (userId) => {
        try {
            const queryParams = new URLSearchParams("user_type=community");
            const response = await axiosClient.post(
                `${API_ENDPOINTS.ENABLE_USER(userId)}?${queryParams.toString()}`
            );
            return response.data;
        } catch (error) {
            const errorMsg =
                error.response?.status === 403
                    ? "You do not have admin permissions to enable users"
                    : error.response?.data?.error || error.message;
            console.error(`Error enabling community user ${userId}:`, errorMsg);
            throw error;
        }
    },
};

export default communityUserService;