import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { API_BASE } from "../../UserContext";

/*
  CLINIC PALETTE
  #FF3D3D bright red   #1A1A1A near black   #FFE4E1 soft pink
  #B22222 dark red     #E0E0E0 light grey   (#FFF5F3 = pink tint)
*/

const API_BASE_URL = (API_BASE || "").replace(/\/+$/, "");

const FOCUS =
  "focus:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3D3D]/30";

// How many characters of a service description show before "Show more".
const DESCRIPTION_PREVIEW_LENGTH = 110;

// How many clinic cards show at first, and how many more each "Show more" adds.
const CLINICS_PAGE_SIZE = 12;

// ======================================================
// CONSTANTS
// ======================================================
const weekDays = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const categoryLabels = {
  testing: "HIV Testing",
  consultation: "Consultation",
  prevention: "Prevention",
  treatment: "Treatment and Care",
  other: "Other Services",
};

const sortOptions = [
  { value: "name-asc", label: "Name (A–Z)" },
  { value: "name-desc", label: "Name (Z–A)" },
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
];

const detailOptions = [
  { value: "all", label: "All clinics" },
  { value: "description", label: "With description" },
  { value: "contact", label: "With contact info" },
  { value: "address", label: "With address" },
];

// Card colors, all taken from the clinic palette.
const palettes = {
  crimson: {
    bar: "bg-[#B22222]",
    frame: "border-[#B22222]",
    body: "bg-[#FFF5F3]",
    title: "text-[#B22222]",
    text: "text-[#1A1A1A]",
    pill: "border-[#B22222] text-[#B22222]",
    link: "text-[#B22222] hover:text-[#1A1A1A]",
    button:
      "border-[#B22222] bg-[#B22222] text-white hover:bg-[#1A1A1A] hover:border-[#1A1A1A] focus:ring-[#FF3D3D]/30",
    divider: "border-[#FFE4E1]",
  },
  bright: {
    bar: "bg-[#FF3D3D]",
    frame: "border-[#FF3D3D]",
    body: "bg-[#FFE4E1]",
    title: "text-[#B22222]",
    text: "text-[#1A1A1A]",
    pill: "border-[#FF3D3D] text-[#B22222]",
    link: "text-[#B22222] hover:text-[#1A1A1A]",
    button:
      "border-[#FF3D3D] bg-[#FF3D3D] text-white hover:bg-[#B22222] hover:border-[#B22222] focus:ring-[#FF3D3D]/30",
    divider: "border-[#FF3D3D]/25",
  },
  dark: {
    bar: "bg-[#1A1A1A]",
    frame: "border-[#1A1A1A]",
    body: "bg-white",
    title: "text-[#1A1A1A]",
    text: "text-[#1A1A1A]",
    pill: "border-[#1A1A1A] text-[#1A1A1A]",
    link: "text-[#B22222] hover:text-[#1A1A1A]",
    button:
      "border-[#1A1A1A] bg-[#1A1A1A] text-white hover:bg-[#B22222] hover:border-[#B22222] focus:ring-[#1A1A1A]/20",
    divider: "border-[#E0E0E0]",
  },
  soft: {
    bar: "bg-[#E0E0E0]",
    frame: "border-[#E0E0E0]",
    body: "bg-[#FFF5F3]",
    title: "text-[#B22222]",
    text: "text-[#1A1A1A]",
    pill: "border-[#B22222]/50 text-[#B22222]",
    link: "text-[#B22222] hover:text-[#1A1A1A]",
    button:
      "border-[#B22222] bg-white text-[#B22222] hover:bg-[#FFE4E1] focus:ring-[#FF3D3D]/30",
    divider: "border-[#E0E0E0]",
  },
};

const clinicPaletteOrder = ["crimson", "bright", "dark", "soft"];
const servicePaletteOrder = ["bright", "dark", "soft", "crimson"];

// ======================================================
// HELPERS
// ======================================================
function getErrorMessage(result, fallback) {
  if (!result || typeof result !== "object") return fallback;
  if (result.message) return result.message;
  if (result.detail) return result.detail;
  return fallback;
}

// Only an approved (Active) clinic is a Registered Clinic.
function getClinicState(clinic) {
  const status = String(clinic?.clinic_status || "pending").toLowerCase();
  if (["approved", "active", "verified"].includes(status)) return "active";
  if (["rejected", "declined", "disapproved", "inactive"].includes(status)) {
    return "rejected";
  }
  return "pending";
}

function hasText(value) {
  return String(value ?? "").trim().length > 0;
}

// Lower-case text used by the clinic search box.
function getClinicSearchText(clinic) {
  return [
    clinic?.clinic_name,
    clinic?.clinic_address,
    clinic?.clinic_contact_info,
    clinic?.clinic_desc,
    clinic?.clinic_id,
  ]
    .map((value) => String(value ?? ""))
    .join(" ")
    .toLowerCase();
}

function getServiceId(service) {
  return service?.id ?? service?.service_id;
}

function getServiceOwnerId(service) {
  if (service?.clinic_id !== undefined && service?.clinic_id !== null) {
    return service.clinic_id;
  }
  const clinic = service?.clinic;
  if (clinic && typeof clinic === "object") return clinic.clinic_id ?? clinic.id;
  return clinic ?? undefined;
}

function getCategoryLabel(category) {
  const key = String(category || "other").toLowerCase();
  return categoryLabels[key] || String(category).replaceAll("_", " ");
}

function getServiceStatusLabel(status) {
  const normalized = String(status || "pending").toLowerCase();
  if (normalized === "approved") return "Active";
  if (normalized === "rejected") return "Rejected";
  return "Pending";
}

function formatTime(value) {
  if (!value) return "—";
  const [h, m] = String(value).split(":");
  const hour = Number(h);
  if (Number.isNaN(hour)) return String(value);
  const suffix = hour >= 12 ? "PM" : "AM";
  return `${hour % 12 || 12}:${(m || "00").slice(0, 2)} ${suffix}`;
}

