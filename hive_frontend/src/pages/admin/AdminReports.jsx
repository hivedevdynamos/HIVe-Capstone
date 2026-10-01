import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import ReportsList from "../../components/admin/reports/ReportsList";
import ReportDetail from "../../components/admin/reports/ReportDetail";
import Breadcrumb from "../../components/admin/shared/Breadcrumb";
import { DS } from "../../styles/adminDesignSystem";

function AdminReports() {
    const [view, setView] = useState("list");
    const [selectedReport, setSelectedReport] = useState(null);
    const [selectedReportIndex, setSelectedReportIndex] = useState(null);
    const location = useLocation();

    useEffect(() => { document.title = "Reports | HIVe"; }, []);

    // Open specific report if navigated from Player Analytics
    useEffect(() => {
        if (location.state?.openReportId) {
            setSelectedReport({ report_id: location.state.openReportId });
            setSelectedReportIndex(null); // no index when coming from analytics
            setView("detail");
        }
    }, [location.state]);

    if (view === "detail" && selectedReport) {
        return (
            <div className="h-full">
                <div className={DS.pageWrapper}>
                    <div className={DS.innerWrapper}>
                        <Breadcrumb crumbs={[
                            { label: "Reports", onClick: () => { setView("list"); setSelectedReport(null); setSelectedReportIndex(null); } },
                            { label: selectedReportIndex ? `Report #${selectedReportIndex}` : `Report #${selectedReport.report_id}` },
                        ]} />
                        <ReportDetail
                            reportId={selectedReport.report_id}
                            onBack={() => { setView("list"); setSelectedReport(null); setSelectedReportIndex(null); }}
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
                    <ReportsList
                        onViewReport={(report, index) => {
                            setSelectedReport(report);
                            setSelectedReportIndex(index);
                            setView("detail");
                        }}
                    />
                </div>
            </div>
        </div>
    );
}

export default AdminReports;