import { API_BASE } from "../../UserContext";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import clinicTop from "../../assets/clinicTop.png";
import ribbon from "../../assets/ribbon.png";
import logoXBg from "../../assets/logo-x bg.png";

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

    const serviceColors = ["#1d9070", "#d84d3f", "#32c463", "#9aa06d"];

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
      label: "Total Appointments",
      icon: (
        <svg
          viewBox="0 0 24 24"
          className="h-6 w-6"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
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
        >
          <path d="M20 6L9 17l-5-5" />
          <circle cx="12" cy="12" r="9" />
        </svg>
      ),
    },
    {
      value: dashboardData.servicesCount,
      label: "Services Recorded",
      icon: <div className="h-6 w-6 rounded-md border-2 border-current" />,
    },
  ];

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
    { label: "DOH Philippines", href: "https://doh.gov.ph/" },
  ];

  const serviceTotal = dashboardData.services.reduce(
    (sum, service) => sum + service.count,
    0
  );

  let serviceGradient = "conic-gradient(#d7e7d9 0deg 360deg)";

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
    <div className="flex min-h-screen flex-col bg-[#f4f7f4]">
      <section className="relative h-[260px] overflow-hidden shadow-[0_2px_0_rgba(0,0,0,0.12)]">
        <img
          src={clinicTop}
          alt="Clinic dashboard banner"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/40 via-black/18 to-black/10" />

        <div className="relative mx-auto flex h-full max-w-[1600px] flex-col justify-between px-4 py-6 sm:px-6 lg:px-10">
          <div className="max-w-2xl pt-4 text-white">
            <h1 className="text-[2.4rem] font-extrabold leading-none sm:text-[3.4rem] lg:text-[4.25rem]">
              Clinic Overview
            </h1>
            <p className="mt-2 text-[0.95rem] font-medium text-white/90 sm:text-[1rem]">
              Your clinic dashboard at a glance
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-4">
            {summaryCards.map((card) => (
              <article
                key={card.label}
                className="flex items-center justify-between rounded-[14px] border border-[#c7e7d0] bg-[#eefbf3]/95 px-4 py-4 shadow-[0_6px_0_rgba(0,0,0,0.16)] backdrop-blur-sm"
              >
                <div>
                  <div className="text-[2.7rem] font-medium leading-none text-[#186e5d]">
                    {loading ? "—" : card.value}
                  </div>
                  <div className="mt-1 text-[0.95rem] font-medium text-[#2e5f57]">
                    {card.label}
                  </div>
                </div>

                <div className="flex h-11 w-11 items-center justify-center rounded-[10px] border border-[#d2e8d8] bg-white text-[#2f7d70] shadow-[0_4px_0_rgba(0,0,0,0.12)]">
                  {card.icon}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 pt-4 sm:px-6 lg:px-10">
        {error && (
          <div
            role="alert"
            className="mb-5 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {error}
          </div>
        )}

        <section className="rounded-[12px] border border-[#b8d4bf] bg-[#eefaf0] px-4 py-4 shadow-[0_5px_0_rgba(0,0,0,0.12)] sm:px-5">
          <h2 className="text-[1.05rem] font-semibold text-[#6d7d2b] sm:text-[1.15rem]">
            Appointments per Month ({currentYear})
          </h2>

          <div className="mt-4 overflow-hidden rounded-[8px] bg-[#f8fbf7] px-3 py-4 sm:px-5">
            <div className="relative h-[250px]">
              <div className="absolute inset-0 grid grid-rows-4">
                {[...Array(4)].map((_, index) => (
                  <div
                    key={index}
                    className="border-t border-dotted border-[#a8aea5]"
                  />
                ))}
              </div>

              <div className="absolute inset-0 grid grid-cols-12 items-end gap-1 px-2 pb-8 pt-4 sm:gap-3 sm:px-6">
                {dashboardData.monthlyCounts.map((bar, index) => {
                  const height =
                    bar.count === 0
                      ? "0%"
                      : `${Math.max(
                          5,
                          (bar.count / dashboardData.maxMonthlyCount) * 75
                        )}%`;

                  const colors = [
                    "#7a8880",
                    "#9aa06d",
                    "#66792d",
                    "#61722c",
                  ];

                  return (
                    <div
                      key={bar.month}
                      className="relative flex h-full min-w-0 flex-col items-center justify-end"
                    >
                      <div className="mb-2 hidden w-full rounded-sm bg-white px-1 py-1 text-center text-[0.5rem] leading-tight text-[#37463d] shadow-[0_3px_8px_rgba(0,0,0,0.12)] sm:block">
                        <div className="font-semibold">{bar.label}</div>
                        <div>
                          {bar.count} appointment{bar.count === 1 ? "" : "s"}
                        </div>
                      </div>

                      <div
                        title={`${bar.label}: ${bar.count} appointment${bar.count === 1 ? "" : "s"}`}
                        className="w-full max-w-[38px] rounded-t-[4px]"
                        style={{
                          height,
                          backgroundColor: colors[index % colors.length],
                        }}
                      />

                      <div className="absolute -bottom-6 text-[0.65rem] text-[#202020] sm:text-[0.9rem]">
                        {bar.month}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 -rotate-90 text-[0.65rem] font-semibold tracking-[0.12em] text-[#7b8475] sm:text-[0.75rem]">
                APPOINTMENTS
              </div>
            </div>
          </div>
        </section>

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <section className="rounded-[16px] border border-[#78ea88] bg-[#edf8ee] px-4 py-4 shadow-[0_4px_0_rgba(0,0,0,0.12)] sm:px-5">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-[1.15rem] font-semibold text-[#4f6a58]">
                Today Appointments
              </h3>

              <button
                type="button"
                onClick={() => navigate("/clinic/appointments")}
                className="text-[0.9rem] font-medium text-[#3d4b41] transition hover:text-[#1d7d5f]"
              >
                View All →
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {loading ? (
                <p className="rounded-lg bg-white/70 px-4 py-6 text-center text-sm text-[#567e4d]">
                  Loading appointments...
                </p>
              ) : dashboardData.todayAppointments.length === 0 ? (
                <p className="rounded-lg bg-white/70 px-4 py-6 text-center text-sm text-[#567e4d]">
                  No appointments scheduled for today.
                </p>
              ) : (
                dashboardData.todayAppointments.map((appointment) => (
                  <article
                    key={appointment.id}
                    className="flex flex-col justify-between gap-3 rounded-[10px] bg-[#9ddb9d] px-5 py-4 shadow-[0_4px_0_rgba(0,0,0,0.16)] sm:flex-row sm:items-center"
                  >
                    <div>
                      <h4 className="text-[0.95rem] font-extrabold text-[#202020]">
                        {appointment.patient_name || "Patient name not provided"}
                      </h4>

                      <p className="mt-1 text-[0.82rem] font-semibold text-[#567e4d]">
                        {appointment.service || "Service not specified"} -{" "}
                        {formatTime(appointment.appointment_time)}
                      </p>

                      <p className="mt-1 text-xs text-[#365a36]">
                        {getStatusLabel(appointment.status)}
                      </p>
                    </div>

                    <div className="self-start rounded-[10px] bg-[#d8f0d4] px-4 py-2 text-[0.72rem] font-semibold text-[#596259] shadow-[0_2px_0_rgba(0,0,0,0.10)] sm:self-center">
                      {formatDate(appointment.appointment_date)}
                    </div>
                  </article>
                ))
              )}
            </div>
          </section>

          <section className="rounded-[16px] border border-[#9ce8aa] bg-[#edf8ee] px-4 py-4 shadow-[0_4px_0_rgba(0,0,0,0.12)] sm:px-5">
            <h3 className="text-[1.15rem] font-semibold text-[#4f6a58]">
              Appointment Services
            </h3>

            <p className="mt-1 text-xs text-[#66796b]">
              Based on services recorded in appointment data
            </p>

            <div className="mt-4 flex flex-col items-center gap-6 lg:flex-row lg:justify-between lg:gap-8">
              <div className="relative flex h-[210px] w-[210px] shrink-0 items-center justify-center">
                <div
                  className="absolute inset-0 rounded-full"
                  style={{ background: serviceGradient }}
                />

                <div className="absolute h-[118px] w-[118px] rounded-full bg-[#edf8ee]" />

                <div className="absolute flex flex-col items-center text-center">
                  <span className="text-2xl font-bold text-[#186e5d]">
                    {loading ? "—" : serviceTotal}
                  </span>
                  <span className="text-xs text-[#4f6a58]">
                    Appointments
                  </span>
                </div>
              </div>

              <div className="w-full max-w-[240px] space-y-3">
                {loading ? (
                  <p className="text-sm text-[#4f5a53]">
                    Loading service data...
                  </p>
                ) : dashboardData.services.length === 0 ? (
                  <p className="text-sm text-[#4f5a53]">
                    No service data available yet.
                  </p>
                ) : (
                  dashboardData.services.map((item) => (
                    <div
                      key={item.label}
                      className="flex items-start gap-3 text-[0.76rem] text-[#4f5a53]"
                    >
                      <span
                        className="mt-0.5 h-3 w-3 shrink-0 rounded-sm"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="min-w-0 flex-1 break-words">
                        {item.label}
                      </span>
                      <span className="font-semibold">{item.count}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>
        </div>
      </main>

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
    </div>
  );
}

export default ClinicDashboard;
