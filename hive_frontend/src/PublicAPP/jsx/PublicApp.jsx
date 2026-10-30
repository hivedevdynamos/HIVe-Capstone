import { Routes, Route } from "react-router-dom";
import PublicLayout from "../../layouts/PublicLayout.jsx";

// Public pages
import PublicHome from "../../pages/public/PublicHome.jsx";
import PublicCommunity from "../../pages/public/PublicCommunity.jsx";
import PublicPlayGame from "../../pages/public/PublicPlayGame.jsx";
import PublicLearnHIV from "../../pages/public/PublicLearnHIV.jsx";
import PublicClinicDirectory from "../../pages/public/PublicClinicDirectory.jsx";
import PublicReqEmailVerification from "../../components/public/PublicReqEmailVerification.jsx";
import PublicResetPassword from "../../components/public/PublicResetPassword.jsx";
import GoogleOAuthCallback from "../../pages/public/GoogleOAuthCallback.jsx";

// CSS
import "../css/PublicApp.css";

export default function PublicApp() {
  return (
    <>
      {/* Public routes without PublicLayout */}
      <Routes>
        <Route
          path="/req-email-verification"
          element={<PublicReqEmailVerification />}
        />
        <Route path="/auth/google/callback" element={<GoogleOAuthCallback />} />
        <Route path="/reset-password" element={<PublicResetPassword />} />

        {/* Protected Public routes wrapped with PublicLayout */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<PublicHome />} />
          <Route path="/public-community" element={<PublicCommunity />} />
          <Route path="/play" element={<PublicPlayGame />} />
          <Route path="/learn" element={<PublicLearnHIV />} />
          <Route path="/clinics" element={<PublicClinicDirectory />} />
        </Route>
      </Routes>
    </>
  );
}
