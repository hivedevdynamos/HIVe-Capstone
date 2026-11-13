import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Link } from "react-router-dom";
import { API_BASE, getCookie } from "../../UserContext";

import clinicTop from "../../assets/clinicTop.png";
import logoBg from "../../assets/new_logo.png";

/*
  HIVe PALETTE
  #481706 dark maroon brown   #5F2609 deep reddish brown
  #B2200F crimson red         #CA571F burnt orange
  #E28D26 amber orange        #EFAD32 golden yellow
  #F7CA60 soft pastel yellow  #EFD8A5 light cream

  GAME FONTS (same as PublicHome + navbar)
  Lilita One -> headings (class f-head)   Fredoka -> body (class f-body)

  ONE PAGE FOR BOTH:
    <PublicClinicDirectory />              -> public visitors (no login)
    <PublicClinicDirectory isCommunity />  -> signed-in Community members
  Everything is identical except the booking endpoint and a few labels.
*/

const FONT_IMPORT =
  "@import url('https://fonts.googleapis.com/css2?family=Fredoka:wght@400;500;600;700&family=Lilita+One&display=swap');";

const PAGE_CSS = `
.f-head{font-family:'Lilita One','Fredoka',cursive;letter-spacing:.02em}
.f-body{font-family:'Fredoka',system-ui,sans-serif}

/* scroll reveal: animates IN when visible and OUT when it leaves */
.reveal{opacity:0;transition:opacity .7s ease,transform .7s cubic-bezier(.22,1,.36,1)}
.reveal-up{transform:translateY(48px)}
.reveal-left{transform:translateX(-64px)}
.reveal-right{transform:translateX(64px)}
.reveal-zoom{transform:scale(.88)}
.reveal.is-in{opacity:1;transform:none}

@keyframes hive-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-14px)}}
.hive-float{animation:hive-float 4.5s ease-in-out infinite}
@keyframes hive-rise{from{opacity:0;transform:translateY(30px)}to{opacity:1;transform:none}}
.hive-rise{animation:hive-rise .8s both cubic-bezier(.22,1,.36,1)}
@keyframes hive-pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.18)}}
.hive-pulse{animation:hive-pulse 2.4s ease-in-out infinite}
@keyframes hive-pop{from{opacity:0;transform:scale(.92) translateY(16px)}to{opacity:1;transform:none}}
.hive-pop{animation:hive-pop .35s both cubic-bezier(.34,1.56,.64,1)}
@keyframes hive-fade{from{opacity:0}to{opacity:1}}
.hive-fade{animation:hive-fade .25s both ease}
@keyframes hive-shine{0%{background-position:0% 50%}100%{background-position:200% 50%}}
.hive-shine{background-size:200% 100%;animation:hive-shine 6s linear infinite}

@media (prefers-reduced-motion:reduce){
  .reveal{opacity:1;transform:none;transition:none}
  .hive-float,.hive-rise,.hive-pulse,.hive-pop,.hive-fade,.hive-shine{animation:none}
}
`;

/* springy pop in / pop out on hover + press */
const POP =
  "transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:scale-105 active:scale-95";
const POP_SOFT =
  "transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:scale-[1.02] active:scale-[0.99]";

const FIELD =
  "w-full rounded-2xl border-2 border-[#E28D26]/40 bg-white px-4 py-3 text-base font-medium text-[#481706] outline-none transition placeholder:text-[#5F2609]/45 focus:border-[#B2200F] focus:ring-4 focus:ring-[#E28D26]/20 disabled:opacity-60";

const API_BASE_URL = (API_BASE || "").replace(/\/+$/, "");

const DIRECTORY_URL = `${API_BASE_URL}/public_hive/booking-options/`;

// Public visitors book without logging in.
const PUBLIC_BOOKING_URL = `${API_BASE_URL}/public_hive/book-appointment/`;

// Community members use their own database-backed booking endpoint.
const COMMUNITY_BOOKING_URL = `${API_BASE_URL}/public_hive/community-book-appointment/`;

// Retrieve appointment history for the signed-in Community member.
const COMMUNITY_APPOINTMENTS_URL = `${API_BASE_URL}/public_hive/my-appointments/`;

const CEBU_CENTER = [10.3157, 123.8854];

const CEBU_BOUNDS = [
  [9.3, 123.15],
  [11.4, 124.2],
];

const GEO_CACHE_KEY = "hive_clinic_geo_v1";
const PUBLIC_SAVED_KEY = "hive_saved_clinics_public";
const COMMUNITY_SAVED_KEY = "hive_saved_clinics";
const PUBLIC_BOOKINGS_KEY = "hive_public_bookings_v1";
const COMMUNITY_BOOKINGS_KEY = "hive_community_bookings_v1";

const MAX_DAYS_AHEAD = 90;

const WEEK_DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const WEEKDAY_HEADERS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

/* Small badge on each service card (not a filter). */
const CATEGORY_STYLES = {
  testing: { label: "Testing", cls: "bg-[#dbeafe] text-[#1d4ed8]" },
  consultation: { label: "Consultation", cls: "bg-[#ede9fe] text-[#6d28d9]" },
  prevention: { label: "Prevention", cls: "bg-[#fdf0c4] text-[#a15c07]" },
  treatment: { label: "Treatment", cls: "bg-[#d9f5e3] text-[#1b7f46]" },
  other: { label: "Other", cls: "bg-[#e5e7eb] text-[#4b5563]" },
};

const platformLinks = [
  { to: "/", label: "Home" },
  { to: "/public-community", label: "Community" },
  { to: "/play", label: "Play Game" },
  { to: "/learn", label: "Learn HIV" },
  { to: "/clinics", label: "Clinic Directory" },
];

/* ================================================================
   HELPERS
================================================================ */

function getCategoryStyle(category) {
  return (
    CATEGORY_STYLES[String(category || "other").toLowerCase()] ||
    CATEGORY_STYLES.other
  );
}

function toMinutes(value) {
  if (!value) return null;

  const [h, m] = String(value).split(":");
  const hour = Number(h);
  const minute = Number(m || 0);

  if (
    Number.isNaN(hour) ||
    Number.isNaN(minute) ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59
  ) {
    return null;
  }

  return hour * 60 + minute;
}

function formatMinutes(total) {
  const hour = Math.floor(total / 60);
  const minute = String(total % 60).padStart(2, "0");
  const suffix = hour >= 12 ? "PM" : "AM";

  return `${hour % 12 || 12}:${minute} ${suffix}`;
}

const pad = (n) => String(n).padStart(2, "0");

function minutesToTime(total) {
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}

function formatTimeValue(value) {
  const minutes = toMinutes(value);

  return minutes === null ? String(value || "") : formatMinutes(minutes);
}

function toDateInput(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}`;
}

function dateKey(year, month, day) {
  return `${year}-${pad(month + 1)}-${pad(day)}`;
}

// "YYYY-MM-DD" -> local Date (no timezone shifting).
function parseDateInput(value) {
  const [y, m, d] = String(value).split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function dayNameOf(date) {
  return WEEK_DAYS[(date.getDay() + 6) % 7];
}

function formatLongDate(value) {
  try {
    return parseDateInput(value).toLocaleDateString("en-PH", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  } catch {
    return value;
  }
}

function addDays(date, days) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function getErrorMessage(result, fallback) {
  if (!result || typeof result !== "object") return fallback;

  if (result.message) return result.message;
  if (result.detail) return result.detail;
  if (result.error) return result.error;

  const text = Object.entries(result)
    .map(([field, errors]) => {
      const value = Array.isArray(errors) ? errors.join(" ") : String(errors);
      return `${field}: ${value}`;
    })
    .join(" ");

  return text || fallback;
}

function readJson(key, fallback) {
  try {
    const value = JSON.parse(window.localStorage.getItem(key));
    return value ?? fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore unavailable browser storage.
  }
}

function isClinicApproved(raw) {
  const status = String(raw?.clinic_status ?? "").toLowerCase();

  return !status || ["active", "approved", "verified"].includes(status);
}

function isServiceApproved(raw) {
  const status = String(raw?.service_status ?? raw?.status ?? "").toLowerCase();

  return !status || status === "approved";
}

// Accepts "Monday", "mon", "MON" and returns "Monday".
function normalizeDay(value) {
  const key = String(value || "").trim().slice(0, 3).toLowerCase();

  return (
    WEEK_DAYS.find((day) => day.slice(0, 3).toLowerCase() === key) ||
    String(value || "")
  );
}

const DAY_LABELS = {
  mon: "Monday",
  tue: "Tuesday",
  wed: "Wednesday",
  thu: "Thursday",
  fri: "Friday",
  sat: "Saturday",
  sun: "Sunday",
};

function normalizeSchedule(slot = {}) {
  const rawDay =
    slot.day_of_week ??
    slot.sched_day_of_week ??
    slot.day ??
    "";

  const dayCode = String(rawDay).slice(0, 3).toLowerCase();

  const deactivatedAt =
    slot.sched_deactivated_at ??
    slot.deactivated_at ??
    null;

  const explicitAvailability =
    slot.available ??
    slot.is_available ??
    slot.is_active;

  return {
    id: slot.schedule_id ?? slot.sched_id ?? slot.id,

    day: normalizeDay(rawDay),

    start: String(
      slot.start_time ?? slot.sched_start_time ?? slot.start ?? ""
    ).slice(0, 5),

    end: String(
      slot.end_time ?? slot.sched_end_time ?? slot.end ?? ""
    ).slice(0, 5),

    duration:
      Number(
        slot.slot_duration ??
        slot.sched_slot_duration ??
        slot.duration
      ) || 30,

    available:
      explicitAvailability !== undefined
        ? Boolean(explicitAvailability)
        : !deactivatedAt,

    breakStart:
      slot.break_start_time ??
      slot.sched_break_start_time ??
      slot.break_start ??
      slot.sched_break_start ??
      null,

    breakEnd:
      slot.break_end_time ??
      slot.sched_break_end_time ??
      slot.break_end ??
      slot.sched_break_end ??
      null,
  };
}

function normalizeClinics(rawClinics) {
  if (!Array.isArray(rawClinics)) return [];

  return rawClinics
    .filter(isClinicApproved)
    .map((raw) => {
      const services = (Array.isArray(raw.services) ? raw.services : [])
        .filter(isServiceApproved)
        .map((service) => ({
          id: service.service_id ?? service.id,
          name: service.title ?? service.service_name ?? "Untitled Service",
          desc: service.description ?? service.service_desc ?? "",
          category: String(
            service.category ?? service.service_category ?? "other"
          ).toLowerCase(),

          schedules: Array.isArray(service.schedules)
            ? service.schedules.map(normalizeSchedule)
            : [],
        }))
        .filter((service) => service.id !== undefined);

      const contact = String(raw.clinic_contact_info ?? "").trim();
      const explicitEmail = String(raw.clinic_email ?? raw.email ?? "").trim();

      return {
        id: raw.clinic_id ?? raw.id,
        name: raw.clinic_name || "Unnamed Clinic",
        desc: raw.clinic_desc || "",
        address: raw.clinic_address || "",
        phone: contact.includes("@") ? "" : contact,
        email: explicitEmail || (contact.includes("@") ? contact : ""),
        services,
      };
    })
    .filter((clinic) => clinic.id !== undefined && clinic.services.length > 0);
}

// e.g. "Mon–Fri 10:00 AM – 7:00 PM"
function summarizeSchedules(schedules = []) {
  const slots = schedules.filter((slot) => slot.available);

  if (slots.length === 0) return "";

  const days = WEEK_DAYS.filter((day) => slots.some((slot) => slot.day === day));
  const indexes = days.map((day) => WEEK_DAYS.indexOf(day));
  const consecutive = indexes.every(
    (value, index) => index === 0 || value === indexes[index - 1] + 1
  );

  const dayText =
    days.length > 2 && consecutive
      ? `${days[0].slice(0, 3)}–${days[days.length - 1].slice(0, 3)}`
      : days.map((day) => day.slice(0, 3)).join(", ");

  const starts = slots
    .map((slot) => toMinutes(slot.start))
    .filter((value) => value !== null);
  const ends = slots
    .map((slot) => toMinutes(slot.end))
    .filter((value) => value !== null);

  if (!starts.length || !ends.length) return dayText;

  return `${dayText} ${formatMinutes(Math.min(...starts))} – ${formatMinutes(
    Math.max(...ends)
  )}`;
}

// Time options for one date, built from one service's schedule.
// Uses each schedule's slot length and skips slots that overlap the break.
function generateSlots(schedules = [], dateString) {
  if (!dateString) return [];

  const date = parseDateInput(dateString);
  if (Number.isNaN(date.getTime())) return [];

  const dayName = dayNameOf(date);
  const now = new Date();
  const isToday = dateString === toDateInput(now);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  const values = new Set();

  schedules
    .filter((slot) => slot.available && slot.day === dayName)
    .forEach((slot) => {
      const start = toMinutes(slot.start);
      const end = toMinutes(slot.end);
      if (start === null || end === null) return;

      const duration = Math.max(1, Number(slot.duration) || 30);
      const b0 = toMinutes(slot.breakStart);
      const b1 = toMinutes(slot.breakEnd);

      for (let minute = start; minute + duration <= end; minute += duration) {
        const inBreak =
          b0 !== null && b1 !== null && minute < b1 && minute + duration > b0;

        if (!inBreak && (!isToday || minute > nowMinutes)) {
          values.add(minute);
        }
      }
    });

  return [...values]
    .sort((a, b) => a - b)
    .map((minute) => ({
      value: minutesToTime(minute),
      label: formatMinutes(minute),
    }));
}

// e.g. "12:00 PM – 1:00 PM · Break time" for the chosen date.
function getBreakNote(schedules = [], dateString) {
  if (!dateString) return "";

  const dayName = dayNameOf(parseDateInput(dateString));

  for (const slot of schedules) {
    if (!slot.available || slot.day !== dayName) continue;

    const b0 = toMinutes(slot.breakStart);
    const b1 = toMinutes(slot.breakEnd);

    if (b0 !== null && b1 !== null) {
      return `${formatMinutes(b0)} – ${formatMinutes(b1)} · Break time`;
    }
  }

  return "";
}

function formatDistance(meters) {
  if (!Number.isFinite(meters)) return "";
  if (meters < 1000) return `${Math.max(10, Math.round(meters / 10) * 10)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

function formatDuration(seconds) {
  if (!Number.isFinite(seconds)) return "";

  const minutes = Math.max(1, Math.round(seconds / 60));

  if (minutes < 60) return `${minutes} min`;

  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

function describeStep(step) {
  const maneuver = step.maneuver || {};
  const dir = maneuver.modifier || "";
  const onRoad = step.name ? ` on ${step.name}` : "";
  const ontoRoad = step.name ? ` onto ${step.name}` : "";

  let text;

  switch (maneuver.type) {
    case "depart":
      text = dir ? `Head ${dir}${onRoad}` : `Start${onRoad}`;
      break;
    case "arrive":
      text = "You have arrived at the clinic";
      break;
    case "turn":
      text = `Turn ${dir}${ontoRoad}`;
      break;
    case "end of road":
      text = `At the end of the road, turn ${dir}${ontoRoad}`;
      break;
    case "roundabout":
    case "rotary":
      text = `Take the roundabout${ontoRoad}`;
      break;
    case "merge":
      text = `Merge${ontoRoad}`;
      break;
    case "fork":
      text = `Keep ${dir || "going"}${ontoRoad}`;
      break;
    default:
      text = `Continue${onRoad}`;
  }

  return { text, distance: step.distance };
}

function googleDirectionsUrl({ origin, destination, address, mode }) {
  const travel = mode === "walking" ? "walking" : "driving";
  const dest = destination
    ? `${destination.lat},${destination.lng}`
    : encodeURIComponent(address || "");

  const from = origin ? `&origin=${origin.lat},${origin.lng}` : "";

  return `https://www.google.com/maps/dir/?api=1&destination=${dest}${from}&travelmode=${travel}`;
}

/* ================================================================
   CEBU LOCATION + GEOCODING
================================================================ */

function inCebu(lat, lng) {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= CEBU_BOUNDS[0][0] &&
    lat <= CEBU_BOUNDS[1][0] &&
    lng >= CEBU_BOUNDS[0][1] &&
    lng <= CEBU_BOUNDS[1][1]
  );
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// One lookup through OpenStreetMap Nominatim, limited to Cebu.
async function geocodeOnce(address) {
  const query = /cebu/i.test(address) ? address : `${address}, Cebu, Philippines`;

  const url =
    "https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=ph" +
    "&bounded=1&viewbox=123.15,11.40,124.20,9.30&q=" +
    encodeURIComponent(query);

  try {
    const response = await fetch(url, {
      headers: { Accept: "application/json" },
    });

    if (!response.ok) return null;

    const data = await response.json();
    if (!Array.isArray(data) || !data[0]) return null;

    const lat = parseFloat(data[0].lat);
    const lng = parseFloat(data[0].lon);

    return inCebu(lat, lng) ? { lat, lng } : null;
  } catch {
    return null;
  }
}

// The Clinic model has no coordinates, so addresses are looked up here.
// If the full address is not found, it retries with the barangay/city part
// ("123 Main St, Labangon, Cebu City" -> "Labangon, Cebu City").
async function geocodeAddress(address) {
  const text = String(address || "").trim();

  if (!text) return null;

  const parts = text
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);

  const variants = [text];

  for (let i = 1; i <= parts.length - 2; i += 1) {
    variants.push(parts.slice(i).join(", "));
  }

  for (let i = 0; i < variants.length; i += 1) {
    const found = await geocodeOnce(variants[i]);

    if (found) return found;

    // Nominatim asks for at most one request per second.
    if (i < variants.length - 1) await sleep(1100);
  }

  return null;
}

function cachedCoordinate(address) {
  const cached = readJson(GEO_CACHE_KEY, {})[address];

  if (cached && inCebu(Number(cached.lat), Number(cached.lng))) {
    return { lat: Number(cached.lat), lng: Number(cached.lng) };
  }

  return null;
}

function saveCachedCoordinate(address, coord) {
  if (!address || !coord) return;

  const cache = readJson(GEO_CACHE_KEY, {});
  cache[address] = coord;
  writeJson(GEO_CACHE_KEY, cache);
}

function useClinicCoordinates(clinics) {
  const [coords, setCoords] = useState({});

  useEffect(() => {
    let cancelled = false;

    const initial = {};
    const pending = [];

    clinics.forEach((clinic) => {
      const cached = cachedCoordinate(clinic.address);

      if (cached) {
        initial[clinic.id] = cached;
      } else {
        pending.push(clinic);
      }
    });

    setCoords(initial);

    async function locateClinics() {
      for (const clinic of pending) {
        if (cancelled) return;

        const found = await geocodeAddress(clinic.address);

        if (cancelled) return;

        if (found) {
          saveCachedCoordinate(clinic.address, found);

          setCoords((previous) => ({ ...previous, [clinic.id]: found }));
        }

        await sleep(1100);
      }
    }

    locateClinics();

    return () => {
      cancelled = true;
    };
  }, [clinics]);

  return coords;
}

/* ================================================================
   ICONS
================================================================ */

const iconProps = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
};

