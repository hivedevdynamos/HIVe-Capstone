import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { DS, formatDate } from "../../../styles/adminDesignSystem";
import analyticsService from "../../../services/admin/analyticsReportsService";
import dohDataService from "../../../services/admin/dohDataService";
import DOHDataView from "../doh_data/DOHDataView.jsx";
import {
    buildAggDistData,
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
} from "../analytics/RiskCharts";

// ── Insight Box ────────────────────────────────────────────────────────────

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
            <div className="flex items-center gap-2 mb-3">
                <span className="inline-flex items-center gap-1.5 bg-[#317C40] text-white
                    text-xs font-semibold px-2.5 py-1 rounded-full">
                    Google Gemini 3.5 Flash
                    {generatedAt && (
                        <span className="opacity-80 font-normal">· {formatDate(generatedAt)}</span>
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

// ── Chart Section Wrapper ──────────────────────────────────────────────────

function ChartSection({ title, children, insight, generatedAt }) {
    return (
        <div className="border border-[#ead8d8] rounded-xl p-5 bg-white space-y-2">
            <h4 className="text-sm font-bold text-[#8A1B1B]">{title}</h4>
            {children}
            <InsightBox text={insight} generatedAt={generatedAt} />
        </div>
    );
}

// ── Thread Section ─────────────────────────────────────────────────────────

function ThreadSection({ agg, threadInsight, insightDate }) {
    const graphs  = threadInsight?.graphs || {};
    const summary = threadInsight?.thread_summary;

    const dist     = buildAggDistData(agg);
    const ageGroup = buildAgeGroupData(agg.age_groups);
    const sex      = buildSexData(agg.sexes);
    const location = buildLocationData(agg.locations);
    const features = buildFeatureData(agg.risk_level_feature_averages);
    const locationBehavior = buildLocationBehaviorData(agg.game_location_behaviors);

    return (
        <div className="border border-[#ead8d8] rounded-xl overflow-hidden">

            {/* Thread Header */}
            <div className="bg-[#8A1B1B] text-white px-5 py-3">
                <p className="font-bold text-sm">
                    {agg.thread?.thread_name || `Thread ${agg.thread_id}`}
                </p>
                {agg.thread?.thread_desc && (
                    <p className="text-xs opacity-80 mt-0.5">{agg.thread.thread_desc}</p>
                )}
            </div>

            <div className="p-5 space-y-5">

                {/* Stats */}
                <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-sm">
                    <div className="bg-[#f9f0f0] rounded-lg p-3 text-center">
                        <p className="text-xs text-[#888]">Total Sessions</p>
                        <p className="text-lg font-bold text-[#333]">{agg.agg_total_session}</p>
                    </div>
                    <div className="bg-[#fef9f0] rounded-lg p-3 text-center">
                        <p className="text-xs text-[#888]">High Risk</p>
                        <p className="text-lg font-bold text-[#8A1B1B]">{agg.agg_high_risk_count}</p>
                    </div>
                    <div className="bg-[#fefdf0] rounded-lg p-3 text-center">
                        <p className="text-xs text-[#888]">Moderate Risk</p>
                        <p className="text-lg font-bold text-[#D4A017]">{agg.agg_moderate_risk_count}</p>
                    </div>
                    <div className="bg-[#f0f9f2] rounded-lg p-3 text-center">
                        <p className="text-xs text-[#888]">Low Risk</p>
                        <p className="text-lg font-bold text-[#317C40]">{agg.agg_low_risk_count}</p>
                    </div>
                    <div className="bg-[#f0f0f0] rounded-lg p-3 text-center">
                        <p className="text-xs text-[#888]">Mean Risk Index</p>
                        <p className="text-lg font-bold text-[#555]">
                            {agg.agg_mean_risk_index !== undefined && agg.agg_mean_risk_index !== null
                                ? agg.agg_mean_risk_index.toFixed(2)
                                : "—"
                            }
                        </p>
                    </div>
                </div>

                {/* Charts + Insights */}
                <div className="space-y-4">

                    <ChartSection title="Distribution of Behavioral Risk Levels" insight={graphs.risk_distribution} generatedAt={insightDate}>
                        {!dist.hasData && <p className="text-xs text-[#aaa] italic text-center mb-2">No session data available yet.</p>}
                        <DistributionChart data={dist.chartData} hasData={dist.hasData} />
                    </ChartSection>

                    <ChartSection title="Behavioral Risk Trend Over Time" insight={graphs.risk_trend} generatedAt={insightDate}>
                        <p className="text-xs text-[#aaa] italic text-center mb-2">
                            Trend data becomes available after multiple reporting periods.
                        </p>
                        <TrendChart />
                    </ChartSection>

                    <ChartSection title="Risk Level Distribution by Age Group" insight={graphs.age_group_vs_risk} generatedAt={insightDate}>
                        {!ageGroup.hasData && <p className="text-xs text-[#aaa] italic text-center mb-2">No age group data available yet.</p>}
                        <AgeGroupChart data={ageGroup.chartData} hasData={ageGroup.hasData} />
                    </ChartSection>

                    <ChartSection title="Risk Level Distribution by Sex" insight={graphs.sex_vs_risk} generatedAt={insightDate}>
                        {!sex.hasData && <p className="text-xs text-[#aaa] italic text-center mb-2">No sex breakdown data available yet.</p>}
                        <SexChart data={sex.chartData} hasData={sex.hasData} />
                    </ChartSection>

                    <ChartSection title="Risk Level Distribution by Location" insight={graphs.location_vs_risk} generatedAt={insightDate}>
                        {!location.hasData && <p className="text-xs text-[#aaa] italic text-center mb-2">No location data available yet.</p>}
                        <LocationChart data={location.chartData} hasData={location.hasData} />
                    </ChartSection>

                    <ChartSection title="Average Behavioral Feature Values by Risk Level" insight={graphs.average_features} generatedAt={insightDate}>
                        {!features.hasData && <p className="text-xs text-[#aaa] italic text-center mb-2">No feature data available yet.</p>}
                        <FeatureChart data={features.chartData} hasData={features.hasData} />
                    </ChartSection>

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

                </div>

                {/* Thread Summary */}
                {summary && (
                    <div className="bg-[#fff8f0] border-l-4 border-[#8A1B1B] rounded-r-lg p-4">
                        <p className="text-xs font-bold text-[#8A1B1B] uppercase mb-1">Summary Insight</p>
                        <p className="text-sm text-[#333] leading-relaxed">{summary}</p>
                    </div>
                )}
            </div>
        </div>
    );
}

// ── Main Component ─────────────────────────────────────────────────────────

function ReportDetail({ reportId, onBack }) {
    const [exporting, setExporting] = useState(false);

    const { data: response, isLoading, isError } = useQuery({
        queryKey: ["reportDetail", reportId],
        queryFn: () => analyticsService.getReportDetail(reportId),
        retry: 1,
    });

    const report      = response?.data || null;
    const insightJson = report?.llm_insight?.insight_json || null;
    const insightDate = report?.llm_insight?.insight_created_at || null;
    const threads     = insightJson?.threads || [];

    const findThreadInsight = (threadId) =>
        threads.find((t) => t.thread_id === threadId) || null;

    const handleExport = async () => {
        try {
            setExporting(true);
            await analyticsService.exportReportPdf(reportId);
        } catch (err) {
            console.error("PDF export failed:", err);
        } finally {
            setExporting(false);
        }
    };

    const { data: dohListRes } = useQuery({
        queryKey: ["dohList-report"],
        queryFn: () => dohDataService.getList({ status: "active", page: 1, page_size: 10 }),
        retry: 1,
    });

    const dohDatasets  = dohListRes?.results || [];
    const provinceMeta = dohDatasets.find((d) => d.type === "province");
    const ageGroupMeta = dohDatasets.find((d) => d.type === "age_group");

    const { data: provinceDetailRes } = useQuery({
        queryKey: ["dohProvinceDetail-report", provinceMeta?.case_prov_id],
        queryFn: () => dohDataService.getProvinceDetail(provinceMeta.case_prov_id),
        enabled: !!provinceMeta?.case_prov_id,
        retry: 1,
    });

    const { data: ageGroupDetailRes } = useQuery({
        queryKey: ["dohAgeGroupDetail-report", ageGroupMeta?.case_ag_id],
        queryFn: () => dohDataService.getAgeGroupDetail(ageGroupMeta.case_ag_id),
        enabled: !!ageGroupMeta?.case_ag_id,
        retry: 1,
    });

    const provinceDataset = provinceDetailRes?.data || null;
    const ageGroupDataset = ageGroupDetailRes?.data || null;

    if (isLoading) return <p className={DS.tableLoading}>Loading report...</p>;
    if (isError)   return <p className={DS.tableError}>Error loading report.</p>;
    if (!report)   return null;

    return (
        <div className="space-y-6">

            {/* Header */}
            <div className="flex items-start justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-[#8A1B1B]">
                        Aggregated Behavioral Risk Report
                    </h1>
                    <div className="mt-2 space-y-1 text-sm text-[#555]">
                        <p><span className="font-semibold text-[#333]">Period Type:</span> {report.period?.period_name.toUpperCase()}</p>
                        <p><span className="font-semibold text-[#333]">Risk Model:</span> Ordinal Logistic Regression</p>
                        <p><span className="font-semibold text-[#333]">Date Generated:</span> {formatDate(report.report_created_at)}</p>
                        <p>
                            <span className="font-semibold text-[#333]">For Time Period:</span>{" "}
                            {formatDate(report.report_date_start)} - {formatDate(report.report_date_end)}
                        </p>
                    </div>
                </div>
                <div className="flex gap-3">
                    <button onClick={onBack} className={DS.btnOutline}>← Back</button>
                    <button onClick={handleExport} disabled={exporting} className={DS.btnPrimary}>
                        {exporting ? "Exporting..." : "Export PDF"}
                    </button>
                </div>
            </div>

            {/* Per Thread Sections */}
            <div className="space-y-6">
                {report.aggregated_data?.length === 0 ? (
                    <p className={DS.tableEmpty}>No aggregated data found for this report.</p>
                ) : (
                    report.aggregated_data?.map((agg) => (
                        <ThreadSection
                            key={agg.agg_id}
                            agg={agg}
                            threadInsight={findThreadInsight(agg.thread_id)}
                            insightDate={insightDate}
                        />
                    ))
                )}
            </div>

            {/* DOH Supplementary Section */}
            <div className="border border-[#ead8d8] rounded-xl overflow-hidden">
                <div className="bg-[#555] text-white px-5 py-3 font-bold text-sm">
                    Supplementary DOH Case Data
                </div>
                <div className="p-5 space-y-4">
                    <p className="text-xs text-[#666] italic">
                        Source: DOH Regional Epidemiology &amp; Surveillance Unit.
                        Presented as standalone context — not directly connected to game findings.
                    </p>

                    {provinceDataset ? (
                        <>
                            <DOHDataView dataset={provinceDataset} type="province" readOnly compact />
                            <InsightBox text={insightJson?.doh_data?.province_trend} generatedAt={insightDate} />
                        </>
                    ) : (
                        <p className="text-sm text-[#aaa] italic">No active province dataset available.</p>
                    )}

                    {ageGroupDataset ? (
                        <>
                            <DOHDataView dataset={ageGroupDataset} type="age_group" readOnly compact/>
                            <InsightBox text={insightJson?.doh_data?.age_sex_distribution} generatedAt={insightDate} />
                        </>
                    ) : (
                        <p className="text-sm text-[#aaa] italic">No active age group dataset available.</p>
                    )}
                </div>
            </div>

            {/* Overall Summary */}
            <div className="border border-[#ead8d8] rounded-xl overflow-hidden">
                <div className="bg-[#8A1B1B] text-white px-5 py-3 font-bold text-sm">
                    Overall Summary Insight and Recommendation
                </div>
                <div className="p-5 space-y-3">
                    {insightJson?.overall_summary ? (
                        <div className="bg-[#fff8f0] border-l-4 border-[#8A1B1B] rounded-r-lg p-4">
                            <p className="text-xs font-bold text-[#8A1B1B] uppercase mb-1">Summary</p>
                            <p className="text-sm text-[#333] leading-relaxed">{insightJson.overall_summary}</p>
                        </div>
                    ) : <InsightBox text={null} />}
                    {insightJson?.overall_recommendation ? (
                        <div className="bg-[#f0f7f0] border-l-4 border-[#4a7c4e] rounded-r-lg p-4">
                            <p className="text-xs font-bold text-[#4a7c4e] uppercase mb-1">Recommendation</p>
                            <p className="text-sm text-[#333] leading-relaxed">{insightJson.overall_recommendation}</p>
                        </div>
                    ) : <InsightBox text={null} />}
                </div>
            </div>

        </div>
    );
}

export default ReportDetail;