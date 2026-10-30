import PublicNavbar from "../components/public/PublicNavbar";
import { Outlet } from "react-router-dom";

function PublicLayout() {
  return (
    <div className="relative min-h-screen bg-white">
      <PublicNavbar />

      <main className="relative z-0 -mt-[88px] p-0 sm:-mt-[140px]">
        <Outlet />
      </main>
    </div>
  );
}

export default PublicLayout;