import { useState, useEffect } from "react";
import {
    LineChart, Line, XAxis, YAxis, CartesianGrid,
    Tooltip, Legend, ResponsiveContainer,
    BarChart, Bar,
} from "recharts";
import { ArrowLeft, CalendarDays, FileText } from "lucide-react";
import { DS, formatDate } from "../../../styles/adminDesignSystem.js";
import DOHProofModal from "./DOHProofModal.jsx";
import ConfirmModal from "../shared/ConfirmModal.jsx";

// ── Constants ─────────────────────────────────────────────────────────────────

const PROVINCE_COLORS = ["#4f86c6", "#a78bfa", "#f59e0b"];

const SEX_COLORS = { Female: "#a78bfa", Male: "#4f86c6" };

// ── Hooks ─────────────────────────────────────────────────────────────────────

function useIsMobile(breakpoint = 640) {
    const [isMobile, setIsMobile] = useState(
        typeof window !== "undefined" && window.innerWidth < breakpoint
    );
    useEffect(() => {
        const mq = window.matchMedia(`(max-width: ${breakpoint - 1}px)`);
        const onChange = (e) => setIsMobile(e.matches);
        setIsMobile(mq.matches);
        mq.addEventListener("change", onChange);
        return () => mq.removeEventListener("change", onChange);
    }, [breakpoint]);
    return isMobile;
}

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
    const female = payload.find((p) => p.dataKey === "Female")?.value || 0;
    const male   = payload.find((p) => p.dataKey === "Male")?.value   || 0;
    const total  = female + male;
    return (
        <div className="bg-[#222] text-white text-xs rounded-lg px-3 py-2 shadow-xl space-y-1">
            <p className="font-bold mb-1">{label}</p>
            <p>Female: <span className="font-semibold">{female.toLocaleString()}</span></p>
            <p>Male: <span className="font-semibold">{male.toLocaleString()}</span></p>
            <p className="border-t border-[#444] pt-1 mt-1">
                Total: <span className="font-semibold">{total.toLocaleString()}</span>
            </p>
        </div>
    );
}

// ── Small pieces ──────────────────────────────────────────────────────────────

function StatChip({ label, value, dotColor }) {
    return (
        <span className="inline-flex items-center gap-2 bg-white border border-line rounded-full
            pl-3 pr-3.5 py-1.5 text-xs">
            {dotColor && (
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: dotColor }} />
            )}
            <span className="text-ink-muted font-medium">{label}</span>
            <span className="font-bold text-ink">{value}</span>
        </span>
    );
}

// ── Component ─────────────────────────────────────────────────────────────────