function normalizeDay(value) {
  const text = String(value || "").trim().toLowerCase();
  if (!text) return "";
  return (
    weekDays.find(
      (day) =>
        day.toLowerCase() === text ||
        day.slice(0, 3).toLowerCase() === text.slice(0, 3)
    ) || ""
  );
}

// ["Monday","Tuesday","Wednesday","Thursday","Friday"] -> "Mon–Fri"
function formatDayRuns(days) {
  const indexes = [...new Set(days.map((day) => weekDays.indexOf(day)))]
    .filter((index) => index >= 0)
    .sort((a, b) => a - b);

  const runs = [];
  indexes.forEach((index) => {
    const last = runs[runs.length - 1];
    if (last && last[last.length - 1] === index - 1) last.push(index);
    else runs.push([index]);
  });

  return runs
    .map((run) =>
      run.length >= 3
        ? `${weekDays[run[0]].slice(0, 3)}–${weekDays[run[run.length - 1]].slice(0, 3)}`
        : run.map((index) => weekDays[index].slice(0, 3)).join(", ")
    )
    .join(", ");
}

// Groups slots that share the same time and note, then shortens the days.
function buildScheduleGroups(slots) {
  const groups = new Map();

  (Array.isArray(slots) ? slots : []).forEach((slot) => {
    const day = normalizeDay(slot.day_of_week ?? slot.day);
    if (!day) return;

    const start = String(slot.start_time || "").slice(0, 5);
    const end = String(slot.end_time || "").slice(0, 5);
    const available = slot.is_available ?? true;
    const note = String(slot.note || "").trim();
    const key = [start, end, available, note].join("|");

    if (!groups.has(key)) {
      groups.set(key, { start, end, available, note, days: new Set() });
    }
    groups.get(key).days.add(day);
  });

  return [...groups.values()]
    .map((group) => ({
      days: formatDayRuns([...group.days]),
      firstDay: Math.min(...[...group.days].map((day) => weekDays.indexOf(day))),
      start: group.start,
      time: `${formatTime(group.start)} – ${formatTime(group.end)}`,
      note: group.note,
      available: group.available,
    }))
    .sort((a, b) => a.firstDay - b.firstDay || a.start.localeCompare(b.start));
}

// ---------- documents ----------
function resolveUrl(url) {
  if (!url) return "";
  try {
    return new URL(url, API_BASE_URL || window.location.origin).href;
  } catch {
    return String(url);
  }
}

function getDocUrl(raw) {
  if (!raw) return "";
  if (typeof raw === "string") return resolveUrl(raw);

  const url =
    raw.file_url ||
    raw.url ||
    raw.file ||
    raw.image ||
    raw.document ||
    raw.proof_url ||
    raw.photo ||
    "";

  return typeof url === "string" ? resolveUrl(url) : "";
}

function getDocName(raw, url) {
  if (raw && typeof raw === "object") {
    const name =
      raw.original_name || raw.file_name || raw.name || raw.title || "";
    if (name) return String(name);
  }

  try {
    const last = new URL(url).pathname.split("/").filter(Boolean).pop();
    return last ? decodeURIComponent(last) : "Document";
  } catch {
    return "Document";
  }
}

function getDocKind(url) {
  const path = String(url).split("?")[0].toLowerCase();
  if (/\.(png|jpe?g|gif|webp|bmp)$/.test(path)) return "image";
  if (/\.pdf$/.test(path)) return "pdf";
  return "file";
}

function collectDocs(rawList, label) {
  const seen = new Set();
  const docs = [];

  rawList.forEach((raw) => {
    const url = getDocUrl(raw);
    if (!url || seen.has(url)) return;
    seen.add(url);
    docs.push({ url, name: getDocName(raw, url), kind: getDocKind(url), label });
  });

  return docs;
}

function getClinicDocs(clinic, updates) {
  const own = [
    clinic?.proof_document,
    clinic?.proof_url,
    clinic?.proof_document_url,
    clinic?.proof,
    ...(Array.isArray(clinic?.documents) ? clinic.documents : []),
  ];

  const fromUpdates = (updates || []).map((update) => update.proof_url ?? update.proof_document);

  return [
    ...collectDocs(own, "Registration document"),
    ...collectDocs(fromUpdates, "Clinic update document"),
  ];
}

function getServiceDocs(service) {
  return collectDocs(Array.isArray(service?.documents) ? service.documents : [], "Service document");
}

// ======================================================
// SMALL COMPONENTS
// ======================================================
function FileIcon({ size = 30 }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
      <path d="M14 2v6h6M8 13h8M8 17h8" />
    </svg>
  );
}

function ExternalIcon({ size = 14 }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M15 3h6v6" />
      <path d="M10 14 21 3" />
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    </svg>
  );
}

function ExpandIcon({ size = 14 }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M15 3h6v6" />
      <path d="M9 21H3v-6" />
      <path d="M21 3l-7 7" />
      <path d="M3 21l7-7" />
    </svg>
  );
}

