import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { API_BASE } from "./UserContext.jsx";
import { useContext, useEffect } from "react";
import axios from "axios";

// Login
import AdminLogin from "./pages/admin/AdminLogin.jsx";
import ClinicLogin from "./pages/clinic/ClinicLogin.jsx";

// Layouts
import AdminLayout from "./layouts/AdminLayout";
import CommunityLayout from "./layouts/CommunityLayout.jsx";
import PublicLayout from "./layouts/PublicLayout.jsx";
import ClinicLayout from "./layouts/ClinicLayout.jsx";

// Public
import PublicHome from "./pages/public/PublicHome.jsx";
import PublicCommunity from "./pages/public/PublicCommunity.jsx";
import PublicPlayGame from "./pages/public/PublicPlayGame.jsx";
import PublicLearnHIV from "./pages/public/PublicLearnHIV.jsx";
import PublicClinicDirectory from "./pages/public/PublicClinicDirectory.jsx";
import PublicReqEmailVerification from "./components/public/PublicReqEmailVerification.jsx";
import PublicResetPassword from "./components/public/PublicResetPassword.jsx";
import GoogleOAuthCallback from "./pages/public/GoogleOAuthCallback.jsx";

// Community
import CommunityHome from "./pages/community/CommunityHome.jsx";
import Community from "./pages/community/Community.jsx";
import CommunityLearnHIV from "./pages/community/CommunityLearnHIV.jsx";
import CommunityClinicDirectory from "./pages/community/CommunityClinicDirectory.jsx";
import CommunityProfile from "./pages/community/CommunityProfile.jsx";
import CommunityAccount from "./pages/community/CommunityAccount.jsx";

// Admin
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminPlayerAnalytics from "./pages/admin/AdminPlayerAnalytics";
import AdminPublicData from "./pages/admin/AdminPublicData";
import AdminReports from "./pages/admin/AdminReports";
import AdminClinic from "./pages/admin/accounts/AdminClinic";
import AdminCommunity from "./pages/admin/accounts/AdminCommunity";
import AdminSubmission from "./pages/admin/AdminSubmission";
import AdminOfficialPost from "./pages/admin/AdminOfficialPost";
import AdminSettings from "./pages/admin/AdminSettings";
import AdminForgotPassword from "./pages/admin/AdminForgotPassword.jsx";

// Clinic
import ClinicSignup from "./pages/clinic/ClinicSignup.jsx";
import ClinicForgotPassword from "./pages/clinic/ClinicForgotPassword.jsx";
import ClinicDashboard from "./pages/clinic/ClinicDashboard.jsx";
import ClinicAppointments from "./pages/clinic/ClinicAppointments.jsx";
import ClinicServices from "./pages/clinic/ClinicServices.jsx";
import ClinicProfile from "./pages/clinic/ClinicProfile.jsx";
import ClinicAccount from "./pages/clinic/ClinicAccount.jsx";

function App() {
  // Ensure csrftoken cookie is set for SPA requests. This is a one-time call when routes mount.
  useEffect(() => {
    axios
      .get(`${API_BASE}/auth_system/get_csrf/`, {
        withCredentials: true,
      })
      .catch(() => {});
  }, []);

  return (
    <Router>
      <Routes>
        {/* Public routes without PublicLayout */}
        <Route
          path="/req-email-verification"
          element={<PublicReqEmailVerification />}
        />
        <Route path="/auth/google/callback" element={<GoogleOAuthCallback />} />
        <Route path="/reset-password" element={<PublicResetPassword />} />

        {/* Public routes without PublicLayout Password Reset */}
        <Route
          path="/admin/forgot-password"
          element={<AdminForgotPassword />}
        />
        <Route
          path="/clinic/forgot-password"
          element={<ClinicForgotPassword />}
        />

        {/* Signup */}
        <Route path="/clinic/signup" element={<ClinicSignup />} />

        {/* Login */}
        <Route path="/admin" element={<AdminLogin />} />
        <Route path="/clinic" element={<ClinicLogin />} />

        {/* Optional alias */}
        <Route path="/login" element={<Navigate to="/admin" replace />} />
        <Route
          path="/clinic-login"
          element={<Navigate to="/clinic" replace />}
        />

        {/* Protected Public routes wrapped with PublicLayout */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<PublicHome />} />
          <Route path="/public-community" element={<PublicCommunity />} />
          <Route path="/play" element={<PublicPlayGame />} />
          <Route path="/learn" element={<PublicLearnHIV />} />
          <Route path="/clinics" element={<PublicClinicDirectory />} />
        </Route>

        {/* Protected Community routes wrapped with CommunityLayout */}
        <Route element={<CommunityLayout />}>
          <Route path="/community/home" element={<CommunityHome />} />
          <Route path="/community" element={<Community />} />
          <Route path="/community/learn-hiv" element={<CommunityLearnHIV />} />
          <Route
            path="/community/clinics"
            element={<CommunityClinicDirectory />}
          />
          <Route path="/community/profile" element={<CommunityProfile />} />
          <Route path="/community/account" element={<CommunityAccount />} />
        </Route>

        {/* Protected Admin routes wrapped with AdminLayout */}
        <Route element={<AdminLayout />}>
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/analytics" element={<AdminPlayerAnalytics />} />
          <Route path="/admin/data" element={<AdminPublicData />} />
          <Route path="/admin/reports" element={<AdminReports />} />
          <Route path="/admin/accounts/clinic" element={<AdminClinic />} />
          <Route
            path="/admin/accounts/community"
            element={<AdminCommunity />}
          />
          <Route path="/admin/submission" element={<AdminSubmission />} />
          <Route path="/admin/post" element={<AdminOfficialPost />} />
          <Route path="/admin/settings" element={<AdminSettings />} />
        </Route>

        {/* Protected Clinic routes wrapped with ClinicLayout */}
        <Route element={<ClinicLayout />}>
          <Route path="/clinic/dashboard" element={<ClinicDashboard />} />
          <Route path="/clinic/appointments" element={<ClinicAppointments />} />
          <Route path="/clinic/services" element={<ClinicServices />} />
          <Route path="/clinic/profile" element={<ClinicProfile />} />
          <Route path="/clinic/account" element={<ClinicAccount />} />
        </Route>

        {/* Catch-all */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
