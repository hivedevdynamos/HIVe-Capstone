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
    ...graphBars.map((bar) => Math.max(bar.female || 0, bar.male || 0))
  );
  const tickValues = buildTicks(chartMax);
  const chartTitle =
    ageGroupData?.case_ag_title ?? "Age Group and Sex Distribution of HIV/AIDS cases";
  const chartDateRange =
    ageGroupData?.case_ag_start_date && ageGroupData?.case_ag_end_date
      ? `${formatDateLabel(ageGroupData.case_ag_start_date)} - ${formatDateLabel(
          ageGroupData.case_ag_end_date
        )}`
      : "";
  const chartSource = ageGroupData?.case_ag_source ?? "DOH Regional Epidemiology & Surveillance Unit";
  const totalCases = ageGroupData?.case_ag_total?.toLocaleString() ?? "0";

  return (
    <div className="w-full -mt-5">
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

        <div className="relative z-10 flex min-h-screen flex-col justify-between px-4 py-6 sm:px-8 lg:px-12">
          <div className="flex items-start justify-between gap-4">
            <div>
              
            </div>

            
          </div>

          <div className="flex flex-1 items-center">
            <div className="max-w-2xl">
              <h1
                className="text-6xl leading-none text-white sm:text-7xl lg:text-8xl"
                style={{
                  fontFamily: "Allerta Stencil, sans-serif",
                  WebkitTextStroke: "2px #8A1B1B",
                  textShadow:
                    "-2px -2px 0 #8A1B1B, 2px -2px 0 #8A1B1B, -2px 2px 0 #8A1B1B, 2px 2px 0 #8A1B1B, 0 -2px 0 #8A1B1B, 0 2px 0 #8A1B1B, -2px 0 0 #8A1B1B, 2px 0 0 #8A1B1B",
                }}
              >
                <span className="block">CONNECT.</span>
                <span className="block mt-8 ml-24 sm:ml-32 lg:ml-80">LEARN.</span>
                <span className="block mt-8 ml-40 sm:ml-52 lg:ml-120">SUPPORT.</span>
              </h1>
            </div>
          </div>

          <div className="absolute left-1/2 bottom-6 z-50 w-[94%] max-w-[1700px] -translate-x-1/2 px-4 sm:bottom-8 lg:bottom-10">
            <div className="rounded-[28px] border-2 border-[#d96b6b] bg-[#f9d4d4] px-5 py-4 shadow-xl">
              <div className="flex items-center gap-4">
                <img
                  src={logoBg}
                  alt="HIVe logo"
                  className="h-14 w-auto shrink-0"
                />

                <div className="flex h-14 flex-1 items-center rounded-full bg-white px-6 text-sm text-[#8b6f6f]">
                  What's on your mind? Share your experiences. You have the choice to
                  anonymize, or publicly display your post. 
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t-[8px] border-[#c8c8c8] bg-[#FFFFFF] px-4 py-10 sm:px-6 lg:px-10 lg:py-14">
        <div className="mx-auto max-w-[1600px] rounded-[28px] border-2 border-[#f3a3a3] bg-[#f9e8e8] p-4 shadow-[0_10px_24px_rgba(0,0,0,0.08)] sm:p-5 lg:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-4 px-2 sm:px-4">
            <div className="flex gap-3 sm:gap-4">
              {Array.from({ length: 10 }).map((_, index) => (
                <div
                  key={index}
                  className="h-7 w-7 rounded-full border-2 border-[#ff7f7f] bg-[#f8cfcf] shadow-[0_8px_12px_rgba(0,0,0,0.22)] sm:h-8 sm:w-8"
                />
              ))}
            </div>

            <a
              href={requestDataHref}
              className="inline-flex items-center gap-3 border border-[#e39b9b] bg-[#f9dedc] px-5 py-3 text-sm font-bold text-[#444] shadow-[0_6px_14px_rgba(0,0,0,0.12)] transition-transform hover:scale-[1.02] sm:px-6 sm:text-base"
            >
              <span className="text-lg">📩</span>
              <span>Request Data from DOH (email only)</span>
            </a>
          </div>

          <div className="grid gap-4 lg:grid-cols-[34%_66%] lg:gap-5">
            <div className="relative min-h-[360px] overflow-hidden rounded-[18px] border-[3px] border-[#be5a5a] bg-[#f6dada] p-4 sm:min-h-[430px] sm:p-6">
              <div className="absolute right-4 top-1/2 z-20 -translate-y-1/2 rounded-[14px] border border-[#b76b6b] bg-[#fbefef] px-4 py-5 text-center shadow-[0_8px_18px_rgba(0,0,0,0.08)] sm:right-5 sm:px-6">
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
                className="absolute bottom-0 left-0 z-10 h-[92%] w-auto object-contain object-left"
              />
            </div>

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
                    <div className="absolute inset-x-0 bottom-10 top-2 flex flex-col justify-between text-left text-[11px] text-[#666] sm:text-xs">
                      {tickValues.map((tick) => (
                        <div key={tick} className="flex items-center gap-2">
                          <span className="w-9 text-right">{tick.toLocaleString()}</span>
                          <div className="h-px flex-1 bg-[#ececec]" />
                        </div>
                      ))}
                    </div>

                    {isLoading ? (
                      <div className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm font-medium text-[#8b6f6f]">
                        Loading approved data from the admin side...
                      </div>
                    ) : loadError ? (
                      <div className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm font-medium text-[#a33b3b]">
                        {loadError}
                      </div>
                    ) : graphBars.length > 0 ? (
                      <div className="absolute inset-x-0 bottom-10 left-12 right-3 flex items-end justify-between gap-2 sm:left-14 sm:gap-3">
                        {graphBars.map((bar) => (
                          <div key={bar.per_ag_id || bar.per_ag_age_group} className="flex flex-1 flex-col items-center gap-2">
                            <div className="flex h-[250px] w-full items-end justify-center gap-1 sm:h-[285px] sm:gap-2">
                              <div
                                className="w-full max-w-[34px] rounded-t-md bg-[#ae6cf8]"
                                style={{
                                  height: `${Math.max(6, ((bar.per_ag_female || 0) / chartMax) * 100)}%`,
                                }}
                                title={`Female ${bar.per_ag_age_group}: ${bar.per_ag_female}`}
                              />
                              <div
                                className="w-full max-w-[34px] rounded-t-md bg-[#1f8ef1]"
                                style={{
                                  height: `${Math.max(6, ((bar.per_ag_male || 0) / chartMax) * 100)}%`,
                                }}
                                title={`Male ${bar.per_ag_age_group}: ${bar.per_ag_male}`}
                              />
                            </div>
                            <span className="text-[10px] font-medium text-[#5d5d5d] sm:text-xs">
                              {bar.per_ag_age_group}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : null}

                    <div className="absolute left-1/2 top-12 -translate-x-1/2 text-[11px] font-semibold text-[#444] sm:text-xs">
                      <span className="inline-flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full bg-[#ae6cf8]" />
                        Female
                      </span>
                      <span className="ml-4 inline-flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full bg-[#1f8ef1]" />
                        Male
                      </span>
                    </div>

                    <div className="absolute right-6 top-8 rounded-full bg-black px-3 py-1 text-[10px] font-semibold text-white shadow-lg">
                      N={totalCases}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="w-full bg-[#0f0f0f] text-[#d9d9d9]">
        <div className="mx-auto w-full max-w-[1600px] px-6 py-12 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-4">
            <div className="space-y-6">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-[18px] bg-white shadow-sm">
                  <img src={logoBg} alt="HIVe" className="h-8 w-8 object-contain" />
                </div>
                <span className="text-white font-extrabold">HIVe</span>
              </div>
              <p className="max-w-[320px] text-[0.9rem] leading-relaxed text-[#cfcfcf]">
                An HIV awareness and behavioral analytics platform powered by a mobile game and AI promoting education without stigma.
              </p>

              <div>
                <label className="mb-2 block text-sm font-semibold text-[#bfbfbf]">Send your feedback here</label>
                <div className="flex items-center gap-3">
                  <input placeholder="feedback modal" className="w-full rounded-full bg-[#222] px-4 py-3 text-sm text-[#ddd] placeholder:text-[#8a8a8a] focus:outline-none" />
                  <button className="h-10 w-10 rounded-full bg-[#8a1b1b] shadow-md" />
                </div>
              </div>
            </div>

            <div className="lg:col-span-3">
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
                <div>
                  <h4 className="mb-3 text-sm font-extrabold text-white">Platform</h4>
                  <ul className="space-y-2 text-[0.95rem] text-[#9f9f9f]">
                    <li>
                      <Link to="/" className="transition-opacity hover:opacity-100 hover:underline">
                        HOME
                      </Link>
                    </li>
                    <li>
                      <Link to="/public-community" className="transition-opacity hover:opacity-100 hover:underline">
                        COMMUNITY
                      </Link>
                    </li>
                    <li>
                      <Link to="/play" className="transition-opacity hover:opacity-100 hover:underline">
                        PLAY GAME
                      </Link>
                    </li>
                    <li>
                      <Link to="/learn" className="transition-opacity hover:opacity-100 hover:underline">
                        LEARN HIV
                      </Link>
                    </li>
                    <li>
                      <Link to="/clinics" className="transition-opacity hover:opacity-100 hover:underline">
                        CLINIC DIRECTORY
                      </Link>
                    </li>
                  </ul>
                </div>

                <div>
                  <h4 className="mb-3 text-sm font-extrabold text-white">Resources</h4>
                  <ul className="space-y-2 text-[0.95rem] text-[#9f9f9f]">
                    <li className="opacity-60">FAQ</li>
                    <li className="opacity-60">Data Transparency</li>
                    <li className="opacity-60">Accessibility</li>
                  </ul>
                </div>

                <div>
                  <h4 className="mb-3 text-sm font-extrabold text-white">Legal</h4>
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
          <div className="mx-auto w-full max-w-[1600px] px-6 text-sm text-[#7f7f7f] sm:px-8 lg:px-12">© 2026 HIVe. All rights reserved.</div>
        </div>
      </footer>
    </div>
  );
}

export default PublicCommunity;
