
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import clinicTop from "../../assets/clinicTop.png";
import clinicDoc from "../../assets/clinicDoc.png";
import logoBg from "../../assets/logo-x bg.png";

const COLORS = {
  blueBg: "#A7C9FF",
  pink: "#D912B8",
  purple: "#AF16E7",
  mint: "#15A31A",
  darkBlue: "#3C3994",
  brown: "#981919",
  yellow: "#FEF3C7",
};

const accentStyles = {
  pink: {
    border: COLORS.pink,
    badgeBg: "#FBE3F6",
    badgeText: COLORS.pink,
    text: COLORS.pink,
  },
  purple: {
    border: COLORS.purple,
    badgeBg: "#F5E3FC",
    badgeText: COLORS.purple,
    text: COLORS.purple,
  },
  mint: {
    border: COLORS.mint,
    badgeBg: "#E1F9E2",
    badgeText: COLORS.mint,
    text: COLORS.mint,
  },
  blue: {
    border: COLORS.darkBlue,
    badgeBg: "#E5E4F7",
    badgeText: COLORS.darkBlue,
    text: COLORS.darkBlue,
  },
  yellow: {
    border: "#B45309",
    badgeBg: COLORS.yellow,
    badgeText: "#92400E",
    text: "#B45309",
  },
  neutral: {
    border: "#D1D5DB",
    badgeBg: "#F3F4F6",
    badgeText: "#4B5563",
    text: "#4B5563",
  },
};

function PinIcon({ className = "h-4 w-4" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M12 21s-7-6.1-7-11a7 7 0 1114 0c0 4.9-7 11-7 11z" />
      <circle cx="12" cy="10" r="2.5" />
    </svg>
  );
}

function PhoneIcon({ className = "h-4 w-4" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72c.13.96.36 1.9.68 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.91.32 1.85.55 2.81.68A2 2 0 0122 16.92z" />
    </svg>
  );
}

function MailIcon({ className = "h-4 w-4" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="M22 6l-10 7L2 6" />
    </svg>
  );
}

