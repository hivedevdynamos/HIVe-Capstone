import apiClient from "../apiClient.js";

const notifActivityService = {

    // ── NOTIFICATIONS ──────────────────────────────────────────────────────────

    getBellNotifications: async () => {
        const response = await apiClient.get("/api/notifications/bell/");
        return response.data;
    },

    getAllNotifications: async (params = {}) => {
        const response = await apiClient.get("/api/notifications/", { params });
        return response.data;
    },

    markNotificationRead: async (notifId) => {
        const response = await apiClient.patch(`/api/notifications/${notifId}/read/`);
        return response.data;
    },

    markAllNotificationsRead: async () => {
        const response = await apiClient.patch("/api/notifications/read-all/");
        return response.data;
    },

    // ── ACTIVITY LOGS ──────────────────────────────────────────────────────────

    getAllActivityLogs: async (params = {}) => {
        const response = await apiClient.get("/api/admin/activity-logs/", { params });
        return response.data;
    },
};

export default notifActivityService;