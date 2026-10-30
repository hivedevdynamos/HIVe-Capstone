import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import learnBg from "../../assets/learn-bg.png";
import learnVirus from "../../assets/learn-virus.png";
import char from "../../assets/char.png";
import logoBg from "../../assets/logo-x bg.png";

const RED = "#C72720";
const RED_DARK = "#A31F19";

const topics = [
  { label: "What is HIV?", id: "what-is-hiv" },
  { label: "How it spreads", id: "how-it-spreads" },
  { label: "Prevention", id: "prevention" },
  { label: "Testing", id: "testing" },
  { label: "Living with HIV", id: "living-with-hiv" },
  { label: "Myth Busters", id: "myth-busters" },
  { label: "Find a clinic", id: "find-a-clinic" },
];

const heroPills = ["FAQ", "HIV Information", "Based on WHO guidelines"];

const virusDecorations = [
  { top: "8%", left: "14%", size: "3.5rem", rotate: "-8deg", opacity: 0.85 },
  { top: "22%", left: "3%", size: "2.75rem", rotate: "12deg", opacity: 0.7 },
  { top: "58%", left: "5%", size: "4rem", rotate: "-4deg", opacity: 0.9 },
  { top: "14%", right: "18%", size: "3rem", rotate: "10deg", opacity: 0.75 },
  { top: "42%", right: "6%", size: "3.75rem", rotate: "-14deg", opacity: 0.55 },
];

const preventionMethods = [
  {
    title: "Use Condoms",
    description: "Consistent and correct condom use is highly effective.",
    icon: <path d="M12 3c-3 2-7 3-7 8a7 7 0 0014 0c0-5-4-6-7-8z" />,
  },
  {
    title: "Take PrEp",
    description:
      "Pre-Exposure Prophylaxis reduces risk by up to 99% when taken correctly.",
    icon: (
      <>
        <circle cx="12" cy="12" r="8" />
        <path d="M12 8v4l3 2" />
      </>
    ),
  },
  {
    title: "Get tested regularly",
    description: "Know your status. Regular testing is key to early detection.",
    icon: (
      <>
        <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2" />
        <rect x="9" y="3" width="6" height="4" rx="1" />
        <path d="M9 13l2 2 4-4" />
      </>
    ),
  },
];

const testingOptions = [
  {
    title: "Rapid Test",
    description: "Results in 20-30 minutes at a clinic or testing center.",
  },
  {
    title: "Home Testing Kit",
    description:
      "Private and easy. Follow instructions and consult a doctor if positive.",
  },
  {
    title: "Lab Test",
    description:
      "Most accurate. Results in a few days from a government or private lab.",
  },
];

const mythFacts = [
  {
    myth: "You can tell if someone has HIV by looking at them.",
    fact: "You cannot tell. Get tested.",
  },
  {
    myth: "HIV is a death sentence.",
    fact: "With ART, people live full, healthy lives.",
  },
  {
    myth: "HIV spreads through mosquito bites.",
    fact: "HIV is not transmitted by insects.",
  },
];

const dohUpdates = [
  {
    title: "Updated HIV Treatment Guidelines 2025",
    subtitle: "Department of Health — Philippines",
    date: "Jan 2025",
  },
  {
    title: "PrEP Availability at Community Health Centers",
    subtitle: "Department of Health — Philippines",
    date: "Mar 2025",
  },
];

const sources = [
  {
    label: "World Health Organization (WHO) HIV Fact Sheet",
    href: "https://www.who.int/news-room/fact-sheets/detail/hiv-aids",
  },
  { label: "https://doh.gov.ph/", href: "https://doh.gov.ph/" },
];

function LinkIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4 shrink-0"
    >
      <path d="M10 13a5 5 0 007.07 0l1.93-1.93a5 5 0 00-7.07-7.07L10.5 5.5" />
      <path d="M14 11a5 5 0 00-7.07 0L5 12.93a5 5 0 007.07 7.07L13.5 18.5" />
    </svg>
  );
}

function SectionHeader({ children, id }) {
  return (
    <div id={id} className="mb-4 flex scroll-mt-6 items-center gap-2">
      <span
        className="h-5 w-1.5 rounded-full"
        style={{ backgroundColor: RED }}
      />
      <h2 className="text-base font-semibold text-[#2B1E1E] sm:text-lg">
        {children}
      </h2>
    </div>
  );
}

