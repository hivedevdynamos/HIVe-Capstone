
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import clinicTop from "../../assets/clinicTop.png";
import clinicDoc from "../../assets/clinicDoc.png";
import logoBg from "../../assets/logo-x bg.png";

const COLORS = {
  dark: "#481706",
  brown: "#5F2609",
  red: "#B2200F",
  orange: "#CA571F",
  amber: "#E28D26",
  gold: "#EFAD32",
  yellow: "#F7CA60",
  cream: "#EFD8A5",
  white: "#FFF9EE",
};

// DEMO DATA ONLY — replace with approved clinic API records later.
const CLINICS = [
  {
    id: 1,
    name: "Davao City Health Office",
    address: "Davao City, Davao del Sur",
    region: "Davao Region",
    type: "Testing",
    cost: "Free",
    services: ["HIV Testing", "Counseling", "Consultation"],
    phone: "Not provided",
    lat: 7.0644,
    lng: 125.6087,
  },
  {
    id: 2,
    name: "Southern Philippines Medical Center",
    address: "Bajada, Davao City",
    region: "Davao Region",
    type: "Treatment",
    cost: "Low Cost",
    services: ["HIV Treatment", "Consultation", "Laboratory Services"],
    phone: "Not provided",
    lat: 7.0931,
    lng: 125.6137,
  },
  {
    id: 3,
    name: "Cebu City Health Department",
    address: "Cebu City, Cebu",
    region: "Central Visayas",
    type: "Testing",
    cost: "Free",
    services: ["HIV Testing", "Counseling", "Prevention"],
    phone: "Not provided",
    lat: 10.3157,
    lng: 123.8854,
  },
  {
    id: 4,
    name: "Cebu South Medical Center",
    address: "Talisay City, Cebu",
    region: "Central Visayas",
    type: "Consultation",
    cost: "Low Cost",
    services: ["Consultation", "Testing", "Health Education"],
    phone: "Not provided",
    lat: 10.2447,
    lng: 123.8494,
  },
  {
    id: 5,
    name: "Manila Social Hygiene Clinic",
    address: "Manila, Metro Manila",
    region: "National Capital Region",
    type: "Prevention",
    cost: "Free",
    services: ["HIV Testing", "Prevention", "Counseling"],
    phone: "Not provided",
    lat: 14.5995,
    lng: 120.9842,
  },
];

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
      aria-hidden="true"
    >
      <path d="M12 21s-7-6.1-7-11a7 7 0 1114 0c0 4.9-7 11-7 11z" />
      <circle cx="12" cy="10" r="2.5" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      className="h-4 w-4 shrink-0"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="M21 21l-4.3-4.3" />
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
      aria-hidden="true"
    >
      <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72c.13.96.36 1.9.68 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.91.32 1.85.55 2.81.68A2 2 0 0122 16.92z" />
    </svg>
  );
}

function DoctorPanel() {
  return (
    <div className="hidden items-end justify-center lg:flex">
      <img
        src={clinicDoc}
        alt="Illustrated doctor mascot"
        className="max-h-[330px] w-auto select-none object-contain"
      />
    </div>
  );
}

