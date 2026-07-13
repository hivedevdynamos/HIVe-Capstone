import { useQuery } from "@tanstack/react-query";
import { DS, formatDate } from "../../../styles/adminDesignSystem.js";
import notifActivityService from "../../../services/admin/notifActivityService.js";

function ActivityFeed({ onViewAll }) {
    const { data, isLoading, isError } = useQuery({
        queryKey: ["recentActivityFeed"],
        queryFn:  () => notifActivityService.getAllActivityLogs({ page_size: 6 }),
    });

    const logs = data?.data?.logs || [];

    return (
        <div className={DS.card}>
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#ead8d8]">
                <h3 className="text-sm font-bold text-[#8A1B1B]">Recent Activity</h3>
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
                    <div className="grid grid-cols-1 md:grid-cols-2">
                        {logs.map((log) => (
                            <div
                                key={log.log_id}
                                className="flex items-start gap-3 px-5 py-3 border-b border-[#ead8d8] last:border-b-0"
                            >
                                {/* Avatar */}
                                <div className="h-8 w-8 flex-shrink-0 rounded-full bg-[#F7DCDC] overflow-hidden flex items-center justify-center">
                                    {log.log_actor_avatar ? (
                                        <img
                                            src={log.log_actor_avatar}
                                            alt={log.log_actor_name}
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <span className="text-xs font-bold text-[#8A1B1B]">
                                            {log.log_actor_name?.[0] || "⚙"}
                                        </span>
                                    )}
                                </div>
                                {/* Text */}
                                <div className="min-w-0">
                                    <p className="text-sm text-[#333] leading-snug">
                                        {log.log_description}
                                    </p>
                                    <p className="mt-0.5 text-xs text-[#999]">
                                        {formatDate(log.log_created_at, true)}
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