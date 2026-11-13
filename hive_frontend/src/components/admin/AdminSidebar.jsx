import { useContext } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import UserContext from "../../UserContext.jsx";
import logo from "../../assets/hive_logo_circle_plain.png";
import dashboardIcon from "../../assets/dashboard.png";
import analyticsIcon from "../../assets/player-analytics.png";
import dataIcon from "../../assets/data.png";
import reportsIcon from "../../assets/reports.png";
import accountsIcon from "../../assets/accounts.png";
import submissionsIcon from "../../assets/submit.png";
import postsIcon from "../../assets/post.png";
import invitationIcon from "../../assets/add_admin.png";
import settingsIcon from "../../assets/settings.png";
import logoutIcon from "../../assets/logout.png";


function AdminSidebar({
  isCollapsed = false,
  isMobileOpen = false,
  onToggleCollapse,
  onCloseMobile = () => {},
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const { logout } = useContext(UserContext);

  const handleLogout = async () => {
    try {
      await logout();
    } catch (err) {
      console.error("Logout failed:", err);
    } finally {
      navigate("/admin", { replace: true, state: { loggedOut: true } });
    }
  };

  const itemClass = ({ isActive }, base = "") =>
    [
      "group flex w-full items-center rounded-lg px-4 py-3 transition-colors",
      isCollapsed ? "justify-center" : "gap-3",
      isActive ? "bg-white font-bold shadow-sm" : "hover:bg-white/70",
      base,
    ].join(" ");

  return (
    <>
      {isMobileOpen && (
        <button
          type="button"
          aria-label="Close sidebar overlay"
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-screen shrink-0 flex-col border-r border-[#ead8d8] bg-[#F0E1E1] text-[#8A1B1B] transition-transform duration-300 lg:sticky lg:translate-x-0 ${
          isMobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        } ${isCollapsed ? "w-20 lg:w-20" : "w-72 lg:w-64"}`}
        style={{ fontFamily: "Poppins, sans-serif" }}
      >
        <div className="flex items-center justify-between gap-3 px-3 py-4">
          <div className="flex min-w-0 items-center gap-3 overflow-hidden">
            {!isCollapsed ? (
              <>
                <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white shadow-sm">
                  <img
                    src={logo}
                    alt="HIVe logo"
                    className="h-7 w-7 object-contain scale-150"
                  />
                </div>
                <h1 className="truncate text-xl font-semibold">HIVe Admin</h1>
              </>
            ) : (
              <div className="h-10 w-10" />
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close sidebar"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#d9c2c2] bg-white text-[#8A1B1B] shadow-sm transition hover:bg-[#fffafa] lg:hidden"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <path
                  d="M9 18l6-6-6-6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>

            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#d9c2c2] bg-white text-[#8A1B1B] shadow-sm transition hover:bg-[#fffafa] lg:flex"
            >
              {isCollapsed ? (
                <svg
                  viewBox="0 0 24 24"
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                >
                  <path
                    d="M15 18l-6-6 6-6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              ) : (
                <svg
                  viewBox="0 0 24 24"
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                >
                  <path
                    d="M9 18l6-6-6-6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
            </button>
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          <nav className="flex-1 px-3 pb-4">
            <ul className="mt-4 space-y-2">
              <li>
                <NavLink
                  to="/admin/dashboard"
                  onClick={onCloseMobile}
                  className={(state) => itemClass(state)}
                >
                  <img
                    src={dashboardIcon}
                    alt="Dashboard"
                    className="h-5 w-5 object-contain"
                  />
                  {!isCollapsed && (
                    <span className="text-sm group-hover:font-bold">
                      Dashboard
                    </span>
                  )}
                </NavLink>
              </li>

              <li>
                <NavLink
                  to="/admin/analytics"
                  onClick={onCloseMobile}
                  className={(state) => itemClass(state)}
                >
                  <img
                    src={analyticsIcon}
                    alt="Player Analytics"
                    className="h-5 w-5 object-contain"
                  />
                  {!isCollapsed && (
                    <span className="text-sm group-hover:font-bold">
                      Player Analytics
                    </span>
                  )}
                </NavLink>
              </li>

              <li>
                <NavLink
                  to="/admin/data"
                  onClick={onCloseMobile}
                  className={(state) => itemClass(state)}
                >
                  <img
                    src={dataIcon}
                    alt="Public Data"
                    className="h-5 w-5 object-contain"
                  />
                  {!isCollapsed && (
                    <span className="text-sm group-hover:font-bold">
                      Public Data
                    </span>
                  )}
                </NavLink>
              </li>

              <li>
                <NavLink
                  to="/admin/reports"
                  onClick={onCloseMobile}
                  className={(state) => itemClass(state)}
                >
                  <img
                    src={reportsIcon}
                    alt="Reports"
                    className="h-5 w-5 object-contain"
                  />
                  {!isCollapsed && (
                    <span className="text-sm group-hover:font-bold">
                      Reports
                    </span>
                  )}
                </NavLink>
              </li>

              <li>
                <div
                  className={`rounded-lg px-4 py-3 transition-colors hover:bg-white/70 ${
                    isCollapsed ? "px-0" : ""
                  }`}
                >
                  <div
                    className={`group flex items-center ${
                      isCollapsed ? "justify-center" : "gap-3"
                    }`}
                  >
                    <img
                      src={accountsIcon}
                      alt="Accounts"
                      className="h-5 w-5 object-contain"
                    />
                    {!isCollapsed && (
                      <span className="text-sm group-hover:font-bold">
                        Accounts
                      </span>
                    )}
                  </div>

                  {!isCollapsed && (
                    <ul className="ml-9 mt-2 space-y-1 text-sm text-[#8A1B1B]/90">
                      <li>
                        <NavLink
                          to="/admin/accounts/clinic"
                          onClick={onCloseMobile}
                          className={({ isActive }) =>
                            [
                              "block py-1",
                              isActive
                                ? "font-bold text-[#8A1B1B]"
                                : "hover:font-bold",
                            ].join(" ")
                          }
                        >
                          Clinic
                        </NavLink>
                      </li>
                      <li>
                        <NavLink
                          to="/admin/accounts/community"
                          onClick={onCloseMobile}
                          className={({ isActive }) =>
                            [
                              "block py-1",
                              isActive
                                ? "font-bold text-[#8A1B1B]"
                                : "hover:font-bold",
                            ].join(" ")
                          }
                        >
                          Community
                        </NavLink>
                      </li>
                    </ul>
                  )}
                </div>
              </li>

              <li>
                <NavLink
                  to="/admin/submission"
                  onClick={onCloseMobile}
                  className={(state) => itemClass(state)}
                >
                  <img
                    src={submissionsIcon}
                    alt="Submissions"
                    className="h-5 w-5 object-contain"
                  />
                  {!isCollapsed && (
                    <span className="text-sm group-hover:font-bold">
                      Submissions
                    </span>
                  )}
                </NavLink>
              </li>

              <li>
                <NavLink
                  to="/admin/post"
                  onClick={onCloseMobile}
                  className={(state) => itemClass(state)}
                >
                  <img
                    src={postsIcon}
                    alt="Official Posts"
                    className="h-5 w-5 object-contain"
                  />
                  {!isCollapsed && (
                    <span className="text-sm group-hover:font-bold">
                      Official Posts
                    </span>
                  )}
                </NavLink>
              </li>
              <li>
                <NavLink
                  to="/admin/invite"
                  onClick={onCloseMobile}
                  className={(state) => itemClass(state)}
                >
                  <img
                    src={invitationIcon}
                    alt="Admin Invitations"
                    className="h-5 w-5 object-contain"
                  />
                  {!isCollapsed && (
                    <span className="text-sm group-hover:font-bold">
                      Add Admin Account
                    </span>
                  )}
                </NavLink>
              </li>
            </ul>
          </nav>

          <div className="px-3 pb-4 pt-2">
            <NavLink
              to="/admin/settings"
              onClick={onCloseMobile}
              className={(state) => itemClass(state)}
            >
              <img
                src={settingsIcon}
                alt="Settings"
                className="h-5 w-5 object-contain"
              />
              {!isCollapsed && (
                <span className="text-sm group-hover:font-bold">Settings</span>
              )}
            </NavLink>

            <button
              type="button"
              onClick={handleLogout}
              className={`group mt-3 flex w-full items-center rounded-lg px-4 py-3 transition-colors hover:bg-white/70 ${
                isCollapsed ? "justify-center" : "gap-3"
              }`}
            >
              <img
                src={logoutIcon}
                alt="Logout"
                className="h-5 w-5 object-contain"
              />
              {!isCollapsed && (
                <span className="text-sm font-semibold group-hover:font-bold">
                  Logout
                </span>
              )}
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}

export default AdminSidebar;
