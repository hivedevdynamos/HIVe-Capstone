import { useState, useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Filter, RotateCcw } from "lucide-react";
import { DS, formatDate } from "../../../styles/adminDesignSystem";
import analyticsService from "../../../services/admin/analyticsReportsService";
import ConfirmModal from "../shared/ConfirmModal";
import {
    RISK_COLORS,
    buildDistData,
    buildAgeGroupData,
    buildSexData,
    buildLocationData,
    buildFeatureData,
    buildLocationBehaviorData,
    DistributionChart,
    TrendChart,
    AgeGroupChart,
    SexChart,
    LocationChart,
    FeatureChart,
    LocationBehaviorChart,
} from "./RiskCharts";

// ── Insight box ────────────────────────────────────────────────────────────

function InsightBox({ text, generatedAt }) {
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
            <div className="flex items-center gap-2 mb-2">
                <span className="inline-flex items-center gap-1.5 bg-[#317C40] text-white
                    text-xs font-semibold px-2.5 py-1 rounded-full">
                    Google Gemini 3.6 Flash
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
                        <span className="font-semibold">Insights: </span>{text.insight}
                    </p>
                    {text.recommendation && (
                        <p className="text-sm text-[#333] leading-relaxed">
                            <span className="font-semibold">Recommendation: </span>{text.recommendation}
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

function PlayerAnalyticsThread({ thread, onBack, onViewReport, onViewRawData }) {
    const [period, setPeriod] = useState("");
    const [dateStart, setDateStart] = useState("");
    const [dateEnd, setDateEnd] = useState("");
    const [filters, setFilters] = useState({});
    const [initialized, setInitialized] = useState(false);
    const [isRegenerating, setIsRegenerating] = useState(false);
    const [showRegenerateModal, setShowRegenerateModal] = useState(false);
    const queryClient = useQueryClient();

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
    const initialReportRef = useRef(null);
    const isDefaultReport = reportId === initialReportRef.current?.reportId;

    useEffect(() => {
        if (analytics && !initialized) {
            initialReportRef.current = {
                period:    analytics.period_name || "",
                dateStart: analytics.date_start  || "",
                dateEnd:   analytics.date_end    || "",
                reportId:  analytics.report_id, 
            };
            setPeriod(initialReportRef.current.period);
            setDateStart(initialReportRef.current.dateStart);
            setDateEnd(initialReportRef.current.dateEnd);
            setInitialized(true);
        }
    }, [analytics, initialized]);

    const handleRegenerateInsight = async () => {
        try {
            setIsRegenerating(true);
            await analyticsService.regenerateInsight(reportId);
            setShowRegenerateModal(false);
            await queryClient.refetchQueries(["threadAnalytics", thread.thread_id]);
        } catch (err) {
            setShowRegenerateModal(false);
            alert("Failed to regenerate insight. Please try again.");
        } finally {
            setIsRegenerating(false);
        }
    };

    const handleApply = () => setFilters({ period, dateStart, dateEnd });

    // Build chart datasets
    const dist     = buildDistData(analytics);
    const ageGroup = buildAgeGroupData(analytics?.age_groups);
    const sex      = buildSexData(analytics?.sexes);
    const location = buildLocationData(analytics?.locations);
    const features = buildFeatureData(analytics?.risk_level_feature_averages);
    const locationBehavior = buildLocationBehaviorData(analytics?.game_location_behaviors);

    const total   = analytics?.total_session || 0;
    const highCnt = analytics?.high_risk_count || 0;
    const modCnt  = analytics?.moderate_risk_count || 0;
    const lowCnt  = analytics?.low_risk_count || 0;

    const highPct = total ? ((highCnt / total) * 100).toFixed(1) : "0.0";
    const modPct  = total ? ((modCnt / total) * 100).toFixed(1) : "0.0";
    const lowPct  = total ? ((lowCnt / total) * 100).toFixed(1) : "0.0";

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
                {/* <button onClick={onBack} className={DS.btnOutline}>← Back</button> */}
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
                            const init = initialReportRef.current || {};
                            setPeriod(init.period || "");
                            setDateStart(init.dateStart || "");
                            setDateEnd(init.dateEnd || "");
                            setFilters({
                                period:    init.period    || "",
                                dateStart: init.dateStart || "",
                                dateEnd:   init.dateEnd   || "",
                            });
                        }}
                        className={DS.btnReset}
                    >
                        <RotateCcw className="w-4 h-4" /> Reset
                    </button>
                </div>
                <div className="flex items-center gap-2">
                    {onViewRawData && (
                        <button
                            onClick={onViewRawData}
                            className="whitespace-nowrap px-4 py-2 bg-white hover:bg-[#f9f0f0]
                                text-[#8A1B1B] text-sm font-semibold rounded-lg border
                                border-[#8A1B1B] transition"
                        >
                            View Raw Data
                        </button>
                    )}
                    {onViewReport && reportId && (
                        <button
                            onClick={() => onViewReport(reportId)}
                            className="whitespace-nowrap px-4 py-2 bg-white hover:bg-[#f0f7f0]
                                text-[#317C40] text-sm font-semibold rounded-lg border
                                border-[#317C40] transition"
                        >
                            View Full Report
                        </button>
                    )}
                    {/* {isDefaultReport && reportId && (
                        <button
                            onClick={() => setShowRegenerateModal(true)}
                            className="whitespace-nowrap px-3 py-1.5 bg-white hover:bg-[#f0f4f8]
                                text-[#1B3A5C] text-xs font-semibold rounded-lg border
                                border-[#1B3A5C] transition"
                        >
                            Regenerate Insight
                        </button>
                    )} */}
                </div>
            </div>

            {/* Loading / Error / Empty */}
            {isLoading && <p className={DS.tableLoading}>Loading analytics...</p>}
            {isError && <p className={DS.tableError}>Error loading analytics.</p>}
            {!isLoading && !isError && !analytics && (
                <div className="border border-[#ead8d8] rounded-xl p-10 bg-white text-center">
                    <p className="text-sm font-semibold text-[#8A1B1B] mb-1">No report available for this period</p>
                    <p className="text-xs text-[#999]">
                        A report hasn't been generated for the selected date range yet.
                        Try a different period or wait until the next report is generated.
                    </p>
                </div>
            )}

            {analytics && (
                <>
                    {/* Stat Cards */}
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                        <StatCard label="Total Assessments" value={total.toLocaleString()} color="#333" />
                        <StatCard label="High Risk" value={`${highPct}%`} sub={`${highCnt} sessions`} color={RISK_COLORS.high} />
                        <StatCard label="Moderate Risk" value={`${modPct}%`} sub={`${modCnt} sessions`} color={RISK_COLORS.moderate} />
                        <StatCard label="Low Risk" value={`${lowPct}%`} sub={`${lowCnt} sessions`} color={RISK_COLORS.low} />
                        <StatCard
                            label="Mean Risk Index"
                            value={analytics?.mean_risk_index !== undefined && analytics.mean_risk_index !== null
                                ? analytics.mean_risk_index.toFixed(2)
                                : "—"
                            }
                            sub="Avg Risk Score (0 = Low, 2 = High)"
                            color="#555"
                        />
                    </div>

                    {/* ── Chart 1 ── */}
                    <ChartSection title="Distribution of Behavioral Risk Levels" insight={graphs.risk_distribution} generatedAt={insightDate}>
                        {!dist.hasData && <p className="text-xs text-[#aaa] italic text-center mb-2">No session data available yet.</p>}
                        <DistributionChart data={dist.chartData} hasData={dist.hasData} />
                    </ChartSection>

                    {/* ── Chart 2 ── */}
                    <ChartSection title="Behavioral Risk Trend Over Time" insight={graphs.risk_trend} generatedAt={insightDate}>
                        <p className="text-xs text-[#aaa] italic text-center mb-2">
                            Trend data becomes available after multiple reporting periods.
                        </p>
                        <TrendChart />
                    </ChartSection>

                    {/* ── Chart 3 ── */}
                    <ChartSection title="Risk Level Distribution by Age Group" insight={graphs.age_group_vs_risk} generatedAt={insightDate}>
                        {!ageGroup.hasData && <p className="text-xs text-[#aaa] italic text-center mb-2">No age group data available yet.</p>}
                        <AgeGroupChart data={ageGroup.chartData} hasData={ageGroup.hasData} />
                    </ChartSection>

                    {/* ── Chart 4 ── */}
                    <ChartSection title="Risk Level Distribution by Sex" insight={graphs.sex_vs_risk} generatedAt={insightDate}>
                        {!sex.hasData && <p className="text-xs text-[#aaa] italic text-center mb-2">No sex breakdown data available yet.</p>}
                        <SexChart data={sex.chartData} hasData={sex.hasData} />
                    </ChartSection>

                    {/* ── Chart 5 ── */}
                    <ChartSection title="Risk Level Distribution by Location" insight={graphs.location_vs_risk} generatedAt={insightDate}>
                        {!location.hasData && <p className="text-xs text-[#aaa] italic text-center mb-2">No location data available yet.</p>}
                        <LocationChart data={location.chartData} hasData={location.hasData} />
                    </ChartSection>

                    {/* ── Chart 6 ── */}
                    <ChartSection title="Average Behavioral Feature Values by Risk Level" insight={graphs.average_features} generatedAt={insightDate}>
                        {!features.hasData && <p className="text-xs text-[#aaa] italic text-center mb-2">No feature data available yet.</p>}
                        <FeatureChart data={features.chartData} hasData={features.hasData} />
                    </ChartSection>

                    {/* ── Chart 7 ── */}
                    <ChartSection title="Behavioral Feature Rates by In-Game Location" insight={graphs.location_behavior} generatedAt={insightDate}>
                        {!locationBehavior.hasData && (
                            <p className="text-xs text-[#aaa] italic text-center mb-2">
                                No in-game location behavior data available yet.
                            </p>
                        )}
                        <LocationBehaviorChart
                            data={locationBehavior.chartData}
                            locations={locationBehavior.locations}
                            hasData={locationBehavior.hasData}
                        />
                    </ChartSection>

                    {/* Thread Summary */}
                    {llm?.thread_summary && (
                        <div className="bg-[#fff8f0] border-l-4 border-[#8A1B1B] rounded-r-lg p-5">
                            <p className="text-xs font-bold text-[#8A1B1B] uppercase mb-2">Thread Summary</p>
                            <p className="text-sm text-[#333] leading-relaxed">{llm.thread_summary}</p>
                        </div>
                    )}
                </>
            )}

            <ConfirmModal
                isOpen={showRegenerateModal}
                onClose={() => !isRegenerating && setShowRegenerateModal(false)}
                onConfirm={handleRegenerateInsight}
                isLoading={isRegenerating}
                title="Regenerate AI Insight?"
                description={[
                    "This will delete the current AI-generated insight and regenerate it using the latest active prompt version.",
                    "The original insight cannot be recovered after regeneration.",
                ]}
                note="Make sure the new prompt version is already active before proceeding."
                itemLabel="Report"
                itemName={`${analytics?.period_name || ""} · ${analytics?.date_start} to ${analytics?.date_end}`}
                confirmLabel="Regenerate"
                loadingLabel="Regenerating..."
            />
        </div>
    );
}

export default PlayerAnalyticsThread;