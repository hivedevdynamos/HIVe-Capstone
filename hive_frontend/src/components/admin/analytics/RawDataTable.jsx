import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Filter, RotateCcw, ChevronLeft, ChevronRight, ChevronDown, ChevronUp } from "lucide-react";
import { DS, formatDate } from "../../../styles/adminDesignSystem";
import analyticsService from "../../../services/admin/analyticsReportsService";

// ── Constants ──────────────────────────────────────────────────────────────

const RISK_BADGE = {
    high:     "bg-[#8A1B1B] text-white px-2 py-0.5 rounded-full text-xs font-semibold",
    moderate: "bg-[#D4A017] text-white px-2 py-0.5 rounded-full text-xs font-semibold",
    low:      "bg-[#317C40] text-white px-2 py-0.5 rounded-full text-xs font-semibold",
};

const FEATURE_KEYS = [
    { key: "safe_risk",          label: "Safe Risk" },
    { key: "condom_refusals",    label: "Condom Refusals" },
    { key: "casual_encounters",  label: "Casual Encounters" },
    { key: "skip_testing",       label: "Skip Testing" },
    { key: "substance_use",      label: "Substance Use" },
    { key: "peer_pressure",      label: "Peer Pressure" },
    { key: "delay_help",         label: "Delay Help" },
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

const AGE_GROUP_OPTIONS = ["<15", "15-24", "25-34", "35-49", "50+"];

const LOCATION_DISPLAY_NAMES = {
    "Bar / Club":    "Nightclub",
    "Lodge / Motel": "Motel",
    "Bar":   "Nightclub",
    "Lodge": "Motel",
};


// ── Features List (toggleable vertical) ───────────────────────────────────

function FeaturesList({ features }) {
    const [open, setOpen] = useState(false);

    if (!features) return <span className="text-xs text-[#aaa] italic">No data</span>;

    const entries = FEATURE_KEYS.map(f => ({
        label: f.label,
        value: features[f.key] !== undefined && features[f.key] !== null
            ? features[f.key].toFixed(2)
            : "—"
    }));

    const preview = entries.slice(0, 2);

    return (
        <div>
            <div className="space-y-0.5">
                {(open ? entries : preview).map(f => (
                    <p key={f.label} className="text-xs text-[#555]">
                        <span className="text-[#333] font-medium">{f.label}: </span>
                        {f.value}
                    </p>
                ))}
            </div>
            <button
                onClick={() => setOpen(v => !v)}
                className="mt-1 text-xs text-[#8A1B1B] font-semibold hover:underline flex items-center gap-1"
            >
                {open
                    ? <><ChevronUp className="w-3 h-3" /> Show less</>
                    : <><ChevronDown className="w-3 h-3" /> +{entries.length - 2} more</>
                }
            </button>
        </div>
    );
}

// ── Location Behavior Expand Row ───────────────────────────────────────────

function LocationBehaviorRow({ featuresByLocation }) {
    const [open, setOpen] = useState(false);

    if (!featuresByLocation || Object.keys(featuresByLocation).length === 0) {
        return <span className="text-xs text-[#aaa] italic">No data</span>;
    }

    const locations = Object.keys(featuresByLocation);

    return (
        <div>
            <button
                onClick={() => setOpen(v => !v)}
                className="flex items-center gap-1 text-xs text-[#8A1B1B] font-semibold hover:underline"
            >
                {open ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                {locations.length} location{locations.length > 1 ? "s" : ""}
            </button>
            {open && (
                <div className="mt-2 border border-[#ead8d8] rounded-lg overflow-hidden">
                    <table className="w-full text-xs">
                        <thead>
                            <tr className="bg-[#f9f0f0]">
                                <th className="text-left px-2 py-1.5 font-semibold text-[#8A1B1B]">Location</th>
                                {LOCATION_FEATURE_KEYS.map(f => (
                                    <th key={f.key} className="text-left px-2 py-1.5 font-semibold text-[#8A1B1B]">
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
                                    <tr key={loc} className={i % 2 === 0 ? "bg-white" : "bg-[#fdf8f8]"}>
                                        <td className="px-2 py-1.5 font-medium text-[#333]">{displayName}</td>
                                        {LOCATION_FEATURE_KEYS.map(f => (
                                            <td key={f.key} className="px-2 py-1.5 text-[#555]">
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

// ── Main Component ─────────────────────────────────────────────────────────

function RawDataTable({ thread, onBack }) {
    const [period, setPeriod]       = useState("");
    const [riskLevel, setRiskLevel] = useState("");
    const [ageGroup, setAgeGroup]   = useState("");
    const [sex, setSex]             = useState("");
    const [location, setLocation]   = useState("");
    const [filters, setFilters]     = useState({});
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 20;

    const { data: response, isLoading, isError } = useQuery({
        queryKey: ["rawData", thread.thread_id, filters, currentPage],
        queryFn: () => analyticsService.getRawData(thread.thread_id, {
            ...filters,
            page: currentPage,
        }),
        retry: 1,
    });

    const records    = response?.results || [];
    const totalCount = response?.count || 0;
    const pageSize   = response?.page_size || 20;
    const totalPages = response?.total_pages || 1;
    const startIndex = (currentPage - 1) * pageSize;

    const handleApply = () => {
        setCurrentPage(1);
        setFilters({ period, riskLevel, ageGroup, sex, location });
    };

    const handleReset = () => {
        setPeriod(""); setRiskLevel(""); setAgeGroup("");
        setSex(""); setLocation("");
        setCurrentPage(1);
        setFilters({});
    };

    return (
        <div className="space-y-8">

            {/* Thread label */}
            <div>
                <h2 className="text-xl font-bold text-[#8A1B1B]">{thread.thread_name}</h2>
                {thread.thread_desc && (
                    <p className="text-sm text-[#666] mt-1">{thread.thread_desc}</p>
                )}
            </div>

            {/* Filters */}
            <div className={DS.filterRow}>
                <Filter className={DS.filterIcon} />
                <select value={period} onChange={e => setPeriod(e.target.value)} className={DS.selectInput}>
                    <option value="">All Periods</option>
                    <option value="monthly">Monthly</option>
                    <option value="half_yearly">Half-Yearly</option>
                    <option value="yearly">Yearly</option>
                </select>
                <select value={riskLevel} onChange={e => setRiskLevel(e.target.value)} className={DS.selectInput}>
                    <option value="">All Risk Levels</option>
                    <option value="high">High</option>
                    <option value="moderate">Moderate</option>
                    <option value="low">Low</option>
                </select>
                <select value={ageGroup} onChange={e => setAgeGroup(e.target.value)} className={DS.selectInput}>
                    <option value="">All Age Groups</option>
                    {AGE_GROUP_OPTIONS.map(ag => (
                        <option key={ag} value={ag}>{ag}</option>
                    ))}
                </select>
                <select value={sex} onChange={e => setSex(e.target.value)} className={DS.selectInput}>
                    <option value="">All Sexes</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                </select>
                <input
                    type="text"
                    placeholder="Filter by city..."
                    value={location}
                    onChange={e => setLocation(e.target.value)}
                    className={DS.selectInput}
                />
                <button onClick={handleApply} className={DS.btnPrimary}>Apply</button>
                <button onClick={handleReset} className={DS.btnReset}>
                    <RotateCcw className="w-4 h-4" /> Reset
                </button>
                <div className={`${DS.countBadge} ml-auto`}>
                    Total Records: <span className="font-bold">{totalCount}</span>
                </div>
            </div>

            {/* Table */}
            <div className={DS.tableWrapper}>
                {isLoading ? (
                    <p className={DS.tableLoading}>Loading raw data...</p>
                ) : isError ? (
                    <p className={DS.tableError}>Error loading raw data.</p>
                ) : records.length === 0 ? (
                    <p className={DS.tableEmpty}>No records found.</p>
                ) : (
                    <>
                        <div className={DS.tableScroll}>
                            <table className={DS.table}>
                                <thead>
                                    <tr className={DS.tableHeadRow}>
                                        {[
                                            "#", "NICKNAME", "AGE", "SEX", "LOCATION",
                                            "RISK LEVEL", "L / M / H PROB",
                                            "INPUT FEATURES",
                                            "BY IN-GAME LOCATION",
                                            "COMPLETED AT",
                                        ].map(h => (
                                            <th
                                                key={h}
                                                className={DS.tableHeadCell}
                                                style={h === "NICKNAME" ? { width: "100px" } : {}}
                                            >
                                                {h}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {records.map((record, index) => (
                                        <tr
                                            key={record.assess_id}
                                            className={index % 2 === 0 ? DS.tableRowEven : DS.tableRowOdd}
                                        >
                                            <td className={DS.tableCellMuted}>
                                                {startIndex + index + 1}
                                            </td>
                                            <td className={DS.tableCell} style={{ maxWidth: "100px" }}>
                                                <span className="block truncate" title={record.sess_nickname}>
                                                    {record.sess_nickname}
                                                </span>
                                            </td>
                                            <td className={DS.tableCellMuted}>
                                                {record.sess_age}
                                            </td>
                                            <td className={DS.tableCellMuted}>
                                                {record.sess_sex
                                                    ? record.sess_sex.charAt(0).toUpperCase() + record.sess_sex.slice(1)
                                                    : "—"
                                                }
                                            </td>
                                            <td className={DS.tableCellMuted}>
                                                {record.sess_location || "—"}
                                            </td>
                                            <td className={DS.tableCell}>
                                                <span className={RISK_BADGE[record.assess_final_risk_level] || ""}>
                                                    {record.assess_final_risk_level
                                                        ? record.assess_final_risk_level.charAt(0).toUpperCase() + record.assess_final_risk_level.slice(1)
                                                        : "—"
                                                    }
                                                </span>
                                            </td>
                                            <td className={DS.tableCellMuted}>
                                                <span className="text-[#317C40] font-semibold">
                                                    {record.assess_low_prob?.toFixed(2) ?? "—"}
                                                </span>
                                                {" / "}
                                                <span className="text-[#D4A017] font-semibold">
                                                    {record.assess_moderate_prob?.toFixed(2) ?? "—"}
                                                </span>
                                                {" / "}
                                                <span className="text-[#8A1B1B] font-semibold">
                                                    {record.assess_high_prob?.toFixed(2) ?? "—"}
                                                </span>
                                            </td>
                                            <td className={DS.tableCell} style={{ minWidth: "160px" }}>
                                                <FeaturesList
                                                    features={record.assess_normalized_features_json}
                                                />
                                            </td>
                                            <td className={DS.tableCell} style={{ minWidth: "180px" }}>
                                                <LocationBehaviorRow
                                                    featuresByLocation={record.assess_features_by_location_json}
                                                />
                                            </td>
                                            <td className={DS.tableCellMuted}>
                                                {formatDate(record.assess_completed_at)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination */}
                        <div className={DS.paginationWrapper}>
                            <span className={DS.paginationText}>
                                Showing {startIndex + 1}-{Math.min(startIndex + pageSize, totalCount)} of {totalCount}
                            </span>
                            <div className="flex gap-2">
                                <button
                                    onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
                                    disabled={currentPage === 1}
                                    className={DS.paginationBtn}
                                >
                                    <ChevronLeft className="w-5 h-5 text-[#8A1B1B]" />
                                </button>
                                <button
                                    onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))}
                                    disabled={currentPage === totalPages || totalPages === 0}
                                    className={DS.paginationBtn}
                                >
                                    <ChevronRight className="w-5 h-5 text-[#8A1B1B]" />
                                </button>
                            </div>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}

export default RawDataTable;