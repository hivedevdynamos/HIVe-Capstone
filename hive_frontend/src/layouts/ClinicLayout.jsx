import ClinicNavbar from "../components/clinic/ClinicNavbar";
import { Navigate, Outlet } from "react-router-dom";
import { useContext } from "react";
import { UserContext } from "../UserContext.jsx";

function ClinicLayout() {
  const { user, loading } = useContext(UserContext);

  if (loading) {
    return (
      <div className="min-h-screen bg-[linear-gradient(180deg,#cfe9ff_0%,#f9fbff_46%,#fff5f2_100%)]" />
    );
  }

  const hasClinicRole = user?.roles?.some((role) =>
    String(role).toLowerCase().includes("clinic"),
  );

  if (!user || (!Boolean(user.is_superuser) && !hasClinicRole)) {
    return <Navigate to="/clinic" replace />;
  }

  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,#cfe9ff_0%,#f9fbff_46%,#fff5f2_100%)]">
      <ClinicNavbar />
      <main className="flex-1 overflow-y-auto bg-transparent p-0">
        <Outlet />
      </main>
    </div>
  );
}

export default ClinicLayout;
