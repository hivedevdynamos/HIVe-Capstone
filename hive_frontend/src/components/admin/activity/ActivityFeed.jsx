import { useQuery } from "@tanstack/react-query";
import notifActivityService from "../../../services/admin/notifActivityService.js";

function ActivityFeed({ onViewAll }) {

    const { data, isLoading, isError } = useQuery({
        queryKey: ["recentActivityFeed"],
        queryFn: () => notifActivityService.getAllActivityLogs({ page_size: 6 }),
    });

    const logs = data?.data?.logs || [];

    const formattedDate = (dateString) =>
        new Date(dateString).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });

    return (
        <div className="bg-white rounded-xl border border-[#ead8d8] shadow-sm">
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#ead8d8]">
                <h3 className="font-bold text-[#8A1B1B] text-base">
                    Recent Activity
                </h3>
                <button
                    onClick={onViewAll}
                    className="text-sm font-semibold text-[#8A1B1B] hover:underline transition"
                >
                    View All →
                </button>
            </div>

            {/* Content */}
            <div className="divide-y divide-[#ead8d8]">
                {isLoading ? (
                    <p className="px-5 py-6 text-center text-sm text-[#999]">
                        Loading activity...
                    </p>
                ) : isError ? (
                    <p className="px-5 py-6 text-center text-sm text-red-500">
                        Failed to load activity.
                    </p>
                ) : logs.length === 0 ? (
                    <p className="px-5 py-6 text-center text-sm text-[#999]">
                        No recent activity.
                    </p>
                ) : (
                    // Two-column grid matching the design
                    <div className="grid grid-cols-1 md:grid-cols-2">
                        {logs.map((log) => (
                            <div
                                key={log.log_id}
                                className="flex items-start gap-3 px-5 py-3 border-b border-[#ead8d8] last:border-b-0"
                            >
                                {/* Avatar placeholder */}
                                <div className="h-8 w-8 flex-shrink-0 rounded-full bg-[#F7DCDC] flex items-center justify-center">
                                    <span className="text-xs font-bold text-[#8A1B1B]">
                                        {log.log_actor_name?.[0] || "S"}
                                    </span>
                                </div>
                                {/* Text */}
                                <div className="min-w-0">
                                    <p className="text-sm text-[#333] leading-snug">
                                        {log.log_description}
                                    </p>
                                    <p className="mt-0.5 text-xs text-[#999]">
                                        {formattedDate(log.log_created_at)}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

export default ActivityFeed;