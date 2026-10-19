import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { API_BASE, UserContext, getCookie } from "../../UserContext.jsx";
import ribbon from "../../assets/ribbon.png";
import logoXBg from "../../assets/logo-x bg.png";

function ClinicAppointments() {
  const navigate = useNavigate();
  const { user } = useContext(UserContext);
  const [appointments, setAppointments] = useState([]);
  const [statusOptions, setStatusOptions] = useState([]);
  const [todayDate, setTodayDate] = useState(null);
  const [summary, setSummary] = useState({
    today: 0,
    pending: 0,
    completed: 0,
    cancelled: 0,
  });
  const [activeSection, setActiveSection] = useState("appointments");

  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const [filters, setFilters] = useState({
    month: "",
    day: "",
    year: "",
  });

  const [draftFilters, setDraftFilters] = useState({
    month: "",
    day: "",
    year: "",
  });   
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState("");
  const [bookingDateCursor, setBookingDateCursor] = useState(new Date());
  const [bookingForm, setBookingForm] = useState({
    patient_name: "",
    appointment_date: "",
    appointment_time: "10:00 AM",
    service: "HIV Testing",
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const schedulesSectionRef = useRef(null);
  const appointmentsSectionRef = useRef(null);

  useEffect(() => {
    document.title = "Clinic Appointments | HIVe";
  }, []);

  useEffect(() => {
    const loadAppointments = async () => {
      try {
        setLoading(true);
        setError("");
        const response = await axios.get(`${API_BASE}/public_hive/appointments/`, {
          withCredentials: true,
          headers: {
            "X-CSRFToken": getCookie("csrftoken"),
          },
        });

        setAppointments(response.data?.appointments || []);
        setStatusOptions(response.data?.status_options || []);
        setTodayDate(response.data?.date || null);
        setSummary(response.data?.summary || { today: 0, pending: 0, completed: 0, cancelled: 0 });
      } catch {
        setError("Unable to load clinic appointments.");
      } finally {
        setLoading(false);
      }
    };

    loadAppointments();
  }, []);

  const currentDate = useMemo(() => {
    if (!todayDate) {
      return new Date();
    }

    return new Date(`${todayDate}T00:00:00`);
  }, [todayDate]);

  const displayDate = useMemo(
    () =>
      currentDate.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
    [currentDate],
  );

  const bookingCalendar = useMemo(() => {
    const year = bookingDateCursor.getFullYear();
    const month = bookingDateCursor.getMonth();
    const firstDay = new Date(year, month, 1);
    const startDay = (firstDay.getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells = [];

    for (let index = 0; index < startDay; index += 1) {
      cells.push(null);
    }

    for (let day = 1; day <= daysInMonth; day += 1) {
      cells.push(day);
    }

    while (cells.length % 7 !== 0) {
      cells.push(null);
    }

    return cells;
  }, [bookingDateCursor]);

  const bookingServices = [
    "HIV Testing",
    "Counseling",
    "Treatment",
    "Prevention",
  ];

  const bookingTimes = [
    "9:00 AM",
    "10:00 AM",
    "11:00 AM",
    "12:00 PM",
    "1:00 PM",
    "2:00 PM",
    "3:00 PM",
    "4:00 PM",
  ];

  const formatBookingDate = (date) =>
    date.toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });

  const formatDateValue = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const openBookingModal = () => {
    const initialDate = todayDate ? new Date(`${todayDate}T00:00:00`) : new Date();
    const initialDateValue = formatDateValue(initialDate);

    setBookingDateCursor(initialDate);
    setBookingForm({
      patient_name: "",
      appointment_date: initialDateValue,
      appointment_time: "10:00 AM",
      service: "HIV Testing",
    });
    setBookingError("");
    setIsBookingOpen(true);
  };

  const closeBookingModal = () => {
    if (bookingSubmitting) {
      return;
    }

    setIsBookingOpen(false);
    setBookingError("");
  };

  const selectBookingDay = (day) => {
    if (!day) {
      return;
    }

    const year = bookingDateCursor.getFullYear();
    const month = bookingDateCursor.getMonth();
    const nextDate = new Date(year, month, day);
    setBookingForm((current) => ({
      ...current,
      appointment_date: formatDateValue(nextDate),
    }));
  };

  const handleBookingSubmit = async (event) => {
    event.preventDefault();

    if (!bookingForm.patient_name.trim() || !bookingForm.appointment_date || !bookingForm.appointment_time || !bookingForm.service) {
      setBookingError("Please complete the booking details before confirming.");
      return;
    }

    try {
      setBookingSubmitting(true);
      setBookingError("");

      const response = await axios.post(
        `${API_BASE}/public_hive/appointments/`,
        {
          patient_name: bookingForm.patient_name.trim(),
          appointment_date: bookingForm.appointment_date,
          appointment_time: bookingForm.appointment_time,
          service: bookingForm.service,
          status: "scheduled",
        },
        {
          withCredentials: true,
          headers: {
            "X-CSRFToken": getCookie("csrftoken"),
          },
        },
      );

      const createdAppointment = response.data?.appointment;
      if (createdAppointment) {
        setAppointments((prev) => [createdAppointment, ...prev]);
      }

      setSummary((current) => ({
        ...current,
        today: current.today + 1,
        pending: current.pending + 1,
      }));

      setIsBookingOpen(false);
    } catch {
      setBookingError("Unable to save this booking. Please try again.");
    } finally {
      setBookingSubmitting(false);
    }
  };

  const scrollToSection = (section) => {
    setActiveSection(section);

    const targetRef = section === "appointments" ? appointmentsSectionRef : schedulesSectionRef;
    targetRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleBookAppointment = () => {
    openBookingModal();
  };

  const calendar = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const startDay = (firstDay.getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells = [];

    for (let index = 0; index < startDay; index += 1) {
      cells.push("");
    }

    for (let day = 1; day <= daysInMonth; day += 1) {
      cells.push(day);
    }

    while (cells.length % 7 !== 0) {
      cells.push("");
    }

    return cells;
  }, [currentDate]);

  const handleStatusChange = async (appointmentId, nextStatus) => {
    try {
      const response = await axios.patch(
        `${API_BASE}/public_hive/appointments/${appointmentId}/`,
        { status: nextStatus },
        {
          withCredentials: true,
          headers: {
            "X-CSRFToken": getCookie("csrftoken"),
          },
        },
      );

      const updatedAppointment = response.data?.appointment;
      if (updatedAppointment) {
        setAppointments((prev) =>
          prev.map((item) => (item.id === updatedAppointment.id ? updatedAppointment : item)),
        );
      }
    } catch {
      setError("Unable to update appointment status.");
    }
  };

  const statusBadgeClass = (status) => {
    const normalized = String(status || "").toLowerCase();

    if (normalized === "completed") return "border-[#66c27d] bg-[#eef9ef] text-[#2d8f4d]";
    if (normalized === "cancelled") return "border-[#ef8f8f] bg-[#fff1f1] text-[#d24646]";
    if (normalized === "no_show") return "border-[#ef8f8f] bg-[#fff1f1] text-[#d24646]";
    return "border-[#83d8ff] bg-[#ecf8ff] text-[#2f90c9]";
  };

  const quickLinks = [
    { label: "Dashboard", path: "/clinic/dashboard" },
    { label: "Appointments", path: "/clinic/appointments" },
    { label: "Services", path: "/clinic/services" },
    { label: "Profile", path: "/clinic/profile" },
  ];

  const healthResources = [
    { label: "CDC HIV Info", href: "https://www.cdc.gov/hiv/" },
    { label: "WHO HIV/AIDS", href: "https://www.who.int/health-topics/hiv-aids" },
    { label: "UNAIDS", href: "https://www.unaids.org/" },
    { label: "PrEP Locator", href: "https://preplocator.org/" },
    { label: "https://doh.gov.ph/", href: "https://doh.gov.ph/" },
  ];

  return (
    <div className="min-h-screen bg-[#eaf7e9] px-4 py-6 text-[#2f4a2b] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1700px]">
        <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="text-[2.2rem] font-extrabold leading-none sm:text-[2.9rem]">
              Appointment Schedule
            </h1>
            <p className="mt-2 text-[1rem] font-medium text-[#4f6550]">
              Manage your clinic schedules and view appointment bookings
            </p>
          </div>

          <div className="flex flex-col gap-3 self-start sm:flex-row sm:items-center">
            <div className="flex items-center gap-3 rounded-full border border-[#35c55e] bg-[#f6fff5] px-4 py-2 shadow-[0_3px_0_rgba(0,0,0,0.12)]">
              <div className="flex items-center gap-2 text-[#32613a]">
                <svg viewBox="0 0 24 24" className="h-4 w-4 text-[#35a04a]" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M7 3v4M17 3v4M4 9h16M5 7h14a1 1 0 011 1v11a1 1 0 01-1 1H5a1 1 0 01-1-1V8a1 1 0 011-1z" />
                </svg>
                <span className="text-[0.95rem] font-semibold">Date</span>
              </div>

              <span className="min-w-[11.5rem] rounded-full border border-[#b7dfbd] bg-white px-3 py-1.5 text-[0.92rem] font-semibold text-[#32613a]">
                {displayDate}
              </span>
            </div>

            <button
              type="button"
              onClick={handleBookAppointment}
              className="inline-flex items-center justify-center rounded-full border border-[#35c55e] bg-[#2fba4e] px-5 py-2 text-[0.95rem] font-bold text-white shadow-[0_3px_0_rgba(0,0,0,0.12)] transition hover:bg-[#28aa45] focus:outline-none focus:ring-2 focus:ring-[#35c55e]/40"
            >
              Book Appointment
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-2xl border border-[#f2b0b0] bg-white px-4 py-3 text-sm font-medium text-[#c74b4b] shadow-sm">
            {error}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-[1fr_180px]">
          <div className="rounded-[18px] border border-[#31c34d] bg-[#dff0dc] p-0 shadow-[0_4px_0_rgba(0,0,0,0.12)]">
            <div className="grid grid-cols-7 overflow-hidden rounded-[18px] border-b border-[#31c34d] bg-[#cfe8cf] text-center text-[0.95rem] font-extrabold text-[#2d5535]">
              {['S', 'M', 'T', 'W', 'TH', 'F', 'S'].map((day) => (
                <div key={day} className="border-r border-[#31c34d] px-2 py-2 last:border-r-0">
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 text-center text-[1rem] font-bold text-[#1d1d1d]">
              {calendar.map((day, index) => (
                <div
                  key={`${day || 'blank'}-${index}`}
                  className="border-r border-b border-[#95c79b] px-2 py-3 last:border-r-0"
                >
                  {day}
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3 pt-2 lg:pt-0">
            {[
              { label: 'Today', value: summary.today },
              { label: 'Pending', value: summary.pending },
              { label: 'Completed', value: summary.completed },
              { label: 'Cancelled', value: summary.cancelled },
            ].map((item, index) => (
              <div
                key={item.label}
                className={`rounded-2xl border px-4 py-3 text-right shadow-[0_3px_0_rgba(0,0,0,0.10)] ${
                  index === 0
                    ? 'border-[#9ad7a8] bg-[#eef9ef]'
                    : index === 1
                      ? 'border-[#78c98a] bg-[#caedcf]'
                      : index === 2
                        ? 'border-[#66c27d] bg-[#9edcab]'
                        : 'border-[#50bf72] bg-[#58c26a]'
                }`}
              >
                <div className="text-left text-[0.85rem] font-semibold text-[#38523d]">
                  {item.label}
                </div>
                <div className="text-[1.35rem] font-extrabold text-[#2f4a2b]">
                  {item.value}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex overflow-hidden rounded-full border border-[#26b94a] bg-[#24b54a] shadow-[0_3px_0_rgba(0,0,0,0.12)]">
            <button
              type="button"
              onClick={() => scrollToSection("appointments")}
              aria-pressed={activeSection === "appointments"}
              className={`flex items-center gap-2 rounded-full px-4 py-2 text-[0.95rem] font-semibold transition-colors ${
                activeSection === "appointments"
                  ? "bg-[#cfe8cf] text-[#3f5d42]"
                  : "text-white hover:bg-[#1fa743]"
              }`}
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M7 3v4M17 3v4M4 9h16M5 7h14a1 1 0 011 1v11a1 1 0 01-1 1H5a1 1 0 01-1-1V8a1 1 0 011-1z" />
              </svg>
              Appointments
            </button>
            <button
              type="button"
              onClick={() => scrollToSection("schedules")}
              aria-pressed={activeSection === "schedules"}
              className={`flex items-center gap-2 px-4 py-2 text-[0.95rem] font-semibold transition-colors ${
                activeSection === "schedules" ? "bg-[#cfe8cf] text-[#3f5d42]" : "text-white hover:bg-[#1fa743]"
              }`}
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
                <path d="M12 2a10 10 0 100 20 10 10 0 000-20zm1 5v5.2l3.2 1.9-1 1.6L11 13V7h2z" />
              </svg>
              Schedules
            </button>
          </div>

          <div className="flex items-center gap-2 self-start lg:self-auto">
            <span className="text-[0.95rem] font-medium text-[#3d5a42]">Filter by:</span>
            <div className="flex items-center gap-2 rounded-full border border-[#33c457] bg-[#effcef] px-4 py-2 shadow-[0_3px_0_rgba(0,0,0,0.10)]">
              <span className="text-[0.92rem] font-semibold text-[#34653b]">Month / Day / Year</span>
              <svg viewBox="0 0 24 24" className="h-4 w-4 text-[#2f4a2b]" fill="currentColor">
                <path d="M7 10l5 5 5-5H7z" />
              </svg>
            </div>
          </div>
        </div>

        <div ref={schedulesSectionRef} className="mt-4 overflow-hidden rounded-[18px] border border-[#31c34d] bg-white shadow-[0_4px_0_rgba(0,0,0,0.12)]">
          <div className="grid grid-cols-[1.2fr_1fr_0.8fr_1.2fr_0.9fr_0.9fr] border-b border-[#31c34d] bg-[#eef9ef] px-4 py-3 text-[1rem] font-extrabold text-[#314f35]">
            <div>Patient</div>
            <div>Date</div>
            <div>Time</div>
            <div>Service</div>
            <div>Status</div>
            <div className="text-center">Action</div>
          </div>

          {loading ? (
            <div className="px-4 py-10 text-center text-sm font-medium text-[#547056]">
              Loading appointments...
            </div>
          ) : appointments.length === 0 ? (
            <div className="px-4 py-10 text-center text-sm font-medium text-[#547056]">
              No appointments yet.
            </div>
          ) : (
            appointments.map((appointment) => (
              <div
                key={appointment.id}
                className="grid grid-cols-[1.2fr_1fr_0.8fr_1.2fr_0.9fr_0.9fr] items-center border-b border-[#31c34d] px-4 py-4 text-[0.95rem] text-[#222] last:border-b-0"
              >
                <div className="font-medium">{appointment.patient_name || '—'}</div>
                <div>{appointment.appointment_date || '—'}</div>
                <div>{appointment.appointment_time || '—'}</div>
                <div>{appointment.service || '—'}</div>
                <div>
                  <span className={`inline-flex rounded-full border px-4 py-1 text-[0.82rem] font-medium ${statusBadgeClass(appointment.status)}`}>
                    {appointment.status_label || 'Scheduled'}
                  </span>
                </div>
                <div className="flex justify-center">
                  <select
                    value={appointment.status}
                    onChange={(e) => handleStatusChange(appointment.id, e.target.value)}
                    className="rounded-full border border-[#35c55e] bg-[#effcef] px-4 py-2 text-[0.9rem] font-medium text-[#314f35] outline-none"
                  >
                    {statusOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <div ref={appointmentsSectionRef} />

      <footer className="mt-10 min-h-[320px] w-full border-t-[4px] border-[#0b7a1b] bg-[#eef8e8] text-[#2f4a2b]">
              <div className="mx-auto max-w-[1600px] px-4 py-10 sm:px-6 lg:px-10">
                <div className="grid gap-10 lg:grid-cols-[1.1fr_0.8fr_1fr] lg:gap-16">
                  {/* HIVe Logo and Description */}
                  <div className="space-y-5">
                   <div className="flex flex-wrap items-center gap-3">
                        {/* HIVe Ribbon */}
                        <div className="flex h-[50px] w-[50px] shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#ff3b3b] bg-[#FFCECE] p-1.5">
                          <img
                            src={ribbon}
                            alt="HIVe ribbon icon"
                            className="h-full w-full object-contain"
                          />
                        </div>
      
                        {/* HIVe Logo */}
                        <div className="flex items-center justify-center overflow-hidden">
                          <img
                            src={logoXBg}
                            alt="HIVe wordmark"
                            className="h-auto max-h-[40px] w-auto max-w-[150px] object-contain"
                          />
                        </div>
                      </div>
      
                    <p className="max-w-[320px] text-[0.92rem] leading-relaxed text-[#466243]">
                      A comprehensive clinic portal supporting HIV education,
                      testing services, and patient care management.
                    </p>
                  </div>
      
                  {/* Quick Links */}
                  <div>
                    <h3 className="text-[1.25rem] font-medium uppercase tracking-[0.04em] text-[#1f3f1f]">
                      Quick Links
                    </h3>
      
                    <ul className="mt-6 space-y-2 text-[0.92rem] text-[#2f4a2b]">
                      {quickLinks.map((item) => (
                        <li key={item.label}>
                          <button
                            type="button"
                            onClick={() => navigate(item.path)}
                            className="text-left transition-colors hover:text-[#0b7a1b] hover:underline"
                          >
                            {item.label}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
      
                  {/* Health Resources */}
                  <div>
                    <h3 className="text-[1.25rem] font-medium uppercase tracking-[0.04em] text-[#1f3f1f]">
                      Health Resources
                    </h3>
      
                    <ul className="mt-6 space-y-2 text-[0.92rem] text-[#2f4a2b]">
                      {healthResources.map((item) => (
                        <li key={item.label}>
                          <a
                            href={item.href}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 transition-colors hover:text-[#0b7a1b] hover:underline"
                          >
                            <span>{item.label}</span>
                            <span aria-hidden="true">↗</span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
      
                <div className="mt-10 border-t border-[#0b7a1b] pt-5 text-center text-[0.88rem] text-[#4e694a]">
                  © 2026 Hive Public Health Platform. All rights reserved.
                </div>
              </div>
            </footer>

      {isBookingOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 px-4 py-6 backdrop-blur-[2px]"
          onClick={closeBookingModal}
          role="presentation"
        >
          <div
            className="relative w-full max-w-[980px] overflow-hidden rounded-[0px] bg-[#eaf7e9] shadow-[0_28px_70px_rgba(0,0,0,0.25)]"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="booking-modal-title"
          >
            <button
              type="button"
              onClick={closeBookingModal}
              className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full text-3xl font-black text-black transition hover:bg-black/5"
              aria-label="Close booking modal"
            >
              ×
            </button>

            <div className="grid min-h-[640px] lg:grid-cols-[1.18fr_0.82fr] xl:grid-cols-[1.22fr_0.78fr]">
              <div className="border-b border-[#c7ebcf] bg-[#cff8d6] px-5 py-5 sm:px-6 sm:py-6 lg:border-b-0 lg:border-r lg:px-6 lg:py-6">
                <div className="text-center">
                  <h2 id="booking-modal-title" className="text-[1.85rem] font-extrabold tracking-wide text-[#274d37] sm:text-[2.15rem]">
                    BOOK APPOINTMENT
                  </h2>
                  <div className="mx-auto mt-1 h-1 w-36 bg-[#138f44]" />
                  <p className="mt-1 text-[0.95rem] font-semibold text-[#1f4e36]">
                    {user?.clinic_name || "CEBU CLINIC"}
                  </p>
                </div>

                <div className="mt-7 grid gap-4 xl:grid-cols-[1.08fr_0.92fr]">
                  <div className="aspect-square w-full max-w-[380px] rounded-[24px] bg-white p-4 shadow-[0_1px_0_rgba(0,0,0,0.04)] sm:p-6">
                    <div className="mb-5 flex items-center justify-between px-1 text-[0.95rem] font-semibold text-[#3c5c43] sm:text-[1rem]">
                      <button
                        type="button"
                        onClick={() =>
                          setBookingDateCursor(
                            new Date(bookingDateCursor.getFullYear(), bookingDateCursor.getMonth() - 1, 1),
                          )
                        }
                        className="flex h-8 w-8 items-center justify-center rounded-full text-xl leading-none text-[#6f756f] transition hover:bg-[#edf8ee]"
                        aria-label="Previous month"
                      >
                        ‹
                      </button>
                      <span className="font-bold text-[#2f3d31] sm:text-[1.05rem]">
                        {bookingDateCursor.toLocaleDateString("en-US", {
                          month: "long",
                          year: "numeric",
                        })}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setBookingDateCursor(
                            new Date(bookingDateCursor.getFullYear(), bookingDateCursor.getMonth() + 1, 1),
                          )
                        }
                        className="flex h-8 w-8 items-center justify-center rounded-full text-xl leading-none text-[#6f756f] transition hover:bg-[#edf8ee]"
                        aria-label="Next month"
                      >
                        ›
                      </button>
                    </div>

                    <div className="grid grid-cols-7 gap-1 text-center text-[0.62rem] font-bold uppercase tracking-[0.16em] text-[#7a8f7f] sm:text-[0.7rem]">
                      {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                        <div key={day} className="py-2 px-1 leading-none">
                          {day}
                        </div>
                      ))}
                    </div>

                    <div className="mt-2 grid grid-cols-7 gap-1 text-center text-sm font-semibold text-[#314f35] sm:gap-1.5">
                      {bookingCalendar.map((day, index) => {
                        const isSelected =
                          day &&
                          bookingForm.appointment_date ===
                            formatDateValue(
                              new Date(
                                bookingDateCursor.getFullYear(),
                                bookingDateCursor.getMonth(),
                                day,
                              ),
                            );

                        return (
                          <button
                            key={`${day ?? "blank"}-${index}`}
                            type="button"
                            disabled={!day}
                            onClick={() => selectBookingDay(day)}
                            className={`flex h-10 w-10 items-center justify-center rounded-full text-[0.95rem] transition sm:h-11 sm:w-11 sm:text-[1rem] ${
                              day
                                ? isSelected
                                  ? "bg-[#1565d8] text-white shadow-[0_4px_10px_rgba(21,101,216,0.28)]"
                                  : "bg-[#f2f5f2] hover:bg-[#edf8ee]"
                                : "cursor-default bg-transparent"
                            }`}
                          >
                            {day || ""}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="rounded-[18px] bg-[#d8fadf] p-4 shadow-[0_1px_0_rgba(0,0,0,0.04)] sm:p-5">
                    <div className="text-[0.72rem] font-bold uppercase tracking-[0.22em] text-[#267d3d]">
                      Services
                    </div>
                    <div className="mt-3 grid grid-cols-1 gap-3">
                      {bookingServices.map((service) => {
                        const isSelected = bookingForm.service === service;

                        return (
                          <button
                            key={service}
                            type="button"
                            onClick={() => setBookingForm((current) => ({ ...current, service }))}
                            className={`flex min-h-[54px] w-full items-center justify-center rounded-2xl border px-4 py-3 text-[0.95rem] font-semibold leading-snug transition ${
                              isSelected
                                ? "border-[#15994a] bg-white text-[#15663c] shadow-[0_4px_12px_rgba(0,0,0,0.08)]"
                                : "border-[#8ce0a7] bg-[#f5fff7] text-[#3e5f45] hover:bg-white"
                            }`}
                          >
                            {service}
                          </button>
                        );
                      })}
                    </div>

                    <div className="mt-4 inline-flex rounded-full bg-white px-4 py-2 text-center text-[0.8rem] font-semibold text-[#2e7d43] shadow-sm">
                      + Add Services
                    </div>
                  </div>
                </div>

                <div className="mt-4 rounded-[22px] bg-[#11b95e] px-4 py-4 shadow-[0_1px_0_rgba(0,0,0,0.04)] sm:px-5 sm:py-5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="text-[0.72rem] font-bold uppercase tracking-[0.22em] text-white sm:text-[0.78rem]">
                      Time Schedule
                    </div>
                    <div className="rounded-full bg-white px-3 py-1 text-[0.8rem] font-semibold text-[#2e7d43] shadow-sm">
                      + Add Time
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {bookingTimes.map((time) => {
                      const isSelected = bookingForm.appointment_time === time;

                      return (
                        <button
                          key={time}
                          type="button"
                          onClick={() => setBookingForm((current) => ({ ...current, appointment_time: time }))}
                          className={`min-h-[50px] rounded-full px-3 py-2 text-[0.78rem] font-semibold leading-tight transition sm:min-h-[52px] sm:text-[0.8rem] ${
                            isSelected
                              ? "bg-white text-[#1f5131] shadow-sm"
                              : "bg-[#f5fff7] text-[#1f5131] hover:bg-white"
                          }`}
                        >
                          {time}
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-3 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-white/90 sm:text-[0.72rem]">
                    12:00 PM - LUNCH TIME
                  </div>
                </div>
              </div>

              <form onSubmit={handleBookingSubmit} className="bg-[#edf9f0] px-5 py-5 sm:px-6 sm:py-6">
                <h3 className="text-[1.55rem] font-medium text-[#1f2a22]">Confirm Your Booking</h3>

                <div className="mt-6 space-y-5">
                  <label className="block">
                    <span className="mb-2 block text-[0.95rem] font-semibold text-[#1f2a22]">Email:</span>
                    <input
                      type="text"
                      value={user?.email || user?.username || ""}
                      readOnly
                      className="w-full rounded-[18px] border border-[#8ae0af] bg-[#fafffb] px-4 py-3.5 text-[0.95rem] text-[#1f2a22] outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-2 block text-[0.95rem] font-semibold text-[#1f2a22]">Name:</span>
                    <input
                      type="text"
                      value={bookingForm.patient_name}
                      onChange={(event) =>
                        setBookingForm((current) => ({ ...current, patient_name: event.target.value }))
                      }
                      placeholder="Enter patient name"
                      className="w-full rounded-[18px] border border-[#8ae0af] bg-white px-4 py-3.5 text-[0.95rem] text-[#1f2a22] outline-none placeholder:text-[#a3a8a4]"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-2 block text-[0.95rem] font-semibold text-[#1f2a22]">Services:</span>
                    <input
                      type="text"
                      value={bookingForm.service}
                      readOnly
                      className="w-full rounded-[18px] border border-[#8ae0af] bg-[#fafffb] px-4 py-3.5 text-[0.95rem] text-[#1f2a22] outline-none"
                    />
                  </label>

                  <div className="block">
                    <span className="mb-2 block text-[0.95rem] font-semibold text-[#1f2a22]">Date & Time:</span>
                    <div className="rounded-[18px] border border-[#8ae0af] bg-[#f8fbff] px-4 py-4 text-[0.95rem] text-[#1f2a22]">
                      <div className="flex items-center gap-2 text-[#198f44]">
                        <span aria-hidden="true">📅</span>
                        <span>{formatBookingDate(new Date(`${bookingForm.appointment_date}T00:00:00`))}</span>
                      </div>
                      <div className="mt-2 flex items-center gap-2 font-semibold text-[#198f44]">
                        <span aria-hidden="true">🕒</span>
                        <span>{bookingForm.appointment_time}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {bookingError && (
                  <div className="mt-4 rounded-2xl border border-[#f1b3b3] bg-white px-4 py-3 text-sm font-medium text-[#cb4d4d]">
                    {bookingError}
                  </div>
                )}

                <div className="mt-6 flex justify-center">
                  <button
                    type="submit"
                    disabled={bookingSubmitting}
                    className="w-full max-w-[320px] rounded-full bg-[#0dbf61] px-6 py-3.5 text-[1rem] font-bold text-white shadow-[0_4px_0_rgba(0,0,0,0.12)] transition hover:bg-[#0aa755] disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {bookingSubmitting ? "Confirming..." : "Confirm"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ClinicAppointments;