function SearchIcon({ size = 18 }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

function Spinner({ label }) {
  return (
    <div className="flex flex-col items-center gap-3 py-14">
      <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#E0E0E0] border-t-[#B22222]" />
      <p className="text-sm text-[#1A1A1A]/60">{label}</p>
    </div>
  );
}

function InfoRow({ label, value, palette }) {
  return (
    <div>
      <dt className={`text-xs font-semibold uppercase tracking-wider opacity-60 ${palette.text}`}>
        {label}
      </dt>
      <dd className={`mt-0.5 whitespace-pre-wrap break-words text-sm leading-relaxed ${palette.text}`}>
        {value || "Not provided"}
      </dd>
    </div>
  );
}

// Long service descriptions show a short preview with a Show more / Show less toggle.
function ServiceDescription({ text, palette }) {
  const [expanded, setExpanded] = useState(false);

  const full = String(text || "").trim();
  if (!full) {
    return (
      <p className={`mb-4 mt-2 text-sm leading-relaxed ${palette.text}`}>
        No description provided.
      </p>
    );
  }

  const isLong = full.length > DESCRIPTION_PREVIEW_LENGTH;
  const shown =
    isLong && !expanded
      ? `${full.slice(0, DESCRIPTION_PREVIEW_LENGTH).trimEnd()}…`
      : full;

  return (
    <div className="mb-4 mt-2">
      <p className={`whitespace-pre-wrap break-words text-sm leading-relaxed ${palette.text}`}>
        {shown}
      </p>

      {isLong && (
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          aria-expanded={expanded}
          className={`mt-1 text-xs font-semibold underline underline-offset-2 transition ${palette.link} ${FOCUS} rounded`}
        >
          {expanded ? "Show less" : "Show more"}
        </button>
      )}
    </div>
  );
}

// ---------- documents pop-up pieces ----------
function KindBadge({ kind }) {
  const label = kind === "image" ? "Image" : kind === "pdf" ? "PDF" : "File";
  return (
    <span className="rounded-md bg-[#1A1A1A]/80 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white backdrop-blur-sm">
      {label}
    </span>
  );
}

function DocumentCard({ doc, onPreview }) {
  const isImage = doc.kind === "image";

  const thumbnail = (
    <>
      {isImage ? (
        <img
          src={doc.url}
          alt={doc.name}
          loading="lazy"
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />
      ) : (
        <div className="flex flex-col items-center gap-2 text-[#B22222]">
          <FileIcon size={38} />
          <span className="text-xs font-semibold">
            {doc.kind === "pdf" ? "PDF document" : "File"}
          </span>
        </div>
      )}

      <span className="absolute left-2 top-2">
        <KindBadge kind={doc.kind} />
      </span>

      {isImage && (
        <span className="absolute inset-0 flex items-center justify-center bg-[#1A1A1A]/0 opacity-0 transition group-hover:bg-[#1A1A1A]/35 group-hover:opacity-100">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#1A1A1A] shadow">
            <ExpandIcon /> Preview
          </span>
        </span>
      )}
    </>
  );

  const thumbClass = `group relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden bg-[#FFE4E1] ${FOCUS}`;

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-[#E0E0E0] bg-white transition hover:border-[#FF3D3D]/60 hover:shadow-md">
      {isImage ? (
        <button
          type="button"
          onClick={() => onPreview(doc)}
          className={thumbClass}
          aria-label={`Preview ${doc.name}`}
        >
          {thumbnail}
        </button>
      ) : (
        <a href={doc.url} target="_blank" rel="noreferrer" className={thumbClass} aria-label={`Open ${doc.name}`}>
          {thumbnail}
        </a>
      )}

      <div className="flex flex-1 flex-col gap-1 p-3">
        <p className="truncate text-sm font-semibold text-[#1A1A1A]" title={doc.name}>
          {doc.name}
        </p>
        <p className="truncate text-xs text-[#1A1A1A]/55">{doc.label}</p>

        <a
          href={doc.url}
          target="_blank"
          rel="noreferrer"
          className={`mt-2 inline-flex w-fit items-center gap-1.5 rounded-full border border-[#E0E0E0] px-3 py-1 text-xs font-semibold text-[#B22222] transition hover:border-[#B22222] hover:bg-[#FFE4E1] ${FOCUS}`}
        >
          <ExternalIcon /> Open in new tab
        </a>
      </div>
    </article>
  );
}

function DocumentGroup({ title, caption, docs, emptyText, onPreview }) {
  return (
    <section>
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E0E0E0] pb-2">
        <div className="min-w-0">
          <h3 className="break-words text-base font-semibold text-[#1A1A1A]">{title}</h3>
          {caption && <p className="text-xs text-[#1A1A1A]/55">{caption}</p>}
        </div>
        <span className="rounded-full bg-[#FFE4E1] px-2.5 py-0.5 text-xs font-semibold text-[#B22222]">
          {docs.length} {docs.length === 1 ? "file" : "files"}
        </span>
      </div>

      {docs.length > 0 ? (
        <div className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(min(100%,200px),1fr))] gap-4">
          {docs.map((doc, index) => (
            <DocumentCard key={`${doc.url}-${index}`} doc={doc} onPreview={onPreview} />
          ))}
        </div>
      ) : (
        <div className="mt-4 flex flex-col items-center gap-2 rounded-2xl border border-dashed border-[#E0E0E0] bg-[#FFF5F3] px-4 py-8 text-center">
          <span className="text-[#B22222]/70">
            <FileIcon size={28} />
          </span>
          <p className="text-sm text-[#1A1A1A]/60">{emptyText}</p>
        </div>
      )}
    </section>
  );
}

function FilterChip({ active, onClick, children, count }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex max-w-full items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-semibold transition ${FOCUS} ${
        active
          ? "border-[#B22222] bg-[#B22222] text-white shadow-sm"
          : "border-[#E0E0E0] bg-white text-[#1A1A1A] hover:border-[#FF3D3D] hover:bg-[#FFE4E1]"
      }`}
    >
      <span className="truncate">{children}</span>
      <span
        className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
          active ? "bg-white/20 text-white" : "bg-[#FFE4E1] text-[#B22222]"
        }`}
      >
        {count}
      </span>
    </button>
  );
}

