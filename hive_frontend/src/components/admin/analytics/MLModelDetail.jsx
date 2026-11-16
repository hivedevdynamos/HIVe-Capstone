import { useEffect } from "react";
import { X, Target, Database, CalendarDays, Rocket, Layers } from "lucide-react";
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
    "condom_refusals",
    "casual_encounters",
    "safe_risk",
    "skip_testing",
    "substance_use",
    "peer_pressure",
    "delay_help",
];

const RISK_LABELS = ["Low", "Moderate", "High"];

const RISK_COLORS = {
    low:      "#317C40",
    moderate: "#E0A526",
    high:     "#8A1B1B",
};

// ── Small building blocks ──────────────────────────────────────────────────

function SectionTitle({ children }) {
    return (
        <div className="flex items-center gap-2 mb-3">
            <span className="w-1 h-4 rounded-full bg-brand" />
            <h3 className="text-xs font-bold text-brand uppercase tracking-widest">
                {children}
            </h3>
        </div>
    );
}

function StatCard({ icon: Icon, label, value }) {
    return (
        <div className="bg-tint/40 border border-line rounded-xl p-4">
            <div className="flex items-center gap-2 text-ink-muted mb-1.5">
                <Icon className="w-4 h-4 text-brand" />
                <span className="text-[11px] font-semibold uppercase tracking-wide">
                    {label}
                </span>
            </div>
            <p className="text-lg font-bold text-ink leading-tight">{value}</p>
        </div>
    );
}

function LabelDistribution({ dist }) {
    const items = [
        { key: "low",      label: "Low",      value: Number(dist.low) || 0 },
        { key: "moderate", label: "Moderate", value: Number(dist.moderate) || 0 },
        { key: "high",     label: "High",     value: Number(dist.high) || 0 },
    ];
    const total = items.reduce((sum, i) => sum + i.value, 0);
    const pct = (v) => (total ? (v / total) * 100 : 0);

    return (
        <div className="border border-line rounded-xl p-4">
            {/* stacked bar */}
            <div className="flex h-3 rounded-full overflow-hidden bg-[#eee]">
                {items.map((i) => (
                    <div
                        key={i.key}
                        style={{ width: `${pct(i.value)}%`, backgroundColor: RISK_COLORS[i.key] }}
                        title={`${i.label}: ${i.value}`}
                    />
                ))}
            </div>

            {/* legend */}
            <div className="grid grid-cols-3 gap-3 mt-4">
                {items.map((i) => (
                    <div key={i.key}>
                        <div className="flex items-center gap-1.5 text-xs text-ink-muted">
                            <span
                                className="w-2.5 h-2.5 rounded-full"
                                style={{ backgroundColor: RISK_COLORS[i.key] }}
                            />
                            {i.label}
                        </div>
                        <p className="text-base font-bold text-ink mt-0.5">
                            {i.value.toLocaleString()}
                        </p>
                        <p className="text-[11px] text-ink-faint">{pct(i.value).toFixed(1)}%</p>
                    </div>
                ))}
            </div>
        </div>
    );
}