function ClinicCard({ clinic, selected, onSelect }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`w-full rounded-2xl border bg-[#FFF9EE] p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${
        selected
          ? "border-[#B2200F] ring-2 ring-[#B2200F]/15"
          : "border-[#E28D26]/30"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F7CA60]/45 text-[#B2200F]">
          <PinIcon className="h-5 w-5" />
        </div>

        <span className="rounded-full bg-[#F7CA60]/45 px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-[#5F2609]">
          Demo listing
        </span>
      </div>

      <h3 className="mt-4 text-base font-bold text-[#481706]">
        {clinic.name}
      </h3>

      <p className="mt-2 flex items-start gap-2 text-sm text-[#5F2609]/75">
        <PinIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#CA571F]" />
        {clinic.address}
      </p>

      <div className="mt-3 flex flex-wrap gap-2">
        {clinic.services.map((service) => (
          <span
            key={service}
            className="rounded-full bg-[#EFD8A5]/70 px-3 py-1 text-xs font-medium text-[#5F2609]"
          >
            {service}
          </span>
        ))}
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-[#E28D26]/20 pt-3">
        <span className="text-xs font-semibold text-[#5F2609]">
          {clinic.type}
        </span>

        <span className="text-xs font-bold text-[#B2200F]">
          {clinic.cost}
        </span>
      </div>
    </button>
  );
}

function PublicClinicDirectory() {
  const [search, setSearch] = useState("");
  const [location, setLocation] = useState("All Locations");
  const [type, setType] = useState("All Types");
  const [cost, setCost] = useState("All Costs");
  const [viewMode, setViewMode] = useState("map");
  const [selectedClinic, setSelectedClinic] = useState(null);

  useEffect(() => {
    document.title = "Clinic Directory | HIVe";
  }, []);

  const filteredClinics = useMemo(() => {
    return CLINICS.filter((clinic) => {
      const searchText = search.toLowerCase().trim();

      const matchesSearch =
        !searchText ||
        clinic.name.toLowerCase().includes(searchText) ||
        clinic.address.toLowerCase().includes(searchText) ||
        clinic.services.some((service) =>
          service.toLowerCase().includes(searchText)
        );

      const matchesLocation =
        location === "All Locations" || clinic.region === location;

      const matchesType =
        type === "All Types" || clinic.type === type;

      const matchesCost =
        cost === "All Costs" || clinic.cost === cost;

      return (
        matchesSearch &&
        matchesLocation &&
        matchesType &&
        matchesCost
      );
    });
  }, [search, location, type, cost]);

  const mapUrl = useMemo(() => {
    const visibleClinics = filteredClinics.length
      ? filteredClinics
      : CLINICS;

    const markers = visibleClinics
      .map((clinic) => `${clinic.lat},${clinic.lng}`)
      .join("~");

    return `https://www.openstreetmap.org/export/embed.html?bbox=119.5%2C5.5%2C126.5%2C15.5&layer=mapnik&marker=7.0644%2C125.6087`;
  }, [filteredClinics]);

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#EFD8A5] font-['Poppins',_sans-serif] text-[#481706]">

      {/* HERO */}
      <section className="relative w-full overflow-hidden">
        <img
          src={clinicTop}
          alt="Community members at an HIV outreach event"
          className="block h-[190px] w-full object-cover sm:h-[250px] lg:h-[320px]"
        />

        <div className="absolute inset-0 bg-gradient-to-r from-[#481706]/80 via-[#481706]/40 to-transparent" />

        <div className="absolute inset-0 flex items-center">
          <div className="mx-auto w-full max-w-[1400px] px-6 sm:px-10 lg:px-16">
            <span className="inline-flex rounded-full border border-[#F7CA60]/50 bg-[#481706]/50 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-[#F7CA60] backdrop-blur-sm">
              HIVe Clinic Directory
            </span>

            <h1 className="mt-3 text-3xl font-bold leading-tight text-white sm:text-4xl lg:text-5xl">
              Find HIV Services
              <span className="block text-[#F7CA60]">
                Near You
              </span>
            </h1>

            <p className="mt-3 max-w-md text-sm leading-relaxed text-white/90 sm:text-base">
              Explore healthcare facilities and discover available
              HIV-related services.
            </p>
          </div>
        </div>
      </section>

      {/* MAIN CONTENT */}
      <main className="mx-auto w-full max-w-[1400px] px-4 py-8 sm:px-8 lg:px-12 lg:py-12">

        <div className="mb-7">
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-[#CA571F]">
            Healthcare Access
          </p>

          <h2 className="mt-2 text-2xl font-bold text-[#481706] sm:text-3xl">
            Explore Clinic Locations
          </h2>

          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#5F2609]/80 sm:text-base">
            Search for clinics and explore available HIV testing,
            consultation, prevention, and treatment services.
          </p>
        </div>

        {/* SEARCH AND FILTERS */}
        <section className="rounded-3xl border border-[#E28D26]/30 bg-[#FFF9EE] p-5 shadow-[0_8px_30px_rgba(72,23,6,0.07)] sm:p-7">

          <div className="flex items-center gap-3 rounded-2xl border border-[#CA571F]/40 bg-white px-4 py-3.5 transition focus-within:border-[#B2200F] focus-within:ring-2 focus-within:ring-[#E28D26]/25">
            <SearchIcon />

            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search clinics, services, or keywords..."
              className="w-full bg-transparent text-sm text-[#481706] outline-none placeholder:text-[#5F2609]/50"
            />
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <span className="mr-1 text-sm font-bold text-[#481706]">
              Filters:
            </span>

            <select
              value={location}
              onChange={(event) => setLocation(event.target.value)}
              className="min-w-[145px] cursor-pointer rounded-full border border-[#CA571F]/35 bg-white px-4 py-2.5 text-sm text-[#5F2609] outline-none focus:border-[#B2200F]"
            >
              <option>All Locations</option>
              <option>Davao Region</option>
              <option>Central Visayas</option>
              <option>National Capital Region</option>
            </select>

            <select
              value={type}
              onChange={(event) => setType(event.target.value)}
              className="min-w-[135px] cursor-pointer rounded-full border border-[#CA571F]/35 bg-white px-4 py-2.5 text-sm text-[#5F2609] outline-none focus:border-[#B2200F]"
            >
              <option>All Types</option>
              <option>Testing</option>
              <option>Consultation</option>
              <option>Prevention</option>
              <option>Treatment</option>
            </select>

            <select
              value={cost}
              onChange={(event) => setCost(event.target.value)}
              className="min-w-[125px] cursor-pointer rounded-full border border-[#CA571F]/35 bg-white px-4 py-2.5 text-sm text-[#5F2609] outline-none focus:border-[#B2200F]"
            >
              <option>All Costs</option>
              <option>Free</option>
              <option>Low Cost</option>
              <option>Paid</option>
            </select>

            <button
              type="button"
              onClick={() => {
                setSearch("");
                setLocation("All Locations");
                setType("All Types");
                setCost("All Costs");
                setSelectedClinic(null);
              }}
              className="rounded-full px-3 py-2 text-xs font-bold text-[#B2200F] transition hover:bg-[#F7CA60]/40"
            >
              Clear filters
            </button>
          </div>
        </section>

        {/* RESULTS HEADER */}
        <section className="mt-8">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-xl font-bold text-[#481706] sm:text-2xl">
                Clinic Locations
              </h3>

              <p className="mt-1 text-sm text-[#5F2609]/70">
                {filteredClinics.length} demo clinic
                {filteredClinics.length !== 1 ? "s" : ""} found
              </p>
            </div>

            <div className="flex rounded-full border border-[#CA571F]/30 bg-[#FFF9EE] p-1">
              <button
                type="button"
                onClick={() => setViewMode("map")}
                className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
                  viewMode === "map"
                    ? "bg-[#B2200F] text-white shadow-sm"
                    : "text-[#5F2609] hover:bg-[#F7CA60]/40"
                }`}
              >
                <PinIcon className="h-4 w-4" />
                Map
              </button>

              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
                  viewMode === "list"
                    ? "bg-[#B2200F] text-white shadow-sm"
                    : "text-[#5F2609] hover:bg-[#F7CA60]/40"
                }`}
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="h-4 w-4"
                >
                  <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
                </svg>
                List
              </button>
            </div>
          </div>

          {/* MAP VIEW */}
          {viewMode === "map" && (
            <div className="overflow-hidden rounded-3xl border border-[#E28D26]/40 bg-[#FFF9EE] p-3 shadow-[0_8px_30px_rgba(72,23,6,0.08)] sm:p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2">
                  <PinIcon className="text-[#B2200F]" />
                  <span className="text-sm font-bold text-[#481706]">
                    Clinic Map
                  </span>
                </div>

                <span className="rounded-full bg-[#F7CA60]/50 px-3 py-1 text-xs font-semibold text-[#5F2609]">
                  Demo locations
                </span>
              </div>

              <div className="h-[350px] overflow-hidden rounded-2xl bg-[#EFD8A5] sm:h-[470px]">
                <iframe
                  title="Clinic map preview"
                  src={mapUrl}
                  className="h-full w-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>

              <p className="mt-3 px-1 text-xs leading-relaxed text-[#5F2609]/70">
                The sample clinic records are for interface demonstration
                only. Their map locations and service details have not
                been verified as HIVe partner listings.
              </p>
            </div>
          )}

          {/* CLINIC LIST */}
          {viewMode === "list" && (
            <>
              {filteredClinics.length > 0 ? (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  {filteredClinics.map((clinic) => (
                    <ClinicCard
                      key={clinic.id}
                      clinic={clinic}
                      selected={selectedClinic === clinic.id}
                      onSelect={() => setSelectedClinic(clinic.id)}
                    />
                  ))}
                </div>
              ) : (
                <div className="rounded-3xl border border-[#E28D26]/30 bg-[#FFF9EE] px-6 py-12 text-center">
                  <PinIcon className="mx-auto h-10 w-10 text-[#CA571F]" />

                  <h3 className="mt-4 text-lg font-bold text-[#481706]">
                    No Clinics Found
                  </h3>

                  <p className="mt-2 text-sm text-[#5F2609]/70">
                    Try changing your search or filters.
                  </p>
                </div>
              )}
            </>
          )}
        </section>

        {/* DEMO DATA NOTICE */}
        <div className="mt-7 rounded-2xl border border-[#E28D26]/35 bg-[#F7CA60]/25 p-4">
          <p className="text-sm leading-relaxed text-[#5F2609]">
            <strong>Demo information:</strong> The clinic listings in
            this version are hardcoded examples for UI testing. Please
            verify clinic names, addresses, contact details, services,
            and locations before publishing real clinic information.
          </p>
        </div>

        {/* DOCTOR ILLUSTRATION */}
        <div className="mt-8 flex justify-center lg:hidden">
          <img
            src={clinicDoc}
            alt="Illustrated doctor mascot"
            className="max-h-[260px] w-auto object-contain"
          />
        </div>
      </main>

      {/* FOOTER */}
      <footer className="w-full bg-[#481706] text-[#EFD8A5]">
        <div className="mx-auto w-full max-w-[1600px] px-6 py-12 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-4">

            <div className="space-y-6">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-[16px] bg-[#FFF9EE] shadow-sm">
                  <img
                    src={logoBg}
                    alt="HIVe"
                    className="h-8 w-8 object-contain"
                  />
                </div>

                <span className="text-lg font-extrabold text-[#F7CA60]">
                  HIVe
                </span>
              </div>

              <p className="max-w-[320px] text-sm leading-relaxed text-[#EFD8A5]/85">
                An HIV awareness and behavioral analytics platform
                powered by a mobile game and AI, promoting education
                without stigma.
              </p>

              <div>
                <label className="mb-2 block text-sm font-semibold text-[#F7CA60]">
                  Send your feedback here
                </label>

                <div className="flex items-center gap-3">
                  <input
                    type="text"
                    placeholder="Share your feedback..."
                    className="w-full rounded-full border border-[#E28D26]/30 bg-[#5F2609] px-4 py-3 text-sm text-white placeholder:text-[#EFD8A5]/50 focus:border-[#F7CA60] focus:outline-none"
                  />

                  <button
                    type="button"
                    aria-label="Send feedback"
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#B2200F] text-white transition hover:bg-[#CA571F]"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-5 w-5"
                    >
                      <path d="M22 2L11 13" />
                      <path d="M22 2l-7 20-4-9-9-4 20-7z" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>

            <div className="lg:col-span-3">
              <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">

                <div>
                  <h4 className="mb-4 text-sm font-extrabold uppercase tracking-wider text-[#F7CA60]">
                    Platform
                  </h4>

                  <ul className="space-y-3 text-sm text-[#EFD8A5]/75">
                    <li><Link to="/" className="transition hover:text-[#F7CA60]">Home</Link></li>
                    <li><Link to="/public-community" className="transition hover:text-[#F7CA60]">Community</Link></li>
                    <li><Link to="/play" className="transition hover:text-[#F7CA60]">Play Game</Link></li>
                    <li><Link to="/learn" className="transition hover:text-[#F7CA60]">Learn HIV</Link></li>
                    <li><Link to="/clinics" className="transition hover:text-[#F7CA60]">Clinic Directory</Link></li>
                  </ul>
                </div>

                <div>
                  <h4 className="mb-4 text-sm font-extrabold uppercase tracking-wider text-[#F7CA60]">
                    Resources
                  </h4>

                  <ul className="space-y-3 text-sm text-[#EFD8A5]/55">
                    <li>FAQ</li>
                    <li>Data Transparency</li>
                    <li>Accessibility</li>
                  </ul>
                </div>

                <div>
                  <h4 className="mb-4 text-sm font-extrabold uppercase tracking-wider text-[#F7CA60]">
                    Legal
                  </h4>

                  <ul className="space-y-3 text-sm text-[#EFD8A5]/55">
                    <li>Privacy Policy</li>
                    <li>Terms of Service</li>
                    <li>Contact</li>
                  </ul>
                </div>

              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-[#E28D26]/20 bg-[#3A1105] py-4">
          <div className="mx-auto w-full max-w-[1600px] px-6 text-xs text-[#EFD8A5]/60 sm:px-8 lg:px-12">
            © 2026 HIVe. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}

export default PublicClinicDirectory;
