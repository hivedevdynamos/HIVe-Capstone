import axiosClient from "../apiClient.js";

const API_ENDPOINTS = {
    GET_ALL_FEATURE_VARIABLES: "/rule_based_feedback/feature-variables/",
    EVALUATE_RULES: "/rule_based_feedback/evaluate-rules/",
};

/**
 * Service for the rule-based feedback engine.
 * - getAllFeatureVariables requires admin auth (IsAdminUser)
 * - evaluateRules is public (AllowAny), used by the game client
 */
export const ruleBasedFeedbackService = {
    /**
     * Get all active feature variables (admin only).
     * @returns {Promise<{ count: number, results: Array, success: boolean }>}
     */
    getAllFeatureVariables: async () => {
        try {
            const response = await axiosClient.get(
                API_ENDPOINTS.GET_ALL_FEATURE_VARIABLES
            );
            return response.data;
        } catch (error) {
            const errorMsg =
                error.response?.status === 403
                    ? "You do not have admin permissions to access this resource"
                    : error.response?.data?.error || error.message;
            console.error("Error fetching feature variables:", errorMsg);
            throw error;
        }
    },

    /**
     * Evaluate rule-based feedback for a game session result.
     * @param {string} riskLevel - OLR risk level ('low', 'moderate', 'high')
     * @param {Object} variableScores - Normalized feature variable scores (0.0 - 1.0)
     *   e.g. { condom_refusals: 0.72, casual_encounters: 0.65, ... }
     * @returns {Promise<{ risk_level: string, count: number, results: Array, success: boolean }>}
     */
    evaluateRules: async (riskLevel, variableScores) => {
        try {
            const response = await axiosClient.post(
                API_ENDPOINTS.EVALUATE_RULES,
                {
                    risk_level: riskLevel,
                    variable_scores: variableScores,
                }
            );
            return response.data;
        } catch (error) {
            const errorMsg =
                error.response?.data?.error || error.message;
            console.error("Error evaluating rules:", errorMsg);
            throw error;
        }
    },
};

export default ruleBasedFeedbackService;