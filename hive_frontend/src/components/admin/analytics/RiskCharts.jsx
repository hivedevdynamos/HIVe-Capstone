import {
    PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer,
    LineChart, Line, XAxis, YAxis, CartesianGrid,
    BarChart, Bar,
} from "recharts";

// ── Color constants ────────────────────────────────────────────────────────

export const RISK_COLORS = {
    high: "#8A1B1B",
    moderate: "#D4A017",
    low: "#317C40",
    High: "#8A1B1B",
    Moderate: "#D4A017",
    Low: "#317C40",
};

export const FEATURE_COLORS = {
    low: "#317C40",
    moderate: "#D4A017",
    high: "#8A1B1B",
};

// ── Empty placeholder data ─────────────────────────────────────────────────

export const EMPTY_DIST = [
    { name: "Low Risk", value: 0 },
    { name: "Moderate Risk", value: 1 },
    { name: "High Risk", value: 0 },
];

export const EMPTY_AGE_GROUPS = [
    { name: "<15", High: 0, Moderate: 0, Low: 0 },
    { name: "15-24", High: 0, Moderate: 0, Low: 0 },
    { name: "25-34", High: 0, Moderate: 0, Low: 0 },
    { name: "35-49", High: 0, Moderate: 0, Low: 0 },
    { name: "50+", High: 0, Moderate: 0, Low: 0 },
];

export const EMPTY_SEX = [
    { name: "Male", High: 0, Moderate: 0, Low: 0 },
    { name: "Female", High: 0, Moderate: 0, Low: 0 },
];

export const EMPTY_LOCATION = [
    { name: "No Data", High: 0, Moderate: 0, Low: 0 },
];

export const EMPTY_FEATURES = [
    { feature: "Safe Risk", Low: 0, Moderate: 0, High: 0 },
    { feature: "Condom Refusals", Low: 0, Moderate: 0, High: 0 },
    { feature: "Casual Encounters", Low: 0, Moderate: 0, High: 0 },
    { feature: "Skip Testing", Low: 0, Moderate: 0, High: 0 },
    { feature: "Substance Use", Low: 0, Moderate: 0, High: 0 },
    { feature: "Peer Pressure", Low: 0, Moderate: 0, High: 0 },
    { feature: "Delay Help", Low: 0, Moderate: 0, High: 0 },
];

export const EMPTY_TREND = [
    { period: "No Data", High: 0, Moderate: 0, Low: 0 },
];

const LOCATION_DISPLAY_NAMES = {
    "Bar / Club":    "Nightclub",
    "Lodge / Motel": "Motel",
};

// ── Data builders ──────────────────────────────────────────────────────────

