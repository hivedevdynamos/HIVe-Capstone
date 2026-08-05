import { useState } from "react";
import {
    LineChart, Line, XAxis, YAxis, CartesianGrid,
    Tooltip, Legend, ResponsiveContainer,
} from "recharts";
import { DS, formatDate } from "../../../styles/adminDesignSystem.js";
import DOHProofModal from "./DOHProofModal.jsx";
import ConfirmModal from "../shared/ConfirmModal.jsx";

// ── Constants ─────────────────────────────────────────────────────────────────

const PROVINCE_COLORS = ["#4f86c6", "#a78bfa", "#f59e0b"];

const AGE_GROUP_COLORS = {
    "<15":        "#4f86c6",
    "15-24":      "#a78bfa",
    "25-34":      "#f59e0b",
    "35-49":      "#34d399",
    "50 & older": "#f87171",
    "Unknown":    "#94a3b8",
};

// ── Chart data builders ───────────────────────────────────────────────────────

function buildProvinceChartData(rows) {
    const byYear = {};
    rows.forEach((r) => {
        if (!byYear[r.per_prov_year]) byYear[r.per_prov_year] = { year: r.per_prov_year };
        byYear[r.per_prov_year][r.per_prov_location] = r.per_prov_cases;
    });
    return Object.values(byYear).sort((a, b) => a.year - b.year);
}

function buildAgeGroupChartData(rows) {
    return rows.map((r) => ({
        age_group: r.per_ag_age_group,
        Female:    r.per_ag_female,
        Male:      r.per_ag_male,
        Total:     r.per_ag_total,
    }));
}

// ── Custom Tooltips ───────────────────────────────────────────────────────────

function ProvinceTooltip({ active, payload, label }) {
    if (!active || !payload?.length) return null;
    return (
        <div className="bg-[#222] text-white text-xs rounded-lg px-3 py-2 shadow-xl space-y-1">
            <p className="font-bold mb-1">{label}</p>
            {payload.map((entry) => (
                <p key={entry.name}>
                    {entry.name}:{" "}
                    <span className="font-semibold">{entry.value?.toLocaleString()}</span>
                </p>
            ))}
        </div>
    );
}

function AgeGroupTooltip({ active, payload, label }) {
    if (!active || !payload?.length) return null;
    return (
        <div className="bg-[#222] text-white text-xs rounded-lg px-3 py-2 shadow-xl space-y-1">
            <p className="font-bold mb-1">{label}</p>
            {payload.map((entry) => (
                <p key={entry.name}>
                    {entry.name}:{" "}
                    <span className="font-semibold">{entry.value?.toLocaleString()}</span>
                </p>
            ))}
        </div>
    );
}

// ── Component ─────────────────────────────────────────────────────────────────

