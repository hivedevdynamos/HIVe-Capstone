import { useQuery } from "@tanstack/react-query";
import { DS } from "../../../styles/adminDesignSystem";
import analyticsService from "../../../services/admin/analyticsReportsService";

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

// ── Component ──────────────────────────────────────────────────────────────

function PlayerAnalyticsMain({ onSelectThread, onViewModels }) {

    const { data: threadsRes, isLoading: threadsLoading } = useQuery({
        queryKey: ["threads"],
        queryFn: analyticsService.getThreads,
        retry: 1,
    });

    const threads = Array.isArray(threadsRes) ? threadsRes : [];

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

        </div>
    );
}

export default PlayerAnalyticsMain;