function WhatIsHIVSection() {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#F3D9D6] bg-white p-6 sm:p-8">
      <span
        className="absolute inset-x-0 top-0 h-1.5"
        style={{
          background: `linear-gradient(90deg, ${RED_DARK}, ${RED})`,
        }}
      />

      <p className="text-sm leading-relaxed text-[#3B2C2C] sm:text-base">
        <span className="font-bold underline decoration-2 underline-offset-2">
          HIV (Human Immunodeficiency Virus)
        </span>{" "}
        is a virus that attacks the body's immune system, specifically the CD4
        cells (white blood cells) that help fight infections.
      </p>

      <p className="mt-4 text-sm leading-relaxed text-[#3B2C2C] sm:text-base">
        If <span className="font-semibold">untreated</span>, HIV can progress to
        AIDS (Acquired Immunodeficiency Syndrome), the most advanced stage of
        the disease. However, with proper treatment, people with HIV can live
        long, healthy lives.
      </p>

      <div className="mt-6 flex items-center gap-3 rounded-full bg-[#FBE6E5] px-5 py-3">
        <span
          className="h-6 w-1.5 shrink-0 rounded-full"
          style={{ backgroundColor: RED }}
        />
        <p className="text-sm font-medium" style={{ color: RED }}>
          HIV ≠ AIDS. HIV is the virus. AIDS is the late stage of untreated HIV
          infection.
        </p>
      </div>
    </div>
  );
}

