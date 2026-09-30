import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import {
    PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer,
    LineChart, Line, XAxis, YAxis, CartesianGrid,
    BarChart, Bar,
} from "recharts";
import { Filter, RotateCcw } from "lucide-react";
import { DS, formatDate } from "../../../styles/adminDesignSystem";
import analyticsService from "../../../services/admin/analyticsReportsService";

// ── Color constants ────────────────────────────────────────────────────────

const RISK_COLORS = {
    high: "#8A1B1B",
    moderate: "#D4A017",
    low: "#317C40",
    High: "#8A1B1B",
    Moderate: "#D4A017",
    Low: "#317C40",
};

const FEATURE_COLORS = {
    low: "#317C40",
    moderate: "#D4A017",
    high: "#8A1B1B",
};

// ── Empty placeholder data ─────────────────────────────────────────────────

const EMPTY_DIST = [
    { name: "Low Risk", value: 0 },
    { name: "Moderate Risk", value: 1 },
    { name: "High Risk", value: 0 },
];

const EMPTY_AGE_GROUPS = [
    { name: "<15", High: 0, Moderate: 0, Low: 0 },
    { name: "15-24", High: 0, Moderate: 0, Low: 0 },
    { name: "25-34", High: 0, Moderate: 0, Low: 0 },
    { name: "35-49", High: 0, Moderate: 0, Low: 0 },
    { name: "50+", High: 0, Moderate: 0, Low: 0 },
];

const EMPTY_SEX = [
    { name: "Male", High: 0, Moderate: 0, Low: 0 },
    { name: "Female", High: 0, Moderate: 0, Low: 0 },
];

const EMPTY_LOCATION = [
    { name: "No Data", High: 0, Moderate: 0, Low: 0 },
];

const EMPTY_FEATURES = [
    { feature: "Safe Risk", Low: 0, Moderate: 0, High: 0 },
    { feature: "Condom Refusals", Low: 0, Moderate: 0, High: 0 },
    { feature: "Casual Encounters", Low: 0, Moderate: 0, High: 0 },
    { feature: "Skip Testing", Low: 0, Moderate: 0, High: 0 },
    { feature: "Substance Use", Low: 0, Moderate: 0, High: 0 },
    { feature: "Peer Pressure", Low: 0, Moderate: 0, High: 0 },
    { feature: "Delay Help", Low: 0, Moderate: 0, High: 0 },
];

const EMPTY_TREND = [
    { period: "No Data", High: 0, Moderate: 0, Low: 0 },
];

// ── Insight box ────────────────────────────────────────────────────────────

function InsightBox({ text, generatedAt }) {
    // text can be a string (old) or { insight, recommendation } (new)
    const isObject = text && typeof text === 'object';
    const hasContent = text && (typeof text === 'string' || isObject);

    if (!hasContent) return (
        <div className="bg-[#f5f5f5] border-l-4 border-[#ccc] rounded-r-lg p-4 mt-3">
            <p className="text-xs font-bold text-[#999] uppercase mb-1">LLM-Generated Insight</p>
            <p className="text-sm text-[#aaa] italic">Insight not yet available.</p>
        </div>
    );

    return (
        <div className="bg-[#f0f7f0] border-l-4 border-[#4a7c4e] rounded-r-lg p-4 mt-3">
            <div className="flex items-center gap-2 mb-3">
                <span className="inline-flex items-center gap-1.5 bg-[#317C40] text-white
                    text-xs font-semibold px-2.5 py-1 rounded-full">
                    Google Gemini 3.5 Flash
                    {generatedAt && (
                        <span className="opacity-80 font-normal">
                            · {formatDate(generatedAt)}
                        </span>
                    )}
                </span>
            </div>
            {isObject ? (
                <div className="space-y-2">
                    <p className="text-sm text-[#333] leading-relaxed">
                        <span className="font-semibold">Insights: </span>
                        {text.insight}
                    </p>
                    {text.recommendation && (
                        <p className="text-sm text-[#333] leading-relaxed">
                            <span className="font-semibold">Recommendation: </span>
                            {text.recommendation}
                        </p>
                    )}
                </div>
            ) : (
                <p className="text-sm text-[#333] leading-relaxed">{text}</p>
            )}
        </div>
    );
}

// ── Chart section wrapper ──────────────────────────────────────────────────

function ChartSection({ title, children, insight, generatedAt }) {
    return (
        <div className="border border-[#ead8d8] rounded-xl p-6 bg-white space-y-2">
            <h3 className="text-base font-bold text-[#8A1B1B]">{title}</h3>
            {children}
            <InsightBox text={insight} generatedAt={generatedAt} />
        </div>
    );
}

