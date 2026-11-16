import { useQuery } from "@tanstack/react-query";
import { DS } from "../../../styles/adminDesignSystem";
import analyticsService from "../../../services/admin/analyticsReportsService";


// ── Thread Card ────────────────────────────────────────────────────────────

function HexPattern() {
    // subtle honeycomb pattern (fits the HIVe name)
    return (
        <svg
            className="absolute inset-0 w-full h-full opacity-[0.07] pointer-events-none"
            xmlns="http://www.w3.org/2000/svg"
        >
            <defs>
                <pattern id="hex" width="56" height="97" patternUnits="userSpaceOnUse"
                    patternTransform="scale(0.9)">
                    <path
                        d="M28 2 L54 17 L54 47 L28 62 L2 47 L2 17 Z M28 64 L54 79 L54 109 M28 64 L2 79 L2 109"
                        fill="none" stroke="white" strokeWidth="2"
                    />
                </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#hex)" />
        </svg>
    );
}

function ThreadCard({ thread, onClick }) {
    const num = String(thread.thread_id).padStart(2, "0");

    return (
        <button
            onClick={onClick}
            className="group relative w-full text-left overflow-hidden text-white
                rounded-2xl p-8 min-h-[220px] shadow-lg
                bg-gradient-to-br from-[#A82222] via-[#8A1B1B] to-[#5c1010]
                transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl"
        >
            <HexPattern />

            {/* glow */}
            <div className="absolute -top-16 -right-16 w-64 h-64 rounded-full
                bg-white/10 blur-3xl pointer-events-none" />

            {/* watermark number */}
            <span className="absolute -bottom-8 right-6 text-[11rem] leading-none font-black
                text-white/10 select-none pointer-events-none
                transition-transform duration-500 group-hover:scale-110">
                {num}
            </span>

            <div className="relative z-10 flex flex-col h-full justify-between gap-6 max-w-[75%]">
                <div>
                    <span className="inline-block text-[11px] font-semibold uppercase tracking-widest
                        bg-white/15 backdrop-blur px-3 py-1 rounded-full mb-4">
                        Thread {thread.thread_id}
                    </span>
                    <h3 className="text-2xl md:text-3xl font-extrabold leading-tight">
                        {thread.thread_name}
                    </h3>
                    {thread.thread_desc && (
                        <p className="text-sm md:text-base mt-3 text-white/80 leading-relaxed">
                            {thread.thread_desc}
                        </p>
                    )}
                </div>

                <span className="inline-flex items-center gap-2 text-sm font-semibold">
                    Explore analytics
                    <span className="transition-transform duration-300 group-hover:translate-x-2">
                        →
                    </span>
                </span>
            </div>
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

            {/* AI Models banner */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4
                bg-white border border-[#ecd5d5] rounded-2xl px-5 py-4 shadow-sm">
                <div className="flex items-center gap-4">
                    <div className="shrink-0 w-11 h-11 rounded-xl bg-[#f6e7e7] text-[#8A1B1B]
                        flex items-center justify-center">
                        {/* chip icon */}
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none"
                            viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
                            <rect x="6" y="6" width="12" height="12" rx="2" />
                            <path strokeLinecap="round"
                                d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3" />
                        </svg>
                    </div>
                    <div>
                        <p className="text-sm font-bold text-[#333]">AI Model Versions</p>
                        <p className="text-xs text-[#777]">
                            See which models power the risk assessments
                        </p>
                    </div>
                </div>

                <button
                    onClick={onViewModels}
                    className="group inline-flex items-center justify-center gap-2 whitespace-nowrap
                        px-5 py-2.5 rounded-full text-sm font-semibold
                        border border-[#8A1B1B] text-[#8A1B1B]
                        hover:bg-[#8A1B1B] hover:text-white transition-colors"
                >
                    View All Versions
                    <span className="transition-transform duration-300 group-hover:translate-x-1">→</span>
                </button>
            </div>

            {/* Choose Thread */}
            <div>
                <div className="flex items-center gap-3 mb-5">
                    <span className="w-1.5 h-8 rounded-full bg-[#8A1B1B]" />
                    <div>
                        <h2 className="text-base font-bold text-[#333] uppercase tracking-wide leading-tight">
                            Choose Thread
                        </h2>
                        <p className="text-xs text-[#777]">
                            Select a thread to view its risk assessments and session insights
                        </p>
                    </div>
                </div>
                {threadsLoading ? (
                    <p className={DS.tableLoading}>Loading threads...</p>
                ) : threads.length === 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <EmptyThreadCard />
                        <EmptyThreadCard />
                    </div>
                ) : (
                    <div
                        className={`grid gap-5 grid-cols-1 ${
                            threads.length > 1 ? "md:grid-cols-2" : ""
                        }`}
                    >
                        {threads.map((t) => (
                            <ThreadCard key={t.thread_id} thread={t} onClick={() => onSelectThread(t)} />
                        ))}
                    </div>
                )}
            </div>

        </div>
    );
}

export default PlayerAnalyticsMain;