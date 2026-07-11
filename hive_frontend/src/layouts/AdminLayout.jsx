import AdminNavbar from "../components/admin/AdminNavbar";
import AdminSidebar from "../components/admin/AdminSidebar";
import { Navigate, Outlet } from "react-router-dom";
import { useContext, useState } from "react";
import { UserContext } from "../UserContext.jsx";

function AdminLayout() {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const { user, loading } = useContext(UserContext);

  if (loading) {
    return <div className="flex h-screen overflow-hidden bg-[#FFF9F9]" />;
  }

  const hasAdminRole = user?.roles?.some((role) =>
    String(role).toLowerCase().includes("admin"),
  );

  if (!user || (!Boolean(user.is_superuser) && !hasAdminRole)) {
    return <Navigate to="/admin" replace />;
  }

  return (
    <div className="flex h-screen overflow-hidden bg-[#FFF9F9]">
      <AdminSidebar
        isCollapsed={isSidebarCollapsed}
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        onToggleCollapse={() => setIsSidebarCollapsed((state) => !state)}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <AdminNavbar onOpenSidebar={() => setIsMobileSidebarOpen(true)} />
        {/* <main className="flex-1 overflow-y-auto bg-[#FFF9F9] p-6"> */}
        <main className="flex-1 overflow-y-auto bg-[#FFF9F9] text-sm">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default AdminLayout;
