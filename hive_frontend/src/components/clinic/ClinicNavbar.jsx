import { useContext, useEffect, useRef, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import UserContext from "../../UserContext.jsx";
import userIcon from "../../assets/user.png";
import logo from "../../assets/logo.png";

function ClinicNavbar() {
  const { user, logout } = useContext(UserContext);
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const profileMenuRef = useRef(null);

  useEffect(() => {
    const handleDocumentClick = (event) => {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(event.target)
      ) {
        setIsProfileMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleDocumentClick);
    return () => document.removeEventListener("mousedown", handleDocumentClick);
  }, []);

  const handleLogout = async () => {
    try {
      await logout();
    } catch (err) {
      console.error("Logout failed:", err);
    } finally {
      setIsProfileMenuOpen(false);
      setIsMenuOpen(false);
      navigate("/", { replace: true, state: { loggedOut: true } });
    }
  };

  const navItemClasses = ({ isActive }) =>
    [
      "relative rounded-full px-5 py-2 text-sm font-extrabold uppercase tracking-wide transition-all duration-200",
      isActive
        ? "bg-[#EBF6E4] text-[#2D5A33] shadow-[0_3px_0_rgba(63,143,78,0.75),0_6px_16px_rgba(63,143,78,0.18)]"
        : "text-[#2B6B58] hover:text-[#2D5A33] hover:bg-[#F4FAEE]",
    ].join(" ");

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[#E6EFE1] bg-white shadow-[0_6px_18px_rgba(0,0,0,0.04)] font-[Poppins,_sans-serif]">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 py-3 md:px-8">
        <div className="flex items-center gap-3 shrink-0">
          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#D7E8D0] bg-white shadow-[0_2px_6px_rgba(0,0,0,0.08)] overflow-hidden">
            <img
              src={logo}
              alt="HIVe logo"
              className="h-8 w-8 object-contain scale-350"
            />
          </div>
          <span className="text-[1.35rem] font-extrabold tracking-tight text-[#E53935]">
            HIVe Clinic
          </span>
        </div>

        <nav className="hidden flex-1 items-center justify-center gap-4 lg:flex">
          <NavLink to="/clinic/dashboard" className={navItemClasses}>
            Dashboard
          </NavLink>
          <NavLink to="/clinic/appointments" className={navItemClasses}>
            Appointments
          </NavLink>
          <NavLink to="/clinic/services" className={navItemClasses}>
            Clinics
          </NavLink>
          <NavLink to="/clinic/profile" className={navItemClasses}>
            Profile
          </NavLink>
        </nav>

        <div className="flex items-center gap-3">

                    
          {/* Notification */}
          <div className="relative">
            <button
              type="button"
              aria-label="Notifications"
              aria-expanded={isNotificationOpen}
              onClick={() => setIsNotificationOpen((prev) => !prev)}
              className="relative flex h-11 w-11 items-center justify-center rounded-full border border-[#EEF7D7] bg-[#F4FFD9] text-[#304F42] shadow-[0_4px_10px_rgba(0,0,0,0.06)] transition hover:bg-[#EFFAD0]"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <path
                  d="M15 17h5l-1.4-1.4A2 2 0 0118 14.2V11a6 6 0 10-12 0v3.2a2 2 0 01-.6 1.4L4 17h5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path d="M10 17a2 2 0 004 0" strokeLinecap="round" />
              </svg>

              {/* Notification indicator */}
              <span className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full bg-[#E53935] ring-2 ring-[#F4FFD9]" />
            </button>

            {isNotificationOpen && (
              <div className="absolute right-0 top-full z-50 mt-3 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-[#DCE8D6] bg-white shadow-[0_18px_40px_rgba(0,0,0,0.15)]">
                <div className="flex items-center justify-between border-b border-[#E6EFE1] px-4 py-3">
                  <h3 className="font-bold text-[#304F42]">
                    Notifications
                  </h3>

                  <button
                    type="button"
                    onClick={() => setIsNotificationOpen(false)}
                    aria-label="Close notifications"
                    className="rounded-full px-2 py-1 text-lg text-gray-500 hover:bg-gray-100"
                  >
                    &times;
                  </button>
                </div>

                <div className="p-4">
                  <div className="flex gap-3 rounded-xl bg-[#F4FAEE] p-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[#2D5A33]">
                      <svg
                        viewBox="0 0 24 24"
                        className="h-5 w-5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                      >
                        <rect x="3" y="5" width="18" height="14" rx="2" />
                        <path d="m3 7 9 6 9-6" />
                      </svg>
                    </div>

                    <div>
                      <p className="text-sm font-bold text-[#304F42]">
                        Welcome to HIVe Clinic
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-gray-600">
                        Check your dashboard for clinic updates and appointment requests.
                      </p>
                      <p className="mt-2 text-[11px] text-gray-400">
                        Sample notification
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsNotificationOpen(false)}
                    className="mt-3 w-full rounded-xl bg-[#304F42] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#2D5A33]"
                  >
                    Close notifications
                  </button>
                </div>
              </div>
            )}
          </div>


          <div
            className="relative hidden items-center gap-2 md:flex"
            ref={profileMenuRef}
          >
            <span className="text-sm font-semibold text-[#3F5A49]">
              {user?.clinic_name || user?.email || "Clinic Name"}
            </span>
            <button
              type="button"
              onClick={() => setIsProfileMenuOpen((state) => !state)}
              aria-haspopup="menu"
              aria-expanded={isProfileMenuOpen}
              aria-label="Open profile menu"
              className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full bg-[#304F42] shadow-[0_4px_10px_rgba(0,0,0,0.1)] ring-0 transition hover:scale-[1.03]"
            >
              <img
                src={user?.profile_img || userIcon}
                alt="User profile"
                className="h-full w-full object-cover"
              />
            </button>

            {isProfileMenuOpen && (
              <div
                role="menu"
                className="absolute right-0 top-full z-50 mt-3 w-44 overflow-hidden rounded-2xl border border-[#DCE8D6] bg-white shadow-[0_18px_40px_rgba(0,0,0,0.12)]"
              >
                <NavLink
                  to="/clinic/account"
                  onClick={() => setIsProfileMenuOpen(false)}
                  className="block px-4 py-3 text-sm font-semibold text-[#395246] transition-colors hover:bg-[#F4FAEE] hover:text-[#2D5A33]"
                >
                  Account
                </NavLink>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="block w-full px-4 py-3 text-left text-sm font-semibold text-[#395246] transition-colors hover:bg-[#F4FAEE] hover:text-[#2D5A33]"
                >
                  Logout
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setIsMenuOpen((state) => !state)}
            aria-label={isMenuOpen ? "Close menu" : "Open menu"}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#DCE8D6] bg-white text-[#2D5A33] shadow-sm transition hover:bg-[#F4FAEE] lg:hidden"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              {isMenuOpen ? (
                <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
              ) : (
                <>
                  <path d="M4 7h16" strokeLinecap="round" />
                  <path d="M4 12h16" strokeLinecap="round" />
                  <path d="M4 17h16" strokeLinecap="round" />
                </>
              )}
            </svg>
          </button>
        </div>
      </div>

      {isMenuOpen && (
        <div className="border-t border-[#E6EFE1] bg-white px-4 py-4 shadow-[0_12px_24px_rgba(0,0,0,0.05)] lg:hidden">
          <nav className="flex flex-col gap-2 text-sm font-extrabold uppercase tracking-wide text-[#2B6B58]">
            <NavLink
              to="/clinic/dashboard"
              onClick={() => setIsMenuOpen(false)}
              className={({ isActive }) =>
                [
                  "rounded-2xl px-4 py-3 transition-colors",
                  isActive
                    ? "bg-[#EBF6E4] text-[#2D5A33]"
                    : "hover:bg-[#F4FAEE] hover:text-[#2D5A33]",
                ].join(" ")
              }
            >
              Dashboard
            </NavLink>

            <NavLink
              to="/clinic/appointments"
              onClick={() => setIsMenuOpen(false)}
              className={({ isActive }) =>
                [
                  "rounded-2xl px-4 py-3 transition-colors",
                  isActive
                    ? "bg-[#EBF6E4] text-[#2D5A33]"
                    : "hover:bg-[#F4FAEE] hover:text-[#2D5A33]",
                ].join(" ")
              }
            >
              Appointments
            </NavLink>

            <NavLink
              to="/clinic/services"
              onClick={() => setIsMenuOpen(false)}
              className={({ isActive }) =>
                [
                  "rounded-2xl px-4 py-3 transition-colors",
                  isActive
                    ? "bg-[#EBF6E4] text-[#2D5A33]"
                    : "hover:bg-[#F4FAEE] hover:text-[#2D5A33]",
                ].join(" ")
              }
            >
              Clinics
            </NavLink>

            <NavLink
              to="/clinic/profile"
              onClick={() => setIsMenuOpen(false)}
              className={({ isActive }) =>
                [
                  "rounded-2xl px-4 py-3 transition-colors",
                  isActive
                    ? "bg-[#EBF6E4] text-[#2D5A33]"
                    : "hover:bg-[#F4FAEE] hover:text-[#2D5A33]",
                ].join(" ")
              }
            >
              Profile
            </NavLink>

            <NavLink
              to="/clinic/account"
              onClick={() => setIsMenuOpen(false)}
              className={({ isActive }) =>
                [
                  "rounded-2xl px-4 py-3 transition-colors",
                  isActive
                    ? "bg-[#EBF6E4] text-[#2D5A33]"
                    : "hover:bg-[#F4FAEE] hover:text-[#2D5A33]",
                ].join(" ")
              }
            >
              Account
            </NavLink>

            <button
              type="button"
              onClick={() => {
                setIsMenuOpen(false);
                handleLogout();
              }}
              className="rounded-full border border-[#DCE8D6] bg-[#F4FFD9] px-3 py-2 text-xs font-extrabold uppercase tracking-wide text-[#2D5A33] shadow-[0_4px_10px_rgba(0,0,0,0.05)]"
            >
              Logout
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}

export default ClinicNavbar;
