import { useState, useEffect } from "react";
import {
    PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer,
    LineChart, Line, XAxis, YAxis, CartesianGrid,
    BarChart, Bar,
} from "recharts";

// ── Responsive helpers ─────────────────────────────────────────────────────

// True below the Tailwind `sm` breakpoint (640px). Charts use it to switch to
// phone-friendly layouts, since recharts can't react to CSS breakpoints.
function useIsMobile(breakpoint = 640) {
    const query = `(max-width: ${breakpoint - 1}px)`;
    const [isMobile, setIsMobile] = useState(
        () => typeof window !== "undefined" && window.matchMedia(query).matches
    );
    useEffect(() => {
        const mq = window.matchMedia(query);
        const onChange = (e) => setIsMobile(e.matches);
        setIsMobile(mq.matches);
        mq.addEventListener("change", onChange);
        return () => mq.removeEventListener("change", onChange);
    }, [query]);
    return isMobile;
}

const truncate = (s, n) =>
    typeof s === "string" && s.length > n ? `${s.slice(0, n - 1)}…` : s;

const TICK = { fontSize: 11, fill: "#555" };

// Recharts (v3) sorts legend/tooltip items alphabetically by default.
// Force the risk order Low → Moderate → High everywhere.
const RISK_ORDER = ["low", "moderate", "high"];
const riskRank = (name) => {
    const i = RISK_ORDER.findIndex((k) => String(name).toLowerCase().startsWith(k));
    return i === -1 ? RISK_ORDER.length : i;
};
const legendSorter = (item) => riskRank(item.value);
const tooltipSorter = (item) => riskRank(item.name);

// Age groups: "<15" first, then by the first number in the label (15-24, 25-34, 50+ ...).
const ageRank = (name) => {
    const s = String(name).trim();
    if (s.startsWith("<")) return -1;
    const n = parseInt(s.match(/\d+/)?.[0], 10);
    return Number.isNaN(n) ? Number.MAX_SAFE_INTEGER : n;
};

// Locations: A–Z, with "Unknown" always last.
const isUnknown = (name) => String(name).trim().toLowerCase() === "unknown";
const compareLocations = (a, b) => {
    if (isUnknown(a) !== isUnknown(b)) return isUnknown(a) ? 1 : -1;
    return String(a).localeCompare(String(b), undefined, { sensitivity: "base" });
};

// Shared feature order so "Average Behavioral Feature Values by Risk Level" and
// "Behavioral Feature Rates by In-Game Location" show the same X labels order.
// (safe_risk / safe_choice_count are the same concept in the two datasets.)
const FEATURE_KEY_ORDER = [
    "condom_refusals",
    "casual_encounters",
    "skip_testing",
    "peer_pressure",
    "substance_use",
    "delay_help",
    "safe_risk",
];
const featureRank = (key) => {
    const i = FEATURE_KEY_ORDER.indexOf(key);
    return i === -1 ? FEATURE_KEY_ORDER.length : i;
};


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
        chartData: ageGroups
            .map((ag) => ({
                name: ag.age_group_name,
                Low: ag.age_group_low_risk_count || 0,
                Moderate: ag.age_group_moderate_risk_count || 0,
                High: ag.age_group_high_risk_count || 0,
            }))
            .sort((a, b) => ageRank(a.name) - ageRank(b.name)),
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
        chartData: locations
            .map((l) => ({
                name: l.loc_city,
                Low: l.loc_low_risk_count || 0,
                Moderate: l.loc_moderate_risk_count || 0,
                High: l.loc_high_risk_count || 0,
            }))
            .sort((a, b) => compareLocations(a.name, b.name)),
        hasData: true,
    };
}

