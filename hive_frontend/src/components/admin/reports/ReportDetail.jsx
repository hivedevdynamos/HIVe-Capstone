import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, X, ArrowLeft, Download, Layers, Cpu, CalendarCheck, CalendarRange } from "lucide-react";
import { DS, formatDate } from "../../../styles/adminDesignSystem";
import analyticsService from "../../../services/admin/analyticsReportsService";
import dohDataService from "../../../services/admin/dohDataService";
import DOHDataView from "../doh_data/DOHDataView.jsx";
import ReportPdfPreviewModal from "./ReportPdfPreviewModal";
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

const PERIOD_BADGE = {
    monthly: "bg-[#dbeafe] text-[#1e40af]",
    half_yearly: "bg-[#f3e8ff] text-[#6b21a8]",
    yearly: "bg-[#dcfce7] text-[#166534]",
};

function MetaTile({ icon: Icon, label, children }) {
    return (
        <div className="flex items-start gap-3 rounded-lg bg-surface border border-line px-3 py-2.5 min-w-0">
            <span className="w-8 h-8 shrink-0 rounded-lg bg-tint text-brand flex items-center justify-center">
                <Icon className="w-4 h-4" />
            </span>
            <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-muted">{label}</p>
                <div className="text-sm font-semibold text-ink mt-0.5 break-words">{children}</div>
            </div>
        </div>
    );
}

// ── Edit Insight Modal ─────────────────────────────────────────────────────

