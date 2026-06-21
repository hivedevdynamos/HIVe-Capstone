import { useQuery } from "@tanstack/react-query";
import ruleBasedFeedbackService from "../../../services/admin/ruleBasedFeedbackService";

export default function ModelDetail() {
    const { data, isLoading, isError } = useQuery({
        queryKey: ["feature-variables"],
        queryFn: ruleBasedFeedbackService.getAllFeatureVariables,
    });

    if (isLoading) {
        return <p className="text-sm text-gray-500">Loading feature variables...</p>;
    }

    if (isError) {
        return <p className="text-sm text-red-500">Failed to load feature variables.</p>;
    }

    const variables = data?.results || [];

    return (
        <div className="bg-white rounded-lg shadow p-4">
            <h2 className="text-lg font-semibold mb-3">Feature Variables</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {variables.map((variable) => (
                    <div
                        key={variable.variable_id}
                        className="border rounded-md p-3 bg-gray-50"
                    >
                        <p className="text-sm font-medium text-gray-700">
                            {variable.variable_name}
                        </p>
                        <p className="text-xl font-bold text-gray-900">
                            {variable.variable_risk_weight}
                        </p>
                        <p className="text-xs text-gray-400">Risk Weight</p>
                    </div>
                ))}
            </div>
        </div>
    );
}