export function buildFeatureData(riskLevelFeatureAverages) {
    if (!riskLevelFeatureAverages?.length) return { chartData: EMPTY_FEATURES, hasData: false };

    const lookup = {};
    riskLevelFeatureAverages.forEach((rlf) => {
        lookup[rlf.risk_lvl_name] = rlf.risk_lvl_features_ave_json || {};
    });

    const featureKeys = Object.keys(lookup.low || lookup.moderate || lookup.high || {})
        .sort((a, b) => featureRank(a) - featureRank(b));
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
    const isMobile = useIsMobile();

    const bars = locations.map((loc, i) => (
        <Bar
            key={loc}
            dataKey={loc}
            fill={LOCATION_BEHAVIOR_COLORS[i % LOCATION_BEHAVIOR_COLORS.length]}
            opacity={hasData ? 1 : 0.2}
        />
    ));

    // Phone: horizontal bars, feature names on the left (no angled labels).
    if (isMobile) {
        const perFeature = Math.max(1, locations.length) * 16 + 24;
        return (
            <ResponsiveContainer width="100%" height={data.length * perFeature + 60}>
                <BarChart
                    data={data}
                    layout="vertical"
                    margin={{ top: 5, right: 12, left: 0, bottom: 5 }}
                >
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis
                        type="number"
                        domain={[0, 1]}
                        tick={TICK}
                        tickFormatter={(v) => `${(v * 100).toFixed(0)}%`}
                    />
                    <YAxis
                        type="category"
                        dataKey="feature"
                        tick={TICK}
                        width={92}
                        interval={0}
                        tickFormatter={(v) => truncate(v, 14)}
                    />
                    <Tooltip content={<LocationBehaviorTooltip />} />
                    <Legend verticalAlign="top" wrapperStyle={{ fontSize: 12, paddingBottom: 8 }} />
                    {bars}
                </BarChart>
            </ResponsiveContainer>
        );
    }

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
                {bars}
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
    const isMobile = useIsMobile();
    const total = data.reduce((sum, d) => sum + d.value, 0);

    // Phone: no outside labels (they get clipped); percentages go in the legend.
    const legendFormatter = (value) => {
        if (!hasData || !total) return value;
        const item = data.find((d) => d.name === value);
        return `${value} ${(((item?.value || 0) / total) * 100).toFixed(1)}%`;
    };

    return (
        <ResponsiveContainer width="100%" height={isMobile ? 270 : 300}>
            <PieChart>
                <Pie
                    data={data}
                    cx="50%"
                    cy={isMobile ? "45%" : "50%"}
                    innerRadius={isMobile ? 45 : 70}
                    outerRadius={isMobile ? 85 : 120}
                    dataKey="value"
                    label={hasData && !isMobile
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
                <Legend itemSorter={legendSorter}
                    formatter={isMobile ? legendFormatter : undefined}
                    wrapperStyle={isMobile ? { fontSize: 12 } : undefined}
                />
            </PieChart>
        </ResponsiveContainer>
    );
}

export function TrendChart() {
    const isMobile = useIsMobile();
    return (
        <ResponsiveContainer width="100%" height={isMobile ? 240 : 280}>
            <LineChart
                data={EMPTY_TREND}
                margin={{ top: 10, right: isMobile ? 12 : 20, left: 0, bottom: 10 }}
            >
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="period" tick={{ fontSize: 12, fill: "#555" }} />
                <YAxis tick={{ fontSize: 12, fill: "#555" }} width={isMobile ? 32 : 60} />
                <Tooltip content={<RiskTooltip />} itemSorter={tooltipSorter} />
                <Legend itemSorter={legendSorter} wrapperStyle={isMobile ? { fontSize: 12 } : undefined} />
                <Line type="monotone" dataKey="Low" stroke={RISK_COLORS.low} strokeWidth={2} dot={{ r: 4 }} />
                <Line type="monotone" dataKey="Moderate" stroke={RISK_COLORS.moderate} strokeWidth={2} dot={{ r: 4 }} />
                <Line type="monotone" dataKey="High" stroke={RISK_COLORS.high} strokeWidth={2} dot={{ r: 4 }} />
            </LineChart>
        </ResponsiveContainer>
    );
}

// Shared: horizontal grouped bars (age group, sex, location).
// Phone drops the large left margin and gives the category axis a fixed width.
function RiskBarsHorizontal({ data, hasData, height, mobileHeight, axisWidth, mobileAxisWidth, desktopLeft, tickSize = 12, maxLabel = 14 }) {
    const isMobile = useIsMobile();
    return (
        <ResponsiveContainer width="100%" height={isMobile ? mobileHeight : height}>
            <BarChart
                data={data}
                layout="vertical"
                margin={isMobile
                    ? { top: 5, right: 12, left: 0, bottom: 5 }
                    : { top: 10, right: 20, left: desktopLeft, bottom: 10 }}
            >
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis type="number" tick={{ fontSize: 12, fill: "#555" }} allowDecimals={false} />
                <YAxis
                    type="category"
                    dataKey="name"
                    tick={{ fontSize: isMobile ? 11 : tickSize, fill: "#555" }}
                    width={isMobile ? mobileAxisWidth : axisWidth}
                    interval={0}
                    tickFormatter={isMobile ? (v) => truncate(v, maxLabel) : undefined}
                />
                <Tooltip content={<RiskTooltip />} itemSorter={tooltipSorter} />
                <Legend itemSorter={legendSorter} wrapperStyle={isMobile ? { fontSize: 12 } : undefined} />
                <Bar dataKey="Low" fill={RISK_COLORS.low} opacity={hasData ? 1 : 0.2} />
                <Bar dataKey="Moderate" fill={RISK_COLORS.moderate} opacity={hasData ? 1 : 0.2} />
                <Bar dataKey="High" fill={RISK_COLORS.high} opacity={hasData ? 1 : 0.2} />
            </BarChart>
        </ResponsiveContainer>
    );
}

export function AgeGroupChart({ data, hasData }) {
    return (
        <RiskBarsHorizontal
            data={data}
            hasData={hasData}
            height={280}
            mobileHeight={Math.max(280, data.length * 68)}
            axisWidth={60}
            mobileAxisWidth={44}
            desktopLeft={60}
        />
    );
}

export function SexChart({ data, hasData }) {
    return (
        <RiskBarsHorizontal
            data={data}
            hasData={hasData}
            height={200}
            mobileHeight={Math.max(200, data.length * 80)}
            axisWidth={60}
            mobileAxisWidth={52}
            desktopLeft={60}
        />
    );
}

export function LocationChart({ data, hasData }) {
    return (
        <RiskBarsHorizontal
            data={data}
            hasData={hasData}
            height={Math.max(200, data.length * 40)}
            mobileHeight={Math.max(220, data.length * 64)}
            axisWidth={95}
            mobileAxisWidth={84}
            desktopLeft={100}
            tickSize={11}
            maxLabel={13}
        />
    );
}

export function FeatureChart({ data, hasData }) {
    const isMobile = useIsMobile();
    const bars = (
        <>
            <Bar dataKey="Low" fill={FEATURE_COLORS.low} opacity={hasData ? 1 : 0.2} />
            <Bar dataKey="Moderate" fill={FEATURE_COLORS.moderate} opacity={hasData ? 1 : 0.2} />
            <Bar dataKey="High" fill={FEATURE_COLORS.high} opacity={hasData ? 1 : 0.2} />
        </>
    );

    // Phone: horizontal bars with feature names on the left (no angled labels).
    if (isMobile) {
        return (
            <ResponsiveContainer width="100%" height={Math.max(320, data.length * 72 + 40)}>
                <BarChart
                    data={data}
                    layout="vertical"
                    margin={{ top: 5, right: 12, left: 0, bottom: 5 }}
                >
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis type="number" domain={[0, 1]} tick={TICK} tickFormatter={(v) => v.toFixed(1)} />
                    <YAxis
                        type="category"
                        dataKey="feature"
                        tick={TICK}
                        width={92}
                        interval={0}
                        tickFormatter={(v) => truncate(v, 14)}
                    />
                    <Tooltip content={<RiskTooltip />} itemSorter={tooltipSorter} />
                    <Legend itemSorter={legendSorter} verticalAlign="top" wrapperStyle={{ fontSize: 12, paddingBottom: 8 }} />
                    {bars}
                </BarChart>
            </ResponsiveContainer>
        );
    }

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
                <Tooltip content={<RiskTooltip />} itemSorter={tooltipSorter} />
                <Legend itemSorter={legendSorter} verticalAlign="top" wrapperStyle={{ paddingBottom: 10 }} />
                {bars}
            </BarChart>
        </ResponsiveContainer>
    );
}

