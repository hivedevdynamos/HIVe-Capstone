import { useEffect } from "react";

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
