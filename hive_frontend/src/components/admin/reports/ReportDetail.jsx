import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { DS, formatDate } from "../../../styles/adminDesignSystem";
import analyticsService from "../../../services/admin/analyticsReportsService";

// ── Insight Box ────────────────────────────────────────────────────────────

function InsightBox({ text }) {
    if (!text) return (
        <div className="bg-[#f5f5f5] border-l-4 border-[#ccc] rounded-r-lg p-4 mt-3">
            <p className="text-xs font-bold text-[#999] uppercase mb-1">LLM-Generated Insight</p>
            <p className="text-sm text-[#aaa] italic">Insight not yet available.</p>
        </div>
    );
    return (
        <div className="bg-[#f0f7f0] border-l-4 border-[#4a7c4e] rounded-r-lg p-4 mt-3">
            <p className="text-xs font-bold text-[#4a7c4e] uppercase mb-1">LLM-Generated Insight</p>
            <p className="text-sm text-[#333] leading-relaxed">{text}</p>
        </div>
    );
}

// ── Section Chart List (graphs listed with insight) ────────────────────────

const GRAPH_TITLES = {
    risk_distribution: "Distribution of Behavioral Risk Levels",
    risk_trend: "Behavioral Risk Trend Over Time",
    age_group_vs_risk: "Risk Level Distribution by Age Group",
    sex_vs_risk: "Risk Level Distribution by Sex",
    location_vs_risk: "Risk Level Distribution by Location",
    average_features: "Average Behavioral Feature Values by Risk Level",
};

function ThreadSection({ agg, threadInsight }) {
    const graphs = threadInsight?.graphs || {};
    const summary = threadInsight?.thread_summary;

    return (
        <div className="border border-[#ead8d8] rounded-xl overflow-hidden">

            {/* Thread Header */}
            <div className="bg-[#8A1B1B] text-white px-5 py-3 font-bold text-sm">
                Thread {agg.thread_id}
            </div>

            <div className="p-5 space-y-4">

                {/* Stats */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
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
                </div>

                {/* All Graphs + Insights */}
                <div>
                    <p className="text-xs font-bold text-[#555] uppercase mb-3">
                        All Graphs and their Insights &amp; Recommendations:
                    </p>
                    <div className="space-y-3">
                        {Object.entries(GRAPH_TITLES).map(([key, title]) => (
                            <div key={key}>
                                <p className="text-sm text-[#333]">{title}</p>
                                <InsightBox text={graphs[key]} />
                            </div>
                        ))}
                    </div>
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

    const report = response?.data || null;
    const insightJson = report?.llm_insight?.insight_json || null;
    const threads = insightJson?.threads || [];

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

    if (isLoading) return <p className={DS.tableLoading}>Loading report...</p>;
    if (isError) return <p className={DS.tableError}>Error loading report.</p>;
    if (!report) return null;

    return (
        <div className="space-y-6">

            {/* Header */}
            <div className="flex items-start justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-[#8A1B1B]">
                        Aggregated Behavioral Risk Report
                    </h1>
                    <div className="mt-2 space-y-1 text-sm text-[#555]">
                        <p><span className="font-semibold text-[#333]">Period Type:</span> {report.period?.period_name}</p>
                        <p><span className="font-semibold text-[#333]">Risk Model:</span> Ordinal Logistic Regression</p>
                        <p><span className="font-semibold text-[#333]">Date Generated:</span> {formatDate(report.report_created_at)}</p>
                        <p>
                            <span className="font-semibold text-[#333]">For Time Period:</span>{" "}
                            {formatDate(report.report_date_start)} – {formatDate(report.report_date_end)}
                        </p>
                    </div>
                </div>
                <div className="flex gap-3">
                    <button onClick={onBack} className={DS.btnOutline}>← Back</button>
                    <button
                        onClick={handleExport}
                        disabled={exporting}
                        className={DS.btnPrimary}
                    >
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
                    <div>
                        <p className="text-sm font-semibold text-[#333]">
                            Distribution of HIV/AIDS Cases by Province
                        </p>
                        <InsightBox text={insightJson?.doh_data?.province_trend} />
                    </div>
                    <div>
                        <p className="text-sm font-semibold text-[#333]">
                            Age Group and Sex Distribution of HIV/AIDS Cases
                        </p>
                        <InsightBox text={insightJson?.doh_data?.age_sex_distribution} />
                    </div>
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
                    ) : (
                        <InsightBox text={null} />
                    )}
                    {insightJson?.overall_recommendation ? (
                        <div className="bg-[#f0f7f0] border-l-4 border-[#4a7c4e] rounded-r-lg p-4">
                            <p className="text-xs font-bold text-[#4a7c4e] uppercase mb-1">Recommendation</p>
                            <p className="text-sm text-[#333] leading-relaxed">{insightJson.overall_recommendation}</p>
                        </div>
                    ) : (
                        <InsightBox text={null} />
                    )}
                </div>
            </div>

        </div>
    );
}

export default ReportDetail;