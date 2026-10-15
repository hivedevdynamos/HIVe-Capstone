import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import communityHero from "../../assets/pub-com 1st.png";
import logoBg from "../../assets/logo-x bg.png";
import doctorImage from "../../assets/Com-doc char.png";

const dohEmail = "contactus@doh.gov.ph";
const requestDataHref = `mailto:${dohEmail}?subject=${encodeURIComponent(
  "Request Data from DOH (email only)"
)}&body=${encodeURIComponent(
  "Hello DOH,\n\nPlease provide the latest HIV/AIDS data for the community dashboard.\n\nThank you."
)}`;

const graphBars = [
  { label: "Unknown", female: 8, male: 18 },
  { label: "<15", female: 12, male: 14 },
  { label: "15-24", female: 140, male: 1020 },
  { label: "25-34", female: 220, male: 2240 },
  { label: "35-49", female: 140, male: 860 },
  { label: "50 & older", female: 34, male: 86 },
];

const postCategories = [
  "Awareness",
  "Prevention",
  "Support",
  "Testing",
  "General",
  "Others",
];

function Community() {
  const [isNewPostOpen, setIsNewPostOpen] = useState(false);
  const [isCategoryOpen, setIsCategoryOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("Category");
  const [isAnonymous, setIsAnonymous] = useState(true);

  useEffect(() => {
    document.title = "Community | HIVe";
  }, []);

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

       <section className="border-t-[8px] border-[#c8c8c8] bg-[#f6dfdf] px-4 py-10 sm:px-6 lg:px-10 lg:py-14">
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
                From DOH Regional Epidemiology &amp; Surveillance Unit
              </div>

              <div className="mx-auto max-w-[900px] text-center">
                <h3 className="text-[1.05rem] font-extrabold text-[#8b3131] sm:text-[1.25rem] lg:text-[1.4rem]">
                  Age Group and Sex Distribution of HIV/AIDS cases
                </h3>
                <p className="mt-1 text-sm font-medium text-[#9d5656] sm:text-base">
                  January 1, 2021 - November 30, 2025
                </p>

                <div className="mt-6 overflow-hidden rounded-[18px] bg-white px-3 py-4 sm:px-5 sm:py-5">
                  <div className="relative h-[320px] sm:h-[360px]">
                    <div className="absolute inset-x-0 bottom-10 top-2 flex flex-col justify-between text-left text-[11px] text-[#666] sm:text-xs">
                      {[2500, 2000, 1500, 1000, 500, 0].map((tick) => (
                        <div key={tick} className="flex items-center gap-2">
                          <span className="w-9 text-right">{tick.toLocaleString()}</span>
                          <div className="h-px flex-1 bg-[#ececec]" />
                        </div>
                      ))}
                    </div>

                    <div className="absolute inset-x-0 bottom-10 left-12 right-3 flex items-end justify-between gap-2 sm:left-14 sm:gap-3">
                      {graphBars.map((bar) => (
                        <div key={bar.label} className="flex flex-1 flex-col items-center gap-2">
                          <div className="flex h-[250px] w-full items-end justify-center gap-1 sm:h-[285px] sm:gap-2">
                            <div
                              className="w-full max-w-[34px] rounded-t-md bg-[#ae6cf8]"
                              style={{ height: `${Math.max(6, (bar.female / 2400) * 100)}%` }}
                              title={`Female ${bar.label}: ${bar.female}`}
                            />
                            <div
                              className="w-full max-w-[34px] rounded-t-md bg-[#1f8ef1]"
                              style={{ height: `${Math.max(6, (bar.male / 2400) * 100)}%` }}
                              title={`Male ${bar.label}: ${bar.male}`}
                            />
                          </div>
                          <span className="text-[10px] font-medium text-[#5d5d5d] sm:text-xs">
                            {bar.label}
                          </span>
                        </div>
                      ))}
                    </div>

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
                      N=5,347
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>


      <section className="border-t-[8px] border-[#c8c8c8] bg-[#f6dfdf] px-4 py-10 sm:px-6 lg:px-10 lg:py-14">
        <div className="mx-auto max-w-[1600px] rounded-[28px] border-2 border-[#f3a3a3] bg-[#fff9f9] p-5 shadow-[0_10px_24px_rgba(0,0,0,0.08)] sm:p-6 lg:p-8">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.3em] text-[#b23a3a]">
                Community Posting
              </p>
              <h2 className="mt-2 text-2xl font-black text-[#8b3131] sm:text-3xl">
                Where do you want to post?
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#8e6464] sm:text-base">
                This is the first pass of the post composer UI. The layout mirrors the mockup,
                but submission and backend wiring will be added separately.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setIsNewPostOpen(true)}
              className="inline-flex items-center justify-center rounded-full bg-[#cc2c2c] px-6 py-3 text-sm font-extrabold uppercase tracking-wide text-white shadow-[0_8px_18px_rgba(204,44,44,0.3)] transition-transform hover:scale-[1.02] sm:text-base"
            >
              New Post
            </button>
          </div>

          <div className="mt-6 grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
            <div className="rounded-[24px] border-2 border-[#f1b2b2] bg-white p-5 shadow-[0_10px_24px_rgba(0,0,0,0.05)]">
              <div className="flex items-center justify-between gap-4 border-b border-[#f0d1d1] pb-4">
                <div>
                  <h3 className="text-lg font-black text-[#9f2f2f] sm:text-xl">
                    Draft a new post
                  </h3>
                  <p className="text-sm text-[#a37979]">
                    Choose a category and prepare your post before publishing.
                  </p>
                </div>

                <div className="rounded-full bg-[#fbe2e2] px-4 py-2 text-xs font-bold uppercase tracking-[0.24em] text-[#b23a3a]">
                  Preview
                </div>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {postCategories.map((category) => (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setSelectedCategory(category)}
                    className={`rounded-full border px-4 py-3 text-sm font-bold transition-colors ${
                      selectedCategory === category
                        ? "border-[#cc2c2c] bg-[#ffe1e1] text-[#9f2f2f]"
                        : "border-[#f0c3c3] bg-[#fff6f6] text-[#8f6f6f] hover:bg-[#fff0f0]"
                    }`}
                  >
                    {category}
                  </button>
                ))}
              </div>

              <div className="mt-5 rounded-[22px] border-2 border-dashed border-[#efb0b0] bg-[#fffafa] p-5 text-sm text-[#9b7171]">
                This area will later show the selected posting destination and content summary.
              </div>
            </div>

            <div className="rounded-[24px] border-2 border-[#f1b2b2] bg-[#fff7f7] p-5 shadow-[0_10px_24px_rgba(0,0,0,0.05)]">
              <h3 className="text-lg font-black text-[#9f2f2f] sm:text-xl">
                Quick settings
              </h3>

              <div className="mt-5 space-y-4">
                <div>
                  <label className="mb-2 block text-xs font-extrabold uppercase tracking-[0.18em] text-[#b23a3a]">
                    Audience
                  </label>
                  <div className="rounded-[18px] border border-[#e6b8b8] bg-white px-4 py-3 text-sm font-semibold text-[#7b6060]">
                    Community members only
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-xs font-extrabold uppercase tracking-[0.18em] text-[#b23a3a]">
                    Visibility
                  </label>
                  <div className="flex items-center justify-between rounded-[18px] border border-[#e6b8b8] bg-white px-4 py-3">
                    <div>
                      <p className="text-sm font-semibold text-[#7b6060]">Post anonymously</p>
                      <p className="text-xs text-[#a37979]">Your name will be hidden in the final version.</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setIsAnonymous((value) => !value)}
                      className={`relative h-7 w-12 rounded-full transition-colors ${
                        isAnonymous ? "bg-[#cc2c2c]" : "bg-[#d9b4b4]"
                      }`}
                      aria-pressed={isAnonymous}
                      aria-label="Toggle anonymous post"
                    >
                      <span
                        className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                          isAnonymous ? "left-6" : "left-1"
                        }`}
                      />
                    </button>
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-xs font-extrabold uppercase tracking-[0.18em] text-[#b23a3a]">
                    Author name
                  </label>
                  <input
                    type="text"
                    value={isAnonymous ? "Anonymous" : "Your name"}
                    readOnly
                    className="w-full rounded-[18px] border border-[#e6b8b8] bg-white px-4 py-3 text-sm font-semibold text-[#7b6060] outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          {isNewPostOpen && (
            <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/55 px-4 py-6 backdrop-blur-sm">
              <div className="relative w-full max-w-[560px] overflow-hidden rounded-[28px] border-2 border-[#f14d4d] bg-[#fffdfd] px-5 py-6 shadow-[0_24px_60px_rgba(0,0,0,0.25)] sm:px-7 sm:py-7">
                <button
                  type="button"
                  onClick={() => setIsNewPostOpen(false)}
                  aria-label="Close new post modal"
                  className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-[#f14d4d] text-2xl leading-none text-white shadow-md transition-transform hover:scale-105"
                >
                  ×
                </button>

                <div className="text-center">
                  <h3 className="text-3xl font-black uppercase tracking-wide text-[#f12727] sm:text-[2.2rem]">
                    New Post
                  </h3>
                </div>

                <div className="mt-7 space-y-5">
                  <div>
                    <label className="mb-2 block text-sm font-extrabold uppercase tracking-[0.12em] text-[#c34242]">
                      Title
                    </label>
                    <input
                      type="text"
                      className="h-11 w-full rounded-[14px] border-2 border-[#f0a8a8] bg-white px-4 text-sm font-medium text-[#6d5353] outline-none shadow-[0_4px_10px_rgba(0,0,0,0.08)]"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-extrabold uppercase tracking-[0.12em] text-[#c34242]">
                      Content
                    </label>
                    <textarea
                      rows={3}
                      className="w-full rounded-[14px] border-2 border-[#f0a8a8] bg-white px-4 py-3 text-sm font-medium text-[#6d5353] outline-none shadow-[0_4px_10px_rgba(0,0,0,0.08)]"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-extrabold uppercase tracking-[0.12em] text-[#c34242]">
                      Photo / Video
                    </label>
                    <button
                      type="button"
                      className="flex h-12 w-full items-center gap-3 rounded-[14px] border-2 border-dashed border-[#f0a8a8] bg-[#fff7f7] px-4 text-left text-sm font-semibold text-[#8a6a6a]"
                    >
                      <span className="text-lg">🖼️</span>
                      <span>Choose media to attach later</span>
                    </button>
                  </div>

                  <div className="relative">
                    <label className="mb-2 block text-sm font-extrabold uppercase tracking-[0.12em] text-[#c34242]">
                      Category
                    </label>
                    <button
                      type="button"
                      onClick={() => setIsCategoryOpen((value) => !value)}
                      className="flex h-12 w-full items-center justify-between rounded-[14px] border-2 border-[#f0a8a8] bg-[#f7a9a9] px-4 text-sm font-bold text-[#7b3b3b] shadow-[0_8px_16px_rgba(0,0,0,0.14)]"
                    >
                      <span>{selectedCategory === "Category" ? "Select category" : selectedCategory}</span>
                      <span className="text-xl leading-none">▼</span>
                    </button>

                    {isCategoryOpen && (
                      <div className="absolute left-0 right-0 top-[78px] z-10 overflow-hidden rounded-[14px] border border-[#f0a8a8] bg-white shadow-[0_16px_28px_rgba(0,0,0,0.16)]">
                        <div className="grid grid-cols-2 divide-x divide-[#f1d0d0]">
                          <div className="p-3">
                            {["Awareness", "Prevention", "Support"].map((category) => (
                              <button
                                key={category}
                                type="button"
                                onClick={() => {
                                  setSelectedCategory(category);
                                  setIsCategoryOpen(false);
                                }}
                                className="block w-full rounded-lg px-3 py-2 text-left text-sm font-bold text-[#7b3b3b] hover:bg-[#fff0f0]"
                              >
                                {category}
                              </button>
                            ))}
                          </div>
                          <div className="p-3">
                            {["Testing", "General", "Others"].map((category) => (
                              <button
                                key={category}
                                type="button"
                                onClick={() => {
                                  setSelectedCategory(category);
                                  setIsCategoryOpen(false);
                                }}
                                className="block w-full rounded-lg px-3 py-2 text-left text-sm font-bold text-[#7b3b3b] hover:bg-[#fff0f0]"
                              >
                                {category}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between rounded-[18px] bg-[#fff1f1] px-4 py-3">
                    <div>
                      <p className="text-sm font-bold text-[#9f2f2f]">Post Anonymously</p>
                      <p className="text-xs text-[#a37979]">your name won’t be shown</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setIsAnonymous((value) => !value)}
                      className={`relative h-7 w-12 rounded-full transition-colors ${
                        isAnonymous ? "bg-[#f12727]" : "bg-[#d9b4b4]"
                      }`}
                      aria-pressed={isAnonymous}
                      aria-label="Toggle anonymous mode"
                    >
                      <span
                        className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                          isAnonymous ? "left-6" : "left-1"
                        }`}
                      />
                    </button>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-extrabold uppercase tracking-[0.12em] text-[#c34242]">
                      Your Name
                    </label>
                    <input
                      type="text"
                      readOnly
                      value={isAnonymous ? "Anonymous" : "Your name"}
                      className="h-11 w-full rounded-[14px] border-2 border-[#f0a8a8] bg-white px-4 text-sm font-medium text-[#6d5353] outline-none shadow-[0_4px_10px_rgba(0,0,0,0.08)]"
                    />
                  </div>

                  <button
                    type="button"
                    className="mx-auto flex h-11 min-w-[180px] items-center justify-center rounded-[10px] bg-[#f12727] px-6 text-sm font-black uppercase tracking-wide text-white shadow-[0_8px_14px_rgba(0,0,0,0.18)] transition-transform hover:scale-[1.01]"
                  >
                    Public Post
                  </button>
                </div>
              </div>
            </div>
          )}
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

export default Community;
