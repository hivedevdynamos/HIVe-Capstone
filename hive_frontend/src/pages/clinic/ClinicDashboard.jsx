import { API_BASE } from "../../UserContext";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import clinicTop from "../../assets/clinicTop.png";

/*
  CLINIC PALETTE
  #FF3D3D bright red   #1A1A1A near black   #FFE4E1 soft pink
  #B22222 dark red     #E0E0E0 light grey   (#FFF5F3 = pink tint)
*/

const CARD =
  "rounded-3xl border-2 border-[#E0E0E0] bg-white shadow-[0_6px_0_rgba(26,26,26,0.08)]";

function ClinicDashboard() {
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    document.title = "Clinic Dashboard | HIVe";
  }, []);

  useEffect(() => {
    let isMounted = true;

    const fetchAppointments = async () => {
      if (!API_BASE) {
        if (isMounted) {
          setError("API base URL is not configured.");
          setLoading(false);
        }
        return;
      }

      try {
        setLoading(true);
        setError("");

        // Adjust this path if your main Django urls.py uses another prefix.
        const response = await axios.get(
          `${API_BASE.replace(/\/+$/, "")}/public_hive/appointments/`,
          {
            withCredentials: true,
          }
        );

        if (isMounted) {
          const records = response.data?.appointments;
          setAppointments(Array.isArray(records) ? records : []);
        }
      } catch (err) {
        if (isMounted) {
          if (err.response?.status === 401 || err.response?.status === 403) {
            setError(
              "You need to be logged in with an authorized clinic account to view appointments."
            );
          } else {
            setError(
              "Unable to load appointments. Please check your connection and API URL."
            );
          }
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchAppointments();

    return () => {
      isMounted = false;
    };
  }, []);

  // Use local calendar dates to avoid UTC date-shift problems.
  const today = new Date();
  const todayString = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");

  const currentYear = today.getFullYear();

  const formatDate = (dateString) => {
    if (!dateString) return "Date not set";

    // Parse YYYY-MM-DD as a local date.
    const parts = dateString.split("-").map(Number);

    if (parts.length !== 3 || parts.some(Number.isNaN)) {
      return dateString;
    }

    const date = new Date(parts[0], parts[1] - 1, parts[2]);

    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const formatTime = (timeString) => {
    if (!timeString) return "Time not set";

    // Support values such as "13:00", "13:00:00", or "01:00 PM".
    const match = timeString.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);

    if (match) {
      const hours = Number(match[1]);
      const minutes = Number(match[2]);

      if (hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59) {
        const date = new Date();
        date.setHours(hours, minutes, 0, 0);

        return date.toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
        });
      }
    }

    return timeString;
  };

  const getStatusLabel = (status) => {
    const labels = {
      scheduled: "Scheduled",
      completed: "Completed",
      cancelled: "Cancelled",
      no_show: "No Show",
    };

    return labels[status] || status || "Unknown";
  };

  const dashboardData = useMemo(() => {
    const total = appointments.length;

    const upcoming = appointments.filter(
      (appointment) =>
        appointment.status === "scheduled" &&
        appointment.appointment_date &&
        appointment.appointment_date >= todayString
    ).length;

    const completed = appointments.filter(
      (appointment) => appointment.status === "completed"
    ).length;

    // Count distinct service names found in appointment records.
    // This is not a substitute for a separate clinic services inventory.
    const distinctServices = new Set(
      appointments
        .map((appointment) => appointment.service?.trim())
        .filter(Boolean)
    );

    const todayAppointments = appointments
      .filter((appointment) => appointment.appointment_date === todayString)
      .sort((a, b) =>
        (a.appointment_time || "").localeCompare(b.appointment_time || "")
      );

    const monthlyCounts = Array.from({ length: 12 }, (_, monthIndex) => ({
      month: new Date(currentYear, monthIndex, 1).toLocaleDateString("en-US", {
        month: "short",
      }),
      label: new Date(currentYear, monthIndex, 1).toLocaleDateString("en-US", {
        month: "long",
      }),
      count: appointments.filter((appointment) => {
        if (!appointment.appointment_date) return false;

        const parts = appointment.appointment_date.split("-").map(Number);

        return (
          parts.length === 3 &&
          parts[0] === currentYear &&
          parts[1] === monthIndex + 1
        );
      }).length,
    }));

    const maxMonthlyCount = Math.max(
      1,
      ...monthlyCounts.map((item) => item.count)
    );

    const serviceCounts = appointments.reduce((counts, appointment) => {
      const serviceName = appointment.service?.trim();

      if (serviceName) {
        counts[serviceName] = (counts[serviceName] || 0) + 1;
      }

      return counts;
    }, {});

    const serviceColors = [
      "#B22222",
      "#FF3D3D",
      "#1A1A1A",
      "#E0E0E0",
      "#FFE4E1",
    ];

    const services = Object.entries(serviceCounts)
      .map(([label, count], index) => ({
        label,
        count,
        color: serviceColors[index % serviceColors.length],
      }))
      .sort((a, b) => b.count - a.count);

    return {
      total,
      upcoming,
      completed,
      servicesCount: distinctServices.size,
      todayAppointments,
      monthlyCounts,
      maxMonthlyCount,
      services,
    };
  }, [appointments, todayString, currentYear]);

  const summaryCards = [
    {
      value: dashboardData.total,
      label: "Total appointments",
      icon: (
        <svg
          viewBox="0 0 24 24"
          className="h-6 w-6"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M7 3v4M17 3v4M4 9h16M5 7h14a1 1 0 011 1v11a1 1 0 01-1 1H5a1 1 0 01-1-1V8a1 1 0 011-1z" />
        </svg>
      ),
    },
    {
      value: dashboardData.upcoming,
      label: "Upcoming",
      icon: (
        <svg
          viewBox="0 0 24 24"
          className="h-6 w-6"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
      ),
    },
    {
      value: dashboardData.completed,
      label: "Completed",
      icon: (
        <svg
          viewBox="0 0 24 24"
          className="h-6 w-6"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M20 6L9 17l-5-5" />
        </svg>
      ),
    },
    {
      value: dashboardData.servicesCount,
      label: "Services recorded",
      icon: (
        <svg
          viewBox="0 0 24 24"
          className="h-6 w-6"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="4" y="4" width="16" height="16" rx="3" />
          <path d="M12 8v8M8 12h8" />
        </svg>
      ),
    },
  ];

  const serviceTotal = dashboardData.services.reduce(
    (sum, service) => sum + service.count,
    0
  );

  let serviceGradient = "conic-gradient(#E0E0E0 0deg 360deg)";

  if (serviceTotal > 0) {
    let currentDegree = 0;

    const gradientParts = dashboardData.services.map((service) => {
      const startDegree = currentDegree;
      currentDegree += (service.count / serviceTotal) * 360;

      return `${service.color} ${startDegree}deg ${currentDegree}deg`;
    });

    serviceGradient = `conic-gradient(${gradientParts.join(", ")})`;
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#FFF5F3] font-[Poppins,sans-serif] text-[#1A1A1A]">
      {/* HERO */}
      <section className="relative overflow-hidden bg-[#1A1A1A]">
        <img
          src={clinicTop}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#1A1A1A]/90 via-[#1A1A1A]/70 to-[#B22222]/60" />

        <div className="relative mx-auto w-full max-w-[1600px] px-4 pb-16 pt-8 sm:px-6 sm:pb-20 sm:pt-12 lg:px-10 lg:pb-24 lg:pt-14">
          <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
            Clinic overview
          </h1>
          <p className="mt-2 max-w-xl text-sm font-medium text-white/85 sm:text-base">
            Your appointments, services and activity at a glance.
          </p>
        </div>
      </section>

      {/* SUMMARY CARDS (overlap the hero) */}
      <div className="relative z-10 mx-auto -mt-10 w-full max-w-[1600px] px-4 sm:-mt-12 sm:px-6 lg:px-10">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {summaryCards.map((card) => (
            <article
              key={card.label}
              className={`${CARD} flex items-center justify-between gap-3 px-4 py-4 sm:px-5 sm:py-5`}
            >
              <div className="min-w-0">
                <div className="text-3xl font-extrabold leading-none text-[#B22222] sm:text-4xl">
                  {loading ? "—" : card.value}
                </div>
                <div className="mt-1.5 text-xs font-semibold text-[#1A1A1A]/70 sm:text-sm">
                  {card.label}
                </div>
              </div>

              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#FFE4E1] text-[#B22222] sm:h-12 sm:w-12">
                {card.icon}
              </div>
            </article>
          ))}
        </div>
      </div>

      <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 pb-10 pt-6 sm:px-6 lg:px-10">
        {error && (
          <div
            role="alert"
            className="mb-5 rounded-2xl border-2 border-[#B22222]/40 bg-[#FFE4E1] px-4 py-3 text-sm font-semibold text-[#B22222]"
          >
            {error}
          </div>
        )}

        {/* MONTHLY CHART */}
        <section className={`${CARD} px-4 py-5 sm:px-6 sm:py-6`}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-bold text-[#1A1A1A] sm:text-xl">
              Appointments per month
            </h2>
            <span className="rounded-full bg-[#FFE4E1] px-3 py-1 text-xs font-bold text-[#B22222]">
              {currentYear}
            </span>
          </div>

          <div className="mt-5">
            <div className="relative h-56 sm:h-64">
              {/* grid lines */}
              <div
                className="absolute inset-0 grid grid-rows-4"
                aria-hidden="true"
              >
                {[...Array(4)].map((_, index) => (
                  <div
                    key={index}
                    className="border-t border-dashed border-[#E0E0E0]"
                  />
                ))}
              </div>

              <div className="absolute inset-0 grid grid-cols-12 items-end gap-1 pt-6 sm:gap-3">
                {dashboardData.monthlyCounts.map((bar) => {
                  const height =
                    bar.count === 0
                      ? "0%"
                      : `${Math.max(
                          6,
                          (bar.count / dashboardData.maxMonthlyCount) * 100
                        )}%`;

                  return (
                    <div
                      key={bar.month}
                      className="group relative flex h-full min-w-0 flex-col items-center justify-end"
                    >
                      <span
                        role="tooltip"
                        className="pointer-events-none absolute -top-1 z-10 hidden whitespace-nowrap rounded-lg bg-[#1A1A1A] px-2 py-1 text-[11px] font-semibold text-white shadow-lg group-hover:block"
                      >
                        {bar.label}: {bar.count}
                      </span>

                      {bar.count > 0 && (
                        <span className="mb-1 text-[10px] font-bold text-[#B22222] sm:text-xs">
                          {bar.count}
                        </span>
                      )}

                      <div
                        title={`${bar.label}: ${bar.count} appointment${bar.count === 1 ? "" : "s"}`}
                        className="w-full max-w-[40px] rounded-t-lg bg-gradient-to-t from-[#B22222] to-[#FF3D3D] transition-opacity group-hover:opacity-80"
                        style={{ height }}
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* month labels */}
            <div className="mt-2 grid grid-cols-12 gap-1 sm:gap-3">
              {dashboardData.monthlyCounts.map((bar) => (
                <div
                  key={bar.month}
                  className="truncate text-center text-[0.6rem] font-semibold text-[#1A1A1A]/70 sm:text-xs"
                >
                  {bar.month}
                </div>
              ))}
            </div>
          </div>
        </section>

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          {/* TODAY APPOINTMENTS */}
          <section className={`${CARD} px-4 py-5 sm:px-6 sm:py-6`}>
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-lg font-bold text-[#1A1A1A] sm:text-xl">
                Today's appointments
              </h3>

              <button
                type="button"
                onClick={() => navigate("/clinic/appointments")}
                className="rounded-full border-2 border-[#E0E0E0] px-4 py-1.5 text-sm font-semibold text-[#B22222] transition hover:border-[#FF3D3D] hover:bg-[#FFE4E1] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3D3D]/30"
              >
                View all
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {loading ? (
                <p className="rounded-2xl bg-[#FFF5F3] px-4 py-8 text-center text-sm text-[#1A1A1A]/70">
                  Loading appointments...
                </p>
              ) : dashboardData.todayAppointments.length === 0 ? (
                <p className="rounded-2xl bg-[#FFF5F3] px-4 py-8 text-center text-sm text-[#1A1A1A]/70">
                  No appointments scheduled for today.
                </p>
              ) : (
                dashboardData.todayAppointments.map((appointment) => (
                  <article
                    key={appointment.id}
                    className="flex flex-col justify-between gap-3 rounded-2xl border-2 border-[#FFE4E1] border-l-8 border-l-[#B22222] bg-[#FFF5F3] px-4 py-3.5 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <h4 className="break-words text-[0.95rem] font-bold text-[#1A1A1A]">
                        {appointment.patient_name || "Patient name not provided"}
                      </h4>

                      <p className="mt-0.5 break-words text-sm font-medium text-[#1A1A1A]/70">
                        {appointment.service || "Service not specified"} ·{" "}
                        {formatTime(appointment.appointment_time)}
                      </p>

                      <span className="mt-2 inline-flex rounded-full bg-white px-3 py-0.5 text-xs font-bold text-[#B22222] ring-1 ring-[#B22222]/30">
                        {getStatusLabel(appointment.status)}
                      </span>
                    </div>

                    <div className="self-start whitespace-nowrap rounded-xl bg-white px-3 py-1.5 text-xs font-semibold text-[#1A1A1A]/80 ring-1 ring-[#E0E0E0] sm:self-center">
                      {formatDate(appointment.appointment_date)}
                    </div>
                  </article>
                ))
              )}
            </div>
          </section>

          {/* SERVICES DONUT */}
          <section className={`${CARD} px-4 py-5 sm:px-6 sm:py-6`}>
            <h3 className="text-lg font-bold text-[#1A1A1A] sm:text-xl">
              Appointment services
            </h3>
            <p className="mt-1 text-xs text-[#1A1A1A]/60 sm:text-sm">
              Based on services recorded in appointment data.
            </p>

            <div className="mt-5 flex flex-col items-center gap-6 sm:flex-row sm:justify-around">
              <div className="relative flex h-[200px] w-[200px] shrink-0 items-center justify-center sm:h-[210px] sm:w-[210px]">
                <div
                  className="absolute inset-0 rounded-full ring-4 ring-[#FFF5F3]"
                  style={{ background: serviceGradient }}
                />

                <div className="absolute h-[118px] w-[118px] rounded-full bg-white" />

                <div className="absolute flex flex-col items-center text-center">
                  <span className="text-3xl font-extrabold text-[#B22222]">
                    {loading ? "—" : serviceTotal}
                  </span>
                  <span className="text-xs font-semibold text-[#1A1A1A]/70">
                    Appointments
                  </span>
                </div>
              </div>

              <div className="w-full max-w-xs space-y-3 sm:max-w-[240px]">
                {loading ? (
                  <p className="text-sm text-[#1A1A1A]/70">
                    Loading service data...
                  </p>
                ) : dashboardData.services.length === 0 ? (
                  <p className="text-sm text-[#1A1A1A]/70">
                    No service data available yet.
                  </p>
                ) : (
                  dashboardData.services.map((item) => (
                    <div
                      key={item.label}
                      className="flex items-start gap-3 text-sm text-[#1A1A1A]"
                    >
                      <span
                        className="mt-1 h-3 w-3 shrink-0 rounded-sm ring-1 ring-[#1A1A1A]/15"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="min-w-0 flex-1 break-words">
                        {item.label}
                      </span>
                      <span className="font-bold text-[#B22222]">
                        {item.count}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

export default ClinicDashboard;
