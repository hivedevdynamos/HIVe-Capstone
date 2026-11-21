import { useContext, useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import { API_BASE, UserContext, getCookie } from "../../UserContext.jsx";

/*
  CLINIC PALETTE
  #FF3D3D bright red   #1A1A1A near black   #FFE4E1 soft pink
  #B22222 dark red     #E0E0E0 light grey   (#FFF5F3 = pink tint)
*/

const FOCUS =
  "focus:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3D3D]/30";

const CARD =
  "rounded-3xl border-2 border-[#E0E0E0] bg-white shadow-[0_6px_0_rgba(26,26,26,0.08)]";

const primaryBtn =
  "inline-flex items-center justify-center rounded-full border-2 border-white bg-gradient-to-b from-[#FF3D3D] to-[#B22222] px-6 py-2.5 text-sm font-bold text-white shadow-[0_5px_0_rgba(26,26,26,0.45)] transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-[0_2px_0_rgba(26,26,26,0.45)] disabled:cursor-not-allowed disabled:opacity-70 " +
  FOCUS;

const ghostBtn =
  "inline-flex items-center justify-center rounded-full border-2 border-[#1A1A1A] bg-white px-6 py-2.5 text-sm font-bold text-[#1A1A1A] transition hover:bg-[#1A1A1A] hover:text-white " +
  FOCUS;

const deleteBtn =
  "inline-flex items-center justify-center rounded-full border-2 border-[#B22222] bg-white px-3 py-1.5 text-xs font-bold text-[#B22222] transition hover:bg-[#B22222] hover:text-white disabled:cursor-not-allowed disabled:opacity-50 " +
  FOCUS;

const fieldClass =
  "w-full rounded-full border-2 border-[#E0E0E0] bg-white px-5 py-3 text-sm font-medium text-[#1A1A1A] outline-none transition-all duration-200 placeholder:font-normal placeholder:text-[#1A1A1A]/40 hover:border-[#FF3D3D]/60 focus:border-[#B22222] focus:shadow-[0_0_0_4px_rgba(255,61,61,0.2)] read-only:bg-[#FFF5F3]";

const selectClass =
  "rounded-full border-2 border-[#E0E0E0] bg-white px-4 py-2 text-sm font-semibold text-[#1A1A1A] outline-none transition hover:border-[#FF3D3D]/60 focus:border-[#B22222] focus:shadow-[0_0_0_4px_rgba(255,61,61,0.2)]";

function ClinicAppointments() {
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
    no_show: 0,
  });

  const [activeSection, setActiveSection] = useState("appointments");
  const [appointmentFilterType, setAppointmentFilterType] = useState("all");
  const [appointmentFilterValue, setAppointmentFilterValue] = useState("");

  const [isAddScheduleOpen, setIsAddScheduleOpen] = useState(false);

  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState("");
  const [bookingDateCursor, setBookingDateCursor] = useState(() => new Date());

  const [deletingAppointmentId, setDeletingAppointmentId] = useState(null);

  // Services retrieved from the database
  const [bookingServices, setBookingServices] = useState([]);
  const [bookingServicesLoading, setBookingServicesLoading] = useState(false);

  const [bookingForm, setBookingForm] = useState({
    patient_name: "",
    appointment_date: "",
    appointment_time: "",
    service_id: "",
    clinic_id: "",
  });

  const schedulesSectionRef = useRef(null);
  const appointmentsSectionRef = useRef(null);

  // =========================================================
  // PAGE TITLE
  // =========================================================

  useEffect(() => {
    document.title = "Clinic Appointments | HIVe";
  }, []);

  // =========================================================
  // LOAD APPOINTMENTS
  // =========================================================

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
            no_show: 0,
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

  // =========================================================
  // LOAD APPROVED BOOKING SERVICES AND THEIR SCHEDULES
  // =========================================================

  useEffect(() => {
    const loadBookingServices = async () => {
      try {
        setBookingServicesLoading(true);

        const response = await axios.get(
          `${API_BASE}/public_hive/clinic-appointment-options/`,
          {
            withCredentials: true,
            headers: {
              "X-CSRFToken": getCookie("csrftoken"),
            },
          }
        );

        const clinics = Array.isArray(response.data?.clinics)
          ? response.data.clinics
          : [];

        const services = clinics.flatMap((clinic) =>
          (Array.isArray(clinic.services) ? clinic.services : []).map(
            (service) => {
              const schedules = Array.isArray(service.schedules)
                ? service.schedules.map((schedule) => ({
                    id:
                      schedule.sched_id ??
                      schedule.schedule_id ??
                      schedule.id,

                    day_of_week: String(
                      schedule.sched_day_of_week ??
                      schedule.day_of_week ??
                      schedule.day ??
                      ""
                    )
                      .slice(0, 3)
                      .toLowerCase(),

                    start_time: String(
                      schedule.sched_start_time ??
                      schedule.start_time ??
                      schedule.start ??
                      ""
                    ).slice(0, 5),

                    end_time: String(
                      schedule.sched_end_time ??
                      schedule.end_time ??
                      schedule.end ??
                      ""
                    ).slice(0, 5),

                    slot_duration:
                      Number(
                        schedule.sched_slot_duration ??
                        schedule.slot_duration ??
                        schedule.duration
                      ) || 30,

                    note:
                      schedule.sched_note ??
                      schedule.note ??
                      "",

                    deactivated_at:
                      schedule.sched_deactivated_at ??
                      schedule.deactivated_at ??
                      null,
                  }))
                : [];

              return {
                ...service,

                id:
                  service.service_id ??
                  service.id,

                title:
                  service.title ??
                  service.service_name ??
                  service.service_title ??
                  "Untitled Service",

                clinic_name:
                  clinic.clinic_name ??
                  clinic.name ??
                  "",

                clinic_id:
                  clinic.clinic_id ??
                  clinic.id,

                schedules: schedules.filter(
                  (schedule) => !schedule.deactivated_at
                ),
              };
            }
          )
        );

        console.log("BOOKING SERVICES:", services);

        setBookingServices(services);
      } catch (error) {
        console.error("Unable to load booking services:", error);
        setBookingServices([]);
      } finally {
        setBookingServicesLoading(false);
      }
    };

    loadBookingServices();
  }, []);

  // =========================================================
  // CURRENT DATE
  // =========================================================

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

  // =========================================================
  // APPOINTMENT FILTERS
  // =========================================================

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

  // =========================================================
  // BOOKING SERVICES AND SCHEDULES
  // =========================================================

  const selectedBookingService = bookingServices.find(
    (service) =>
      String(service.id) === String(bookingForm.service_id)
  );

  const selectedDayOfWeek = bookingForm.appointment_date
    ? ["sun", "mon", "tue", "wed", "thu", "fri", "sat"][
        new Date(`${bookingForm.appointment_date}T00:00:00`).getDay()
      ]
    : null;

  // Only schedules belonging to the selected service
  // and selected appointment day are displayed.
  const selectedServiceSchedules = selectedBookingService
    ? selectedBookingService.schedules.filter(
        (schedule) => schedule.day_of_week === selectedDayOfWeek
      )
    : [];

  // Convert database time into a readable time label.
  const formatBookingTime = (time) => {
    if (!time) return "—";

    const [hours, minutes] = String(time).split(":").map(Number);

    if (Number.isNaN(hours) || Number.isNaN(minutes)) {
      return String(time);
    }

    const date = new Date();

    date.setHours(hours, minutes, 0, 0);

    return date.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    });
  };

  // Convert appointment time into 12-hour format.
  // Examples: 15:30 -> 3:30 PM, 09:00 -> 9:00 AM
  const formatAppointmentTime = (time) => {
    if (!time) return "—";

    const value = String(time).trim();

    // Already formatted in 12-hour format.
    if (/AM|PM/i.test(value)) {
      return value;
    }

    const match = value.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);

    if (!match) {
      return value;
    }

    const hours = Number(match[1]);
    const minutes = Number(match[2]);

    if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
      return value;
    }

    const period = hours >= 12 ? "PM" : "AM";
    const displayHour = hours % 12 || 12;

    return `${displayHour}:${String(minutes).padStart(2, "0")} ${period}`;
  };

  // Generate appointment slots using the selected service's schedule.
  // Automatically insert 12:00 PM as a disabled lunch break
  // whenever the schedule covers noon.
  const bookingTimes = useMemo(() => {
    const allSlots = [];

    selectedServiceSchedules.forEach((schedule) => {
      const slots = [];

      const [startHour, startMinute] = schedule.start_time
        .split(":")
        .map(Number);

      const [endHour, endMinute] = schedule.end_time
        .split(":")
        .map(Number);

      let currentMinutes = startHour * 60 + startMinute;
      const endMinutes = endHour * 60 + endMinute;
      const duration = Number(schedule.slot_duration);

      if (!duration || duration <= 0) {
        return;
      }

      while (currentMinutes + duration <= endMinutes) {
        const hours = Math.floor(currentMinutes / 60);
        const minutes = currentMinutes % 60;

        const timeValue = `${String(hours).padStart(2, "0")}:${String(
          minutes
        ).padStart(2, "0")}`;

        const isLunchBreak = timeValue === "12:00";

        slots.push({
          value: timeValue,
          label: formatBookingTime(timeValue),
          note: isLunchBreak ? "Lunch Break" : schedule.note || "",
          schedule_id: schedule.id,
          isLunchBreak,
        });

        currentMinutes += duration;
      }

      // Add a lunch break even when the schedule's slot duration
      // does not naturally generate a 12:00 PM slot.
      const noonMinutes = 12 * 60;
      const scheduleStart = startHour * 60 + startMinute;

      if (scheduleStart <= noonMinutes && endMinutes > noonMinutes) {
        const hasNoonSlot = slots.some(
          (slot) => slot.value === "12:00"
        );

        if (!hasNoonSlot) {
          slots.push({
            value: "12:00",
            label: "12:00 PM",
            note: "Lunch Break",
            schedule_id: schedule.id,
            isLunchBreak: true,
          });
        }
      }

      allSlots.push(...slots);
    });

    // Remove duplicate times when multiple schedules overlap.
    const uniqueSlots = new Map();

    allSlots.forEach((slot) => {
      if (!uniqueSlots.has(slot.value)) {
        uniqueSlots.set(slot.value, slot);
      }
    });

    return Array.from(uniqueSlots.values()).sort((a, b) => {
      const [aHour, aMinute] = a.value.split(":").map(Number);
      const [bHour, bMinute] = b.value.split(":").map(Number);

      return aHour * 60 + aMinute - (bHour * 60 + bMinute);
    });
  }, [selectedServiceSchedules]);

  // Retrieve unique notes from the selected service's schedules.
  const selectedScheduleNotes = [
    ...new Set(
      selectedServiceSchedules
        .map((schedule) => schedule.note?.trim())
        .filter(Boolean)
    ),
  ];

  // =========================================================
  // DATE FORMATTING
  // =========================================================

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

  // =========================================================
  // OPEN BOOKING MODAL
  // =========================================================

  const openBookingModal = () => {
    const initialDate = todayDate
      ? new Date(`${todayDate}T00:00:00`)
      : new Date();

    setBookingDateCursor(initialDate);

    setBookingForm({
      patient_name: "",
      appointment_date: formatDateValue(initialDate),
      appointment_time: "",
      service_id: "",
      clinic_id: "",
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

  // =========================================================
  // SELECT BOOKING DATE
  // =========================================================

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
      appointment_time: "",
    }));
  };

  // =========================================================
  // BOOKING CALENDAR
  // =========================================================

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

  // =========================================================
  // SUBMIT BOOKING
  // =========================================================

  const handleBookingSubmit = async (event) => {
    event.preventDefault();

    if (
      !bookingForm.patient_name.trim() ||
      !bookingForm.appointment_date ||
      !bookingForm.appointment_time ||
      !bookingForm.service_id || !bookingForm.clinic_id
    ) {
      setBookingError(
        "Please complete the booking details before confirming."
      );
      return;
    }

    // Prevent lunch break from ever being submitted as a booking.
    if (bookingForm.appointment_time === "12:00") {
      setBookingError("12:00 PM is reserved for the clinic lunch break.");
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
          clinic_id: bookingForm.clinic_id,
          service_id: bookingForm.service_id,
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
        setAppointments((previous) => [
          createdAppointment,
          ...previous,
        ]);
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
    } catch (error) {
      console.error("Unable to save booking:", error);
      setBookingError("Unable to save this booking. Please try again.");
    } finally {
      setBookingSubmitting(false);
    }
  };

  // =========================================================
  // SECTION NAVIGATION
  // =========================================================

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

  // =========================================================
  // UPDATE APPOINTMENT STATUS
  // =========================================================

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

        // Update summary counts when the appointment status changes.
        setSummary((current) => {
          const updated = { ...current };

          const oldStatus = String(
            appointments.find((item) => item.id === appointmentId)?.status || ""
          ).toLowerCase();

          const newStatus = String(nextStatus || "").toLowerCase();

          if (oldStatus !== newStatus) {
            if (oldStatus === "scheduled") {
              updated.pending = Math.max(0, updated.pending - 1);
            }

            if (oldStatus === "completed") {
              updated.completed = Math.max(0, updated.completed - 1);
            }

            if (oldStatus === "cancelled") {
              updated.cancelled = Math.max(0, updated.cancelled - 1);
            }

            if (oldStatus === "no_show") {
              updated.no_show = Math.max(0, updated.no_show - 1);
            }

            if (newStatus === "scheduled") {
              updated.pending += 1;
            }

            if (newStatus === "completed") {
              updated.completed += 1;
            }

            if (newStatus === "cancelled") {
              updated.cancelled += 1;
            }

            if (newStatus === "no_show") {
              updated.no_show = (updated.no_show || 0) + 1;
            }
          }

          return updated;
        });
      }
    } catch {
      setError("Unable to update appointment status.");
    }
  };

  // =========================================================
  // DELETE APPOINTMENT
  // =========================================================

  const handleDeleteAppointment = async (appointment) => {
    const patientName = appointment.patient_name || "this patient";

    const confirmed = window.confirm(
      `Are you sure you want to delete the appointment for ${patientName}?\n\nThis action cannot be undone.`
    );

    if (!confirmed) return;

    try {
      setDeletingAppointmentId(appointment.id);
      setError("");

      await axios.delete(
        `${API_BASE}/public_hive/appointments/${appointment.id}/`,
        {
          withCredentials: true,
          headers: {
            "X-CSRFToken": getCookie("csrftoken"),
          },
        }
      );

      // Remove the appointment from the frontend immediately.
      setAppointments((previous) =>
        previous.filter((item) => item.id !== appointment.id)
      );

      // Update summary counts.
      setSummary((current) => {
        const updated = { ...current };

        const appointmentDate = String(
          appointment.appointment_date || ""
        ).slice(0, 10);

        const appointmentStatus = String(
          appointment.status || ""
        ).toLowerCase();

        if (appointmentDate === todayDate) {
          updated.today = Math.max(0, updated.today - 1);
        }

        if (appointmentStatus === "scheduled") {
          updated.pending = Math.max(0, updated.pending - 1);
        }

        if (appointmentStatus === "completed") {
          updated.completed = Math.max(0, updated.completed - 1);
        }

        if (appointmentStatus === "cancelled") {
          updated.cancelled = Math.max(0, updated.cancelled - 1);
        }

        if (appointmentStatus === "no_show") {
          updated.no_show = Math.max(0, (updated.no_show || 0) - 1);
        }

        return updated;
      });
    } catch (error) {
      console.error("Unable to delete appointment:", error);

      setError(
        error.response?.data?.message ||
          "Unable to delete this appointment. Please try again."
      );
    } finally {
      setDeletingAppointmentId(null);
    }
  };

  // =========================================================
  // STATUS BADGE
  // =========================================================

  const statusBadgeClass = (status) => {
    const normalized = String(status || "").toLowerCase();

    if (normalized === "completed") {
      return "border-emerald-300 bg-emerald-50 text-emerald-700";
    }

    if (normalized === "cancelled" || normalized === "no_show") {
      return "border-[#B22222]/40 bg-[#FFE4E1] text-[#B22222]";
    }

    return "border-[#1A1A1A]/25 bg-[#E0E0E0]/50 text-[#1A1A1A]";
  };

  const summaryTiles = [
    { label: "Today", value: summary.today, tone: "bg-white text-[#1A1A1A]" },
    { label: "Pending", value: summary.pending, tone: "bg-[#FFE4E1] text-[#B22222]" },
    { label: "Completed", value: summary.completed, tone: "bg-[#FF3D3D] text-white" },
    { label: "Cancelled", value: summary.cancelled, tone: "bg-[#1A1A1A] text-white" },
  ];

  const statusSelect = (appointment) => (
    <select
      value={appointment.status}
      aria-label={`Change status for ${appointment.patient_name || "appointment"}`}
      onChange={(event) =>
        handleStatusChange(appointment.id, event.target.value)
      }
      className={`${selectClass} py-1.5`}
    >
      {statusOptions.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );

  const statusBadge = (appointment) => (
    <span
      className={`inline-flex rounded-full border px-3 py-1 text-xs font-bold ${statusBadgeClass(
        appointment.status
      )}`}
    >
      {appointment.status_label || "Scheduled"}
    </span>
  );

  // =========================================================
  // RENDER
  // =========================================================

  return (
    <div className="min-h-screen bg-[#FFF5F3] font-[Poppins,sans-serif] text-[#1A1A1A]">
      {/* Page header */}
      <header className="bg-gradient-to-r from-[#1A1A1A] via-[#3a0d0d] to-[#B22222]">
        <div className="mx-auto flex w-full max-w-[1700px] flex-col gap-4 px-4 py-8 sm:px-6 sm:py-10 lg:flex-row lg:items-end lg:justify-between lg:px-8">
          <div>
            <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl">
              Appointment schedule
            </h1>
            <p className="mt-2 text-sm text-white/80 sm:text-base">
              Manage your clinic schedules and view appointment bookings.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3 rounded-full border-2 border-white/30 bg-white/10 px-4 py-2 text-white">
              <span className="text-sm font-semibold text-white/80">Date</span>
              <span className="rounded-full bg-white px-4 py-1 text-sm font-bold text-[#B22222]">
                {displayDate}
              </span>
            </div>

            <button
              type="button"
              onClick={openBookingModal}
              className={primaryBtn}
            >
              Book appointment
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto w-full max-w-[1700px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {error && (
          <div
            role="alert"
            className="mb-5 rounded-2xl border-2 border-[#B22222]/40 bg-[#FFE4E1] px-4 py-3 text-sm font-semibold text-[#B22222]"
          >
            {error}
          </div>
        )}

        {/* SUMMARY */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {summaryTiles.map((item) => (
            <div
              key={item.label}
              className={`rounded-2xl border-2 border-[#E0E0E0] px-4 py-3 shadow-[0_4px_0_rgba(26,26,26,0.08)] ${item.tone}`}
            >
              <div className="text-sm font-semibold opacity-80">
                {item.label}
              </div>
              <div className="text-2xl font-extrabold">{item.value}</div>
            </div>
          ))}
        </div>

        {/* Section navigation and filters */}
        <div className="mt-6 flex flex-wrap items-center gap-3 sm:gap-4">
          <div className="flex w-fit rounded-full bg-[#1A1A1A] p-1">
            <button
              type="button"
              onClick={() => scrollToSection("appointments")}
              aria-pressed={activeSection === "appointments"}
              className={`rounded-full px-5 py-2 text-sm font-bold transition ${FOCUS} ${
                activeSection === "appointments"
                  ? "bg-gradient-to-b from-[#FF3D3D] to-[#B22222] text-white"
                  : "text-white hover:bg-white/10"
              }`}
            >
              Appointments
            </button>
          </div>

          {activeSection === "appointments" && (
            <div className="flex flex-wrap items-center gap-2">
              <label
                htmlFor="appointment-filter-type"
                className="text-sm font-semibold"
              >
                Filter by
              </label>

              <select
                id="appointment-filter-type"
                value={appointmentFilterType}
                onChange={(event) => {
                  setAppointmentFilterType(event.target.value);
                  setAppointmentFilterValue("");
                }}
                className={selectClass}
              >
                <option value="all">All appointments</option>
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
                  className={selectClass}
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
                  className={selectClass}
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
                  className={`${selectClass} w-32`}
                />
              )}
            </div>
          )}
        </div>

        {/* Appointment list */}
        {activeSection === "appointments" && (
          <div
            ref={appointmentsSectionRef}
            className={`${CARD} mt-4 overflow-hidden`}
          >
            {/* Desktop / tablet table */}
            <div className="hidden overflow-x-auto md:block">
              <div className="min-w-[950px]">
                <div className="grid grid-cols-[1.2fr_1fr_0.8fr_1.2fr_0.9fr_1.5fr] gap-2 bg-[#1A1A1A] px-5 py-3 text-sm font-bold text-white">
                  <div>Patient</div>
                  <div>Date</div>
                  <div>Time</div>
                  <div>Service</div>
                  <div>Status</div>
                  <div className="text-center">Action</div>
                </div>

                {loading ? (
                  <div className="px-4 py-10 text-center text-sm text-[#1A1A1A]/70">
                    Loading appointments...
                  </div>
                ) : filteredAppointments.length === 0 ? (
                  <div className="px-4 py-10 text-center text-sm text-[#1A1A1A]/70">
                    {appointments.length === 0
                      ? "No appointments yet."
                      : "No appointments found for the selected filter."}
                  </div>
                ) : (
                  filteredAppointments.map((appointment) => (
                    <div
                      key={appointment.id}
                      className="grid grid-cols-[1.2fr_1fr_0.8fr_1.2fr_0.9fr_1.5fr] items-center gap-2 border-b border-[#E0E0E0] px-5 py-4 text-sm transition-colors last:border-b-0 even:bg-[#FFF5F3] hover:bg-[#FFE4E1]/60"
                    >
                      <div className="break-words font-bold">
                        {appointment.patient_name || "—"}
                      </div>

                      <div>{appointment.appointment_date || "—"}</div>

                      <div>
                        {formatAppointmentTime(appointment.appointment_time)}
                      </div>

                      <div className="break-words">
                        {appointment.service || "—"}
                      </div>

                      <div>{statusBadge(appointment)}</div>

                      <div className="flex flex-wrap items-center justify-center gap-2">
                        {statusSelect(appointment)}

                        <button
                          type="button"
                          onClick={() => handleDeleteAppointment(appointment)}
                          disabled={deletingAppointmentId === appointment.id}
                          className={deleteBtn}
                          aria-label={`Delete appointment for ${
                            appointment.patient_name || "patient"
                          }`}
                        >
                          {deletingAppointmentId === appointment.id
                            ? "Deleting..."
                            : "Delete"}
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Phone cards */}
            <div className="md:hidden">
              {loading ? (
                <div className="px-4 py-10 text-center text-sm text-[#1A1A1A]/70">
                  Loading appointments...
                </div>
              ) : filteredAppointments.length === 0 ? (
                <div className="px-4 py-10 text-center text-sm text-[#1A1A1A]/70">
                  {appointments.length === 0
                    ? "No appointments yet."
                    : "No appointments found for the selected filter."}
                </div>
              ) : (
                <ul className="divide-y divide-[#E0E0E0]">
                  {filteredAppointments.map((appointment) => (
                    <li key={appointment.id} className="space-y-3 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <p className="min-w-0 break-words font-bold">
                          {appointment.patient_name || "—"}
                        </p>

                        {statusBadge(appointment)}
                      </div>

                      <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
                        <div>
                          <dt className="text-xs font-semibold text-[#B22222]">
                            Date
                          </dt>
                          <dd>{appointment.appointment_date || "—"}</dd>
                        </div>

                        <div>
                          <dt className="text-xs font-semibold text-[#B22222]">
                            Time
                          </dt>
                          <dd>
                            {formatAppointmentTime(
                              appointment.appointment_time
                            )}
                          </dd>
                        </div>

                        <div className="col-span-2">
                          <dt className="text-xs font-semibold text-[#B22222]">
                            Service
                          </dt>
                          <dd className="break-words">
                            {appointment.service || "—"}
                          </dd>
                        </div>
                      </dl>

                      <div className="flex flex-wrap items-center gap-2">
                        {statusSelect(appointment)}

                        <button
                          type="button"
                          onClick={() => handleDeleteAppointment(appointment)}
                          disabled={deletingAppointmentId === appointment.id}
                          className={deleteBtn}
                        >
                          {deletingAppointmentId === appointment.id
                            ? "Deleting..."
                            : "Delete"}
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </div>

      {/* =====================================================
          BOOK APPOINTMENT MODAL
      ===================================================== */}

      {isBookingOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#1A1A1A]/60 px-3 py-4 backdrop-blur-sm sm:items-center sm:px-4 sm:py-6"
          onClick={closeBookingModal}
          role="presentation"
        >
          <div
            className="relative my-auto w-full max-w-[1000px] overflow-hidden rounded-3xl bg-white shadow-[0_28px_70px_rgba(0,0,0,0.35)]"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="booking-modal-title"
          >
            <div className="relative bg-gradient-to-r from-[#1A1A1A] to-[#B22222] px-5 py-4 pr-16 text-white sm:px-7">
              <h2
                id="booking-modal-title"
                className="text-xl font-extrabold sm:text-2xl"
              >
                Book appointment
              </h2>

              <p className="mt-0.5 text-sm text-white/80">
                {user?.clinic_name || "Cebu Clinic"}
              </p>

              <button
                type="button"
                onClick={closeBookingModal}
                className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full text-3xl leading-none transition hover:bg-white/15 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/40"
                aria-label="Close booking modal"
              >
                ×
              </button>
            </div>

            <div className="grid lg:grid-cols-[1.25fr_0.75fr]">
              {/* LEFT SIDE */}
              <div className="space-y-4 bg-[#FFF5F3] p-4 sm:p-6">
                <div className="grid items-start gap-4 md:grid-cols-2">
                  {/* CALENDAR */}
                  <div className="w-full rounded-3xl border-2 border-[#E0E0E0] bg-white p-4">
                    <div className="mb-4 flex items-center justify-between gap-2">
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
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-[#E0E0E0] text-xl font-semibold transition hover:border-[#FF3D3D] hover:bg-[#FFE4E1] ${FOCUS}`}
                        aria-label="Previous booking month"
                      >
                        ‹
                      </button>

                      <span className="text-center text-sm font-extrabold sm:text-base">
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
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-[#E0E0E0] text-xl font-semibold transition hover:border-[#FF3D3D] hover:bg-[#FFE4E1] ${FOCUS}`}
                        aria-label="Next booking month"
                      >
                        ›
                      </button>
                    </div>

                    <div className="grid grid-cols-7 gap-1">
                      {["S", "M", "T", "W", "T", "F", "S"].map((day, i) => (
                        <div
                          key={`${day}-${i}`}
                          className="flex items-center justify-center py-1.5 text-xs font-bold text-[#B22222]"
                        >
                          {day}
                        </div>
                      ))}
                    </div>

                    <div className="mt-1 grid grid-cols-7 gap-1">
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
                          bookingDateCursor.getFullYear() ===
                            new Date().getFullYear();

                        return (
                          <button
                            key={`${day ?? "blank"}-${index}`}
                            type="button"
                            disabled={!day}
                            onClick={() => selectBookingDay(day)}
                            aria-pressed={Boolean(selected)}
                            aria-label={
                              day
                                ? `${bookingDateCursor.toLocaleDateString(
                                    "en-US",
                                    { month: "long" }
                                  )} ${day}${selected ? ", selected" : ""}`
                                : undefined
                            }
                            className={`flex aspect-square min-w-0 items-center justify-center rounded-full border-2 text-xs font-bold transition-all duration-200 sm:text-sm ${
                              !day
                                ? "cursor-default border-transparent bg-transparent"
                                : selected
                                  ? "border-[#B22222] bg-[#B22222] text-white shadow-md"
                                  : isToday
                                    ? "border-[#FF3D3D] bg-[#FFE4E1] text-[#B22222] hover:bg-[#FF3D3D] hover:text-white"
                                    : "border-transparent hover:border-[#FF3D3D] hover:bg-[#FFE4E1]"
                            } ${FOCUS}`}
                          >
                            {day ?? ""}
                          </button>
                        );
                      })}
                    </div>

                    <div className="mt-4 rounded-2xl bg-[#FFF5F3] px-3 py-3">
                      <p className="text-xs font-semibold text-[#B22222]">
                        Selected date
                      </p>

                      <p className="mt-0.5 text-sm font-extrabold">
                        {bookingForm.appointment_date
                          ? formatBookingDate(
                              new Date(
                                `${bookingForm.appointment_date}T00:00:00`
                              )
                            )
                          : "Please select a date"}
                      </p>
                    </div>
                  </div>

                  {/* SERVICES */}
                  <div className="rounded-3xl border-2 border-[#E0E0E0] bg-white p-4">
                    <div className="text-base font-extrabold">Services</div>

                    <p className="mt-1 text-sm text-[#1A1A1A]/60">
                      Choose the clinic service for your appointment.
                    </p>

                    <div className="mt-4 grid grid-cols-1 gap-2.5">
                      {bookingServicesLoading ? (
                        <p className="py-4 text-center text-sm text-[#1A1A1A]/60">
                          Loading services...
                        </p>
                      ) : bookingServices.length === 0 ? (
                        <p className="py-4 text-center text-sm text-[#1A1A1A]/60">
                          No approved services available.
                        </p>
                      ) : (
                        bookingServices.map((service) => {
                          const selected =
                            String(bookingForm.service_id) === String(service.id);

                          return (
                            <button
                              key={service.id}
                              type="button"
                              aria-pressed={selected}
                              onClick={() =>
                                setBookingForm((current) => ({
                                  ...current,
                                  service_id: String(service.id),
                                  clinic_id: String(service.clinic_id),
                                  appointment_time: "",
                                }))
                              }
                              className={`flex min-h-[48px] w-full items-center justify-center rounded-full border-2 px-4 py-2.5 text-sm font-bold transition-all duration-200 ${FOCUS} ${
                                selected
                                  ? "border-[#B22222] bg-[#B22222] text-white shadow-sm"
                                  : "border-[#E0E0E0] bg-white text-[#1A1A1A] hover:border-[#FF3D3D] hover:bg-[#FFE4E1]"
                              }`}
                            >
                              {service.title}
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>

                {/* TIME SCHEDULE */}
                <div className="rounded-3xl bg-[#1A1A1A] p-4 sm:p-5">
                  <div className="text-base font-extrabold text-white">
                    Time schedule
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    {!bookingForm.service_id ? (
                      <p className="col-span-full py-3 text-center text-sm font-medium text-white/80">
                        Please select a service first.
                      </p>
                    ) : !bookingForm.appointment_date ? (
                      <p className="col-span-full py-3 text-center text-sm font-medium text-white/80">
                        Please select an appointment date.
                      </p>
                    ) : bookingTimes.length === 0 ? (
                      <p className="col-span-full py-3 text-center text-sm font-medium text-white/80">
                        No available schedule for this service on the selected day.
                      </p>
                    ) : (
                      bookingTimes.map((time) => {
                        const selected =
                          bookingForm.appointment_time === time.value;

                        if (time.isLunchBreak) {
                          return (
                            <button
                              key={`lunch-${time.schedule_id}`}
                              type="button"
                              disabled
                              aria-disabled="true"
                              className="flex min-h-[46px] cursor-not-allowed flex-col items-center justify-center rounded-full border-2 border-[#777777] bg-[#D6D6D6] px-3 py-2 text-xs font-bold text-[#666666] opacity-80"
                            >
                              <span>{time.label}</span>
                              <span className="text-[10px] font-semibold">
                                Lunch Break
                              </span>
                            </button>
                          );
                        }

                        return (
                          <button
                            key={`${time.schedule_id}-${time.value}`}
                            type="button"
                            aria-pressed={selected}
                            onClick={() =>
                              setBookingForm((current) => ({
                                ...current,
                                appointment_time: time.value,
                              }))
                            }
                            className={`min-h-[46px] rounded-full border-2 px-3 py-2 text-xs font-bold transition focus:outline-none focus-visible:ring-4 focus-visible:ring-white/40 ${
                              selected
                                ? "border-[#FF3D3D] bg-[#FF3D3D] text-white"
                                : "border-white/20 bg-white/10 text-white hover:border-[#FF3D3D]"
                            }`}
                          >
                            {time.label}
                          </button>
                        );
                      })
                    )}
                  </div>

                  {/* LUNCH BREAK NOTE */}
                  {bookingTimes.some((time) => time.isLunchBreak) && (
                    <div className="mt-3 rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold text-white/80">
                      12:00 PM: Lunch Break — unavailable for booking.
                    </div>
                  )}

                  {/* DATABASE SCHEDULE NOTES */}
                  {selectedScheduleNotes.length > 0 && (
                    <div className="mt-3 space-y-1 text-xs font-semibold text-[#FFE4E1]">
                      {selectedScheduleNotes.map((note, index) => (
                        <p key={`${note}-${index}`}>{note}</p>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* RIGHT SIDE - CONFIRM BOOKING */}
              <form
                onSubmit={handleBookingSubmit}
                className="bg-white p-4 sm:p-6"
              >
                <h3 className="text-lg font-extrabold">
                  Confirm your booking
                </h3>

                <div className="mt-5 space-y-4">
                  <label className="block">
                    <span className="mb-1.5 block px-1 text-sm font-semibold text-[#B22222]">
                      Email
                    </span>

                    <input
                      type="text"
                      value={user?.email || user?.username || ""}
                      readOnly
                      className={fieldClass}
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block px-1 text-sm font-semibold text-[#B22222]">
                      Patient name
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
                      className={fieldClass}
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block px-1 text-sm font-semibold text-[#B22222]">
                      Service
                    </span>

                    <input
                      type="text"
                      value={selectedBookingService?.title || ""}
                      placeholder="Select a service"
                      readOnly
                      className={fieldClass}
                    />
                  </label>

                  <div>
                    <span className="mb-1.5 block px-1 text-sm font-semibold text-[#B22222]">
                      Date and time
                    </span>

                    <div className="space-y-1.5 rounded-2xl border-2 border-[#E0E0E0] bg-[#FFF5F3] px-4 py-3 text-sm font-semibold">
                      <div>
                        {bookingForm.appointment_date
                          ? formatBookingDate(
                              new Date(
                                `${bookingForm.appointment_date}T00:00:00`
                              )
                            )
                          : "Select a date"}
                      </div>

                      <div className="text-[#B22222]">
                        {bookingForm.appointment_time
                          ? formatBookingTime(
                              bookingForm.appointment_time
                            )
                          : "Select a time"}
                      </div>
                    </div>
                  </div>
                </div>

                {bookingError && (
                  <div
                    role="alert"
                    className="mt-4 rounded-2xl border-2 border-[#B22222]/40 bg-[#FFE4E1] px-4 py-3 text-sm font-semibold text-[#B22222]"
                  >
                    {bookingError}
                  </div>
                )}

                <div className="mt-6 flex justify-center">
                  <button
                    type="submit"
                    disabled={bookingSubmitting}
                    className={`${primaryBtn} w-full`}
                  >
                    {bookingSubmitting
                      ? "Confirming..."
                      : "Confirm booking"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================
          ADD SCHEDULE MODAL
      ===================================================== */}

      {isAddScheduleOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-[#1A1A1A]/60 px-4 py-6 backdrop-blur-sm"
          onClick={() => setIsAddScheduleOpen(false)}
          role="presentation"
        >
          <div
            className="relative my-auto w-full max-w-[520px] rounded-3xl border-2 border-[#E0E0E0] bg-white p-6 shadow-[0_28px_70px_rgba(0,0,0,0.35)] sm:p-8"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-schedule-title"
          >
            <button
              type="button"
              onClick={() => setIsAddScheduleOpen(false)}
              className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full text-3xl font-bold text-[#1A1A1A] transition hover:bg-[#FFE4E1]"
              aria-label="Close Add Schedule"
            >
              ×
            </button>

            <div className="mb-6">
              <p className="text-sm font-bold text-[#B22222]">
                Clinic schedule
              </p>

              <h2
                id="add-schedule-title"
                className="mt-1 text-2xl font-extrabold"
              >
                Add new schedule
              </h2>

              <p className="mt-2 text-sm leading-relaxed text-[#1A1A1A]/60">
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
                <span className="mb-1.5 block px-1 text-sm font-semibold text-[#B22222]">
                  Schedule name
                </span>

                <input
                  type="text"
                  name="schedule_name"
                  placeholder="e.g. HIV Testing Schedule"
                  required
                  className={fieldClass}
                />
              </label>

              <label className="block">
                <span className="mb-1.5 block px-1 text-sm font-semibold text-[#B22222]">
                  Schedule date
                </span>

                <input
                  type="date"
                  name="schedule_date"
                  min={formatDateValue(new Date())}
                  required
                  className={fieldClass}
                />
              </label>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1.5 block px-1 text-sm font-semibold text-[#B22222]">
                    Start time
                  </span>

                  <input
                    type="time"
                    name="start_time"
                    required
                    className={fieldClass}
                  />
                </label>

                <label className="block">
                  <span className="mb-1.5 block px-1 text-sm font-semibold text-[#B22222]">
                    End time
                  </span>

                  <input
                    type="time"
                    name="end_time"
                    required
                    className={fieldClass}
                  />
                </label>
              </div>

              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setIsAddScheduleOpen(false)}
                  className={ghostBtn}
                >
                  Cancel
                </button>

                <button type="submit" className={primaryBtn}>
                  Save schedule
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