import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import ruleBasedFeedbackService from "../../../services/admin/ruleBasedFeedbackService";

const VARIABLES = [
    "condom_refusals",
    "casual_encounters",
    "safe_risk",
    "substance_use",
    "skip_testing",
    "peer_pressure",
    "delay_help",
];

const RISK_LEVELS = ["low", "moderate", "high"];

export default function RuleBasedFeedback() {
    const [riskLevel, setRiskLevel] = useState("low");
    const [scores, setScores] = useState(
        VARIABLES.reduce((acc, name) => ({ ...acc, [name]: 0.5 }), {})
    );

    const mutation = useMutation({
        mutationFn: ({ riskLevel, scores }) =>
            ruleBasedFeedbackService.evaluateRules(riskLevel, scores),
    });

    const handleScoreChange = (name, value) => {
        setScores((prev) => ({ ...prev, [name]: parseFloat(value) }));
    };

    const handleSubmit = () => {
        mutation.mutate({ riskLevel, scores });
    };

    return (
        <div className="bg-white rounded-lg shadow p-4">
            <h2 className="text-lg font-semibold mb-3">Rule-Based Feedback Tester</h2>

            {/* Risk level selector */}
            <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                    Risk Level
                </label>
                <select
                    value={riskLevel}
                    onChange={(e) => setRiskLevel(e.target.value)}
                    className="border rounded-md px-2 py-1 text-sm"
                >
                    {RISK_LEVELS.map((level) => (
                        <option key={level} value={level}>
                            {level}
                        </option>
                    ))}
                </select>
            </div>

            {/* Variable score inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 mb-4">
                {VARIABLES.map((name) => (
                    <div key={name}>
                        <label className="block text-xs font-medium text-gray-600 mb-1">
                            {name}
                        </label>
                        <input
                            type="number"
                            min="0"
                            max="1"
                            step="0.01"
                            value={scores[name]}
                            onChange={(e) => handleScoreChange(name, e.target.value)}
                            className="border rounded-md px-2 py-1 text-sm w-full"
                        />
                    </div>
                ))}
            </div>

            <button
                onClick={handleSubmit}
                disabled={mutation.isPending}
                className="bg-blue-600 text-white text-sm font-medium px-4 py-2 rounded-md hover:bg-blue-700 disabled:opacity-50"
            >
                {mutation.isPending ? "Evaluating..." : "Evaluate Rules"}
            </button>

            {/* Error */}
            {mutation.isError && (
                <p className="text-sm text-red-500 mt-3">
                    {mutation.error?.response?.data?.error || "Failed to evaluate rules."}
                </p>
            )}

            {/* Results */}
            {mutation.isSuccess && (
                <div className="mt-4">
                    <p className="text-sm text-gray-600 mb-2">
                        Risk Level:{" "}
                        <span className="font-medium">{mutation.data.risk_level}</span> —{" "}
                        {mutation.data.count} rule(s) matched
                    </p>

                    {mutation.data.results.length === 0 ? (
                        <p className="text-sm text-gray-400">No matching rules.</p>
                    ) : (
                        <div className="space-y-3">
                            {mutation.data.results.map((rule) => (
                                <div
                                    key={rule.rule_id}
                                    className="border rounded-md p-3 bg-gray-50"
                                >
                                    <p className="text-sm font-semibold text-gray-800">
                                        {rule.rule_priority}. {rule.rule_name}
                                    </p>
                                    {rule.feedback ? (
                                        <div className="mt-2 text-sm text-gray-700 space-y-1">
                                            <p>
                                                <span className="font-medium">Cause:</span>{" "}
                                                {rule.feedback.feed_cause}
                                            </p>
                                            <p>
                                                <span className="font-medium">
                                                    Recommendation:
                                                </span>{" "}
                                                {rule.feedback.feed_reco}
                                            </p>
                                        </div>
                                    ) : (
                                        <p className="text-sm text-gray-400 mt-1">
                                            No feedback template found for this risk level.
                                        </p>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}