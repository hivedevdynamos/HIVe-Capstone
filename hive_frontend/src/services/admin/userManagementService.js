import axiosClient from "../apiClient.js";

const API_ENDPOINTS = {
    GET_ALL_USERS: "/admin_account/users/",
    GET_USER_DETAIL: (userId) => `/admin_account/users/${userId}/`,
    DISABLE_USER: (userId) => `/admin_account/users/${userId}/disable/`,
    ENABLE_USER: (userId) => `/admin_account/users/${userId}/enable/`,
};

/**
 * Generic user management service that works for both community and clinic users.
 * Specify user_type as 'community' or 'clinic' in methods.
 */
export const userManagementService = {
    /**
     * Get all users of a specified type with optional filters, search, sorting, and pagination.
     * @param {string} userType - User type ('community' or 'clinic')
     * @param {Object} params - Query parameters
     * @param {string} [params.status]    - Filter by status (active, pending, suspended, disabled, deactivated)
     * @param {string} [params.sort]      - Sort field (full_name, date_joined) — prefix with '-' for descending
     * @param {string} [params.search]    - Search by name or email (partial match)
     * @param {number} [params.page]      - Page number (default: 1)
     * @param {number} [params.page_size] - Results per page (default: 10, max: 100)
     * @returns {Promise<{ count: number, total_pages: number, current_page: number, page_size: number, results: Array }>}
     */
    getAllUsers: async (userType = 'community', params = {}) => {
        try {
            const queryParams = new URLSearchParams();

            queryParams.append("user_type", userType);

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
            console.error(`Error fetching ${userType} users:`, errorMsg);
            throw error;
        }
    },

    /**
     * Get a specific user's details.
     * @param {number} userId - The ID of the user
     * @param {string} userType - User type ('community' or 'clinic')
     * @returns {Promise} Response with user data
     */
    getUserDetail: async (userId, userType = 'community') => {
        try {
            const queryParams = new URLSearchParams(`user_type=${userType}`);
            const response = await axiosClient.get(
                `${API_ENDPOINTS.GET_USER_DETAIL(userId)}?${queryParams.toString()}`
            );
            return response.data;
        } catch (error) {
            const errorMsg =
                error.response?.status === 403
                    ? "You do not have admin permissions to view this user"
                    : error.response?.data?.error || error.message;
            console.error(`Error fetching ${userType} user ${userId}:`, errorMsg);
            throw error;
        }
    },

    /**
     * Disable a user.
     * @param {number} userId - The ID of the user to disable
     * @param {string} userType - User type ('community' or 'clinic')
     * @returns {Promise} Response with updated user data
     */
    disableUser: async (userId, userType = 'community') => {
        try {
            const queryParams = new URLSearchParams(`user_type=${userType}`);
            const response = await axiosClient.post(
                `${API_ENDPOINTS.DISABLE_USER(userId)}?${queryParams.toString()}`
            );
            return response.data;
        } catch (error) {
            const errorMsg =
                error.response?.status === 403
                    ? "You do not have admin permissions to disable users"
                    : error.response?.data?.error || error.message;
            console.error(`Error disabling ${userType} user ${userId}:`, errorMsg);
            throw error;
        }
    },

    /**
     * Enable a disabled user.
     * @param {number} userId - The ID of the user to enable
     * @param {string} userType - User type ('community' or 'clinic')
     * @returns {Promise} Response with updated user data
     */
    enableUser: async (userId, userType = 'community') => {
        try {
            const queryParams = new URLSearchParams(`user_type=${userType}`);
            const response = await axiosClient.post(
                `${API_ENDPOINTS.ENABLE_USER(userId)}?${queryParams.toString()}`
            );
            return response.data;
        } catch (error) {
            const errorMsg =
                error.response?.status === 403
                    ? "You do not have admin permissions to enable users"
                    : error.response?.data?.error || error.message;
            console.error(`Error enabling ${userType} user ${userId}:`, errorMsg);
            throw error;
        }
    },
};

export default userManagementService;
