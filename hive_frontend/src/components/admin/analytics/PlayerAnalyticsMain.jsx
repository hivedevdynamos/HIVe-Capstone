import { useQuery } from "@tanstack/react-query";
import { DS, formatDate } from "../../../styles/adminDesignSystem";
import analyticsService from "../../../services/admin/analyticsReportsService";
import DOHDataView from "../doh_data/DOHDataView.jsx";
import dohDataService from "../../../services/admin/dohDataService";

// ── Thread Card ────────────────────────────────────────────────────────────

function ThreadCard({ thread, onClick }) {
    return (
        <button
            onClick={onClick}
            className="w-full text-left bg-[#8A1B1B] hover:bg-[#6d1515] text-white
                rounded-xl p-6 transition shadow-md"
        >
            <p className="text-xs font-semibold uppercase tracking-widest mb-2 opacity-70">
                Thread {thread.thread_id}
            </p>
            <p className="text-lg font-bold leading-snug">
                {thread.thread_name}
            </p>
            {thread.thread_desc && (
                <p className="text-sm mt-3 opacity-80">{thread.thread_desc}</p>
            )}
        </button>
    );
}

function EmptyThreadCard() {
    return (
        <div className="w-full bg-[#f3e8e8] border-2 border-dashed border-[#c9a0a0]
                    rounded-xl p-6 text-center text-[#8A1B1B] opacity-50">
            <p className="text-sm font-medium">No threads available yet</p>
            <p className="text-xs mt-1">Threads appear once players complete game sessions</p>
        </div>
    );
}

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

// ── Component ──────────────────────────────────────────────────────────────

function PlayerAnalyticsMain({ onSelectThread, onViewModels }) {

    const { data: threadsRes, isLoading: threadsLoading } = useQuery({
        queryKey: ["threads"],
        queryFn: analyticsService.getThreads,
        retry: 1,
    });

    const { data: dohListRes } = useQuery({
        queryKey: ["dohList-analytics"],
        queryFn: () => dohDataService.getList({ status: "active", page: 1, page_size: 10 }),
        retry: 1,
    });

    const dohDatasets = dohListRes?.results || [];
    const provinceMeta = dohDatasets.find((d) => d.type === "province");
    const ageGroupMeta = dohDatasets.find((d) => d.type === "age_group");

    const { data: provinceDetailRes } = useQuery({
        queryKey: ["dohProvinceDetail-analytics", provinceMeta?.case_prov_id],
        queryFn: () => dohDataService.getProvinceDetail(provinceMeta.case_prov_id),
        enabled: !!provinceMeta?.case_prov_id,
        retry: 1,
    });

    const { data: ageGroupDetailRes } = useQuery({
        queryKey: ["dohAgeGroupDetail-analytics", ageGroupMeta?.case_ag_id],
        queryFn: () => dohDataService.getAgeGroupDetail(ageGroupMeta.case_ag_id),
        enabled: !!ageGroupMeta?.case_ag_id,
        retry: 1,
    });

    const { data: reportsRes } = useQuery({
        queryKey: ["latestReport-analytics"],
        queryFn: () => analyticsService.getAllReports({ page: 1, pageSize: 1, sort: '-report_created_at' }),
        retry: 1,
    });

    const latestReport = reportsRes?.results?.[0] || null;

    const { data: reportDetailRes } = useQuery({
        queryKey: ["latestReportDetail-analytics", latestReport?.report_id],
        queryFn: () => analyticsService.getReportDetail(latestReport.report_id),
        enabled: !!latestReport?.report_id,
        retry: 1,
    });

    const threads         = Array.isArray(threadsRes) ? threadsRes : [];
    const provinceDataset = provinceDetailRes?.data || null;
    const ageGroupDataset = ageGroupDetailRes?.data || null;
    const dohInsight      = reportDetailRes?.data?.llm_insight?.insight_json?.doh_data || null;
    const insightDate     = reportDetailRes?.data?.llm_insight?.insight_created_at || null;

    return (
        <div className="space-y-8">

            {/* Header */}
            <div className="flex items-start justify-between">
                <button onClick={onViewModels} className={DS.btnOutline}>
                    View All AI Model Versions
                </button>
            </div>

            {/* Choose Thread */}
            <div>
                <h2 className="text-base font-bold text-[#333] mb-4 uppercase tracking-wide">
                    Choose Thread
                </h2>
                {threadsLoading ? (
                    <p className={DS.tableLoading}>Loading threads...</p>
                ) : threads.length === 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <EmptyThreadCard />
                        <EmptyThreadCard />
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {threads.map((t) => (
                            <ThreadCard
                                key={t.thread_id}
                                thread={t}
                                onClick={() => onSelectThread(t)}
                            />
                        ))}
                    </div>
                )}
            </div>

            {/* Supplementary DOH Data */}
            <div>
                <div className="flex items-center gap-2 mb-4">
                    <div className="h-px flex-1 bg-[#ead8d8]" />
                    <h2 className="text-base font-bold text-[#333] uppercase tracking-wide px-2">
                        Supplementary Latest DOH Data
                    </h2>
                    <div className="h-px flex-1 bg-[#ead8d8]" />
                </div>

                {provinceDataset ? (
                    <>
                        <DOHDataView dataset={provinceDataset} type="province" readOnly />
                        <InsightBox text={dohInsight?.province_trend} generatedAt={insightDate} />
                    </>
                ) : (
                    <div className="border border-dashed border-[#ccc] rounded-xl p-8
                        text-center text-[#aaa] mb-6">
                        <p className="text-sm">No province DOH data available.</p>
                        <p className="text-xs mt-1">Add data in the DOH Data module.</p>
                    </div>
                )}

                {ageGroupDataset ? (
                    <>
                        <DOHDataView dataset={ageGroupDataset} type="age_group" readOnly />
                        <InsightBox text={dohInsight?.age_sex_distribution} generatedAt={insightDate} />
                    </>
                ) : (
                    <div className="border border-dashed border-[#ccc] rounded-xl p-8
                        text-center text-[#aaa]">
                        <p className="text-sm">No age group DOH data available.</p>
                        <p className="text-xs mt-1">Add data in the DOH Data module.</p>
                    </div>
                )}
            </div>
        </div>
    );
}

export default PlayerAnalyticsMain;