function ClockIcon({ className = "h-4 w-4" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}

function GlobeIcon({ className = "h-4 w-4" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.5 2.6 4 6 4 9s-1.5 6.4-4 9c-2.5-2.6-4-6-4-9s1.5-6.4-4-9z" />
    </svg>
  );
}

function BookmarkIcon({ className = "h-4 w-4" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M19 21l-7-4-7 4V5a2 2 0 012-2h10a2 2 0 012 2v16z" />
    </svg>
  );
}

function ShareIcon({ className = "h-4 w-4" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="18" cy="5" r="2.5" />
      <circle cx="6" cy="12" r="2.5" />
      <circle cx="18" cy="19" r="2.5" />
      <path d="M8.3 10.7l7.4-4.2M8.3 13.3l7.4 4.2" />
    </svg>
  );
}

function SearchIcon({ className = "h-4 w-4" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="11" cy="11" r="7" />
      <path d="M21 21l-4.3-4.3" />
    </svg>
  );
}

function ChevronDownIcon({ className = "h-4 w-4" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

function ArrowRightIcon({ className = "h-4 w-4" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

function ListIcon({ className = "h-4 w-4" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
    </svg>
  );
}

function MapPinIcon({ className = "h-4 w-4" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M12 21s-7-6.1-7-11a7 7 0 1114 0c0 4.9-7 11-7 11z" />
      <circle cx="12" cy="10" r="2.5" />
    </svg>
  );
}

function FilterDropdown({ icon, options = [], value, onChange }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:border-gray-300"
      >
        {icon}
        {value}
        <ChevronDownIcon className="h-4 w-4 text-gray-400" />
      </button>

      {open && (
        <>
          <div className="absolute left-0 top-[calc(100%+6px)] z-30 w-44 overflow-hidden rounded-xl border border-gray-100 bg-white py-1.5 shadow-lg">
            {options.length > 0 ? (
              options.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => {
                    onChange(option);
                    setOpen(false);
                  }}
                  className={`block w-full px-4 py-2 text-left text-sm ${
                    option === value
                      ? "font-medium text-[#3C3994]"
                      : "text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  {option}
                </button>
              ))
            ) : (
              <p className="px-4 py-2 text-sm text-gray-400">
                No options available
              </p>
            )}
          </div>

          <button
            type="button"
            aria-label="Close filter menu"
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-20 cursor-default"
          />
        </>
      )}
    </div>
  );
}

function DoctorPanel() {
  return (
    <div className="row-span-2 hidden items-end justify-center lg:flex">
      <img
        src={clinicDoc}
        alt="Illustrated doctor mascot with a stethoscope"
        className="h-[780px] w-auto max-w-none select-none object-contain"
      />
    </div>
  );
}

function PublicClinicDirectory() {
  const [viewMode, setViewMode] = useState("list");
  const [search, setSearch] = useState("");
  const [location, setLocation] = useState("All Location");
  const [type, setType] = useState("All Types");
  const [cost, setCost] = useState("All Cost");

  useEffect(() => {
    document.title = "Clinic Directory | HIVe";
  }, []);

  return (
    <div
      className="min-h-screen w-full overflow-x-hidden bg-[#A7C9FF] font-['Poppins',_sans-serif]"
      style={{ backgroundColor: COLORS.blueBg }}
    >
      <div className="mx-auto w-full flex-1 px-4 sm:px-8 lg:px-12">

        {/* Hero image - full width with a shorter height */}
        <div className="m-0 w-full overflow-hidden p-0">
          <img
            src={clinicTop}
            alt="Community members at an HIV outreach and support event"
            className="block h-[180px] w-full object-cover sm:h-[240px] lg:h-[300px]"
          />
        </div>

        {/* Search and filters */}
        <div className="mt-6 rounded-2xl bg-white p-4 shadow-sm sm:p-5">
          <div className="flex items-center gap-3 rounded-full border border-gray-200 px-4 py-3">
            <SearchIcon
              className="h-4 w-4 shrink-0"
              style={{ color: COLORS.pink }}
            />

            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search services by name or keyword..."
              className="w-full bg-transparent text-sm text-gray-700 outline-none placeholder:text-gray-400"
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <span className="text-sm font-semibold text-gray-700">
              Filters:
            </span>

            <FilterDropdown
              icon={<PinIcon className="h-4 w-4 text-gray-400" />}
              options={[]}
              value={location}
              onChange={setLocation}
            />

            <FilterDropdown
              options={[]}
              value={type}
              onChange={setType}
            />

            <FilterDropdown
              options={[]}
              value={cost}
              onChange={setCost}
            />
          </div>
        </div>

        {/* Clinic grid: hardcoded clinic records removed */}
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-2xl bg-white p-8 text-center shadow-sm sm:col-span-2 lg:col-span-2">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#E5E4F7]">
              <PinIcon className="h-8 w-8 text-[#3C3994]" />
            </div>

            <h3 className="mt-4 text-lg font-bold text-gray-800">
              No clinic information to display yet
            </h3>

            <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-gray-600">
              Clinic listings will appear here when connected to the clinic
              database. No sample clinic information is being displayed.
            </p>
          </div>

          <DoctorPanel />
        </div>
      </div>

       {/* FOOTER */}
            <footer className="w-full bg-[#0f0f0f] text-[#d9d9d9]">
              <div className="mx-auto w-full max-w-[1600px] px-6 py-12 sm:px-8 lg:px-12">
                <div className="grid grid-cols-1 gap-12 lg:grid-cols-4">
                  <div className="space-y-6">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-[18px] bg-white shadow-sm">
                        <img
                          src={logoBg}
                          alt="HIVe"
                          className="h-8 w-8 object-contain"
                        />
                      </div>
                      <span className="font-extrabold text-white">HIVe</span>
                    </div>
      
                    <p className="max-w-[320px] text-[0.9rem] leading-relaxed text-[#cfcfcf]">
                      An HIV awareness and behavioral analytics platform powered by
                      a mobile game and AI promoting education without stigma.
                    </p>
      
                    <div>
                      <label className="mb-2 block text-sm font-semibold text-[#bfbfbf]">
                        Send your feedback here
                      </label>
                      <div className="flex items-center gap-3">
                        <input
                          placeholder="feedback modal"
                          className="w-full rounded-full bg-[#222] px-4 py-3 text-sm text-[#ddd] placeholder:text-[#8a8a8a] focus:outline-none"
                        />
                        <button
                          type="button"
                          aria-label="Send feedback"
                          className="h-10 w-10 rounded-full bg-[#8a1b1b] shadow-md"
                        />
                      </div>
                    </div>
                  </div>
      
                  <div className="lg:col-span-3">
                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
                      <div>
                        <h4 className="mb-3 text-sm font-extrabold text-white">
                          Platform
                        </h4>
                        <ul className="space-y-2 text-[0.95rem] text-[#9f9f9f]">
                          <li>
                            <Link to="/" className="transition-opacity hover:opacity-100 hover:underline">
                              HOME
                            </Link>
                          </li>
                          <li>
                            <Link to="/public-community" className="transition-opacity hover:opacity-100 hover:underline">
                              COMMUNITY
                            </Link>
                          </li>
                          <li>
                            <Link to="/play" className="transition-opacity hover:opacity-100 hover:underline">
                              PLAY GAME
                            </Link>
                          </li>
                          <li>
                            <Link to="/learn" className="transition-opacity hover:opacity-100 hover:underline">
                              LEARN HIV
                            </Link>
                          </li>
                          <li>
                            <Link to="/clinics" className="transition-opacity hover:opacity-100 hover:underline">
                              CLINIC DIRECTORY
                            </Link>
                          </li>
                        </ul>
                      </div>
      
                      <div>
                        <h4 className="mb-3 text-sm font-extrabold text-white">
                          Resources
                        </h4>
                        <ul className="space-y-2 text-[0.95rem] text-[#9f9f9f]">
                          <li className="opacity-60">FAQ</li>
                          <li className="opacity-60">Data Transparency</li>
                          <li className="opacity-60">Accessibility</li>
                        </ul>
                      </div>
      
                      <div>
                        <h4 className="mb-3 text-sm font-extrabold text-white">
                          Legal
                        </h4>
                        <ul className="space-y-2 text-[0.95rem] text-[#9f9f9f]">
                          <li className="opacity-60">Privacy Policy</li>
                          <li className="opacity-60">Terms of Service</li>
                          <li className="opacity-60">Contact</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
      
              <div className="border-t border-[#232323] bg-[#0b0b0b] py-4">
                <div className="mx-auto w-full max-w-[1600px] px-6 text-sm text-[#7f7f7f] sm:px-8 lg:px-12">
                  © 2026 HIVe. All rights reserved.
                </div>
              </div>
            </footer>
    </div>
  );
}

export default PublicClinicDirectory;
