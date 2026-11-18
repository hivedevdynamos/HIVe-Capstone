// src/services/admin/analyticsReportsService.js

import axiosClient from "../apiClient.js";

const API_ENDPOINTS = {
    // Threads — from gameplay_data module
    THREADS:             "/gameplay_data/list_threads/",

    // Player Analytics
    THREAD_ANALYTICS:    (threadId) => `/analytics_reports/threads/${threadId}/`,
    RAW_DATA:            "/analytics_reports/raw-data/",   // new
    ML_MODELS:           "/analytics_reports/ml-models/",
    ML_MODEL_DETAIL:     (modelId)  => `/analytics_reports/ml-models/${modelId}/`,

    // Reports
    REPORTS:             "/analytics_reports/reports/",
    REPORT_DETAIL:       (reportId) => `/analytics_reports/reports/${reportId}/`,
    REPORT_EXPORT_PDF:   (reportId) => `/analytics_reports/reports/${reportId}/export-pdf/`,
    REPORT_EDIT_INSIGHT: (reportId) => `/analytics_reports/reports/${reportId}/edit-insight/`,
    REPORT_REGENERATE_INSIGHT: (reportId) => `/analytics_reports/reports/${reportId}/regenerate-insight/`,
};

const analyticsReportsService = {

    // ── Threads — from gameplay_data ──────────────────────────────────────────

    getThreads: async () => {
        try {
            const response = await axiosClient.get(API_ENDPOINTS.THREADS);
            return response.data; // plain array: [{ id, thread_name, thread_desc }, ...]
        } catch (error) {
            const errorMsg = error.response?.data?.error || error.message;
            console.error("Error fetching threads:", errorMsg);
            throw error;
        }
    },

    // ── Player Analytics — Thread Analytics ───────────────────────────────────

    getThreadAnalytics: async (threadId, params = {}) => {
        try {
            const queryParams = new URLSearchParams();
            if (params.period)    queryParams.append("period",     params.period);
            if (params.dateStart) queryParams.append("date_start", params.dateStart);
            if (params.dateEnd)   queryParams.append("date_end",   params.dateEnd);

            const response = await axiosClient.get(
                `${API_ENDPOINTS.THREAD_ANALYTICS(threadId)}?${queryParams.toString()}`
            );
            return response.data;
        } catch (error) {
            if (error.response?.status === 404) return null;  // ← add this
            const errorMsg = error.response?.data?.error || error.message;
            console.error(`Error fetching thread analytics ${threadId}:`, errorMsg);
            throw error;
        }
    },

    // ── Raw Data ─────────────────────────────────────────────────────────────

    getRawData: async (threadId, params = {}) => {
        try {
            const queryParams = new URLSearchParams();
            queryParams.append("thread_id", threadId);
            if (params.startDate) queryParams.append("start_date", params.startDate);
            if (params.endDate)   queryParams.append("end_date",   params.endDate);
            if (params.riskLevel) queryParams.append("risk_level", params.riskLevel);
            if (params.ageGroup)  queryParams.append("age_group",  params.ageGroup);
            if (params.sex)       queryParams.append("sex",        params.sex);
            if (params.location)  queryParams.append("location",   params.location);
            if (params.page)      queryParams.append("page",       params.page);

            const response = await axiosClient.get(
                `${API_ENDPOINTS.RAW_DATA}?${queryParams.toString()}`
            );
            return response.data;
        } catch (error) {
            const errorMsg = error.response?.data?.error || error.message;
            console.error(`Error fetching raw data for thread ${threadId}:`, errorMsg);
            throw error;
        }
    },

    // ── Player Analytics — ML Models ──────────────────────────────────────────

    getAllMlModels: async (params = {}) => {
        try {
            const queryParams = new URLSearchParams();
            if (params.search)    queryParams.append("search",     params.search);
            if (params.status)    queryParams.append("status",     params.status);
            if (params.dateStart) queryParams.append("date_start", params.dateStart);
            if (params.dateEnd)   queryParams.append("date_end",   params.dateEnd);
            if (params.page)      queryParams.append("page",       params.page);
            if (params.pageSize)  queryParams.append("page_size",  params.pageSize);

            const response = await axiosClient.get(
                `${API_ENDPOINTS.ML_MODELS}?${queryParams.toString()}`
            );
            return response.data;
        } catch (error) {
            const errorMsg = error.response?.data?.error || error.message;
            console.error("Error fetching ML models:", errorMsg);
            throw error;
        }
    },

    getMlModelDetail: async (modelId) => {
        try {
            const response = await axiosClient.get(API_ENDPOINTS.ML_MODEL_DETAIL(modelId));
            return response.data;
        } catch (error) {
            const errorMsg = error.response?.data?.error || error.message;
            console.error(`Error fetching ML model detail ${modelId}:`, errorMsg);
            throw error;
        }
    },

    // ── Reports ───────────────────────────────────────────────────────────────

    getAllReports: async (params = {}) => {
        try {
            const queryParams = new URLSearchParams();
            if (params.search)    queryParams.append("search",     params.search);
            if (params.period)    queryParams.append("period",     params.period);
            if (params.dateStart) queryParams.append("date_start", params.dateStart);
            if (params.dateEnd)   queryParams.append("date_end",   params.dateEnd);
            if (params.sort)      queryParams.append("sort",       params.sort);
            if (params.page)      queryParams.append("page",       params.page);
            if (params.pageSize)  queryParams.append("page_size",  params.pageSize);

            const response = await axiosClient.get(
                `${API_ENDPOINTS.REPORTS}?${queryParams.toString()}`
            );
            return response.data;
        } catch (error) {
            const errorMsg = error.response?.data?.error || error.message;
            console.error("Error fetching reports:", errorMsg);
            throw error;
        }
    },

    getReportDetail: async (reportId) => {
        try {
            const response = await axiosClient.get(API_ENDPOINTS.REPORT_DETAIL(reportId));
            return response.data;
        } catch (error) {
            const errorMsg = error.response?.data?.error || error.message;
            console.error(`Error fetching report detail ${reportId}:`, errorMsg);
            throw error;
        }
    },

    // Fetches the PDF for an on-screen preview. Returns a Blob and does not
    // trigger a download. The backend skips the export log for ?preview=1.
    previewReportPdf: async (reportId) => {
        try {
            const response = await axiosClient.get(
                `${API_ENDPOINTS.REPORT_EXPORT_PDF(reportId)}?preview=1`,
                { responseType: "blob", timeout: 120000 }
            );
            return new Blob([response.data], { type: "application/pdf" });
        } catch (error) {
            if (error.response?.data instanceof Blob) {
                try {
                    error.response.data = JSON.parse(await error.response.data.text());
                } catch { /* not JSON, keep the blob */ }
            }
            const errorMsg = error.response?.data?.error || error.message;
            console.error(`Error previewing report PDF ${reportId}:`, errorMsg);
            throw error;
        }
    },

    exportReportPdf: async (reportId) => {
        try {
            const response = await axiosClient.get(
                API_ENDPOINTS.REPORT_EXPORT_PDF(reportId),
                { responseType: "blob" }
            );

            // Read filename from Content-Disposition header
            const disposition = response.headers['content-disposition'];
            let filename = `hive_report_${reportId}.pdf`; // fallback
            if (disposition) {
                const match = disposition.match(/filename="(.+)"/);
                if (match) filename = match[1];
            }

            const url  = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement("a");
            link.href      = url;
            link.download  = filename;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);
        } catch (error) {
            if (error.response?.data instanceof Blob) {
                try {
                    error.response.data = JSON.parse(await error.response.data.text());
                } catch { /* not JSON, keep the blob */ }
            }
            const errorMsg = error.response?.data?.error || error.message;
            console.error(`Error exporting report PDF ${reportId}:`, errorMsg);
            throw error;
        }
    },

    editInsight: async (reportId, insightEditedJson) => {
        try {
            const response = await axiosClient.patch(
                API_ENDPOINTS.REPORT_EDIT_INSIGHT(reportId),
                { insight_edited_json: insightEditedJson }
            );
            return response.data;
        } catch (error) {
            const errorMsg = error.response?.data?.error || error.message;
            console.error(`Error editing insight for report ${reportId}:`, errorMsg);
            throw error;
        }
    },

    regenerateInsight: async (reportId) => {
        try {
            const response = await axiosClient.post(
                API_ENDPOINTS.REPORT_REGENERATE_INSIGHT(reportId),
                {},
                { timeout: 120000 }  // 120 seconds — Gemini calls can be slow
            );
            return response.data;
        } catch (error) {
            const errorMsg = error.response?.data?.error || error.message;
            console.error(`Error regenerating insight for report ${reportId}:`, errorMsg);
            throw error;
        }
    },
};

export default analyticsReportsService;