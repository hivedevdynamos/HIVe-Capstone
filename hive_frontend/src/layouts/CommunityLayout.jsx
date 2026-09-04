import CommunityNavbar from "../components/community/CommunityNavbar";
import { Navigate, Outlet } from "react-router-dom";
import { useContext } from "react";
import { UserContext } from "../UserContext.jsx";

function CommunityLayout() {
  const { user, loading } = useContext(UserContext);

  if (loading) {
    return (
      <div className="min-h-screen bg-[linear-gradient(180deg,#cfe9ff_0%,#f9fbff_46%,#fff5f2_100%)]" />
    );
  }

  const hasCommunityRole = user?.roles?.some((role) =>
    String(role).toLowerCase().includes("community"),
  );

  if (!user || (!Boolean(user.is_superuser) && !hasCommunityRole)) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,#cfe9ff_0%,#f9fbff_46%,#fff5f2_100%)]">
      <CommunityNavbar />
      <main className="flex-1 overflow-y-auto bg-transparent p-0">
        <Outlet />
      </main>
    </div>
  );
}

export default CommunityLayout;
