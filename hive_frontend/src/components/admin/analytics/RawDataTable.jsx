import { useState } from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { RotateCcw, ChevronLeft, ChevronRight, ChevronDown, ChevronUp, SearchX } from "lucide-react";
import { DS, formatDate } from "../../../styles/adminDesignSystem";
import analyticsService from "../../../services/admin/analyticsReportsService";
import FilterSelect from "../shared/FilterSelect";
import ResponsiveTable from "../shared/ResponsiveTable";

// ── Constants ─────────────────────────────────────────────────────────────────

const RISK_BADGE = {
    high:     "bg-[#8A1B1B] text-white px-3 py-1 rounded-full text-xs font-semibold",
    moderate: "bg-[#D4A017] text-white px-3 py-1 rounded-full text-xs font-semibold",
    low:      "bg-[#317C40] text-white px-3 py-1 rounded-full text-xs font-semibold",
};

const FEATURE_KEYS = [
    { key: "safe_risk",         label: "Safe Risk" },
    { key: "condom_refusals",   label: "Condom Refusals" },
    { key: "casual_encounters", label: "Casual Encounters" },
    { key: "skip_testing",      label: "Skip Testing" },
    { key: "substance_use",     label: "Substance Use" },
    { key: "peer_pressure",     label: "Peer Pressure" },
    { key: "delay_help",        label: "Delay Help" },
];

const LOCATION_FEATURE_KEYS = [
    { key: "condom_refusals",   label: "Condom Refusals" },
    { key: "casual_encounters", label: "Casual Encounters" },
    { key: "skip_testing",      label: "Skip Testing" },
    { key: "substance_use",     label: "Substance Use" },
    { key: "peer_pressure",     label: "Peer Pressure" },
    { key: "delay_help",        label: "Delay Help" },
    { key: "safe_choice_count", label: "Safe Choice" },
];

const LOCATION_DISPLAY_NAMES = {
    "Bar / Club":    "Nightclub",
    "Lodge / Motel": "Motel",
    "Bar":   "Nightclub",
    "Lodge": "Motel",
};


const RISK_OPTIONS = [
    { value: "",         label: "All Risk Levels" },
    { value: "high",     label: "High" },
    { value: "moderate", label: "Moderate" },
    { value: "low",      label: "Low" },
];

const AGE_GROUP_OPTIONS = [
    { value: "",      label: "All Age Groups" },
    { value: "<15",   label: "<15" },
    { value: "15-24", label: "15-24" },
    { value: "25-34", label: "25-34" },
    { value: "35-49", label: "35-49" },
    { value: "50+",   label: "50+" },
];

const SEX_OPTIONS = [
    { value: "",       label: "All Sexes" },
    { value: "male",   label: "Male" },
    { value: "female", label: "Female" },
];

const fieldLabel =
    "block text-[10px] font-semibold uppercase tracking-wide text-ink-muted mb-1";
const fieldInput =
    "w-full h-10 px-3 rounded-lg border border-line bg-white text-sm text-ink " +
    "focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand transition";

// ── Cell helpers ──────────────────────────────────────────────────────────────

const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : "—");

const riskBadge = (r) =>
    r.assess_final_risk_level ? (
        <span className={RISK_BADGE[r.assess_final_risk_level] || ""}>
            {cap(r.assess_final_risk_level)}
        </span>
    ) : "—";

const probs = (r) => (
    <span className="whitespace-nowrap">
        <span className="text-[#317C40] font-semibold">{r.assess_low_prob?.toFixed(2) ?? "—"}</span>
        {" / "}
        <span className="text-[#D4A017] font-semibold">{r.assess_moderate_prob?.toFixed(2) ?? "—"}</span>
        {" / "}
        <span className="text-brand font-semibold">{r.assess_high_prob?.toFixed(2) ?? "—"}</span>
    </span>
);

const nickname = (r) => (
    <span className="block max-w-[100px] truncate" title={r.sess_nickname}>
        {r.sess_nickname}
    </span>
);

