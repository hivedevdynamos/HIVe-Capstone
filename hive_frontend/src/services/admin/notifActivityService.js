import axiosClient from "../apiClient.js";

const API_ENDPOINTS = {
    // Notifications
    BELL:           "/notif_activity/admin/notifications/bell/",
    ALL_NOTIFS:     "/notif_activity/admin/notifications/",
    MARK_READ:      (notifId) => `/notif_activity/admin/notifications/${notifId}/read/`,
    MARK_ALL_READ:  "/notif_activity/admin/notifications/read-all/",

    // Activity Logs
    ALL_LOGS:       "/notif_activity/admin/activity-logs/",
};

const notifActivityService = {

    getBellNotifications: async () => {
        try {
            const response = await axiosClient.get(API_ENDPOINTS.BELL);
            return response.data;
        } catch (error) {
            const errorMsg = error.response?.data?.error || error.message;
            console.error("Error fetching bell notifications:", errorMsg);
            throw error;
        }
    },

    getAllNotifications: async (params = {}) => {
        try {
            const queryParams = new URLSearchParams();
            if (params.search)    queryParams.append("search", params.search);
            if (params.type)      queryParams.append("type", params.type);
            if (params.is_read !== undefined) queryParams.append("is_read", params.is_read);
            if (params.date_start) queryParams.append("date_start", params.date_start);
            if (params.date_end)   queryParams.append("date_end", params.date_end);
            if (params.page)      queryParams.append("page", params.page);
            if (params.page_size) queryParams.append("page_size", params.page_size);

            const response = await axiosClient.get(
                `${API_ENDPOINTS.ALL_NOTIFS}?${queryParams.toString()}`
            );
            return response.data;
        } catch (error) {
            const errorMsg = error.response?.data?.error || error.message;
            console.error("Error fetching all notifications:", errorMsg);
            throw error;
        }
    },

    markNotificationRead: async (notifId) => {
        try {
            const response = await axiosClient.patch(API_ENDPOINTS.MARK_READ(notifId));
            return response.data;
        } catch (error) {
            const errorMsg = error.response?.data?.error || error.message;
            console.error(`Error marking notification ${notifId} as read:`, errorMsg);
            throw error;
        }
    },

    markAllNotificationsRead: async () => {
        try {
            const response = await axiosClient.patch(API_ENDPOINTS.MARK_ALL_READ);
            return response.data;
        } catch (error) {
            const errorMsg = error.response?.data?.error || error.message;
            console.error("Error marking all notifications as read:", errorMsg);
            throw error;
        }
    },

    getAllActivityLogs: async (params = {}) => {
        try {
            const queryParams = new URLSearchParams();
            if (params.search)     queryParams.append("search", params.search);
            if (params.action)     queryParams.append("action", params.action);
            if (params.date_start) queryParams.append("date_start", params.date_start);
            if (params.date_end)   queryParams.append("date_end", params.date_end);
            if (params.page)       queryParams.append("page", params.page);
            if (params.page_size)  queryParams.append("page_size", params.page_size);

            const response = await axiosClient.get(
                `${API_ENDPOINTS.ALL_LOGS}?${queryParams.toString()}`
            );
            return response.data;
        } catch (error) {
            const errorMsg =
                error.response?.status === 403
                    ? "You do not have admin permissions to view activity logs"
                    : error.response?.data?.error || error.message;
            console.error("Error fetching activity logs:", errorMsg);
            throw error;
        }
    },
};

export default notifActivityService;