function EditInsightModal({ isOpen, onClose, onSave, initialInsight, initialRecommendation, title }) {
    const [insight, setInsight] = useState(initialInsight || "");
    const [recommendation, setRecommendation] = useState(initialRecommendation || "");
    const [saving, setSaving] = useState(false);

    if (!isOpen) return null;

    const handleSave = async () => {
        setSaving(true);
        await onSave({ insight, recommendation });
        setSaving(false);
    };

    return (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-[#ead8d8]">
                    <div>
                        <p className="text-xs text-[#888] uppercase font-semibold mb-0.5">Editing Insight</p>
                        <h3 className="text-sm font-bold text-[#8A1B1B]">{title}</h3>
                    </div>
                    <button onClick={onClose} className="text-[#888] hover:text-[#333] transition">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Body */}
                <div className="px-6 py-5 space-y-4">
                    <div>
                        <label className="block text-xs font-semibold text-[#333] uppercase mb-1.5">
                            Insight
                        </label>
                        <textarea
                            value={insight}
                            onChange={e => setInsight(e.target.value)}
                            rows={4}
                            className="w-full border border-[#ddd] rounded-lg px-3 py-2 text-sm text-[#333]
                                focus:outline-none focus:border-[#8A1B1B] resize-none"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-[#333] uppercase mb-1.5">
                            Recommendation
                        </label>
                        <textarea
                            value={recommendation}
                            onChange={e => setRecommendation(e.target.value)}
                            rows={4}
                            className="w-full border border-[#ddd] rounded-lg px-3 py-2 text-sm text-[#333]
                                focus:outline-none focus:border-[#8A1B1B] resize-none"
                        />
                    </div>
                </div>

                {/* Footer */}
                <div className="px-6 py-4 border-t border-[#ead8d8] flex justify-end gap-3">
                    <button onClick={onClose} className={DS.btnOutline}>Cancel</button>
                    <button
                        onClick={handleSave}
                        disabled={saving}
                        className={DS.btnPrimary}
                    >
                        {saving ? "Saving..." : "Save Changes"}
                    </button>
                </div>
            </div>
        </div>
    );
}

// ── Insight header (shared by both insight boxes) ───────────────────────────

function InsightHeader({ generatedAt, isEdited, showOriginal, onToggleOriginal, onEdit }) {
    const hasActions = isEdited || onEdit;
    return (
        <div className="mb-3 space-y-2 sm:space-y-0 sm:flex sm:items-center sm:justify-between sm:gap-3">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
                <span className="inline-flex items-center bg-[#317C40] text-white text-xs
                    font-semibold px-2.5 py-1 rounded-full whitespace-nowrap">
                    Google Gemini 3.6 Flash
                </span>
                {isEdited && (
                    <span className="inline-flex items-center bg-[#D4A017] text-white text-xs
                        font-semibold px-2.5 py-1 rounded-full whitespace-nowrap">
                        Edited
                    </span>
                )}
                {generatedAt && (
                    <span className="text-xs text-ink-muted whitespace-nowrap">
                        {formatDate(generatedAt)}
                    </span>
                )}
            </div>

            {hasActions && (
                <div className="flex items-center gap-2 pt-2 sm:pt-0 border-t border-[#4a7c4e]/15 sm:border-0">
                    {isEdited && (
                        <button
                            onClick={onToggleOriginal}
                            className="h-8 px-3 rounded-lg text-xs font-semibold text-ink-muted
                                hover:bg-white/70 transition"
                        >
                            {showOriginal ? "Hide Original" : "View Original"}
                        </button>
                    )}
                    {onEdit && (
                        <button
                            onClick={onEdit}
                            className="ml-auto h-8 px-3 rounded-lg bg-white border border-brand/30
                                text-brand text-xs font-semibold inline-flex items-center gap-1.5
                                hover:bg-tint transition"
                        >
                            <Pencil className="w-3 h-3" /> Edit
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}

// ── Insight Box ────────────────────────────────────────────────────────────

function InsightBox({ text, generatedAt, onEdit, isEdited }) {
    const [showOriginal, setShowOriginal] = useState(false);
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
            <InsightHeader
                generatedAt={generatedAt}
                isEdited={isEdited}
                showOriginal={showOriginal}
                onToggleOriginal={() => setShowOriginal(v => !v)}
                onEdit={onEdit}
            />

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

// ── Original Insight Box (read-only, shown below when "View Original" toggled) ──

function OriginalInsightBox({ text }) {
    const isObject = text && typeof text === 'object';
    if (!text) return null;
    return (
        <div className="bg-[#f9f9f9] border-l-4 border-[#ccc] rounded-r-lg p-4 mt-2">
            <p className="text-xs font-bold text-[#999] uppercase mb-2">Original AI-Generated</p>
            {isObject ? (
                <div className="space-y-2">
                    <p className="text-sm text-[#666] leading-relaxed">
                        <span className="font-semibold">Insights: </span>{text.insight}
                    </p>
                    {text.recommendation && (
                        <p className="text-sm text-[#666] leading-relaxed">
                            <span className="font-semibold">Recommendation: </span>{text.recommendation}
                        </p>
                    )}
                </div>
            ) : (
                <p className="text-sm text-[#666] leading-relaxed">{text}</p>
            )}
        </div>
    );
}

// ── Editable Insight Box (combines display + original toggle + edit) ────────

function EditableInsightBox({ graphKey, threadId, insightJson, editedJson, generatedAt, reportId, onSaved, title }) {

    const [modalOpen, setModalOpen] = useState(false);
    const [showOriginal, setShowOriginal] = useState(false);

    // Resolve active text: edited wins over original
    const getField = (json) => {
        if (!json) return null;
        if (threadId !== undefined) {
            const thread = json.threads?.find(t => t.thread_id === threadId);
            if (graphKey === 'thread_summary') return thread?.thread_summary ? { insight: thread.thread_summary } : null;
            return thread?.graphs?.[graphKey] || null;
        }
        if (graphKey === 'overall_summary') return json.overall_summary ? { insight: json.overall_summary, recommendation: json.overall_recommendation } : null;
        if (graphKey === 'province_trend') return json.doh_data?.province_trend || null;
        if (graphKey === 'age_sex_distribution') return json.doh_data?.age_sex_distribution || null;
        return null;
    };

    const activeText = getField(editedJson) || getField(insightJson);
    const originalText = getField(insightJson);
    const editedField   = getField(editedJson);
    const isEdited =
        !!editedField &&
        JSON.stringify(editedField) !== JSON.stringify(originalText);

    const handleSave = async ({ insight, recommendation }) => {
        // Deep clone the active edited JSON (or fall back to original)
        const base = editedJson
            ? JSON.parse(JSON.stringify(editedJson))
            : JSON.parse(JSON.stringify(insightJson));

        // Apply the edit to the right path
        if (threadId !== undefined) {
            const thread = base.threads.find(t => t.thread_id === threadId);
            if (thread) {
                if (graphKey === 'thread_summary') {
                    thread.thread_summary = insight;
                } else {
                    thread.graphs[graphKey] = { insight, recommendation };
                }
            }
        } else if (graphKey === 'overall_summary') {
            base.overall_summary = insight;
            base.overall_recommendation = recommendation;
        } else if (graphKey === 'province_trend') {
            base.doh_data.province_trend = { insight, recommendation };
        } else if (graphKey === 'age_sex_distribution') {
            base.doh_data.age_sex_distribution = { insight, recommendation };
        }

        await analyticsService.editInsight(reportId, base);
        onSaved();
        setModalOpen(false);
    };

    return (
        <>
            <div className="bg-[#f0f7f0] border-l-4 border-[#4a7c4e] rounded-r-lg p-4 mt-3">
                <InsightHeader
                    generatedAt={generatedAt}
                    isEdited={isEdited}
                    showOriginal={showOriginal}
                    onToggleOriginal={() => setShowOriginal(v => !v)}
                    onEdit={() => setModalOpen(true)}
                />

                {activeText && typeof activeText === 'object' ? (
                    <div className="space-y-2">
                        <p className="text-sm text-[#333] leading-relaxed">
                            <span className="font-semibold">Insights: </span>{activeText.insight}
                        </p>
                        {activeText.recommendation && (
                            <p className="text-sm text-[#333] leading-relaxed">
                                <span className="font-semibold">Recommendation: </span>{activeText.recommendation}
                            </p>
                        )}
                    </div>
                ) : (
                    <p className="text-sm text-[#aaa] italic">Insight not yet available.</p>
                )}

                {showOriginal && isEdited && (
                    <OriginalInsightBox text={originalText} />
                )}
            </div>

            <EditInsightModal
                isOpen={modalOpen}
                onClose={() => setModalOpen(false)}
                onSave={handleSave}
                initialInsight={activeText?.insight || ""}
                initialRecommendation={activeText?.recommendation || ""}
                title={title}
            />
        </>
    );
}

// ── Chart Section Wrapper ──────────────────────────────────────────────────

function ChartSection({ title, children, graphKey, threadId, insightJson, editedJson, generatedAt, reportId, onSaved }) {
    return (
        <div className="border border-[#ead8d8] rounded-xl p-3 sm:p-5 bg-white space-y-2">
            <h4 className="text-sm font-bold text-[#8A1B1B]">{title}</h4>
            {children}
            <EditableInsightBox
                graphKey={graphKey}
                threadId={threadId}
                insightJson={insightJson}
                editedJson={editedJson}
                generatedAt={generatedAt}
                reportId={reportId}
                onSaved={onSaved}
                title={title}
            />
        </div>
    );
}

// ── Thread Section ─────────────────────────────────────────────────────────

function ThreadSection({ agg, insightJson, editedJson, insightDate, reportId, onSaved }) {
    const threadId = agg.thread_id;

    const dist          = buildAggDistData(agg);
    const ageGroup      = buildAgeGroupData(agg.age_groups);
    const sex           = buildSexData(agg.sexes);
    const location      = buildLocationData(agg.locations);
    const features      = buildFeatureData(agg.risk_level_feature_averages);
    const locationBehavior = buildLocationBehaviorData(agg.game_location_behaviors);

    const activeJson    = editedJson || insightJson;
    const threadInsight = activeJson?.threads?.find(t => t.thread_id === threadId);
    const summary       = threadInsight?.thread_summary;

    const sharedProps = { threadId, insightJson, editedJson, generatedAt: insightDate, reportId, onSaved };

    return (
        <div className="border border-[#ead8d8] rounded-xl overflow-hidden">
            <div className="bg-[#8A1B1B] text-white px-5 py-3">
                <p className="font-bold text-sm">
                    {agg.thread?.thread_name || `Thread ${threadId}`}
                </p>
                {agg.thread?.thread_desc && (
                    <p className="text-xs opacity-80 mt-0.5">{agg.thread.thread_desc}</p>
                )}
            </div>

            <div className="p-3 sm:p-5 space-y-4 sm:space-y-5">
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
                                ? agg.agg_mean_risk_index.toFixed(2) : "—"}
                        </p>
                    </div>
                </div>

                {/* Charts */}
                <div className="space-y-4">
                    <ChartSection title="Distribution of Behavioral Risk Levels" graphKey="risk_distribution" {...sharedProps}>
                        {!dist.hasData && <p className="text-xs text-[#aaa] italic text-center mb-2">No session data available yet.</p>}
                        <DistributionChart data={dist.chartData} hasData={dist.hasData} />
                    </ChartSection>

                    <ChartSection title="Behavioral Risk Trend Over Time" graphKey="risk_trend" {...sharedProps}>
                        <p className="text-xs text-[#aaa] italic text-center mb-2">
                            Trend data becomes available after multiple reporting periods.
                        </p>
                        <TrendChart />
                    </ChartSection>

                    <ChartSection title="Risk Level Distribution by Age Group" graphKey="age_group_vs_risk" {...sharedProps}>
                        {!ageGroup.hasData && <p className="text-xs text-[#aaa] italic text-center mb-2">No age group data available yet.</p>}
                        <AgeGroupChart data={ageGroup.chartData} hasData={ageGroup.hasData} />
                    </ChartSection>

                    <ChartSection title="Risk Level Distribution by Sex" graphKey="sex_vs_risk" {...sharedProps}>
                        {!sex.hasData && <p className="text-xs text-[#aaa] italic text-center mb-2">No sex breakdown data available yet.</p>}
                        <SexChart data={sex.chartData} hasData={sex.hasData} />
                    </ChartSection>

                    <ChartSection title="Risk Level Distribution by Location" graphKey="location_vs_risk" {...sharedProps}>
                        {!location.hasData && <p className="text-xs text-[#aaa] italic text-center mb-2">No location data available yet.</p>}
                        <LocationChart data={location.chartData} hasData={location.hasData} />
                    </ChartSection>

                    <ChartSection title="Average Behavioral Feature Values by Risk Level" graphKey="average_features" {...sharedProps}>
                        {!features.hasData && <p className="text-xs text-[#aaa] italic text-center mb-2">No feature data available yet.</p>}
                        <FeatureChart data={features.chartData} hasData={features.hasData} />
                    </ChartSection>

                    <ChartSection title="Behavioral Feature Rates by In-Game Location" graphKey="location_behavior" {...sharedProps}>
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
                <div>
                    <div className="flex items-center gap-2 mb-1">
                        <div className="h-px flex-1 bg-[#ead8d8]" />
                        <p className="text-s font-bold text-[#8A1B1B] uppercase tracking-widest px-2">
                            Thread Summary
                        </p>
                        <div className="h-px flex-1 bg-[#ead8d8]" />
                    </div>
                    <EditableInsightBox
                        graphKey="thread_summary"
                        threadId={threadId}
                        insightJson={insightJson}
                        editedJson={editedJson}
                        generatedAt={insightDate}
                        reportId={reportId}
                        onSaved={onSaved}
                        title="Thread Summary"
                    />
                </div>
            )}
            </div>
        </div>
    );
}

// ── Main Component ─────────────────────────────────────────────────────────

function ReportDetail({ reportId, onBack }) {
    const [exporting, setExporting] = useState(false);
    const [showPreview, setShowPreview] = useState(false);
    const queryClient = useQueryClient();

    const { data: response, isLoading, isError } = useQuery({
        queryKey: ["reportDetail", reportId],
        queryFn: () => analyticsService.getReportDetail(reportId),
        retry: 1,
    });

    const report      = response?.data || null;
    const insightJson = report?.llm_insight?.insight_json || null;
    const editedJson  = report?.llm_insight?.insight_edited_json || null;
    const insightDate = report?.llm_insight?.insight_created_at || null;

    const handleSaved = () => {
        queryClient.invalidateQueries({ queryKey: ["reportDetail", reportId] });
    };

    const handleExport = async () => {
        try {
            setExporting(true);
            await analyticsService.exportReportPdf(reportId);
            setShowPreview(false);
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

    const activeJson = editedJson || insightJson;
    const sharedProps = { insightJson, editedJson, generatedAt: insightDate, reportId, onSaved: handleSaved };

    if (isLoading) return <p className={DS.tableLoading}>Loading report...</p>;
    if (isError)   return <p className={DS.tableError}>Error loading report.</p>;
    if (!report)   return null;

    return (
        <div className="space-y-6">

            {/* Header */}
            <div className="bg-white border border-line rounded-xl shadow-sm p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-faint mb-1">
                            Report #{reportId}
                        </p>
                        <h1 className="text-xl sm:text-2xl font-bold text-brand leading-tight">
                            Aggregated Behavioral Risk Report
                        </h1>
                    </div>
                    <div className="flex gap-2 w-full sm:w-auto">
                        <button
                            onClick={onBack}
                            className={`${DS.btnOutline} flex-1 sm:flex-none justify-center h-10`}
                        >
                            <ArrowLeft className="w-4 h-4" /> Back
                        </button>
                        <button
                            onClick={() => setShowPreview(true)}
                            className={`${DS.btnPrimary} flex-1 sm:flex-none justify-center h-10`}
                        >
                            <Download className="w-4 h-4" />
                            Export PDF
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
                    <MetaTile icon={Layers} label="Period Type">
                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase
                            ${PERIOD_BADGE[report.period?.period_name?.toLowerCase().replace(/[\s-]/g, "_")] || PERIOD_BADGE.monthly}`}>
                            {report.period?.period_name}
                        </span>
                    </MetaTile>
                    <MetaTile icon={Cpu} label="Risk Model">
                        Ordinal Logistic Regression
                    </MetaTile>
                    <MetaTile icon={CalendarRange} label="For Time Period">
                        {formatDate(report.report_date_start)} - {formatDate(report.report_date_end)}
                    </MetaTile>
                    <MetaTile icon={CalendarCheck} label="Date Generated">
                        {formatDate(report.report_created_at)}
                    </MetaTile>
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
                            insightJson={insightJson}
                            editedJson={editedJson}
                            insightDate={insightDate}
                            reportId={reportId}
                            onSaved={handleSaved}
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
                            <EditableInsightBox
                                graphKey="province_trend"
                                insightJson={insightJson}
                                editedJson={editedJson}
                                generatedAt={insightDate}
                                reportId={reportId}
                                onSaved={handleSaved}
                                title="Province Distribution — DOH Data"
                            />
                        </>
                    ) : (
                        <p className="text-sm text-[#aaa] italic">No active province dataset available.</p>
                    )}
                    {ageGroupDataset ? (
                        <>
                            <DOHDataView dataset={ageGroupDataset} type="age_group" readOnly compact />
                            <EditableInsightBox
                                graphKey="age_sex_distribution"
                                insightJson={insightJson}
                                editedJson={editedJson}
                                generatedAt={insightDate}
                                reportId={reportId}
                                onSaved={handleSaved}
                                title="Age Group & Sex Distribution — DOH Data"
                            />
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
                    <EditableInsightBox
                        graphKey="overall_summary"
                        insightJson={insightJson}
                        editedJson={editedJson}
                        generatedAt={insightDate}
                        reportId={reportId}
                        onSaved={handleSaved}
                        title="Overall Summary & Recommendation"
                    />
                </div>
            </div>


            <ReportPdfPreviewModal
                isOpen={showPreview}
                reportId={reportId}
                onClose={() => setShowPreview(false)}
                onDownload={handleExport}
                downloading={exporting}
            />
        </div>
    );
}

export default ReportDetail;