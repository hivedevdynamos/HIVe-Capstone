import PublicNavbar from "../components/public/PublicNavbar";
import GloveCursor from "../components/GloveCursor";
import { Outlet, useSearchParams } from "react-router-dom";

function PublicLayout() {
  // ?embed=1 -> used by the Unity WebView: no navbar, no pull-up margin, native cursor
  const [searchParams] = useSearchParams();
  const isEmbed = searchParams.get("embed") === "1";

  return (
    <div
      className={`${
        isEmbed ? "" : "public-cursor-area"
      } relative min-h-screen bg-white`}
    >
      {!isEmbed && <GloveCursor />}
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
