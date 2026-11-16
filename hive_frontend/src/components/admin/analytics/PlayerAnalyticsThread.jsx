import { useState, useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { RotateCcw, SearchX } from "lucide-react";
import { DS, formatDate } from "../../../styles/adminDesignSystem";
import analyticsService from "../../../services/admin/analyticsReportsService";
import ConfirmModal from "../shared/ConfirmModal";
import FilterSelect from "../shared/FilterSelect";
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

// ── Constants ─────────────────────────────────────────────────────────────────

const PERIOD_OPTIONS = [
    { value: "",            label: "Select Period" },
    { value: "monthly",     label: "Monthly" },
    { value: "half_yearly", label: "Half-Yearly" },
    { value: "yearly",      label: "Yearly" },
];

const fieldLabel =
    "block text-[10px] font-semibold uppercase tracking-wide text-ink-muted mb-1";
const fieldInput =
    "w-full h-10 px-3 rounded-lg border border-line bg-white text-sm text-ink " +
    "focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand transition";

// ── Insight box ───────────────────────────────────────────────────────────────

function InsightBox({ text, generatedAt }) {
    const isObject = text && typeof text === "object";
    const hasContent = text && (typeof text === "string" || isObject);

    if (!hasContent) return (
        <div className="bg-[#f5f5f5] border-l-4 border-[#ccc] rounded-r-lg p-4 mt-3">
            <p className="text-xs font-bold text-ink-faint uppercase mb-1">LLM-Generated Insight</p>
            <p className="text-sm text-ink-faint italic">Insight not yet available.</p>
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
                    <p className="text-sm text-ink leading-relaxed">
                        <span className="font-semibold">Insights: </span>{text.insight}
                    </p>
                    {text.recommendation && (
                        <p className="text-sm text-ink leading-relaxed">
                            <span className="font-semibold">Recommendation: </span>{text.recommendation}
                        </p>
                    )}
                </div>
            ) : (
                <p className="text-sm text-ink leading-relaxed">{text}</p>
            )}
        </div>
    );
}

// ── Chart section wrapper ─────────────────────────────────────────────────────

function ChartSection({ title, children, insight, generatedAt }) {
    return (
        <div className="border border-line rounded-xl p-4 sm:p-6 bg-white shadow-sm space-y-2">
            <h3 className="text-base font-bold text-brand">{title}</h3>
            {children}
            <InsightBox text={insight} generatedAt={generatedAt} />
        </div>
    );
}

const NoData = ({ children }) => (
    <p className="text-xs text-ink-faint italic text-center mb-2">{children}</p>
);

// ── Stat Card ─────────────────────────────────────────────────────────────────

function StatCard({ label, value, sub, color, className = "" }) {
    return (
        <div className={`border border-line rounded-xl p-4 bg-white shadow-sm ${className}`}>
            <p className="text-xs text-ink-muted mb-1">{label}</p>
            <p className="text-2xl font-extrabold" style={{ color }}>{value}</p>
            {sub && <p className="text-xs text-ink-faint mt-1">{sub}</p>}
        </div>
    );
}

// ── Main Component ────────────────────────────────────────────────────────────

