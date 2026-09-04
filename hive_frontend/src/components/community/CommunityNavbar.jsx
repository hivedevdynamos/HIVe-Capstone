import { useContext, useEffect, useRef, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import UserContext from "../../UserContext.jsx";
import userIcon from "../../assets/user.png";
import logo from "../../assets/logo.png";

function CommunityNavbar() {
  const { user, logout } = useContext(UserContext);
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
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
      navigate("/", { replace: true, state: { loggedOut: true } });
    }
  };

  return (
    <header
      className="sticky top-0 z-40 w-full border-b border-white/30 bg-[#F9E5E4] backdrop-blur-xl shadow-[0_10px_30px_rgba(0,0,0,0.08)]"
      style={{ fontFamily: "Poppins, sans-serif" }}
    >
      <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-4 px-4 py-3 md:px-8">
        <div className="flex items-center gap-3 shrink-0">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-[0_8px_24px_rgba(0,0,0,0.12)] ring-1 ring-white/80 backdrop-blur-sm overflow-hidden">
            <img
              src={logo}
              alt="HIVe logo"
              className="h-8 w-8 object-contain scale-350"
            />
          </div>
        </div>

        <nav className="hidden flex-1 items-center justify-center gap-6 lg:flex">
          <NavLink
            to="/community/home"
            className={({ isActive }) =>
              [
                "relative rounded-full px-4 py-2 text-sm font-extrabold uppercase tracking-wide transition-all duration-200",
                isActive
                  ? "text-[#ED4348] drop-shadow-[0_1px_0_rgba(255,255,255,0.95)]"
                  : "text-[#1f1f1f]/90 hover:text-[#ED4348]",
              ].join(" ")
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={`absolute inset-x-3 bottom-1 h-1 rounded-full transition-opacity ${
                    isActive ? "bg-[#F52C2C] opacity-100" : "opacity-0"
                  }`}
                />
                <span className="relative z-10">Home</span>
              </>
            )}
          </NavLink>
 
          <NavLink
            to="/community"
            end
            className={({ isActive }) =>
              [
                "relative rounded-full px-4 py-2 text-sm font-extrabold uppercase tracking-wide transition-all duration-200",
                isActive
                  ? "text-[#ED4348] drop-shadow-[0_1px_0_rgba(255,255,255,0.95)]"
                  : "text-[#1f1f1f]/90 hover:text-[#ED4348]",
              ].join(" ")
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={`absolute inset-x-3 bottom-1 h-1 rounded-full transition-opacity ${
                    isActive ? "bg-[#F52C2C] opacity-100" : "opacity-0"
                  }`}
                />
                <span className="relative z-10">Community</span>
              </>
            )}
          </NavLink>

          <NavLink
            to="/community/learn-hiv"
            className={({ isActive }) =>
              [
                "relative rounded-full px-4 py-2 text-sm font-extrabold uppercase tracking-wide transition-all duration-200",
                isActive
                  ? "text-[#ED4348] drop-shadow-[0_1px_0_rgba(255,255,255,0.95)]"
                  : "text-[#1f1f1f]/90 hover:text-[#ED4348]",
              ].join(" ")
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={`absolute inset-x-3 bottom-1 h-1 rounded-full transition-opacity ${
                    isActive ? "bg-[#F52C2C] opacity-100" : "opacity-0"
                  }`}
                />
                <span className="relative z-10">Learn HIV</span>
              </>
            )}
          </NavLink>

          <NavLink
            to="/community/clinics"
            className={({ isActive }) =>
              [
                "relative rounded-full px-4 py-2 text-sm font-extrabold uppercase tracking-wide transition-all duration-200",
                isActive
                  ? "text-[#ED4348] drop-shadow-[0_1px_0_rgba(255,255,255,0.95)]"
                  : "text-[#1f1f1f]/90 hover:text-[#ED4348]",
              ].join(" ")
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={`absolute inset-x-3 bottom-1 h-1 rounded-full transition-opacity ${
                    isActive ? "bg-[#F52C2C] opacity-100" : "opacity-0"
                  }`}
                />
                <span className="relative z-10">Clinic Directory</span>
              </>
            )}
          </NavLink>

          <NavLink
            to="/community/profile"
            className={({ isActive }) =>
              [
                "relative rounded-full px-4 py-2 text-sm font-extrabold uppercase tracking-wide transition-all duration-200",
                isActive
                  ? "text-[#ED4348] drop-shadow-[0_1px_0_rgba(255,255,255,0.95)]"
                  : "text-[#1f1f1f]/90 hover:text-[#ED4348]",
              ].join(" ")
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={`absolute inset-x-3 bottom-1 h-1 rounded-full transition-opacity ${
                    isActive ? "bg-[#F52C2C] opacity-100" : "opacity-0"
                  }`}
                />
                <span className="relative z-10">Profile</span>
              </>
            )}
          </NavLink>
        </nav>

        <div className="flex items-center gap-2 shrink-0 sm:gap-3">
          <button
            type="button"
            aria-label="Notifications"
            className="relative flex h-11 w-11 items-center justify-center rounded-full border border-[#f0d8d8] bg-white/80 text-[#AE2A3B] shadow-[0_8px_20px_rgba(0,0,0,0.08)] transition hover:bg-white"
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
            <span className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full bg-[#c21f2f] ring-2 ring-white" />
          </button>

          <div
            className="relative hidden items-center gap-2 md:flex"
            ref={profileMenuRef}
          >
            <span className="text-sm font-extrabold uppercase tracking-wide text-[#6f1f26]">
              {user?.email}
            </span>
            <button
              type="button"
              onClick={() => setIsProfileMenuOpen((state) => !state)}
              aria-haspopup="menu"
              aria-expanded={isProfileMenuOpen}
              aria-label="Open profile menu"
              className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full border border-[#f0b1dc] bg-[#f9a9dd] shadow-[0_8px_20px_rgba(0,0,0,0.08)] ring-0 transition hover:scale-[1.03]"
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
                className="absolute right-0 top-full z-50 mt-3 w-44 overflow-hidden rounded-2xl border border-[#f0d8d8] bg-white shadow-[0_18px_40px_rgba(0,0,0,0.14)]"
              >
                <NavLink
                  to="/community/account"
                  onClick={() => setIsProfileMenuOpen(false)}
                  className="block px-4 py-3 text-sm font-semibold text-[#5f2a2f] transition-colors hover:bg-[#fff2f3] hover:text-[#ED4348]"
                >
                  Account
                </NavLink>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="block w-full px-4 py-3 text-left text-sm font-semibold text-[#5f2a2f] transition-colors hover:bg-[#fff2f3] hover:text-[#ED4348]"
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
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/60 bg-white/70 text-[#AE2A3B] shadow-sm transition hover:bg-white lg:hidden"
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
        <div className="border-t border-white/50 bg-[#F9E5E4] px-4 py-4 shadow-[0_14px_24px_rgba(0,0,0,0.08)] lg:hidden">
          <nav className="flex flex-col gap-2 text-sm font-extrabold uppercase tracking-wide text-[#1f1f1f]/90">
            <NavLink
              to="/community/home"
              onClick={() => setIsMenuOpen(false)}
              className={({ isActive }) =>
                [
                  "rounded-2xl px-4 py-3 transition-colors",
                  isActive
                    ? "bg-white text-[#ED4348]"
                    : "hover:bg-white/70 hover:text-[#ED4348]",
                ].join(" ")
              }
            >
              Home
            </NavLink>

            <NavLink
              to="/community"
              end
              onClick={() => setIsMenuOpen(false)}
              className={({ isActive }) =>
                [
                  "rounded-2xl px-4 py-3 transition-colors",
                  isActive
                    ? "bg-white text-[#ED4348]"
                    : "hover:bg-white/70 hover:text-[#ED4348]",
                ].join(" ")
              }
            >
              Community
            </NavLink>

            <NavLink
              to="/community/learn-hiv"
              onClick={() => setIsMenuOpen(false)}
              className={({ isActive }) =>
                [
                  "rounded-2xl px-4 py-3 transition-colors",
                  isActive
                    ? "bg-white text-[#ED4348]"
                    : "hover:bg-white/70 hover:text-[#ED4348]",
                ].join(" ")
              }
            >
              Learn HIV
            </NavLink>

            <NavLink
              to="/community/clinics"
              onClick={() => setIsMenuOpen(false)}
              className={({ isActive }) =>
                [
                  "rounded-2xl px-4 py-3 transition-colors",
                  isActive
                    ? "bg-white text-[#ED4348]"
                    : "hover:bg-white/70 hover:text-[#ED4348]",
                ].join(" ")
              }
            >
              Clinic Directory
            </NavLink>

            <NavLink
              to="/community/profile"
              onClick={() => setIsMenuOpen(false)}
              className={({ isActive }) =>
                [
                  "rounded-2xl px-4 py-3 transition-colors",
                  isActive
                    ? "bg-white text-[#ED4348]"
                    : "hover:bg-white/70 hover:text-[#ED4348]",
                ].join(" ")
              }
            >
              Profile
            </NavLink>

            <NavLink
              to="/community/account"
              onClick={() => setIsMenuOpen(false)}
              className={({ isActive }) =>
                [
                  "rounded-2xl px-4 py-3 transition-colors",
                  isActive
                    ? "bg-white text-[#ED4348]"
                    : "hover:bg-white/70 hover:text-[#ED4348]",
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
              className="rounded-full bg-white px-3 py-2 text-xs font-extrabold uppercase tracking-wide text-[#c23b3f] border border-[#f0d8d8] shadow-[0_8px_18px_rgba(0,0,0,0.06)]"
            >
              Logout
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}

export default CommunityNavbar;