// Search box, filter and sort for the clinic list.
function ClinicToolbar({
  search,
  onSearchChange,
  detailFilter,
  onDetailChange,
  sort,
  onSortChange,
  shownCount,
  totalCount,
  hasActiveFilters,
  onClear,
}) {
  const selectClass = `w-full rounded-full border border-[#E0E0E0] bg-white px-4 py-2.5 text-sm font-semibold text-[#1A1A1A] transition hover:border-[#FF3D3D] ${FOCUS}`;

  return (
    <section
      aria-label="Search and filter clinics"
      className="mb-6 rounded-2xl border border-[#E0E0E0] bg-white p-4 shadow-sm sm:p-5"
    >
      <div className="grid gap-3 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
        {/* Search */}
        <div className="relative">
          <label htmlFor="clinic-search" className="sr-only">
            Search clinics
          </label>
          <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#1A1A1A]/50">
            <SearchIcon />
          </span>
          <input
            id="clinic-search"
            type="search"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search by name, address, contact or description"
            autoComplete="off"
            className={`w-full rounded-full border border-[#E0E0E0] bg-white py-2.5 pl-11 pr-10 text-sm text-[#1A1A1A] placeholder:text-[#1A1A1A]/45 transition hover:border-[#FF3D3D] ${FOCUS}`}
          />
          {search && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Clear search"
              className={`absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-lg leading-none text-[#1A1A1A]/60 transition hover:bg-[#FFE4E1] hover:text-[#B22222] ${FOCUS}`}
            >
              ×
            </button>
          )}
        </div>

        {/* Filter */}
        <div>
          <label htmlFor="clinic-filter" className="sr-only">
            Filter clinics
          </label>
          <select
            id="clinic-filter"
            value={detailFilter}
            onChange={(event) => onDetailChange(event.target.value)}
            className={selectClass}
          >
            {detailOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {/* Sort */}
        <div>
          <label htmlFor="clinic-sort" className="sr-only">
            Sort clinics
          </label>
          <select
            id="clinic-sort"
            value={sort}
            onChange={(event) => onSortChange(event.target.value)}
            className={selectClass}
          >
            {sortOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-[#1A1A1A]/70" role="status" aria-live="polite">
          Showing <span className="font-semibold text-[#B22222]">{shownCount}</span> of{" "}
          <span className="font-semibold text-[#1A1A1A]">{totalCount}</span>{" "}
          {totalCount === 1 ? "clinic" : "clinics"}
        </p>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onClear}
            className={`rounded-full border border-[#E0E0E0] px-4 py-1.5 text-xs font-semibold text-[#B22222] transition hover:border-[#B22222] hover:bg-[#FFE4E1] ${FOCUS}`}
          >
            Clear search and filters
          </button>
        )}
      </div>
    </section>
  );
}

// Full-screen image preview.
function ImageLightbox({ doc, onClose }) {
  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-[#1A1A1A]/90 p-3 backdrop-blur-sm sm:p-8"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={`Preview of ${doc.name}`}
    >
      <div className="flex max-h-full w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-[#E0E0E0] px-4 py-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-[#1A1A1A]" title={doc.name}>
              {doc.name}
            </p>
            <p className="truncate text-xs text-[#1A1A1A]/55">{doc.label}</p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <a
              href={doc.url}
              target="_blank"
              rel="noreferrer"
              className={`hidden items-center gap-1.5 rounded-full border-2 border-[#1A1A1A] px-4 py-1.5 text-xs font-semibold text-[#1A1A1A] transition hover:bg-[#1A1A1A] hover:text-white sm:inline-flex ${FOCUS}`}
            >
              <ExternalIcon /> Open original
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className={`flex h-9 w-9 items-center justify-center rounded-full text-2xl leading-none text-[#1A1A1A] transition hover:bg-[#FFE4E1] ${FOCUS}`}
            >
              ×
            </button>
          </div>
        </div>

        <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto bg-[#1A1A1A]/5 p-3 sm:p-5">
          <img
            src={doc.url}
            alt={doc.name}
            className="max-h-[75vh] max-w-full rounded-lg object-contain"
          />
        </div>
      </div>
    </div>
  );
}

// The X icon in the header is the only close control. A footer is shown only
// when the pop-up has extra actions to offer.
function ModalShell({ titleId, title, subtitle, onClose, children, footer, maxWidth = "max-w-5xl", z = "z-50" }) {
  return (
    <div
      className={`fixed inset-0 ${z} flex items-center justify-center overflow-y-auto bg-[#1A1A1A]/60 p-3 backdrop-blur-sm sm:p-6`}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`my-auto flex max-h-[92vh] w-full ${maxWidth} flex-col overflow-hidden rounded-2xl bg-white shadow-2xl`}
      >
        <div className="flex items-start justify-between gap-4 bg-gradient-to-r from-[#1A1A1A] to-[#B22222] px-5 py-4 sm:px-7">
          <div className="min-w-0">
            <h2 id={titleId} className="break-words text-lg font-bold tracking-tight text-white sm:text-xl">
              {title}
            </h2>
            {subtitle && <p className="mt-1 text-sm text-white/80">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-2xl leading-none text-white transition hover:bg-white/15 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/40"
          >
            ×
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-7">{children}</div>

        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#E0E0E0] bg-[#FFF5F3] px-5 py-4 sm:px-7">
            {footer}
          </div>
        )}
      </section>
    </div>
  );
}