// ── Age Group × Sex ────────────────────────────────────────────────────────
// Reads analytics.age_sex_groups (AgeSexGroup rows). One stacked bar per age
// group (Low / Moderate / High, same colours as the other risk charts). Hovering
// a bar shows the Male / Female breakdown, each with its own risk counts.

const SEX_LABELS = ["Male", "Female"];

export const EMPTY_AGE_SEX = ["<15", "15-24", "25-34", "35-49", "50+"].map((name) => ({
    name, High: 0, Moderate: 0, Low: 0,
}));

export function buildAgeSexData(rows) {
    if (!rows?.length) return { chartData: EMPTY_AGE_SEX, hasData: false };

    const byAge = {};
    rows.forEach((r) => {
        const age = r.age_sex_age_group_name;
        const sex = String(r.age_sex_sex_name).toLowerCase() === "female" ? "Female" : "Male";
        const entry = (byAge[age] ||= { name: age, Low: 0, Moderate: 0, High: 0 });

        const low = r.age_sex_low_risk_count || 0;
        const moderate = r.age_sex_moderate_risk_count || 0;
        const high = r.age_sex_high_risk_count || 0;

        entry.Low += low;
        entry.Moderate += moderate;
        entry.High += high;
        entry[`_raw_${sex}`] = { total: low + moderate + high, low, moderate, high };
    });

    return {
        chartData: Object.values(byAge).sort((a, b) => ageRank(a.name) - ageRank(b.name)),
        hasData: true,
    };
}

