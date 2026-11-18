import { useContext, useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import AdminNavbar from "../components/admin/AdminNavbar";
import AdminSidebar from "../components/admin/AdminSidebar";
import { UserContext } from "../UserContext.jsx";

const COLLAPSE_KEY = "admin.sidebarCollapsed";

function readCollapsed() {
  try {
    return localStorage.getItem(COLLAPSE_KEY) === "1";
  } catch {
    return false;
  }
}

function AdminLayout() {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(readCollapsed);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const { user, loading } = useContext(UserContext);
  const { pathname } = useLocation();

  // Persist desktop collapse preference
  useEffect(() => {
    try {
      localStorage.setItem(COLLAPSE_KEY, isSidebarCollapsed ? "1" : "0");
    } catch {
      /* storage unavailable: preference just won't persist */
    }
  }, [isSidebarCollapsed]);

  // Close the mobile drawer on any navigation (sidebar link, bell, menu...)
  useEffect(() => {
    setIsMobileSidebarOpen(false);
  }, [pathname]);

  // While the drawer is open: Escape closes it and the page behind can't scroll
  useEffect(() => {
    if (!isMobileSidebarOpen) return undefined;
    const onKey = (e) => e.key === "Escape" && setIsMobileSidebarOpen(false);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [isMobileSidebarOpen]);

  if (loading) {
    return (
      <div
        role="status"
        aria-label="Loading"
        className="flex h-dvh items-center justify-center bg-surface"
      >
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-line border-t-brand" />
      </div>
    );
  }

  const hasAdminRole = user?.roles?.some((role) =>
    String(role).toLowerCase().includes("admin"),
  );

  if (!user || (!Boolean(user.is_superuser) && !hasAdminRole)) {
    return <Navigate to="/admin" replace />;
  }

  return (
    <div className="font-admin flex h-dvh overflow-hidden bg-surface">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-[60] focus:rounded-lg focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-brand focus:shadow"
      >
        Skip to content
      </a>

      <AdminSidebar
        isCollapsed={isSidebarCollapsed}
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        onToggleCollapse={() => setIsSidebarCollapsed((state) => !state)}
      />

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <AdminNavbar
          onOpenSidebar={() => setIsMobileSidebarOpen(true)}
          isSidebarOpen={isMobileSidebarOpen}
        />
        <main id="main" tabIndex={-1} className="flex-1 overflow-y-auto bg-surface text-sm focus:outline-none">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default AdminLayout;