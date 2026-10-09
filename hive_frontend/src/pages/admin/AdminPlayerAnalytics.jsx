import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import PlayerAnalyticsMain from "../../components/admin/analytics/PlayerAnalyticsMain";
import PlayerAnalyticsThread from "../../components/admin/analytics/PlayerAnalyticsThread";
import RawDataTable from "../../components/admin/analytics/RawDataTable";
import MLModelList from "../../components/admin/analytics/MLModelList";
import Breadcrumb from "../../components/admin/shared/Breadcrumb";
import { DS } from "../../styles/adminDesignSystem";

function AdminPlayerAnalytics() {
    const [view, setView] = useState("main");
    const [selectedThread, setSelectedThread] = useState(null);
    const navigate = useNavigate();

    useEffect(() => { document.title = "Player Analytics | HIVe"; }, []);

    const handleViewReport = (reportId) => {
        navigate("/admin/reports", { state: { openReportId: reportId } });
    };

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
                            onViewReport={handleViewReport}
                            onViewRawData={() => setView("rawData")} 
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

    if (view === "rawData" && selectedThread) {
        return (
            <div className="h-full">
                <div className={DS.pageWrapper}>
                    <div className={DS.innerWrapper}>
                        <Breadcrumb crumbs={[
                            { label: "Player Analytics", onClick: () => setView("main") },
                            { label: `Thread ${selectedThread.thread_id}`, onClick: () => setView("thread") },
                            { label: "Raw Data" },
                        ]} />
                        <RawDataTable
                            thread={selectedThread}
                            onBack={() => setView("thread")}
                        />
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