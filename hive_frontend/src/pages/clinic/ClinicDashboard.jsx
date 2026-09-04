import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import clinicTop from "../../assets/clinicTop.png";
import ribbon from "../../assets/ribbon.png";
import logoXBg from "../../assets/logo-x bg.png";

function ClinicDashboard() {
  const navigate = useNavigate();

  useEffect(() => {
    document.title = "Clinic Dashboard | HIVe";
  }, []);

  const summaryCards = [
    {
      value: "1",
      label: "Total Appointments",
      icon: (
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M7 3v4M17 3v4M4 9h16M5 7h14a1 1 0 011 1v11a1 1 0 01-1 1H5a1 1 0 01-1-1V8a1 1 0 011-1z" />
        </svg>
      ),
    },
    {
      value: "2",
      label: "Upcoming",
      icon: (
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
      ),
    },
    {
      value: "3",
      label: "Completed",
      icon: (
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M20 6L9 17l-5-5" />
          <circle cx="12" cy="12" r="9" />
        </svg>
      ),
    },
    {
      value: "4",
      label: "Services Offered",
      icon: (
        <div className="h-6 w-6 rounded-md border-2 border-current" />
      ),
    },
  ];

  const appointments = [
    {
      name: "Miguel Torres",
      service: "HIV Counseling",
      time: "01:00 PM",
      date: "Apr 10, 2024",
    },
    {
      name: "Miguel Torres",
      service: "HIV Counseling",
      time: "01:00 PM",
      date: "Apr 10, 2024",
    },
    {
      name: "Miguel Torres",
      service: "HIV Counseling",
      time: "01:00 PM",
      date: "Apr 10, 2024",
    },
    {
      name: "Miguel Torres",
      service: "HIV Counseling",
      time: "01:00 PM",
      date: "Apr 10, 2024",
    },
  ];

  const riskLegend = [
    { label: "HIV Counseling", color: "#1d9070" },
    { label: "HIV Testing", color: "#d84d3f" },
    { label: "Prevention Education", color: "#32c463" },
  ];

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
    <div className="min-h-screen bg-[#f4f7f4] pb-10">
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
                    {card.value}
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

      <main className="mx-auto max-w-[1600px] px-4 pt-4 sm:px-6 lg:px-10">
        <section className="rounded-[12px] border border-[#b8d4bf] bg-[#eefaf0] px-4 py-4 shadow-[0_5px_0_rgba(0,0,0,0.12)] sm:px-5">
          <h2 className="text-[1.05rem] font-semibold text-[#6d7d2b] sm:text-[1.15rem]">
            Appointments per Month (2026)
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

              <div className="absolute inset-0 grid grid-cols-12 items-end gap-3 px-2 pb-8 pt-4 sm:px-6">
                {[
                  { month: "Jan", height: "76%", color: "#7a8880", label: "January" },
                  { month: "Feb", height: "42%", color: "#9aa06d", label: "February" },
                  { month: "Mar", height: "66%", color: "#66792d", label: "March" },
                  { month: "Apr", height: "61%", color: "#61722c", label: "April" },
                ].map((bar, index) => (
                  <div key={bar.month} className="relative col-span-1 flex h-full flex-col items-center justify-end">
                    <div className="mb-2 w-full rounded-sm bg-white px-2 py-1 text-[0.5rem] leading-tight text-[#37463d] shadow-[0_3px_8px_rgba(0,0,0,0.12)] sm:w-[72px] sm:text-[0.58rem]">
                      <div className="font-semibold">{bar.label}</div>
                      <div>Data: 04/10/24</div>
                      <div>Time: 8 AM</div>
                    </div>
                    <div
                      className="w-full max-w-[38px] rounded-t-[4px]"
                      style={{ height: bar.height, backgroundColor: bar.color }}
                    />
                    <div className="absolute -bottom-6 text-[0.9rem] text-[#202020]">
                      {bar.month}
                    </div>
                    {index === 0 && (
                      <div className="absolute left-0 top-[10%] hidden h-full border-l border-dotted border-[#9ca39a] sm:block" />
                    )}
                  </div>
                ))}

                {[...Array(8)].map((_, index) => (
                  <div key={`spacer-${index}`} className="col-span-1" />
                ))}
              </div>

              <div className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 -rotate-90 text-[0.75rem] font-semibold tracking-[0.18em] text-[#7b8475]">
                DAYS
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
              <button className="text-[0.9rem] font-medium text-[#3d4b41] transition hover:text-[#1d7d5f]">
                View All →
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {appointments.map((appointment) => (
                <article
                  key={`${appointment.name}-${appointment.date}`}
                  className="flex items-center justify-between rounded-[10px] bg-[#9ddb9d] px-5 py-4 shadow-[0_4px_0_rgba(0,0,0,0.16)]"
                >
                  <div>
                    <h4 className="text-[0.95rem] font-extrabold text-[#202020]">
                      {appointment.name}
                    </h4>
                    <p className="mt-1 text-[0.82rem] font-semibold text-[#567e4d]">
                      {appointment.service} - {appointment.time}
                    </p>
                  </div>

                  <div className="rounded-[10px] bg-[#d8f0d4] px-4 py-2 text-[0.72rem] font-semibold text-[#596259] shadow-[0_2px_0_rgba(0,0,0,0.10)]">
                    {appointment.date}
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="rounded-[16px] border border-[#9ce8aa] bg-[#edf8ee] px-4 py-4 shadow-[0_4px_0_rgba(0,0,0,0.12)] sm:px-5">
            <h3 className="text-[1.15rem] font-semibold text-[#4f6a58]">
              Risk Distribution
            </h3>

            <div className="mt-4 flex flex-col items-center gap-6 lg:flex-row lg:justify-between lg:gap-8">
              <div className="relative flex h-[210px] w-[210px] items-center justify-center">
                <div className="absolute inset-0 rounded-full bg-[conic-gradient(#1d9070_0deg_165deg,#d84d3f_165deg_230deg,#32c463_230deg_360deg)]" />
                <div className="absolute h-[118px] w-[118px] rounded-full bg-[#edf8ee]" />

                <div className="absolute left-[-4px] top-[26px] rounded-full bg-white px-3 py-1 text-[0.58rem] font-semibold text-[#45a27a] shadow-[0_3px_8px_rgba(0,0,0,0.12)]">
                  Prevention
                  <br />
                  Education
                </div>
                <div className="absolute right-[-10px] top-[48px] rounded-full bg-white px-3 py-1 text-[0.58rem] font-semibold text-[#d34a3a] shadow-[0_3px_8px_rgba(0,0,0,0.12)]">
                  HIV Testing
                </div>
                <div className="absolute bottom-[-2px] right-[10px] rounded-full bg-white px-3 py-1 text-[0.58rem] font-semibold text-[#25978a] shadow-[0_3px_8px_rgba(0,0,0,0.12)]">
                  HIV Counseling
                </div>
              </div>

              <div className="w-full max-w-[220px] space-y-2">
                {riskLegend.map((item) => (
                  <div key={item.label} className="flex items-center gap-3 text-[0.76rem] text-[#4f5a53]">
                    <span className="h-3 w-3 rounded-sm" style={{ backgroundColor: item.color }} />
                    <span>{item.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      </main>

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

export default ClinicDashboard;
