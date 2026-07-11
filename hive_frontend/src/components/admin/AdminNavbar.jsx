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
      subtitle: "Overview and quick stats",
    },
    "/admin/analytics": {
      title: "Player Analytics",
      subtitle: "Player behavior and metrics",
    },
    "/admin/data": { title: "Public Data", subtitle: "Manage public datasets" },
    "/admin/reports": { title: "Reports", subtitle: "View generated reports" },
    "/admin/submission": {
      title: "Submissions",
      subtitle: "User submissions and moderation",
    },
    "/admin/post": {
      title: "Official Posts",
      subtitle: "Create and manage posts",
    },
    "/admin/invite": {
      title: "Add Admin Account",
      subtitle: "Invite new admin accounts",
    },
    "/admin/settings": {
      title: "Settings",
      subtitle: "App and account settings",
    },
    "/admin/accounts/clinic": {
      title: "Accounts",
      subtitle: "Clinic accounts management",
    },
    "/admin/accounts/community": {
      title: "Accounts",
      subtitle: "Community accounts management",
    },
  };

  let title = "Admin Dashboard";
  let subtitle = "Overview and quick stats";

  // exact match first
  if (routeMap[path]) {
    title = routeMap[path].title;
    subtitle = routeMap[path].subtitle;
  } else if (path.startsWith("/admin/accounts")) {
    title = "Accounts";
    subtitle = path.includes("clinic")
      ? "Clinic accounts management"
      : "Community accounts management";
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
          {/* <button
            aria-label="Notifications"
            type="button"
            className="relative bg-[#F7DCDC] p-2 rounded-lg flex items-center justify-center cursor-default"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5 text-[#8A1B1B]"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6 6 0 10-12 0v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
              />
            </svg>
            <span className="absolute -top-1 -right-1 bg-[#8A1B1B] text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
              2
            </span>
          </button> */}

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
