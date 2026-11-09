
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import clinicTop from "../../assets/clinicTop.png";
import clinicDoc from "../../assets/clinicDoc.png";
import newLogo from "../../assets/new_logo.png";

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
  },
];

const REGIONS = [
  "All Locations",
  "Davao Region",
  "Central Visayas",
  "National Capital Region",
];

const TYPES = [
  "All Types",
  "Testing",
  "Consultation",
  "Prevention",
  "Treatment",
];

const COSTS = ["All Costs", "Free", "Low Cost", "Paid"];

function PinIcon({ className = "h-5 w-5" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 21s-7-6.1-7-11a7 7 0 1 1 14 0c0 4.9-7 11-7 11Z" />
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
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5 shrink-0"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
      aria-hidden="true"
    >
      <rect x="3" y="4" width="18" height="17" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
      <path d="m9 16 2 2 4-4" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
      aria-hidden="true"
    >
      <path d="m18 6-12 12M6 6l12 12" />
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </svg>
  );
}

function CircleRow({ count = 17 }) {
  return (
    <div
      className="flex items-center justify-between gap-3 overflow-hidden px-4 sm:px-8"
      aria-hidden="true"
    >
      {Array.from({ length: count }).map((_, index) => (
        <span
          key={index}
          className="h-5 w-5 shrink-0 rounded-full border border-[#CA571F]/40 bg-[#F7CA60] sm:h-6 sm:w-6"
        />
      ))}
    </div>
  );
}

