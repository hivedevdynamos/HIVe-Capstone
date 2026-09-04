import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { API_BASE, getCookie } from "../../UserContext.jsx";
import ribbon from "../../assets/ribbon.png";
import logoXBg from "../../assets/logo-x bg.png";

function ClinicAppointments() {
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState([]);
  const [statusOptions, setStatusOptions] = useState([]);
  const [todayDate, setTodayDate] = useState(null);
  const [summary, setSummary] = useState({
    today: 0,
    pending: 0,
    completed: 0,
    cancelled: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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
      } catch (loadError) {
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
    } catch (updateError) {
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

          <div className="flex items-center gap-2 self-start rounded-full border border-[#35c55e] bg-[#f6fff5] px-4 py-2 shadow-[0_3px_0_rgba(0,0,0,0.12)]">
            <svg viewBox="0 0 24 24" className="h-4 w-4 text-[#35a04a]" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M7 3v4M17 3v4M4 9h16M5 7h14a1 1 0 011 1v11a1 1 0 01-1 1H5a1 1 0 01-1-1V8a1 1 0 011-1z" />
            </svg>
            <span className="text-[0.95rem] font-semibold text-[#32613a]">
              Date: {displayDate}
            </span>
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
            <button type="button" className="flex items-center gap-2 rounded-full bg-[#cfe8cf] px-4 py-2 text-[0.95rem] font-semibold text-[#3f5d42]">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M7 3v4M17 3v4M4 9h16M5 7h14a1 1 0 011 1v11a1 1 0 01-1 1H5a1 1 0 01-1-1V8a1 1 0 011-1z" />
              </svg>
              Appointments
            </button>
            <button type="button" className="flex items-center gap-2 px-4 py-2 text-[0.95rem] font-semibold text-white">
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

        <div className="mt-4 overflow-hidden rounded-[18px] border border-[#31c34d] bg-white shadow-[0_4px_0_rgba(0,0,0,0.12)]">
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

      <footer className="mt-10 border-t-[4px] border-[#0b7a1b] bg-[#eef8e8] text-[#2f4a2b]">
        <div className="mx-auto max-w-[1600px] px-4 py-8 sm:px-6 lg:px-10">
          <div className="grid gap-10 lg:grid-cols-[1.1fr_0.8fr_1fr] lg:gap-16">
            <div className="space-y-5">
              <div className="flex items-center gap-3">
                <div className="flex h-[96px] w-[120px] items-center justify-center overflow-hidden border border-[#ff3b3b] bg-[#FFCECE]">
                  <img
                    src={ribbon}
                    alt="HIVe ribbon icon"
                    className="h-[76px] w-[76px] object-contain"
                  />
                </div>
                <div className="flex items-center justify-center overflow-hidden">
                  <img
                    src={logoXBg}
                    alt="HIVe wordmark"
                    className="h-[74px] w-auto object-contain"
                  />
                </div>
              </div>

              <p className="max-w-[320px] text-[0.92rem] leading-relaxed text-[#466243]">
                A comprehensive clinic portal supporting HIV education, testing services, and patient care management.
              </p>
            </div>

            <div>
              <h3 className="text-[1.25rem] font-medium uppercase tracking-[0.04em] text-[#1f3f1f]">
                Quick Links
              </h3>

              <ul className="mt-6 space-y-1.5 text-[0.92rem] text-[#2f4a2b]">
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
              <h3 className="text-[1.25rem] font-medium uppercase tracking-[0.04em] text-[#1f3f1f]">
                Health Resources
              </h3>

              <ul className="mt-6 space-y-1.5 text-[0.92rem] text-[#2f4a2b]">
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

          <div className="mt-8 border-t border-[#0b7a1b] pt-5 text-center text-[0.88rem] text-[#4e694a]">
            © 2026 Hive Public Health Platform. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}

export default ClinicAppointments;