export function buildDistData(data) {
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

export function buildAggDistData(agg) {
    const total = (agg.agg_high_risk_count || 0) + (agg.agg_moderate_risk_count || 0) + (agg.agg_low_risk_count || 0);
    if (total === 0) return { chartData: EMPTY_DIST, hasData: false };
    return {
        chartData: [
            { name: "Low Risk", value: agg.agg_low_risk_count || 0 },
            { name: "Moderate Risk", value: agg.agg_moderate_risk_count || 0 },
            { name: "High Risk", value: agg.agg_high_risk_count || 0 },
        ],
        hasData: true,
    };
}

export function buildAgeGroupData(ageGroups) {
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

export function buildSexData(sexes) {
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

export function buildLocationData(locations) {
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

export function buildFeatureData(riskLevelFeatureAverages) {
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

export const LOCATION_BEHAVIOR_COLORS = [
    "#8A1B1B", "#D4A017", "#317C40", "#1B5E8A", "#6A1B8A", "#8A5B1B"
];

export const EMPTY_LOCATION_BEHAVIOR = [
    { location: "No Data", condom_refusals: 0, casual_encounters: 0, skip_testing: 0,
        peer_pressure: 0, substance_use: 0, delay_help: 0 }
];

const LOCATION_BEHAVIOR_FEATURE_KEYS = [
    { key: "condom_refusals",   label: "Condom Refusals" },
    { key: "casual_encounters", label: "Casual Encounters" },
    { key: "skip_testing",      label: "Skip Testing" },
    { key: "peer_pressure",     label: "Peer Pressure" },
    { key: "substance_use",     label: "Substance Use" },
    { key: "delay_help",        label: "Delay Help" },
    { key: "safe_choice_count", label: "Safe Choice" },  
];

export function buildLocationBehaviorData(gameLocationBehaviors) {
    if (!gameLocationBehaviors?.length) return { chartData: EMPTY_LOCATION_BEHAVIOR, locations: [], hasData: false };

    const locations = gameLocationBehaviors.map(g =>
        LOCATION_DISPLAY_NAMES[g.loc_behavior_name] || g.loc_behavior_name
    );

    const chartData = LOCATION_BEHAVIOR_FEATURE_KEYS.map(({ key, label }) => {
        const entry = { feature: label };
        gameLocationBehaviors.forEach(g => {
            const displayName = LOCATION_DISPLAY_NAMES[g.loc_behavior_name] || g.loc_behavior_name;
            const featureData = g.loc_behavior_features_json?.[key];
            entry[displayName] = parseFloat((featureData?.rate || 0).toFixed(4));
            entry[`_raw_${displayName}`] = featureData ? {
                times_chosen: featureData.times_chosen,
                total_opportunities: featureData.total_opportunities,
            } : null;
        });
        return entry;
    });

    return { chartData, locations, hasData: true };
}

export function LocationBehaviorTooltip({ active, payload, label }) {
    if (!active || !payload?.length) return null;
    return (
        <div className="bg-[#222] text-white text-xs rounded-lg px-3 py-2 shadow-xl space-y-1">
            <p className="font-bold mb-1">{label}</p>
            {payload.map((p) => {
                const locData = p.payload[`_raw_${p.name}`];
                return (
                    <p key={p.name}>
                        {p.name}: <span className="font-semibold">{(p.value * 100).toFixed(1)}%</span>
                        {locData && (
                            <span className="opacity-70 ml-1">
                                ({locData.times_chosen}/{locData.total_opportunities})
                            </span>
                        )}
                    </p>
                );
            })}
        </div>
    );
}

export function LocationBehaviorChart({ data, locations, hasData }) {
    return (
        <ResponsiveContainer width="100%" height={380}>
            <BarChart
                data={data}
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
                    tickFormatter={(v) => `${(v * 100).toFixed(0)}%`}
                />
                <Tooltip content={<LocationBehaviorTooltip />} />
                <Legend verticalAlign="top" wrapperStyle={{ paddingBottom: 10 }} />
                {locations.map((loc, i) => (
                    <Bar
                        key={loc}
                        dataKey={loc}
                        fill={LOCATION_BEHAVIOR_COLORS[i % LOCATION_BEHAVIOR_COLORS.length]}
                        opacity={hasData ? 1 : 0.2}
                    />
                ))}
            </BarChart>
        </ResponsiveContainer>
    );
}

// ── Custom Tooltip ─────────────────────────────────────────────────────────

export function RiskTooltip({ active, payload, label }) {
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

// ── Chart Components ───────────────────────────────────────────────────────

export function DistributionChart({ data, hasData }) {
    return (
        <ResponsiveContainer width="100%" height={300}>
            <PieChart>
                <Pie
                    data={data}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={120}
                    dataKey="value"
                    label={hasData
                        ? ({ name, percent }) => `${name} ${(percent * 100).toFixed(1)}%`
                        : false
                    }
                >
                    {data.map((entry) => (
                        <Cell
                            key={entry.name}
                            fill={
                                entry.name === "High Risk" ? RISK_COLORS.high
                                    : entry.name === "Moderate Risk" ? RISK_COLORS.moderate
                                        : RISK_COLORS.low
                            }
                            opacity={hasData ? 1 : 0.2}
                        />
                    ))}
                </Pie>
                <Tooltip />
                <Legend />
            </PieChart>
        </ResponsiveContainer>
    );
}

export function TrendChart() {
    return (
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
    );
}

export function AgeGroupChart({ data, hasData }) {
    return (
        <ResponsiveContainer width="100%" height={280}>
            <BarChart
                data={data}
                layout="vertical"
                margin={{ top: 10, right: 20, left: 60, bottom: 10 }}
            >
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis type="number" tick={{ fontSize: 12, fill: "#555" }} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 12, fill: "#555" }} />
                <Tooltip content={<RiskTooltip />} />
                <Legend />
                <Bar dataKey="High" fill={RISK_COLORS.high} opacity={hasData ? 1 : 0.2} />
                <Bar dataKey="Moderate" fill={RISK_COLORS.moderate} opacity={hasData ? 1 : 0.2} />
                <Bar dataKey="Low" fill={RISK_COLORS.low} opacity={hasData ? 1 : 0.2} />
            </BarChart>
        </ResponsiveContainer>
    );
}

export function SexChart({ data, hasData }) {
    return (
        <ResponsiveContainer width="100%" height={200}>
            <BarChart
                data={data}
                layout="vertical"
                margin={{ top: 10, right: 20, left: 60, bottom: 10 }}
            >
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis type="number" tick={{ fontSize: 12, fill: "#555" }} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 12, fill: "#555" }} />
                <Tooltip content={<RiskTooltip />} />
                <Legend />
                <Bar dataKey="High" fill={RISK_COLORS.high} opacity={hasData ? 1 : 0.2} />
                <Bar dataKey="Moderate" fill={RISK_COLORS.moderate} opacity={hasData ? 1 : 0.2} />
                <Bar dataKey="Low" fill={RISK_COLORS.low} opacity={hasData ? 1 : 0.2} />
            </BarChart>
        </ResponsiveContainer>
    );
}

export function LocationChart({ data, hasData }) {
    return (
        <ResponsiveContainer width="100%" height={Math.max(200, data.length * 40)}>
            <BarChart
                data={data}
                layout="vertical"
                margin={{ top: 10, right: 20, left: 100, bottom: 10 }}
            >
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis type="number" tick={{ fontSize: 12, fill: "#555" }} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: "#555" }} width={95} />
                <Tooltip content={<RiskTooltip />} />
                <Legend />
                <Bar dataKey="High" fill={RISK_COLORS.high} opacity={hasData ? 1 : 0.2} />
                <Bar dataKey="Moderate" fill={RISK_COLORS.moderate} opacity={hasData ? 1 : 0.2} />
                <Bar dataKey="Low" fill={RISK_COLORS.low} opacity={hasData ? 1 : 0.2} />
            </BarChart>
        </ResponsiveContainer>
    );
}

export function FeatureChart({ data, hasData }) {
    return (
        <ResponsiveContainer width="100%" height={360}>
            <BarChart
                data={data}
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
                <Bar dataKey="Low" fill={FEATURE_COLORS.low} opacity={hasData ? 1 : 0.2} />
                <Bar dataKey="Moderate" fill={FEATURE_COLORS.moderate} opacity={hasData ? 1 : 0.2} />
                <Bar dataKey="High" fill={FEATURE_COLORS.high} opacity={hasData ? 1 : 0.2} />
            </BarChart>
        </ResponsiveContainer>
    );
}