import axiosClient from "../apiClient.js";

const API_ENDPOINTS = {
    // User management
    GET_ALL_USERS: "/admin_account/users/",
    GET_USER_DETAIL: (userId) => `/admin_account/users/${userId}/`,
    DISABLE_USER: (userId) => `/admin_account/users/${userId}/disable/`,
    ENABLE_USER: (userId) => `/admin_account/users/${userId}/enable/`,
    APPROVE_CLINIC_USER: (userId) => `/admin_account/users/${userId}/approve/`,
    DISAPPROVE_CLINIC_USER: (userId) => `/admin_account/users/${userId}/disapprove/`,

    // Clinic management
    GET_ALL_CLINICS: "/admin_account/clinics/",
    GET_CLINIC_DETAIL: (clinicId) => `/admin_account/clinics/${clinicId}/`,
    GET_CLINIC_PROOFS:  (clinicId) => `/admin_account/clinics/${clinicId}/proofs/`,
    // DEACTIVATE_CLINIC: (clinicId) => `/admin_account/clinics/${clinicId}/deactivate/`,
    // REACTIVATE_CLINIC: (clinicId) => `/admin_account/clinics/${clinicId}/reactivate/`,

    // Clinic updates
    APPROVE_CLINIC_UPDATE: (updateId) => `/admin_account/clinic-updates/${updateId}/approve/`,
    REJECT_CLINIC_UPDATE: (updateId) => `/admin_account/clinic-updates/${updateId}/reject/`,
    GET_CLINIC_UPDATES: (clinicId) => `/admin_account/clinics/${clinicId}/updates/`,
    GET_CLINIC_SERVICES: (clinicId) => `/admin_account/clinics/${clinicId}/services/`,

    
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

            if (params.date_start) {
                queryParams.append("date_start", params.date_start);
            }

            if (params.date_end) {
                queryParams.append("date_end", params.date_end);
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

    /**
     * Approve a pending clinic user's proof and trigger email verification.
     * Clinic user status will change from 'pending' to 'active' and email verification will be sent.
     * @param {number} userId - The ID of the clinic user to approve
     * @returns {Promise} Response with updated user data
     */
    approveClinicUser: async (userId) => {
        try {
            const queryParams = new URLSearchParams("user_type=clinic");
            const response = await axiosClient.post(
                `${API_ENDPOINTS.APPROVE_CLINIC_USER(userId)}?${queryParams.toString()}`
            );
            return response.data;
        } catch (error) {
            const errorMsg =
                error.response?.status === 403
                    ? "You do not have admin permissions to approve users"
                    : error.response?.data?.error || error.message;
            console.error(`Error approving clinic user ${userId}:`, errorMsg);
            throw error;
        }
    },

    /**
     * Disapprove a pending clinic user's proof.
     * The user and their associated clinics will be marked as 'disapproved'.
     * @param {number} userId - The ID of the clinic user to disapprove
     * @returns {Promise} Response with updated user data
     */
    disapproveClinicUser: async (userId) => {
        try {
            const queryParams = new URLSearchParams("user_type=clinic");
            const response = await axiosClient.post(
                `${API_ENDPOINTS.DISAPPROVE_CLINIC_USER(userId)}?${queryParams.toString()}`
            );
            return response.data;
        } catch (error) {
            const errorMsg =
                error.response?.status === 403
                    ? "You do not have admin permissions to disapprove users"
                    : error.response?.data?.error || error.message;
            console.error(`Error disapproving clinic user ${userId}:`, errorMsg);
            throw error;
        }
    },

    // ============================================================================
    // CLINIC MANAGEMENT METHODS
    // ============================================================================

    /**
     * Get all clinics with optional filters, search, sorting, and pagination.
     * @param {Object} params - Query parameters
     * @param {string} [params.status]    - Filter by status (pending, active, deactivated)
     * @param {string} [params.sort]      - Sort field (clinic_name, date_created) — prefix with '-' for descending
     * @param {string} [params.search]    - Search by clinic name or address (partial match)
     * @param {number} [params.page]      - Page number (default: 1)
     * @param {number} [params.page_size] - Results per page (default: 10, max: 100)
     * @returns {Promise<{ count: number, total_pages: number, current_page: number, page_size: number, results: Array }>}
     */
    getAllClinics: async (params = {}) => {
        try {
            const queryParams = new URLSearchParams();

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
                `${API_ENDPOINTS.GET_ALL_CLINICS}?${queryParams.toString()}`
            );

            return response.data;
        } catch (error) {
            const errorMsg =
                error.response?.status === 403
                    ? "You do not have admin permissions to access this resource"
                    : error.response?.data?.error || error.message;
            console.error("Error fetching clinics:", errorMsg);
            throw error;
        }
    },

    /**
     * Get a specific clinic's details.
     * @param {number} clinicId - The ID of the clinic
     * @returns {Promise} Response with clinic data
     */
    getClinicDetail: async (clinicId) => {
        try {
            const response = await axiosClient.get(
                API_ENDPOINTS.GET_CLINIC_DETAIL(clinicId)
            );
            return response.data;
        } catch (error) {
            const errorMsg =
                error.response?.status === 403
                    ? "You do not have admin permissions to view this clinic"
                    : error.response?.data?.error || error.message;
            console.error(`Error fetching clinic ${clinicId}:`, errorMsg);
            throw error;
        }
    },

    /**
     * Approve a pending clinic update.
     * @param {number} updateId - The ID of the clinic update to approve
     * @returns {Promise} Response with updated clinic update data
     */
    approveClinicUpdate: async (updateId) => {
        try {
            const response = await axiosClient.post(
                API_ENDPOINTS.APPROVE_CLINIC_UPDATE(updateId)
            );
            return response.data;
        } catch (error) {
            const errorMsg =
                error.response?.status === 403
                    ? "You do not have admin permissions to approve updates"
                    : error.response?.data?.error || error.message;
            console.error(`Error approving clinic update ${updateId}:`, errorMsg);
            throw error;
        }
    },

    /**
     * Reject a pending clinic update.
     * @param {number} updateId - The ID of the clinic update to reject
     * @returns {Promise} Response with updated clinic update data
     */
    rejectClinicUpdate: async (updateId) => {
        try {
            const response = await axiosClient.post(
                API_ENDPOINTS.REJECT_CLINIC_UPDATE(updateId)
            );
            return response.data;
        } catch (error) {
            const errorMsg =
                error.response?.status === 403
                    ? "You do not have admin permissions to reject updates"
                    : error.response?.data?.error || error.message;
            console.error(`Error rejecting clinic update ${updateId}:`, errorMsg);
            throw error;
        }
    },

    getClinicUpdates: async (clinicId, params = {}) => {
        const queryParams = new URLSearchParams();
        if (params.status && params.status !== 'all') queryParams.append('status', params.status);
        if (params.sort)      queryParams.append('sort', params.sort);
        if (params.search)    queryParams.append('search', params.search.trim());
        if (params.page)      queryParams.append('page', params.page);
        if (params.page_size) queryParams.append('page_size', params.page_size);
        const response = await axiosClient.get(
            `${API_ENDPOINTS.GET_CLINIC_UPDATES(clinicId)}?${queryParams.toString()}`
        );
        return response.data;
    },

    getClinicProofs: async (clinicId, params = {}) => {
        const queryParams = new URLSearchParams();
        if (params.page)      queryParams.append('page', params.page);
        if (params.page_size) queryParams.append('page_size', params.page_size);
        const response = await axiosClient.get(
            `${API_ENDPOINTS.GET_CLINIC_PROOFS(clinicId)}?${queryParams.toString()}`
        );
        return response.data;
    },


    getClinicServices: async (clinicId, params = {}) => {
    const queryParams = new URLSearchParams();

    if (params.page) queryParams.append("page", params.page);
    if (params.page_size) queryParams.append("page_size", params.page_size);
    if (params.status && params.status !== "all") {
        queryParams.append("status", params.status);
    }

    const response = await axiosClient.get(
        `${API_ENDPOINTS.GET_CLINIC_SERVICES(clinicId)}?${queryParams.toString()}`
    );

    return response.data;
    },

    reviewClinicService: async (serviceId, decision, rejectionReason = "") => {
        const response = await axiosClient.patch(
            "/public_hive/admin/clinic-services/",
            {
                service_id: serviceId,
                decision,
                rejection_reason: rejectionReason,
            }
        );

        return response.data;
    },

    /**
     * Deactivate and Reactivate a clinic.
     * @param {number} clinicId - The ID of the clinic to deactivate/reactivate
     * @returns {Promise} Response with updated clinic data
     */
    // deactivateClinic: async (clinicId) => {
    //     try {
    //         const response = await axiosClient.post(
    //             API_ENDPOINTS.DEACTIVATE_CLINIC(clinicId)
    //         );
    //         return response.data;
    //     } catch (error) {
    //         const errorMsg =
    //             error.response?.status === 403
    //                 ? "You do not have admin permissions to deactivate clinics"
    //                 : error.response?.data?.error || error.message;
    //         console.error(`Error deactivating clinic ${clinicId}:`, errorMsg);
    //         throw error;
    //     }
    // },

    //     reactivateClinic: async (clinicId) => {
    //     try {
    //         const response = await axiosClient.post(
    //             API_ENDPOINTS.REACTIVATE_CLINIC(clinicId)
    //         );
    //         return response.data;
    //     } catch (error) {
    //         const errorMsg =
    //             error.response?.status === 403
    //                 ? "You do not have admin permissions to reactivate clinics"
    //                 : error.response?.data?.error || error.message;
    //         console.error(`Error reactivating clinic ${clinicId}:`, errorMsg);
    //         throw error;
    //     }
    // },
};

export default userManagementService;