// ── Custom Tooltips ────────────────────────────────────────────────────────

function RiskTooltip({ active, payload, label }) {
    if (!active || !payload?.length) return null;
    return (
        <div className="bg-[#222] text-white text-xs rounded-lg px-3 py-2 shadow-xl space-y-1">
            <p className="font-bold mb-1">{label}</p>
            {payload.map((p) => (
                <p key={p.name}>
                    {p.name}: <span className="font-semibold">{p.value?.toLocaleString()}</span>
                </p>
            ))}
        </div>
    );
}

// ── Data builders ──────────────────────────────────────────────────────────

function buildDistData(data) {
    if (!data) return { chartData: EMPTY_DIST, hasData: false };
    const total = (data.high_risk_count || 0) + (data.moderate_risk_count || 0) + (data.low_risk_count || 0);
    if (total === 0) return { chartData: EMPTY_DIST, hasData: false };
    return {
        chartData: [
            { name: "Low Risk", value: data.low_risk_count || 0 },
            { name: "Moderate Risk", value: data.moderate_risk_count || 0 },
            { name: "High Risk", value: data.high_risk_count || 0 },
        ],
        hasData: true,
    };
}

function buildAgeGroupData(ageGroups) {
    if (!ageGroups?.length) return { chartData: EMPTY_AGE_GROUPS, hasData: false };
    return {
        chartData: ageGroups.map((ag) => ({
            name: ag.age_group_name,
            High: ag.age_group_high_risk_count || 0,
            Moderate: ag.age_group_moderate_risk_count || 0,
            Low: ag.age_group_low_risk_count || 0,
        })),
        hasData: true,
    };
}

function buildSexData(sexes) {
    if (!sexes?.length) return { chartData: EMPTY_SEX, hasData: false };
    return {
        chartData: sexes.map((s) => ({
            name: s.sex_name.charAt(0).toUpperCase() + s.sex_name.slice(1),
            High: s.sex_high_risk_count || 0,
            Moderate: s.sex_moderate_risk_count || 0,
            Low: s.sex_low_risk_count || 0,
        })),
        hasData: true,
    };
}

function buildLocationData(locations) {
    if (!locations?.length) return { chartData: EMPTY_LOCATION, hasData: false };
    return {
        chartData: locations.map((l) => ({
            name: l.loc_city,
            High: l.loc_high_risk_count || 0,
            Moderate: l.loc_moderate_risk_count || 0,
            Low: l.loc_low_risk_count || 0,
        })),
        hasData: true,
    };
}

function buildFeatureData(riskLevelFeatureAverages) {
    if (!riskLevelFeatureAverages?.length) return { chartData: EMPTY_FEATURES, hasData: false };

    const lookup = {};
    riskLevelFeatureAverages.forEach((rlf) => {
        lookup[rlf.risk_lvl_name] = rlf.risk_lvl_features_ave_json || {};
    });

    const featureKeys = Object.keys(lookup.low || lookup.moderate || lookup.high || {});
    if (!featureKeys.length) return { chartData: EMPTY_FEATURES, hasData: false };

    const FEATURE_LABELS = {
        safe_risk: "Safe Risk",
        condom_refusals: "Condom Refusals",
        casual_encounters: "Casual Encounters",
        skip_testing: "Skip Testing",
        substance_use: "Substance Use",
        peer_pressure: "Peer Pressure",
        delay_help: "Delay Help",
    };

    return {
        chartData: featureKeys.map((key) => ({
            feature: FEATURE_LABELS[key] || key,
            Low: parseFloat((lookup.low?.[key] || 0).toFixed(4)),
            Moderate: parseFloat((lookup.moderate?.[key] || 0).toFixed(4)),
            High: parseFloat((lookup.high?.[key] || 0).toFixed(4)),
        })),
        hasData: true,
    };
}

// ── Stat Card ──────────────────────────────────────────────────────────────

function StatCard({ label, value, sub, color }) {
    return (
        <div className="border border-[#ead8d8] rounded-xl p-4 bg-white">
            <p className="text-xs text-[#666] mb-1">{label}</p>
            <p className="text-2xl font-extrabold" style={{ color }}>{value}</p>
            {sub && <p className="text-xs text-[#999] mt-1">{sub}</p>}
        </div>
    );
}

// ── Main Component ─────────────────────────────────────────────────────────

