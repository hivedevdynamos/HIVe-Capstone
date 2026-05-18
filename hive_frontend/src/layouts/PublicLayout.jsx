import PublicNavbar from "../components/public/PublicNavbar";
import { Outlet } from "react-router-dom";

function PublicLayout() {
  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,#cfe9ff_0%,#f9fbff_46%,#fff5f2_100%)]">
      <PublicNavbar />
      <main className="flex-1 overflow-y-auto bg-transparent p-6">
        <Outlet />
      </main>
    </div>
  );
}

export default PublicLayout;
