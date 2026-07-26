import { useEffect } from "react";
import DOHDataList from "../../components/admin/doh_data/DOHDataList.jsx";

function AdminPublicData() {
    useEffect(() => {
        document.title = "Public Data | HIVe";
    }, []);

    return (
        <div className="h-full">
            <DOHDataList />
        </div>
    );
}

export default AdminPublicData;