function DOHDataView({ dataset, type, onBack, onEdit, onReactivate }) {
    if (!dataset) return null;

    const [showProofModal, setShowProofModal] = useState(false);
    const [showReactivateModal, setShowReactivateModal] = useState(false); 

    const isProvince  = type === "province";
    const rows        = dataset.rows || [];
    const statusValue = isProvince ? dataset.case_prov_status : dataset.case_ag_status;

    // Province-specific
    const provinces    = isProvince
        ? [...new Set(rows.map((r) => r.per_prov_location))]
        : [];
    const provinceData = isProvince ? buildProvinceChartData(rows) : [];
    const total        = isProvince ? dataset.case_prov_total : dataset.case_ag_total;

    // Age group-specific
    const ageGroupData = !isProvince ? buildAgeGroupChartData(rows) : [];

    const title     = isProvince ? dataset.case_prov_title      : dataset.case_ag_title;
    const startDate = isProvince ? dataset.case_prov_start_date : dataset.case_ag_start_date;
    const endDate   = isProvince ? dataset.case_prov_end_date   : dataset.case_ag_end_date;
    const createdAt = isProvince ? dataset.case_prov_created_at : dataset.case_ag_created_at;
    const updatedBy = dataset.updated_by || "—";
    const updatedAt = isProvince ? dataset.case_prov_updated_at : dataset.case_ag_updated_at;

    return (
        <>
            <div className={DS.cardPadded}>

                {/* Header */}
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                        <span className="bg-[#8A1B1B] text-white text-sm font-semibold px-4 py-1.5 rounded-lg">
                            Region: Central Visayas
                        </span>
                        <span className={
                            statusValue === "active"
                                ? "bg-[#317C40] text-white px-3 py-1 rounded-full text-xs font-semibold"
                                : "bg-[#555555] text-white px-3 py-1 rounded-full text-xs font-semibold"
                        }>
                            {statusValue === "active" ? "Active" : "Archived"}
                        </span>
                    </div>
                    <button onClick={onBack} className={DS.btnOutline}>
                        ← Back
                    </button>
                </div>

                {/* Source attribution */}
                <p className="text-right text-xs text-[#666] italic mb-2">
                    From DOH Regional Epidemiology &amp; Surveillance Unit
                </p>

                {/* Chart container */}
                <div className="border border-[#ead8d8] rounded-xl p-6 bg-white">

                    {/* Chart title */}
                    <h2 className="text-xl font-bold text-center text-[#8A1B1B] mb-1">
                        {title}
                    </h2>
                    <p className="text-sm text-center text-[#666] mb-2">
                        {formatDate(startDate)} – {formatDate(endDate)}
                    </p>

                    {/* N total badge */}
                    <div className="flex justify-end mb-4">
                        <span className="bg-[#333] text-white text-xs font-bold px-3 py-1 rounded-full">
                            N={total?.toLocaleString()}
                        </span>
                    </div>

                    {/* ── Province Line Chart ───────────────────────────────── */}
                    {isProvince && provinceData.length > 0 && (
                        <ResponsiveContainer width="100%" height={380}>
                            <LineChart
                                data={provinceData}
                                margin={{ top: 10, right: 30, left: 10, bottom: 10 }}
                            >
                                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                                <XAxis
                                    dataKey="year"
                                    tick={{ fontSize: 13, fill: "#555" }}
                                />
                                <YAxis
                                    tick={{ fontSize: 13, fill: "#555" }}
                                    tickFormatter={(v) => v.toLocaleString()}
                                />
                                <Tooltip content={<ProvinceTooltip />} />
                                <Legend wrapperStyle={{ fontSize: 13, paddingTop: 16 }} />
                                {provinces.map((prov, idx) => (
                                    <Line
                                        key={prov}
                                        type="monotone"
                                        dataKey={prov}
                                        stroke={PROVINCE_COLORS[idx % PROVINCE_COLORS.length]}
                                        strokeWidth={2}
                                        dot={{ r: 5 }}
                                        activeDot={{ r: 7 }}
                                    />
                                ))}
                            </LineChart>
                        </ResponsiveContainer>
                    )}

                    {/* ── Age Group Line Chart ──────────────────────────────── */}
                    {!isProvince && ageGroupData.length > 0 && (
                        <ResponsiveContainer width="100%" height={380}>
                            <LineChart
                                data={ageGroupData}
                                margin={{ top: 10, right: 30, left: 10, bottom: 10 }}
                            >
                                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                                <XAxis
                                    dataKey="age_group"
                                    tick={{ fontSize: 12, fill: "#555" }}
                                />
                                <YAxis
                                    tick={{ fontSize: 13, fill: "#555" }}
                                    tickFormatter={(v) => v.toLocaleString()}
                                />
                                <Tooltip content={<AgeGroupTooltip />} />
                                <Legend wrapperStyle={{ fontSize: 13, paddingTop: 16 }} />
                                <Line
                                    type="monotone"
                                    dataKey="Female"
                                    stroke="#a78bfa"
                                    strokeWidth={2}
                                    dot={{ r: 5 }}
                                    activeDot={{ r: 7 }}
                                />
                                <Line
                                    type="monotone"
                                    dataKey="Male"
                                    stroke="#4f86c6"
                                    strokeWidth={2}
                                    dot={{ r: 5 }}
                                    activeDot={{ r: 7 }}
                                />
                                <Line
                                    type="monotone"
                                    dataKey="Total"
                                    stroke="#f59e0b"
                                    strokeWidth={2}
                                    strokeDasharray="5 5"
                                    dot={{ r: 5 }}
                                    activeDot={{ r: 7 }}
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    )}

                    {rows.length === 0 && (
                        <p className={DS.tableEmpty}>No data available to display.</p>
                    )}
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between mt-4 pt-4 border-t border-[#ead8d8]">
                    <div className="space-y-1">
                    <p className="text-sm text-[#666]">
                        Added on{" "}
                        <span className="font-semibold text-[#333]">{formatDate(createdAt)}</span>
                    </p>
                    <p className="text-sm text-[#666]">
                        Recently updated by{" "}
                        <span className="font-semibold text-[#333]">{updatedBy}</span>
                        {updatedAt && <> &bull; {formatDate(updatedAt)}</>}
                    </p>
                    {dataset.proof && (
                        <button
                            onClick={() => setShowProofModal(true)}
                            className="text-xs text-[#8A1B1B] underline hover:text-[#6d1515] transition"
                        >
                            View Source Document
                        </button>
                    )}
                </div>
                    {statusValue === "active" && (
                        <button onClick={onEdit} className={DS.btnOutline}>
                            Update
                        </button>
                    )}
                    {statusValue === "archived" && (
                        <button onClick={() => setShowReactivateModal(true)} className={DS.btnEnable}>
                            Reactivate
                        </button>
                    )}
                </div>
            </div>

            {/* Proof Modal */}
            <DOHProofModal
                isOpen={showProofModal}
                onClose={() => setShowProofModal(false)}
                proofPath={dataset.proof}
                title={title}
            />
            {/* Reactivate Modal */}
            <ConfirmModal
                isOpen={showReactivateModal}
                onClose={() => setShowReactivateModal(false)}
                onConfirm={() => {
                    setShowReactivateModal(false);
                    onReactivate();
                }}
                isLoading={false}
                title="Reactivate this dataset?"
                description={[
                    "This dataset will be made active again.",
                    "It will be visible to the public.",
                ]}
                note="You can archive it again at any time."
                itemLabel="Dataset"
                itemName={title}
                confirmLabel="Reactivate"
                loadingLabel="Reactivating..."
            />
        </>
    );
}

export default DOHDataView;