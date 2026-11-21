import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { API_BASE, FRONTEND_BASE, getCookie } from "../../UserContext";

import clinicTop from "../../assets/clinicTop.png";
import PublicFooter from "../../components/public/PublicFooter";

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
  Community members also get a "My Appointments" button (opens the history).

  NEW IN THIS VERSION:
    - LUNCH / BREAK TIME CAN NO LONGER BE BOOKED. A break (the clinic's own
      break time, or 12:00 PM - 1:00 PM when the clinic did not set one) is
      shown in the time schedule as a greyed-out "Lunch break" tile that can
      NOT be clicked, same as the clinic's own booking screen. It is also
      blocked again when the booking is confirmed.
    - Service cards are a little bigger (more padding, larger text and
      buttons). They show 1 per row on phones, 2 on tablets and 3 on
      laptops / wide screens.
    - A service WITHOUT a schedule is never shown to the public or to
      Community members. It only appears once it has at least one
      available schedule. (A clinic with no scheduled services is hidden
      too.)
    - "Recommendation" button (left of the search bar) shows the TOP 3
      clinics that are the most available for appointments.
*/

const FONT_IMPORT =
  "@import url('https://fonts.googleapis.com/css2?family=Fredoka:wght@400;500;600;700&family=Lilita+One&display=swap');";

const PAGE_CSS = `
.f-head{font-family:'Lilita One','Fredoka',cursive;letter-spacing:.02em}
.f-body{font-family:'Fredoka',system-ui,sans-serif}

/* Page can never be dragged sideways (no white gaps on phones) */
.hive-root{
  max-width:100vw;
  overflow-x:clip;
  overscroll-behavior-x:none;
  touch-action:pan-y pinch-zoom;
}
/* Scrolling inside a modal never drags the page behind it */
.hive-modal{overscroll-behavior:contain}

/* keeps long descriptions short on the service cards */
.hive-clamp{
  display:-webkit-box;
  -webkit-line-clamp:3;
  -webkit-box-orient:vertical;
  overflow:hidden;
}

/* scroll reveal: animates IN when visible and OUT when it leaves */
.reveal{opacity:0;transition:opacity .7s ease,transform .7s cubic-bezier(.22,1,.36,1)}
.reveal-up{transform:translateY(48px)}
.reveal-left{transform:translateX(40px) translateX(-80px)}
.reveal-right{transform:translateX(-40px) translateX(80px)}
.reveal-zoom{transform:scale(.88)}
.reveal.is-in{opacity:1;transform:none}

/* on phones the slide-in distance is small so nothing pokes outside the screen */
@media (max-width:640px){
  .reveal-left{transform:translateX(-16px)}
  .reveal-right{transform:translateX(16px)}
}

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
@keyframes hive-glow{
  0%,100%{box-shadow:0 5px 0 rgba(0,0,0,.4),0 0 0 0 rgba(247,202,96,.55)}
  50%{box-shadow:0 5px 0 rgba(0,0,0,.4),0 0 0 12px rgba(247,202,96,0)}
}
.hive-glow{animation:hive-glow 2.6s ease-out infinite}

@media (prefers-reduced-motion:reduce){
  .reveal{opacity:1;transform:none;transition:none}
  .hive-float,.hive-rise,.hive-pulse,.hive-pop,.hive-fade,.hive-shine,.hive-glow{animation:none}
}
`;

/* springy pop in / pop out on hover + press */
const POP =
  "transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] [@media(hover:hover)]:hover:scale-105 active:scale-95";
const POP_SOFT =
  "transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] [@media(hover:hover)]:hover:scale-[1.02] active:scale-[0.99]";

const FIELD =
  "w-full min-w-0 rounded-2xl border-2 border-[#E28D26]/40 bg-white px-4 py-3 text-base font-medium text-[#481706] outline-none transition placeholder:text-[#5F2609]/45 focus:border-[#B2200F] focus:ring-4 focus:ring-[#E28D26]/20 disabled:opacity-60";

const API_BASE_URL = (API_BASE || "").replace(/\/+$/, "");

const DIRECTORY_URL = `${API_BASE_URL}/public_hive/booking-options/`;

// Public visitors book without logging in.
const PUBLIC_BOOKING_URL = `${API_BASE_URL}/public_hive/book-appointment/`;

// Community members use their own database-backed booking endpoint.
const COMMUNITY_BOOKING_URL = `${API_BASE_URL}/public_hive/community-book-appointment/`;

// Retrieve appointment history for the signed-in Community member.
const COMMUNITY_APPOINTMENTS_URL = `${API_BASE_URL}/public_hive/my-appointments/`;

// Where doctors / clinic owners go to apply for a HIVe clinic account.
// IMPORTANT: change this to your live domain when you deploy
// (for example "https://your-domain.com/Clinic").
const CLINIC_APPLY_URL = `${FRONTEND_BASE}/Clinic`;

const CEBU_CENTER = [10.3157, 123.8854];

const CEBU_BOUNDS = [
  [9.3, 123.15],
  [11.4, 124.2],
];

const GEO_CACHE_KEY = "hive_clinic_geo_v1";

const MAX_DAYS_AHEAD = 90;

/*
  LUNCH BREAK
  When a clinic did not set its own break time, this lunch break is used for
  any schedule that covers noon. Time slots inside it are shown as
  "Lunch break" and can NOT be booked.
  (To block ONLY the 12:00 PM slot, change LUNCH_END to 12 * 60 + 30.)
*/
const LUNCH_START = 12 * 60;
const LUNCH_END = 13 * 60;

// Recommendation: how many days ahead are checked, and how many clinics shown.
const RECOMMEND_WINDOW_DAYS = 14;
const RECOMMEND_TOP = 3;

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