function ConfusionMatrix({ matrix }) {
    if (!matrix?.length) return null;

    return (
        <div className="border border-line rounded-xl p-4">
            <div className="overflow-x-auto">
                <div className="min-w-[320px]">
                    {/* column headers */}
                    <div className="grid grid-cols-[88px_repeat(3,1fr)] gap-1.5 mb-1.5">
                        <div />
                        {RISK_LABELS.map((l) => (
                            <div
                                key={l}
                                className="text-center text-[11px] font-semibold text-brand uppercase tracking-wide"
                            >
                                Pred {l}
                            </div>
                        ))}
                    </div>

                    {/* rows */}
                    {matrix.map((row, i) => {
                        const rowTotal = row.reduce((a, b) => a + b, 0) || 1;
                        return (
                            <div
                                key={i}
                                className="grid grid-cols-[88px_repeat(3,1fr)] gap-1.5 mb-1.5"
                            >
                                <div className="flex items-center text-[11px] font-semibold text-brand uppercase tracking-wide">
                                    Actual {RISK_LABELS[i]}
                                </div>
                                {row.map((val, j) => {
                                    const share = val / rowTotal;
                                    const correct = i === j;
                                    const bg = correct
                                        ? `rgba(49,124,64,${0.12 + share * 0.6})`
                                        : `rgba(138,27,27,${share * 0.7})`;
                                    return (
                                        <div
                                            key={j}
                                            style={{ backgroundColor: bg }}
                                            className={`rounded-lg py-3 text-center border
                                                ${correct ? "border-[#317C40]/30" : "border-line"}`}
                                        >
                                            <p className="text-sm font-bold text-ink">{val}</p>
                                            <p className="text-[10px] text-ink-muted">
                                                {(share * 100).toFixed(0)}%
                                            </p>
                                        </div>
                                    );
                                })}
                            </div>
                        );
                    })}
                </div>
            </div>

            <div className="flex items-center gap-4 mt-3 text-[11px] text-ink-muted">
                <span className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded bg-[#317C40]/50" /> Correct
                </span>
                <span className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded bg-brand/40" /> Misclassified
                </span>
                <span className="ml-auto italic">% = share of each actual class</span>
            </div>
        </div>
    );
}

// ── Modal ──────────────────────────────────────────────────────────────────

function MLModelDetail({ model, onClose }) {
    useEffect(() => {
        if (!model) return;
        const onKey = (e) => e.key === "Escape" && onClose();
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [model, onClose]);

    if (!model) return null;

    const features = model.ml_model_features_used_json || [];
    const metrics  = model.ml_model_confidence_metrics || {};
    const sortedFeatures = FEATURE_ORDER.filter((f) => features.includes(f));
    const isActive = model.status === "active";

    return (
        <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center
                bg-black/50 backdrop-blur-sm sm:px-4"
            onClick={onClose}
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className="bg-white w-full sm:max-w-2xl max-h-[92vh] sm:max-h-[90vh]
                    overflow-y-auto rounded-t-3xl sm:rounded-2xl shadow-2xl"
            >
                {/* Header */}
                <div className="relative overflow-hidden bg-linear-to-br from-[#A82222] via-brand to-[#5c1010]
                    text-white px-6 pt-6 pb-7">
                    <div className="absolute -top-12 -right-12 w-48 h-48 rounded-full bg-white/10 blur-2xl" />

                    <button
                        onClick={onClose}
                        aria-label="Close"
                        className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/15
                            hover:bg-white/25 flex items-center justify-center transition"
                    >
                        <X className="w-5 h-5" />
                    </button>

                    <div className="relative">
                        <div className="flex flex-wrap items-center gap-2 mb-3">
                            <span className="bg-white/15 text-[11px] font-semibold uppercase tracking-widest px-3 py-1 rounded-full">
                                Version {model.ml_model_ver_no}
                            </span>
                            <span className="flex items-center gap-1.5 bg-white text-ink text-[11px] font-semibold px-3 py-1 rounded-full">
                                <span
                                    className={`w-2 h-2 rounded-full ${isActive ? "bg-[#317C40]" : "bg-[#888]"}`}
                                />
                                {isActive ? "Active" : "Inactive"}
                            </span>
                        </div>
                        <h2 className="text-xl sm:text-2xl font-extrabold leading-tight pr-10">
                            Ordinal Logistic Regression
                        </h2>
                        <p className="text-sm text-white/75 mt-1 capitalize">
                            Trained on {model.ml_model_data_used} data
                        </p>
                    </div>
                </div>

                {/* Body */}
                <div className="p-6 space-y-7">

                    {/* Key stats */}
                    <div className="grid grid-cols-2 gap-3">
                        {metrics.accuracy != null && (
                            <StatCard
                                icon={Target}
                                label="Accuracy"
                                value={`${(metrics.accuracy * 100).toFixed(2)}%`}
                            />
                        )}
                        {metrics.total_records != null && (
                            <StatCard
                                icon={Database}
                                label="Training Records"
                                value={metrics.total_records.toLocaleString()}
                            />
                        )}
                        <StatCard
                            icon={CalendarDays}
                            label="Trained"
                            value={formatDate(model.ml_model_trained_date)}
                        />
                        <StatCard
                            icon={Rocket}
                            label="Deployed"
                            value={formatDate(model.ml_model_deployed_at)}
                        />
                    </div>

                    {/* Input features */}
                    {sortedFeatures.length > 0 && (
                        <div>
                            <SectionTitle>Input Features</SectionTitle>
                            <div className="flex flex-wrap gap-2">
                                {sortedFeatures.map((f) => (
                                    <span
                                        key={f}
                                        className="inline-flex items-center gap-1.5 bg-tint text-brand
                                            text-xs font-semibold px-3 py-1.5 rounded-full"
                                    >
                                        <Layers className="w-3.5 h-3.5" />
                                        {FEATURE_LABELS[f] || f}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Label distribution */}
                    {metrics.label_distribution && (
                        <div>
                            <SectionTitle>Label Distribution</SectionTitle>
                            <LabelDistribution dist={metrics.label_distribution} />
                        </div>
                    )}

                    {/* Confusion matrix */}
                    {metrics.confusion_matrix && (
                        <div>
                            <SectionTitle>Confusion Matrix</SectionTitle>
                            <ConfusionMatrix matrix={metrics.confusion_matrix} />
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default MLModelDetail;