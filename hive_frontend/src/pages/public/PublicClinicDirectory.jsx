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

const locationOptions = ["All Location", "Cebu", "Luzon", "Visayas"];
const typeOptions = [
  "All Types",
  "Testing",
  "Counseling",
  "Treatment",
  "Prevention",
  "Support Group",
];
const costOptions = ["All Cost", "Free Only", "Paid Only"];

const clinics = [
  {
    title: "Community Support Circle",
    accent: "pink",
    badges: [
      { label: "Support Group", tone: "pink" },
      { label: "Free Service", tone: "neutral" },
    ],
    description:
      "Peer support groups for people living with HIV. Weekly meetings in a safe, judgment-free environment.",
    location: "Community Hall, Cebu city",
    phone: "+6399-5912-6676",
    hours: "Saturdays 2PM-5PM",
  },
  {
    title: "Hope Counseling Services",
    accent: "purple",
    badges: [{ label: "Counseling", tone: "purple" }],
    description:
      "Professional HIV counseling and mental health support. Safe space for all individuals.",
    location: "45 Wellness Street, Makati City",
    phone: "+6399-5912-6676",
    email: "info@hopecounseling.ph",
    hours: "Mon-Sat 9AM-6PM",
  },
  {
    title: "Metro Cebu HIV Testing Center",
    accent: "mint",
    badges: [
      { label: "Testing", tone: "mint" },
      { label: "Free Service", tone: "neutral" },
    ],
    description:
      "Free confidential HIV testing and counseling services for all ages. Walk-ins welcome.",
    location: "123 Health Avenue, Quezon City, Metro Manila",
    phone: "+6399-5912-6676",
    email: "testing@mmhtc.ph",
    website: "https://mmhtc.ph",
    hours: "Mon-Fri 8AM-5PM, Sat 8AM-12PM",
  },
  {
    title: "San Lazaro Hospital HIV Treatment",
    accent: "blue",
    badges: [
      { label: "Treatment", tone: "blue" },
      { label: "Free Service", tone: "neutral" },
    ],
    description:
      "Comprehensive HIV treatment and antiretroviral therapy services. Government facility.",
    location: "Quiricada Street, Sta. Cruz, Manila",
    phone: "+6399-5912-6676",
    email: "info@hopecounseling.ph",
    hours: "24/7",
  },
  {
    title: "Youth Prevention Hub",
    accent: "yellow",
    badges: [
      { label: "Prevention", tone: "yellow" },
      { label: "Free Service", tone: "neutral" },
    ],
    description:
      "HIV prevention education and resources specifically designed for young people aged 15-24.",
    location: "88 Youth Center, Cebu City",
    phone: "+6399-5912-6676",
    email: "info@hopecounseling.ph",
    hours: "Mon-Fri 10AM-7PM",
  },
];

const metroHealthCard = {
  title: "Metro Health Center",
  location: "Downtown Cebu District",
  hours: "Mon-Fri 8:00 AM - 6:00 PM",
  phone: "(555) 123-4567",
  tags: ["HIV Testing", "Counseling", "PrEP"],
};

function PinIcon({ className = "h-4 w-4" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M12 21s-7-6.1-7-11a7 7 0 1114 0c0 4.9-7 11-7 11z" />
      <circle cx="12" cy="10" r="2.5" />
    </svg>
  );
}

function PhoneIcon({ className = "h-4 w-4" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72c.13.96.36 1.9.68 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.91.32 1.85.55 2.81.68A2 2 0 0122 16.92z" />
    </svg>
  );
}

function MailIcon({ className = "h-4 w-4" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="M22 6l-10 7L2 6" />
    </svg>
  );
}

