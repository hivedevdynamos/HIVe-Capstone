import { useEffect } from "react";
import OfficialPostList from "../../components/admin/official_post/OfficialPostList.jsx";

function AdminOfficialPost() {
    useEffect(() => {
        document.title = "Official Posts | HIVe";
    }, []);

    return (
        <div className="h-full">
            <OfficialPostList />
        </div>
    );
}

export default AdminOfficialPost;