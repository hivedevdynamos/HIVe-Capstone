import { formatDate } from "../../../styles/adminDesignSystem";

const FEATURE_LABELS = {
    condom_refusals:   "Condom Refusals",
    casual_encounters: "Casual Encounters",
    safe_risk:         "Inverted Safe Choice Rate (Safe Risk)",
    skip_testing:      "Skip Testing",
    substance_use:     "Substance Use",
    peer_pressure:     "Peer Pressure",
    delay_help:        "Delay Help-Seeking",
};

// Feature order must match FEATURE_ORDER in views.py
const FEATURE_ORDER = [
    'condom_refusals',
    'casual_encounters',
    'safe_risk',
    'skip_testing',
    'substance_use',
    'peer_pressure',
    'delay_help',
];

const RISK_LABELS = ['Low', 'Moderate', 'High'];

function ConfusionMatrix({ matrix }) {
    if (!matrix?.length) return null;

    return (
        <div>
            <p className="font-semibold text-[#333] mb-2">Confusion Matrix:</p>
            <div className="overflow-x-auto">
                <table className="text-xs border-collapse w-full">
                    <thead>
                        <tr>
                            <th className="p-2 text-left text-[#888]"></th>
                            {RISK_LABELS.map((label) => (
                                <th key={label} className="p-2 text-center bg-[#f3e8e8] text-[#8A1B1B] font-semibold border border-[#ead8d8]">
                                    Pred {label}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {matrix.map((row, i) => (
                            <tr key={i}>
                                <td className="p-2 bg-[#f3e8e8] text-[#8A1B1B] font-semibold border border-[#ead8d8] whitespace-nowrap">
                                    Actual {RISK_LABELS[i]}
                                </td>
                                {row.map((val, j) => (
                                    <td
                                        key={j}
                                        className={`p-2 text-center border border-[#ead8d8] font-semibold
                                            ${i === j
                                                ? 'bg-[#dcfce7] text-[#166534]'
                                                : 'bg-white text-[#333]'
                                            }`}
                                    >
                                        {val}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <p className="text-xs text-[#888] mt-1 italic">
                Diagonal (green) = correct predictions
            </p>
        </div>
    );
}

function MLModelDetail({ model, onClose }) {
    if (!model) return null;

    const features = model.ml_model_features_used_json || [];
    const metrics  = model.ml_model_confidence_metrics || {};

    // Sort features by locked order, fallback to original order
    const sortedFeatures = FEATURE_ORDER.filter((f) => features.includes(f));

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">

                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-[#ead8d8]">
                    <div className="flex items-center gap-3">
                        <h2 className="text-lg font-bold text-[#8A1B1B]">
                            Ordinal Logistic Regression Model
                        </h2>
                        <span className="bg-[#f3e8e8] text-[#8A1B1B] text-xs font-semibold px-3 py-1 rounded-full">
                            {model.ml_model_ver_no}
                        </span>
                    </div>
                    <button
                        onClick={onClose}
                        className="text-[#888] hover:text-[#333] transition text-xl leading-none"
                    >
                        ✕
                    </button>
                </div>

                {/* Body */}
                <div className="p-6 space-y-5">

                    {/* Status */}
                    <div className="flex gap-3">
                        <span className={
                            model.status === "active"
                                ? "bg-[#317C40] text-white px-3 py-1 rounded-full text-xs font-semibold"
                                : "bg-[#555] text-white px-3 py-1 rounded-full text-xs font-semibold"
                        }>
                            {model.status === "active" ? "Active" : "Inactive"}
                        </span>
                        <span className="bg-[#f3e8e8] text-[#8A1B1B] text-xs font-semibold px-3 py-1 rounded-full capitalize">
                            {model.ml_model_data_used} Data
                        </span>
                    </div>

                    {/* Input Features */}
                    <div>
                        <p className="text-xs font-bold text-[#8A1B1B] uppercase mb-3">
                            Input Features
                        </p>
                        <ul className="space-y-1">
                            {sortedFeatures.map((f) => (
                                <li key={f} className="flex items-center gap-2 text-sm text-[#333]">
                                    <span className="w-1.5 h-1.5 rounded-full bg-[#8A1B1B] flex-shrink-0" />
                                    {FEATURE_LABELS[f] || f}
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Additional Details */}
                    <div>
                        <p className="text-xs font-bold text-[#8A1B1B] uppercase mb-3">
                            Additional Details
                        </p>
                        <div className="space-y-3 text-sm text-[#555]">
                            <p>
                                <span className="font-semibold text-[#333]">Training Date:</span>{" "}
                                {formatDate(model.ml_model_trained_date)}
                            </p>
                            <p>
                                <span className="font-semibold text-[#333]">Deployed:</span>{" "}
                                {formatDate(model.ml_model_deployed_at)}
                            </p>
                            {metrics.accuracy != null && (
                                <p>
                                    <span className="font-semibold text-[#333]">Accuracy:</span>{" "}
                                    {(metrics.accuracy * 100).toFixed(2)}%
                                </p>
                            )}
                            {metrics.total_records != null && (
                                <p>
                                    <span className="font-semibold text-[#333]">Training Records:</span>{" "}
                                    {metrics.total_records.toLocaleString()}
                                </p>
                            )}
                            {metrics.label_distribution && (
                                <div>
                                    <p className="font-semibold text-[#333] mb-1">Label Distribution:</p>
                                    <div className="pl-3 space-y-0.5">
                                        <p>Low: {metrics.label_distribution.low}</p>
                                        <p>Moderate: {metrics.label_distribution.moderate}</p>
                                        <p>High: {metrics.label_distribution.high}</p>
                                    </div>
                                </div>
                            )}
                            {metrics.confusion_matrix && (
                                <ConfusionMatrix matrix={metrics.confusion_matrix} />
                            )}
                        </div>
                    </div>

                </div>
            </div>
        </div>
    );
}

export default MLModelDetail;