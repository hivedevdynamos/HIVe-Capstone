import { useEffect } from "react";
import AdminClinicUsers from "../../../components/admin/account/AdminClinicUsers.jsx";

function AdminClinic() {
    useEffect(() => {
        document.title = "Account Clinic | HIVe";
    }, []);

    return (
        <div className="h-full">
            <AdminClinicUsers />
        </div>
    );
}

export default AdminClinic;
