import { useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import logo from "../../assets/logo-x bg.png";
import minion from "../../assets/navbar- minion.png";
import PublicLoginModal from "./PublicLoginModal";
import PublicSignupModal from "./PublicSignupModal";
import PublicForgotPasswordModal from "./PublicForgotPasswordModal";

function PublicNavbar() {
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [loginModalError, setLoginModalError] = useState("");
  const [isSignupModalOpen, setIsSignupModalOpen] = useState(false);
  const [isForgotPasswordModalOpen, setIsForgotPasswordModalOpen] =
    useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const oauthError = sessionStorage.getItem("oauthLoginError");
    if (oauthError) {
      setLoginModalError(oauthError);
      sessionStorage.removeItem("oauthLoginError");
      setIsLoginModalOpen(true);
      return;
    }

    if (location.state?.openLoginModal || location.state?.error) {
      if (location.state?.error) {
        setLoginModalError(location.state.error);
      }
      setIsLoginModalOpen(true);
    }
  }, [location.state]);

  const handleOpenSignup = () => {
    setIsLoginModalOpen(false);
    setIsSignupModalOpen(true);
  };
  const handleOpenLogin = () => {
    setIsSignupModalOpen(false);
    setLoginModalError("");
    setIsLoginModalOpen(true);
  };

  const handleOpenForgotPassword = () => {
    setIsForgotPasswordModalOpen(true);
    setIsLoginModalOpen(false);
  };

  return (
    <>
      <header
        className="sticky top-0 z-40 w-full bg-transparent backdrop-blur-sm"
        style={{ fontFamily: "Diphylleia, sans-serif" }}
      >
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-4 px-0 py-3 md:px-0">
          <div className="flex items-center gap-0 shrink-0 -ml-8 pl-2">
            <img
              src={logo}
              alt="HIVe logo"
              className="h-16 w-16 object-contain"
            />
          </div>

          <nav className="hidden flex-1 items-center justify-start gap-6 lg:flex px-6">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                [
                  "relative rounded-full px-4 py-2 text-lg font-extrabold uppercase tracking-wide transition-all duration-200 font-bold",
                  isActive
                    ? "text-[#8B4513] drop-shadow-[0_1px_0_rgba(255,255,255,0.95)]"
                    : "text-black/95 hover:text-[#ED4348]",
                ].join(" ")
              }
            >
              {({ isActive }) => (
                <>
                  <span 
                    className="relative z-10 flex items-center gap-0"
                    style={isActive ? { textShadow: "0 2px 4px rgba(255, 187, 0, 0.6)" } : {}}
                  >
                    Home
                    {isActive && (
                      <img
                        src={minion}
                        alt="minion"
                        className="h-6 w-6 object-contain"
                      />
                    )}
                  </span>
                  {isActive && (
                    <span className="absolute inset-x-0 bottom-0 h-1 bg-[#c41e3a]" />
                  )}
                </>
              )}
            </NavLink>

            <NavLink
              to="/public-community"
              className={({ isActive }) =>
                [
                  "relative rounded-full px-4 py-2 text-lg font-extrabold uppercase tracking-wide transition-all duration-200 font-bold",
                  isActive
                    ? "text-[#8B4513] drop-shadow-[0_1px_0_rgba(255,255,255,0.95)]"
                    : "text-black/95 hover:text-[#ED4348]",
                ].join(" ")
              }
            >
              {({ isActive }) => (
                <>
                  <span 
                    className="relative z-10 flex items-center gap-0"
                    style={isActive ? { textShadow: "0 2px 4px rgba(255, 187, 0, 0.6)" } : {}}
                  >
                    Community
                    {isActive && (
                      <img
                        src={minion}
                        alt="minion"
                        className="h-6 w-6 object-contain"
                      />
                    )}
                  </span>
                  {isActive && (
                    <span className="absolute inset-x-0 bottom-0 h-1 bg-[#c41e3a]" />
                  )}
                </>
              )}
            </NavLink>

            <NavLink
              to="/play"
              className={({ isActive }) =>
                [
                  "relative rounded-full px-4 py-2 text-lg font-extrabold uppercase tracking-wide transition-all duration-200 font-bold",
                  isActive
                    ? "text-[#8B4513] drop-shadow-[0_1px_0_rgba(255,255,255,0.95)]"
                    : "text-black/95 hover:text-[#ED4348]",
                ].join(" ")
              }
            >
              {({ isActive }) => (
                <>
                  <span 
                    className="relative z-10 flex items-center gap-0"
                    style={isActive ? { textShadow: "0 2px 4px rgba(255, 187, 0, 0.6)" } : {}}
                  >
                    Play Game
                    {isActive && (
                      <img
                        src={minion}
                        alt="minion"
                        className="h-6 w-6 object-contain"
                      />
                    )}
                  </span>
                  {isActive && (
                    <span className="absolute inset-x-0 bottom-0 h-1 bg-[#c41e3a]" />
                  )}
                </>
              )}
            </NavLink>

            <NavLink
              to="/learn"
              className={({ isActive }) =>
                [
                  "relative rounded-full px-4 py-2 text-lg font-extrabold uppercase tracking-wide transition-all duration-200 font-bold",
                  isActive
                    ? "text-[#8B4513] drop-shadow-[0_1px_0_rgba(255,255,255,0.95)]"
                    : "text-black/95 hover:text-[#ED4348]",
                ].join(" ")
              }
            >
              {({ isActive }) => (
                <>
                  <span 
                    className="relative z-10 flex items-center gap-0"
                    style={isActive ? { textShadow: "0 2px 4px rgba(255, 187, 0, 0.6)" } : {}}
                  >
                    Learn HIV
                    {isActive && (
                      <img
                        src={minion}
                        alt="minion"
                        className="h-6 w-6 object-contain"
                      />
                    )}
                  </span>
                  {isActive && (
                    <span className="absolute inset-x-0 bottom-0 h-1 bg-[#c41e3a]" />
                  )}
                </>
              )}
            </NavLink>

            <NavLink
              to="/clinics"
              className={({ isActive }) =>
                [
                  "relative rounded-full px-4 py-2 text-lg font-extrabold uppercase tracking-wide transition-all duration-200 font-bold",
                  isActive
                    ? "text-[#8B4513] drop-shadow-[0_1px_0_rgba(255,255,255,0.95)]"
                    : "text-black/95 hover:text-[#ED4348]",
                ].join(" ")
              }
            >
              {({ isActive }) => (
                <>
                  <span 
                    className="relative z-10 flex items-center gap-0"
                    style={isActive ? { textShadow: "0 2px 4px rgba(255, 187, 0, 0.6)" } : {}}
                  >
                    Clinic Directory
                    {isActive && (
                      <img
                        src={minion}
                        alt="minion"
                        className="h-6 w-6 object-contain"
                      />
                    )}
                  </span>
                  {isActive && (
                    <span className="absolute inset-x-0 bottom-0 h-1 bg-[#c41e3a]" />
                  )}
                </>
              )}
            </NavLink>
          </nav>

          <div className="flex items-center gap-2 shrink-0 sm:gap-3 ml-auto">
            <button
              type="button"
              onClick={() => setIsLoginModalOpen(true)}
              className="rounded-full border border-white/60 bg-gradient-to-b from-[#ffcc33] to-[#f5b400] px-4 py-2 text-xs font-extrabold uppercase tracking-wide text-white shadow-[0_10px_20px_rgba(245,180,0,0.35)] transition-transform hover:-translate-y-0.5 sm:px-6 sm:py-3 sm:text-sm"
              style={{ fontFamily: "Poppins, sans-serif" }}
            >
              JOIN COMMUNITY!
            </button>

            <button
              type="button"
              className="rounded-full border border-white/40 bg-gradient-to-b from-[#ff5252] to-[#e52424] px-3 py-2 text-xs font-extrabold uppercase tracking-wide text-white shadow-[0_10px_20px_rgba(229,36,36,0.32)] transition-transform hover:-translate-y-0.5 sm:px-6 sm:py-3 sm:text-sm"
              style={{ fontFamily: "Poppins, sans-serif" }}
            >
              DOWNLOAD NOW
            </button>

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
              {[
                ["Home", "/"],
                ["Community", "/public-community"],
                ["Play Game", "/play"],
                ["Learn HIV", "/learn"],
                ["Clinic Directory", "/clinics"],
              ].map(([label, to]) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === "/"}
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
                  {label}
                </NavLink>
              ))}
            </nav>
          </div>
        )}
      </header>

      <PublicLoginModal
        open={isLoginModalOpen}
        onClose={() => {
          setIsLoginModalOpen(false);
          setLoginModalError("");
        }}
        onOpenSignup={handleOpenSignup}
        onOpenForgotPassword={handleOpenForgotPassword}
        initialError={loginModalError}
      />

      <PublicSignupModal
        open={isSignupModalOpen}
        onClose={() => setIsSignupModalOpen(false)}
        onOpenLogin={handleOpenLogin}
      />

      <PublicForgotPasswordModal
        open={isForgotPasswordModalOpen}
        onClose={() => setIsForgotPasswordModalOpen(false)}
      />
    </>
  );
}

export default PublicNavbar;
