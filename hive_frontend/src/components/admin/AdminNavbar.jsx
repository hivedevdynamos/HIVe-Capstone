import React, { useContext } from "react";
import { useLocation } from "react-router-dom";
import UserContext from "../../UserContext.jsx";
import userIcon from "../../assets/user.png";
import NotificationBell from "./notifications/NotificationBell.jsx";

function AdminNavbar({ onOpenSidebar }) {
  const { user } = useContext(UserContext);
  const location = useLocation();

  const path = location.pathname || "/admin/dashboard";

  const routeMap = {
    "/admin/dashboard": {
      title: "Admin Dashboard",
      subtitle: "Monitor system activity and notifications",
    },
    "/admin/analytics": {
      title: "Player Analytics",
      subtitle: "Explore behavioral risk assessments and session insights",
    },
    "/admin/data": {
      title: "Public Data",
      subtitle: "Manage DOH HIV/AIDS case datasets",
    },
    "/admin/reports": {
      title: "Reports",
      subtitle: "View and export aggregated behavioral risk reports",
    },
    "/admin/submission": {
      title: "Submissions",
      subtitle: "Review data requests and user feedback",
    },
    "/admin/post": {
      title: "Official Posts",
      subtitle: "Publish and manage health advisories and announcements",
    },
    "/admin/invite": {
      title: "Add Admin Account",
      subtitle: "Invite and register new administrator accounts",
    },
    "/admin/settings": {
      title: "Settings",
      subtitle: "Configure app and account preferences",
    },
    "/admin/accounts/clinic": {
      title: "Accounts",
      subtitle: "Manage clinic account registrations and approvals",
    },
    "/admin/accounts/community": {
      title: "Accounts",
      subtitle: "Manage community user accounts and access",
    },
  };

  let title = "Admin Dashboard";
  let subtitle = "Monitor system activity and notifications";

  // exact match first
  if (routeMap[path]) {
    title = routeMap[path].title;
    subtitle = routeMap[path].subtitle;
  } else if (path.startsWith("/admin/accounts")) {
    title = "Accounts";
    subtitle = path.includes("clinic")
      ? "Manage clinic account registrations and approvals"
      : "Manage community user accounts and access";
  } else {
    // try partial matches
    for (const key of Object.keys(routeMap)) {
      if (path.startsWith(key)) {
        title = routeMap[key].title;
        subtitle = routeMap[key].subtitle;
        break;
      }
    }
  }

  return (
    <header
      className="sticky top-0 z-30 w-full border-b border-[#ead8d8] bg-[#FFF9F9]/95 px-4 py-3 text-[#8A1B1B] backdrop-blur md:px-6 md:py-4"
      style={{ fontFamily: "Poppins, sans-serif" }}
    >
      <div className="mx-auto flex max-w-full items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenSidebar}
            aria-label="Open sidebar"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#ead8d8] bg-[#F7DCDC] text-[#8A1B1B] shadow-sm transition hover:bg-[#f3d3d3] lg:hidden"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M4 7h16" strokeLinecap="round" />
              <path d="M4 12h16" strokeLinecap="round" />
              <path d="M4 17h16" strokeLinecap="round" />
            </svg>
          </button>

          <div className="min-w-0">
            <h2 className="truncate text-lg font-extrabold md:text-3xl">
              {title}
            </h2>
            <p className="mt-1 hidden text-sm text-[#8A1B1B]/80 sm:block">
              {subtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 md:gap-4">
          <NotificationBell />
          <span className="hidden sm:inline text-sm">{user?.email}</span>

          <div className="h-10 w-10 overflow-hidden rounded-full bg-[#8A1B1B] flex items-center justify-center">
            <img
              src={user?.profile_img || userIcon}
              alt="User profile"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>
    </header>
  );
}

export default AdminNavbar;