const PinIcon = ({ className = "h-5 w-5" }) => (
  <svg {...iconProps} className={className}>
    <path d="M12 21s-7-6.1-7-11a7 7 0 1 1 14 0c0 4.9-7 11-7 11Z" />
    <circle cx="12" cy="10" r="2.5" />
  </svg>
);

const SearchIcon = () => (
  <svg {...iconProps} className="h-6 w-6 shrink-0">
    <circle cx="11" cy="11" r="7" />
    <path d="m21 21-4.3-4.3" />
  </svg>
);

const PhoneIcon = () => (
  <svg {...iconProps} className="h-4 w-4 shrink-0">
    <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.2a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z" />
  </svg>
);

const MailIcon = () => (
  <svg {...iconProps} className="h-4 w-4 shrink-0">
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <path d="m3 7 9 6 9-6" />
  </svg>
);

const ClockIcon = () => (
  <svg {...iconProps} className="h-4 w-4 shrink-0">
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </svg>
);

const CalendarIcon = ({ className = "h-5 w-5" }) => (
  <svg {...iconProps} className={className}>
    <rect x="3" y="5" width="18" height="16" rx="2" />
    <path d="M16 3v4M8 3v4M3 11h18" />
  </svg>
);

const NavIcon = ({ className = "h-5 w-5" }) => (
  <svg {...iconProps} className={className}>
    <path d="m3 11 18-8-8 18-2-8-8-2Z" />
  </svg>
);

const BookmarkIcon = ({ filled }) => (
  <svg
    {...iconProps}
    className="h-5 w-5"
    fill={filled ? "currentColor" : "none"}
  >
    <path d="M6 3h12v18l-6-4-6 4Z" />
  </svg>
);

const ShareIcon = () => (
  <svg {...iconProps} className="h-5 w-5">
    <circle cx="18" cy="5" r="3" />
    <circle cx="6" cy="12" r="3" />
    <circle cx="18" cy="19" r="3" />
    <path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" />
  </svg>
);

const CloseIcon = () => (
  <svg {...iconProps} className="h-5 w-5" strokeWidth={2}>
    <path d="m18 6-12 12M6 6l12 12" />
  </svg>
);

const ChevronIcon = ({ direction = "right" }) => (
  <svg {...iconProps} className="h-4 w-4" strokeWidth={2.4}>
    <path d={direction === "right" ? "m9 6 6 6-6 6" : "m15 6-6 6 6 6"} />
  </svg>
);

const ListIcon = () => (
  <svg {...iconProps} className="h-4 w-4" strokeWidth={2}>
    <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
  </svg>
);

const CheckIcon = ({ className = "h-12 w-12" }) => (
  <svg {...iconProps} className={className} strokeWidth={2.2}>
    <circle cx="12" cy="12" r="10" />
    <path d="m8 12.5 2.8 2.8L16 9.5" />
  </svg>
);

/* ================================================================
   SHARED UI
================================================================ */

/* Reveal: fades/slides in when scrolled into view and back out when it leaves */
function Reveal({ children, className = "", variant = "up", delay = 0 }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setShown(true);
      return undefined;
    }
    const io = new IntersectionObserver(
      ([entry]) => setShown(entry.isIntersecting),
      { threshold: 0.1 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`reveal reveal-${variant} ${shown ? "is-in" : ""} ${className}`}
      style={{ transitionDelay: shown ? `${delay}ms` : "0ms" }}
    >
      {children}
    </div>
  );
}

/* thick gradient divider between sections */
const Divider = () => (
  <div className="h-2.5 w-full bg-gradient-to-r from-[#481706] via-[#B2200F] to-[#EFAD32]" />
);

/* ================================================================
   MODAL BEHAVIOR
   Only the top-most modal closes on Escape.
================================================================ */

const modalStack = [];

function useModalBehavior(onClose) {
  const idRef = useRef(null);

  if (idRef.current === null) idRef.current = Symbol("modal");

  useEffect(() => {
    const previous = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  useEffect(() => {
    const id = idRef.current;

    modalStack.push(id);

    const handler = (event) => {
      if (event.key === "Escape" && modalStack[modalStack.length - 1] === id) {
        onClose();
      }
    };

    document.addEventListener("keydown", handler);

    return () => {
      document.removeEventListener("keydown", handler);

      const index = modalStack.indexOf(id);
      if (index !== -1) modalStack.splice(index, 1);
    };
  }, [onClose]);
}

/* ================================================================
   LEAFLET MAP (Cebu only)
================================================================ */

let leafletPromise;

function loadLeaflet() {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("No window"));
  }

  if (window.L) return Promise.resolve(window.L);

  if (!leafletPromise) {
    leafletPromise = new Promise((resolve, reject) => {
      if (!document.getElementById("leaflet-css")) {
        const link = document.createElement("link");
        link.id = "leaflet-css";
        link.rel = "stylesheet";
        link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
        document.head.appendChild(link);
      }

      const script = document.createElement("script");
      script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
      script.async = true;
      script.onload = () => resolve(window.L);
      script.onerror = () => {
        leafletPromise = undefined;
        reject(new Error("Map library failed to load"));
      };
      document.body.appendChild(script);
    });
  }

  return leafletPromise;
}

function pinIcon(L, active) {
  const fill = active ? "#481706" : "#B2200F";

  return L.divIcon({
    className: "",
    iconSize: [32, 42],
    iconAnchor: [16, 42],
    html: `<svg width="32" height="42" viewBox="0 0 32 42" xmlns="http://www.w3.org/2000/svg">
      <path d="M16 1C8 1 2 7 2 15c0 10 14 26 14 26s14-16 14-26C30 7 24 1 16 1Z" fill="${fill}" stroke="#fff" stroke-width="2"/>
      <circle cx="16" cy="15" r="5.5" fill="#fff"/>
    </svg>`,
  });
}

function youAreHereIcon(L) {
  return L.divIcon({
    className: "",
    iconSize: [22, 22],
    iconAnchor: [11, 11],
    html: `<div style="width:22px;height:22px;border-radius:9999px;background:#1d4ed8;border:4px solid #fff;box-shadow:0 0 0 6px rgba(29,78,216,.3),0 3px 8px rgba(0,0,0,.4)"></div>`,
  });
}