// ======================================================
// MAIN PAGE
// ======================================================
function ClinicProfile() {
  const [clinics, setClinics] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  // Clinic list search, filter, sort and paging
  const [clinicSearch, setClinicSearch] = useState("");
  const [detailFilter, setDetailFilter] = useState("all");
  const [clinicSort, setClinicSort] = useState("name-asc");
  const [visibleCount, setVisibleCount] = useState(CLINICS_PAGE_SIZE);

  // Services modal
  const [serviceClinic, setServiceClinic] = useState(null);
  const [services, setServices] = useState([]);
  const [schedulesByService, setSchedulesByService] = useState({});
  const [isLoadingServices, setIsLoadingServices] = useState(false);
  const [servicesError, setServicesError] = useState("");

  // Documents modal
  const [docsClinic, setDocsClinic] = useState(null);
  const [docsServices, setDocsServices] = useState([]);
  const [docsUpdates, setDocsUpdates] = useState([]);
  const [isLoadingDocs, setIsLoadingDocs] = useState(false);
  const [docsError, setDocsError] = useState("");
  const [docsFilter, setDocsFilter] = useState("all");
  const [previewDoc, setPreviewDoc] = useState(null);

  // Ignores answers that arrive after the modal was closed or switched.
  const servicesRequest = useRef(0);
  const docsRequest = useRef(0);

  useEffect(() => {
    document.title = "Registered Clinic Info | HIVe";
  }, []);

  // Professional typeface (Inter)
  useEffect(() => {
    const id = "inter-font";
    if (document.getElementById(id)) return;
    const link = document.createElement("link");
    link.id = id;
    link.rel = "stylesheet";
    link.href =
      "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap";
    document.head.appendChild(link);
  }, []);

  // ---------------------------------------------------------
  // Clinics
  // ---------------------------------------------------------
  const fetchClinics = useCallback(async () => {
    setIsLoading(true);
    setLoadError("");

    try {
      const response = await fetch(`${API_BASE_URL}/public_hive/clinics/`, {
        method: "GET",
        credentials: "include",
        headers: { Accept: "application/json" },
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok || !result.success) {
        if (response.status === 401 || response.status === 403) {
          throw new Error("Your session may have expired, or you are not authorized to view clinics.");
        }
        throw new Error(getErrorMessage(result, "Unable to load clinic records."));
      }

      setClinics(Array.isArray(result.clinics) ? result.clinics : []);
    } catch (error) {
      setLoadError(error.message || "Unable to connect to the server. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchClinics();
  }, [fetchClinics]);

  const registeredClinics = useMemo(
    () => clinics.filter((clinic) => getClinicState(clinic) === "active"),
    [clinics]
  );

  // Search + filter + sort applied to the registered clinics.
  const filteredClinics = useMemo(() => {
    const query = clinicSearch.trim().toLowerCase();
    const terms = query ? query.split(/\s+/) : [];

    const matches = registeredClinics.filter((clinic) => {
      if (detailFilter === "description" && !hasText(clinic.clinic_desc)) return false;
      if (detailFilter === "contact" && !hasText(clinic.clinic_contact_info)) return false;
      if (detailFilter === "address" && !hasText(clinic.clinic_address)) return false;

      if (terms.length === 0) return true;
      const haystack = getClinicSearchText(clinic);
      return terms.every((term) => haystack.includes(term));
    });

    const byName = (a, b) =>
      String(a.clinic_name || "").localeCompare(String(b.clinic_name || ""), undefined, {
        sensitivity: "base",
      });
    const byId = (a, b) => Number(a.clinic_id) - Number(b.clinic_id);

    const sorted = [...matches];
    if (clinicSort === "name-desc") sorted.sort((a, b) => byName(b, a));
    else if (clinicSort === "newest") sorted.sort((a, b) => byId(b, a));
    else if (clinicSort === "oldest") sorted.sort(byId);
    else sorted.sort(byName);

    return sorted;
  }, [registeredClinics, clinicSearch, detailFilter, clinicSort]);

  const visibleClinics = filteredClinics.slice(0, visibleCount);
  const hasActiveFilters =
    clinicSearch.trim() !== "" || detailFilter !== "all" || clinicSort !== "name-asc";

  const handleSearchChange = (value) => {
    setClinicSearch(value);
    setVisibleCount(CLINICS_PAGE_SIZE);
  };

  const handleDetailChange = (value) => {
    setDetailFilter(value);
    setVisibleCount(CLINICS_PAGE_SIZE);
  };

  const handleSortChange = (value) => {
    setClinicSort(value);
    setVisibleCount(CLINICS_PAGE_SIZE);
  };

  const clearClinicFilters = () => {
    setClinicSearch("");
    setDetailFilter("all");
    setClinicSort("name-asc");
    setVisibleCount(CLINICS_PAGE_SIZE);
  };

  // ---------------------------------------------------------
  // Services and schedules
  // ---------------------------------------------------------
  const fetchServices = useCallback(async (clinic) => {
    const response = await fetch(
      `${API_BASE_URL}/public_hive/clinic-services/?clinic_id=${clinic.clinic_id}`,
      {
        method: "GET",
        credentials: "include",
        headers: { Accept: "application/json" },
      }
    );

    const result = await response.json().catch(() => ({}));

    if (!response.ok || !result.success) {
      if (response.status === 401) {
        throw new Error("You are not authenticated. Please sign in again.");
      }
      throw new Error(getErrorMessage(result, "Unable to retrieve the services of this clinic."));
    }

    const list = Array.isArray(result.services) ? result.services : [];

    // If the API says which clinic owns each service, keep only this clinic's.
    const hasOwner = list.some((service) => getServiceOwnerId(service) !== undefined);

    return hasOwner
      ? list.filter((service) => String(getServiceOwnerId(service)) === String(clinic.clinic_id))
      : list;
  }, []);

  const fetchSchedule = useCallback(async (service, clinic) => {
    const fallback = Array.isArray(service.schedules)
      ? service.schedules
      : [];

    const serviceId = getServiceId(service);

    if (
      serviceId === undefined ||
      serviceId === null ||
      !clinic?.clinic_id
    ) {
      return fallback;
    }

    try {
      const response = await fetch(
        `${API_BASE_URL}/public_hive/clinic-services/${serviceId}/schedules/?clinic_id=${encodeURIComponent(
          clinic.clinic_id
        )}`,
        {
          method: "GET",
          credentials: "include",
          headers: {
            Accept: "application/json",
          },
        }
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok || result.success === false) {
        console.error(
          "Unable to load clinic service schedules:",
          result.message || response.status
        );
        return fallback;
      }

      if (Array.isArray(result.schedules)) {
        return result.schedules;
      }

      if (Array.isArray(result)) {
        return result;
      }

      return fallback;
    } catch (error) {
      console.error("Schedule loading error:", error);
      return fallback;
    }
  }, []);

  const openServices = async (clinic) => {
    const requestId = ++servicesRequest.current;

    setServiceClinic(clinic);
    setServices([]);
    setSchedulesByService({});
    setServicesError("");
    setIsLoadingServices(true);

    try {
      const list = await fetchServices(clinic);
      if (requestId !== servicesRequest.current) return;

      setServices(list);

      const entries = await Promise.all(
        list.map(async (service) => [
          getServiceId(service),
          await fetchSchedule(service, clinic),
        ])
      );
      if (requestId !== servicesRequest.current) return;

      setSchedulesByService(Object.fromEntries(entries));
    } catch (error) {
      if (requestId === servicesRequest.current) {
        setServicesError(error.message || "Unable to load services.");
      }
    } finally {
      if (requestId === servicesRequest.current) setIsLoadingServices(false);
    }
  };

  const closeServices = () => {
    servicesRequest.current += 1;
    setServiceClinic(null);
    setServices([]);
    setSchedulesByService({});
    setServicesError("");
    setIsLoadingServices(false);
  };

  // ---------------------------------------------------------
  // Documents (clinic + services + clinic updates)
  // ---------------------------------------------------------
  const openDocuments = async (clinic) => {
    const requestId = ++docsRequest.current;

    setDocsClinic(clinic);
    setDocsServices([]);
    setDocsUpdates([]);
    setDocsError("");
    setDocsFilter("all");
    setPreviewDoc(null);
    setIsLoadingDocs(true);

    const problems = [];

    const loadUpdates = async () => {
      try {
        const response = await fetch(
          `${API_BASE_URL}/public_hive/clinic-updates/?clinic_id=${clinic.clinic_id}`,
          {
            method: "GET",
            credentials: "include",
            headers: { Accept: "application/json" },
          }
        );
        const result = await response.json().catch(() => ({}));
        if (!response.ok || !result.success) throw new Error();
        return Array.isArray(result.updates) ? result.updates : [];
      } catch {
        problems.push("clinic update documents");
        return [];
      }
    };

    const loadServices = async () => {
      try {
        return await fetchServices(clinic);
      } catch {
        problems.push("service documents");
        return [];
      }
    };

    const [updates, serviceList] = await Promise.all([loadUpdates(), loadServices()]);

    if (requestId !== docsRequest.current) return;

    setDocsUpdates(updates);
    setDocsServices(serviceList);
    if (problems.length > 0) {
      setDocsError(`Some files could not be loaded (${problems.join(" and ")}).`);
    }
    setIsLoadingDocs(false);
  };

  const closeDocuments = () => {
    docsRequest.current += 1;
    setDocsClinic(null);
    setDocsServices([]);
    setDocsUpdates([]);
    setDocsError("");
    setDocsFilter("all");
    setPreviewDoc(null);
    setIsLoadingDocs(false);
  };

  // Escape closes the top-most layer: image preview, then documents, then services.
  useEffect(() => {
    if (!serviceClinic && !docsClinic && !previewDoc) return undefined;

    const handleEscape = (event) => {
      if (event.key !== "Escape") return;
      if (previewDoc) setPreviewDoc(null);
      else if (docsClinic) closeDocuments();
      else closeServices();
    };

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [serviceClinic, docsClinic, previewDoc]);

  // ---------------------------------------------------------
  // Derived data for the documents pop-up
  // ---------------------------------------------------------
  const clinicDocs = useMemo(
    () => (docsClinic ? getClinicDocs(docsClinic, docsUpdates) : []),
    [docsClinic, docsUpdates]
  );

  const serviceDocGroups = useMemo(
    () =>
      docsServices
        .map((service, index) => ({
          key: `service-${getServiceId(service) ?? index}`,
          title: service.title || "Untitled Service",
          category: getCategoryLabel(service.category),
          docs: getServiceDocs(service),
        }))
        .filter((group) => group.docs.length > 0),
    [docsServices]
  );

  const serviceDocCount = serviceDocGroups.reduce((sum, group) => sum + group.docs.length, 0);
  const totalDocs = clinicDocs.length + serviceDocCount;

  // If the chosen filter no longer exists, fall back to "all".
  const activeFilter =
    docsFilter === "all" ||
    docsFilter === "clinic" ||
    serviceDocGroups.some((group) => group.key === docsFilter)
      ? docsFilter
      : "all";

  const showClinicGroup = activeFilter === "all" || activeFilter === "clinic";
  const visibleServiceGroups =
    activeFilter === "all"
      ? serviceDocGroups
      : serviceDocGroups.filter((group) => group.key === activeFilter);

  // ---------------------------------------------------------
  // Page
  // ---------------------------------------------------------
  return (
    <div
      className="min-h-screen bg-[#FFF5F3] text-[#1A1A1A] antialiased"
      style={{ fontFamily: '"Inter", "Segoe UI", system-ui, -apple-system, sans-serif' }}
    >
      {/* Page header */}
      <header className="bg-gradient-to-r from-[#1A1A1A] via-[#3a0d0d] to-[#B22222]">
        <div className="mx-auto w-full max-w-[1600px] px-4 py-9 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl">
            Registered Clinic Info
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/75 sm:text-base">
            Your approved clinics, the services they offer, their schedules and uploaded documents.
          </p>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {loadError && (
          <div role="alert" className="rounded-2xl border border-[#B22222]/40 bg-[#FFE4E1] p-4">
            <p className="font-semibold text-[#B22222]">Unable to load clinics</p>
            <p className="mt-1 text-sm leading-relaxed text-[#1A1A1A]">{loadError}</p>
            <button
              type="button"
              onClick={fetchClinics}
              className={`mt-3 rounded-full bg-[#B22222] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#1A1A1A] ${FOCUS}`}
            >
              Try again
            </button>
          </div>
        )}

        {/* Loading placeholders */}
        {isLoading && (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] gap-6">
            {[1, 2, 3].map((item) => (
              <div key={item} className="h-72 animate-pulse rounded-2xl border border-[#E0E0E0] bg-white" />
            ))}
          </div>
        )}

        {/* Search, filter and sort */}
        {!isLoading && !loadError && registeredClinics.length > 0 && (
          <ClinicToolbar
            search={clinicSearch}
            onSearchChange={handleSearchChange}
            detailFilter={detailFilter}
            onDetailChange={handleDetailChange}
            sort={clinicSort}
            onSortChange={handleSortChange}
            shownCount={filteredClinics.length}
            totalCount={registeredClinics.length}
            hasActiveFilters={hasActiveFilters}
            onClear={clearClinicFilters}
          />
        )}

        {/* No search results */}
        {!isLoading &&
          !loadError &&
          registeredClinics.length > 0 &&
          filteredClinics.length === 0 && (
            <div className="mx-auto mt-6 flex max-w-md flex-col items-center rounded-2xl border border-dashed border-[#E0E0E0] bg-white px-6 py-12 text-center">
              <span className="text-[#B22222]/70">
                <SearchIcon size={30} />
              </span>
              <h2 className="mt-3 text-lg font-semibold text-[#1A1A1A]">No clinics match</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#1A1A1A]/60">
                Try a different search word, or clear the filters to see every registered clinic.
              </p>
              <button
                type="button"
                onClick={clearClinicFilters}
                className={`mt-5 rounded-full bg-gradient-to-b from-[#FF3D3D] to-[#B22222] px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:brightness-110 ${FOCUS}`}
              >
                Clear search and filters
              </button>
            </div>
          )}

        {/* Clinic cards */}
        {!isLoading && !loadError && filteredClinics.length > 0 && (
          <>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] items-stretch gap-6">
              {visibleClinics.map((clinic, index) => {
                const palette = palettes[clinicPaletteOrder[index % clinicPaletteOrder.length]];

                return (
                  <article key={clinic.clinic_id} className="flex">
                    <div
                      className={`flex w-full flex-col overflow-hidden rounded-2xl border ${palette.frame} ${palette.bar} pt-2 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md`}
                    >
                      <div className={`flex flex-1 flex-col rounded-t-xl ${palette.body}`}>
                        <div className="flex flex-1 flex-col px-5 pb-4 pt-5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className={`rounded-full border bg-white px-3 py-1 text-xs font-semibold ${palette.pill}`}>
                              Registered clinic
                            </span>
                            <span className={`rounded-full border bg-white px-4 py-1 text-xs font-semibold ${palette.pill}`}>
                              Active
                            </span>
                          </div>

                          <h2 className={`mt-4 break-words text-xl font-bold leading-tight tracking-tight sm:text-2xl ${palette.title}`}>
                            {clinic.clinic_name || "Unnamed Clinic"}
                          </h2>

                          <dl className="mt-4 space-y-3">
                            <InfoRow label="Contact information" value={clinic.clinic_contact_info} palette={palette} />
                            <InfoRow label="Clinic address" value={clinic.clinic_address} palette={palette} />
                            <InfoRow label="Clinic description" value={clinic.clinic_desc} palette={palette} />
                          </dl>
                        </div>

                        <div className={`flex flex-wrap items-center justify-center gap-2 border-t px-4 py-3 ${palette.divider}`}>
                          <button
                            type="button"
                            onClick={() => openServices(clinic)}
                            className={`min-w-0 flex-1 whitespace-nowrap rounded-full border-2 px-4 py-2 text-sm font-semibold transition focus:outline-none focus:ring-4 ${palette.button}`}
                            aria-label={`View services of ${clinic.clinic_name}`}
                          >
                            View services
                          </button>
                          <button
                            type="button"
                            onClick={() => openDocuments(clinic)}
                            className={`min-w-0 flex-1 whitespace-nowrap rounded-full border-2 bg-white px-4 py-2 text-sm font-semibold transition hover:bg-[#FFE4E1] focus:outline-none focus:ring-4 ${palette.pill} focus:ring-black/10`}
                            aria-label={`View documents of ${clinic.clinic_name}`}
                          >
                            Documents
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Show more */}
            {filteredClinics.length > visibleCount && (
              <div className="mt-8 flex flex-col items-center gap-2">
                <p className="text-xs text-[#1A1A1A]/60">
                  Showing {visibleClinics.length} of {filteredClinics.length} clinics
                </p>
                <button
                  type="button"
                  onClick={() => setVisibleCount((count) => count + CLINICS_PAGE_SIZE)}
                  className={`rounded-full border-2 border-[#B22222] bg-white px-7 py-2.5 text-sm font-semibold text-[#B22222] transition hover:bg-[#B22222] hover:text-white ${FOCUS}`}
                >
                  Show more clinics
                </button>
              </div>
            )}
          </>
        )}

        {/* Empty state */}
        {!isLoading && !loadError && registeredClinics.length === 0 && (
          <div className="mx-auto mt-6 flex max-w-md flex-col items-center rounded-2xl border border-dashed border-[#E0E0E0] bg-white px-6 py-14 text-center">
            <h2 className="text-lg font-semibold text-[#1A1A1A]">No registered clinic yet</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#1A1A1A]/60">
              A clinic appears here once an administrator approves it. Register a clinic or check
              its status in Clinic Services.
            </p>
            <Link
              to="/clinic/services"
              className={`mt-5 rounded-full bg-gradient-to-b from-[#FF3D3D] to-[#B22222] px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:brightness-110 ${FOCUS}`}
            >
              Go to Clinic Services
            </Link>
          </div>
        )}
      </main>

      {/* ================= SERVICES POP-UP ================= */}
      {serviceClinic && (
        <ModalShell
          titleId="services-modal-title"
          title={`Services for ${serviceClinic.clinic_name}`}
          subtitle={`Clinic ID #${serviceClinic.clinic_id}`}
          onClose={closeServices}
          z="z-50"
          footer={
            <button
              type="button"
              onClick={() => openDocuments(serviceClinic)}
              className={`inline-flex items-center gap-2 rounded-full bg-gradient-to-b from-[#FF3D3D] to-[#B22222] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:brightness-110 ${FOCUS}`}
            >
              <FileIcon size={16} />
              Documents
            </button>
          }
        >
          {servicesError && (
            <div role="alert" className="mb-4 rounded-2xl border border-[#B22222]/40 bg-[#FFE4E1] p-4 text-sm font-semibold leading-relaxed text-[#B22222]">
              {servicesError}
            </div>
          )}

          {isLoadingServices ? (
            <Spinner label="Loading services..." />
          ) : services.length === 0 && !servicesError ? (
            <div className="mx-auto max-w-md py-12 text-center">
              <p className="font-semibold text-[#1A1A1A]">No services yet</p>
              <p className="mt-1 text-sm leading-relaxed text-[#1A1A1A]/60">
                This clinic has not added any service. Services are added from Clinic Services.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,260px),1fr))] items-stretch gap-5">
              {services.map((service, index) => {
                const palette = palettes[servicePaletteOrder[index % servicePaletteOrder.length]];
                const serviceId = getServiceId(service);
                const groups = buildScheduleGroups(
                  schedulesByService[serviceId] ?? service.schedules
                );

                return (
                  <article key={serviceId ?? `${service.title}-${index}`} className="flex">
                    <div className={`flex w-full flex-col overflow-hidden rounded-2xl border ${palette.frame} ${palette.bar} pt-2 shadow-sm`}>
                      <div className={`flex flex-1 flex-col rounded-t-xl px-5 pb-5 pt-5 ${palette.body}`}>
                        <div className="flex items-center justify-between gap-2">
                          <span className={`min-w-0 truncate rounded-full border bg-white px-3 py-1 text-xs font-semibold ${palette.pill}`} title="Service category">
                            {getCategoryLabel(service.category)}
                          </span>
                          <span className={`shrink-0 rounded-full border bg-white px-4 py-1 text-xs font-semibold ${palette.pill}`}>
                            {getServiceStatusLabel(service.status)}
                          </span>
                        </div>

                        <h3 className={`mt-4 break-words text-lg font-bold leading-tight tracking-tight ${palette.title}`}>
                          {service.title || "Untitled Service"}
                        </h3>

                        <ServiceDescription text={service.description} palette={palette} />

                        <div className={`mt-auto rounded-xl border bg-white/80 p-3 ${palette.divider}`}>
                          <p className={`text-xs font-semibold uppercase tracking-wider opacity-60 ${palette.text}`}>
                            Schedule
                          </p>

                          {groups.length > 0 ? (
                            <ul className="mt-2 space-y-2">
                              {groups.map((group, groupIndex) => (
                                <li key={groupIndex} className={palette.text}>
                                  <p className="text-sm font-semibold">{group.days}</p>
                                  <p className="text-xs">{group.time}</p>
                                  {!group.available && (
                                    <p className="mt-0.5 text-xs font-semibold text-[#B22222]">Not available for booking</p>
                                  )}
                                  {group.note && (
                                    <p className="mt-0.5 break-words text-xs italic opacity-80">Note: {group.note}</p>
                                  )}
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p className={`mt-2 text-sm ${palette.text}`}>No schedule yet</p>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </ModalShell>
      )}

      {/* ================= DOCUMENTS POP-UP ================= */}
      {docsClinic && (
        <ModalShell
          titleId="documents-modal-title"
          title="Documents"
          subtitle={`${docsClinic.clinic_name} · Clinic ID #${docsClinic.clinic_id}`}
          onClose={closeDocuments}
          z="z-[60]"
          maxWidth="max-w-5xl"
        >
          {docsError && (
            <div role="alert" className="mb-4 rounded-2xl border border-[#B22222]/40 bg-[#FFE4E1] p-4 text-sm font-semibold leading-relaxed text-[#B22222]">
              {docsError}
            </div>
          )}

          {isLoadingDocs ? (
            <Spinner label="Loading documents..." />
          ) : (
            <div>
              {/* Summary strip */}
              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: "Total files", value: totalDocs },
                  { label: "Clinic files", value: clinicDocs.length },
                  { label: "Service files", value: serviceDocCount },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-2xl border border-[#E0E0E0] bg-[#FFF5F3] px-4 py-3 text-center"
                  >
                    <p className="text-2xl font-bold text-[#B22222]">{item.value}</p>
                    <p className="mt-0.5 text-xs font-semibold uppercase tracking-wider text-[#1A1A1A]/60">
                      {item.label}
                    </p>
                  </div>
                ))}
              </div>

              {/* Filter chips */}
              <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Filter documents">
                <FilterChip
                  active={activeFilter === "all"}
                  onClick={() => setDocsFilter("all")}
                  count={totalDocs}
                >
                  All
                </FilterChip>
                <FilterChip
                  active={activeFilter === "clinic"}
                  onClick={() => setDocsFilter("clinic")}
                  count={clinicDocs.length}
                >
                  Clinic
                </FilterChip>
                {serviceDocGroups.map((group) => (
                  <FilterChip
                    key={group.key}
                    active={activeFilter === group.key}
                    onClick={() => setDocsFilter(group.key)}
                    count={group.docs.length}
                  >
                    {group.title}
                  </FilterChip>
                ))}
              </div>

              {/* Groups */}
              <div className="mt-6 space-y-8">
                {showClinicGroup && (
                  <DocumentGroup
                    title="Clinic documents"
                    caption="Registration and clinic update files"
                    docs={clinicDocs}
                    emptyText="No clinic documents were found."
                    onPreview={setPreviewDoc}
                  />
                )}

                {visibleServiceGroups.map((group) => (
                  <DocumentGroup
                    key={group.key}
                    title={group.title}
                    caption={`Service · ${group.category}`}
                    docs={group.docs}
                    emptyText="No documents."
                    onPreview={setPreviewDoc}
                  />
                ))}

                {activeFilter === "all" && serviceDocGroups.length === 0 && (
                  <DocumentGroup
                    title="Service documents"
                    caption="Files attached to services"
                    docs={[]}
                    emptyText="No service documents were found."
                    onPreview={setPreviewDoc}
                  />
                )}
              </div>

              {totalDocs === 0 && (
                <p className="mt-6 text-center text-xs text-[#1A1A1A]/60">
                  Files appear here after they are uploaded when registering the clinic, adding a
                  service, or submitting a clinic update.
                </p>
              )}
            </div>
          )}
        </ModalShell>
      )}

      {/* ================= IMAGE PREVIEW ================= */}
      {previewDoc && <ImageLightbox doc={previewDoc} onClose={() => setPreviewDoc(null)} />}
    </div>
  );
}

export default ClinicProfile;