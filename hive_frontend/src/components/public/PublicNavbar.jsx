import { useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";

import logo from "../../assets/hive_nav_web.png";

import PublicLoginModal from "./PublicLoginModal";
import PublicSignupModal from "./PublicSignupModal";
import PublicForgotPasswordModal from "./PublicForgotPasswordModal";

const FONT_IMPORT =
  "@import url('https://fonts.googleapis.com/css2?family=Fredoka:wght@400;500;600;700&family=Lilita+One&display=swap');";

const FONT_CSS = `
.f-head{font-family:'Lilita One','Fredoka',cursive;letter-spacing:.02em}
.f-body{font-family:'Fredoka',system-ui,sans-serif}
/* the page must never scroll sideways */
html,body{max-width:100%;overflow-x:hidden}

/* Gold logo block: the slanted edge is cut with clip-path.
   The logo has its own right padding so the slant never touches it. */
.nav-logo-block{
  clip-path:polygon(0 0,100% 0,calc(100% - 14px) 100%,0 100%);
}
@media (min-width:640px){
  .nav-logo-block{clip-path:polygon(0 0,100% 0,calc(100% - 20px) 100%,0 100%)}
}
@media (min-width:1024px){
  .nav-logo-block{clip-path:polygon(0 0,100% 0,calc(100% - 28px) 100%,0 100%)}
}
`;

/* Shared font so other components can match the navbar */
export const NAV_FONT = {
  fontFamily: "'Fredoka', system-ui, sans-serif",
};

const POP =
  "transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:scale-110 active:scale-95";

const navItems = [
  ["Home", "/"],
  ["Community", "/public-community"],
  ["Play Game", "/play"],
  ["Learn HIV", "/learn"],
  ["Clinic Directory", "/clinics"],
];

function PublicNavbar() {
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [loginModalError, setLoginModalError] = useState("");
  const [isSignupModalOpen, setIsSignupModalOpen] = useState(false);
  const [isForgotPasswordModalOpen, setIsForgotPasswordModalOpen] =
    useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const location = useLocation();

  /* Close the mobile menu when the route changes */
  useEffect(() => {
    setIsMenuOpen(false);
  }, [location.pathname]);

  /* Close the mobile menu with the Escape key, and when the screen grows to desktop */
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape") setIsMenuOpen(false);
    };

    const onResize = () => {
      if (window.innerWidth >= 1024) setIsMenuOpen(false);
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onResize);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  /* Handle OAuth errors and automatic login modal opening */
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

  /* Listen for login modal events from other components */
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
      "f-head relative whitespace-nowrap px-1.5 py-2 text-lg tracking-wide",
      "after:absolute after:inset-x-1.5 after:-bottom-0.5 after:h-1 after:rounded-full after:bg-[#E28D26] after:transition-opacity",
      POP,
      "xl:px-2 xl:text-xl",
      "2xl:text-2xl",
      isActive
        ? "text-[#E28D26] after:opacity-100"
        : "text-white after:opacity-0 hover:text-[#E28D26] hover:after:opacity-70",
    ].join(" ");

  return (
    <>
      <style>{FONT_IMPORT}</style>
      <style>{FONT_CSS}</style>

      <header className="f-body relative z-40 w-full max-w-full">
        {/* Main dark brown navbar */}
        <div className="relative flex h-16 w-full items-center gap-2 overflow-x-clip bg-gradient-to-r from-[#2a0d04] via-[#3a1205] to-[#481706] shadow-[0_6px_20px_rgba(0,0,0,0.45)] sm:h-20 sm:gap-4 lg:h-24">
          {/* Gold slanted logo block.
              Its width follows the logo (w-auto), so the logo is never squeezed or cut. */}
          <div className="nav-logo-block relative z-10 flex h-full shrink-0 items-center bg-gradient-to-r from-[#EFAD32] to-[#E28D26] pl-3 pr-6 sm:pl-5 sm:pr-8 lg:pl-8 lg:pr-12 xl:pl-10 xl:pr-14">
            <NavLink
              to="/"
              aria-label="HIVe home"
              className={`flex shrink-0 items-center ${POP} hover:scale-105`}
            >
              <img
                src={logo}
                alt="HIVe logo"
                draggable="false"
                className="h-11 w-auto max-w-none shrink-0 object-contain drop-shadow-[0_2px_2px_rgba(72,23,6,0.35)] min-[400px]:h-12 sm:h-14 lg:h-[4.25rem] xl:h-[4.75rem]"
              />
            </NavLink>
          </div>

          {/* Desktop navigation */}
          <nav className="hidden min-w-0 flex-1 items-center justify-center gap-3 px-2 lg:flex xl:gap-6 2xl:gap-9">
            {navItems.map(([label, to]) => (
              <NavLink
                key={to}
                to={to}
                end={to === "/"}
                className={navLinkClass}
              >
                {label}
              </NavLink>
            ))}
          </nav>

          {/* Action buttons: always has a gap from the logo, never overflows */}
          <div className="ml-auto flex min-w-0 shrink-0 items-center gap-1.5 pr-2.5 min-[400px]:gap-2 min-[400px]:pr-3 sm:gap-3 sm:pr-6 lg:ml-0 lg:pr-5 xl:pr-8">
            <a
              href="https://itch.io/"
              target="_blank"
              rel="noopener noreferrer"
              className={`f-head inline-flex items-center justify-center whitespace-nowrap rounded-full border-2 border-[#E60002] bg-[#7a0a0a]/50 px-2.5 py-1.5 text-[10px] uppercase tracking-wide text-white shadow-[0_4px_12px_rgba(0,0,0,0.35)] hover:bg-[#E60002] min-[400px]:px-3 min-[400px]:text-xs sm:px-6 sm:py-2.5 sm:text-base xl:px-9 xl:py-3 xl:text-xl ${POP} hover:scale-105`}
            >
              Download Now
            </a>

            {/* Mobile menu toggle */}
            <button
              type="button"
              onClick={() => setIsMenuOpen((state) => !state)}
              aria-label={isMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={isMenuOpen}
              aria-controls="mobile-nav-menu"
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/30 bg-[#5F2609]/80 text-white shadow-sm hover:bg-[#8F1717] min-[400px]:h-10 min-[400px]:w-10 sm:h-12 sm:w-12 lg:hidden ${POP}`}
            >
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5 sm:h-6 sm:w-6"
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

        {/* Mobile navigation menu */}
        {isMenuOpen && (
          <div
            id="mobile-nav-menu"
            className="absolute left-0 right-0 top-full max-h-[calc(100vh-4rem)] max-w-full overflow-y-auto border-t border-[#E28D26]/40 bg-gradient-to-br from-[#3a1205]/98 to-[#481706]/98 px-4 py-4 text-white shadow-[0_14px_24px_rgba(0,0,0,0.35)] backdrop-blur-xl lg:hidden"
          >
            <nav className="f-head flex flex-col gap-1 text-xl tracking-wide">
              {navItems.map(([label, to]) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === "/"}
                  onClick={() => setIsMenuOpen(false)}
                  className={({ isActive }) =>
                    [
                      "rounded-xl px-4 py-3 transition-all duration-300 hover:translate-x-2",
                      isActive
                        ? "bg-white/10 text-[#E28D26]"
                        : "text-white hover:bg-white/10 hover:text-[#E28D26]",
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