function HowItSpreadsSection() {
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <div className="rounded-2xl border border-[#F3D9D6] bg-white p-6">
        <h3 className="mb-3 text-sm font-semibold" style={{ color: RED }}>
          HIV IS spread through:
        </h3>

        <ul className="space-y-2 text-sm text-[#3B2C2C]">
          {[
            "Unprotected sexual contact with an infected person",
            "Sharing contaminated needles or syringes",
            "Mother to child during pregnancy, childbirth, or breastfeeding",
            "Blood transfusions with infected blood",
          ].map((item) => (
            <li key={item} className="flex gap-2">
              <span
                className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                style={{ backgroundColor: RED }}
              />
              {item}
            </li>
          ))}
        </ul>
      </div>

      <div className="rounded-2xl border border-[#F3D9D6] bg-white p-6">
        <h3 className="mb-3 text-sm font-semibold text-[#2E7D32]">
          HIV IS NOT spread through:
        </h3>

        <ul className="space-y-2 text-sm text-[#3B2C2C]">
          {[
            "Hugging, shaking hands, or casual contact",
            "Sharing food or utensils",
            "Mosquito or insect bites",
            "Saliva, tears, or sweat",
            "Using the same toilet",
          ].map((item) => (
            <li key={item} className="flex gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#2E7D32]" />
              {item}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function PreventionSection() {
  return (
    <div className="grid gap-5 sm:grid-cols-3">
      {preventionMethods.map((method) => (
        <div
          key={method.title}
          className="rounded-2xl border border-[#F3D9D6] bg-white p-6 text-center"
        >
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FBE6E5]">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke={RED}
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-7 w-7"
            >
              {method.icon}
            </svg>
          </div>

          <h3 className="mb-1.5 text-sm font-semibold text-[#2B1E1E]">
            {method.title}
          </h3>

          <p className="text-xs text-[#6B5B5B] sm:text-sm">
            {method.description}
          </p>
        </div>
      ))}
    </div>
  );
}

function TestingSection() {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#F3D9D6] bg-white p-6 sm:p-8">
      <span
        className="absolute inset-x-0 top-0 h-1.5"
        style={{
          background: `linear-gradient(90deg, ${RED_DARK}, ${RED})`,
        }}
      />

      <p className="text-sm font-semibold leading-relaxed text-[#2B1E1E] sm:text-base">
        Knowing your HIV status is the first step to protecting yourself and
        others. Testing is confidential, accessible, and often free.
      </p>

      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        {testingOptions.map((option) => (
          <div key={option.title} className="rounded-xl bg-[#FBE6E5] p-4">
            <h4 className="mb-1.5 text-sm font-semibold" style={{ color: RED }}>
              {option.title}
            </h4>

            <p className="text-xs leading-relaxed text-[#3B2C2C] sm:text-sm">
              {option.description}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

function LivingWithHIVSection() {
  return (
    <div className="rounded-2xl border border-[#F3D9D6] bg-white p-6 sm:p-8">
      <p className="text-sm leading-relaxed text-[#2B1E1E] sm:text-base">
        With antiretroviral therapy (ART), people living with HIV can live long
        and healthy lives and reduce the risk of transmitting the virus to
        others. Early detection and consistent treatment are key.
      </p>

      <div className="mt-5 rounded-xl border-l-4 border-[#2E7D32] bg-[#E8F5E9] px-5 py-4">
        <p className="text-sm font-medium leading-relaxed text-[#2E7D32]">
          Undetectable = Untransmittable (U=U): People on effective ART with an
          undetectable viral load cannot sexually transmit HIV.
        </p>
      </div>
    </div>
  );
}

function MythBustersSection() {
  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 sm:p-8">
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-400 text-white">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            className="h-3.5 w-3.5"
          >
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </span>

        <h2 className="text-base font-semibold text-[#2B1E1E] sm:text-lg">
          Myth busters
        </h2>

        <span className="rounded-full bg-amber-200 px-3 py-1 text-xs font-semibold text-amber-800">
          Playful picks
        </span>
      </div>

      <div className="grid gap-5 sm:grid-cols-3">
        {mythFacts.map((item) => (
          <div
            key={item.myth}
            className="rounded-xl border border-amber-100 bg-white p-5"
          >
            <p className="text-xs font-bold" style={{ color: RED }}>
              Myth
            </p>

            <p className="mt-1 text-sm italic text-[#3B2C2C]">
              &ldquo;{item.myth}&rdquo;
            </p>

            <p className="mt-4 text-sm font-semibold text-[#2E7D32]">
              Fact: <span className="font-normal">{item.fact}</span>
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

function FindClinicSection() {
  return (
    <div className="flex flex-col items-start gap-4 rounded-2xl border border-[#F3D9D6] bg-white p-6 sm:p-8">
      <p className="text-sm leading-relaxed text-[#3B2C2C] sm:text-base">
        Ready to get tested or talk to someone about HIV? Find a clinic near
        you through our Clinic Directory for testing, counseling, and treatment
        services.
      </p>

      <Link
        to="/clinics"
        className="rounded-full px-6 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
        style={{ backgroundColor: RED }}
      >
        Go to Clinic Directory
      </Link>
    </div>
  );
}

function UpdatesFromDOHSection() {
  return (
    <div className="rounded-2xl border border-[#EAE6DD] bg-[#F7F5EF] p-5 sm:p-6">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: RED }} />
          <h2 className="text-sm font-semibold text-[#2B1E1E] sm:text-base">
            Updates from DOH
          </h2>
        </div>

        <a
          href="https://doh.gov.ph/"
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-1 text-sm font-medium"
          style={{ color: RED }}
        >
          See all
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-4 w-4"
          >
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </a>
      </div>

      <div className="flex flex-col gap-3">
        {dohUpdates.map((update) => (
          <div
            key={update.title}
            className="flex flex-col justify-between gap-1 rounded-xl bg-white px-4 py-3 sm:flex-row sm:items-center"
          >
            <div>
              <p className="text-sm font-semibold text-[#2B1E1E]">
                {update.title}
              </p>
              <p className="text-xs text-[#7A6F6F]">{update.subtitle}</p>
            </div>

            <span className="text-xs text-[#9A9090]">{update.date}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function PlayAndLearnSection() {
  return (
    <div className="flex flex-col items-start gap-6 rounded-2xl bg-[#1A1626] p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
      <div className="flex flex-col items-start gap-3">
        <span className="rounded-full bg-amber-400 px-3 py-1 text-xs font-semibold text-[#1A1626]">
          Play &amp; learn
        </span>

        <h2 className="text-lg font-bold text-white sm:text-xl">
          Put your knowledge to the test
        </h2>

        <p className="max-w-lg text-sm text-white/70">
          Make choices in HIVe: Chain of Choices and see how your decisions
          shape your story — and your health.
        </p>

        <div className="flex flex-wrap gap-3 pt-1">
          <button
            type="button"
            className="rounded-full px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
            style={{ backgroundColor: RED }}
          >
            Download the game
          </button>

          <button
            type="button"
            className="rounded-full border border-white/30 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
          >
            Learn more
          </button>
        </div>
      </div>

      <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-[#3A1420]">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="#F4B400"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-9 w-9"
        >
          <rect x="3" y="8" width="18" height="9" rx="4" />
          <path d="M7.5 12h3M9 10.5v3" />
          <circle cx="15.5" cy="11.5" r="0.8" fill="#F4B400" />
          <circle cx="17.5" cy="13.5" r="0.8" fill="#F4B400" />
        </svg>
      </div>
    </div>
  );
}

function SourcesSection() {
  return (
    <div>
      <h2 className="mb-4 text-sm font-bold tracking-wide text-[#2B1E1E]">
        SOURCES
      </h2>

      <div className="grid gap-3 sm:grid-cols-2">
        {sources.map((source) => (
          <a
            key={source.href}
            href={source.href}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-w-0 items-center gap-2 rounded-full px-5 py-3 text-sm font-medium text-white underline decoration-white/60 underline-offset-2 transition hover:opacity-90"
            style={{ backgroundColor: RED }}
          >
            <LinkIcon />
            <span className="truncate">{source.label}</span>
          </a>
        ))}
      </div>
    </div>
  );
}

function CommunityLearnHIV() {
  const [activeTopic, setActiveTopic] = useState("what-is-hiv");

  useEffect(() => {
    document.title = "Learn HIV | HIVe";
  }, []);

  const handleTopicClick = (id) => {
    setActiveTopic(id);
    document.getElementById(id)?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  return (
    <div className="m-0 flex min-h-screen w-full flex-col bg-[#FDF1EF] p-0 font-['Poppins',_sans-serif]">
      {/* MAIN PAGE CONTENT */}
      <main className="m-0 w-full flex-1 px-4 py-8 sm:px-8 sm:py-10 lg:px-12">
        <div className="mx-auto w-full max-w-7xl">
          {/* HERO BANNER */}
          <section
            className="relative overflow-hidden rounded-[2rem] px-6 py-10 sm:px-10 sm:py-14 lg:px-14 lg:py-16"
            style={{
              backgroundImage: `linear-gradient(135deg, #7A1620 0%, ${RED_DARK} 35%, ${RED} 65%, #D9584F 100%), url(${learnBg})`,
              backgroundBlendMode: "multiply",
              backgroundSize: "cover",
              backgroundPosition: "center",
            }}
          >
            {virusDecorations.map((v, i) => (
              <img
                key={i}
                src={learnVirus}
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute hidden select-none drop-shadow-lg sm:block"
                style={{
                  top: v.top,
                  left: v.left,
                  right: v.right,
                  width: v.size,
                  height: v.size,
                  transform: `rotate(${v.rotate})`,
                  opacity: v.opacity,
                }}
              />
            ))}

            <div className="relative z-10 flex flex-col items-center gap-6 text-center lg:flex-row lg:items-center lg:justify-between lg:text-left">
              <div className="flex max-w-2xl flex-col items-center gap-5 lg:items-start">
                <span className="rounded-full bg-white/15 px-5 py-2 text-sm font-medium text-white ring-1 ring-white/30 backdrop-blur-sm">
                  HIV Information
                </span>

                <h1 className="text-3xl font-extrabold leading-tight text-white sm:text-4xl md:text-5xl">
                  Know the facts. Make informed choices
                </h1>

                <p className="max-w-xl text-sm text-white/85 sm:text-base">
                  Accurate, evidence-based HIV information from the Department
                  of Health. Updated regularly to keep you safe and informed.
                </p>

                <div className="flex flex-wrap justify-center gap-3 pt-2 lg:justify-start">
                  {heroPills.map((pill) => (
                    <button
                      key={pill}
                      type="button"
                      className="rounded-full border border-white/70 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-white/15"
                    >
                      {pill}
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative shrink-0">
                <img
                  src={char}
                  alt="Illustrated mascot making a heart shape with both arms"
                  className="w-44 select-none sm:w-56 lg:w-64"
                />
              </div>
            </div>
          </section>

          {/* TOPIC NAVIGATION */}
          <nav className="mt-6 flex flex-wrap justify-center gap-3 sm:justify-start">
            {topics.map((topic) => {
              const isActive = topic.id === activeTopic;

              return (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => handleTopicClick(topic.id)}
                  aria-pressed={isActive}
                  className="rounded-full px-5 py-2.5 text-sm font-medium transition"
                  style={
                    isActive
                      ? {
                          backgroundColor: RED,
                          color: "#fff",
                          fontWeight: 600,
                          boxShadow: "0 1px 2px rgba(0,0,0,0.08)",
                        }
                      : {
                          backgroundColor: "#fff",
                          color: "#3B2C2C",
                          border: "1px solid #E8C9C6",
                        }
                  }
                >
                  {topic.label}
                </button>
              );
            })}
          </nav>

          {/* LEARNING SECTIONS */}
          <div className="mt-8 flex flex-col gap-10">
            <div>
              <SectionHeader id="what-is-hiv">What is HIV?</SectionHeader>
              <WhatIsHIVSection />
            </div>

            <div>
              <SectionHeader id="how-it-spreads">How HIV Spreads?</SectionHeader>
              <HowItSpreadsSection />
            </div>

            <div>
              <SectionHeader id="prevention">Prevention Methods</SectionHeader>
              <PreventionSection />
            </div>

            <div>
              <SectionHeader id="testing">Testing Information</SectionHeader>
              <TestingSection />
            </div>

            <div>
              <SectionHeader id="living-with-hiv">Living with HIV</SectionHeader>
              <LivingWithHIVSection />
            </div>

            <div id="myth-busters" className="scroll-mt-6">
              <MythBustersSection />
            </div>

            <div>
              <SectionHeader id="find-a-clinic">Find a Clinic</SectionHeader>
              <FindClinicSection />
            </div>

            <UpdatesFromDOHSection />
            <PlayAndLearnSection />
            <SourcesSection />

            <p className="pb-2 text-center text-xs font-medium" style={{ color: RED }}>
              2026 HIVe: Crossroads — Gamified HIV Education Platform
            </p>
          </div>
        </div>
      </main>

      {/* FOOTER: FULL WIDTH, FLUSH TO BOTH SIDES AND BOTTOM */}
      <footer className="m-0 mt-auto w-full shrink-0 bg-[#0f0f0f] p-0 text-[#d9d9d9]">
        <div className="m-0 grid w-full grid-cols-1 gap-10 px-5 py-10 sm:px-8 lg:grid-cols-4 lg:gap-12 lg:px-12 lg:py-12">
          {/* BRAND */}
          <div className="min-w-0 space-y-6">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-[18px] bg-white shadow-sm">
                <img
                  src={logoBg}
                  alt="HIVe"
                  className="h-8 w-8 object-contain"
                />
              </div>
              <span className="font-extrabold text-white">HIVe</span>
            </div>

            <p className="max-w-[320px] text-[0.9rem] leading-relaxed text-[#cfcfcf]">
              An HIV awareness and behavioral analytics platform powered by a
              mobile game and AI promoting education without stigma.
            </p>

            <div>
              <label
                htmlFor="footer-feedback"
                className="mb-2 block text-sm font-semibold text-[#bfbfbf]"
              >
                Send your feedback here
              </label>

              <div className="flex items-center gap-3">
                <input
                  id="footer-feedback"
                  placeholder="Share your feedback"
                  className="w-full min-w-0 rounded-full bg-[#222] px-4 py-3 text-sm text-[#ddd] placeholder:text-[#8a8a8a] focus:outline-none focus:ring-2 focus:ring-[#8a1b1b]"
                />

                <button
                  type="button"
                  aria-label="Send feedback"
                  className="h-10 w-10 shrink-0 rounded-full bg-[#8a1b1b] shadow-md transition hover:bg-[#a92323]"
                />
              </div>
            </div>
          </div>

          {/* FOOTER LINKS */}
          <div className="lg:col-span-3">
            <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">
              <div>
                <h4 className="mb-3 text-sm font-extrabold text-white">
                  Platform
                </h4>

                <ul className="space-y-2 text-[0.95rem] text-[#9f9f9f]">
                  <li>
                    <Link to="/" className="transition-colors hover:text-white hover:underline">
                      HOME
                    </Link>
                  </li>
                  <li>
                    <Link to="/public-community" className="transition-colors hover:text-white hover:underline">
                      COMMUNITY
                    </Link>
                  </li>
                  <li>
                    <Link to="/play" className="transition-colors hover:text-white hover:underline">
                      PLAY GAME
                    </Link>
                  </li>
                  <li>
                    <Link to="/learn" className="transition-colors hover:text-white hover:underline">
                      LEARN HIV
                    </Link>
                  </li>
                  <li>
                    <Link to="/clinics" className="transition-colors hover:text-white hover:underline">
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

        {/* COPYRIGHT: EDGE-TO-EDGE STRIP */}
        <div className="m-0 w-full border-t border-[#232323] bg-[#0b0b0b] px-5 py-4 text-sm text-[#7f7f7f] sm:px-8 lg:px-12">
          <p className="m-0">© 2026 HIVe. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}

export default CommunityLearnHIV;