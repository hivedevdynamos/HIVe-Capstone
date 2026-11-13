
import { useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";

import logo from "../../assets/new_logo.png";

import PublicLoginModal from "./PublicLoginModal";
import PublicSignupModal from "./PublicSignupModal";
import PublicForgotPasswordModal from "./PublicForgotPasswordModal";

/* ------------------------------------------------------------------
   GAME FONTS
   - Lilita One -> headings / nav links / buttons
   - Fredoka    -> body text
------------------------------------------------------------------ */

const FONT_IMPORT =
  "@import url('https://fonts.googleapis.com/css2?family=Fredoka:wght@400;500;600;700&family=Lilita+One&display=swap');";

const FONT_CSS = `
.f-head {
  font-family: 'Lilita One', 'Fredoka', cursive;
  letter-spacing: .02em;
}

.f-body {
  font-family: 'Fredoka', system-ui, sans-serif;
}
`;

/* Shared font so other components can match the navbar */
export const NAV_FONT = {
  fontFamily: "'Fredoka', system-ui, sans-serif",
};

/* Springy pop in / pop out on hover + press */
const POP =
  "transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:scale-110 active:scale-95";

/* Navigation links */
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

  /* Open signup modal */
  const handleOpenSignup = () => {
    setIsLoginModalOpen(false);
    setIsSignupModalOpen(true);
  };

  /* Open login modal */
  const handleOpenLogin = () => {
    setIsSignupModalOpen(false);
    setLoginModalError("");
    setIsLoginModalOpen(true);
  };

  /* Open forgot password modal */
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

    window.addEventListener(
      "hive:open-public-login",
      handleOpenLoginModal
    );

    return () => {
      window.removeEventListener(
        "hive:open-public-login",
        handleOpenLoginModal
      );
    };
  }, []);

  /* Desktop navigation styling */
  const navLinkClass = ({ isActive }) =>
    [
      "f-head relative whitespace-nowrap px-2 py-2 text-lg tracking-wide",
      "after:absolute after:inset-x-2 after:-bottom-0.5 after:h-1 after:rounded-full after:bg-[#E28D26] after:transition-opacity",
      POP,
      "xl:text-xl",
      "2xl:text-2xl",
      isActive
        ? "text-[#E28D26] after:opacity-100"
        : "text-white after:opacity-0 hover:text-[#E28D26] hover:after:opacity-70",
    ].join(" ");

  return (
    <>
      <style>{FONT_IMPORT}</style>
      <style>{FONT_CSS}</style>

      <header className="f-body relative z-40 w-full">

        {/* Main dark brown navbar */}
        <div className="relative flex h-20 w-full items-center bg-gradient-to-r from-[#2a0d04] via-[#3a1205] to-[#481706] shadow-[0_6px_20px_rgba(0,0,0,0.45)] sm:h-28">

          {/* Gold slanted logo block */}
          <div
            className="relative z-10 flex h-full w-[190px] shrink-0 items-center justify-start bg-gradient-to-r from-[#EFAD32] to-[#E28D26] pl-7 sm:w-[340px] sm:pl-30"
            style={{
              clipPath: "polygon(0 0, 100% 0, 86% 100%, 0 100%)",
            }}
          >
            <NavLink
              to="/"
              aria-label="HIVe home"
              className={`${POP} hover:scale-105`}
            >
              <img
                src={logo}
                alt="HIVe logo"
                className="h-16 w-auto object-contain sm:h-24"
              />
            </NavLink>
          </div>

          {/* Desktop navigation */}
          <nav className="hidden min-w-0 flex-1 items-center justify-center gap-8 px-2 lg:flex xl:gap-9 2xl:gap-10">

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

          
{/* Action buttons */}
<div className="ml-auto flex shrink-0 -translate-x-4 items-center gap-3 pr-4 sm:-translate-x-6 sm:pr-10 lg:ml-0 lg:-translate-x-4 lg:gap-2 lg:pr-5 xl:-translate-x-6 xl:pr-8">

  {/* Download link - redirects to itch.io */}
  <a
  href="https://itch.io/"
  target="_blank"
  rel="noopener noreferrer"
  className={`f-head inline-flex items-center justify-center whitespace-nowrap rounded-full border-2 border-[#E60002] bg-[#7a0a0a]/50 px-4 py-2 text-sm uppercase tracking-wide text-white shadow-[0_4px_12px_rgba(0,0,0,0.35)] hover:bg-[#E60002] sm:px-9 sm:py-3 sm:text-xl ${POP} hover:scale-105`}
  style={{ marginRight: "30px" }}
>
  Download Now
</a>

  {/* Mobile menu toggle */}
  <button
    type="button"
    onClick={() => setIsMenuOpen((state) => !state)}
    aria-label={isMenuOpen ? "Close menu" : "Open menu"}
    aria-expanded={isMenuOpen}
    className={`flex h-11 w-11 items-center justify-center rounded-full border border-white/30 bg-[#5F2609]/80 text-white shadow-sm hover:bg-[#8F1717] sm:h-12 sm:w-12 lg:hidden ${POP}`}
  >
    <svg
      viewBox="0 0 24 24"
      className="h-6 w-6"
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
          <div className="absolute left-0 right-0 top-full border-t border-[#E28D26]/40 bg-gradient-to-br from-[#3a1205]/98 to-[#481706]/98 px-4 py-4 text-white shadow-[0_14px_24px_rgba(0,0,0,0.35)] backdrop-blur-xl lg:hidden">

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
