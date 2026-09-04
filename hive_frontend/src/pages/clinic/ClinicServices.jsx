import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import ribbon from "../../assets/ribbon.png";
import logoXBg from "../../assets/logo-x bg.png";
import blueEdit from "../../assets/blue_edit.png";
import blueDelete from "../../assets/blue_delete.png";
import redEdit from "../../assets/red_edit.png";
import redDelete from "../../assets/red_delete.png";
import brownEdit from "../../assets/brown_edit.png";
import brownDelete from "../../assets/brown_delete.png";
import greenEdit from "../../assets/green_edit.png";
import greenDelete from "../../assets/green_delete.png";

function ClinicServices() {
  const navigate = useNavigate();

  useEffect(() => {
    document.title = "Clinic Services | HIVe";
  }, []);

  const services = [
    {
      title: "HIV Testing",
      tag: "HIV Testing",
      status: "Active",
      border: "#F02323",
      soft: "#F4E9E9",
      strong: "#9A2121",
      accent: "#F02323",
      description: "Rapid HIV testing with confidential results. Walk-ins and appointments available.",
      editIcon: redEdit,
      deleteIcon: redDelete,
    },
    {
      title: "HIV Counseling",
      tag: "HIV Testing",
      status: "Active",
      border: "#24A83E",
      soft: "#EAF8ED",
      strong: "#19B66C",
      accent: "#24A83E",
      description: "Pre and post-test counseling for HIV, providing support and education.",
      editIcon: greenEdit,
      deleteIcon: greenDelete,
    },
    {
      title: "HIV Screening",
      tag: "HIV Testing",
      status: "Active",
      border: "#106EFB",
      soft: "#EAF2FF",
      strong: "#0E6791",
      accent: "#2E4C79",
      description: "Comprehensive screening for sexually transmitted infections including chlamydia, gonorrhea, and syphilis.",
      editIcon: blueEdit,
      deleteIcon: blueDelete,
    },
    {
      title: "Prevention Education",
      tag: "HIV Testing",
      status: "Active",
      border: "#CBA00F",
      soft: "#FCF5E0",
      strong: "#64531B",
      accent: "#000000",
      description: "Educational sessions on HIV prevention, safe practices, and PrEP information.",
      editIcon: brownEdit,
      deleteIcon: brownDelete,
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
    { label: "WHO HIV/AIDS", href: "https://www.who.int/health-topics/hiv-aids" },
    { label: "UNAIDS", href: "https://www.unaids.org/" },
    { label: "PrEP Locator", href: "https://preplocator.org/" },
    { label: "https://doh.gov.ph/", href: "https://doh.gov.ph/" },
  ];

  return (
    <div className="min-h-screen bg-[#ffffff] text-[#1f1f1f]">
      <div className="mx-auto max-w-[1600px] px-4 py-8 sm:px-6 lg:px-10">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-[2.7rem] font-extrabold leading-none text-[#1f1f1f] sm:text-[3.2rem]">
              Clinic Services
            </h1>
            <p className="mt-2 text-[1rem] font-medium text-[#404040]">
              Manage the health services offered by your clinic
            </p>
          </div>

          <button
            type="button"
            className="inline-flex items-center gap-2 self-start rounded-[14px] border border-[#24A83E] bg-[#ecf8ef] px-5 py-3 text-[1rem] font-semibold text-[#3a6d45] shadow-[0_3px_0_rgba(0,0,0,0.08)] transition-transform hover:-translate-y-0.5"
          >
            <span className="text-[1.35rem] leading-none">+</span>
            Add Service
          </button>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-3 xl:grid-cols-3">
          {services.map((service) => (
            <article
              key={service.title}
              className="rounded-[10px] border-[3px] bg-white shadow-[0_2px_0_rgba(0,0,0,0.06)]"
              style={{ borderColor: service.border, backgroundColor: service.soft }}
            >
              <div className="flex items-center justify-between px-4 pt-4">
                <span
                  className="rounded-full border px-3 py-0.5 text-[0.55rem] font-medium"
                  style={{ borderColor: service.border, color: service.strong }}
                >
                  {service.tag}
                </span>
                <span
                  className="rounded-full border px-4 py-0.5 text-[0.55rem] font-medium"
                  style={{ borderColor: service.border, color: service.strong }}
                >
                  {service.status}
                </span>
              </div>

              <div className="px-4 pb-5 pt-8">
                <h2
                  className="text-[1.35rem] font-medium"
                  style={{ color: service.border }}
                >
                  {service.title}
                </h2>

                <p
                  className="mt-6 max-w-[280px] text-[0.95rem] leading-relaxed"
                  style={{ color: service.strong }}
                >
                  {service.description}
                </p>
              </div>

              <div className="flex items-center justify-between border-t border-[#9f9f9f]/40 px-4 py-3">
                <button
                  type="button"
                  className="flex h-8 w-[120px] items-center justify-center rounded-full border text-[0.9rem] font-medium shadow-[0_2px_0_rgba(0,0,0,0.06)] transition-transform hover:-translate-y-0.5"
                  style={{ borderColor: service.border, color: service.border, backgroundColor: service.soft }}
                >
                  <img src={service.editIcon} alt="Edit" className="mr-2 h-4 w-4 object-contain" />
                  Edit
                </button>

                <button
                  type="button"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full transition-transform hover:-translate-y-0.5"
                  aria-label="Delete service"
                >
                  <img src={service.deleteIcon} alt="Delete" className="h-5 w-5 object-contain" />
                </button>
              </div>
            </article>
          ))}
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

export default ClinicServices;