export function AgeSexTooltip({ active, payload, label }) {
    if (!active || !payload?.length) return null;
    const row = payload[0].payload;
    const total = row.Low + row.Moderate + row.High;

    return (
        <div className="bg-[#222] text-white text-xs rounded-lg px-3 py-2 shadow-xl space-y-1.5">
            <p className="font-bold">
                {label}
                <span className="font-normal opacity-70"> · {total.toLocaleString()} sessions</span>
            </p>
            <p className="opacity-70">
                Low {row.Low} · Moderate {row.Moderate} · High {row.High}
            </p>
            {SEX_LABELS.map((sex) => {
                const raw = row[`_raw_${sex}`];
                return (
                    <div key={sex}>
                        <p>
                            {sex}: <span className="font-semibold">{(raw?.total ?? 0).toLocaleString()}</span>
                        </p>
                        {raw && (
                            <p className="opacity-70 pl-2">
                                Low {raw.low} · Moderate {raw.moderate} · High {raw.high}
                            </p>
                        )}
                    </div>
                );
            })}
        </div>
    );
}

export function AgeSexChart({ data, hasData }) {
    const isMobile = useIsMobile();
    const fade = hasData ? 1 : 0.2;

    return (
        <ResponsiveContainer width="100%" height={isMobile ? Math.max(280, data.length * 68) : 280}>
            <BarChart
                data={data}
                layout="vertical"
                margin={isMobile
                    ? { top: 5, right: 12, left: 0, bottom: 5 }
                    : { top: 10, right: 20, left: 60, bottom: 10 }}
            >
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis type="number" tick={{ fontSize: 12, fill: "#555" }} allowDecimals={false} />
                <YAxis
                    type="category"
                    dataKey="name"
                    tick={{ fontSize: isMobile ? 11 : 12, fill: "#555" }}
                    width={isMobile ? 44 : 60}
                    interval={0}
                />
                <Tooltip content={<AgeSexTooltip />} cursor={{ fill: "rgba(0,0,0,0.04)" }} />
                <Legend itemSorter={legendSorter} wrapperStyle={isMobile ? { fontSize: 12 } : undefined} />
                <Bar dataKey="Low" stackId="risk" fill={RISK_COLORS.low} opacity={fade} />
                <Bar dataKey="Moderate" stackId="risk" fill={RISK_COLORS.moderate} opacity={fade} />
                <Bar dataKey="High" stackId="risk" fill={RISK_COLORS.high} opacity={fade} />
            </BarChart>
        </ResponsiveContainer>
    );
}