function formatShortDate(value) {
  try {
    return parseDateInput(value).toLocaleDateString("en-PH", {
      weekday: "short",
      month: "short",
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

function normalizeSchedule(slot = {}) {
  const rawDay = slot.day_of_week ?? slot.sched_day_of_week ?? slot.day ?? "";

  const deactivatedAt = slot.sched_deactivated_at ?? slot.deactivated_at ?? null;

  const explicitAvailability =
    slot.available ?? slot.is_available ?? slot.is_active;

  return {
    id: slot.schedule_id ?? slot.sched_id ?? slot.id,

    day: normalizeDay(rawDay),

    start: String(
      slot.start_time ?? slot.sched_start_time ?? slot.start ?? ""
    ).slice(0, 5),

    end: String(slot.end_time ?? slot.sched_end_time ?? slot.end ?? "").slice(
      0,
      5
    ),

    duration:
      Number(slot.slot_duration ?? slot.sched_slot_duration ?? slot.duration) ||
      30,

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

/*
  Does this service have a usable schedule?
  A schedule counts only when it is available AND has a day, a start time
  and an end time. Services with no schedule yet (or only switched-off
  schedules) are hidden from the public and Community directory.
*/
function hasUsableSchedule(service) {
  return (
    Array.isArray(service?.schedules) &&
    service.schedules.some(
      (slot) =>
        slot.available &&
        WEEK_DAYS.includes(slot.day) &&
        toMinutes(slot.start) !== null &&
        toMinutes(slot.end) !== null
    )
  );
}

/*
  Read exact map coordinates saved on the clinic, if the backend sends them.
  Accepts several common field names so it works with whatever the Clinic
  model/serializer uses. Returns null when none are given.
*/
function readClinicCoordinates(raw) {
  const lat = parseFloat(
    raw?.clinic_latitude ?? raw?.latitude ?? raw?.lat ?? raw?.clinic_lat
  );
  const lng = parseFloat(
    raw?.clinic_longitude ??
      raw?.longitude ??
      raw?.lng ??
      raw?.lon ??
      raw?.clinic_lng
  );

  return inCebu(lat, lng) ? { lat, lng } : null;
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
        .filter((service) => service.id !== undefined)
        // A service with no schedule yet is NOT shown to the public or
        // to Community members. It appears once a schedule is added.
        .filter(hasUsableSchedule);

      const contact = String(raw.clinic_contact_info ?? "").trim();
      const explicitEmail = String(raw.clinic_email ?? raw.email ?? "").trim();

      return {
        id: raw.clinic_id ?? raw.id,
        name: raw.clinic_name || "Unnamed Clinic",
        desc: raw.clinic_desc || "",
        address: raw.clinic_address || "",
        phone: contact.includes("@") ? "" : contact,
        email: explicitEmail || (contact.includes("@") ? contact : ""),
        // Exact pin from the backend (if available).
        coordinate: readClinicCoordinates(raw),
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

/*
  The break (lunch) window of one schedule.
    1. the clinic's own break time, if it set one
    2. otherwise the default LUNCH_START - LUNCH_END, when the schedule
       covers noon
  Returns null when the schedule has no break.
*/
function getBreakWindow(slot) {
  const b0 = toMinutes(slot.breakStart);
  const b1 = toMinutes(slot.breakEnd);

  if (b0 !== null && b1 !== null && b1 > b0) {
    return { start: b0, end: b1, isLunch: false };
  }

  const start = toMinutes(slot.start);
  const end = toMinutes(slot.end);

  if (start !== null && end !== null && start < LUNCH_END && end > LUNCH_START) {
    return { start: LUNCH_START, end: LUNCH_END, isLunch: true };
  }

  return null;
}

/*
  Time options for one date, built from one service's schedule.
  Uses each schedule's slot length.

  withBreaks = false (default): ONLY bookable times are returned.
  withBreaks = true: slots that fall inside a break / lunch are returned too,
  marked  isBreak: true  so the screen can show them greyed out and
  un-clickable. A time that is open in another overlapping schedule stays
  bookable.
*/
function generateSlots(schedules = [], dateString, withBreaks = false) {
  if (!dateString) return [];

  const date = parseDateInput(dateString);
  if (Number.isNaN(date.getTime())) return [];

  const dayName = dayNameOf(date);
  const now = new Date();
  const isToday = dateString === toDateInput(now);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  // minute -> { isBreak, isLunch }
  const found = new Map();

  schedules
    .filter((slot) => slot.available && slot.day === dayName)
    .forEach((slot) => {
      const start = toMinutes(slot.start);
      const end = toMinutes(slot.end);
      if (start === null || end === null) return;

      const duration = Math.max(1, Number(slot.duration) || 30);
      const breakWindow = getBreakWindow(slot);

      for (let minute = start; minute + duration <= end; minute += duration) {
        if (isToday && minute <= nowMinutes) continue;

        const inBreak =
          breakWindow !== null &&
          minute < breakWindow.end &&
          minute + duration > breakWindow.start;

        if (inBreak) {
          // A break only shows if no other schedule offers this time.
          if (withBreaks && !found.has(minute)) {
            found.set(minute, { isBreak: true, isLunch: breakWindow.isLunch });
          }
        } else {
          found.set(minute, { isBreak: false, isLunch: false });
        }
      }
    });

  return [...found.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([minute, info]) => ({
      value: minutesToTime(minute),
      label: formatMinutes(minute),
      isBreak: info.isBreak,
      note: info.isBreak ? (info.isLunch ? "Lunch break" : "Break") : "",
    }));
}

// e.g. "12:00 PM – 1:00 PM · Lunch break" for the chosen date.
function getBreakNote(schedules = [], dateString) {
  if (!dateString) return "";

  const dayName = dayNameOf(parseDateInput(dateString));

  for (const slot of schedules) {
    if (!slot.available || slot.day !== dayName) continue;

    const breakWindow = getBreakWindow(slot);

    if (breakWindow) {
      return `${formatMinutes(breakWindow.start)} – ${formatMinutes(
        breakWindow.end
      )} · ${breakWindow.isLunch ? "Lunch break" : "Break time"}`;
    }
  }

  return "";
}

/*
  RECOMMENDATION
  Finds the clinics that are the most available for appointments.
  For each clinic it looks at the next RECOMMEND_WINDOW_DAYS days (starting
  from the first day a visitor is allowed to book) and counts:
    - openDays      : different weekdays the clinic offers bookable services
    - totalSlots    : free time slots across all its services
    - bookableCount : services that can actually be booked
  Clinics are ranked by openDays, then totalSlots, then bookableCount, and
  the best RECOMMEND_TOP are returned. Clinics with no free slot are skipped.
*/
function buildRecommendations(clinics, isCommunity) {
  const now = new Date();
  const first = isCommunity ? now : addDays(now, 1);

  const dates = Array.from({ length: RECOMMEND_WINDOW_DAYS }, (_, i) =>
    toDateInput(addDays(first, i))
  );

  return clinics
    .map((clinic) => {
      const openDays = new Set();
      let totalSlots = 0;
      let bookableCount = 0;
      let nextDate = "";
      let bestService = null;
      let bestServiceSlots = 0;

      clinic.services.forEach((service) => {
        let serviceSlots = 0;

        dates.forEach((day) => {
          const count = generateSlots(service.schedules, day).length;

          if (count > 0) {
            serviceSlots += count;
            if (!nextDate || day < nextDate) nextDate = day;
          }
        });

        if (serviceSlots > 0) {
          bookableCount += 1;

          service.schedules
            .filter((slot) => slot.available)
            .forEach((slot) => openDays.add(slot.day));

          if (serviceSlots > bestServiceSlots) {
            bestServiceSlots = serviceSlots;
            bestService = service;
          }
        }

        totalSlots += serviceSlots;
      });

      return {
        clinic,
        bestService,
        openDays: openDays.size,
        totalSlots,
        bookableCount,
        nextDate,
      };
    })
    .filter((item) => item.totalSlots > 0 && item.bestService)
    .sort(
      (a, b) =>
        b.openDays - a.openDays ||
        b.totalSlots - a.totalSlots ||
        b.bookableCount - a.bookableCount
    )
    .slice(0, RECOMMEND_TOP);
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

// The Clinic model may have no coordinates, so addresses are looked up here.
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

/*
  Where is each clinic on the map? In order of accuracy:
    1. exact coordinates saved on the clinic by the backend
    2. a previously found spot (cached in this browser)
    3. looked up from the clinic address (OpenStreetMap)
*/
function useClinicCoordinates(clinics) {
  const [coords, setCoords] = useState({});

  useEffect(() => {
    let cancelled = false;

    const initial = {};
    const pending = [];

    clinics.forEach((clinic) => {
      const exact = clinic.coordinate;
      const cached = cachedCoordinate(clinic.address);

      if (exact) {
        initial[clinic.id] = exact;
      } else if (cached) {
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
   NO SIDEWAYS SCROLL
   Stops the page from being dragged left/right (which showed white
   gaps on phones) and paints the page background behind everything
   so any bounce at the top/bottom shows the HIVe cream instead of
   white. Everything is restored when the page is left.
================================================================ */

function useNoSidewaysScroll() {
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;

    const saved = {
      htmlOverflowX: html.style.overflowX,
      bodyOverflowX: body.style.overflowX,
      htmlOverscrollX: html.style.overscrollBehaviorX,
      bodyOverscrollX: body.style.overscrollBehaviorX,
      htmlBg: html.style.backgroundColor,
      bodyBg: body.style.backgroundColor,
      bodyMaxWidth: body.style.maxWidth,
    };

    html.style.overflowX = "hidden";
    body.style.overflowX = "hidden";
    html.style.overscrollBehaviorX = "none";
    body.style.overscrollBehaviorX = "none";
    html.style.backgroundColor = "#EFD8A5";
    body.style.backgroundColor = "#EFD8A5";
    body.style.maxWidth = "100vw";

    return () => {
      html.style.overflowX = saved.htmlOverflowX;
      body.style.overflowX = saved.bodyOverflowX;
      html.style.overscrollBehaviorX = saved.htmlOverscrollX;
      body.style.overscrollBehaviorX = saved.bodyOverscrollX;
      html.style.backgroundColor = saved.htmlBg;
      body.style.backgroundColor = saved.bodyBg;
      body.style.maxWidth = saved.bodyMaxWidth;
    };
  }, []);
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

const PhoneIcon = ({ className = "h-4 w-4 shrink-0" }) => (
  <svg {...iconProps} className={className}>
    <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.2a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z" />
  </svg>
);

const MailIcon = ({ className = "h-4 w-4 shrink-0" }) => (
  <svg {...iconProps} className={className}>
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <path d="m3 7 9 6 9-6" />
  </svg>
);

const ClockIcon = ({ className = "h-4 w-4 shrink-0" }) => (
  <svg {...iconProps} className={className}>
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

const CheckIcon = ({ className = "h-12 w-12" }) => (
  <svg {...iconProps} className={className} strokeWidth={2.2}>
    <circle cx="12" cy="12" r="10" />
    <path d="m8 12.5 2.8 2.8L16 9.5" />
  </svg>
);

const StethoscopeIcon = ({ className = "h-6 w-6" }) => (
  <svg {...iconProps} className={className}>
    <path d="M6 3v6a4 4 0 0 0 8 0V3" />
    <path d="M4 3h4M12 3h4" />
    <path d="M10 13v2a5 5 0 0 0 10 0v-2" />
    <circle cx="20" cy="11" r="2" />
  </svg>
);

const ShieldIcon = ({ className = "h-5 w-5" }) => (
  <svg {...iconProps} className={className}>
    <path d="M12 3 4 6v6c0 5 3.4 8.4 8 9 4.6-.6 8-4 8-9V6l-8-3Z" />
    <path d="m9 12 2 2 4-4" />
  </svg>
);

const ArrowIcon = ({ className = "h-5 w-5" }) => (
  <svg {...iconProps} className={className} strokeWidth={2.4}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

const HistoryIcon = ({ className = "h-5 w-5" }) => (
  <svg {...iconProps} className={className}>
    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
    <path d="M3 3v5h5" />
    <path d="M12 7v5l3 2" />
  </svg>
);

const StarIcon = ({ className = "h-5 w-5" }) => (
  <svg {...iconProps} className={className}>
    <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3Z" />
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
   DOCTOR / CLINIC OWNER CALL-TO-ACTION
   Short and punchy on purpose: one headline, one line, three tiny
   chips and a big button. Shown on the hero image (wide screens) and
   as a compact strip under the hero (smaller screens).
================================================================ */

const DOCTOR_CHIPS = [
  { icon: <PinIcon className="h-4 w-4" />, label: "Get found" },
  { icon: <CalendarIcon className="h-4 w-4" />, label: "Online booking" },
  { icon: <ShieldIcon className="h-4 w-4" />, label: "Verified listing" },
];

function DoctorCtaCard() {
  return (
    <aside
      className="hive-rise relative w-[340px] max-w-full overflow-hidden rounded-[28px] border-4 border-white/90 bg-gradient-to-br from-[#481706]/95 via-[#5F2609]/95 to-[#B2200F]/90 p-6 text-white shadow-[0_10px_0_rgba(0,0,0,0.35)] backdrop-blur-md"
      style={{ animationDelay: "380ms" }}
      aria-label="Invitation for doctors and clinics"
    >
      {/* soft glow in the corner */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-[#F7CA60]/25 blur-2xl"
      />

      <span className="f-head relative inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#F7CA60] to-[#EFAD32] px-4 py-1 text-sm uppercase tracking-wide text-[#481706]">
        <StethoscopeIcon className="h-4 w-4" />
        For doctors &amp; clinics
      </span>

      <h2 className="f-head relative mt-3 text-[30px] leading-[1.1] text-[#FFF3E2]">
        Own a clinic? Get more patients.
      </h2>

      <p className="relative mt-2 text-[15px] font-medium leading-6 text-[#EFD8A5]">
        List your HIV services on HIVe, free.
      </p>

      <ul className="relative mt-4 flex flex-wrap gap-2">
        {DOCTOR_CHIPS.map((chip) => (
          <li
            key={chip.label}
            className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-[#FFF3E2]"
          >
            <span className="text-[#F7CA60]">{chip.icon}</span>
            {chip.label}
          </li>
        ))}
      </ul>

      <a
        href={CLINIC_APPLY_URL}
        className={`hive-glow f-head relative mt-5 flex w-full items-center justify-center gap-2 rounded-full border-2 border-white bg-gradient-to-b from-[#F7CA60] to-[#E28D26] px-7 py-3 text-xl uppercase tracking-wide text-[#481706] ${POP}`}
      >
        Apply your clinic
        <ArrowIcon />
      </a>
    </aside>
  );
}

function DoctorCtaStrip() {
  return (
    <div className="bg-gradient-to-r from-[#481706] via-[#5F2609] to-[#B2200F] px-4 py-5 sm:px-8 xl:hidden">
      <div className="mx-auto flex max-w-5xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3 text-white">
          <span className="shrink-0 rounded-full bg-gradient-to-b from-[#F7CA60] to-[#EFAD32] p-2 text-[#481706]">
            <StethoscopeIcon className="h-5 w-5" />
          </span>

          <div className="min-w-0">
            <p className="f-head text-xl leading-tight text-[#FFF3E2] min-[400px]:text-2xl sm:text-3xl">
              Own a clinic? Get more patients.
            </p>
            <p className="mt-0.5 text-sm font-medium text-[#EFD8A5]">
              List your HIV services on HIVe, free.
            </p>
          </div>
        </div>

        <a
          href={CLINIC_APPLY_URL}
          className={`hive-glow f-head inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-full border-2 border-white bg-gradient-to-b from-[#F7CA60] to-[#E28D26] px-7 py-3 text-lg uppercase tracking-wide text-[#481706] sm:w-auto sm:text-xl ${POP}`}
        >
          Apply your clinic
          <ArrowIcon className="h-5 w-5" />
        </a>
      </div>
    </div>
  );
}

/* ================================================================
   MODAL BEHAVIOR
   Only the top-most modal closes on Escape.
================================================================ */

const modalStack = [];

function useModalBehavior(onClose) {
  const idRef = useRef(null);

  if (idRef.current === null) idRef.current = Symbol("modal");

  // Lock vertical page scroll only (the sideways lock stays untouched).
  useEffect(() => {
    const previous = document.body.style.overflowY;

    document.body.style.overflowY = "hidden";

    return () => {
      document.body.style.overflowY = previous;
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
        <div className="pointer-events-none absolute left-3 top-3 z-[500] max-w-[calc(100%-1.5rem)] rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold text-[#5F2609] shadow">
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
     - Tap the map where you are.
     - Pick Ride/Drive or Walk.
     - The map draws the route to the clinic with turn-by-turn steps.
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

  const pickOnMap = useCallback((point) => {
    setStart({ ...point, label: "Spot you tapped" });
  }, []);

  // Ask the routing service for the way from the start point to the clinic.
  useEffect(() => {
    if (!start || !target) return undefined;

    if (!inCebu(start.lat, start.lng)) {
      setRoute(null);
      setState("error");
      setMessage(
        "That starting point is outside Cebu. Tap where you'll start from in Cebu, or open Google Maps below."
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

  return (
    <div
      className="f-body hive-fade hive-modal fixed inset-0 z-[120] flex items-center justify-center overflow-y-auto bg-[#2D1005]/80 p-2 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="guide-modal-title"
        className="hive-pop my-auto flex max-h-[96dvh] w-full max-w-7xl flex-col overflow-hidden rounded-[22px] border-4 border-white bg-[#FFF9EE] shadow-[0_14px_0_rgba(72,23,6,0.4)] sm:max-h-[94dvh] sm:rounded-[28px]"
      >
        <div className="flex items-start justify-between gap-3 bg-gradient-to-r from-[#481706] via-[#5F2609] to-[#B2200F] px-4 py-4 text-white sm:gap-4 sm:px-8 sm:py-5">
          <div className="min-w-0">
            <span className="f-head inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#F7CA60] to-[#EFAD32] px-3 py-1 text-xs uppercase tracking-wide text-[#481706] sm:px-4 sm:text-sm">
              <NavIcon className="h-4 w-4" />
              Guide Map
            </span>

            <h2
              id="guide-modal-title"
              className="f-head mt-2 break-words text-2xl leading-tight sm:mt-3 sm:text-4xl"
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

        <div className="hive-modal grid flex-1 gap-5 overflow-y-auto p-4 sm:gap-6 sm:p-8 lg:grid-cols-[0.8fr_1.2fr]">
          {/* MAP */}
          <div className="min-w-0 lg:order-2">
            {findingClinic ? (
              <div className="flex h-[260px] flex-col items-center justify-center gap-3 rounded-[22px] bg-[#EFD8A5]/60 p-6 text-center sm:h-[320px]">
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
                height="clamp(280px, 55dvh, 500px)"
              />
            ) : (
              <div className="flex min-h-[260px] flex-col items-center justify-center gap-3 rounded-[22px] bg-[#EFD8A5]/60 p-6 text-center sm:min-h-[320px]">
                <PinIcon className="h-10 w-10 text-[#B2200F]" />
                <p className="max-w-sm text-base font-semibold text-[#5F2609]">
                  Open its address in Google Maps instead.
                </p>

                <a
                  href={googleUrl}
                  target="_blank"
                  rel="noreferrer"
                  className={`f-head inline-flex items-center gap-2 rounded-full border-2 border-white bg-gradient-to-b from-[#CA571F] to-[#B2200F] px-6 py-2.5 text-lg text-white shadow-[0_4px_0_rgba(72,23,6,0.4)] ${POP}`}
                >
                  <NavIcon className="h-4 w-4" />
                  Open in Google Maps
                </a>
              </div>
            )}
          </div>

          {/* CONTROLS + STEPS */}
          <div className="min-w-0 space-y-4 sm:space-y-5 lg:order-1">
            <div className="rounded-[22px] border-2 border-[#E28D26]/30 bg-white p-4 shadow-[0_4px_0_rgba(72,23,6,0.12)]">
              <p className="f-head text-xl text-[#481706]">How will you go?</p>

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
                    className={`f-head flex-1 rounded-full border-2 px-3 py-2 text-base transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:scale-105 active:scale-95 sm:px-4 sm:text-lg ${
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
                  Tap the map where you are and it will draw the way to the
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
                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                  <span className="f-head rounded-full bg-gradient-to-r from-[#B2200F] to-[#CA571F] px-4 py-1.5 text-lg text-white sm:text-xl">
                    {formatDistance(route.distance)}
                  </span>
                  <span className="f-head rounded-full bg-gradient-to-r from-[#EFAD32] to-[#E28D26] px-4 py-1.5 text-lg text-[#481706] sm:text-xl">
                    {formatDuration(route.duration)}
                  </span>
                  <span className="min-w-0 break-words text-sm font-semibold text-[#5F2609]/80">
                    from {start?.label || "your location"}
                  </span>
                </div>

                {route.steps.length > 0 && (
                  <ol className="hive-modal mt-4 max-h-64 space-y-2 overflow-y-auto pr-1">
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

  // Every time of the day INCLUDING the lunch / break tiles (greyed out).
  const allSlots = useMemo(
    () => generateSlots(selectedService.schedules, date, true),
    [selectedService, date]
  );

  // Only the times that can really be booked (no lunch / break).
  const slots = useMemo(
    () => allSlots.filter((slot) => !slot.isBreak),
    [allSlots]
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

    // Lunch / break times (and any time that is no longer open) can never
    // be booked, even if the time was picked before.
    if (!slots.some((slot) => slot.value === time)) {
      setTime("");
      setError(
        "That time is not available (it may be the clinic's lunch break). Please choose another time."
      );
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
      className="f-body hive-fade hive-modal fixed inset-0 z-[110] flex items-center justify-center overflow-y-auto bg-[#2D1005]/80 p-2 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !submitting) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-modal-title"
        className="hive-pop my-auto flex max-h-[96dvh] w-full max-w-6xl flex-col overflow-hidden rounded-[22px] border-4 border-white bg-[#FFF9EE] shadow-[0_14px_0_rgba(72,23,6,0.4)] sm:max-h-[94dvh] sm:rounded-[28px]"
      >
        <div className="flex items-start justify-between gap-3 bg-gradient-to-r from-[#481706] via-[#5F2609] to-[#B2200F] px-4 py-4 text-white sm:gap-4 sm:px-8 sm:py-5">
          <div className="min-w-0">
            <span className="f-head inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#F7CA60] to-[#EFAD32] px-3 py-1 text-xs uppercase tracking-wide text-[#481706] sm:px-4 sm:text-sm">
              <CalendarIcon className="h-4 w-4" />
              Book an appointment
            </span>

            <h2
              id="booking-modal-title"
              className="f-head mt-2 break-words text-2xl leading-tight sm:mt-3 sm:text-4xl"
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

        <div className="hive-modal flex-1 overflow-y-auto">
          {done ? (
            <div className="p-4 text-center sm:p-10">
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
                    <span className="min-w-0 break-words">
                      {done.serviceName} · {done.clinicName}
                    </span>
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

              <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row sm:flex-wrap">
                <button
                  type="button"
                  onClick={() => onGuide(clinic)}
                  className={`f-head flex items-center justify-center gap-2 rounded-full border-2 border-white bg-gradient-to-b from-[#CA571F] to-[#B2200F] px-7 py-3 text-lg text-white shadow-[0_5px_0_rgba(72,23,6,0.4)] ${POP}`}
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
              className="grid gap-5 p-4 sm:gap-6 sm:p-8 lg:grid-cols-[1.05fr_1fr]"
            >
              {/* ============ LEFT: CALENDAR / SERVICES / TIMES ============ */}
              <div className="min-w-0 space-y-5">
                {/* CALENDAR */}
                <div className="rounded-[22px] border-2 border-[#E28D26]/30 bg-white p-3 shadow-[0_4px_0_rgba(72,23,6,0.12)] sm:p-4">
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

                    <p className="f-head text-xl text-[#B2200F] sm:text-2xl">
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

                  <div className="mt-3 grid grid-cols-7 text-center text-[10px] font-bold text-[#CA571F] sm:text-xs">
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
                          className={`mx-auto flex aspect-square w-full max-w-[2.5rem] items-center justify-center rounded-full text-sm font-semibold transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] sm:text-base ${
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
                          className={`max-w-full break-words rounded-full border-2 px-4 py-2 text-sm font-bold transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 ${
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
                      className="grid grid-cols-2 gap-2 min-[420px]:grid-cols-3 sm:grid-cols-4 sm:gap-2.5"
                      role="group"
                      aria-label="Available times"
                    >
                      {allSlots.map((slot) =>
                        slot.isBreak ? (
                          /* LUNCH / BREAK: shown, but can NOT be clicked */
                          <button
                            key={`break-${slot.value}`}
                            type="button"
                            disabled
                            aria-disabled="true"
                            title={`${slot.note} - not available for booking`}
                            className="flex min-h-[46px] cursor-not-allowed flex-col items-center justify-center rounded-full border-2 border-[#9ca3af] bg-[#D6D6D6] px-2 py-1.5 text-sm font-bold text-[#666666] opacity-80"
                          >
                            <span>{slot.label}</span>
                            <span className="text-[10px] font-semibold leading-tight">
                              {slot.note}
                            </span>
                          </button>
                        ) : (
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
                        )
                      )}
                    </div>
                  )}

                  {breakNote && (
                    <p className="mt-3 text-xs font-bold uppercase tracking-wide text-[#481706]">
                      {breakNote} — not available for booking
                    </p>
                  )}
                </div>
              </div>

              {/* ============ RIGHT: CONFIRM YOUR BOOKING ============ */}
              <div className="min-w-0">
                <h3 className="f-head text-2xl text-[#B2200F] sm:text-3xl">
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
                    <label className="block min-w-0">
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

                    <label className="block min-w-0">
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
                          <span className="min-w-0 break-words">
                            {formatLongDate(date)}
                          </span>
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
                      className={`f-head mt-3 flex w-full items-center justify-center gap-2 rounded-full border-2 border-[#481706] bg-white px-5 py-2.5 text-base text-[#481706] shadow-[0_4px_0_rgba(72,23,6,0.2)] hover:bg-[#481706] hover:text-white sm:text-lg ${POP}`}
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
                  className={`f-head mt-5 w-full rounded-full border-2 border-white bg-gradient-to-b from-[#CA571F] to-[#B2200F] px-8 py-3.5 text-lg uppercase tracking-wide text-white shadow-[0_5px_0_rgba(72,23,6,0.4)] disabled:opacity-50 sm:text-xl ${POP}`}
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
   MY APPOINTMENTS (loaded from your Community account)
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
          <p className="break-all text-xs font-bold uppercase tracking-wider text-[#CA571F]">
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
      </div>
    </article>
  );
}

/* ================================================================
   MY APPOINTMENTS MODAL (opened by the "My Appointments" button)
================================================================ */

function AppointmentsModal({
  bookings,
  loading,
  error,
  onRetry,
  onGuide,
  onClose,
}) {
  useModalBehavior(onClose);

  return (
    <div
      className="f-body hive-fade hive-modal fixed inset-0 z-[110] flex items-center justify-center overflow-y-auto bg-[#2D1005]/80 p-2 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="appointments-modal-title"
        className="hive-pop my-auto flex max-h-[96dvh] w-full max-w-6xl flex-col overflow-hidden rounded-[22px] border-4 border-white bg-[#FFF9EE] shadow-[0_14px_0_rgba(72,23,6,0.4)] sm:max-h-[94dvh] sm:rounded-[28px]"
      >
        <div className="flex items-start justify-between gap-3 bg-gradient-to-r from-[#481706] via-[#5F2609] to-[#B2200F] px-4 py-4 text-white sm:gap-4 sm:px-8 sm:py-5">
          <div className="min-w-0">
            <span className="f-head inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#F7CA60] to-[#EFAD32] px-3 py-1 text-xs uppercase tracking-wide text-[#481706] sm:px-4 sm:text-sm">
              <HistoryIcon className="h-4 w-4" />
              Appointment history
            </span>

            <h2
              id="appointments-modal-title"
              className="f-head mt-2 text-2xl sm:mt-3 sm:text-4xl"
            >
              My Appointments
            </h2>

            <p className="mt-2 text-sm font-medium text-[#EFD8A5]/90">
              Linked to your Community account.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close my appointments"
            className={`shrink-0 rounded-full bg-white/10 p-2 hover:bg-white/25 ${POP}`}
          >
            <CloseIcon />
          </button>
        </div>

        <div className="hive-modal flex-1 overflow-y-auto p-4 sm:p-8">
          {loading && (
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <span className="h-9 w-9 animate-spin rounded-full border-4 border-[#EFD8A5] border-t-[#B2200F]" />
              <p className="font-semibold text-[#5F2609]">
                Loading your appointment history...
              </p>
            </div>
          )}

          {!loading && error && (
            <div
              role="alert"
              className="rounded-2xl bg-white p-6 text-center shadow"
            >
              <p className="font-semibold text-[#B2200F]">{error}</p>

              <button
                type="button"
                onClick={onRetry}
                className={`f-head mt-4 rounded-full border-2 border-white bg-gradient-to-b from-[#CA571F] to-[#B2200F] px-7 py-2.5 text-lg text-white shadow-[0_4px_0_rgba(72,23,6,0.4)] ${POP}`}
              >
                Try Again
              </button>
            </div>
          )}

          {!loading && !error && bookings.length === 0 && (
            <div className="rounded-[26px] border-4 border-white bg-gradient-to-b from-white to-[#FFF4D6] px-6 py-10 text-center shadow-[0_10px_0_rgba(72,23,6,0.25)]">
              <CalendarIcon className="mx-auto h-10 w-10 text-[#CA571F]" />

              <h3 className="f-head mt-3 text-2xl text-[#481706]">
                No appointments yet
              </h3>

              <p className="mx-auto mt-2 max-w-md text-base font-medium text-[#5F2609]/80">
                Book a service and your appointment will show up here.
              </p>
            </div>
          )}

          {!loading && bookings.length > 0 && (
            <div className="grid grid-cols-1 gap-5 sm:gap-6 md:grid-cols-2 xl:grid-cols-3">
              {bookings.map((booking) => (
                <AppointmentCard
                  key={booking.ref}
                  booking={booking}
                  onGuide={onGuide}
                />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

/* ================================================================
   SERVICE CARD (one card per service)
   A little bigger than before: more padding, larger text, a 3-line
   description and roomier buttons. Only services that have a
   schedule ever reach this card, so "Book" is always available.
================================================================ */

function ServiceCard({ clinic, service, onBook, onGuide }) {
  const style = getCategoryStyle(service.category);
  const hours = summarizeSchedules(service.schedules);
  const bookable = service.schedules.some((slot) => slot.available);

  return (
    <article
      className={`group relative flex h-full flex-col overflow-hidden rounded-[24px] border-4 border-white bg-gradient-to-b from-white to-[#FFF4D6] shadow-[0_8px_0_rgba(72,23,6,0.28)] ${POP_SOFT}`}
    >
      <span className="hive-shine absolute inset-x-0 top-0 h-2 bg-gradient-to-r from-[#481706] via-[#B2200F] to-[#EFAD32]" />

      <div className="flex flex-1 flex-col p-5 pt-6 sm:p-6 sm:pt-7">
        {/* clinic + category badge */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#CA571F]">
              Clinic
            </p>
            <h3 className="f-head break-words text-lg leading-tight text-[#481706] sm:text-xl">
              {clinic.name}
            </h3>
          </div>

          <span
            className={`shrink-0 rounded-full border-2 border-white px-3 py-1 text-xs font-bold shadow-sm ${style.cls}`}
          >
            {style.label}
          </span>
        </div>

        <div className="my-3 border-t border-dashed border-[#E28D26]/40" />

        {/* service */}
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#CA571F]">
          Service
        </p>
        <h4 className="f-head break-words text-2xl leading-tight text-[#B2200F]">
          {service.name}
        </h4>

        {service.desc && (
          <p className="hive-clamp mt-2.5 break-words text-sm font-medium leading-6 text-[#5F2609]/85">
            {service.desc}
          </p>
        )}

        <ul className="mt-4 space-y-2 text-sm font-medium text-[#5F2609]">
          <li className="flex items-start gap-2.5">
            <PinIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#CA571F]" />
            <span className="min-w-0 break-words">
              {clinic.address || "Address not provided"}
            </span>
          </li>

          {clinic.phone && (
            <li className="flex items-center gap-2.5 text-[#B2200F]">
              <PhoneIcon className="h-4 w-4 shrink-0" />
              <span className="min-w-0 break-all">{clinic.phone}</span>
            </li>
          )}

          {clinic.email && (
            <li className="flex items-center gap-2.5 text-[#B2200F]">
              <MailIcon className="h-4 w-4 shrink-0" />
              <span className="min-w-0 break-all">{clinic.email}</span>
            </li>
          )}

          <li className="flex items-start gap-2.5">
            <ClockIcon className="mt-0.5 h-4 w-4 shrink-0" />
            <span className="min-w-0 break-words">
              {hours || "No operating schedule available"}
            </span>
          </li>
        </ul>
      </div>

      <div className="flex gap-2.5 border-t-2 border-[#E28D26]/20 bg-[#EFD8A5]/40 px-4 py-4">
        <button
          type="button"
          onClick={() => onBook(clinic, service)}
          disabled={!bookable}
          className={`f-head flex min-w-0 flex-1 items-center justify-center gap-2 rounded-full border-2 border-white bg-gradient-to-b from-[#CA571F] to-[#B2200F] px-4 py-2.5 text-base uppercase tracking-wide text-white shadow-[0_4px_0_rgba(72,23,6,0.4)] disabled:cursor-not-allowed disabled:opacity-50 ${POP}`}
        >
          <CalendarIcon className="h-4 w-4 shrink-0" />
          <span className="truncate">
            {bookable ? "Book" : "Not available"}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onGuide(clinic)}
          className={`f-head flex shrink-0 items-center justify-center gap-2 rounded-full border-2 border-[#481706] bg-white px-4 py-2.5 text-base text-[#481706] shadow-[0_4px_0_rgba(72,23,6,0.2)] hover:bg-[#481706] hover:text-white ${POP}`}
        >
          <NavIcon className="h-4 w-4" />
          Guide map
        </button>
      </div>
    </article>
  );
}

/* ================================================================
   RECOMMENDATION PANEL
   Shows the TOP 3 clinics that are the most available for
   appointments. Opened by the "Recommendation" button.
================================================================ */

const RANK_STYLES = [
  "from-[#F7CA60] to-[#E28D26] text-[#481706]",
  "from-[#e5e7eb] to-[#9ca3af] text-[#1f2937]",
  "from-[#E6A672] to-[#B5651D] text-white",
];

function RecommendationPanel({ items, onBook, onGuide, onClose }) {
  return (
    <section
      aria-label="Top recommended clinics"
      className="hive-pop mt-6 rounded-[26px] border-4 border-white bg-gradient-to-br from-[#481706] via-[#5F2609] to-[#B2200F] p-4 text-white shadow-[0_10px_0_rgba(72,23,6,0.35)] sm:p-6"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <span className="f-head inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#F7CA60] to-[#EFAD32] px-3 py-1 text-xs uppercase tracking-wide text-[#481706] sm:text-sm">
            <StarIcon className="h-4 w-4" />
            Recommended for you
          </span>

          <h2 className="f-head mt-2 text-2xl leading-tight text-[#FFF3E2] sm:text-3xl">
            Top {RECOMMEND_TOP} clinics you can book
          </h2>

          <p className="mt-1 text-sm font-medium text-[#EFD8A5]">
            These clinics are open on the most days and have the most free time
            slots in the next {RECOMMEND_WINDOW_DAYS} days.
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close recommendations"
          className={`shrink-0 rounded-full bg-white/10 p-2 hover:bg-white/25 ${POP}`}
        >
          <CloseIcon />
        </button>
      </div>

      {items.length === 0 ? (
        <p className="mt-5 rounded-2xl bg-white/10 px-4 py-6 text-center text-base font-semibold text-[#FFF3E2]">
          No clinic has free appointment slots in the next{" "}
          {RECOMMEND_WINDOW_DAYS} days.
        </p>
      ) : (
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
          {items.map((item, index) => (
            <article
              key={item.clinic.id}
              className="relative flex flex-col overflow-hidden rounded-[20px] border-[3px] border-white bg-gradient-to-b from-white to-[#FFF4D6] p-4 text-[#481706] shadow-[0_6px_0_rgba(0,0,0,0.3)]"
            >
              <span
                className={`f-head absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-gradient-to-b text-lg shadow ${
                  RANK_STYLES[index] || RANK_STYLES[2]
                }`}
                aria-label={`Rank ${index + 1}`}
              >
                {index + 1}
              </span>

              <h3 className="f-head break-words pr-11 text-xl leading-tight text-[#B2200F]">
                {item.clinic.name}
              </h3>

              <p className="mt-1.5 flex items-start gap-2 text-xs font-medium text-[#5F2609]">
                <PinIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#CA571F]" />
                <span className="min-w-0 break-words">
                  {item.clinic.address || "Address not provided"}
                </span>
              </p>

              <ul className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-bold">
                <li className="rounded-full bg-[#d9f5e3] px-2.5 py-1 text-[#1b7f46]">
                  Open {item.openDays} day{item.openDays === 1 ? "" : "s"} / week
                </li>
                <li className="rounded-full bg-[#dbeafe] px-2.5 py-1 text-[#1d4ed8]">
                  {item.totalSlots} free slot{item.totalSlots === 1 ? "" : "s"}
                </li>
                <li className="rounded-full bg-[#fdf0c4] px-2.5 py-1 text-[#a15c07]">
                  {item.bookableCount} bookable service
                  {item.bookableCount === 1 ? "" : "s"}
                </li>
              </ul>

              {item.nextDate && (
                <p className="mt-3 flex items-center gap-2 text-xs font-semibold text-[#5F2609]">
                  <CalendarIcon className="h-3.5 w-3.5 shrink-0 text-[#CA571F]" />
                  Next available: {formatShortDate(item.nextDate)}
                </p>
              )}

              {item.bestService && (
                <p className="mt-1.5 break-words text-xs font-medium text-[#5F2609]/80">
                  Most open service:{" "}
                  <span className="font-bold text-[#481706]">
                    {item.bestService.name}
                  </span>
                </p>
              )}

              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => onBook(item.clinic, item.bestService)}
                  className={`f-head flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full border-2 border-white bg-gradient-to-b from-[#CA571F] to-[#B2200F] px-3 py-2 text-sm uppercase tracking-wide text-white shadow-[0_4px_0_rgba(72,23,6,0.4)] ${POP}`}
                >
                  <CalendarIcon className="h-4 w-4 shrink-0" />
                  <span className="truncate">Book</span>
                </button>

                <button
                  type="button"
                  onClick={() => onGuide(item.clinic)}
                  className={`f-head flex shrink-0 items-center justify-center gap-1.5 rounded-full border-2 border-[#481706] bg-white px-3.5 py-2 text-sm text-[#481706] shadow-[0_4px_0_rgba(72,23,6,0.2)] hover:bg-[#481706] hover:text-white ${POP}`}
                >
                  <NavIcon className="h-3.5 w-3.5" />
                  Guide map
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

/* ================================================================
   CLINIC DIRECTORY (Public + Community)
================================================================ */

function PublicClinicDirectory({ isCommunity = false }) {
  // The page can never be dragged sideways.
  useNoSidewaysScroll();

  const [rawClinics, setRawClinics] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [search, setSearch] = useState("");
  const [showRecommend, setShowRecommend] = useState(false);

  const [bookings, setBookings] = useState([]);
  const [appointmentsLoading, setAppointmentsLoading] = useState(false);
  const [appointmentsError, setAppointmentsError] = useState("");
  const [isAppointmentsOpen, setIsAppointmentsOpen] = useState(false);
  const [bookingTarget, setBookingTarget] = useState(null); // { clinic, service }
  const [guideTarget, setGuideTarget] = useState(null); // { id, name, address }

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

  // Only approved clinics with approved AND scheduled services are kept.
  const clinics = useMemo(() => normalizeClinics(rawClinics), [rawClinics]);
  const coords = useClinicCoordinates(clinics);

  /* ---- recommendation: top 3 most available clinics ---- */

  const recommendations = useMemo(
    () => buildRecommendations(clinics, isCommunity),
    [clinics, isCommunity]
  );

  const toggleRecommend = useCallback(
    () => setShowRecommend((previous) => !previous),
    []
  );

  const closeRecommend = useCallback(() => setShowRecommend(false), []);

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

  // Every approved, scheduled service becomes its own card.
  const serviceListings = useMemo(
    () =>
      filteredClinics.flatMap((clinic) =>
        clinic.services.map((service) => ({ clinic, service }))
      ),
    [filteredClinics]
  );

  /* ---- booking ---- */

  const openBooking = useCallback((clinic, service) => {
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

  const upcomingCount = useMemo(() => {
    const today = toDateInput(new Date());
    return bookings.filter((item) => item.date >= today).length;
  }, [bookings]);

  /* ---- my appointments modal ---- */

  const openAppointments = useCallback(() => {
    setIsAppointmentsOpen(true);
    loadCommunityAppointments();
  }, [loadCommunityAppointments]);

  const closeAppointments = useCallback(() => setIsAppointmentsOpen(false), []);

  /* ---- guide map ---- */

  const openGuide = useCallback((clinic) => {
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

  const resetSearch = () => setSearch("");

  /* ==============================================================
     RENDER
  ============================================================== */

  return (
    <div
      ref={rootRef}
      className="hive-root f-body min-h-[100dvh] w-full overflow-x-hidden bg-[#EFD8A5] text-[#481706]"
    >
      <style>{FONT_IMPORT}</style>
      <style>{PAGE_CSS}</style>

      {/* ================= HERO =================
          The photo is a background; the text sits in normal flow, so the
          hero always grows to fit the text (nothing is ever cut off) and
          always starts below the navbar on every screen size. */}
      <div className="w-full overflow-hidden">
        <section
          className="relative flex min-h-[460px] w-full overflow-hidden sm:min-h-[420px] lg:min-h-[460px] xl:min-h-[620px]"
          style={{ marginTop: -navOffset }}
        >
          <img
            src={clinicTop}
            alt="Community members at an HIV outreach event"
            className="absolute inset-0 block h-full w-full object-cover"
          />

          <div className="absolute inset-0 bg-gradient-to-r from-[#1a0803]/90 via-[#481706]/75 to-[#481706]/45 lg:via-[#481706]/65 lg:to-[#481706]/20" />
          <div className="absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-black/45" />

          <div className="relative z-10 mx-auto flex w-full max-w-none items-center justify-between gap-10 px-4 pb-8 pt-[6.5rem] sm:px-10 sm:pb-10 sm:pt-32 lg:px-16 lg:pb-12 lg:pt-36 xl:px-20 xl:pb-10 xl:pt-32 2xl:px-24">
            {/* LEFT: title */}
            <div className="min-w-0 flex-1">
              <span
                className="f-head hive-rise inline-flex max-w-full rounded-full border-2 border-white/80 bg-gradient-to-r from-[#F7CA60] to-[#EFAD32] px-4 py-1.5 text-sm uppercase tracking-wide text-[#481706] shadow-lg sm:px-5 sm:text-base"
                style={{ animationDelay: "60ms" }}
              >
                {isCommunity
                  ? "HIVe Community Services"
                  : "HIVe Clinic Directory"}
              </span>

              <h1
                className="f-head hive-rise mt-4 break-words bg-gradient-to-b from-[#FFF3E2] via-[#E8C49F] to-[#C18B58] bg-clip-text text-[2rem] uppercase leading-[1.08] text-transparent drop-shadow-[0_5px_8px_rgba(0,0,0,0.9)] min-[400px]:text-4xl sm:text-5xl lg:text-7xl xl:text-6xl 2xl:text-7xl"
                style={{ animationDelay: "160ms" }}
              >
                Find HIV Services Near You in Cebu
              </h1>

              <p
                className="hive-rise mt-4 max-w-xl text-sm font-semibold leading-[1.7] text-[#FFF8EF] [text-shadow:0_2px_5px_rgba(0,0,0,0.95)] sm:text-lg sm:leading-[1.8]"
                style={{ animationDelay: "280ms" }}
              >
                {isCommunity
                  ? "Browse approved clinics, book an appointment with your Community account, and let the guide map show you the way to the clinic."
                  : "Browse clinics, book an appointment without an account, and let the guide map show you the way to the clinic."}
              </p>
            </div>

            {/* RIGHT: doctor invitation (wide screens) */}
            <div className="hidden shrink-0 xl:block">
              <DoctorCtaCard />
            </div>
          </div>
        </section>
      </div>

      {/* Doctor invitation for smaller screens */}
      <DoctorCtaStrip />

      <Divider />

      {/* ================= MAIN (full width) ================= */}
      <div className="w-full bg-gradient-to-b from-[#EFD8A5] via-[#F7CA60]/40 to-[#EFD8A5]">
        <main className="mx-auto w-full max-w-none px-4 pb-10 pt-4 sm:px-8 sm:pt-5 lg:px-14 lg:pb-14 lg:pt-5 xl:px-20">
          {/* (RECOMMENDATION) (SEARCH BAR)  (+ My Appointments for Community) */}
          <Reveal variant="zoom">
            <section
              role="search"
              className="rounded-[28px] border-4 border-white bg-gradient-to-br from-[#F7CA60] via-[#EFAD32] to-[#E28D26] p-3 shadow-[0_10px_0_rgba(72,23,6,0.35)] sm:p-6"
            >
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-4">
                {/* RECOMMENDATION BUTTON */}
                <button
                  type="button"
                  onClick={toggleRecommend}
                  aria-pressed={showRecommend}
                  className={`f-head relative flex w-full shrink-0 items-center justify-center gap-2 rounded-full border-2 border-white px-6 py-3 text-base uppercase tracking-wide shadow-[0_5px_0_rgba(72,23,6,0.45)] sm:py-3.5 sm:text-xl lg:w-auto lg:px-7 ${POP} ${
                    showRecommend
                      ? "bg-[#481706] text-[#F7CA60]"
                      : "bg-gradient-to-b from-[#CA571F] to-[#B2200F] text-white"
                  }`}
                >
                  <StarIcon className="h-5 w-5" />
                  Recommendation
                </button>

                {/* SEARCH BAR */}
                <form
                  onSubmit={(event) => event.preventDefault()}
                  className="flex min-w-0 flex-1 items-center gap-3 rounded-full border-2 border-white bg-white px-4 py-3 text-[#B2200F] shadow-inner transition focus-within:ring-4 focus-within:ring-[#481706]/20 sm:px-5 sm:py-3.5"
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
                    className="w-full min-w-0 bg-transparent text-base font-medium text-[#481706] outline-none placeholder:text-[#5F2609]/50 sm:text-lg"
                  />

                  {search && (
                    <button
                      type="button"
                      onClick={resetSearch}
                      aria-label="Clear search"
                      className="shrink-0 rounded-full p-1 text-[#B2200F] transition hover:scale-125 hover:bg-[#F7CA60]/40"
                    >
                      <CloseIcon />
                    </button>
                  )}
                </form>

                {isCommunity && (
                  <button
                    type="button"
                    onClick={openAppointments}
                    className={`f-head relative flex w-full shrink-0 items-center justify-center gap-2 rounded-full border-2 border-white bg-gradient-to-b from-[#CA571F] to-[#B2200F] px-6 py-3 text-base uppercase tracking-wide text-white shadow-[0_5px_0_rgba(72,23,6,0.45)] sm:py-3.5 sm:text-xl lg:w-auto lg:px-7 ${POP}`}
                  >
                    <HistoryIcon className="h-5 w-5" />
                    My Appointments
                    {upcomingCount > 0 && (
                      <span className="f-head flex h-7 min-w-[28px] items-center justify-center rounded-full bg-white px-2 text-sm text-[#B2200F]">
                        {upcomingCount}
                      </span>
                    )}
                  </button>
                )}
              </div>
            </section>
          </Reveal>

          {/* TOP 3 RECOMMENDED CLINICS (shown when Recommendation is clicked) */}
          {showRecommend && !isLoading && !loadError && (
            <RecommendationPanel
              items={recommendations}
              onBook={openBooking}
              onGuide={openGuide}
              onClose={closeRecommend}
            />
          )}

          {/* RESULTS HEADER */}
          <Reveal>
            <div className="mb-5 mt-8 flex items-center gap-3 sm:mt-10 sm:gap-4">
              <span className="h-9 w-2 shrink-0 rounded-full bg-gradient-to-b from-[#EFAD32] to-[#B2200F]" />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <h2 className="f-head text-2xl text-[#481706] min-[400px]:text-3xl sm:text-4xl">
                    Available Services
                  </h2>

                  {!isLoading && (
                    <span className="f-head rounded-full border-2 border-white bg-gradient-to-b from-[#EFAD32] to-[#CA571F] px-4 py-0.5 text-lg text-white shadow-[0_3px_0_rgba(72,23,6,0.3)]">
                      {serviceListings.length}
                    </span>
                  )}
                </div>

                <p className="mt-0.5 text-base font-medium text-[#5F2609]/80">
                  {isLoading
                    ? "Loading services..."
                    : `${serviceListings.length} service${
                        serviceListings.length === 1 ? "" : "s"
                      } found`}
                </p>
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
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((item) => (
                <div
                  key={item}
                  className="animate-pulse rounded-[24px] border-4 border-white bg-[#FFF9EE] p-6 shadow-[0_8px_0_rgba(72,23,6,0.2)]"
                >
                  <div className="h-9 w-9 rounded-xl bg-[#F7CA60]/45" />
                  <div className="mt-4 h-5 w-2/3 rounded bg-[#EFD8A5]" />
                  <div className="mt-3 h-3.5 w-full rounded bg-[#EFD8A5]/70" />
                  <div className="mt-3 h-3.5 w-3/4 rounded bg-[#EFD8A5]/70" />
                </div>
              ))}
            </div>
          )}

          {/* SERVICE LIST (cards: 1 / 2 / 3 per row) */}
          {!isLoading && !loadError && (
            <>
              {serviceListings.length > 0 ? (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
                  {serviceListings.map(({ clinic, service }, index) => (
                    <Reveal
                      key={`${clinic.id}-${service.id}`}
                      variant={index % 2 === 0 ? "left" : "right"}
                      delay={(index % 3) * 90}
                      className="h-full min-w-0"
                    >
                      <ServiceCard
                        clinic={clinic}
                        service={service}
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
                      ? "There are currently no approved services with a schedule in the HIVe platform."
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
        </main>
      </div>

      {/* ================= MODALS ================= */}
      {isCommunity && isAppointmentsOpen && (
        <AppointmentsModal
          bookings={sortedBookings}
          loading={appointmentsLoading}
          error={appointmentsError}
          onRetry={loadCommunityAppointments}
          onGuide={openGuide}
          onClose={closeAppointments}
        />
      )}

      {bookingTarget && (
        <BookingModal
          clinic={bookingTarget.clinic}
          service={bookingTarget.service}
          coord={coords[bookingTarget.clinic.id]}
          existing={bookings}
          isCommunity={isCommunity}
          onClose={closeBooking}
          onBooked={addBooking}
          onGuide={openGuide}
        />
      )}

      {guideTarget && (
        <GuideMapModal
          clinic={guideTarget}
          coord={guideCoord}
          onClose={closeGuide}
        />
      )}

      {/* ================= FOOTER ================= */}
      <PublicFooter />
    </div>
  );
}

export default PublicClinicDirectory;