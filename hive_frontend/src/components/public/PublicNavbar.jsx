
import { useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import logo from "../../assets/new_logo.png";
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

  useEffect(() => {
    const handleOpenLoginModal = () => {
      setLoginModalError("");
      setIsSignupModalOpen(false);
      setIsForgotPasswordModalOpen(false);
      setIsLoginModalOpen(true);
    };

    window.addEventListener("hive:open-public-login", handleOpenLoginModal);

    return () => {
      window.removeEventListener(
        "hive:open-public-login",
        handleOpenLoginModal
      );
    };
  }, []);

  const navLinkClass = ({ isActive }) =>
    [
      "relative rounded-full px-4 py-2 text-lg font-extrabold uppercase tracking-wide transition-all duration-200",
      isActive
        ? "text-white drop-shadow-[0_1px_3px_rgba(255,255,255,0.35)]"
        : "text-white hover:text-[#FFD8B8]",
    ].join(" ");

  const renderNavLabel = (label, isActive) => (
    <>
      <span
        className="relative z-10 flex items-center gap-0"
        style={
          isActive
            ? { textShadow: "0 2px 5px rgba(0,0,0,0.4)" }
            : {}
        }
      >
        {label}
        {isActive && (
          <img
            src={minion}
            alt="minion"
            className="h-6 w-6 object-contain"
          />
        )}
      </span>

      {isActive && (
        <span className="absolute inset-x-0 bottom-0 h-1 rounded-full bg-[#FFD8B8]" />
      )}
    </>
  );

  return (
    <>
      <header
        className="relative z-40 w-full bg-transparent px-3 pt-0 sm:px-5 sm:pt-5"
        style={{ fontFamily: "Diphylleia, sans-serif" }}
      >
        {/* Dark red and brown glass navbar */}
        <div className="mx-auto flex w-full max-w-[1500px] items-center justify-between gap-3 rounded-full border border-[#E28D26]/40 bg-gradient-to-r from-[#481706]/90 via-[#5F2609]/90 to-[#E60002]/90 px-3 py-2 shadow-[0_8px_30px_rgba(45,8,8,0.35)] backdrop-blur-xl sm:gap-4 sm:px-5 sm:py-3 lg:px-6">
          {/* Logo */}
          <div className="flex shrink-0 items-center gap-0">
            <img
              src={logo}
              alt="HIVe logo"
              className="h-20 w-40 object-contain"
            />
          </div>

          {/* Desktop navigation */}
          <nav className="hidden min-w-0 flex-1 items-center justify-center gap-2 px-2 lg:flex xl:gap-4">
            <NavLink to="/" end className={navLinkClass}>
              {({ isActive }) => renderNavLabel("Home", isActive)}
            </NavLink>

            <NavLink to="/public-community" className={navLinkClass}>
              {({ isActive }) => renderNavLabel("Community", isActive)}
            </NavLink>

            <NavLink to="/play" className={navLinkClass}>
              {({ isActive }) => renderNavLabel("Play Game", isActive)}
            </NavLink>

            <NavLink to="/learn" className={navLinkClass}>
              {({ isActive }) => renderNavLabel("Learn HIV", isActive)}
            </NavLink>

            <NavLink to="/clinics" className={navLinkClass}>
              {({ isActive }) => renderNavLabel("Clinic Directory", isActive)}
            </NavLink>
          </nav>

          {/* Action buttons */}
          <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setIsLoginModalOpen(true)}
              className="rounded-full border border-white/25 bg-[#E60002] px-4 py-2 text-xs font-extrabold uppercase tracking-wide text-white shadow-[0_6px_15px_rgba(0,0,0,0.25)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#941B0C] sm:px-6 sm:py-3 sm:text-sm"
              style={{ fontFamily: "Poppins, sans-serif" }}
            >
              JOIN COMMUNITY!
            </button>

            <button
              type="button"
              className="rounded-full border border-white/20 bg-[#EFAD32] px-3 py-2 text-xs font-extrabold uppercase tracking-wide text-white shadow-[0_6px_15px_rgba(0,0,0,0.25)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#451B06] sm:px-6 sm:py-3 sm:text-sm"
              style={{ fontFamily: "Poppins, sans-serif" }}
            >
              DOWNLOAD NOW
            </button>

            {/* Mobile menu toggle */}
            <button
              type="button"
              onClick={() => setIsMenuOpen((state) => !state)}
              aria-label={isMenuOpen ? "Close menu" : "Open menu"}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/30 bg-[#5F2609]/80 text-white shadow-sm transition hover:bg-[#8F1717] lg:hidden"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                {isMenuOpen ? (
                  <path
                    d="M6 6l12 12M18 6L6 18"
                    strokeLinecap="round"
                  />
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

        {/* Mobile navigation menu */}
        {isMenuOpen && (
          <div className="mx-3 mt-2 rounded-[24px] border border-[#E28D26]/40 bg-gradient-to-br from-[#8F1717]/95 to-[#5F2609]/95 px-4 py-4 text-white shadow-[0_14px_24px_rgba(0,0,0,0.25)] backdrop-blur-xl sm:mx-5 lg:hidden">
            <nav className="flex flex-col gap-2 text-sm font-extrabold uppercase tracking-wide">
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
                        ? "bg-white/15 text-[#FFD8B8]"
                        : "text-white hover:bg-white/10 hover:text-[#FFD8B8]",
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

      {/* Login modal */}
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

      {/* Signup modal */}
      <PublicSignupModal
        open={isSignupModalOpen}
        onClose={() => setIsSignupModalOpen(false)}
        onOpenLogin={handleOpenLogin}
      />

      {/* Forgot password modal */}
      <PublicForgotPasswordModal
        open={isForgotPasswordModalOpen}
        onClose={() => setIsForgotPasswordModalOpen(false)}
      />
    </>
  );
}

export default PublicNavbar;