function ClockIcon({ className = "h-4 w-4" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}

function GlobeIcon({ className = "h-4 w-4" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.5 2.6 4 6 4 9s-1.5 6.4-4 9c-2.5-2.6-4-6-4-9s1.5-6.4 4-9z" />
    </svg>
  );
}

function BookmarkIcon({ className = "h-4 w-4" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M19 21l-7-4-7 4V5a2 2 0 012-2h10a2 2 0 012 2v16z" />
    </svg>
  );
}

function ShareIcon({ className = "h-4 w-4" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <circle cx="18" cy="5" r="2.5" />
      <circle cx="6" cy="12" r="2.5" />
      <circle cx="18" cy="19" r="2.5" />
      <path d="M8.3 10.7l7.4-4.2M8.3 13.3l7.4 4.2" />
    </svg>
  );
}

function SearchIcon({ className = "h-4 w-4" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <circle cx="11" cy="11" r="7" />
      <path d="M21 21l-4.3-4.3" />
    </svg>
  );
}

function ChevronDownIcon({ className = "h-4 w-4" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

function ArrowRightIcon({ className = "h-4 w-4" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

function ListIcon({ className = "h-4 w-4" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
    </svg>
  );
}

function MapPinIcon({ className = "h-4 w-4" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M12 21s-7-6.1-7-11a7 7 0 1114 0c0 4.9-7 11-7 11z" />
      <circle cx="12" cy="10" r="2.5" />
    </svg>
  );
}

function FilterDropdown({ label, icon, options, value, onChange }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:border-gray-300"
      >
        {icon}
        {value}
        <ChevronDownIcon className="h-4 w-4 text-gray-400" />
      </button>

      {open && (
        <div className="absolute left-0 top-[calc(100%+6px)] z-20 w-44 overflow-hidden rounded-xl border border-gray-100 bg-white py-1.5 shadow-lg">
          {options.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => {
                onChange(option);
                setOpen(false);
              }}
              className={
                option === value
                  ? "block w-full px-4 py-2 text-left text-sm font-medium text-[#3C3994]"
                  : "block w-full px-4 py-2 text-left text-sm text-gray-600 hover:bg-gray-50"
              }
            >
              {option}
            </button>
          ))}
        </div>
      )}

      {open && (
        <button
          type="button"
          aria-label="Close filter menu"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-10 cursor-default"
        />
      )}
    </div>
  );
}

function Badge({ label, tone }) {
  const style = accentStyles[tone] || accentStyles.neutral;
  return (
    <span
      className="rounded-full px-3 py-1 text-xs font-semibold"
      style={{ backgroundColor: style.badgeBg, color: style.badgeText }}
    >
      {label}
    </span>
  );
}

function ClinicCard({ clinic }) {
  const style = accentStyles[clinic.accent];

  return (
    <div
      className="flex h-full flex-col rounded-2xl border-2 bg-white p-5"
      style={{ borderColor: style.border }}
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-base font-bold text-gray-900">{clinic.title}</h3>
        <div className="flex shrink-0 gap-2 text-gray-400">
          <button type="button" aria-label="Save clinic" className="transition hover:text-gray-600">
            <BookmarkIcon />
          </button>
          <button type="button" aria-label="Share clinic" className="transition hover:text-gray-600">
            <ShareIcon />
          </button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {clinic.badges.map((badge) => (
          <Badge key={badge.label} label={badge.label} tone={badge.tone} />
        ))}
      </div>

      <p className="mt-3 text-sm leading-relaxed text-gray-600">
        {clinic.description}
      </p>

      <div className="mt-4 flex flex-col gap-2 text-sm text-gray-600">
        <div className="flex items-start gap-2">
          <PinIcon className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" />
          <span>{clinic.location}</span>
        </div>
        <div className="flex items-center gap-2">
          <PhoneIcon className="h-4 w-4 shrink-0 text-gray-400" />
          <a href={`tel:${clinic.phone}`} className="font-medium" style={{ color: style.text }}>
            {clinic.phone}
          </a>
        </div>
        {clinic.email && (
          <div className="flex items-center gap-2">
            <MailIcon className="h-4 w-4 shrink-0 text-gray-400" />
            <a href={`mailto:${clinic.email}`} className="text-blue-600 underline underline-offset-2">
              {clinic.email}
            </a>
          </div>
        )}
        {clinic.website && (
          <div className="flex items-center gap-2">
            <GlobeIcon className="h-4 w-4 shrink-0 text-gray-400" />
            <a href={clinic.website} target="_blank" rel="noopener noreferrer" className="text-blue-600 underline underline-offset-2">
              {clinic.website}
            </a>
          </div>
        )}
        <div className="flex items-center gap-2">
          <ClockIcon className="h-4 w-4 shrink-0 text-gray-400" />
          <span>{clinic.hours}</span>
        </div>
      </div>

      <button
        type="button"
        className="mt-5 flex items-center justify-center gap-2 rounded-full border-2 py-2.5 text-sm font-semibold transition hover:opacity-80"
        style={{ borderColor: style.border, color: style.text }}
      >
        BOOK APPOINTMENT NOW
        <ArrowRightIcon className="h-4 w-4" />
      </button>
    </div>
  );
}

function DoctorPanel() {
  return (
    <div className="row-span-2 hidden items-end justify-center lg:flex">
      <img
        src={clinicDoc}
        alt="Illustrated doctor mascot with a stethoscope"
        className="h-full max-h-[420px] w-auto select-none object-contain"
      />
    </div>
  );
}

function MetroHealthCard() {
  return (
    <div
      className="flex flex-col rounded-2xl border-2 p-5"
      style={{ backgroundColor: "#FBF3E6", borderColor: COLORS.brown }}
    >
      <span
        className="mb-2 h-3 w-8 rounded-full"
        style={{ backgroundColor: COLORS.brown }}
      />
      <h3 className="text-lg font-bold" style={{ color: COLORS.brown }}>
        {metroHealthCard.title}
      </h3>

      <div className="mt-3 flex flex-col gap-2 text-sm text-gray-700">
        <div className="flex items-center gap-2">
          <MapPinIcon className="h-4 w-4 shrink-0" style={{ color: COLORS.brown }} />
          <span>{metroHealthCard.location}</span>
        </div>
        <div className="flex items-center gap-2">
          <ClockIcon className="h-4 w-4 shrink-0" style={{ color: COLORS.brown }} />
          <span>{metroHealthCard.hours}</span>
        </div>
        <div className="flex items-center gap-2">
          <PhoneIcon className="h-4 w-4 shrink-0" style={{ color: COLORS.brown }} />
          <span>{metroHealthCard.phone}</span>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {metroHealthCard.tags.map((tag) => (
          <span
            key={tag}
            className="rounded-md border border-gray-300 bg-white px-3 py-1 text-xs font-medium text-gray-600"
          >
            {tag}
          </span>
        ))}
      </div>

      <button
        type="button"
        className="mt-5 rounded-md border-2 py-2 text-sm font-bold tracking-wide transition hover:opacity-80"
        style={{ borderColor: COLORS.brown, color: COLORS.brown }}
      >
        BOOK APPOINTMENT
      </button>
    </div>
  );
}

function PublicClinicDirectory() {
  const [viewMode, setViewMode] = useState("list");
  const [search, setSearch] = useState("");
  const [location, setLocation] = useState("All Location");
  const [type, setType] = useState("All Types");
  const [cost, setCost] = useState("Any Cost");

  useEffect(() => {
    document.title = "Clinic Directory | HIVe";
  }, []);

  return (
    <div
      className="min-h-screen w-full font-['Poppins',_sans-serif] px-4 py-8 sm:px-8 sm:py-10 lg:px-12"
      style={{ backgroundColor: COLORS.blueBg }}
    >
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="flex flex-col items-center gap-3 text-center">
          <span
            className="rounded-xl px-8 py-3 text-lg font-extrabold tracking-wide text-white shadow-sm"
            style={{ backgroundColor: COLORS.darkBlue }}
          >
            CLINIC DIRECTORY
          </span>
          <p className="text-sm font-medium text-gray-800 sm:text-base">
            Find nearby HIV testing centers, view services, and book appointments.
          </p>
        </div>

        {/* Hero image */}
        <div className="relative mt-6 overflow-hidden rounded-2xl">
          <img
            src={clinicTop}
            alt="Community members at an HIV outreach and support event"
            className="h-56 w-full object-cover sm:h-64 lg:h-72"
          />
          <div className="absolute right-4 top-4 flex gap-1 rounded-full bg-white/90 p-1 shadow-sm backdrop-blur-sm">
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={
                viewMode === "list"
                  ? "flex items-center gap-1.5 rounded-full bg-gray-900 px-3 py-1.5 text-xs font-semibold text-white"
                  : "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-gray-600"
              }
            >
              <ListIcon className="h-3.5 w-3.5" />
              List
            </button>
            <button
              type="button"
              onClick={() => setViewMode("map")}
              className={
                viewMode === "map"
                  ? "flex items-center gap-1.5 rounded-full bg-gray-900 px-3 py-1.5 text-xs font-semibold text-white"
                  : "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-gray-600"
              }
            >
              <MapPinIcon className="h-3.5 w-3.5" />
              Map
            </button>
          </div>
        </div>

        {/* Search + filters */}
        <div className="mt-6 rounded-2xl bg-white p-4 shadow-sm sm:p-5">
          <div className="flex items-center gap-3 rounded-full border border-gray-200 px-4 py-3">
            <SearchIcon className="h-4 w-4 shrink-0" style={{ color: COLORS.pink }} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search services by name or keyword..."
              className="w-full bg-transparent text-sm text-gray-700 outline-none placeholder:text-gray-400"
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <span className="text-sm font-semibold text-gray-700">Filters:</span>
            <FilterDropdown
              label="Location"
              icon={<PinIcon className="h-4 w-4 text-gray-400" />}
              options={locationOptions}
              value={location}
              onChange={setLocation}
            />
            <FilterDropdown
              label="Type"
              options={typeOptions}
              value={type}
              onChange={setType}
            />
            <FilterDropdown
              label="Cost"
              options={costOptions}
              value={cost}
              onChange={setCost}
            />
          </div>
        </div>

        {/* Clinic grid */}
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {clinics.map((clinic) => (
            <ClinicCard key={clinic.title} clinic={clinic} />
          ))}

          <DoctorPanel />

          <MetroHealthCard />
          <MetroHealthCard />
        </div>
      </div>
      <footer className="w-full bg-[#0f0f0f] text-[#d9d9d9]">
        <div className="mx-auto w-full max-w-[1600px] px-6 py-12 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-4">
            <div className="space-y-6">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-[18px] bg-white shadow-sm">
                  <img src={logoBg} alt="HIVe" className="h-8 w-8 object-contain" />
                </div>
                <span className="text-white font-extrabold">HIVe</span>
              </div>
              <p className="max-w-[320px] text-[0.9rem] leading-relaxed text-[#cfcfcf]">
                An HIV awareness and behavioral analytics platform powered by a mobile game and AI promoting education without stigma.
              </p>

              <div>
                <label className="mb-2 block text-sm font-semibold text-[#bfbfbf]">Send your feedback here</label>
                <div className="flex items-center gap-3">
                  <input placeholder="feedback modal" className="w-full rounded-full bg-[#222] px-4 py-3 text-sm text-[#ddd] placeholder:text-[#8a8a8a] focus:outline-none" />
                  <button className="h-10 w-10 rounded-full bg-[#8a1b1b] shadow-md" />
                </div>
              </div>
            </div>

            <div className="lg:col-span-3">
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
                <div>
                  <h4 className="mb-3 text-sm font-extrabold text-white">Platform</h4>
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
                  <h4 className="mb-3 text-sm font-extrabold text-white">Resources</h4>
                  <ul className="space-y-2 text-[0.95rem] text-[#9f9f9f]">
                    <li className="opacity-60">FAQ</li>
                    <li className="opacity-60">Data Transparency</li>
                    <li className="opacity-60">Accessibility</li>
                  </ul>
                </div>

                <div>
                  <h4 className="mb-3 text-sm font-extrabold text-white">Legal</h4>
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
          <div className="mx-auto w-full max-w-[1600px] px-6 text-sm text-[#7f7f7f] sm:px-8 lg:px-12">© 2026 HIVe. All rights reserved.</div>
        </div>
      </footer>
    </div>
  );
}

export default PublicClinicDirectory;