function PlayerAnalyticsThread({ thread, onBack, onViewReport }) {
    const [period, setPeriod] = useState("");
    const [dateStart, setDateStart] = useState("");
    const [dateEnd, setDateEnd] = useState("");
    const [filters, setFilters] = useState({});
    const [initialized, setInitialized] = useState(false);

    const { data: response, isLoading, isError } = useQuery({
        queryKey: ["threadAnalytics", thread.thread_id, filters],
        queryFn: () => analyticsService.getThreadAnalytics(thread.thread_id, filters),
        retry: 1,
    });

    const analytics = response?.data || null;
    const llm = analytics?.llm_insight || null;
    const graphs = llm?.graphs || {};
    const insightDate = analytics?.llm_insight?.insight_created_at || null;
    const reportId = response?.data?.report_id || null;

    useEffect(() => {
        if (analytics && !initialized) {
            setPeriod(analytics.period_name || "");
            setDateStart(analytics.date_start || "");
            setDateEnd(analytics.date_end || "");
            setInitialized(true);
        }
    }, [analytics, initialized]);

    // Build chart datasets
    const dist = buildDistData(analytics);
    const ageGroup = buildAgeGroupData(analytics?.age_groups);
    const sex = buildSexData(analytics?.sexes);
    const location = buildLocationData(analytics?.locations);
    const features = buildFeatureData(analytics?.risk_level_feature_averages);

    const handleApply = () => setFilters({ period, dateStart, dateEnd });
    const handleReset = () => {
        setPeriod(""); setDateStart(""); setDateEnd("");
        setFilters({});
    };

    const total = analytics?.total_session || 0;
    const highCnt = analytics?.high_risk_count || 0;
    const modCnt = analytics?.moderate_risk_count || 0;
    const lowCnt = analytics?.low_risk_count || 0;

    const highPct = total ? ((highCnt / total) * 100).toFixed(1) : "0.0";
    const modPct = total ? ((modCnt / total) * 100).toFixed(1) : "0.0";
    const lowPct = total ? ((lowCnt / total) * 100).toFixed(1) : "0.0";

    return (
        <div className="space-y-6">

            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-[#8A1B1B]">{thread.thread_name}</h1>
                    {thread.thread_desc && (
                        <p className="text-sm text-[#666] mt-1">{thread.thread_desc}</p>
                    )}
                </div>
                <button onClick={onBack} className={DS.btnOutline}>← Back</button>
            </div>

            {/* Filters + View Full Report */}
            <div className="flex items-center justify-between gap-4">
                <div className={DS.filterRow}>
                    <Filter className={DS.filterIcon} />
                    <select
                        value={period}
                        onChange={(e) => setPeriod(e.target.value)}
                        className={DS.selectInput}
                    >
                        <option value="">Select Period</option>
                        <option value="monthly">Monthly</option>
                        <option value="half_yearly">Half-Yearly</option>
                        <option value="yearly">Yearly</option>
                    </select>
                    <input
                        type="date"
                        value={dateStart}
                        onChange={(e) => setDateStart(e.target.value)}
                        className={DS.selectInput}
                    />
                    <input
                        type="date"
                        value={dateEnd}
                        onChange={(e) => setDateEnd(e.target.value)}
                        className={DS.selectInput}
                    />
                    <button onClick={handleApply} className={DS.btnPrimary}>Apply</button>
                    <button
                        onClick={() => {
                            setPeriod(analytics?.period_name || "");
                            setDateStart(analytics?.date_start || "");
                            setDateEnd(analytics?.date_end || "");
                            setFilters({});
                        }}
                        className={DS.btnReset}
                    >
                        <RotateCcw className="w-4 h-4" /> Reset
                    </button>
                </div>
                {onViewReport && reportId && (
                    <button
                        onClick={() => onViewReport(reportId)}
                        className="whitespace-nowrap px-4 py-2 bg-[#317C40] hover:bg-[#255e30]
                            text-white text-sm font-semibold rounded-lg transition"
                    >
                        View Full Report
                    </button>
                )}
            </div>

            {/* Loading / Error */}
            {isLoading && <p className={DS.tableLoading}>Loading analytics...</p>}
            {isError && <p className={DS.tableError}>Error loading analytics.</p>}

            {/* Stat Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <StatCard label="Total Assessments" value={total.toLocaleString()} color="#333" />
                <StatCard label="High Risk" value={`${highPct}%`} sub={`${highCnt} sessions`} color={RISK_COLORS.high} />
                <StatCard label="Moderate Risk" value={`${modPct}%`} sub={`${modCnt} sessions`} color={RISK_COLORS.moderate} />
                <StatCard label="Low Risk" value={`${lowPct}%`} sub={`${lowCnt} sessions`} color={RISK_COLORS.low} />
            </div>

            {/* ── Chart 1: Distribution of Behavioral Risk Levels ── */}
            <ChartSection
                title="Distribution of Behavioral Risk Levels"
                insight={graphs.risk_distribution}
                generatedAt={insightDate}
            >
                {!dist.hasData && (
                    <p className="text-xs text-[#aaa] italic text-center mb-2">
                        No session data available yet.
                    </p>
                )}
                <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                        <Pie
                            data={dist.chartData}
                            cx="50%"
                            cy="50%"
                            innerRadius={70}
                            outerRadius={120}
                            dataKey="value"
                            label={dist.hasData
                                ? ({ name, percent }) => `${name} ${(percent * 100).toFixed(1)}%`
                                : false
                            }
                        >
                            {dist.chartData.map((entry) => (
                                <Cell
                                    key={entry.name}
                                    fill={
                                        entry.name === "High Risk" ? RISK_COLORS.high
                                            : entry.name === "Moderate Risk" ? RISK_COLORS.moderate
                                                : RISK_COLORS.low
                                    }
                                    opacity={dist.hasData ? 1 : 0.2}
                                />
                            ))}
                        </Pie>
                        <Tooltip />
                        <Legend />
                    </PieChart>
                </ResponsiveContainer>
            </ChartSection>

            {/* ── Chart 2: Behavioral Risk Trend Over Time ── */}
            <ChartSection
                title="Behavioral Risk Trend Over Time"
                insight={graphs.risk_trend}
                generatedAt={insightDate}
            >
                <p className="text-xs text-[#aaa] italic text-center mb-2">
                    Trend data becomes available after multiple reporting periods.
                </p>
                <ResponsiveContainer width="100%" height={280}>
                    <LineChart data={EMPTY_TREND} margin={{ top: 10, right: 20, left: 0, bottom: 10 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                        <XAxis dataKey="period" tick={{ fontSize: 12, fill: "#555" }} />
                        <YAxis tick={{ fontSize: 12, fill: "#555" }} />
                        <Tooltip content={<RiskTooltip />} />
                        <Legend />
                        <Line type="monotone" dataKey="High" stroke={RISK_COLORS.high} strokeWidth={2} dot={{ r: 4 }} />
                        <Line type="monotone" dataKey="Moderate" stroke={RISK_COLORS.moderate} strokeWidth={2} dot={{ r: 4 }} />
                        <Line type="monotone" dataKey="Low" stroke={RISK_COLORS.low} strokeWidth={2} dot={{ r: 4 }} />
                    </LineChart>
                </ResponsiveContainer>
            </ChartSection>

            {/* ── Chart 3: Risk Level Distribution by Age Group ── */}
            <ChartSection
                title="Risk Level Distribution by Age Group"
                insight={graphs.age_group_vs_risk}
                generatedAt={insightDate}
            >
                {!ageGroup.hasData && (
                    <p className="text-xs text-[#aaa] italic text-center mb-2">
                        No age group data available yet.
                    </p>
                )}
                <ResponsiveContainer width="100%" height={280}>
                    <BarChart
                        data={ageGroup.chartData}
                        layout="vertical"
                        margin={{ top: 10, right: 20, left: 60, bottom: 10 }}
                    >
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                        <XAxis type="number" tick={{ fontSize: 12, fill: "#555" }} />
                        <YAxis type="category" dataKey="name" tick={{ fontSize: 12, fill: "#555" }} />
                        <Tooltip content={<RiskTooltip />} />
                        <Legend />
                        <Bar dataKey="High" fill={RISK_COLORS.high} opacity={ageGroup.hasData ? 1 : 0.2} />
                        <Bar dataKey="Moderate" fill={RISK_COLORS.moderate} opacity={ageGroup.hasData ? 1 : 0.2} />
                        <Bar dataKey="Low" fill={RISK_COLORS.low} opacity={ageGroup.hasData ? 1 : 0.2} />
                    </BarChart>
                </ResponsiveContainer>
            </ChartSection>

            {/* ── Chart 4: Risk Level Distribution by Sex ── */}
            <ChartSection
                title="Risk Level Distribution by Sex"
                insight={graphs.sex_vs_risk}
                generatedAt={insightDate}
            >
                {!sex.hasData && (
                    <p className="text-xs text-[#aaa] italic text-center mb-2">
                        No sex breakdown data available yet.
                    </p>
                )}
                <ResponsiveContainer width="100%" height={200}>
                    <BarChart
                        data={sex.chartData}
                        layout="vertical"
                        margin={{ top: 10, right: 20, left: 60, bottom: 10 }}
                    >
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                        <XAxis type="number" tick={{ fontSize: 12, fill: "#555" }} />
                        <YAxis type="category" dataKey="name" tick={{ fontSize: 12, fill: "#555" }} />
                        <Tooltip content={<RiskTooltip />} />
                        <Legend />
                        <Bar dataKey="High" fill={RISK_COLORS.high} opacity={sex.hasData ? 1 : 0.2} />
                        <Bar dataKey="Moderate" fill={RISK_COLORS.moderate} opacity={sex.hasData ? 1 : 0.2} />
                        <Bar dataKey="Low" fill={RISK_COLORS.low} opacity={sex.hasData ? 1 : 0.2} />
                    </BarChart>
                </ResponsiveContainer>
            </ChartSection>

            {/* ── Chart 5: Risk Level Distribution by Location ── */}
            <ChartSection
                title="Risk Level Distribution by Location"
                insight={graphs.location_vs_risk}
                generatedAt={insightDate}
            >
                {!location.hasData && (
                    <p className="text-xs text-[#aaa] italic text-center mb-2">
                        No location data available yet.
                    </p>
                )}
                <ResponsiveContainer width="100%" height={Math.max(200, (location.chartData.length * 40))}>
                    <BarChart
                        data={location.chartData}
                        layout="vertical"
                        margin={{ top: 10, right: 20, left: 100, bottom: 10 }}
                    >
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                        <XAxis type="number" tick={{ fontSize: 12, fill: "#555" }} />
                        <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: "#555" }} width={95} />
                        <Tooltip content={<RiskTooltip />} />
                        <Legend />
                        <Bar dataKey="High" fill={RISK_COLORS.high} opacity={location.hasData ? 1 : 0.2} />
                        <Bar dataKey="Moderate" fill={RISK_COLORS.moderate} opacity={location.hasData ? 1 : 0.2} />
                        <Bar dataKey="Low" fill={RISK_COLORS.low} opacity={location.hasData ? 1 : 0.2} />
                    </BarChart>
                </ResponsiveContainer>
            </ChartSection>

            {/* ── Chart 6: Average Behavioral Feature Values by Risk Level ── */}
            <ChartSection
                title="Average Behavioral Feature Values by Risk Level"
                insight={graphs.average_features}
                generatedAt={insightDate}
            >
                {!features.hasData && (
                    <p className="text-xs text-[#aaa] italic text-center mb-2">
                        No feature data available yet.
                    </p>
                )}
                <ResponsiveContainer width="100%" height={360}>
                    <BarChart
                        data={features.chartData}
                        margin={{ top: 10, right: 20, left: 0, bottom: 80 }}
                    >
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                        <XAxis
                            dataKey="feature"
                            tick={{ fontSize: 11, fill: "#555" }}
                            angle={-35}
                            textAnchor="end"
                            interval={0}
                        />
                        <YAxis
                            domain={[0, 1]}
                            tick={{ fontSize: 12, fill: "#555" }}
                            tickFormatter={(v) => v.toFixed(1)}
                        />
                        <Tooltip content={<RiskTooltip />} />
                        <Legend verticalAlign="top" wrapperStyle={{ paddingBottom: 10 }} />
                        <Bar dataKey="Low" fill={FEATURE_COLORS.low} opacity={features.hasData ? 1 : 0.2} />
                        <Bar dataKey="Moderate" fill={FEATURE_COLORS.moderate} opacity={features.hasData ? 1 : 0.2} />
                        <Bar dataKey="High" fill={FEATURE_COLORS.high} opacity={features.hasData ? 1 : 0.2} />
                    </BarChart>
                </ResponsiveContainer>
            </ChartSection>

            {/* Thread Summary */}
            {llm?.thread_summary && (
                <div className="bg-[#fff8f0] border-l-4 border-[#8A1B1B] rounded-r-lg p-5">
                    <p className="text-xs font-bold text-[#8A1B1B] uppercase mb-2">Thread Summary</p>
                    <p className="text-sm text-[#333] leading-relaxed">{llm.thread_summary}</p>
                </div>
            )}
        </div>
    );
}

export default PlayerAnalyticsThread;