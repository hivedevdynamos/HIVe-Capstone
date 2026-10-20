
import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import communityHero from "../../assets/pub-com 1st.png";
import logoBg from "../../assets/logo-x bg.png";
import doctorImage from "../../assets/Com-doc char.png";
import dohPublicService from "../../services/public/dohPublicService.js";

const dohEmail = "contactus@doh.gov.ph";

const requestDataHref = `mailto:${dohEmail}?subject=${encodeURIComponent(
  "Request Data from DOH (email only)"
)}&body=${encodeURIComponent(
  "Hello DOH,\n\nPlease provide the latest HIV/AIDS data for the community dashboard.\n\nThank you."
)}`;

const formatDateLabel = (dateValue) => {
  if (!dateValue) return "";

  const parsedDate = new Date(dateValue);
  if (Number.isNaN(parsedDate.getTime())) return dateValue;

  return parsedDate.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
};

const buildTicks = (maxValue) => {
  const scaledMax = Math.max(500, Math.ceil(maxValue / 500) * 500);
  const step = scaledMax / 5;

  return [5, 4, 3, 2, 1, 0].map((multiplier) => step * multiplier);
};

function PublicCommunity() {
  const [ageGroupData, setAgeGroupData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    document.title = "Public Community | HIVe";
  }, []);

  useEffect(() => {
    let isMounted = true;

    const loadAgeGroupData = async () => {
      setIsLoading(true);
      setLoadError("");

      try {
        const response = await dohPublicService.getLatestAgeGroupData();

        if (!isMounted) return;

        setAgeGroupData(response.data);
      } catch (error) {
        if (!isMounted) return;

        setAgeGroupData(null);
        setLoadError(
          error.response?.status === 404
            ? "No published DOH dataset is available yet."
            : "Unable to load the latest approved DOH dataset."
        );
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadAgeGroupData();

    return () => {
      isMounted = false;
    };
  }, []);

  const graphBars = ageGroupData?.rows ?? [];

  const chartMax = Math.max(
    500,
    ...graphBars.map((bar) =>
      Math.max(bar.per_ag_female || 0, bar.per_ag_male || 0)
    )
  );

  const tickValues = buildTicks(chartMax);

  const chartTitle =
    ageGroupData?.case_ag_title ??
    "Age Group and Sex Distribution of HIV/AIDS cases";

  const chartDateRange =
    ageGroupData?.case_ag_start_date && ageGroupData?.case_ag_end_date
      ? `${formatDateLabel(
          ageGroupData.case_ag_start_date
        )} - ${formatDateLabel(ageGroupData.case_ag_end_date)}`
      : "";

  const chartSource =
    ageGroupData?.case_ag_source ??
    "DOH Regional Epidemiology & Surveillance Unit";

  const totalCases =
    ageGroupData?.case_ag_total?.toLocaleString() ?? "0";

  return (
    <div className="public-community-page -mt-5 w-full overflow-hidden">
      <style>{`
        .public-community-page {
          --hive-red: #8A1B1B;
          --hive-pink: #f9d4d4;
        }

        /* Smooth entrance animations */
        @keyframes hiveFadeUp {
          from {
            opacity: 0;
            transform: translateY(35px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes hiveFadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        @keyframes hiveTitleEnter {
          0% {
            opacity: 0;
            transform: translateY(45px) scale(0.96);
            filter: blur(7px);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
            filter: blur(0);
          }
        }

        @keyframes hiveFloat {
          0%, 100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-9px);
          }
        }

        @keyframes hiveGlow {
          0%, 100% {
            box-shadow: 0 8px 24px rgba(190, 90, 90, 0.12);
          }
          50% {
            box-shadow: 0 14px 34px rgba(190, 90, 90, 0.25);
          }
        }

        @keyframes hiveBarGrow {
          from {
            transform: scaleY(0);
            opacity: 0.3;
          }
          to {
            transform: scaleY(1);
            opacity: 1;
          }
        }

        @keyframes hiveDotFloat {
          0%, 100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-5px);
          }
        }

        .hive-hero-title {
          animation: hiveTitleEnter 1s cubic-bezier(.2,.75,.25,1) both;
        }

        .hive-title-line-2 {
          animation-delay: 0.22s;
        }

        .hive-title-line-3 {
          animation-delay: 0.44s;
        }

        .hive-message-card {
          animation:
            hiveFadeUp 0.9s 0.55s ease-out both,
            hiveGlow 5s 1.5s ease-in-out infinite;
        }

        .hive-doctor {
          animation: hiveFloat 4.5s ease-in-out infinite;
          transform-origin: bottom center;
        }

        .hive-dashboard {
          animation: hiveFadeUp 0.9s 0.15s ease-out both;
        }

        .hive-chart-bar {
          transform-box: fill-box;
          transform-origin: bottom;
          animation: hiveBarGrow 1s cubic-bezier(.2,.7,.2,1) both;
          transition: filter 0.25s ease;
        }

        .hive-chart-bar:hover {
          filter: brightness(1.12);
        }

        .hive-decorative-dot {
          animation: hiveDotFloat 3s ease-in-out infinite;
        }

        .hive-decorative-dot:nth-child(2) {
          animation-delay: 0.2s;
        }

        .hive-decorative-dot:nth-child(3) {
          animation-delay: 0.4s;
        }

        .hive-decorative-dot:nth-child(4) {
          animation-delay: 0.6s;
        }

        .hive-decorative-dot:nth-child(5) {
          animation-delay: 0.8s;
        }

        .hive-decorative-dot:nth-child(6) {
          animation-delay: 1s;
        }

        .hive-decorative-dot:nth-child(7) {
          animation-delay: 1.2s;
        }

        .hive-decorative-dot:nth-child(8) {
          animation-delay: 1.4s;
        }

        .hive-decorative-dot:nth-child(9) {
          animation-delay: 1.6s;
        }

        .hive-decorative-dot:nth-child(10) {
          animation-delay: 1.8s;
        }

        .hive-interactive {
          transition:
            transform 0.3s ease,
            box-shadow 0.3s ease,
            background-color 0.3s ease;
        }

        .hive-interactive:hover {
          transform: translateY(-3px);
          box-shadow: 0 10px 24px rgba(120, 35, 35, 0.18);
        }

        .hive-footer-link {
          display: inline-block;
          transition:
            color 0.25s ease,
            transform 0.25s ease;
        }

        .hive-footer-link:hover {
          color: white;
          transform: translateX(4px);
        }

        @media (prefers-reduced-motion: reduce) {
          .public-community-page *,
          .public-community-page *::before,
          .public-community-page *::after {
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
            scroll-behavior: auto !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>

      {/* HERO SECTION */}
      <section
        className="relative min-h-screen overflow-hidden"
        style={{
          backgroundImage: `url(${communityHero})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
        }}
      >
        <div className="absolute inset-0 bg-white/10" />

        {/* Subtle decorative background glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 top-20 h-72 w-72 rounded-full bg-red-200/20 blur-3xl"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 right-0 h-80 w-80 rounded-full bg-pink-200/25 blur-3xl"
        />

        <div className="relative z-10 flex min-h-screen flex-col justify-between px-4 py-6 sm:px-8 lg:px-12">
          <div className="flex items-start justify-between gap-4">
            <div />
          </div>

          <div className="flex flex-1 items-center">
            <div className="max-w-2xl">
              <h1
                className="text-6xl leading-none text-white sm:text-7xl lg:text-8xl"
                style={{
                  fontFamily: "Allerta Stencil, sans-serif",
                  WebkitTextStroke: "2px #8A1B1B",
                  paintOrder: "stroke fill",
                  textShadow:
                    "-2px -2px 0 #8A1B1B, 2px -2px 0 #8A1B1B, -2px 2px 0 #8A1B1B, 2px 2px 0 #8A1B1B, 0 -2px 0 #8A1B1B, 0 2px 0 #8A1B1B, -2px 0 0 #8A1B1B, 2px 0 0 #8A1B1B",
                }}
              >
                <span className="hive-hero-title block">
                  CONNECT.
                </span>

                <span className="hive-hero-title hive-title-line-2 mt-8 ml-24 block opacity-0 sm:ml-32 lg:ml-80">
                  LEARN.
                </span>

                <span className="hive-hero-title hive-title-line-3 mt-8 ml-40 block opacity-0 sm:ml-52 lg:ml-120">
                  SUPPORT.
                </span>
              </h1>
            </div>
          </div>

          {/* FLOATING COMMUNITY MESSAGE CARD */}
          <div className="absolute bottom-6 left-1/2 z-50 w-[94%] max-w-[1700px] -translate-x-1/2 px-4 sm:bottom-8 lg:bottom-10">
            <div className="hive-message-card rounded-[28px] border-2 border-[#d96b6b] bg-[#f9d4d4]/95 px-5 py-4 shadow-xl backdrop-blur-md">
              <div className="flex items-center gap-4">
                <img
                  src={logoBg}
                  alt="HIVe logo"
                  className="h-14 w-auto shrink-0 transition-transform duration-500 hover:rotate-6 hover:scale-110"
                />

                <div className="flex min-h-14 flex-1 items-center rounded-full bg-white px-4 py-3 text-sm leading-relaxed text-[#8b6f6f] sm:px-6 sm:text-base">
                  What's on your mind? Share your experiences. You have the
                  choice to anonymize, or publicly display your post.
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PUBLIC HEALTH DATA DASHBOARD */}
      <section className="border-t-[8px] border-[#c8c8c8] bg-white px-4 py-10 sm:px-6 lg:px-10 lg:py-14">
        <div className="hive-dashboard mx-auto max-w-[1600px] rounded-[28px] border-2 border-[#f3a3a3] bg-[#f9e8e8] p-4 shadow-[0_10px_24px_rgba(0,0,0,0.08)] sm:p-5 lg:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-4 px-2 sm:px-4">
            {/* Animated decorative dots */}
            <div className="flex flex-wrap gap-3 sm:gap-4">
              {Array.from({ length: 10 }).map((_, index) => (
                <div
                  key={index}
                  className="hive-decorative-dot h-7 w-7 rounded-full border-2 border-[#ff7f7f] bg-[#f8cfcf] shadow-[0_8px_12px_rgba(0,0,0,0.18)] sm:h-8 sm:w-8"
                />
              ))}
            </div>

            <a
              href={requestDataHref}
              className="hive-interactive inline-flex items-center gap-3 border border-[#e39b9b] bg-[#f9dedc] px-5 py-3 text-sm font-bold text-[#444] shadow-[0_6px_14px_rgba(0,0,0,0.12)] sm:px-6 sm:text-base"
            >
              <span className="text-lg">📩</span>
              <span>Request Data from DOH (email only)</span>
            </a>
          </div>

          <div className="grid gap-4 lg:grid-cols-[34%_66%] lg:gap-5">
            {/* DOCTOR ILLUSTRATION */}
            <div className="relative min-h-[360px] overflow-hidden rounded-[18px] border-[3px] border-[#be5a5a] bg-[#f6dada] p-4 sm:min-h-[430px] sm:p-6">
              <div className="absolute right-4 top-1/2 z-20 -translate-y-1/2 rounded-[14px] border border-[#b76b6b] bg-[#fbefef] px-4 py-5 text-center shadow-[0_8px_18px_rgba(0,0,0,0.08)] transition-transform duration-300 hover:scale-105 sm:right-5 sm:px-6">
                <div className="mb-3 mx-auto h-4 w-4 rounded-full bg-[#a85b5b]" />

                <p className="max-w-[150px] text-[1.05rem] font-extrabold leading-tight text-[#b23a3a] sm:text-[1.15rem]">
                  HIV
                  <br />
                  CASES IN THE
                  <br />
                  PHILIPPINES
                </p>
              </div>

              <img
                src={doctorImage}
                alt="Doctor illustration"
                className="hive-doctor absolute bottom-0 left-0 z-10 h-[92%] w-auto object-contain object-left"
              />
            </div>

            {/* CHART */}
            <div className="rounded-[20px] border-[3px] border-[#be5a5a] bg-white px-4 py-4 sm:px-5 sm:py-5">
              <div className="mb-5 text-right text-xs italic text-[#c18787] sm:mb-6 sm:text-sm">
                {chartSource}
              </div>

              <div className="mx-auto max-w-[900px] text-center">
                <h3 className="text-[1.05rem] font-extrabold text-[#8b3131] sm:text-[1.25rem] lg:text-[1.4rem]">
                  {chartTitle}
                </h3>

                <p className="mt-1 text-sm font-medium text-[#9d5656] sm:text-base">
                  {chartDateRange}
                </p>

                <div className="mt-6 overflow-hidden rounded-[18px] bg-white px-3 py-4 sm:px-5 sm:py-5">
                  <div className="relative h-[320px] sm:h-[360px]">
                    {/* Chart grid lines */}
                    <div className="absolute inset-x-0 bottom-10 top-2 flex flex-col justify-between text-left text-[11px] text-[#666] sm:text-xs">
                      {tickValues.map((tick) => (
                        <div
                          key={tick}
                          className="flex items-center gap-2"
                        >
                          <span className="w-9 text-right">
                            {tick.toLocaleString()}
                          </span>
                          <div className="h-px flex-1 bg-[#ececec]" />
                        </div>
                      ))}
                    </div>

                    {/* Loading and error states */}
                    {isLoading ? (
                      <div className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm font-medium text-[#8b6f6f]">
                        <span className="mr-3 inline-block h-5 w-5 animate-spin rounded-full border-2 border-[#e5b4b4] border-t-[#8b3131]" />
                        Loading approved data from the admin side...
                      </div>
                    ) : loadError ? (
                      <div className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm font-medium text-[#a33b3b]">
                        {loadError}
                      </div>
                    ) : graphBars.length > 0 ? (
                      <div className="absolute inset-x-0 bottom-10 left-12 right-3 flex items-end justify-between gap-2 sm:left-14 sm:gap-3">
                        {graphBars.map((bar, index) => (
                          <div
                            key={bar.per_ag_id || bar.per_ag_age_group}
                            className="flex min-w-0 flex-1 flex-col items-center gap-2"
                          >
                            <div className="flex h-[250px] w-full items-end justify-center gap-1 sm:h-[285px] sm:gap-2">
                              <div
                                className="hive-chart-bar w-full max-w-[34px] rounded-t-md bg-[#ae6cf8]"
                                style={{
                                  height: `${Math.max(
                                    6,
                                    ((bar.per_ag_female || 0) / chartMax) * 100
                                  )}%`,
                                  animationDelay: `${index * 100}ms`,
                                }}
                                title={`Female ${bar.per_ag_age_group}: ${bar.per_ag_female}`}
                              />

                              <div
                                className="hive-chart-bar w-full max-w-[34px] rounded-t-md bg-[#1f8ef1]"
                                style={{
                                  height: `${Math.max(
                                    6,
                                    ((bar.per_ag_male || 0) / chartMax) * 100
                                  )}%`,
                                  animationDelay: `${index * 100 + 80}ms`,
                                }}
                                title={`Male ${bar.per_ag_age_group}: ${bar.per_ag_male}`}
                              />
                            </div>

                            <span className="text-center text-[10px] font-medium text-[#5d5d5d] sm:text-xs">
                              {bar.per_ag_age_group}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      !isLoading &&
                      !loadError && (
                        <div className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm text-[#8b6f6f]">
                          No published age-group data is available to display.
                        </div>
                      )
                    )}

                    {/* Chart legend */}
                    <div className="absolute left-1/2 top-12 -translate-x-1/2 whitespace-nowrap text-[11px] font-semibold text-[#444] sm:text-xs">
                      <span className="inline-flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full bg-[#ae6cf8]" />
                        Female
                      </span>

                      <span className="ml-4 inline-flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full bg-[#1f8ef1]" />
                        Male
                      </span>
                    </div>

                    <div className="absolute right-1 top-1 rounded-full bg-black px-3 py-1 text-[10px] font-semibold text-white shadow-lg sm:right-6 sm:top-8">
                      N={totalCases}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="w-full bg-[#0f0f0f] text-[#d9d9d9]">
        <div className="mx-auto w-full max-w-[1600px] px-6 py-12 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-4">
            {/* BRAND AND FEEDBACK */}
            <div className="space-y-6">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-[18px] bg-white shadow-sm transition-transform duration-300 hover:rotate-6 hover:scale-110">
                  <img
                    src={logoBg}
                    alt="HIVe"
                    className="h-8 w-8 object-contain"
                  />
                </div>

                <span className="font-extrabold text-white">HIVe</span>
              </div>

              <p className="max-w-[320px] text-[0.9rem] leading-relaxed text-[#cfcfcf]">
                An HIV awareness and behavioral analytics platform powered by
                a mobile game and AI promoting education without stigma.
              </p>

              <div>
                <label
                  htmlFor="public-community-feedback"
                  className="mb-2 block text-sm font-semibold text-[#bfbfbf]"
                >
                  Send your feedback here
                </label>

                <div className="flex items-center gap-3">
                  <input
                    id="public-community-feedback"
                    placeholder="Share your thoughts..."
                    className="w-full rounded-full bg-[#222] px-4 py-3 text-sm text-[#ddd] placeholder:text-[#8a8a8a] focus:outline-none focus:ring-2 focus:ring-[#c24545]"
                  />

                  <button
                    type="button"
                    aria-label="Send feedback"
                    title="Send feedback"
                    onClick={() =>
                      window.alert(
                        "Feedback submission is not connected yet."
                      )
                    }
                    className="hive-interactive flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#8a1b1b] text-white shadow-md"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      width="18"
                      height="18"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="m22 2-7 20-4-9-9-4Z" />
                      <path d="M22 2 11 13" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>

            {/* FOOTER LINKS */}
            <div className="lg:col-span-3">
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
                <div>
                  <h4 className="mb-3 text-sm font-extrabold text-white">
                    Platform
                  </h4>

                  <ul className="space-y-2 text-[0.95rem] text-[#9f9f9f]">
                    <li>
                      <Link to="/" className="hive-footer-link">
                        HOME
                      </Link>
                    </li>
                    <li>
                      <Link
                        to="/public-community"
                        className="hive-footer-link"
                      >
                        COMMUNITY
                      </Link>
                    </li>
                    <li>
                      <Link to="/play" className="hive-footer-link">
                        PLAY GAME
                      </Link>
                    </li>
                    <li>
                      <Link to="/learn" className="hive-footer-link">
                        LEARN HIV
                      </Link>
                    </li>
                    <li>
                      <Link to="/clinics" className="hive-footer-link">
                        CLINIC DIRECTORY
                      </Link>
                    </li>
                  </ul>
                </div>

                <div>
                  <h4 className="mb-3 text-sm font-extrabold text-white">
                    Resources
                  </h4>

                  <ul className="space-y-2 text-[0.95rem] text-[#9f9f9f]">
                    <li className="opacity-60">FAQ</li>
                    <li className="opacity-60">Data Transparency</li>
                    <li className="opacity-60">Accessibility</li>
                  </ul>
                </div>

                <div>
                  <h4 className="mb-3 text-sm font-extrabold text-white">
                    Legal
                  </h4>

                  <ul className="space-y-2 text-[0.95rem] text-[#9f9f9f]">
                    <li className="opacity-60">Privacy Policy</li>
                    <li className="opacity-60">Terms of Service</li>
                    <li className="opacity-60">Contact</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-[#232323] bg-[#0b0b0b] py-4">
          <div className="mx-auto w-full max-w-[1600px] px-6 text-sm text-[#7f7f7f] sm:px-8 lg:px-12">
            © 2026 HIVe. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}

export default PublicCommunity;