function CebuMap({
  points,
  selectedId,
  onSelect,
  height = 420,
  single = false,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerRef = useRef(null);
  const onSelectRef = useRef(onSelect);

  const [status, setStatus] = useState("loading");

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  // Create the map once.
  useEffect(() => {
    let cancelled = false;

    loadLeaflet()
      .then((L) => {
        if (cancelled || !containerRef.current || mapRef.current) return;

        const map = L.map(containerRef.current, {
          maxBounds: CEBU_BOUNDS,
          maxBoundsViscosity: 1,
          minZoom: 9,
          maxZoom: 18,
          scrollWheelZoom: !single,
        }).setView(CEBU_CENTER, 10);

        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution:
            '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        }).addTo(map);

        mapRef.current = map;
        layerRef.current = L.layerGroup().addTo(map);

        setStatus("ready");

        setTimeout(() => map.invalidateSize(), 150);
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      });

    return () => {
      cancelled = true;

      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        layerRef.current = null;
      }
    };
  }, [single]);

  // Draw the markers.
  useEffect(() => {
    if (status !== "ready" || !mapRef.current || !layerRef.current) return;

    const L = window.L;
    const map = mapRef.current;
    const layer = layerRef.current;

    layer.clearLayers();

    const latLngs = [];

    points.forEach((point) => {
      if (!inCebu(point.lat, point.lng)) return;

      const marker = L.marker([point.lat, point.lng], {
        icon: pinIcon(L, point.id === selectedId),
        title: point.name,
        keyboard: true,
      });

      // DOM node so clinic names are never parsed as HTML.
      const tip = document.createElement("span");
      tip.textContent = point.name;
      marker.bindTooltip(tip, { direction: "top", offset: [0, -34] });

      marker.on("click", () => onSelectRef.current?.(point.id));
      marker.addTo(layer);

      latLngs.push([point.lat, point.lng]);
    });

    if (latLngs.length === 1) {
      map.setView(latLngs[0], 15);
    } else if (latLngs.length > 1) {
      map.fitBounds(latLngs, { padding: [40, 40], maxZoom: 14 });
    } else {
      map.setView(CEBU_CENTER, 10);
    }
  }, [status, points, selectedId]);

  return (
    <div
      className="relative isolate w-full overflow-hidden rounded-[22px] border-4 border-white bg-[#EFD8A5] shadow-[0_6px_0_rgba(72,23,6,0.25)]"
      style={{ height }}
    >
      <div ref={containerRef} className="absolute inset-0" />

      {status === "loading" && (
        <div className="absolute inset-0 z-[500] flex items-center justify-center bg-[#EFD8A5]/80">
          <p className="f-head text-lg text-[#481706]">Loading map...</p>
        </div>
      )}

      {status === "error" && (
        <div className="absolute inset-0 z-[500] flex items-center justify-center bg-[#FFF9EE] p-6 text-center">
          <p className="max-w-xs text-sm font-medium leading-6 text-[#5F2609]">
            The map could not be loaded. Please check your internet connection
            and try again.
          </p>
        </div>
      )}

      {status === "ready" && points.length === 0 && (
        <div className="pointer-events-none absolute inset-x-4 bottom-4 z-[500] rounded-xl bg-white/95 px-4 py-3 text-center text-xs font-semibold text-[#5F2609] shadow">
          No verified clinic locations are available to show on the map.
        </div>
      )}
    </div>
  );
}

/* ================================================================
   GUIDE MAP (start point -> clinic, with the route drawn on the map)
   Tap anywhere on the map to drop your starting point.
================================================================ */

function GuideMap({ target, start, path, onPick, height = 460 }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerRef = useRef(null);
  const onPickRef = useRef(onPick);

  const [status, setStatus] = useState("loading");

  useEffect(() => {
    onPickRef.current = onPick;
  }, [onPick]);

  // Create the map once.
  useEffect(() => {
    let cancelled = false;

    loadLeaflet()
      .then((L) => {
        if (cancelled || !containerRef.current || mapRef.current) return;

        const map = L.map(containerRef.current, {
          maxBounds: CEBU_BOUNDS,
          maxBoundsViscosity: 1,
          minZoom: 9,
          maxZoom: 18,
        }).setView(CEBU_CENTER, 11);

        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution:
            '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        }).addTo(map);

        map.on("click", (event) => {
          onPickRef.current?.({
            lat: event.latlng.lat,
            lng: event.latlng.lng,
          });
        });

        mapRef.current = map;
        layerRef.current = L.layerGroup().addTo(map);

        setStatus("ready");

        setTimeout(() => map.invalidateSize(), 150);
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      });

    return () => {
      cancelled = true;

      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        layerRef.current = null;
      }
    };
  }, []);

  // Draw the clinic, the starting point and the route.
  useEffect(() => {
    if (status !== "ready" || !mapRef.current || !layerRef.current) return;

    const L = window.L;
    const map = mapRef.current;
    const layer = layerRef.current;

    layer.clearLayers();

    const startOk = start && inCebu(start.lat, start.lng);

    if (path && path.length > 1) {
      // white casing + colored line so the route stands out on any map.
      L.polyline(path, { color: "#ffffff", weight: 10, opacity: 0.9 }).addTo(
        layer
      );
      L.polyline(path, { color: "#B2200F", weight: 6, opacity: 0.95 }).addTo(
        layer
      );
    }

    if (startOk) {
      const youMarker = L.marker([start.lat, start.lng], {
        icon: youAreHereIcon(L),
        title: "You are here",
      });

      const tip = document.createElement("span");
      tip.textContent = start.label || "You are here";
      youMarker.bindTooltip(tip, { direction: "top", offset: [0, -12] });
      youMarker.addTo(layer);
    }

    if (target) {
      const clinicMarker = L.marker([target.lat, target.lng], {
        icon: pinIcon(L, false),
        title: target.name,
      });

      const tip = document.createElement("span");
      tip.textContent = target.name;
      clinicMarker.bindTooltip(tip, {
        direction: "top",
        offset: [0, -34],
        permanent: true,
      });
      clinicMarker.addTo(layer);
    }

    if (path && path.length > 1) {
      map.fitBounds(path, { padding: [50, 50] });
    } else if (startOk && target) {
      map.fitBounds(
        [
          [start.lat, start.lng],
          [target.lat, target.lng],
        ],
        { padding: [60, 60] }
      );
    } else if (target) {
      map.setView([target.lat, target.lng], 15);
    }
  }, [status, target, start, path]);

  return (
    <div
      className="relative isolate w-full overflow-hidden rounded-[22px] border-4 border-white bg-[#EFD8A5] shadow-[0_6px_0_rgba(72,23,6,0.25)]"
      style={{ height }}
    >
      <div ref={containerRef} className="absolute inset-0" />

      {status === "loading" && (
        <div className="absolute inset-0 z-[500] flex items-center justify-center bg-[#EFD8A5]/80">
          <p className="f-head text-lg text-[#481706]">Loading map...</p>
        </div>
      )}

      {status === "error" && (
        <div className="absolute inset-0 z-[500] flex items-center justify-center bg-[#FFF9EE] p-6 text-center">
          <p className="max-w-xs text-sm font-medium leading-6 text-[#5F2609]">
            The map could not be loaded. Please check your internet connection
            and try again.
          </p>
        </div>
      )}

      {status === "ready" && (
        <div className="pointer-events-none absolute left-3 top-3 z-[500] rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold text-[#5F2609] shadow">
          Tap the map to set where you are
        </div>
      )}
    </div>
  );
}

/* ================================================================
   GUIDE MAP MODAL

   Example: you are in Logarta, Cebu City and the clinic is in
   Labangon, Cebu City.
     1. Press "Use my current location", OR type "Logarta", OR tap
        the map where you are.
     2. Pick Ride/Drive or Walk.
     3. The map draws the route to the clinic with turn-by-turn steps.
================================================================ */