// ── Features List (toggleable vertical) ───────────────────────────────────────

function FeaturesList({ features }) {
    const [open, setOpen] = useState(false);

    if (!features) return <span className="text-xs text-ink-faint italic">No data</span>;

    const entries = FEATURE_KEYS.map((f) => ({
        label: f.label,
        value: features[f.key] !== undefined && features[f.key] !== null
            ? features[f.key].toFixed(2)
            : "—",
    }));

    return (
        <div className="min-w-[150px]">
            <div className="space-y-0.5">
                {(open ? entries : entries.slice(0, 2)).map((f) => (
                    <p key={f.label} className="text-xs text-ink-muted">
                        <span className="text-ink font-medium">{f.label}: </span>
                        {f.value}
                    </p>
                ))}
            </div>
            <button
                onClick={(e) => { e.stopPropagation(); setOpen((v) => !v); }}
                className="mt-1 text-xs text-brand font-semibold hover:underline flex items-center gap-1"
            >
                {open
                    ? <><ChevronUp className="w-3 h-3" /> Show less</>
                    : <><ChevronDown className="w-3 h-3" /> +{entries.length - 2} more</>
                }
            </button>
        </div>
    );
}

// ── Location Behavior Expand Row ──────────────────────────────────────────────

function LocationBehaviorRow({ featuresByLocation }) {
    const [open, setOpen] = useState(false);

    if (!featuresByLocation || Object.keys(featuresByLocation).length === 0) {
        return <span className="text-xs text-ink-faint italic">No data</span>;
    }

    const locations = Object.keys(featuresByLocation);

    return (
        <div className="min-w-0">
            <button
                onClick={() => setOpen((v) => !v)}
                className="flex items-center gap-1 text-xs text-brand font-semibold hover:underline"
            >
                {open ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                {locations.length} location{locations.length > 1 ? "s" : ""}
            </button>
            {open && (
                <div className="mt-2 border border-line rounded-lg overflow-x-auto bg-white">
                    <table className="w-full text-xs">
                        <thead>
                            <tr className="bg-tint/40">
                                <th className="text-left px-2 py-1.5 font-semibold text-brand whitespace-nowrap">
                                    Location
                                </th>
                                {LOCATION_FEATURE_KEYS.map((f) => (
                                    <th key={f.key} className="text-left px-2 py-1.5 font-semibold text-brand whitespace-nowrap">
                                        {f.label}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {locations.map((loc, i) => {
                                const features = featuresByLocation[loc];
                                const displayName = LOCATION_DISPLAY_NAMES[loc] || loc;
                                return (
                                    <tr key={loc} className={i % 2 === 0 ? "bg-white" : "bg-surface"}>
                                        <td className="px-2 py-1.5 font-medium text-ink whitespace-nowrap">{displayName}</td>
                                        {LOCATION_FEATURE_KEYS.map((f) => (
                                            <td key={f.key} className="px-2 py-1.5 text-ink-muted whitespace-nowrap">
                                                {features[f.key]
                                                    ? `${features[f.key].times_chosen}/${features[f.key].total_opportunities}`
                                                    : "—"
                                                }
                                            </td>
                                        ))}
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}

const featuresCell = (r) => <FeaturesList features={r.assess_normalized_features_json} />;
const locationCell = (r) => <LocationBehaviorRow featuresByLocation={r.assess_features_by_location_json} />;

// ── Main Component ────────────────────────────────────────────────────────────

function RawDataTable({ thread, onBack }) {
    // drafts
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate]     = useState("");
    const [riskLevel, setRiskLevel] = useState("");
    const [ageGroup, setAgeGroup]   = useState("");
    const [sex, setSex]             = useState("");
    const [location, setLocation]   = useState("");
    // applied
    const [filters, setFilters]     = useState({});
    const [currentPage, setCurrentPage] = useState(1);

    const { data: response, isLoading, isError } = useQuery({
        queryKey: ["rawData", thread.thread_id, filters, currentPage],
        queryFn: () => analyticsService.getRawData(thread.thread_id, {
            ...filters,
            page: currentPage,
        }),
        placeholderData: keepPreviousData,
        retry: 1,
    });

    const records    = response?.results || [];
    const totalCount = response?.count || 0;
    const pageSize   = response?.page_size || 20;
    const totalPages = response?.total_pages || 1;
    const startIndex = (currentPage - 1) * pageSize;
    const invalidDateRange = startDate && endDate && startDate > endDate;

    const handleApply = () => {
        if (invalidDateRange) return;

        setCurrentPage(1);
        setFilters({
            startDate,
            endDate,
            riskLevel,
            ageGroup,
            sex,
            location,
        });
    };

    const handleReset = () => {
        setStartDate("");
        setEndDate("");
        setRiskLevel("");
        setAgeGroup("");
        setSex("");
        setLocation("");
        setCurrentPage(1);
        setFilters({});
    };

    return (
        <div className="space-y-5">

            {/* Header: title + count */}
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                    <h1 className="text-2xl font-bold text-brand">All Raw Data</h1>
                </div>
                <div className={DS.countBadge}>
                    Total Records: <span className="font-bold">{totalCount}</span>
                </div>
            </div>

            {/* Filter card */}
            <div className="bg-white border border-line rounded-xl p-3 sm:p-4 shadow-sm">
                <div className="grid grid-cols-2 sm:grid-cols-3
                    xl:grid-cols-[repeat(6,minmax(130px,1fr))_auto]
                    gap-x-2.5 gap-y-2.5 items-end">

                    {/* Start Date */}
                    <div>
                        <label className={fieldLabel}>Start Date</label>
                        <input
                            type="date"
                            value={startDate}
                            max={endDate || undefined}
                            onChange={(e) => setStartDate(e.target.value)}
                            className={fieldInput}
                            aria-label="Start date"
                        />
                    </div>

                    {/* End Date */}
                    <div>
                        <label className={fieldLabel}>End Date</label>
                        <input
                            type="date"
                            value={endDate}
                            min={startDate || undefined}
                            onChange={(e) => setEndDate(e.target.value)}
                            className={fieldInput}
                            aria-label="End date"
                        />
                    </div>

                    {/* Risk Level */}
                    <div>
                        <label className={fieldLabel}>Risk Level</label>
                        <FilterSelect
                            value={riskLevel}
                            onChange={setRiskLevel}
                            options={RISK_OPTIONS}
                            ariaLabel="Risk level"
                        />
                    </div>

                    {/* Age Group */}
                    <div>
                        <label className={fieldLabel}>Age Group</label>
                        <FilterSelect
                            value={ageGroup}
                            onChange={setAgeGroup}
                            options={AGE_GROUP_OPTIONS}
                            ariaLabel="Age group"
                        />
                    </div>

                    {/* Sex */}
                    <div>
                        <label className={fieldLabel}>Sex</label>
                        <FilterSelect
                            value={sex}
                            onChange={setSex}
                            options={SEX_OPTIONS}
                            ariaLabel="Sex"
                        />
                    </div>

                    {/* City */}
                    <div className="col-span-2 sm:col-span-1">
                        <label className={fieldLabel}>City</label>
                        <input
                            type="text"
                            placeholder="Filter by city..."
                            value={location}
                            onChange={(e) => setLocation(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === "Enter") handleApply();
                            }}
                            className={fieldInput}
                            aria-label="City"
                        />
                    </div>

                    {/* Actions */}
                    <div className="col-span-2 sm:col-span-3 xl:col-span-1 flex gap-2 sm:justify-end">
                        <button
                            onClick={handleApply}
                            disabled={!!invalidDateRange}
                            className="flex-1 sm:flex-none h-10 px-5 rounded-lg bg-brand text-white
                                text-sm font-semibold hover:bg-brand-dark transition
                                disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Apply
                        </button>

                        <button
                            onClick={handleReset}
                            className="flex-1 sm:flex-none h-10 px-4 rounded-lg border border-brand
                                text-brand text-sm font-semibold hover:bg-tint transition
                                inline-flex items-center justify-center gap-1.5"
                        >
                            <RotateCcw className="w-4 h-4" /> Reset
                        </button>
                    </div>

                    {/* Date validation message */}
                    {invalidDateRange && (
                        <p className="col-span-2 sm:col-span-3 xl:col-span-7 text-xs text-red-600">
                            Start date cannot be later than end date.
                        </p>
                    )}
                </div>
            </div>

            {/* Table / states */}
            {isLoading ? (
                <p className={DS.tableLoading}>Loading raw data...</p>
            ) : isError ? (
                <p className={DS.tableError}>Error loading raw data.</p>
            ) : records.length === 0 ? (
                <div className="border border-line rounded-2xl p-10 bg-white text-center">
                    <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-tint text-brand
                        flex items-center justify-center">
                        <SearchX className="w-7 h-7" />
                    </div>
                    <p className="text-sm font-semibold text-brand mb-1">No records found</p>
                    <p className="text-xs text-ink-faint max-w-sm mx-auto">
                        No records match the selected filters.
                        Try different values or reset the filters.
                    </p>
                </div>
            ) : (
                <ResponsiveTable
                    rows={records}
                    getRowKey={(r) => r.assess_id}
                    startIndex={startIndex}
                    columns={[
                        { header: "ID",                  cell: (_, n) => n, muted: true },
                        { header: "NICKNAME",            cell: nickname },
                        { header: "AGE",                 muted: true, cell: (r) => r.sess_age ?? "—" },
                        { header: "SEX",                 muted: true, cell: (r) => cap(r.sess_sex) },
                        { header: "LOCATION",            muted: true, cell: (r) => r.sess_location || "—" },
                        { header: "RISK LEVEL",          cell: riskBadge },
                        { header: "L / M / H PROB",      muted: true, cell: probs },
                        { header: "INPUT FEATURES",      cell: featuresCell },
                        { header: "BY IN-GAME LOCATION", cell: locationCell },
                        { header: "COMPLETED AT",        muted: true, cell: (r) => formatDate(r.assess_completed_at) },
                    ]}
                    card={{
                        eyebrow:  (_, n) => `#${n}`,
                        title:    (r) => r.sess_nickname || "—",
                        badge:    riskBadge,
                        metaCols: 2,
                        meta: [
                            { label: "Age",           render: (r) => r.sess_age ?? "—" },
                            { label: "Sex",           render: (r) => cap(r.sess_sex) },
                            { label: "Location",      render: (r) => r.sess_location || "—" },
                            { label: "Completed",     render: (r) => formatDate(r.assess_completed_at) },
                            { label: "L / M / H Prob", render: probs,        full: true },
                            { label: "Input Features", render: featuresCell, full: true },
                            { label: "By In-Game Location", render: locationCell, full: true },
                        ],
                    }}
                    footer={
                        <div className={DS.paginationWrapper}>
                            <span className={DS.paginationText}>
                                Showing {startIndex + 1}-{Math.min(startIndex + pageSize, totalCount)} of {totalCount}
                            </span>
                            <div className="flex gap-2">
                                <button
                                    onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                                    disabled={currentPage === 1}
                                    className={DS.paginationBtn}
                                >
                                    <ChevronLeft className="w-5 h-5 text-brand" />
                                </button>
                                <button
                                    onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                                    disabled={currentPage === totalPages || totalPages === 0}
                                    className={DS.paginationBtn}
                                >
                                    <ChevronRight className="w-5 h-5 text-brand" />
                                </button>
                            </div>
                        </div>
                    }
                />
            )}
        </div>
    );
}

export default RawDataTable;