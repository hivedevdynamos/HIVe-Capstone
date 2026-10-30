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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [summary, setSummary] = useState({
    today: 0,
    pending: 0,
    completed: 0,
    cancelled: 0,
  });

  const [activeSection, setActiveSection] = useState("appointments");
  const [appointmentFilterType, setAppointmentFilterType] = useState("all");
  const [appointmentFilterValue, setAppointmentFilterValue] = useState("");

  const [isAddScheduleOpen, setIsAddScheduleOpen] = useState(false);
  const [calendarDate, setCalendarDate] = useState(() => new Date());

  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState("");
  const [bookingDateCursor, setBookingDateCursor] = useState(() => new Date());

  const [bookingForm, setBookingForm] = useState({
    patient_name: "",
    appointment_date: "",
    appointment_time: "10:00 AM",
    service: "HIV Testing",
  });

  const schedulesSectionRef = useRef(null);
  const appointmentsSectionRef = useRef(null);

  useEffect(() => {
    document.title = "Clinic Appointments | HIVe";
  }, []);

  useEffect(() => {
    const updateCalendarMonth = () => {
      const now = new Date();

      setCalendarDate((previousDate) => {
        if (
          previousDate.getFullYear() === now.getFullYear() &&
          previousDate.getMonth() === now.getMonth()
        ) {
          return previousDate;
        }

        return new Date(now.getFullYear(), now.getMonth(), 1);
      });
    };

    updateCalendarMonth();
    const intervalId = setInterval(updateCalendarMonth, 60000);

    return () => clearInterval(intervalId);
  }, []);

  useEffect(() => {
    const loadAppointments = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await axios.get(
          `${API_BASE}/public_hive/appointments/`,
          {
            withCredentials: true,
            headers: {
              "X-CSRFToken": getCookie("csrftoken"),
            },
          }
        );

        setAppointments(response.data?.appointments || []);
        setStatusOptions(response.data?.status_options || []);
        setTodayDate(response.data?.date || null);

        setSummary(
          response.data?.summary || {
            today: 0,
            pending: 0,
            completed: 0,
            cancelled: 0,
          }
        );
      } catch {
        setError("Unable to load clinic appointments.");
      } finally {
        setLoading(false);
      }
    };

    loadAppointments();
  }, []);

  const currentDate = useMemo(
    () => (todayDate ? new Date(`${todayDate}T00:00:00`) : new Date()),
    [todayDate]
  );

  const displayDate = useMemo(
    () =>
      currentDate.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
    [currentDate]
  );

  // Appointment filters: all, month, day, or year.
  const filteredAppointments = useMemo(() => {
    if (appointmentFilterType === "all" || !appointmentFilterValue) {
      return appointments;
    }

    return appointments.filter((appointment) => {
      const date = String(appointment.appointment_date || "").slice(0, 10);

      if (!date) return false;

      if (appointmentFilterType === "month") {
        return date.startsWith(appointmentFilterValue);
      }

      if (appointmentFilterType === "day") {
        return date === appointmentFilterValue;
      }

      if (appointmentFilterType === "year") {
        return date.startsWith(`${appointmentFilterValue}-`);
      }

      return true;
    });
  }, [appointments, appointmentFilterType, appointmentFilterValue]);

  const calendar = useMemo(() => {
    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();
    const startDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells = [];

    for (let i = 0; i < startDay; i += 1) cells.push(null);
    for (let day = 1; day <= daysInMonth; day += 1) cells.push(day);
    while (cells.length % 7 !== 0) cells.push(null);

    return cells;
  }, [calendarDate]);

  const handlePreviousMonth = () => {
    setCalendarDate(
      (date) => new Date(date.getFullYear(), date.getMonth() - 1, 1)
    );
  };

  const handleNextMonth = () => {
    setCalendarDate(
      (date) => new Date(date.getFullYear(), date.getMonth() + 1, 1)
    );
  };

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
    const initialDate = todayDate
      ? new Date(`${todayDate}T00:00:00`)
      : new Date();

    setBookingDateCursor(initialDate);
    setBookingForm({
      patient_name: "",
      appointment_date: formatDateValue(initialDate),
      appointment_time: "10:00 AM",
      service: "HIV Testing",
    });

    setBookingError("");
    setIsBookingOpen(true);
    setIsAddScheduleOpen(false);
  };

  const closeBookingModal = () => {
    if (bookingSubmitting) return;

    setIsBookingOpen(false);
    setBookingError("");
  };

  const selectBookingDay = (day) => {
    if (!day) return;

    const date = new Date(
      bookingDateCursor.getFullYear(),
      bookingDateCursor.getMonth(),
      day
    );

    setBookingForm((current) => ({
      ...current,
      appointment_date: formatDateValue(date),
    }));
  };

  const bookingCalendar = useMemo(() => {
    const year = bookingDateCursor.getFullYear();
    const month = bookingDateCursor.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells = [];

    for (let i = 0; i < firstDay; i += 1) cells.push(null);
    for (let day = 1; day <= daysInMonth; day += 1) cells.push(day);
    while (cells.length % 7 !== 0) cells.push(null);

    return cells;
  }, [bookingDateCursor]);

  const handleBookingSubmit = async (event) => {
    event.preventDefault();

    if (
      !bookingForm.patient_name.trim() ||
      !bookingForm.appointment_date ||
      !bookingForm.appointment_time ||
      !bookingForm.service
    ) {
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
        }
      );

      const createdAppointment = response.data?.appointment;

      if (createdAppointment) {
        setAppointments((previous) => [createdAppointment, ...previous]);
      }

      setSummary((current) => ({
        ...current,
        today:
          current.today +
          (bookingForm.appointment_date === formatDateValue(new Date())
            ? 1
            : 0),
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

    const targetRef =
      section === "appointments"
        ? appointmentsSectionRef
        : schedulesSectionRef;

    targetRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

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
        }
      );

      const updatedAppointment = response.data?.appointment;

      if (updatedAppointment) {
        setAppointments((previous) =>
          previous.map((item) =>
            item.id === updatedAppointment.id ? updatedAppointment : item
          )
        );
      }
    } catch {
      setError("Unable to update appointment status.");
    }
  };

  const statusBadgeClass = (status) => {
    const normalized = String(status || "").toLowerCase();

    if (normalized === "completed") {
      return "border-[#66c27d] bg-[#eef9ef] text-[#2d8f4d]";
    }

    if (normalized === "cancelled" || normalized === "no_show") {
      return "border-[#ef8f8f] bg-[#fff1f1] text-[#d24646]";
    }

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
    {
      label: "WHO HIV/AIDS",
      href: "https://www.who.int/health-topics/hiv-aids",
    },
    { label: "UNAIDS", href: "https://www.unaids.org/" },
    { label: "PrEP Locator", href: "https://preplocator.org/" },
    { label: "Department of Health (DOH)", href: "https://doh.gov.ph/" },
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
              <span className="text-[0.95rem] font-semibold text-[#32613a]">
                Date
              </span>
              <span className="min-w-[11.5rem] rounded-full border border-[#b7dfbd] bg-white px-3 py-1.5 text-[0.92rem] font-semibold text-[#32613a]">
                {displayDate}
              </span>
            </div>

            <button
              type="button"
              onClick={openBookingModal}
              className="inline-flex items-center justify-center rounded-full border border-[#35c55e] bg-[#2fba4e] px-5 py-2 text-[0.95rem] font-bold text-white shadow-[0_3px_0_rgba(0,0,0,0.12)] transition hover:bg-[#28aa45]"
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

        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1480px)_160px]">
          <div className="w-full max-w-[1470px] overflow-hidden rounded-[18px] border border-[#31c34d] bg-[#dff0dc] shadow-[0_4px_0_rgba(0,0,0,0.12)]">
            <div className="flex items-center justify-between border-b border-[#31c34d] bg-[#cfe8cf] px-4 py-3">
              <button
                type="button"
                onClick={handlePreviousMonth}
                className="flex h-9 w-9 items-center justify-center rounded-full text-2xl font-bold hover:bg-white"
                aria-label="Previous month"
              >
                ‹
              </button>

              <h2 className="text-lg font-extrabold sm:text-xl">
                {calendarDate.toLocaleDateString("en-US", {
                  month: "long",
                  year: "numeric",
                })}
              </h2>

              <button
                type="button"
                onClick={handleNextMonth}
                className="flex h-9 w-9 items-center justify-center rounded-full text-2xl font-bold hover:bg-white"
                aria-label="Next month"
              >
                ›
              </button>
            </div>

            <div className="grid grid-cols-7 border-b border-[#31c34d] bg-[#cfe8cf] text-center text-xs font-extrabold sm:text-sm">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(
                (day) => (
                  <div key={day} className="border-r border-[#31c34d] px-1 py-2">
                    {day}
                  </div>
                )
              )}
            </div>

            <div className="grid grid-cols-7 text-center text-[1rem] font-bold text-[#1d1d1d]">
              {calendar.map((day, index) => {
                const now = new Date();
                const isToday =
                  day !== null &&
                  day === now.getDate() &&
                  calendarDate.getMonth() === now.getMonth() &&
                  calendarDate.getFullYear() === now.getFullYear();

                return (
                  <div
                    key={`${day ?? "blank"}-${index}`}
                    className={`flex min-h-[36px] items-center justify-center border-r border-b border-[#95c79b] px-1 py-2 text-sm sm:min-h-[42px] ${
                      isToday ? "bg-[#b8e8bd] font-extrabold text-[#12652b]" : ""
                    }`}
                  >
                    {day ?? ""}
                  </div>
                );
              })}
            </div>

            <div className="px-4 py-2 text-right text-xs text-[#4f6550]">
              The current day is highlighted.
            </div>
          </div>

          <div className="space-y-3 pt-2 lg:pt-0">
            {[
              { label: "Today", value: summary.today },
              { label: "Pending", value: summary.pending },
              { label: "Completed", value: summary.completed },
              { label: "Cancelled", value: summary.cancelled },
            ].map((item, index) => (
              <div
                key={item.label}
                className={`rounded-2xl border px-4 py-3 text-right shadow-[0_3px_0_rgba(0,0,0,0.10)] ${
                  index === 0
                    ? "border-[#9ad7a8] bg-[#eef9ef]"
                    : index === 1
                      ? "border-[#78c98a] bg-[#caedcf]"
                      : index === 2
                        ? "border-[#66c27d] bg-[#9edcab]"
                        : "border-[#50bf72] bg-[#58c26a]"
                }`}
              >
                <div className="text-left text-[0.85rem] font-semibold">
                  {item.label}
                </div>
                <div className="text-[1.35rem] font-extrabold">{item.value}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Section navigation and appointment filters */}
        <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex w-fit overflow-hidden rounded-full border border-[#26b94a] bg-[#24b54a] shadow-[0_3px_0_rgba(0,0,0,0.12)]">
            <button
              type="button"
              onClick={() => scrollToSection("appointments")}
              aria-pressed={activeSection === "appointments"}
              className={`rounded-full px-4 py-2 text-[0.95rem] font-semibold ${
                activeSection === "appointments"
                  ? "bg-[#cfe8cf] text-[#3f5d42]"
                  : "text-white hover:bg-[#1fa743]"
              }`}
            >
              Appointments
            </button>

            <button
              type="button"
              onClick={() => scrollToSection("schedules")}
              aria-pressed={activeSection === "schedules"}
              className={`rounded-full px-4 py-2 text-[0.95rem] font-semibold ${
                activeSection === "schedules"
                  ? "bg-[#cfe8cf] text-[#3f5d42]"
                  : "text-white hover:bg-[#1fa743]"
              }`}
            >
              Schedules
            </button>
          </div>

          {activeSection === "appointments" && (
            <div className="flex flex-wrap items-center gap-2">
              <label
                htmlFor="appointment-filter-type"
                className="text-[0.95rem] font-medium"
              >
                Filter by:
              </label>

              <select
                id="appointment-filter-type"
                value={appointmentFilterType}
                onChange={(event) => {
                  setAppointmentFilterType(event.target.value);
                  setAppointmentFilterValue("");
                }}
                className="rounded-full border border-[#33c457] bg-[#effcef] px-4 py-2 text-sm font-semibold outline-none"
              >
                <option value="all">All Appointments</option>
                <option value="month">Month</option>
                <option value="day">Day</option>
                <option value="year">Year</option>
              </select>

              {appointmentFilterType === "month" && (
                <input
                  type="month"
                  aria-label="Choose appointment month"
                  value={appointmentFilterValue}
                  onChange={(event) =>
                    setAppointmentFilterValue(event.target.value)
                  }
                  className="rounded-full border border-[#33c457] bg-white px-4 py-2 text-sm"
                />
              )}

              {appointmentFilterType === "day" && (
                <input
                  type="date"
                  aria-label="Choose appointment date"
                  value={appointmentFilterValue}
                  onChange={(event) =>
                    setAppointmentFilterValue(event.target.value)
                  }
                  className="rounded-full border border-[#33c457] bg-white px-4 py-2 text-sm"
                />
              )}

              {appointmentFilterType === "year" && (
                <input
                  type="number"
                  aria-label="Choose appointment year"
                  placeholder="Enter year"
                  min="2000"
                  max="2100"
                  value={appointmentFilterValue}
                  onChange={(event) =>
                    setAppointmentFilterValue(event.target.value)
                  }
                  className="w-32 rounded-full border border-[#33c457] bg-white px-4 py-2 text-sm"
                />
              )}
            </div>
          )}

          {activeSection === "schedules" && (
            <button
              type="button"
              onClick={() => {
                setIsBookingOpen(false);
                setIsAddScheduleOpen(true);
              }}
              className="inline-flex items-center justify-center gap-2 self-start rounded-full border border-[#35c55e] bg-[#2fba4e] px-5 py-2 text-[0.95rem] font-bold text-white shadow-[0_3px_0_rgba(0,0,0,0.12)] transition hover:bg-[#28aa45]"
            >
              <span className="text-xl leading-none">+</span>
              Add Schedule
            </button>
          )}
        </div>

        {/* Appointment table */}
        {activeSection === "appointments" && (
          <div
            ref={appointmentsSectionRef}
            className="mt-4 overflow-x-auto rounded-[18px] border border-[#31c34d] bg-white shadow-[0_4px_0_rgba(0,0,0,0.12)]"
          >
            <div className="min-w-[850px]">
              <div className="grid grid-cols-[1.2fr_1fr_0.8fr_1.2fr_0.9fr_0.9fr] border-b border-[#31c34d] bg-[#eef9ef] px-4 py-3 font-extrabold">
                <div>Patient</div>
                <div>Date</div>
                <div>Time</div>
                <div>Service</div>
                <div>Status</div>
                <div className="text-center">Action</div>
              </div>

              {loading ? (
                <div className="px-4 py-10 text-center text-sm">
                  Loading appointments...
                </div>
              ) : filteredAppointments.length === 0 ? (
                <div className="px-4 py-10 text-center text-sm">
                  {appointments.length === 0
                    ? "No appointments yet."
                    : "No appointments found for the selected filter."}
                </div>
              ) : (
                filteredAppointments.map((appointment) => (
                  <div
                    key={appointment.id}
                    className="grid grid-cols-[1.2fr_1fr_0.8fr_1.2fr_0.9fr_0.9fr] items-center border-b border-[#31c34d] px-4 py-4 text-[0.95rem] text-[#222] last:border-b-0"
                  >
                    <div className="font-medium">
                      {appointment.patient_name || "—"}
                    </div>
                    <div>{appointment.appointment_date || "—"}</div>
                    <div>{appointment.appointment_time || "—"}</div>
                    <div>{appointment.service || "—"}</div>
                    <div>
                      <span
                        className={`inline-flex rounded-full border px-4 py-1 text-[0.82rem] font-medium ${statusBadgeClass(
                          appointment.status
                        )}`}
                      >
                        {appointment.status_label || "Scheduled"}
                      </span>
                    </div>
                    <div className="flex justify-center">
                      <select
                        value={appointment.status}
                        onChange={(event) =>
                          handleStatusChange(appointment.id, event.target.value)
                        }
                        className="rounded-full border border-[#35c55e] bg-[#effcef] px-3 py-2 text-sm outline-none"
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
        )}

        {/* Schedules section */}
        {activeSection === "schedules" && (
          <div
            ref={schedulesSectionRef}
            className="mt-4 rounded-[18px] border border-[#31c34d] bg-white p-6 shadow-[0_4px_0_rgba(0,0,0,0.12)]"
          >
            <h2 className="text-xl font-extrabold text-[#2f4a2b]">
              Clinic Schedules
            </h2>
            <p className="mt-2 text-sm text-[#547056]">
              Use Add Schedule to enter your clinic's operating hours.
            </p>
          </div>
        )}

        {/* Footer */}
        <footer className="mt-10 min-h-[320px] w-full border-t-[4px] border-[#0b7a1b] bg-[#eef8e8] text-[#2f4a2b]">
          <div className="mx-auto max-w-[1600px] px-4 py-10 sm:px-6 lg:px-10">
            <div className="grid gap-10 lg:grid-cols-[1.1fr_0.8fr_1fr] lg:gap-16">
              <div className="space-y-5">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex h-[50px] w-[50px] shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#ff3b3b] bg-[#FFCECE] p-1.5">
                    <img
                      src={ribbon}
                      alt="HIVe ribbon icon"
                      className="h-full w-full object-contain"
                    />
                  </div>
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

              <div>
                <h3 className="text-[1.25rem] font-medium uppercase tracking-[0.04em]">
                  Quick Links
                </h3>
                <ul className="mt-6 space-y-2 text-[0.92rem]">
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

              <div>
                <h3 className="text-[1.25rem] font-medium uppercase tracking-[0.04em]">
                  Health Resources
                </h3>
                <ul className="mt-6 space-y-2 text-[0.92rem]">
                  {healthResources.map((item) => (
                    <li key={item.label}>
                      <a
                        href={item.href}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 hover:text-[#0b7a1b] hover:underline"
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
      </div>

      {/* BOOK APPOINTMENT MODAL — independent modal */}
      {isBookingOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/45 px-4 py-6 backdrop-blur-[2px]"
          onClick={closeBookingModal}
          role="presentation"
        >
          <div
            className="relative my-auto w-full max-w-[980px] overflow-hidden bg-[#eaf7e9] shadow-[0_28px_70px_rgba(0,0,0,0.25)]"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="booking-modal-title"
          >
            <button
              type="button"
              onClick={closeBookingModal}
              className="absolute right-4 top-4 z-10 flex h-11 w-11 items-center justify-center rounded-full text-3xl font-black text-black hover:bg-black/5"
              aria-label="Close booking modal"
            >
              ×
            </button>

            <div className="grid min-h-[640px] lg:grid-cols-[1.18fr_0.82fr] xl:grid-cols-[1.22fr_0.78fr]">
              <div className="border-b border-[#c7ebcf] bg-[#cff8d6] px-5 py-5 sm:px-6 sm:py-6 lg:border-b-0 lg:border-r">
                <div className="text-center">
                  <h2
                    id="booking-modal-title"
                    className="text-[1.85rem] font-extrabold tracking-wide text-[#274d37] sm:text-[2.15rem]"
                  >
                    BOOK APPOINTMENT
                  </h2>
                  <div className="mx-auto mt-1 h-1 w-36 bg-[#138f44]" />
                  <p className="mt-1 text-[0.95rem] font-semibold text-[#1f4e36]">
                    {user?.clinic_name || "CEBU CLINIC"}
                  </p>
                </div>

                
<div className="mt-5 grid items-start gap-4 xl:grid-cols-[0.95fr_1.05fr]">
  {/* Calendar */}
  <div className="w-full rounded-[24px] border border-[#dcebdd] bg-white p-4 shadow-[0_8px_24px_rgba(30,90,45,0.07)] sm:p-5">
    {/* Calendar header */}
    <div className="mb-5 flex items-center justify-between gap-2">
      <button
        type="button"
        onClick={() =>
          setBookingDateCursor(
            new Date(
              bookingDateCursor.getFullYear(),
              bookingDateCursor.getMonth() - 1,
              1
            )
          )
        }
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#dcebdd] bg-[#f5fbf5] text-2xl font-semibold text-[#31583a] transition hover:border-[#35c55e] hover:bg-[#e6f8e9]"
        aria-label="Previous booking month"
      >
        ‹
      </button>

      <span className="text-center text-sm font-extrabold text-[#274d37] sm:text-base">
        {bookingDateCursor.toLocaleDateString("en-US", {
          month: "long",
          year: "numeric",
        })}
      </span>

      <button
        type="button"
        onClick={() =>
          setBookingDateCursor(
            new Date(
              bookingDateCursor.getFullYear(),
              bookingDateCursor.getMonth() + 1,
              1
            )
          )
        }
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#dcebdd] bg-[#f5fbf5] text-2xl font-semibold text-[#31583a] transition hover:border-[#35c55e] hover:bg-[#e6f8e9]"
        aria-label="Next booking month"
      >
        ›
      </button>
    </div>

    {/* Weekday labels */}
    <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
      {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(
        (day) => (
          <div
            key={day}
            className="flex min-w-0 items-center justify-center py-2 text-[10px] font-extrabold uppercase tracking-wide text-[#7a8f7f] sm:text-xs"
          >
            {day}
          </div>
        )
      )}
    </div>

    {/* Square date buttons */}
    <div className="mt-2 grid grid-cols-7 gap-1.5 sm:gap-2">
      {bookingCalendar.map((day, index) => {
        const selected =
          day !== null &&
          bookingForm.appointment_date ===
            formatDateValue(
              new Date(
                bookingDateCursor.getFullYear(),
                bookingDateCursor.getMonth(),
                day
              )
            );

        const isToday =
          day !== null &&
          day === new Date().getDate() &&
          bookingDateCursor.getMonth() === new Date().getMonth() &&
          bookingDateCursor.getFullYear() === new Date().getFullYear();

        return (
          <button
            key={`${day ?? "blank"}-${index}`}
            type="button"
            disabled={!day}
            onClick={() => selectBookingDay(day)}
            aria-pressed={Boolean(selected)}
            aria-label={
              day
                ? `${bookingDateCursor.toLocaleDateString("en-US", {
                    month: "long",
                  })} ${day}${selected ? ", selected" : ""}`
                : undefined
            }
            className={`flex aspect-square min-w-0 items-center justify-center rounded-lg border text-xs font-bold transition-all duration-200 sm:rounded-xl sm:text-sm ${
              !day
                ? "cursor-default border-transparent bg-transparent"
                : selected
                  ? "border-[#1565d8] bg-[#1565d8] text-white shadow-md"
                  : isToday
                    ? "border-[#39b95b] bg-[#e8f8eb] text-[#187536] hover:bg-[#d5f1da]"
                    : "border-[#e6eee6] bg-[#f8fbf8] text-[#31583a] hover:border-[#35c55e] hover:bg-[#e6f8e9]"
            }`}
          >
            {day ?? ""}
          </button>
        );
      })}
    </div>

    {/* Selected date information */}
    <div className="mt-5 rounded-xl bg-[#f2faf2] px-3 py-3">
      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#6b856e]">
        Selected appointment date
      </p>
      <p className="mt-1 text-sm font-extrabold text-[#274d37]">
        {bookingForm.appointment_date
          ? formatBookingDate(
              new Date(`${bookingForm.appointment_date}T00:00:00`)
            )
          : "Please select a date"}
      </p>
    </div>
  </div>

  {/* Services */}
  <div className="rounded-[22px] border border-[#c8efd0] bg-[#d8fadf] p-4 sm:p-5">
    <div className="text-xs font-bold uppercase tracking-[0.22em] text-[#267d3d]">
      Services
    </div>

    <p className="mt-2 text-sm leading-relaxed text-[#527458]">
      Choose the clinic service for your appointment.
    </p>

    <div className="mt-4 grid grid-cols-1 gap-3">
      {bookingServices.map((service) => {
        const selected = bookingForm.service === service;

        return (
          <button
            key={service}
            type="button"
            onClick={() =>
              setBookingForm((current) => ({
                ...current,
                service,
              }))
            }
            className={`flex min-h-[54px] w-full items-center justify-center rounded-2xl border px-4 py-3 text-sm font-semibold transition-all duration-200 ${
              selected
                ? "border-[#15994a] bg-white text-[#15663c] shadow-sm"
                : "border-[#a8e3b5] bg-[#f5fff7] text-[#3e5f45] hover:border-[#35c55e] hover:bg-white"
            }`}
          >
            {service}
          </button>
        );
      })}
    </div>
  </div>
</div>


                <div className="mt-4 rounded-[22px] bg-[#11b95e] px-4 py-4 sm:px-5">
                  <div className="text-xs font-bold uppercase tracking-[0.22em] text-white">
                    Time Schedule
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {bookingTimes.map((time) => {
                      const selected = bookingForm.appointment_time === time;

                      return (
                        <button
                          key={time}
                          type="button"
                          onClick={() =>
                            setBookingForm((current) => ({
                              ...current,
                              appointment_time: time,
                            }))
                          }
                          className={`min-h-[50px] rounded-full px-3 py-2 text-xs font-semibold ${
                            selected
                              ? "bg-white text-[#1f5131]"
                              : "bg-[#f5fff7] text-[#1f5131] hover:bg-white"
                          }`}
                        >
                          {time}
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-3 text-xs font-semibold uppercase text-white/90">
                    12:00 PM - LUNCH TIME
                  </div>
                </div>
              </div>

              <form
                onSubmit={handleBookingSubmit}
                className="bg-[#edf9f0] px-5 py-5 sm:px-6 sm:py-6"
              >
                <h3 className="text-[1.55rem] font-medium text-[#1f2a22]">
                  Confirm Your Booking
                </h3>

                <div className="mt-6 space-y-5">
                  <label className="block">
                    <span className="mb-2 block text-sm font-semibold">
                      Email:
                    </span>
                    <input
                      type="text"
                      value={user?.email || user?.username || ""}
                      readOnly
                      className="w-full rounded-[18px] border border-[#8ae0af] bg-[#fafffb] px-4 py-3.5 text-sm outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-2 block text-sm font-semibold">
                      Name:
                    </span>
                    <input
                      type="text"
                      value={bookingForm.patient_name}
                      onChange={(event) =>
                        setBookingForm((current) => ({
                          ...current,
                          patient_name: event.target.value,
                        }))
                      }
                      placeholder="Enter patient name"
                      required
                      className="w-full rounded-[18px] border border-[#8ae0af] bg-white px-4 py-3.5 text-sm outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-2 block text-sm font-semibold">
                      Services:
                    </span>
                    <input
                      type="text"
                      value={bookingForm.service}
                      readOnly
                      className="w-full rounded-[18px] border border-[#8ae0af] bg-[#fafffb] px-4 py-3.5 text-sm outline-none"
                    />
                  </label>

                  <div>
                    <span className="mb-2 block text-sm font-semibold">
                      Date &amp; Time:
                    </span>
                    <div className="rounded-[18px] border border-[#8ae0af] bg-white px-4 py-4 text-sm">
                      <div className="text-[#198f44]">
                        📅{" "}
                        {bookingForm.appointment_date
                          ? formatBookingDate(
                              new Date(
                                `${bookingForm.appointment_date}T00:00:00`
                              )
                            )
                          : "Select a date"}
                      </div>
                      <div className="mt-2 font-semibold text-[#198f44]">
                        🕒 {bookingForm.appointment_time}
                      </div>
                    </div>
                  </div>
                </div>

                {bookingError && (
                  <div className="mt-4 rounded-2xl border border-[#f1b3b3] bg-white px-4 py-3 text-sm text-[#cb4d4d]">
                    {bookingError}
                  </div>
                )}

                <div className="mt-6 flex justify-center">
                  <button
                    type="submit"
                    disabled={bookingSubmitting}
                    className="w-full max-w-[320px] rounded-full bg-[#0dbf61] px-6 py-3.5 font-bold text-white shadow-[0_4px_0_rgba(0,0,0,0.12)] hover:bg-[#0aa755] disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {bookingSubmitting ? "Confirming..." : "Confirm"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ADD SCHEDULE MODAL — separate from the booking modal */}
      {isAddScheduleOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-black/45 px-4 py-6 backdrop-blur-[2px]"
          onClick={() => setIsAddScheduleOpen(false)}
          role="presentation"
        >
          <div
            className="relative my-auto w-full max-w-[520px] rounded-[24px] border border-[#b7dfbd] bg-[#f6fff5] p-6 shadow-[0_28px_70px_rgba(0,0,0,0.25)] sm:p-8"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-schedule-title"
          >
            <button
              type="button"
              onClick={() => setIsAddScheduleOpen(false)}
              className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full text-3xl font-bold text-[#38523d] hover:bg-[#e2f5e4]"
              aria-label="Close Add Schedule"
            >
              ×
            </button>

            <div className="mb-6">
              <p className="text-sm font-bold uppercase tracking-[0.18em] text-[#16823b]">
                Clinic Schedule
              </p>
              <h2
                id="add-schedule-title"
                className="mt-2 text-2xl font-extrabold text-[#274d37]"
              >
                Add New Schedule
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#5b725e]">
                Set the date and operating hours for your clinic.
              </p>
            </div>

            <form
              onSubmit={(event) => {
                event.preventDefault();
                alert(
                  "The schedule form is ready. Database saving still needs to be connected."
                );
                setIsAddScheduleOpen(false);
              }}
              className="space-y-5"
            >
              <label className="block">
                <span className="mb-2 block text-sm font-semibold">
                  Schedule Name
                </span>
                <input
                  type="text"
                  name="schedule_name"
                  placeholder="e.g. HIV Testing Schedule"
                  required
                  className="w-full rounded-2xl border border-[#a8dcb0] bg-white px-4 py-3 text-sm outline-none focus:border-[#2fba4e] focus:ring-2 focus:ring-[#35c55e]/20"
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-semibold">
                  Schedule Date
                </span>
                <input
                  type="date"
                  name="schedule_date"
                  min={formatDateValue(new Date())}
                  required
                  className="w-full rounded-2xl border border-[#a8dcb0] bg-white px-4 py-3 text-sm outline-none focus:border-[#2fba4e] focus:ring-2 focus:ring-[#35c55e]/20"
                />
              </label>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-2 block text-sm font-semibold">
                    Start Time
                  </span>
                  <input
                    type="time"
                    name="start_time"
                    required
                    className="w-full rounded-2xl border border-[#a8dcb0] bg-white px-4 py-3 text-sm outline-none focus:border-[#2fba4e] focus:ring-2 focus:ring-[#35c55e]/20"
                  />
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm font-semibold">
                    End Time
                  </span>
                  <input
                    type="time"
                    name="end_time"
                    required
                    className="w-full rounded-2xl border border-[#a8dcb0] bg-white px-4 py-3 text-sm outline-none focus:border-[#2fba4e] focus:ring-2 focus:ring-[#35c55e]/20"
                  />
                </label>
              </div>

              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setIsAddScheduleOpen(false)}
                  className="rounded-full border border-[#a8dcb0] bg-white px-5 py-3 text-sm font-bold text-[#38523d] hover:bg-[#edf8ee]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-[#2fba4e] px-6 py-3 text-sm font-bold text-white shadow-[0_3px_0_rgba(0,0,0,0.10)] hover:bg-[#28aa45]"
                >
                  Save Schedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default ClinicAppointments;