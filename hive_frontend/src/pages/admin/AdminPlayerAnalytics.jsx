import { useEffect } from "react";
import PlayerAnalyticsMain from "../../components/admin/analytics/PlayerAnalyticsMain";
import PlayerAnalyticsThread from "../../components/admin/analytics/PlayerAnalyticsThread";
import MLModelList from "../../components/admin/analytics/MLModelList";
import Breadcrumb from "../../components/admin/shared/Breadcrumb";
import { DS } from "../../styles/adminDesignSystem";
import { useState } from "react";

function AdminPlayerAnalytics() {
    const [view, setView] = useState("main");
    const [selectedThread, setSelectedThread] = useState(null);

    useEffect(() => { document.title = "Player Analytics | HIVe"; }, []);

    if (view === "thread" && selectedThread) {
        return (
            <div className="h-full">
                <div className={DS.pageWrapper}>
                    <div className={DS.innerWrapper}>
                        <Breadcrumb crumbs={[
                            { label: "Player Analytics", onClick: () => setView("main") },
                            { label: `Thread ${selectedThread.thread_id}` },
                        ]} />
                        <PlayerAnalyticsThread
                            thread={selectedThread}
                            onBack={() => { setView("main"); setSelectedThread(null); }}
                        />
                    </div>
                </div>
            </div>
        );
    }

    if (view === "models") {
        return (
            <div className="h-full">
                <div className={DS.pageWrapper}>
                    <div className={DS.innerWrapper}>
                        <Breadcrumb crumbs={[
                            { label: "Player Analytics", onClick: () => setView("main") },
                            { label: "AI Model Versions" },
                        ]} />
                        <MLModelList onBack={() => setView("main")} />
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="h-full">
            <div className={DS.pageWrapper}>
                <div className={DS.innerWrapper}>
                    <PlayerAnalyticsMain
                        onSelectThread={(thread) => {
                            setSelectedThread(thread);
                            setView("thread");
                        }}
                        onViewModels={() => setView("models")}
                    />
                </div>
            </div>
        </div>
    );
}

export default AdminPlayerAnalytics;