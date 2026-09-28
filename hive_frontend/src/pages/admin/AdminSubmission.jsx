import { useEffect } from "react";
import SubmissionList from "../../components/admin/submission/SubmissionList.jsx";

function AdminSubmission() {
    useEffect(() => {
        document.title = "Submissions | HIVe";
    }, []);

    return (
        <div className="h-full">
            <SubmissionList />
        </div>
    );
}

export default AdminSubmission;