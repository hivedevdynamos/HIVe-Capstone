import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import ReportsList from "../../components/admin/reports/ReportsList";
import ReportDetail from "../../components/admin/reports/ReportDetail";
import Breadcrumb from "../../components/admin/shared/Breadcrumb";
import useNotifDeepLink from "../../utils/useNotifDeepLink.js";
import { DS } from "../../styles/adminDesignSystem";

function AdminReports() {
    const [view, setView] = useState("list");
    const [selectedReport, setSelectedReport] = useState(null);
    const location = useLocation();

    useEffect(() => { document.title = "Reports | HIVe"; }, []);

    useEffect(() => {
        if (location.state?.openReportId) {
            setSelectedReport({ report_id: location.state.openReportId });
            setView("detail");
        }
    }, [location.state]);

    // /admin/reports?id=1003 (from a notification)
    useNotifDeepLink(({ id }) => {
        if (!id) return;
        setSelectedReport({ report_id: Number(id) });
        setView("detail");
    });

    if (view === "detail" && selectedReport) {
        return (
            <div className="h-full">
                <div className={DS.pageWrapper}>
                    <div className={DS.innerWrapper}>
                        <Breadcrumb crumbs={[
                            { label: "Reports", onClick: () => { setView("list"); setSelectedReport(null); } },
                            { label: `Report #${selectedReport.report_id}` },
                        ]} />
                        <ReportDetail
                            reportId={selectedReport.report_id}
                            onBack={() => { setView("list"); setSelectedReport(null); }}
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
                        onViewReport={(report) => {
                            setSelectedReport(report);
                            setView("detail");
                        }}
                    />
                </div>
            </div>
        </div>
    );
}

export default AdminReports;