function GuideMapModal({ clinic, coord, onClose }) {
  useModalBehavior(onClose);

  const [clinicCoord, setClinicCoord] = useState(coord || null);
  const [findingClinic, setFindingClinic] = useState(!coord);

  const [start, setStart] = useState(null);
  const [mode, setMode] = useState("driving");
  const [route, setRoute] = useState(null);
  const [state, setState] = useState("idle"); // idle | locating | routing | ready | error
  const [message, setMessage] = useState("");
  const [startText, setStartText] = useState("");

  const coordLat = coord?.lat;
  const coordLng = coord?.lng;

  // If the clinic's spot is not known yet, find it from its address.
  useEffect(() => {
    if (coordLat !== undefined && coordLng !== undefined) {
      setClinicCoord({ lat: coordLat, lng: coordLng });
      setFindingClinic(false);
      return undefined;
    }

    let cancelled = false;

    setFindingClinic(true);

    geocodeAddress(clinic.address).then((found) => {
      if (cancelled) return;

      if (found) saveCachedCoordinate(clinic.address, found);

      setClinicCoord(found);
      setFindingClinic(false);
    });

    return () => {
      cancelled = true;
    };
  }, [coordLat, coordLng, clinic.address]);

  const target = useMemo(
    () =>
      clinicCoord
        ? { lat: clinicCoord.lat, lng: clinicCoord.lng, name: clinic.name }
        : null,
    [clinicCoord, clinic.name]
  );

  const locateMe = () => {
    if (!navigator.geolocation) {
      setState("error");
      setMessage(
        "Your browser can't share your location. Type where you are, or tap it on the map."
      );
      return;
    }

    setState("locating");
    setMessage("");

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setStart({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          label: "Your location",
        });
      },
      () => {
        setState("error");
        setMessage(
          "We couldn't get your location. Allow location access, type where you are, or tap it on the map."
        );
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 }
    );
  };

  const useTypedStart = async (event) => {
    event.preventDefault();

    const text = startText.trim();

    if (!text) return;

    setState("locating");
    setMessage("");

    const found = await geocodeAddress(text);

    if (!found) {
      setState("error");
      setMessage(
        "We couldn't find that place in Cebu. Try a barangay or street name like \"Logarta\" or \"Colon Street\", or tap where you are on the map."
      );
      return;
    }

    setStart({ ...found, label: text });
  };

  const pickOnMap = useCallback((point) => {
    setStartText("");
    setStart({ ...point, label: "Spot you tapped" });
  }, []);

  // Ask the routing service for the way from the start point to the clinic.
  useEffect(() => {
    if (!start || !target) return undefined;

    if (!inCebu(start.lat, start.lng)) {
      setRoute(null);
      setState("error");
      setMessage(
        "That starting point is outside Cebu. Type or tap where you'll start from in Cebu, or open Google Maps below."
      );
      return undefined;
    }

    let active = true;
    const controller = new AbortController();

    setState("routing");
    setMessage("");

    const profile = mode === "walking" ? "routed-foot" : "routed-car";
    const url =
      `https://routing.openstreetmap.de/${profile}/route/v1/driving/` +
      `${start.lng},${start.lat};${target.lng},${target.lat}` +
      "?overview=full&geometries=geojson&steps=true";

    fetch(url, { signal: controller.signal })
      .then((response) =>
        response.ok ? response.json() : Promise.reject(new Error("route"))
      )
      .then((data) => {
        if (!active) return;

        const found = data?.routes?.[0];

        if (!found) throw new Error("none");

        setRoute({
          path: found.geometry.coordinates.map(([lng, lat]) => [lat, lng]),
          distance: found.distance,
          duration: found.duration,
          steps: (found.legs?.[0]?.steps || []).map(describeStep),
        });
        setState("ready");
      })
      .catch((error) => {
        if (!active || error.name === "AbortError") return;

        setRoute(null);
        setState("error");
        setMessage(
          "We couldn't draw a route right now. You can open the directions in Google Maps below."
        );
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [start, target, mode]);

  const googleUrl = googleDirectionsUrl({
    origin: start && inCebu(start.lat, start.lng) ? start : null,
    destination: target,
    address: clinic.address,
    mode,
  });

  const busy = state === "locating" || state === "routing";

  return (
    <div
      className="f-body hive-fade fixed inset-0 z-[120] flex items-center justify-center overflow-y-auto bg-[#2D1005]/80 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="guide-modal-title"
        className="hive-pop my-auto flex max-h-[94vh] w-full max-w-7xl flex-col overflow-hidden rounded-[28px] border-4 border-white bg-[#FFF9EE] shadow-[0_14px_0_rgba(72,23,6,0.4)]"
      >
        <div className="flex items-start justify-between gap-4 bg-gradient-to-r from-[#481706] via-[#5F2609] to-[#B2200F] px-5 py-5 text-white sm:px-8">
          <div className="min-w-0">
            <span className="f-head inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#F7CA60] to-[#EFAD32] px-4 py-1 text-sm uppercase tracking-wide text-[#481706]">
              <NavIcon className="h-4 w-4" />
              Guide Map
            </span>

            <h2
              id="guide-modal-title"
              className="f-head mt-3 break-words text-3xl sm:text-4xl"
            >
              Way to {clinic.name}
            </h2>

            <p className="mt-2 flex items-start gap-2 text-sm font-medium text-[#EFD8A5]/90">
              <PinIcon className="mt-0.5 h-4 w-4 shrink-0" />
              <span className="break-words">
                {clinic.address || "Address not provided"}
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close guide map"
            className={`shrink-0 rounded-full bg-white/10 p-2 hover:bg-white/25 ${POP}`}
          >
            <CloseIcon />
          </button>
        </div>

        <div className="grid flex-1 gap-6 overflow-y-auto p-5 sm:p-8 lg:grid-cols-[0.8fr_1.2fr]">
          {/* MAP */}
          <div className="min-w-0 lg:order-2">
            {findingClinic ? (
              <div className="flex h-[320px] flex-col items-center justify-center gap-3 rounded-[22px] bg-[#EFD8A5]/60 p-6 text-center">
                <span className="h-9 w-9 animate-spin rounded-full border-4 border-[#EFD8A5] border-t-[#B2200F]" />
                <p className="max-w-sm text-base font-semibold text-[#5F2609]">
                  Finding the clinic on the map...
                </p>
              </div>
            ) : target ? (
              <GuideMap
                target={target}
                start={start}
                path={route?.path}
                onPick={pickOnMap}
                height={500}
              />
            ) : (
              <div className="flex h-[320px] flex-col items-center justify-center gap-3 rounded-[22px] bg-[#EFD8A5]/60 p-6 text-center">
                <PinIcon className="h-10 w-10 text-[#B2200F]" />
                <p className="max-w-sm text-base font-semibold text-[#5F2609]">
                  We couldn't verify this clinic's exact spot on the map. Open
                  its address in Google Maps instead.
                </p>
              </div>
            )}
          </div>

          {/* CONTROLS + STEPS */}
          <div className="min-w-0 space-y-5 lg:order-1">
            <div className="rounded-[22px] border-2 border-[#E28D26]/30 bg-white p-4 shadow-[0_4px_0_rgba(72,23,6,0.12)]">
              <p className="f-head text-xl text-[#481706]">1. Where are you?</p>

              <button
                type="button"
                onClick={locateMe}
                disabled={busy || !target}
                className={`f-head mt-3 flex w-full items-center justify-center gap-2 rounded-full border-2 border-white bg-gradient-to-b from-[#CA571F] to-[#B2200F] px-5 py-3 text-lg text-white shadow-[0_5px_0_rgba(72,23,6,0.4)] disabled:opacity-50 ${POP}`}
              >
                <NavIcon className="h-5 w-5" />
                Use my current location
              </button>

              <p className="my-3 text-center text-sm font-semibold text-[#5F2609]/60">
                or type the place you're in
              </p>

              <form onSubmit={useTypedStart} className="flex gap-2">
                <input
                  type="text"
                  value={startText}
                  onChange={(event) => setStartText(event.target.value)}
                  placeholder="e.g. Logarta, Cebu City"
                  aria-label="Your starting place in Cebu"
                  className={FIELD}
                />

                <button
                  type="submit"
                  disabled={busy || !target || !startText.trim()}
                  className={`f-head shrink-0 rounded-full border-2 border-white bg-gradient-to-b from-[#EFAD32] to-[#CA571F] px-5 text-lg text-white shadow-[0_4px_0_rgba(72,23,6,0.35)] disabled:opacity-50 ${POP}`}
                >
                  Go
                </button>
              </form>

              <p className="mt-3 text-center text-xs font-semibold text-[#5F2609]/60">
                Not sure of the name? Tap your spot on the map.
              </p>
            </div>

            <div className="rounded-[22px] border-2 border-[#E28D26]/30 bg-white p-4 shadow-[0_4px_0_rgba(72,23,6,0.12)]">
              <p className="f-head text-xl text-[#481706]">2. How will you go?</p>

              <div className="mt-3 flex gap-2">
                {[
                  { key: "driving", label: "Ride / Drive" },
                  { key: "walking", label: "Walk" },
                ].map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setMode(item.key)}
                    aria-pressed={mode === item.key}
                    className={`f-head flex-1 rounded-full border-2 px-4 py-2 text-lg transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:scale-105 active:scale-95 ${
                      mode === item.key
                        ? "border-white bg-gradient-to-b from-[#CA571F] to-[#B2200F] text-white shadow-[0_4px_0_rgba(72,23,6,0.35)]"
                        : "border-[#EFAD32] bg-white text-[#5F2609]"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* STATUS */}
            <div role="status" aria-live="polite">
              {state === "idle" && (
                <p className="rounded-2xl bg-[#F7CA60]/50 px-4 py-3 text-sm font-semibold text-[#5F2609]">
                  Choose where you are and the map will draw the way to the
                  clinic.
                </p>
              )}

              {state === "locating" && (
                <p className="rounded-2xl bg-[#F7CA60]/50 px-4 py-3 text-sm font-semibold text-[#5F2609]">
                  Finding your starting point...
                </p>
              )}

              {state === "routing" && (
                <p className="rounded-2xl bg-[#F7CA60]/50 px-4 py-3 text-sm font-semibold text-[#5F2609]">
                  Drawing the way to the clinic...
                </p>
              )}

              {state === "error" && message && (
                <p className="rounded-2xl border-2 border-[#B2200F]/40 bg-white px-4 py-3 text-sm font-semibold text-[#B2200F]">
                  {message}
                </p>
              )}
            </div>

            {route && state === "ready" && (
              <div className="hive-pop rounded-[22px] border-2 border-[#E28D26]/30 bg-gradient-to-b from-white to-[#FFF4D6] p-4 shadow-[0_4px_0_rgba(72,23,6,0.12)]">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="f-head rounded-full bg-gradient-to-r from-[#B2200F] to-[#CA571F] px-4 py-1.5 text-xl text-white">
                    {formatDistance(route.distance)}
                  </span>
                  <span className="f-head rounded-full bg-gradient-to-r from-[#EFAD32] to-[#E28D26] px-4 py-1.5 text-xl text-[#481706]">
                    {formatDuration(route.duration)}
                  </span>
                  <span className="text-sm font-semibold text-[#5F2609]/80">
                    from {start?.label || "your location"}
                  </span>
                </div>

                {route.steps.length > 0 && (
                  <ol className="mt-4 max-h-64 space-y-2 overflow-y-auto pr-1">
                    {route.steps.map((step, index) => (
                      <li
                        key={index}
                        className="flex items-start gap-3 rounded-xl bg-white/80 px-3 py-2 text-sm font-medium text-[#5F2609]"
                      >
                        <span className="f-head flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#EFAD32] to-[#CA571F] text-xs text-white">
                          {index + 1}
                        </span>
                        <span className="min-w-0 flex-1 break-words">
                          {step.text}
                        </span>
                        {step.distance > 0 && (
                          <span className="shrink-0 text-xs font-bold text-[#B2200F]">
                            {formatDistance(step.distance)}
                          </span>
                        )}
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            )}

            <a
              href={googleUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 text-base font-bold text-[#B2200F] hover:underline"
            >
              <NavIcon className="h-4 w-4" />
              Open in Google Maps
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}

/* ================================================================
   BOOKING MODAL

   Calendar + services + time panel on the left, confirm form and
   clinic map on the right.

   Public visitors   : name + phone + email, no login.
   Community members : email + name + contact number, signed in.
   Everyone gives an email address; the confirmation is sent to it.
================================================================ */

function BookingModal({
  clinic,
  service,
  coord,
  existing,
  isCommunity,
  onClose,
  onBooked,
  onGuide,
}) {
  useModalBehavior(onClose);

  const now = useMemo(() => new Date(), []);
  const minDate = toDateInput(isCommunity ? now : addDays(now, 1));
  const maxDate = toDateInput(addDays(now, MAX_DAYS_AHEAD));

  const minStart = parseDateInput(minDate);
  const maxStart = parseDateInput(maxDate);
  const minIndex = minStart.getFullYear() * 12 + minStart.getMonth();
  const maxIndex = maxStart.getFullYear() * 12 + maxStart.getMonth();

  const [serviceId, setServiceId] = useState(service.id);
  const [view, setView] = useState({
    y: minStart.getFullYear(),
    m: minStart.getMonth(),
  });
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");

  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [notes, setNotes] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(null);

  const selectedService =
    clinic.services.find((item) => item.id === serviceId) || service;

  const style = getCategoryStyle(selectedService.category);
  const openHours = summarizeSchedules(selectedService.schedules);

  const slots = useMemo(
    () => generateSlots(selectedService.schedules, date),
    [selectedService, date]
  );

  const breakNote = useMemo(
    () => getBreakNote(selectedService.schedules, date),
    [selectedService, date]
  );

  /* ---- calendar ---- */

  const daysInMonth = new Date(view.y, view.m + 1, 0).getDate();
  const firstWeekday = new Date(view.y, view.m, 1).getDay();

  const enabledDays = useMemo(() => {
    const set = new Set();

    for (let day = 1; day <= daysInMonth; day += 1) {
      const key = dateKey(view.y, view.m, day);

      if (
        key >= minDate &&
        key <= maxDate &&
        generateSlots(selectedService.schedules, key).length > 0
      ) {
        set.add(day);
      }
    }

    return set;
  }, [view, daysInMonth, minDate, maxDate, selectedService]);

  const canGoPrev = view.y * 12 + view.m > minIndex;
  const canGoNext = view.y * 12 + view.m < maxIndex;

  const shiftMonth = (step) => {
    setView((previous) => {
      const index = previous.y * 12 + previous.m + step;
      return { y: Math.floor(index / 12), m: index % 12 };
    });
  };

  const calendarCells = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const chooseService = (item) => {
    setServiceId(item.id);
    setError("");
    setTime("");

    // Keep the date only if the new service is offered that day.
    if (date && generateSlots(item.schedules, date).length === 0) {
      setDate("");
    }
  };

  const mapPoints = useMemo(
    () =>
      coord
        ? [{ id: clinic.id, name: clinic.name, lat: coord.lat, lng: coord.lng }]
        : [],
    [clinic, coord]
  );

  const hasSchedule = selectedService.schedules.some((slot) => slot.available);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (submitting) return;

    setError("");

    const cleanName = name.trim();
    const cleanContact = contact.trim();
    const cleanEmail = email.trim();

    // Everyone must give a valid email: the confirmation is sent to it.
    const emailOk = /^\S+@\S+\.\S+$/.test(cleanEmail);

    if (!emailOk) {
      setError("Please enter a valid email address.");
      return;
    }

    if (isCommunity) {
      if (!cleanName || !cleanContact) {
        setError("Please enter your name and contact number.");
        return;
      }
    } else {
      if (cleanName.length < 2) {
        setError("Please enter your name or a nickname.");
        return;
      }

      if (cleanContact.replace(/\D/g, "").length < 7) {
        setError("Please enter a valid phone number.");
        return;
      }
    }

    if (!date || !time) {
      setError("Please choose a date and an available time.");
      return;
    }

    if (!selectedService.id || !clinic.id) {
      setError(
        "The selected clinic or service is invalid. Please refresh the directory."
      );
      return;
    }

    const duplicate = existing.some(
      (item) =>
        String(item.clinicId) === String(clinic.id) &&
        String(item.serviceId) === String(selectedService.id) &&
        item.date === date &&
        item.time === time
    );

    if (duplicate) {
      setError("You already booked this service for that date and time.");
      return;
    }

    setSubmitting(true);

    try {
      const headers = {
        Accept: "application/json",
        "Content-Type": "application/json",
      };

      if (isCommunity) headers["X-CSRFToken"] = getCookie("csrftoken") || "";

      const body = isCommunity
        ? {
            clinic_id: clinic.id,
            service_id: selectedService.id,
            appointment_date: date,
            appointment_time: time,
            patient_name: cleanName,
            patient_email: cleanEmail,
            email: cleanEmail,
            contact_number: cleanContact,
            message: notes.trim(),
          }
        : {
            clinic_id: clinic.id,
            service_id: selectedService.id,
            appointment_date: date,
            appointment_time: time,
            patient_name: cleanName,
            patient_email: cleanEmail,
            email: cleanEmail,
            contact: cleanContact,
            notes: notes.trim(),
          };

      const response = await fetch(
        isCommunity ? COMMUNITY_BOOKING_URL : PUBLIC_BOOKING_URL,
        {
          method: "POST",
          credentials: "include",
          headers,
          body: JSON.stringify(body),
        }
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok || result.success === false) {
        if (isCommunity && (response.status === 401 || response.status === 403)) {
          throw new Error(
            result.detail ||
              result.message ||
              "Please sign in to your Community account before booking an appointment."
          );
        }

        if (response.status === 404) {
          throw new Error(
            "The appointment endpoint could not be found. Please check the backend URL."
          );
        }

        throw new Error(
          getErrorMessage(
            result,
            "We couldn't send your appointment. Please try again."
          )
        );
      }

      const booking = {
        ref:
          result.reference ??
          result.appointment_id ??
          result.id ??
          `HIV-${Date.now().toString(36).toUpperCase()}`,
        clinicId: clinic.id,
        clinicName: clinic.name,
        address: clinic.address,
        serviceId: selectedService.id,
        serviceName: selectedService.name,
        date,
        time,
        name: cleanName,
        contact: isCommunity ? cleanEmail : cleanContact,
        email: cleanEmail,
        status: result.status || "pending",
        createdAt: new Date().toISOString(),
      };

      onBooked(booking);
      setDone(booking);
    } catch (err) {
      setError(
        err.message || "Unable to connect to the server. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const labelCls = "f-head mb-1 block text-lg text-[#481706]";

  return (
    <div
      className="f-body hive-fade fixed inset-0 z-[110] flex items-center justify-center overflow-y-auto bg-[#2D1005]/80 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !submitting) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-modal-title"
        className="hive-pop my-auto flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-[28px] border-4 border-white bg-[#FFF9EE] shadow-[0_14px_0_rgba(72,23,6,0.4)]"
      >
        <div className="flex items-start justify-between gap-4 bg-gradient-to-r from-[#481706] via-[#5F2609] to-[#B2200F] px-5 py-5 text-white sm:px-8">
          <div className="min-w-0">
            <span className="f-head inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#F7CA60] to-[#EFAD32] px-4 py-1 text-sm uppercase tracking-wide text-[#481706]">
              <CalendarIcon className="h-4 w-4" />
              Book an appointment
            </span>

            <h2
              id="booking-modal-title"
              className="f-head mt-3 break-words text-3xl sm:text-4xl"
            >
              {clinic.name}
            </h2>

            <p className="mt-2 flex items-start gap-2 text-sm font-medium text-[#EFD8A5]/90">
              <PinIcon className="mt-0.5 h-4 w-4 shrink-0" />
              <span className="break-words">
                {clinic.address || "Address not provided"}
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close booking"
            className={`shrink-0 rounded-full bg-white/10 p-2 hover:bg-white/25 disabled:opacity-50 ${POP}`}
          >
            <CloseIcon />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {done ? (
            <div className="p-5 text-center sm:p-10">
              <CheckIcon className="hive-pop mx-auto h-16 w-16 text-[#1b7f46]" />

              <h3 className="f-head mt-3 text-3xl text-[#481706]">
                Appointment sent!
              </h3>

              <p className="mx-auto mt-2 max-w-md text-base font-medium text-[#5F2609]/85">
                {isCommunity
                  ? "Your request was submitted. Please wait for the clinic to confirm it."
                  : "No account needed. Keep your reference number and show up at the clinic on your chosen date."}
              </p>

              <div className="mx-auto mt-5 max-w-md rounded-[22px] border-2 border-[#E28D26]/30 bg-white p-4 text-left shadow-[0_4px_0_rgba(72,23,6,0.12)]">
                <p className="text-xs font-bold uppercase tracking-wider text-[#CA571F]">
                  Reference
                </p>
                <p className="f-head break-all text-2xl text-[#B2200F]">
                  {done.ref}
                </p>

                <ul className="mt-4 space-y-2 text-base font-medium text-[#5F2609]">
                  <li className="flex items-start gap-2">
                    <PinIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#CA571F]" />
                    {done.serviceName} · {done.clinicName}
                  </li>
                  <li className="flex items-start gap-2">
                    <CalendarIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#CA571F]" />
                    {formatLongDate(done.date)}
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5">
                      <ClockIcon />
                    </span>
                    {formatTimeValue(done.time)}
                  </li>
                  {done.email && (
                    <li className="flex items-start gap-2">
                      <span className="mt-0.5 text-[#CA571F]">
                        <MailIcon />
                      </span>
                      <span className="break-all">
                        Confirmation sent to {done.email}
                      </span>
                    </li>
                  )}
                </ul>
              </div>

              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => onGuide(clinic)}
                  className={`f-head flex items-center gap-2 rounded-full border-2 border-white bg-gradient-to-b from-[#CA571F] to-[#B2200F] px-7 py-3 text-lg text-white shadow-[0_5px_0_rgba(72,23,6,0.4)] ${POP}`}
                >
                  <NavIcon className="h-5 w-5" />
                  Guide me to the clinic
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  className={`f-head rounded-full border-2 border-[#481706] bg-white px-7 py-3 text-lg text-[#481706] shadow-[0_5px_0_rgba(72,23,6,0.2)] hover:bg-[#481706] hover:text-white ${POP}`}
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              noValidate
              className="grid gap-6 p-5 sm:p-8 lg:grid-cols-[1.05fr_1fr]"
            >
              {/* ============ LEFT: CALENDAR / SERVICES / TIMES ============ */}
              <div className="min-w-0 space-y-5">
                {/* CALENDAR */}
                <div className="rounded-[22px] border-2 border-[#E28D26]/30 bg-white p-4 shadow-[0_4px_0_rgba(72,23,6,0.12)]">
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => shiftMonth(-1)}
                      disabled={!canGoPrev}
                      aria-label="Previous month"
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F7CA60]/50 text-[#481706] transition hover:bg-[#F7CA60] disabled:opacity-30"
                    >
                      <ChevronIcon direction="left" />
                    </button>

                    <p className="f-head text-2xl text-[#B2200F]">
                      {MONTH_NAMES[view.m]} {view.y}
                    </p>

                    <button
                      type="button"
                      onClick={() => shiftMonth(1)}
                      disabled={!canGoNext}
                      aria-label="Next month"
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F7CA60]/50 text-[#481706] transition hover:bg-[#F7CA60] disabled:opacity-30"
                    >
                      <ChevronIcon direction="right" />
                    </button>
                  </div>

                  <div className="mt-3 grid grid-cols-7 text-center text-xs font-bold text-[#CA571F]">
                    {WEEKDAY_HEADERS.map((label) => (
                      <span key={label} className="py-1">
                        {label}
                      </span>
                    ))}
                  </div>

                  <div className="mt-1 grid grid-cols-7 gap-y-1 text-center">
                    {calendarCells.map((day, index) => {
                      if (day === null) {
                        return <span key={`blank-${index}`} />;
                      }

                      const key = dateKey(view.y, view.m, day);
                      const enabled = enabledDays.has(day);
                      const selected = key === date;

                      return (
                        <button
                          key={key}
                          type="button"
                          disabled={!enabled}
                          aria-pressed={selected}
                          aria-label={`${MONTH_NAMES[view.m]} ${day}, ${view.y}`}
                          onClick={() => {
                            setDate(key);
                            setTime("");
                            setError("");
                          }}
                          className={`mx-auto flex h-10 w-10 items-center justify-center rounded-full text-base font-semibold transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                            selected
                              ? "scale-110 bg-gradient-to-b from-[#CA571F] to-[#B2200F] text-white shadow-[0_3px_0_rgba(72,23,6,0.35)]"
                              : enabled
                              ? "text-[#481706] hover:scale-110 hover:bg-[#F7CA60]/60"
                              : "cursor-not-allowed text-[#481706]/20"
                          }`}
                        >
                          {day}
                        </button>
                      );
                    })}
                  </div>

                  <p className="mt-3 text-xs font-semibold text-[#5F2609]/70">
                    Only days the clinic offers this service can be picked.
                  </p>
                </div>

                {/* SERVICES */}
                <div>
                  <p className="f-head mb-2 text-xl text-[#481706]">Service</p>

                  <div className="flex flex-wrap gap-2">
                    {clinic.services.map((item) => {
                      const bookable = item.schedules.some(
                        (slot) => slot.available
                      );
                      const active = item.id === selectedService.id;

                      return (
                        <button
                          key={item.id}
                          type="button"
                          disabled={!bookable}
                          aria-pressed={active}
                          onClick={() => chooseService(item)}
                          className={`rounded-full border-2 px-4 py-2 text-sm font-bold transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 ${
                            active
                              ? "border-white bg-gradient-to-b from-[#CA571F] to-[#B2200F] text-white shadow-[0_4px_0_rgba(72,23,6,0.35)]"
                              : "border-[#EFAD32] bg-white text-[#5F2609]"
                          }`}
                        >
                          {item.name}
                        </button>
                      );
                    })}
                  </div>

                  <p className="mt-3 flex flex-wrap items-center gap-3 text-sm font-semibold text-[#5F2609]">
                    <span
                      className={`rounded-full border-2 border-white px-3 py-0.5 text-xs font-bold shadow-sm ${style.cls}`}
                    >
                      {style.label}
                    </span>
                    <span className="flex items-center gap-2">
                      <ClockIcon />
                      {openHours || "No operating schedule available"}
                    </span>
                  </p>
                </div>

                {/* TIMES */}
                <div className="rounded-[22px] border-2 border-white bg-gradient-to-br from-[#F7CA60] via-[#EFAD32] to-[#E28D26] p-4 shadow-[0_6px_0_rgba(72,23,6,0.3)]">
                  <p className="f-head mb-3 flex items-center gap-2 text-xl text-[#481706]">
                    <ClockIcon />
                    Time schedule
                  </p>

                  {!date ? (
                    <p className="py-5 text-center text-base font-semibold text-[#481706]">
                      Pick a date to see the available times.
                    </p>
                  ) : slots.length === 0 ? (
                    <p className="py-5 text-center text-base font-semibold text-[#481706]">
                      No available times on this date. This service is offered
                      on {openHours || "no days yet"}.
                    </p>
                  ) : (
                    <div
                      className="grid grid-cols-2 gap-2.5 sm:grid-cols-4"
                      role="group"
                      aria-label="Available times"
                    >
                      {slots.map((slot) => (
                        <button
                          key={slot.value}
                          type="button"
                          aria-pressed={time === slot.value}
                          disabled={submitting}
                          onClick={() => {
                            setTime(slot.value);
                            setError("");
                          }}
                          className={`rounded-full border-2 px-2 py-2.5 text-sm font-bold transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:scale-105 active:scale-95 ${
                            time === slot.value
                              ? "border-white bg-gradient-to-b from-[#CA571F] to-[#B2200F] text-white shadow-[0_3px_0_rgba(72,23,6,0.4)]"
                              : "border-white/70 bg-white text-[#5F2609]"
                          }`}
                        >
                          {slot.label}
                        </button>
                      ))}
                    </div>
                  )}

                  {breakNote && (
                    <p className="mt-3 text-xs font-bold uppercase tracking-wide text-[#481706]">
                      {breakNote}
                    </p>
                  )}
                </div>
              </div>

              {/* ============ RIGHT: CONFIRM YOUR BOOKING ============ */}
              <div className="min-w-0">
                <h3 className="f-head text-3xl text-[#B2200F]">
                  Confirm Your Booking
                </h3>

                {!isCommunity && (
                  <p className="mt-3 rounded-2xl bg-[#F7CA60]/50 px-4 py-3 text-sm font-semibold text-[#5F2609]">
                    No account or login needed. You can use a nickname — we
                    only ask for a way for the clinic to reach you.
                  </p>
                )}

                {!hasSchedule && (
                  <p className="mt-3 rounded-2xl border-2 border-[#B2200F]/40 bg-white px-4 py-3 text-sm font-semibold text-[#B2200F]">
                    This service has no schedule yet, so it can't be booked
                    online. Please contact the clinic directly.
                  </p>
                )}

                <div className="mt-4 space-y-4">
                  {/* EMAIL (public + community) */}
                  <label className="block">
                    <span className={labelCls}>Email</span>
                    <input
                      type="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      placeholder="you@example.com"
                      autoComplete="email"
                      disabled={submitting}
                      className={FIELD}
                    />
                    <span className="mt-1 block text-xs font-semibold text-[#5F2609]/70">
                      Your appointment confirmation will be sent to this email.
                    </span>
                  </label>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block">
                      <span className={labelCls}>
                        {isCommunity ? "Name" : "Name or nickname"}
                      </span>
                      <input
                        type="text"
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        placeholder={
                          isCommunity ? "Enter your full name" : "e.g. Alex"
                        }
                        autoComplete="name"
                        maxLength={80}
                        disabled={submitting}
                        className={FIELD}
                      />
                    </label>

                    <label className="block">
                      <span className={labelCls}>
                        {isCommunity ? "Contact number" : "Phone number"}
                      </span>
                      <input
                        type="tel"
                        value={contact}
                        onChange={(event) => setContact(event.target.value)}
                        placeholder={
                          isCommunity ? "09XXXXXXXXX" : "09xx xxx xxxx"
                        }
                        autoComplete="tel"
                        maxLength={120}
                        disabled={submitting}
                        className={FIELD}
                      />
                    </label>
                  </div>

                  <div>
                    <span className={labelCls}>Service</span>
                    <input
                      type="text"
                      value={selectedService.name}
                      readOnly
                      className={`${FIELD} cursor-default bg-[#FFF4D6]`}
                    />
                  </div>

                  <div>
                    <span className={labelCls}>Date &amp; time</span>

                    <div className="rounded-2xl border-2 border-[#E28D26]/40 bg-[#FFF4D6] px-4 py-3 text-base font-semibold text-[#481706]">
                      <p className="flex items-center gap-3">
                        <CalendarIcon className="h-4 w-4 shrink-0 text-[#B2200F]" />
                        {date ? (
                          <span>{formatLongDate(date)}</span>
                        ) : (
                          <span className="text-[#5F2609]/50">
                            Select a date
                          </span>
                        )}
                      </p>

                      <p className="mt-2 flex items-center gap-3">
                        <span className="text-[#B2200F]">
                          <ClockIcon />
                        </span>
                        {time ? (
                          <span>{formatTimeValue(time)}</span>
                        ) : (
                          <span className="text-[#5F2609]/50">
                            Select a time
                          </span>
                        )}
                      </p>
                    </div>
                  </div>

                  <label className="block">
                    <span className={labelCls}>
                      {isCommunity ? "Message" : "Notes for the clinic"}{" "}
                      <span className="text-sm font-medium text-[#5F2609]/60">
                        (optional)
                      </span>
                    </span>
                    <textarea
                      value={notes}
                      onChange={(event) => setNotes(event.target.value)}
                      rows={2}
                      maxLength={500}
                      disabled={submitting}
                      placeholder="Anything the clinic should know?"
                      className={`${FIELD} resize-none`}
                    />
                  </label>

                  {/* CLINIC MAP */}
                  <div>
                    <span className={labelCls}>Clinic location</span>

                    {coord ? (
                      <CebuMap
                        points={mapPoints}
                        selectedId={clinic.id}
                        height={190}
                        single
                      />
                    ) : (
                      <div className="rounded-2xl border-2 border-[#E28D26]/40 bg-[#FFF4D6] p-4 text-sm font-semibold leading-6 text-[#5F2609]">
                        The exact map spot is still being found. You can still
                        use the Guide map below.
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => onGuide(clinic)}
                      className={`f-head mt-3 flex w-full items-center justify-center gap-2 rounded-full border-2 border-[#481706] bg-white px-5 py-2.5 text-lg text-[#481706] shadow-[0_4px_0_rgba(72,23,6,0.2)] hover:bg-[#481706] hover:text-white ${POP}`}
                    >
                      <NavIcon className="h-4 w-4" />
                      Guide map — show me the way
                    </button>
                  </div>
                </div>

                {error && (
                  <p
                    role="alert"
                    className="mt-4 rounded-2xl border-2 border-[#B2200F]/40 bg-white px-4 py-3 text-sm font-semibold text-[#B2200F]"
                  >
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting || !hasSchedule}
                  className={`f-head mt-5 w-full rounded-full border-2 border-white bg-gradient-to-b from-[#CA571F] to-[#B2200F] px-8 py-3.5 text-xl uppercase tracking-wide text-white shadow-[0_5px_0_rgba(72,23,6,0.4)] disabled:opacity-50 ${POP}`}
                >
                  {submitting ? "Confirming..." : "Confirm appointment"}
                </button>
              </div>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}

/* ================================================================
   MY APPOINTMENTS (saved on this device only)
================================================================ */

function AppointmentCard({ booking, onGuide }) {
  const isPast = booking.date < toDateInput(new Date());

  return (
    <article
      className={`relative flex h-full flex-col overflow-hidden rounded-[26px] border-4 border-white bg-gradient-to-b from-white to-[#FFF4D6] p-5 shadow-[0_10px_0_rgba(72,23,6,0.3)] ${POP_SOFT} ${
        isPast ? "opacity-70" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-wider text-[#CA571F]">
            Ref {booking.ref}
          </p>
          <h3 className="f-head mt-1 break-words text-2xl text-[#B2200F]">
            {booking.serviceName}
          </h3>
          <p className="mt-0.5 break-words text-base font-semibold text-[#481706]">
            {booking.clinicName}
          </p>
        </div>

        <span
          className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${
            isPast
              ? "bg-[#e5e7eb] text-[#4b5563]"
              : "bg-[#d9f5e3] text-[#1b7f46]"
          }`}
        >
          {isPast ? "Past" : "Upcoming"}
        </span>
      </div>

      <ul className="mt-4 space-y-2 text-base font-medium text-[#5F2609]">
        <li className="flex items-start gap-2">
          <CalendarIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#CA571F]" />
          {formatLongDate(booking.date)}
        </li>
        <li className="flex items-start gap-2">
          <span className="mt-0.5">
            <ClockIcon />
          </span>
          {formatTimeValue(booking.time)}
        </li>
        <li className="flex items-start gap-2">
          <PinIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#CA571F]" />
          <span className="break-words">
            {booking.address || "Address not provided"}
          </span>
        </li>
      </ul>

      <div className="mt-5 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() =>
            onGuide({
              id: booking.clinicId,
              name: booking.clinicName,
              address: booking.address,
            })
          }
          className={`f-head flex flex-1 items-center justify-center gap-2 rounded-full border-2 border-white bg-gradient-to-b from-[#CA571F] to-[#B2200F] px-5 py-2.5 text-lg text-white shadow-[0_4px_0_rgba(72,23,6,0.4)] ${POP}`}
        >
          <NavIcon className="h-4 w-4" />
          Guide map
        </button>

        <button
          type="button"
          onClick={() => onRemove(booking.ref)}
          className={`f-head rounded-full border-2 border-[#481706]/60 bg-white px-5 py-2.5 text-lg text-[#481706] hover:bg-[#481706] hover:text-white ${POP}`}
        >
          Remove
        </button>
      </div>
    </article>
  );
}

/* ================================================================
   SERVICE CARD (one card per service)
================================================================ */

function ServiceCard({
  clinic,
  service,
  saved,
  onToggleSave,
  onShare,
  onBook,
  onGuide,
}) {
  const style = getCategoryStyle(service.category);
  const hours = summarizeSchedules(service.schedules);
  const bookable = service.schedules.some((slot) => slot.available);

  return (
    <article
      className={`group relative flex h-full flex-col overflow-hidden rounded-[26px] border-4 border-white bg-gradient-to-b from-white to-[#FFF4D6] shadow-[0_10px_0_rgba(72,23,6,0.3)] hover:-rotate-[0.6deg] ${POP_SOFT}`}
    >
      <span className="hive-shine absolute inset-x-0 top-0 h-2 bg-gradient-to-r from-[#481706] via-[#B2200F] to-[#EFAD32]" />

      <div className="flex flex-1 flex-col p-5 pt-7 sm:p-6 sm:pt-8">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-[#CA571F]">
              Clinic
            </p>

            <h3 className="f-head mt-1 break-words text-2xl leading-snug text-[#481706]">
              {clinic.name}
            </h3>
          </div>

          <div className="flex shrink-0 items-center gap-1 text-[#5F2609]/70">
            <button
              type="button"
              onClick={() => onToggleSave(clinic.id)}
              aria-pressed={saved}
              aria-label={
                saved
                  ? `Remove ${clinic.name} from saved`
                  : `Save ${clinic.name}`
              }
              className={`rounded-full p-2 transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:scale-125 hover:bg-[#F7CA60]/40 active:scale-90 ${
                saved ? "text-[#B2200F]" : ""
              }`}
            >
              <BookmarkIcon filled={saved} />
            </button>

            <button
              type="button"
              onClick={() => onShare(clinic)}
              aria-label={`Share ${clinic.name}`}
              className="rounded-full p-2 transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:scale-125 hover:bg-[#F7CA60]/40 active:scale-90"
            >
              <ShareIcon />
            </button>
          </div>
        </div>

        <div className="my-4 border-t-2 border-dashed border-[#E28D26]/40" />

        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#CA571F]">
            Service
          </p>

          <h4 className="f-head mt-1 break-words text-3xl text-[#B2200F]">
            {service.name}
          </h4>

          <span
            className={`mt-3 inline-flex rounded-full border-2 border-white px-3.5 py-1 text-xs font-bold shadow-sm ${style.cls}`}
          >
            {style.label}
          </span>
        </div>

        {service.desc && (
          <p className="mt-4 whitespace-pre-wrap break-words text-base font-medium leading-7 text-[#5F2609]/85">
            {service.desc}
          </p>
        )}

        <ul className="mt-5 space-y-3 text-base font-medium text-[#5F2609]">
          <li className="flex items-start gap-2.5">
            <PinIcon className="mt-1 h-4 w-4 shrink-0 text-[#CA571F]" />
            <span className="break-words">
              {clinic.address || "Address not provided"}
            </span>
          </li>

          {clinic.phone && (
            <li className="flex items-center gap-2.5 text-[#B2200F]">
              <PhoneIcon />
              <span className="break-all">{clinic.phone}</span>
            </li>
          )}

          {clinic.email && (
            <li className="flex items-center gap-2.5 text-[#B2200F]">
              <MailIcon />
              <span className="break-all">{clinic.email}</span>
            </li>
          )}

          <li className="flex items-start gap-2.5">
            <span className="mt-1">
              <ClockIcon />
            </span>
            <span>{hours || "No operating schedule available"}</span>
          </li>
        </ul>
      </div>

      <div className="flex flex-wrap gap-2 border-t-2 border-[#E28D26]/20 bg-[#EFD8A5]/40 px-5 py-4 sm:px-6">
        <button
          type="button"
          onClick={() => onBook(clinic, service)}
          disabled={!bookable}
          className={`f-head flex min-w-[160px] flex-1 items-center justify-center gap-2 rounded-full border-2 border-white bg-gradient-to-b from-[#CA571F] to-[#B2200F] px-4 py-3 text-lg uppercase tracking-wide text-white shadow-[0_5px_0_rgba(72,23,6,0.4)] disabled:cursor-not-allowed disabled:opacity-50 ${POP}`}
        >
          <CalendarIcon className="h-5 w-5" />
          {bookable ? "Book appointment" : "Schedule not available"}
        </button>

        <button
          type="button"
          onClick={() => onGuide(clinic)}
          className={`f-head flex items-center justify-center gap-2 rounded-full border-2 border-[#481706] bg-white px-5 py-3 text-lg text-[#481706] shadow-[0_5px_0_rgba(72,23,6,0.2)] hover:bg-[#481706] hover:text-white ${POP}`}
        >
          <NavIcon className="h-4 w-4" />
          Guide map
        </button>
      </div>
    </article>
  );
}

/* ================================================================
   CLINIC DETAILS MODAL (opens from a map pin)
================================================================ */

function ClinicModal({ clinic, coord, onClose, onBook, onGuide }) {
  useModalBehavior(onClose);

  const points = useMemo(
    () =>
      coord
        ? [{ id: clinic.id, name: clinic.name, lat: coord.lat, lng: coord.lng }]
        : [],
    [clinic, coord]
  );

  return (
    <div
      className="f-body hive-fade fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[#2D1005]/75 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="clinic-modal-title"
        className="hive-pop my-auto flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-[28px] border-4 border-white bg-[#FFF9EE] shadow-[0_14px_0_rgba(72,23,6,0.4)]"
      >
        <div className="flex items-start justify-between gap-4 bg-gradient-to-r from-[#481706] via-[#5F2609] to-[#B2200F] px-5 py-5 text-white sm:px-8">
          <div className="min-w-0">
            <span className="f-head rounded-full bg-gradient-to-r from-[#F7CA60] to-[#EFAD32] px-4 py-1 text-sm uppercase tracking-wide text-[#481706]">
              Registered Clinic
            </span>

            <h2
              id="clinic-modal-title"
              className="f-head mt-3 break-words text-3xl sm:text-4xl"
            >
              {clinic.name}
            </h2>

            <p className="mt-2 flex items-start gap-2 text-sm font-medium text-[#EFD8A5]/90">
              <PinIcon className="mt-0.5 h-4 w-4 shrink-0" />
              <span className="break-words">
                {clinic.address || "Address not provided"}
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close clinic details"
            className={`shrink-0 rounded-full bg-white/10 p-2 hover:bg-white/25 ${POP}`}
          >
            <CloseIcon />
          </button>
        </div>

        <div className="grid flex-1 gap-6 overflow-y-auto p-5 sm:p-8 lg:grid-cols-[1.15fr_1fr]">
          <div className="min-w-0">
            {clinic.desc && (
              <p className="mb-5 whitespace-pre-wrap break-words text-base font-medium leading-7 text-[#5F2609]/90">
                {clinic.desc}
              </p>
            )}

            <h3 className="f-head text-2xl text-[#481706]">
              Available Services
            </h3>

            <div className="mt-4 space-y-3">
              {clinic.services.map((service) => {
                const style = getCategoryStyle(service.category);
                const summary = summarizeSchedules(service.schedules);
                const bookable = service.schedules.some(
                  (slot) => slot.available
                );

                return (
                  <article
                    key={service.id}
                    className={`rounded-2xl border-2 border-[#E28D26]/30 bg-white p-4 shadow-[0_4px_0_rgba(72,23,6,0.12)] ${POP_SOFT}`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h4 className="f-head break-words text-xl text-[#B2200F]">
                        {service.name}
                      </h4>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-bold ${style.cls}`}
                      >
                        {style.label}
                      </span>
                    </div>

                    {service.desc && (
                      <p className="mt-2 whitespace-pre-wrap break-words text-sm font-medium leading-6 text-[#5b5b5b]">
                        {service.desc}
                      </p>
                    )}

                    <p className="mt-3 flex items-start gap-2 text-sm font-medium text-[#4b5563]">
                      <ClockIcon />
                      {summary || "No schedule has been set yet"}
                    </p>

                    <button
                      type="button"
                      onClick={() => onBook(clinic, service)}
                      disabled={!bookable}
                      className={`f-head mt-3 inline-flex items-center gap-2 rounded-full border-2 border-white bg-gradient-to-b from-[#CA571F] to-[#B2200F] px-5 py-2 text-base uppercase tracking-wide text-white shadow-[0_4px_0_rgba(72,23,6,0.4)] disabled:cursor-not-allowed disabled:opacity-50 ${POP}`}
                    >
                      <CalendarIcon className="h-4 w-4" />
                      {bookable ? "Book this service" : "Not yet bookable"}
                    </button>
                  </article>
                );
              })}
            </div>
          </div>

          <div className="min-w-0">
            <h3 className="f-head text-2xl text-[#481706]">Location in Cebu</h3>

            <div className="mt-4">
              {coord ? (
                <CebuMap
                  points={points}
                  selectedId={clinic.id}
                  height={290}
                  single
                />
              ) : (
                <div className="flex h-[290px] items-center justify-center rounded-[22px] bg-[#EFD8A5]/60 p-5 text-center text-sm font-semibold text-[#5F2609]">
                  A verified map location is not available for this clinic.
                  Please use the address above.
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => onGuide(clinic)}
              className={`f-head mt-4 flex w-full items-center justify-center gap-2 rounded-full border-2 border-white bg-gradient-to-b from-[#EFAD32] to-[#CA571F] px-6 py-3 text-lg text-white shadow-[0_5px_0_rgba(72,23,6,0.4)] ${POP}`}
            >
              <NavIcon className="h-5 w-5" />
              Guide map — show me the way
            </button>

            <ul className="mt-5 space-y-3 text-base font-medium text-[#4b5563]">
              {clinic.phone && (
                <li className="flex items-center gap-2">
                  <PhoneIcon />
                  <span className="break-all">{clinic.phone}</span>
                </li>
              )}

              {clinic.email && (
                <li className="flex items-center gap-2">
                  <MailIcon />
                  <span className="break-all">{clinic.email}</span>
                </li>
              )}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}

/* ================================================================
   CLINIC DIRECTORY (Public + Community)
================================================================ */

function PublicClinicDirectory({ isCommunity = false }) {
  const savedKey = isCommunity ? COMMUNITY_SAVED_KEY : PUBLIC_SAVED_KEY;

  const footerLinks = platformLinks.map((link) =>
    link.to === "/public-community" && isCommunity
      ? { ...link, to: "/community" }
      : link
  );

  const [rawClinics, setRawClinics] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState("list");
  const [activeClinicId, setActiveClinicId] = useState(null);

  const [savedIds, setSavedIds] = useState(() => readJson(savedKey, []));
  const [bookings, setBookings] = useState([]);
  const [appointmentsLoading, setAppointmentsLoading] = useState(false);
  const [appointmentsError, setAppointmentsError] = useState("");
    const [bookingTarget, setBookingTarget] = useState(null); // { clinic, service }
  const [guideTarget, setGuideTarget] = useState(null); // { id, name, address }

  const [notice, setNotice] = useState("");
  const [showTop, setShowTop] = useState(false);

  /*
    The Public page lets the hero slide under the fixed navbar. The Community
    layout puts the page BELOW its navbar, which pushed the hero (and its
    title) down. Measure that gap and tuck the hero up by the same amount so
    both pages look identical.
  */
  const rootRef = useRef(null);
  const [navOffset, setNavOffset] = useState(0);

  useLayoutEffect(() => {
    if (!isCommunity) return undefined;

    const measure = () => {
      const el = rootRef.current;
      if (!el) return;

      const top = el.getBoundingClientRect().top + window.scrollY;
      setNavOffset(Math.max(0, Math.round(top)));
    };

    measure();
    window.addEventListener("resize", measure);

    return () => window.removeEventListener("resize", measure);
  }, [isCommunity]);

  useEffect(() => {
    document.title = "Clinic Directory | HIVe";
  }, []);

  // Show the floating back-to-top button after scrolling a bit.
  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 500);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  /* ---- load approved clinics and services ---- */

  const loadDirectory = useCallback(async () => {
    setIsLoading(true);
    setLoadError("");

    try {
      const response = await fetch(DIRECTORY_URL, {
        method: "GET",
        credentials: "include",
        headers: { Accept: "application/json" },
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok || result.success === false) {
        if (response.status === 401 || response.status === 403) {
          throw new Error(
            "The clinic list is not available right now. Please try again later."
          );
        }

        if (response.status === 404) {
          throw new Error("The clinic directory could not be found.");
        }

        throw new Error(
          getErrorMessage(result, "Unable to load the clinic directory.")
        );
      }

      setRawClinics(Array.isArray(result.clinics) ? result.clinics : []);
    } catch (error) {
      setLoadError(
        error.message || "Unable to connect to the server. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDirectory();
  }, [loadDirectory]);

  const loadCommunityAppointments = useCallback(async () => {
    if (!isCommunity) return;

    setAppointmentsLoading(true);
    setAppointmentsError("");

    try {
      const response = await fetch(COMMUNITY_APPOINTMENTS_URL, {
        method: "GET",
        credentials: "include",
        headers: {
          Accept: "application/json",
        },
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok || result.success === false) {
        throw new Error(
          result.message ||
            result.detail ||
            "Unable to load your appointment history."
        );
      }

      const history = Array.isArray(result.appointments)
        ? result.appointments
        : [];

      const normalizedBookings = history.map((item) => ({
        ref: item.ref || item.reference || `HIV-${item.id}`,
        clinicId: item.clinic_id,
        clinicName: item.clinic_name || "Clinic",
        address: item.clinic_address || "",
        serviceId: item.service_id,
        serviceName: item.service_name || item.service || "Clinic Service",
        date: item.appointment_date || "",
        time: item.appointment_time || "",
        name: item.patient_name || "",
        status: item.status || "scheduled",
        createdAt: item.created_at || "",
      }));

      setBookings(normalizedBookings);
    } catch (error) {
      setAppointmentsError(
        error.message || "Unable to load your appointment history."
      );
    } finally {
      setAppointmentsLoading(false);
    }
  }, [isCommunity]);

  useEffect(() => {
    loadCommunityAppointments();
  }, [loadCommunityAppointments]);

  const clinics = useMemo(() => normalizeClinics(rawClinics), [rawClinics]);
  const coords = useClinicCoordinates(clinics);

  /* ---- search ----
     Every word you type must match somewhere in the clinic name,
     address, description, service name, description, category or
     open days, so "testing mon" or "labangon hiv" both work. */

  const filteredClinics = useMemo(() => {
    const tokens = search.toLowerCase().split(/\s+/).filter(Boolean);

    if (tokens.length === 0) return clinics;

    return clinics
      .map((clinic) => ({
        ...clinic,
        services: clinic.services.filter((service) => {
          const haystack = [
            clinic.name,
            clinic.address,
            clinic.desc,
            service.name,
            service.desc,
            getCategoryStyle(service.category).label,
            summarizeSchedules(service.schedules),
            service.schedules
              .filter((slot) => slot.available)
              .map((slot) => slot.day)
              .join(" "),
          ]
            .join(" ")
            .toLowerCase();

          return tokens.every((token) => haystack.includes(token));
        }),
      }))
      .filter((clinic) => clinic.services.length > 0);
  }, [clinics, search]);

  // Every approved service becomes its own card.
  const serviceListings = useMemo(
    () =>
      filteredClinics.flatMap((clinic) =>
        clinic.services.map((service) => ({ clinic, service }))
      ),
    [filteredClinics]
  );

  const mapPoints = useMemo(
    () =>
      filteredClinics
        .filter((clinic) => coords[clinic.id])
        .map((clinic) => ({
          id: clinic.id,
          name: clinic.name,
          lat: coords[clinic.id].lat,
          lng: coords[clinic.id].lng,
        })),
    [filteredClinics, coords]
  );

  const activeClinic =
    clinics.find((clinic) => clinic.id === activeClinicId) || null;

  const closeClinic = useCallback(() => setActiveClinicId(null), []);

  /* ---- booking ---- */

  const openBooking = useCallback((clinic, service) => {
    setActiveClinicId(null);
    setBookingTarget({ clinic, service });
  }, []);

  const closeBooking = useCallback(() => setBookingTarget(null), []);

  const addBooking = useCallback(() => {
    if (!isCommunity) return;

    loadCommunityAppointments();
  }, [isCommunity, loadCommunityAppointments]);
  const sortedBookings = useMemo(
    () =>
      [...bookings].sort((a, b) =>
        `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)
      ),
    [bookings]
  );

  /* ---- guide map ---- */

  const openGuide = useCallback((clinic) => {
    setActiveClinicId(null);
    setGuideTarget({
      id: clinic.id,
      name: clinic.name,
      address: clinic.address || "",
    });
  }, []);

  const closeGuide = useCallback(() => setGuideTarget(null), []);

  const guideCoord = guideTarget
    ? coords[guideTarget.id] || cachedCoordinate(guideTarget.address)
    : null;

  /* ---- saved + share ---- */

  const toggleSave = (id) => {
    setSavedIds((previous) => {
      const next = previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id];

      writeJson(savedKey, next);

      return next;
    });
  };

  const shareClinic = async (clinic) => {
    const text = `${clinic.name} - ${clinic.address}`;

    try {
      if (navigator.share) {
        await navigator.share({ title: clinic.name, text });
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        setNotice("Clinic details copied to your clipboard.");
      } else {
        setNotice("Sharing is not supported by this browser.");
      }
    } catch {
      // The user cancelled sharing.
    }
  };

  useEffect(() => {
    if (!notice) return undefined;

    const timer = setTimeout(() => setNotice(""), 2500);

    return () => clearTimeout(timer);
  }, [notice]);

  const missingLocations = filteredClinics.filter(
    (clinic) => !coords[clinic.id]
  ).length;

  const resetSearch = () => setSearch("");

  /* ==============================================================
     RENDER
  ============================================================== */

  return (
    <div
      ref={rootRef}
      className="f-body min-h-screen w-full overflow-x-hidden bg-[#EFD8A5] text-[#481706]"
    >
      <style>{FONT_IMPORT}</style>
      <style>{PAGE_CSS}</style>

      {/* ================= HERO ================= */}
      <div className="w-full overflow-hidden">
      <section
        className="relative w-full overflow-hidden"
        style={{ marginTop: -navOffset }}
      >
        <img
          src={clinicTop}
          alt="Community members at an HIV outreach event"
          className="block h-[300px] w-full object-cover sm:h-[360px] lg:h-[440px]"
        />

        <div className="absolute inset-0 bg-gradient-to-r from-[#1a0803]/90 via-[#481706]/65 to-[#481706]/20" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-black/45" />

        <div className="absolute inset-0 flex items-center pt-24 sm:pt-28 lg:pt-32">
          <div className="mx-auto w-full max-w-none px-6 sm:px-10 lg:px-16 xl:px-24">
            <span
              className="f-head hive-rise inline-flex rounded-full border-2 border-white/80 bg-gradient-to-r from-[#F7CA60] to-[#EFAD32] px-5 py-1.5 text-base uppercase tracking-wide text-[#481706] shadow-lg"
              style={{ animationDelay: "60ms" }}
            >
              {isCommunity ? "HIVe Community Services" : "HIVe Clinic Directory"}
            </span>

            <h1
              className="f-head hive-rise mt-4 bg-gradient-to-b from-[#FFF3E2] via-[#E8C49F] to-[#C18B58] bg-clip-text text-4xl uppercase leading-[1.08] text-transparent drop-shadow-[0_5px_8px_rgba(0,0,0,0.9)] sm:text-5xl lg:text-7xl"
              style={{ animationDelay: "160ms" }}
            >
              Find HIV Services Near You in Cebu
            </h1>

            <p
              className="hive-rise mt-4 max-w-xl text-sm font-semibold leading-[1.8] text-[#FFF8EF] [text-shadow:0_2px_5px_rgba(0,0,0,0.95)] sm:text-lg"
              style={{ animationDelay: "280ms" }}
            >
              {isCommunity
                ? "Browse approved clinics, book an appointment with your Community account, and let the guide map show you the way to the clinic."
                : "Browse clinics, book an appointment without an account, and let the guide map show you the way to the clinic."}
            </p>
          </div>
        </div>
      </section>
      </div>

      <Divider />

      {/* ================= MAIN (full width) ================= */}
      <div className="w-full bg-gradient-to-b from-[#EFD8A5] via-[#F7CA60]/40 to-[#EFD8A5]">
        <main className="mx-auto w-full max-w-none px-4 pb-10 pt-4 sm:px-8 sm:pt-5 lg:px-14 lg:pb-14 lg:pt-5 xl:px-20">
          {/* SEARCH */}
          <Reveal variant="zoom">
            <section
              role="search"
              className="rounded-[28px] border-4 border-white bg-gradient-to-br from-[#F7CA60] via-[#EFAD32] to-[#E28D26] p-4 shadow-[0_10px_0_rgba(72,23,6,0.35)] sm:p-6"
            >
              <form
                onSubmit={(event) => event.preventDefault()}
                className="flex items-center gap-3 rounded-full border-2 border-white bg-white px-5 py-3.5 text-[#B2200F] shadow-inner transition focus-within:ring-4 focus-within:ring-[#481706]/20"
              >
                <SearchIcon />

                <input
                  type="text"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search by clinic, service, place or day..."
                  aria-label="Search clinics and services"
                  autoComplete="off"
                  spellCheck="false"
                  className="w-full bg-transparent text-base font-medium text-[#481706] outline-none placeholder:text-[#5F2609]/50 sm:text-lg"
                />

                {search && (
                  <button
                    type="button"
                    onClick={resetSearch}
                    aria-label="Clear search"
                    className="rounded-full p-1 text-[#B2200F] transition hover:scale-125 hover:bg-[#F7CA60]/40"
                  >
                    <CloseIcon />
                  </button>
                )}
              </form>
            </section>
          </Reveal>

          {/* MY APPOINTMENTS */}
          {isCommunity && (
          <div className="mt-10" id="my-appointments">
              <Reveal>
                <div className="mb-6 flex items-center gap-3 sm:gap-4">
                  <span className="h-9 w-2 rounded-full bg-gradient-to-b from-[#EFAD32] to-[#B2200F]" />
                  <div>
                    <h2 className="f-head text-3xl text-[#481706] sm:text-4xl">
                      My Appointments
                    </h2>
                    <p className="mt-0.5 text-base font-medium text-[#5F2609]/80">
                      "Your appointment history is linked to your Community account."
                    </p>
                  </div>
                </div>
              
                </Reveal>

                {appointmentsLoading && (
                  <p className="py-6 text-center font-semibold text-[#5F2609]">
                    Loading your appointment history...
                  </p>
                )}

                {appointmentsError && (
                  <p
                    role="alert"
                    className="rounded-2xl bg-white p-5 text-center font-semibold text-[#B2200F]"
                  >
                    {appointmentsError}
                  </p>
                )}

                {!appointmentsLoading &&
                  !appointmentsError &&
                  sortedBookings.length === 0 && (
                <div className="rounded-[26px] border-4 border-white bg-gradient-to-b from-white to-[#FFF4D6] px-6 py-10 text-center shadow-[0_10px_0_rgba(72,23,6,0.25)]">
                  <CalendarIcon className="mx-auto h-10 w-10 text-[#CA571F]" />

                  <h3 className="f-head mt-3 text-2xl text-[#481706]">
                    No appointments yet
                  </h3>

                  <p className="mx-auto mt-2 max-w-md text-base font-medium text-[#5F2609]/80">
                    Book a service below and your appointment will show up
                    here{isCommunity ? "" : " on this device"}.
                  </p>
                </div>
              )}

              {sortedBookings.length > 0 && (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 2xl:grid-cols-3">
                {sortedBookings.map((booking, index) => (
                  <Reveal
                    key={booking.ref}
                    variant="zoom"
                    delay={(index % 3) * 90}
                    className="h-full"
                  >
                    <AppointmentCard
                      booking={booking}
                      onGuide={openGuide}
            
                    />
                  </Reveal>
                ))}
              </div>
              )}
          </div>
          )}

          {/* RESULTS HEADER + LIST / MAP SWITCH (same level) */}
          <Reveal>
            <div className="mb-6 mt-10 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3 sm:gap-4">
                <span className="h-9 w-2 rounded-full bg-gradient-to-b from-[#EFAD32] to-[#B2200F]" />
                <div>
                  <h2 className="f-head text-3xl text-[#481706] sm:text-4xl">
                    Available Services
                  </h2>

                  <p className="mt-0.5 text-base font-medium text-[#5F2609]/80">
                    {isLoading
                      ? "Loading services..."
                      : `${serviceListings.length} service${
                          serviceListings.length === 1 ? "" : "s"
                        } found`}
                  </p>
                </div>
              </div>

              <div className="flex rounded-full border-2 border-white bg-[#481706] p-1 shadow-[0_5px_0_rgba(72,23,6,0.35)]">
                {[
                  { key: "list", label: "List", icon: <ListIcon /> },
                  {
                    key: "map",
                    label: "Map",
                    icon: <PinIcon className="h-4 w-4" />,
                  },
                ].map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setViewMode(item.key)}
                    aria-pressed={viewMode === item.key}
                    className={`f-head flex items-center gap-2 rounded-full px-5 py-2 text-base transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:scale-105 active:scale-95 ${
                      viewMode === item.key
                        ? "bg-gradient-to-b from-[#EFAD32] to-[#CA571F] text-white shadow-md"
                        : "text-[#F7CA60] hover:bg-white/10"
                    }`}
                  >
                    {item.icon}
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </Reveal>

          {/* LOAD ERROR */}
          {loadError && !isLoading && (
            <div
              role="alert"
              className="hive-pop rounded-[28px] border-4 border-white bg-white px-6 py-14 text-center shadow-[0_10px_0_rgba(178,32,15,0.35)]"
            >
              <PinIcon className="mx-auto h-12 w-12 text-[#B2200F]" />

              <h3 className="f-head mt-4 text-2xl text-[#481706]">
                Unable to Load Clinics
              </h3>

              <p className="mt-2 text-base text-[#5F2609]/80">{loadError}</p>

              <button
                type="button"
                onClick={loadDirectory}
                className={`f-head mt-6 rounded-full border-2 border-white bg-gradient-to-b from-[#CA571F] to-[#B2200F] px-8 py-2.5 text-xl text-white shadow-[0_5px_0_rgba(72,23,6,0.4)] ${POP}`}
              >
                Try Again
              </button>
            </div>
          )}

          {/* LOADING SKELETON */}
          {isLoading && (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 2xl:grid-cols-3">
              {[1, 2, 3, 4].map((item) => (
                <div
                  key={item}
                  className="animate-pulse rounded-[26px] border-4 border-white bg-[#FFF9EE] p-6 shadow-[0_10px_0_rgba(72,23,6,0.2)]"
                >
                  <div className="h-11 w-11 rounded-xl bg-[#F7CA60]/45" />
                  <div className="mt-4 h-5 w-2/3 rounded bg-[#EFD8A5]" />
                  <div className="mt-3 h-3 w-full rounded bg-[#EFD8A5]/70" />
                  <div className="mt-3 h-3 w-3/4 rounded bg-[#EFD8A5]/70" />
                </div>
              ))}
            </div>
          )}

          {/* LIST VIEW */}
          {!isLoading && !loadError && viewMode === "list" && (
            <>
              {serviceListings.length > 0 ? (
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 2xl:grid-cols-3">
                  {serviceListings.map(({ clinic, service }, index) => (
                    <Reveal
                      key={`${clinic.id}-${service.id}`}
                      variant={index % 2 === 0 ? "left" : "right"}
                      delay={(index % 3) * 90}
                      className="h-full"
                    >
                      <ServiceCard
                        clinic={clinic}
                        service={service}
                        saved={savedIds.includes(clinic.id)}
                        onToggleSave={toggleSave}
                        onShare={shareClinic}
                        onBook={openBooking}
                        onGuide={openGuide}
                      />
                    </Reveal>
                  ))}
                </div>
              ) : (
                <div className="hive-pop rounded-[28px] border-4 border-white bg-white px-6 py-14 text-center shadow-[0_10px_0_rgba(72,23,6,0.25)]">
                  <PinIcon className="mx-auto h-12 w-12 text-[#CA571F]" />

                  <h3 className="f-head mt-4 text-2xl text-[#481706]">
                    No Services Found
                  </h3>

                  <p className="mt-2 text-base text-[#5F2609]/80">
                    {clinics.length === 0
                      ? "There are currently no approved clinics with approved services in the HIVe platform."
                      : "Try changing your search."}
                  </p>

                  {search && (
                    <button
                      type="button"
                      onClick={resetSearch}
                      className="mt-5 text-base font-bold text-[#B2200F] hover:underline"
                    >
                      Clear Search
                    </button>
                  )}
                </div>
              )}
            </>
          )}

          {/* MAP VIEW */}
          {!isLoading && !loadError && viewMode === "map" && (
            <Reveal variant="zoom">
              <div className="rounded-[28px] border-4 border-white bg-gradient-to-b from-white to-[#FFF4D6] p-4 shadow-[0_10px_0_rgba(72,23,6,0.35)] sm:p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 px-1">
                  <div className="flex items-center gap-2 text-[#481706]">
                    <PinIcon className="hive-pulse h-6 w-6 text-[#B2200F]" />
                    <span className="f-head text-2xl">Clinics in Cebu</span>
                  </div>

                  <span className="rounded-full border-2 border-white bg-gradient-to-b from-[#FFF8E6] to-[#F7CA60] px-4 py-1.5 text-sm font-semibold text-[#5F2609] shadow-sm">
                    Tap a pin to book or get a guide map
                  </span>
                </div>

                <CebuMap
                  points={mapPoints}
                  selectedId={activeClinicId}
                  onSelect={setActiveClinicId}
                  height={560}
                />

                {missingLocations > 0 && (
                  <p className="mt-3 px-1 text-sm font-medium text-[#5F2609]/80">
                    {missingLocations} clinic location
                    {missingLocations === 1 ? "" : "s"} could not be verified
                    on the map yet. Their address is still available in the
                    service cards.
                  </p>
                )}

                {filteredClinics.length === 0 && (
                  <p className="mt-3 px-1 text-base text-[#5F2609]/80">
                    No clinics match your search.
                  </p>
                )}
              </div>
            </Reveal>
          )}
        </main>
      </div>

      {/* ================= FOOTER (same as PublicHome) ================= */}
      <footer className="f-body relative w-full bg-gradient-to-r from-[#2a0d04] via-[#3a1205] to-[#481706] text-white">
        {/* gold accent stripe, same colors as the navbar */}
        <div className="h-1.5 w-full bg-gradient-to-r from-[#EFAD32] via-[#E28D26] to-[#E60002]" />

        <div className="mx-auto w-full max-w-[1600px] px-6 py-12 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-4">
            <div className="space-y-6">
              <div
                className="flex h-16 w-[190px] items-center bg-gradient-to-r from-[#EFAD32] to-[#E28D26] pl-4"
                style={{ clipPath: "polygon(0 0, 100% 0, 84% 100%, 0 100%)" }}
              >
                <img src={logoBg} alt="HIVe" className="h-14 w-auto object-contain" />
              </div>

              <p className="max-w-[340px] text-base leading-relaxed text-white/80">
                An HIV awareness and behavioral analytics platform powered by a mobile game and AI
                promoting education without stigma.
              </p>

              <div>
                <label
                  htmlFor="directory_feedback"
                  className="f-head mb-2 block text-lg tracking-wide text-[#E28D26]"
                >
                  Send your feedback here
                </label>
                <div className="flex items-center gap-3">
                  <input
                    id="directory_feedback"
                    type="text"
                    placeholder="feedback modal"
                    className="w-full rounded-full border border-[#E28D26]/40 bg-[#2a0d04]/70 px-4 py-3 text-sm text-white placeholder:text-white/50 focus:border-[#E28D26] focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label="Send feedback"
                    className={`h-10 w-10 shrink-0 rounded-full border-2 border-[#E60002] bg-[#7a0a0a]/50 shadow-md hover:bg-[#E60002] ${POP} hover:scale-110`}
                  />
                </div>
              </div>
            </div>

            <div className="lg:col-span-3">
              <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">
                <div>
                  <h4 className="f-head mb-3 text-xl uppercase tracking-wide text-[#E28D26]">Platform</h4>
                  <ul className="space-y-2 text-base font-medium text-white">
                    {footerLinks.map((l) => (
                      <li key={l.to}>
                        <Link
                          to={l.to}
                          className="inline-block transition-all duration-300 hover:translate-x-2 hover:text-[#E28D26]"
                        >
                          {l.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 className="f-head mb-3 text-xl uppercase tracking-wide text-[#E28D26]">Resources</h4>
                  <ul className="space-y-2 text-base font-medium text-white/80">
                    {["FAQ", "Data Transparency", "Accessibility"].map((t) => (
                      <li
                        key={t}
                        className="cursor-pointer transition-all duration-300 hover:translate-x-2 hover:text-[#E28D26]"
                      >
                        {t}
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 className="f-head mb-3 text-xl uppercase tracking-wide text-[#E28D26]">Legal</h4>
                  <ul className="space-y-2 text-base font-medium text-white/80">
                    {["Privacy Policy", "Terms of Service", "Contact"].map((t) => (
                      <li
                        key={t}
                        className="cursor-pointer transition-all duration-300 hover:translate-x-2 hover:text-[#E28D26]"
                      >
                        {t}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-[#E28D26]/30 bg-[#1a0803] py-4">
          <div className="mx-auto w-full max-w-[1600px] px-6 text-sm text-white/60 sm:px-8 lg:px-12">
            © 2026 HIVe. All rights reserved.
          </div>
        </div>
      </footer>

      {/* FLOATING BACK TO TOP BUTTON */}
      <button
        type="button"
        aria-label="Back to top"
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        className={`f-head fixed bottom-6 right-6 z-40 flex h-14 w-14 items-center justify-center rounded-full border-4 border-[#F7CA60] bg-gradient-to-br from-[#F7CA60] to-[#EFAD32] text-3xl text-[#481706] shadow-[0_5px_0_rgba(72,23,6,0.4)] sm:bottom-8 sm:right-8 sm:h-16 sm:w-16 sm:text-4xl ${POP} ${
          showTop
            ? "translate-y-0 opacity-100"
            : "pointer-events-none translate-y-6 opacity-0"
        }`}
      >
        ↑
      </button>

      {/* TOAST */}
      {notice && (
        <div
          role="status"
          className="f-head hive-pop fixed bottom-6 left-1/2 z-[200] -translate-x-1/2 rounded-full border-2 border-[#F7CA60] bg-[#481706] px-6 py-3 text-lg text-white shadow-xl"
        >
          {notice}
        </div>
      )}

      {/* MAP CLINIC DETAILS MODAL */}
      {activeClinic && (
        <ClinicModal
          clinic={activeClinic}
          coord={coords[activeClinic.id]}
          onClose={closeClinic}
          onBook={openBooking}
          onGuide={openGuide}
        />
      )}

      {/* BOOKING MODAL */}
      {bookingTarget && (
        <BookingModal
          key={`${bookingTarget.clinic.id}-${bookingTarget.service.id}`}
          clinic={bookingTarget.clinic}
          service={bookingTarget.service}
          coord={coords[bookingTarget.clinic.id]}
          existing={bookings}
          isCommunity={isCommunity}
          onClose={closeBooking}
          onBooked={addBooking}
          onGuide={(clinic) => {
            closeBooking();
            openGuide(clinic);
          }}
        />
      )}

      {/* GUIDE MAP MODAL */}
      {guideTarget && (
        <GuideMapModal
          key={guideTarget.id}
          clinic={guideTarget}
          coord={guideCoord}
          onClose={closeGuide}
        />
      )}
    </div>
  );
}

export default PublicClinicDirectory;
