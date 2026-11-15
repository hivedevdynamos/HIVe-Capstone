import PublicNavbar from "../components/public/PublicNavbar";
import { Outlet, useSearchParams } from "react-router-dom";
import gloveCursor from "../assets/glove.png";

function PublicLayout() {
  // ?embed=1 -> used by the Unity WebView: no navbar, no pull-up margin
  const [searchParams] = useSearchParams();
  const isEmbed = searchParams.get("embed") === "1";

  return (
    <div
      className="public-cursor-area relative min-h-screen bg-white"
      style={{
        "--cursor-glove": `url("${gloveCursor}") 14 4, auto`,
        "--cursor-glove-click": `url("${gloveCursor}") 14 4, pointer`,
      }}
    >
      {!isEmbed && <PublicNavbar />}

      <main
        className={`relative z-0 p-0 ${
          isEmbed ? "" : "-mt-[88px] sm:-mt-[140px]"
        }`}
      >
        <Outlet />
      </main>
    </div>
  );
}

export default PublicLayout;