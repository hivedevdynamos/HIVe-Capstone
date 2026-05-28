import { useEffect } from "react";
import AdminCommunityUsers from "../../../components/admin/account/AdminCommunityUsers.jsx";

function AdminCommunity() {
	useEffect(() => {
		document.title = "Account Community | HIVe";
	}, []);

	return (
		<div className="h-full">
			<AdminCommunityUsers />
		</div>
	);
}

export default AdminCommunity;