function ClinicCard({ clinic, onBook }) {
  return (
    <article className="group flex h-full flex-col rounded-2xl border border-[#E28D26]/30 bg-[#FFF9EE] p-6 shadow-[0_8px_25px_rgba(72,23,6,0.06)] transition duration-300 hover:-translate-y-1 hover:border-[#CA571F]/60 hover:shadow-[0_14px_30px_rgba(72,23,6,0.12)]">

      <div className="flex items-start justify-between gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#F7CA60]/40 text-[#B2200F]">
          <PinIcon className="h-6 w-6" />
        </div>

        <span className="rounded-full bg-[#F7CA60]/50 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wide text-[#5F2609]">
          Demo listing
        </span>
      </div>

      <h3 className="mt-5 text-lg font-extrabold leading-snug text-[#481706]">
        {clinic.name}
      </h3>

      <p className="mt-2 flex items-start gap-2 text-sm leading-6 text-[#5F2609]/75">
        <PinIcon className="mt-1 h-4 w-4 shrink-0 text-[#CA571F]" />
        {clinic.address}
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        {clinic.services.map((service) => (
          <span
            key={service}
            className="rounded-full bg-[#EFD8A5]/60 px-3 py-1.5 text-xs font-medium text-[#5F2609]"
          >
            {service}
          </span>
        ))}
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-[#E28D26]/20 pt-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#5F2609]/60">
            Service type
          </p>
          <p className="mt-1 text-sm font-bold text-[#481706]">
            {clinic.type}
          </p>
        </div>

        <div className="text-right">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#5F2609]/60">
            Cost
          </p>
          <p className="mt-1 text-sm font-extrabold text-[#B2200F]">
            {clinic.cost}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={() => onBook(clinic)}
        className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#B2200F] px-5 py-3 text-sm font-bold text-white shadow-[0_4px_0_#481706] transition hover:-translate-y-0.5 hover:bg-[#CA571F] hover:shadow-[0_5px_0_#481706] active:translate-y-0 active:shadow-none"
      >
        <CalendarIcon />
        Book Appointment Now
      </button>
    </article>
  );
}

function AppointmentModal({ clinic, onClose }) {
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    contact: "",
    appointmentDate: "",
    appointmentTime: "",
    service: clinic?.services?.[0] || "",
    message: "",
  });

  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!clinic) return;

    setForm({
      fullName: "",
      email: "",
      contact: "",
      appointmentDate: "",
      appointmentTime: "",
      service: clinic.services[0] || "",
      message: "",
    });

    setSubmitted(false);
  }, [clinic]);

  useEffect(() => {
    if (!clinic) return;

    const handleEscape = (event) => {
      if (event.key === "Escape") onClose();
    };

    document.addEventListener("keydown", handleEscape);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "";
    };
  }, [clinic, onClose]);

  if (!clinic) return null;

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setSubmitted(true);
  };

  const today = new Date().toISOString().split("T")[0];

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[#2D1005]/75 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="my-auto w-full max-w-xl overflow-hidden rounded-3xl bg-[#FFF9EE] shadow-2xl">

        <div className="relative bg-[#481706] px-6 py-7 text-white sm:px-8">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close appointment form"
            className="absolute right-5 top-5 rounded-full bg-white/10 p-2 text-white transition hover:bg-white/20"
          >
            <CloseIcon />
          </button>

          <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#F7CA60]">
            HIVe Clinic Services
          </span>

          <h2 className="mt-3 pr-8 text-2xl font-extrabold sm:text-3xl">
            Book an Appointment
          </h2>

          <p className="mt-2 text-sm leading-6 text-[#EFD8A5]/80">
            Complete the form to request an appointment with your selected
            clinic.
          </p>
        </div>

        {submitted ? (
          <div className="px-6 py-10 text-center sm:px-8">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#F7CA60]/40 text-[#B2200F]">
              <CalendarIcon />
            </div>

            <h3 className="mt-5 text-xl font-extrabold text-[#481706]">
              Request Form Completed!
            </h3>

            <p className="mt-3 text-sm leading-7 text-[#5F2609]/80">
              Your demo appointment request for{" "}
              <strong>{clinic.name}</strong> has been completed on this page.
              No appointment has been sent to or saved by the clinic.
            </p>

            <button
              type="button"
              onClick={onClose}
              className="mt-7 rounded-xl bg-[#B2200F] px-8 py-3 text-sm font-bold text-white transition hover:bg-[#CA571F]"
            >
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5 p-6 sm:p-8">

            <div className="rounded-xl border border-[#E28D26]/30 bg-[#F7CA60]/20 p-4">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#CA571F]">
                Selected clinic
              </p>
              <p className="mt-1 font-extrabold text-[#481706]">
                {clinic.name}
              </p>
              <p className="mt-1 text-xs text-[#5F2609]/70">
                {clinic.address}
              </p>
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold text-[#481706]">
                Full Name
              </label>
              <input
                type="text"
                name="fullName"
                value={form.fullName}
                onChange={updateField}
                required
                placeholder="Enter your full name"
                className="w-full rounded-xl border border-[#CA571F]/30 bg-white px-4 py-3 text-sm outline-none transition focus:border-[#B2200F] focus:ring-2 focus:ring-[#E28D26]/20"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-bold text-[#481706]">
                  Email Address
                </label>
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={updateField}
                  required
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-[#CA571F]/30 bg-white px-4 py-3 text-sm outline-none focus:border-[#B2200F] focus:ring-2 focus:ring-[#E28D26]/20"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-bold text-[#481706]">
                  Contact Number
                </label>
                <input
                  type="tel"
                  name="contact"
                  value={form.contact}
                  onChange={updateField}
                  required
                  placeholder="09XXXXXXXXX"
                  className="w-full rounded-xl border border-[#CA571F]/30 bg-white px-4 py-3 text-sm outline-none focus:border-[#B2200F] focus:ring-2 focus:ring-[#E28D26]/20"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold text-[#481706]">
                Service
              </label>
              <select
                name="service"
                value={form.service}
                onChange={updateField}
                required
                className="w-full rounded-xl border border-[#CA571F]/30 bg-white px-4 py-3 text-sm outline-none focus:border-[#B2200F] focus:ring-2 focus:ring-[#E28D26]/20"
              >
                {clinic.services.map((service) => (
                  <option key={service} value={service}>
                    {service}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-bold text-[#481706]">
                  Preferred Date
                </label>
                <input
                  type="date"
                  name="appointmentDate"
                  value={form.appointmentDate}
                  onChange={updateField}
                  min={today}
                  required
                  className="w-full rounded-xl border border-[#CA571F]/30 bg-white px-4 py-3 text-sm outline-none focus:border-[#B2200F] focus:ring-2 focus:ring-[#E28D26]/20"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-bold text-[#481706]">
                  Preferred Time
                </label>
                <input
                  type="time"
                  name="appointmentTime"
                  value={form.appointmentTime}
                  onChange={updateField}
                  required
                  className="w-full rounded-xl border border-[#CA571F]/30 bg-white px-4 py-3 text-sm outline-none focus:border-[#B2200F] focus:ring-2 focus:ring-[#E28D26]/20"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold text-[#481706]">
                Additional Message <span className="font-normal text-[#5F2609]/60">(Optional)</span>
              </label>
              <textarea
                name="message"
                value={form.message}
                onChange={updateField}
                rows={3}
                placeholder="Add any additional information..."
                className="w-full resize-none rounded-xl border border-[#CA571F]/30 bg-white px-4 py-3 text-sm outline-none focus:border-[#B2200F] focus:ring-2 focus:ring-[#E28D26]/20"
              />
            </div>

            <p className="rounded-xl bg-[#EFD8A5]/40 p-3 text-xs leading-5 text-[#5F2609]/80">
              <strong>Demo only:</strong> This form currently does not send
              appointment requests to a clinic or store personal information.
              Connect it to your appointment API before accepting real
              bookings.
            </p>

            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-[#CA571F]/40 px-6 py-3 text-sm font-bold text-[#5F2609] transition hover:bg-[#EFD8A5]/40"
              >
                Cancel
              </button>

              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#B2200F] px-6 py-3 text-sm font-bold text-white shadow-[0_4px_0_#481706] transition hover:bg-[#CA571F] active:translate-y-1 active:shadow-none"
              >
                <CalendarIcon />
                Submit Request
              </button>
            </div>

          </form>
        )}
      </div>
    </div>
  );
}

function CommunityClinicDirectory() {
  const [search, setSearch] = useState("");
  const [location, setLocation] = useState("All Locations");
  const [type, setType] = useState("All Types");
  const [cost, setCost] = useState("All Costs");
  const [selectedClinic, setSelectedClinic] = useState(null);
  const [viewMode, setViewMode] = useState("list");

  useEffect(() => {
    document.title = "Clinic Directory | HIVe";
  }, []);

  const filteredClinics = useMemo(() => {
    const searchText = search.toLowerCase().trim();

    return CLINICS.filter((clinic) => {
      const matchesSearch =
        !searchText ||
        clinic.name.toLowerCase().includes(searchText) ||
        clinic.address.toLowerCase().includes(searchText) ||
        clinic.services.some((service) =>
          service.toLowerCase().includes(searchText)
        );

      const matchesLocation =
        location === "All Locations" || clinic.region === location;

      const matchesType = type === "All Types" || clinic.type === type;
      const matchesCost = cost === "All Costs" || clinic.cost === cost;

      return matchesSearch && matchesLocation && matchesType && matchesCost;
    });
  }, [search, location, type, cost]);

  const mapUrl =
    "https://www.openstreetmap.org/export/embed.html?bbox=119.5%2C5.5%2C126.5%2C15.5&layer=mapnik&marker=7.0644%2C125.6087";

  const openBooking = (clinic) => setSelectedClinic(clinic);
  const closeBooking = () => setSelectedClinic(null);

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#EFD8A5]/20 font-['Poppins',_sans-serif] text-[#481706]">

      {/* HERO */}
      <section className="relative w-full overflow-hidden">
        <img
          src={clinicTop}
          alt="Community members at an HIV outreach event"
          className="block h-[210px] w-full object-cover sm:h-[270px] lg:h-[330px]"
        />

        <div className="absolute inset-0 bg-gradient-to-r from-[#481706]/90 via-[#481706]/55 to-[#481706]/10" />

        <div className="absolute inset-0 flex items-center">
          <div className="mx-auto w-full max-w-7xl px-6 sm:px-10 lg:px-16">
            <span className="inline-flex rounded-full border border-[#F7CA60]/50 bg-[#481706]/50 px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#F7CA60] backdrop-blur-sm">
              HIVe Community Services
            </span>

            <h1 className="mt-4 text-3xl font-extrabold leading-tight text-white sm:text-4xl lg:text-5xl">
              Find HIV Services
              <span className="block text-[#F7CA60]">Near You</span>
            </h1>

            <p className="mt-3 max-w-lg text-sm leading-7 text-white/90 sm:text-base">
              Explore healthcare facilities, discover available services,
              and request an appointment with a clinic.
            </p>
          </div>
        </div>
      </section>

      {/* MAIN CONTENT */}
      <main className="mx-auto w-full max-w-7xl px-5 py-12 sm:px-8 lg:px-10">

        {/* INTRO */}
        <section className="mb-9 flex flex-col items-center gap-8 md:flex-row md:justify-between">
          <div className="max-w-2xl">
            <span className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#CA571F]">
              Healthcare Access
            </span>

            <h2 className="mt-3 text-3xl font-extrabold text-[#481706] sm:text-4xl">
              Explore Clinic Locations
            </h2>

            <p className="mt-4 text-sm leading-7 text-[#5F2609]/80 sm:text-base">
              Search for clinics and explore HIV testing, consultation,
              prevention, and treatment services available in different
              locations.
            </p>
          </div>

          
        </section>

        {/* SEARCH AND FILTERS */}
        <section className="rounded-3xl border border-[#E28D26]/30 bg-[#FFF9EE] p-5 shadow-[0_8px_30px_rgba(72,23,6,0.07)] sm:p-7">

          <div className="flex items-center gap-3 rounded-2xl border border-[#CA571F]/35 bg-white px-4 py-3.5 transition focus-within:border-[#B2200F] focus-within:ring-2 focus-within:ring-[#E28D26]/20">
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
            <span className="text-sm font-extrabold text-[#481706]">
              Filter by:
            </span>

            <select
              value={location}
              onChange={(event) => setLocation(event.target.value)}
              className="min-w-[150px] cursor-pointer rounded-full border border-[#CA571F]/35 bg-white px-4 py-2.5 text-sm text-[#5F2609] outline-none focus:border-[#B2200F]"
            >
              {REGIONS.map((region) => (
                <option key={region}>{region}</option>
              ))}
            </select>

            <select
              value={type}
              onChange={(event) => setType(event.target.value)}
              className="min-w-[140px] cursor-pointer rounded-full border border-[#CA571F]/35 bg-white px-4 py-2.5 text-sm text-[#5F2609] outline-none focus:border-[#B2200F]"
            >
              {TYPES.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>

            <select
              value={cost}
              onChange={(event) => setCost(event.target.value)}
              className="min-w-[125px] cursor-pointer rounded-full border border-[#CA571F]/35 bg-white px-4 py-2.5 text-sm text-[#5F2609] outline-none focus:border-[#B2200F]"
            >
              {COSTS.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => {
                setSearch("");
                setLocation("All Locations");
                setType("All Types");
                setCost("All Costs");
              }}
              className="rounded-full px-3 py-2 text-xs font-extrabold text-[#B2200F] transition hover:bg-[#F7CA60]/40"
            >
              Clear Filters
            </button>
          </div>
        </section>

        {/* RESULTS */}
        <section className="mt-10">

          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#CA571F]">
                Directory
              </span>

              <h3 className="mt-2 text-2xl font-extrabold text-[#481706]">
                Available Clinics
              </h3>

              <p className="mt-1 text-sm text-[#5F2609]/70">
                {filteredClinics.length} demo clinic
                {filteredClinics.length !== 1 ? "s" : ""} found
              </p>
            </div>

            <div className="flex rounded-full border border-[#CA571F]/30 bg-[#FFF9EE] p-1">
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={`rounded-full px-5 py-2 text-sm font-bold transition ${
                  viewMode === "list"
                    ? "bg-[#B2200F] text-white shadow-sm"
                    : "text-[#5F2609] hover:bg-[#F7CA60]/40"
                }`}
              >
                List View
              </button>

              <button
                type="button"
                onClick={() => setViewMode("map")}
                className={`flex items-center gap-2 rounded-full px-5 py-2 text-sm font-bold transition ${
                  viewMode === "map"
                    ? "bg-[#B2200F] text-white shadow-sm"
                    : "text-[#5F2609] hover:bg-[#F7CA60]/40"
                }`}
              >
                <PinIcon className="h-4 w-4" />
                Map View
              </button>
            </div>
          </div>

          {viewMode === "list" && (
            <>
              {filteredClinics.length > 0 ? (
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  {filteredClinics.map((clinic) => (
                    <ClinicCard
                      key={clinic.id}
                      clinic={clinic}
                      onBook={openBooking}
                    />
                  ))}
                </div>
              ) : (
                <div className="rounded-3xl border border-[#E28D26]/30 bg-[#FFF9EE] px-6 py-14 text-center">
                  <PinIcon className="mx-auto h-10 w-10 text-[#CA571F]" />

                  <h3 className="mt-4 text-xl font-extrabold text-[#481706]">
                    No Clinics Found
                  </h3>

                  <p className="mt-2 text-sm text-[#5F2609]/70">
                    Try changing your search or filters.
                  </p>

                  <button
                    type="button"
                    onClick={() => {
                      setSearch("");
                      setLocation("All Locations");
                      setType("All Types");
                      setCost("All Costs");
                    }}
                    className="mt-5 font-bold text-[#B2200F] hover:underline"
                  >
                    Reset Filters
                  </button>
                </div>
              )}
            </>
          )}

          {viewMode === "map" && (
            <div className="overflow-hidden rounded-3xl border border-[#E28D26]/40 bg-[#FFF9EE] p-3 shadow-[0_8px_30px_rgba(72,23,6,0.08)] sm:p-4">
              <div className="mb-3 flex items-center justify-between gap-3 px-1">
                <div className="flex items-center gap-2">
                  <PinIcon className="text-[#B2200F]" />
                  <span className="text-sm font-extrabold text-[#481706]">
                    Map Preview
                  </span>
                </div>

                <span className="rounded-full bg-[#F7CA60]/50 px-3 py-1 text-xs font-bold text-[#5F2609]">
                  Demo map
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
                This is a sample map preview. It does not show verified
                locations for all listed clinics.
              </p>
            </div>
          )}
        </section>

        {/* APPOINTMENT CALLOUT */}
        <section className="relative mt-12 overflow-hidden rounded-3xl bg-[#481706] px-6 py-9 sm:px-10 sm:py-12">
          <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full border-[30px] border-white/[0.05]" />

          <div className="relative z-10 flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-2xl">
              <span className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#F7CA60]">
                Take the next step
              </span>

              <h3 className="mt-3 text-2xl font-extrabold text-white sm:text-3xl">
                Ready to visit a clinic?
              </h3>

              <p className="mt-3 text-sm leading-7 text-[#EFD8A5]/80">
                Choose a clinic from the directory and request your preferred
                appointment schedule.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                if (filteredClinics.length > 0) {
                  openBooking(filteredClinics[0]);
                } else {
                  setViewMode("list");
                }
              }}
              disabled={filteredClinics.length === 0}
              className="inline-flex shrink-0 items-center gap-3 rounded-xl bg-[#F7CA60] px-6 py-3.5 text-sm font-extrabold text-[#481706] shadow-[0_4px_0_#CA571F] transition hover:-translate-y-1 hover:bg-[#EFAD32] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <CalendarIcon />
              Book Appointment Now
              <ArrowIcon />
            </button>
          </div>
        </section>

        {/* DEMO NOTICE */}
        <div className="mt-8 rounded-2xl border border-[#E28D26]/35 bg-[#F7CA60]/20 p-5">
          <p className="text-sm leading-7 text-[#5F2609]">
            <strong className="text-[#481706]">Demo information:</strong>{" "}
            Clinic records are currently hardcoded examples for interface
            testing. Clinic names, addresses, services, and costs have not
            been verified as actual HIVe partner listings. Appointment
            requests are not connected to the backend yet.
          </p>
        </div>

      </main>

      {/* DECORATIVE DIVIDER */}
      <div className="bg-[#EFD8A5] py-4">
        <CircleRow />
      </div>

      {/* FOOTER */}
      <footer className="w-full bg-[#2D1005] text-[#EFD8A5]">
        <div className="mx-auto max-w-7xl px-6 py-14 sm:px-10">

          <div className="grid grid-cols-1 gap-12 lg:grid-cols-4">

            {/* BRAND */}
            <div>
              <div className="flex items-center gap-3">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FFF9EE]">
                  <img
                    src={newLogo}
                    alt="HIVe logo"
                    className="h-11 w-11 object-contain"
                  />
                </div>

                <div>
                  <h3 className="text-2xl font-extrabold text-white">
                    HIVe
                  </h3>
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#F7CA60]">
                    Learn. Understand. Support.
                  </p>
                </div>
              </div>

              <p className="mt-6 max-w-sm text-sm leading-7 text-[#EFD8A5]/70">
                An HIV awareness and behavioral analytics platform powered
                by a mobile game and AI, promoting education without stigma.
              </p>
            </div>

            {/* PLATFORM */}
            <div>
              <h4 className="mb-5 text-sm font-extrabold uppercase tracking-wider text-[#F7CA60]">
                Platform
              </h4>

              <ul className="space-y-3 text-sm text-[#EFD8A5]/75">
                <li>
                  <Link to="/" className="transition hover:text-white">
                    Home
                  </Link>
                </li>
                <li>
                  <Link to="/community" className="transition hover:text-white">
                    Community
                  </Link>
                </li>
                <li>
                  <Link to="/play" className="transition hover:text-white">
                    Play Game
                  </Link>
                </li>
                <li>
                  <Link to="/learn" className="transition hover:text-white">
                    Learn HIV
                  </Link>
                </li>
                <li>
                  <Link to="/clinics" className="transition hover:text-white">
                    Clinic Directory
                  </Link>
                </li>
              </ul>
            </div>

            {/* RESOURCES */}
            <div>
              <h4 className="mb-5 text-sm font-extrabold uppercase tracking-wider text-[#F7CA60]">
                Resources
              </h4>

              <ul className="space-y-3 text-sm text-[#EFD8A5]/50">
                <li>FAQ</li>
                <li>Data Transparency</li>
                <li>Accessibility</li>
              </ul>
            </div>

            {/* LEGAL */}
            <div>
              <h4 className="mb-5 text-sm font-extrabold uppercase tracking-wider text-[#F7CA60]">
                Legal
              </h4>

              <ul className="space-y-3 text-sm text-[#EFD8A5]/50">
                <li>Privacy Policy</li>
                <li>Terms of Service</li>
                <li>Contact</li>
              </ul>
            </div>

          </div>

          <div className="mt-14 flex flex-col gap-3 border-t border-[#EFD8A5]/15 pt-6 text-xs text-[#EFD8A5]/50 sm:flex-row sm:items-center sm:justify-between">
            <p>© 2026 HIVe. All rights reserved.</p>

            <p className="font-semibold tracking-wide text-[#F7CA60]/70">
              Education • Awareness • Prevention
            </p>
          </div>
        </div>
      </footer>

      {/* APPOINTMENT MODAL */}
      <AppointmentModal
        clinic={selectedClinic}
        onClose={closeBooking}
      />

    </div>
  );
}

export default CommunityClinicDirectory;