function PlayerAnalyticsThread({ thread, onBack, onViewReport, onViewRawData }) {
    const [period, setPeriod]       = useState("");   // draft
    const [dateStart, setDateStart] = useState("");   // draft
    const [dateEnd, setDateEnd]     = useState("");   // draft
    const [filters, setFilters]     = useState({});   // applied
    const [initialized, setInitialized] = useState(false);
    const [isRegenerating, setIsRegenerating] = useState(false);
    const [showRegenerateModal, setShowRegenerateModal] = useState(false);
    const queryClient = useQueryClient();

    const invalidRange = Boolean(dateStart && dateEnd && dateStart > dateEnd);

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
            await queryClient.refetchQueries({ queryKey: ["threadAnalytics", thread.thread_id] });
        } catch (err) {
            setShowRegenerateModal(false);
            alert("Failed to regenerate insight. Please try again.");
        } finally {
            setIsRegenerating(false);
        }
    };

    const handleApply = () => {
        if (invalidRange) return;
        setFilters({ period, dateStart, dateEnd });
    };

    // Reset goes back to the report the page first loaded with
    const handleReset = () => {
        const init = initialReportRef.current || {};
        setPeriod(init.period || "");
        setDateStart(init.dateStart || "");
        setDateEnd(init.dateEnd || "");
        setFilters({
            period:    init.period    || "",
            dateStart: init.dateStart || "",
            dateEnd:   init.dateEnd   || "",
        });
    };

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

    const showReportBtn = onViewReport && reportId;

    return (
        <div className="space-y-5">

            {/* Header: title + view actions */}
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                    <h1 className="text-2xl font-bold text-brand">{thread.thread_name}</h1>
                    {thread.thread_desc && (
                        <p className="text-sm text-ink-muted mt-1">{thread.thread_desc}</p>
                    )}
                </div>

                {/* {(onViewRawData || showReportBtn) && (
                    <div className="flex flex-wrap items-center gap-2">
                        {onViewRawData && (
                            <button onClick={onViewRawData} className={`${DS.btnOutline} whitespace-nowrap`}>
                                View Raw Data
                            </button>
                        )}
                        {showReportBtn && (
                            <button
                                onClick={() => onViewReport(reportId)}
                                className="flex items-center gap-2 whitespace-nowrap px-4 py-2 bg-white
                                    hover:bg-[#f0f7f0] text-[#317C40] text-sm font-semibold rounded-lg
                                    border border-[#317C40] transition"
                            >
                                View Full Report
                            </button>
                        )}
                        {isDefaultReport && reportId && (
                            <button
                                onClick={() => setShowRegenerateModal(true)}
                                className="whitespace-nowrap px-4 py-2 bg-white hover:bg-[#f0f4f8]
                                    text-[#1B3A5C] text-sm font-semibold rounded-lg border
                                    border-[#1B3A5C] transition"
                            >
                                Regenerate Insight
                            </button>
                        )}
                    </div>
                )} */}
            </div>

            {/* Filter card */}
            <div className="bg-white border border-line rounded-xl p-3 sm:p-4 shadow-sm">
                <div className="grid grid-cols-2 sm:grid-cols-3
                xl:grid-cols-[180px_150px_150px_auto_auto] xl:items-end
                gap-x-2.5 gap-y-2.5">

                    {/* Period */}
                    <div className="col-span-2 sm:col-span-1">
                        <label className={fieldLabel}>Period</label>
                        <FilterSelect
                            value={period}
                            onChange={setPeriod}
                            options={PERIOD_OPTIONS}
                            ariaLabel="Period"
                        />
                    </div>

                    {/* From */}
                    <div>
                        <label className={fieldLabel}>From</label>
                        <input
                            type="date"
                            value={dateStart}
                            max={dateEnd || undefined}
                            onChange={(e) => setDateStart(e.target.value)}
                            className={fieldInput}
                        />
                    </div>

                    {/* To */}
                    <div>
                        <label className={fieldLabel}>To</label>
                        <input
                            type="date"
                            value={dateEnd}
                            min={dateStart || undefined}
                            onChange={(e) => setDateEnd(e.target.value)}
                            className={fieldInput}
                        />
                    </div>

                    {/* Filter Actions */}
                    <div className="col-span-2 sm:col-span-3 xl:col-span-1 flex gap-2">
                        <button
                            onClick={handleApply}
                            disabled={invalidRange}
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

                    {/* Report Actions */}
                    {(onViewRawData || showReportBtn) && (
                        <div className="col-span-2 sm:col-span-3 xl:col-span-1 xl:ml-auto flex gap-2">
                            {onViewRawData && (
                                <button
                                    onClick={onViewRawData}
                                    className={`${DS.btnOutline} flex-1 sm:flex-none whitespace-nowrap
                                        justify-center`}
                                >
                                    View Raw Data
                                </button>
                            )}

                            {showReportBtn && (
                                <button
                                    onClick={() => onViewReport(reportId)}
                                    className="flex-1 sm:flex-none h-10 px-4 flex items-center justify-center
                                        whitespace-nowrap bg-white hover:bg-[#f0f7f0] text-[#317C40]
                                        text-sm font-semibold rounded-lg border border-[#317C40] transition"
                                >
                                    View Full Report
                                </button>
                            )}
                        </div>
                    )}
                </div>

                {invalidRange && (
                    <p className="text-xs text-brand font-medium mt-2">
                        Start date can't be later than end date.
                    </p>
                )}
            </div>

            {/* Loading / Error / Empty */}
            {isLoading && <p className={DS.tableLoading}>Loading analytics...</p>}
            {isError && <p className={DS.tableError}>Error loading analytics.</p>}
            {!isLoading && !isError && !analytics && (
                <div className="border border-line rounded-2xl p-10 bg-white text-center">
                    <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-tint text-brand
                        flex items-center justify-center">
                        <SearchX className="w-7 h-7" />
                    </div>
                    <p className="text-sm font-semibold text-brand mb-1">
                        No report available for this period
                    </p>
                    <p className="text-xs text-ink-faint max-w-sm mx-auto">
                        A report hasn't been generated for the selected date range yet.
                        Try a different period or reset the filters.
                    </p>
                </div>
            )}

            {analytics && (
                <>
                    {/* Stat Cards */}
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-3 sm:gap-4">
                        <StatCard
                            className="col-span-2 md:col-span-1"
                            label="Total Assessments"
                            value={total.toLocaleString()}
                            color="#333"
                        />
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
                        {!dist.hasData && <NoData>No session data available yet.</NoData>}
                        <DistributionChart data={dist.chartData} hasData={dist.hasData} />
                    </ChartSection>

                    {/* ── Chart 2 ── */}
                    <ChartSection title="Behavioral Risk Trend Over Time" insight={graphs.risk_trend} generatedAt={insightDate}>
                        <NoData>Trend data becomes available after multiple reporting periods.</NoData>
                        <TrendChart />
                    </ChartSection>

                    {/* ── Chart 3 ── */}
                    <ChartSection title="Risk Level Distribution by Age Group" insight={graphs.age_group_vs_risk} generatedAt={insightDate}>
                        {!ageGroup.hasData && <NoData>No age group data available yet.</NoData>}
                        <AgeGroupChart data={ageGroup.chartData} hasData={ageGroup.hasData} />
                    </ChartSection>

                    {/* ── Chart 4 ── */}
                    <ChartSection title="Risk Level Distribution by Sex" insight={graphs.sex_vs_risk} generatedAt={insightDate}>
                        {!sex.hasData && <NoData>No sex breakdown data available yet.</NoData>}
                        <SexChart data={sex.chartData} hasData={sex.hasData} />
                    </ChartSection>

                    {/* ── Chart 5 ── */}
                    <ChartSection title="Risk Level Distribution by Location" insight={graphs.location_vs_risk} generatedAt={insightDate}>
                        {!location.hasData && <NoData>No location data available yet.</NoData>}
                        <LocationChart data={location.chartData} hasData={location.hasData} />
                    </ChartSection>

                    {/* ── Chart 6 ── */}
                    <ChartSection title="Average Behavioral Feature Values by Risk Level" insight={graphs.average_features} generatedAt={insightDate}>
                        {!features.hasData && <NoData>No feature data available yet.</NoData>}
                        <FeatureChart data={features.chartData} hasData={features.hasData} />
                    </ChartSection>

                    {/* ── Chart 7 ── */}
                    <ChartSection title="Behavioral Feature Rates by In-Game Location" insight={graphs.location_behavior} generatedAt={insightDate}>
                        {!locationBehavior.hasData && (
                            <NoData>No in-game location behavior data available yet.</NoData>
                        )}
                        <LocationBehaviorChart
                            data={locationBehavior.chartData}
                            locations={locationBehavior.locations}
                            hasData={locationBehavior.hasData}
                        />
                    </ChartSection>

                    {/* Thread Summary */}
                    {llm?.thread_summary && (
                        <div className="bg-[#fff8f0] border-l-4 border-brand rounded-r-lg p-5">
                            <p className="text-xs font-bold text-brand uppercase mb-2">Thread Summary</p>
                            <p className="text-sm text-ink leading-relaxed">{llm.thread_summary}</p>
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