function DOHDataView({ dataset, type, onBack, onEdit, onReactivate, readOnly = false, compact = false }) {
    // Hooks must run before any early return
    const [showProofModal, setShowProofModal] = useState(false);
    const [showReactivateModal, setShowReactivateModal] = useState(false);
    const isMobile = useIsMobile();

    if (!dataset) return null;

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
    const femaleTotal  = !isProvince ? rows.reduce((s, r) => s + (r.per_ag_female || 0), 0) : 0;
    const maleTotal    = !isProvince ? rows.reduce((s, r) => s + (r.per_ag_male   || 0), 0) : 0;

    const title     = isProvince ? dataset.case_prov_title      : dataset.case_ag_title;
    const startDate = isProvince ? dataset.case_prov_start_date : dataset.case_ag_start_date;
    const endDate   = isProvince ? dataset.case_prov_end_date   : dataset.case_ag_end_date;
    const createdAt = isProvince ? dataset.case_prov_created_at : dataset.case_ag_created_at;
    const updatedBy = dataset.updated_by || "—";
    const updatedAt = isProvince ? dataset.case_prov_updated_at : dataset.case_ag_updated_at;

    const chartHeight = compact ? 260 : isMobile ? 280 : 380;
    const chartMargin = isMobile
        ? { top: 10, right: 8, left: -12, bottom: 5 }
        : { top: 10, right: 30, left: 10, bottom: 10 };

    const isActive = statusValue === "active";

    return (
        <>
            <div className={`${DS.card} p-4 sm:p-6`}>

                {/* Header — hide Back button in readOnly mode */}
                <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
                    <div className="flex flex-wrap items-center gap-2.5">
                        <span className={DS.roleBadgePrimary}>Region: Central Visayas</span>
                        <span className={
                            isActive
                                ? "bg-[#317C40] text-white px-3 py-1 rounded-full text-xs font-semibold"
                                : "bg-[#555555] text-white px-3 py-1 rounded-full text-xs font-semibold"
                        }>
                            {isActive ? "Active" : "Archived"}
                        </span>
                    </div>
                    {!readOnly && (
                        <button onClick={onBack} className={`${DS.btnOutline} self-start sm:self-auto`}>
                            <ArrowLeft className="w-4 h-4" /> Back
                        </button>
                    )}
                </div>

                {/* Chart card */}
                <div className="border border-line rounded-xl p-3 sm:p-6 bg-white">

                    {/* Title + timeline */}
                    <h2 className="text-lg sm:text-xl font-bold text-center text-brand leading-snug">
                        {title}
                    </h2>
                    <p className="flex items-center justify-center gap-1.5 text-sm text-ink-muted mt-1.5 mb-4">
                        <CalendarDays className="w-4 h-4 text-brand shrink-0" />
                        {formatDate(startDate)} – {formatDate(endDate)}
                    </p>

                    {/* Stat chips */}
                    <div className="flex flex-wrap items-center justify-center gap-2 mb-5">
                        <span className="bg-ink text-white text-xs font-bold px-3.5 py-1.5 rounded-full">
                            N={total?.toLocaleString()}
                        </span>
                        {!isProvince && rows.length > 0 && (
                            <>
                                <StatChip label="Female" value={femaleTotal.toLocaleString()} dotColor={SEX_COLORS.Female} />
                                <StatChip label="Male"   value={maleTotal.toLocaleString()}   dotColor={SEX_COLORS.Male} />
                            </>
                        )}
                    </div>

                    {/* ── Province Line Chart ───────────────────────────────── */}
                    {isProvince && provinceData.length > 0 && (
                        <ResponsiveContainer width="100%" height={chartHeight}>
                            <LineChart data={provinceData} margin={chartMargin}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                                <XAxis
                                    dataKey="year"
                                    tick={{ fontSize: isMobile ? 11 : 13, fill: "#555" }}
                                />
                                <YAxis
                                    tick={{ fontSize: isMobile ? 11 : 13, fill: "#555" }}
                                    tickFormatter={(v) => v.toLocaleString()}
                                />
                                <Tooltip content={<ProvinceTooltip />} />
                                <Legend wrapperStyle={{ fontSize: isMobile ? 12 : 13, paddingTop: 12 }} />
                                {provinces.map((prov, idx) => (
                                    <Line
                                        key={prov}
                                        type="monotone"
                                        dataKey={prov}
                                        stroke={PROVINCE_COLORS[idx % PROVINCE_COLORS.length]}
                                        strokeWidth={2}
                                        dot={{ r: isMobile ? 3 : 5 }}
                                        activeDot={{ r: isMobile ? 5 : 7 }}
                                    />
                                ))}
                            </LineChart>
                        </ResponsiveContainer>
                    )}

                    {/* ── Age Group Stacked Bar Chart ──────────────────────── */}
                    {!isProvince && ageGroupData.length > 0 && (
                        <ResponsiveContainer width="100%" height={chartHeight}>
                            <BarChart data={ageGroupData} margin={chartMargin}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                                <XAxis
                                    dataKey="age_group"
                                    tick={{ fontSize: isMobile ? 10 : 12, fill: "#555" }}
                                    interval={0}
                                />
                                <YAxis
                                    tick={{ fontSize: isMobile ? 11 : 13, fill: "#555" }}
                                    tickFormatter={(v) => v.toLocaleString()}
                                />
                                <Tooltip content={<AgeGroupTooltip />} />
                                <Legend wrapperStyle={{ fontSize: isMobile ? 12 : 13, paddingTop: 12 }} />
                                <Bar dataKey="Female" stackId="a" fill={SEX_COLORS.Female} />
                                <Bar dataKey="Male"   stackId="a" fill={SEX_COLORS.Male} radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    )}

                    {rows.length === 0 && (
                        <p className={DS.tableEmpty}>No data available to display.</p>
                    )}

                    {/* Source attribution */}
                    <p className="text-xs text-ink-muted italic mt-4 text-center sm:text-right">
                        Source: DOH Regional Epidemiology &amp; Surveillance Unit
                    </p>
                </div>

                {/* Footer — hide Edit/Reactivate in readOnly mode */}
                <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4
                    mt-5 pt-5 border-t border-line">
                    <div className="space-y-1.5 text-sm text-ink-muted">
                        <p>
                            Added on{" "}
                            <span className="font-semibold text-ink">{formatDate(createdAt)}</span>
                        </p>
                        <p>
                            Recently updated by{" "}
                            <span className="font-semibold text-ink">{updatedBy}</span>
                            {updatedAt && <> &bull; {formatDate(updatedAt)}</>}
                        </p>
                        {dataset.proof && (
                            <button
                                onClick={() => setShowProofModal(true)}
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand
                                    hover:underline underline-offset-4 transition pt-0.5"
                            >
                                <FileText className="w-3.5 h-3.5" />
                                View Source Document
                            </button>
                        )}
                    </div>

                    {!readOnly && isActive && (
                        <button onClick={onEdit} className={`${DS.btnOutline} justify-center w-full sm:w-auto`}>
                            Update
                        </button>
                    )}
                    {!readOnly && statusValue === "archived" && (
                        <button
                            onClick={() => setShowReactivateModal(true)}
                            className={`${DS.btnEnable} justify-center w-full sm:w-auto`}
                        >
                            Reactivate
                        </button>
                    )}
                </div>
            </div>

            {/* Proof modal — always mounted, works in readOnly too */}
            <DOHProofModal
                isOpen={showProofModal}
                onClose={() => setShowProofModal(false)}
                proofPath={dataset.proof}
                title={title}
            />

            {/* Reactivate confirm — admin only, gated behind readOnly */}
            {!readOnly && (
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
            )}
        </>
    );
}

export default DOHDataView;