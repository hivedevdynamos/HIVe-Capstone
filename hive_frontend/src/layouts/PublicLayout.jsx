import PublicNavbar from "../components/public/PublicNavbar";
import { Outlet } from "react-router-dom";
import gloveCursor from "../assets/glove.png";

function PublicLayout() {
  return (
    <div
      className="public-cursor-area relative min-h-screen bg-white"
      style={{
        "--cursor-glove": `url("${gloveCursor}") 14 4, auto`,
        "--cursor-glove-click": `url("${gloveCursor}") 14 4, pointer`,
      }}
    >
      <PublicNavbar />

      <main className="relative z-0 -mt-[88px] p-0 sm:-mt-[140px]">
        <Outlet />
      </main>
    </div>
  );
}

export default PublicLayout;