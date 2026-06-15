import { useEffect } from "react";
import ModelDetail from "../../components/admin/analytics/ModelDetail";
import RuleBasedFeedback from "../../components/admin/analytics/RuleBasedFeedback";

function AdminPlayerAnalytics() {
  useEffect(() => {
    document.title = "Player Analytics | HIVe";
  }, []);

  return (
    <div className="h-full bg-[#FFF9F9] flex items-center justify-center">
      {/* <div className="bg-white shadow-xl rounded-2xl p-10 text-center max-w-md w-full border border-[#ead8d8] mx-auto">
        <h1 className="text-4xl font-extrabold text-[#8A1B1B] mb-4">
          Player Analytics
        </h1>

        <p className="text-[#6a4a4e] text-lg">Welcome to the Player Analytics</p>
      </div> */}
      <ModelDetail />
      <RuleBasedFeedback />
    </div>
  );
}

export default AdminPlayerAnalytics;
