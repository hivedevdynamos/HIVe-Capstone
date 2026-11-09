import { Link } from "react-router-dom";
import { useEffect } from "react";
import backgroundImage from "../../assets/background.png";
import logoBg from "../../assets/new_logo.png";
import character1 from "../../assets/character1.png";
import appleIcon from "../../assets/apple.png";
import playstoreIcon from "../../assets/playstore.png";
import upperImage from "../../assets/game1.png";
import lowerImage from "../../assets/game4.jpg";
import charImage from "../../assets/char.png";
import fourthSectionBg from "../../assets/4th sec bg.png";
import fourthSectionCharacter from "../../assets/4thsec char.png";
import fifthHive from "../../assets/5th hive.png";
import sixthSectionBg from "../../assets/6th sec bg.png";
import sixthHive from "../../assets/6th hive.png";
import gameplayIcon from "../../assets/3d game.png";
import assessmentIcon from "../../assets/AI assessment.png";
import scenarioIcon from "../../assets/scenario.png";
import playerIcon from "../../assets/player.png";

/*
  HIVe PALETTE
  #481706 dark maroon brown   #5F2609 deep reddish brown
  #B2200F crimson red         #CA571F burnt orange
  #E28D26 amber orange        #EFAD32 golden yellow
  #F7CA60 soft pastel yellow  #EFD8A5 light cream
*/

const stencil = { fontFamily: "Allerta Stencil, sans-serif" };

const features = [
  {
    title: "3D Gameplay",
    text: "Immersive 3D environments with interactive scenarios",
    icon: gameplayIcon,
    alt: "3D Gameplay icon",
    variant: "gold",
  },
  {
    title: "Scenario-Based",
    text: "Real-life scenarios to learn HIV prevention",
    icon: scenarioIcon,
    alt: "Scenario-Based icon",
    variant: "red",
  },
  {
    title: "AI Assessment",
    text: "Behavioral risk assessment powered by artificial intelligence",
    icon: assessmentIcon,
    alt: "AI Assessment icon",
    variant: "red",
  },
  {
    title: "Player",
    text: "Engage in awareness challenges and interact with NPCs to learn more about HIV prevention.",
    icon: playerIcon,
    alt: "Player icon",
    variant: "gold",
  },
];

const featureStyles = {
  gold: {
    card: "bg-gradient-to-br from-[#F7CA60] via-[#EFAD32] to-[#E28D26]",
    iconBox: "bg-[#EFD8A5]",
    title: "text-[#481706]",
    text: "text-[#5F2609]",
  },
  red: {
    card: "bg-gradient-to-br from-[#CA571F] via-[#B2200F] to-[#5F2609]",
    iconBox: "bg-[#EFD8A5]",
    title: "text-white",
    text: "text-[#EFD8A5]",
  },
};

const posts = [
  { tone: "from-[#FFF8E6] to-[#EFD8A5]", accent: "bg-[#CA571F]", label: "Awareness", title: "PrEP Changed My Life", body: "I want to talk about how PrEP has given me peace of mind..." },
  { tone: "from-white to-[#F7CA60]/50", accent: "bg-[#EFAD32]", label: "Prevention", title: "PrEP Changed My Life", body: "I want to talk about how PrEP has given me peace of mind..." },
  { tone: "from-[#FFF8E6] to-[#EFAD32]/40", accent: "bg-[#E28D26]", label: "Prevention", title: "PrEP Changed My Life", body: "I want to talk about how PrEP has given me peace of mind..." },
  { tone: "from-white to-[#EFD8A5]", accent: "bg-[#B2200F]", label: "Awareness", title: "PrEP Changed My Life", body: "I want to talk about how PrEP has given me peace of mind..." },
];

const resources = [
  {
    title: "HIV FACTS",
    body: "Access accurate, easy-to-understand information about HIV, including prevention, transmission, and common myths. Stay informed to make safer and healthier decisions.",
    tone: "from-[#F7CA60] to-[#EFD8A5]",
  },
  {
    title: "SERVICES",
    body: "Explore available health services such as testing, counseling, and support programs. Find the help you need to take action and protect your well-being.",
    tone: "from-[#EFAD32] to-[#F7CA60]",
  },
  {
    title: "TRANSPARENCY",
    body: "View relevant data, reports, and insights related to HIV awareness and public health efforts. Promoting openness to build trust and informed communities.",
    tone: "from-[#E28D26] to-[#EFAD32]",
  },
];

const platformLinks = [
  { to: "/", label: "HOME" },
  { to: "/public-community", label: "COMMUNITY" },
  { to: "/play", label: "PLAY GAME" },
  { to: "/learn", label: "LEARN HIV" },
  { to: "/clinics", label: "CLINIC DIRECTORY" },
];

/* thick gradient divider between sections */
const Divider = () => (
  <div className="h-2.5 w-full bg-gradient-to-r from-[#481706] via-[#B2200F] to-[#EFAD32]" />
);

const StoreButton = ({ icon, alt, small, big }) => (
  <button
    type="button"
    className="flex items-center justify-center gap-4 rounded-2xl border border-[#F7CA60]/30 bg-gradient-to-b from-[#5F2609] to-[#481706] px-8 py-4 text-left text-white shadow-[0_10px_22px_rgba(72,23,6,0.45)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_16px_28px_rgba(72,23,6,0.55)] active:translate-y-0 active:scale-[0.98]"
    style={{ fontFamily: "Poppins, sans-serif" }}
  >
    <img src={icon} alt={alt} className="h-8 w-8 object-contain" />
    <span className="flex flex-col leading-tight">
      <span className="text-[11px] font-medium uppercase tracking-wider text-[#EFD8A5]">{small}</span>
      <span className="text-lg font-semibold">{big}</span>
    </span>
  </button>
);

function PublicHome() {
  useEffect(() => {
    document.title = "Home | HIVe";
  }, []);

  return (
    <div className="w-full overflow-x-hidden bg-[#EFD8A5] text-[#481706]">
      {/* ================= 1st / HERO ================= */}
      <div
        className="relative flex h-screen min-h-[720px] items-center justify-center"
        style={{
          backgroundImage: `url(${backgroundImage})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
        }}
      >
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#F7CA60]/25 via-transparent to-[#EFD8A5]/60" />

        <div className="relative z-10 flex h-full w-full flex-col items-center justify-start lg:flex-row">
          {/* Left Character */}
          <div className="absolute bottom-0 left-0 top-0 hidden flex-1 items-center justify-start lg:flex">
            <img
              src={charImage}
              alt="Character Left"
              className="animate-kid-float-left h-full w-auto object-contain object-left"
            />
          </div>

          {/* Center */}
          <div className="relative z-20 flex flex-1 flex-col items-center justify-start gap-0 px-4 pt-0 text-center">
            <div className="-mt-10">
              <img src={logoBg} alt="HIVe Logo" className="h-80 w-auto max-w-[520px] object-contain" />
            </div>

            <div className="-mt-10 flex flex-col items-center">
              <h2
                className="px-6 text-5xl font-bold text-white md:text-6xl lg:text-7xl"
                style={{
                  ...stencil,
                  WebkitTextStroke: "2px #B2200F",
                  textShadow:
                    "-2px -2px 0 #B2200F, 2px -2px 0 #B2200F, -2px 2px 0 #B2200F, 2px 2px 0 #B2200F, 0 6px 0 #481706",
                  lineHeight: "1.1",
                }}
              >
                CHAIN OF CHOICES
              </h2>
            </div>

            <p className="mt-8 max-w-4xl rounded-2xl border border-[#EFAD32]/50 bg-[#EFD8A5]/80 px-6 py-3 text-xl font-bold leading-relaxed text-[#481706] shadow-md backdrop-blur-sm md:text-2xl">
              HIVe: Chain of Choices is an interactive mobile experience that uses
              behavioral science and AI to help understand HIV related risk patterns
              and promote awareness.
            </p>

            <button
              type="button"
              aria-label="Play trailer"
              className="mt-5 flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#F7CA60] bg-gradient-to-br from-[#CA571F] to-[#B2200F] text-white shadow-[0_8px_16px_rgba(72,23,6,0.4)] transition-transform hover:scale-110"
            >
              <svg className="ml-1 h-6 w-6" fill="currentColor" viewBox="0 0 20 20">
                <path d="M6.3 2.841A1.5 1.5 0 004 4.11V15.89a1.5 1.5 0 002.3 1.269l9.344-5.89a1.5 1.5 0 000-2.538L6.3 2.84z" />
              </svg>
            </button>

            <div className="mt-6 flex flex-col justify-center gap-6 sm:flex-row">
              <StoreButton icon={appleIcon} alt="Apple" small="Download on the" big="App Store" />
              <StoreButton icon={playstoreIcon} alt="Google Play" small="Get it on" big="Google Play" />
            </div>
          </div>

          {/* Right Character */}
          <div className="absolute bottom-0 right-0 top-0 hidden flex-1 items-center justify-end lg:flex">
            <img
              src={character1}
              alt="Character Right"
              className="animate-kid-float-right h-full w-auto object-contain object-right"
            />
          </div>
        </div>

        {/* WELCOME CARD */}
        <div className="absolute -bottom-12 left-1/2 z-30 w-[92%] max-w-[650px] -translate-x-1/2">
          <div
            className="rounded-2xl border-4 border-[#F7CA60] bg-gradient-to-b from-[#EFAD32] via-[#E28D26] to-[#CA571F] px-6 py-5 text-center sm:px-10"
            style={{
              fontFamily: "Inter, Poppins",
              boxShadow: "0 0 0 2px #FFFFFF, 0 12px 24px rgba(72,23,6,0.35)",
            }}
          >
            <h3 className="mb-2 text-3xl font-bold text-white drop-shadow-[0_2px_0_#5F2609]">WELCOME!</h3>
            <p className="text-sm leading-relaxed text-white">
              Step into an interactive experience where you can explore, play, and
              learn important facts about HIV while promoting awareness and
              healthier communities.
            </p>
          </div>
        </div>
      </div>

      <Divider />

      {/* ================= 2nd SECTION ================= */}
      <section className="bg-gradient-to-b from-[#EFD8A5] via-[#F7CA60]/60 to-[#EFAD32]/50 pb-16 pt-24">
        <div className="mx-auto flex max-w-[1600px] flex-col lg:flex-row">
          {/* LEFT */}
          <div className="flex w-full flex-col gap-3 lg:w-[45%]">
            <div className="relative">
              <img src={upperImage} alt="" className="h-[400px] w-full object-cover" />
              <button
                type="button"
                aria-label="Back to top"
                className="absolute bottom-5 right-5 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#F7CA60] to-[#EFAD32] text-3xl text-[#481706] shadow-lg transition-transform hover:scale-110"
              >
                ↑
              </button>
            </div>
            <img src={lowerImage} alt="" className="h-[280px] w-full object-cover" />
          </div>

          {/* RIGHT */}
          <div className="w-full border-l-[8px] border-[#B2200F] bg-gradient-to-b from-white to-[#EFD8A5] px-6 py-8 shadow-[0_10px_30px_rgba(72,23,6,0.2)] sm:px-10 lg:w-[55%]">
            {/* rings */}
            <div className="mb-8 flex justify-between">
              {[...Array(11)].map((_, index) => (
                <div
                  key={index}
                  className="h-7 w-7 rounded-full border-2 border-[#CA571F] bg-gradient-to-b from-[#F7CA60] to-[#EFAD32] shadow-md sm:h-8 sm:w-8"
                />
              ))}
            </div>

            {/* TITLE — logo now sits straight, inline with the text */}
            <div className="text-center">
              <h1 className="flex flex-wrap items-center justify-center gap-x-3 text-5xl font-black text-[#481706] sm:text-6xl">
                <span className="leading-none">What</span>
                <img
                  src={logoBg}
                  alt="HIVe logo"
                  className="inline-block h-[110px] w-auto object-contain sm:h-[130px]"
                />
                <span className="leading-none">is About</span>
              </h1>

              <h2
                className="-mt-1 w-full text-right text-2xl font-extrabold text-white md:text-4xl"
                style={{
                  ...stencil,
                  WebkitTextStroke: "2px #B2200F",
                  textShadow: "0 4px 0 #481706",
                  fontWeight: 900,
                }}
              >
                CHAIN OF CHOICES
              </h2>
            </div>

            <div className="mt-10 space-y-8 text-right text-[20px] font-bold leading-relaxed text-[#5F2609] sm:text-[22px]">
              <p>
                Experience a story-driven HIV awareness game where your choices
                shape outcomes and influence your risk level.
              </p>
              <p>
                Make decisions, interact with characters, and explore real-life
                scenarios in a guided narrative experience.
              </p>
              <p>
                Powered by AI, HIVe adapts to your choices to provide personalized
                behavioral risk insights.
              </p>
            </div>

            <div className="mt-12 flex flex-col items-center justify-center gap-5 sm:flex-row sm:gap-8">
              <button
                type="button"
                className="rounded-full border-2 border-white bg-gradient-to-b from-[#EFAD32] to-[#CA571F] px-12 py-3 font-bold text-white shadow-lg transition duration-300 hover:scale-105"
              >
                PLAY NOW!
              </button>

              <Link
                to="/play"
                className="rounded-full border-2 border-white bg-gradient-to-b from-[#B2200F] to-[#481706] px-10 py-3 font-bold text-white shadow-lg transition duration-300 hover:scale-105"
              >
                LEARN MORE ABOUT THE GAME
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Divider />

      {/* ================= 3rd SECTION ================= */}
      <section className="relative bg-gradient-to-b from-[#EFD8A5] via-[#F7CA60]/70 to-[#EFAD32]/70 py-20 lg:pb-0">
        <div className="mx-auto max-w-[1500px] px-4 sm:px-6 lg:px-10">
          <div className="relative min-h-[560px] rounded-[36px] lg:min-h-[660px]">
            {/* FEATURE CARDS */}
            <div className="relative z-20 grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-x-7 lg:gap-y-8">
              {features.map((f) => {
                const s = featureStyles[f.variant];
                return (
                  <article
                    key={f.title}
                    className={`flex min-h-[148px] items-center gap-4 rounded-[30px] border-[4px] border-white px-5 py-5 shadow-[0_10px_0_rgba(72,23,6,0.4)] transition-transform duration-300 hover:-translate-y-1 ${s.card}`}
                  >
                    <div className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-[18px] border-4 border-white shadow-sm ${s.iconBox}`}>
                      <img src={f.icon} alt={f.alt} className="h-9 w-9 object-contain" />
                    </div>
                    <div className="max-w-[390px]">
                      <h3 className={`text-[1.8rem] font-extrabold leading-none ${s.title}`}>{f.title}</h3>
                      <p className={`mt-2 text-[1rem] font-semibold leading-tight ${s.text}`}>{f.text}</p>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* CHARACTER */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 hidden h-full items-end justify-center lg:flex">
              <div className="relative flex h-full w-[340px] items-end justify-center xl:w-[420px]">
                <div className="absolute inset-x-10 bottom-10 h-40 rounded-full bg-[#F7CA60]/60 blur-3xl" />
                <img
                  src={charImage}
                  alt="Character"
                  className="relative z-10 block h-auto max-h-full w-full object-contain object-bottom drop-shadow-2xl"
                />
              </div>
            </div>

            {/* LABELS */}
            <div className="absolute bottom-40 left-1/2 z-30 flex w-full -translate-x-1/2 flex-wrap justify-center gap-4 px-2 text-center text-[0.85rem] font-semibold text-[#5F2609] lg:bottom-44">
              {["Educational Use", "Privacy Protected", "Anonymized Data"].map((l) => (
                <span
                  key={l}
                  className="rounded-full border border-[#EFAD32] bg-gradient-to-b from-[#FFF8E6] to-[#F7CA60] px-4 py-1 shadow-sm"
                >
                  {l}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      <Divider />

      {/* ================= 4th SECTION ================= */}
      <section
        className="relative overflow-hidden py-14"
        style={{
          backgroundImage: `url(${fourthSectionBg})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-[#481706]/55 via-[#B2200F]/25 to-[#EFAD32]/30" />

        <div className="pointer-events-none absolute inset-y-0 right-0 z-0 hidden items-end justify-end lg:flex lg:w-[60%] xl:w-[70%]">
          <img
            src={fourthSectionCharacter}
            alt="Community character"
            className="h-auto w-[720px] max-w-none object-contain drop-shadow-2xl xl:w-[760px]"
          />
        </div>

        <div className="relative mx-auto flex min-h-[820px] max-w-[1600px] items-center px-4 sm:px-6 lg:px-10">
          <div className="grid w-full grid-cols-1 items-center gap-10 lg:grid-cols-[1.15fr_0.85fr]">
            <div className="relative z-10 pt-4 lg:pt-0">
              <div className="flex flex-col gap-6 lg:ml-8">
                {posts.map((item, index) => (
                  <article
                    key={index}
                    className={`relative w-full max-w-[700px] rounded-[18px] border-2 border-[#481706] bg-gradient-to-br ${item.tone} px-6 py-4 shadow-[0_6px_0_rgba(72,23,6,0.55)] transition-transform duration-300 hover:-translate-y-1`}
                    style={{ marginLeft: index % 2 === 0 ? 0 : 48 }}
                  >
                    <div className={`absolute -left-5 top-1/2 h-10 w-10 -translate-y-1/2 rounded-full border-2 border-[#481706] ${item.accent}`} />
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-[0.72rem] font-bold text-[#CA571F]">
                          <span
                            className={`rounded-full px-3 py-1 text-white ${
                              index % 2 === 0 ? "bg-gradient-to-r from-[#B2200F] to-[#CA571F]" : "bg-gradient-to-r from-[#E28D26] to-[#CA571F]"
                            }`}
                          >
                            {item.label}
                          </span>
                          <span>by: Health Advocate</span>
                        </div>
                        <h3 className="mt-2 text-[1.02rem] font-bold text-[#481706]">{item.title}</h3>
                        <p className="mt-1 max-w-[430px] text-[0.82rem] font-medium leading-tight text-[#5F2609]">
                          {item.body}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-3 pt-1 text-[#5F2609]">
                        <span className="text-[0.8rem]">♡42</span>
                        <span className="text-[0.8rem]">◔12</span>
                      </div>
                    </div>
                    <div className="absolute bottom-[-12px] right-4 text-2xl font-bold text-[#B2200F]">⌂</div>
                  </article>
                ))}
              </div>

              <div className="mt-10 flex justify-center lg:ml-[180px]">
                <button
                  type="button"
                  className="rounded-full border-2 border-[#F7CA60] bg-gradient-to-b from-[#CA571F] via-[#B2200F] to-[#5F2609] px-16 py-4 text-[1.05rem] font-extrabold text-white shadow-[0_8px_0_rgba(72,23,6,0.5)] transition-transform hover:scale-105"
                >
                  JOIN COMMUNITY ▶
                </button>
              </div>
            </div>

            <div className="relative min-h-[720px] lg:hidden" />
          </div>
        </div>
      </section>

      <Divider />

      {/* ================= 5th SECTION ================= */}
      <section className="bg-gradient-to-b from-[#EFD8A5] to-[#F7CA60]/70 py-12">
        <div className="mx-auto max-w-[1500px] px-4 sm:px-6 lg:px-10">
          <div className="rounded-[18px] border-[6px] border-[#EFAD32] bg-gradient-to-b from-white to-[#FFF4D6] px-4 py-5 shadow-[0_10px_0_rgba(72,23,6,0.2)] sm:px-6 lg:px-10 lg:py-8">
            <div className="relative min-h-[120px]">
              <div className="absolute left-0 top-0 flex items-start gap-2">
                <div className="-rotate-12 rounded-[10px] bg-gradient-to-br from-[#CA571F] to-[#B2200F] px-5 py-3 text-white shadow-[0_4px_0_rgba(72,23,6,0.4)]">
                  <span className="text-[1rem] font-extrabold tracking-tight sm:text-[1.15rem]">BEYOND</span>
                </div>
                <img
                  src={fifthHive}
                  alt="Hive slanted word"
                  className="relative -left-4 top-[-18px] w-[170px] -rotate-6 drop-shadow-[0_3px_0_rgba(72,23,6,0.35)] sm:w-[210px]"
                />
              </div>

              <div className="absolute left-1/2 top-7 -translate-x-1/2 text-center">
                <h2 className="whitespace-nowrap bg-gradient-to-r from-[#B2200F] to-[#CA571F] bg-clip-text text-[1.6rem] font-extrabold leading-none text-transparent sm:text-[2.4rem] lg:text-[2.7rem]">
                  CHAIN OF CHOICES
                </h2>
              </div>

              <div className="absolute right-0 top-0 hidden items-center gap-3 pt-1 lg:flex">
                {[...Array(8)].map((_, index) => (
                  <div
                    key={index}
                    className="h-10 w-10 rounded-full border border-[#CA571F] bg-gradient-to-b from-[#F7CA60] to-[#EFAD32] shadow-[0_5px_0_rgba(72,23,6,0.25)]"
                  />
                ))}
              </div>

              <div className="absolute left-1/2 top-[88px] w-full -translate-x-1/2 text-center text-[1.05rem] font-extrabold text-[#481706] sm:text-[1.25rem]">
                -- HIVe connects gameplay with real-world health support --
              </div>
            </div>

            <div className="mt-8 grid gap-5 lg:grid-cols-3 lg:gap-6">
              {resources.map((item) => (
                <article
                  key={item.title}
                  className={`rounded-[10px] border-2 border-[#CA571F]/40 bg-gradient-to-b ${item.tone} px-4 py-6 text-center shadow-[0_4px_0_rgba(72,23,6,0.25)] transition-transform duration-300 hover:-translate-y-1`}
                >
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-[10px] bg-[#481706]/10">
                    <div className="h-7 w-7 rounded-[6px] border-2 border-[#B2200F]" />
                  </div>
                  <div className="mt-4 text-[0.75rem] text-[#5F2609]/70">Navigate to</div>
                  <h3 className="mt-1 text-[1rem] font-extrabold uppercase text-[#481706] sm:text-[1.1rem]">
                    {item.title}
                  </h3>
                  <p className="mx-auto mt-4 max-w-[320px] text-[0.86rem] leading-relaxed text-[#5F2609]">
                    {item.body}
                  </p>
                  <button
                    type="button"
                    className="mt-5 rounded-[10px] bg-gradient-to-b from-[#CA571F] to-[#B2200F] px-8 py-3 text-[1rem] font-extrabold text-white shadow-[0_5px_0_rgba(72,23,6,0.35)] transition-transform hover:scale-105"
                  >
                    EXPLORE ➊
                  </button>
                </article>
              ))}
            </div>

            <div className="mt-6 rounded-[10px] bg-gradient-to-r from-[#EFD8A5] to-[#F7CA60]/60 px-4 py-4 shadow-[0_4px_0_rgba(72,23,6,0.18)] sm:px-5 lg:px-6">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-center gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[6px] bg-gradient-to-br from-[#B2200F] to-[#481706] text-white shadow-sm">
                    <span className="text-lg">▥</span>
                  </div>
                  <div>
                    <h3 className="text-[1.1rem] font-extrabold text-[#481706] sm:text-[1.2rem]">Dashboard Insights</h3>
                    <p className="mt-1 max-w-[680px] text-[0.78rem] leading-relaxed text-[#5F2609] sm:text-[0.86rem]">
                      Aggregated data powers our public dashboard, providing valuable insights for public health
                      awareness, research, and prevention strategies—all while maintaining complete user privacy.
                    </p>
                  </div>
                </div>

                <div className="rounded-[8px] bg-white px-4 py-3 shadow-sm">
                  <div className="space-y-1 text-[0.76rem] font-medium text-[#481706]">
                    {["Risk Distribution", "Behavioral Patterns", "Demographic Trends"].map((t) => (
                      <div key={t} className="flex items-center gap-2">
                        <span className="h-3 w-3 rounded-full bg-gradient-to-br from-[#EFAD32] to-[#CA571F]" />
                        {t}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Divider />

      {/* ================= 6th SECTION ================= */}
      <section
        className="relative overflow-hidden py-8 sm:py-10"
        style={{
          backgroundImage: `url(${sixthSectionBg})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-b from-[#481706]/40 to-[#B2200F]/20" />

        <div className="relative mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10">
          <div className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-[#F7CA60] via-[#EFAD32] to-[#E28D26] px-5 py-7 shadow-[0_8px_0_rgba(72,23,6,0.3)] sm:px-8 sm:py-8 lg:px-10">
            <img
              src={sixthHive}
              alt="HIVE decoration"
              className="pointer-events-none absolute -right-5 -top-5 hidden w-[150px] rotate-12 opacity-25 lg:block"
            />

            <div className="relative z-10 mx-auto max-w-[1050px]">
              <div className="mb-4 flex w-fit items-center gap-2 rounded-full bg-white px-4 py-2 shadow-[0_3px_0_rgba(72,23,6,0.2)]">
                <span className="h-3 w-3 rounded-full bg-[#B2200F]" />
                <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#5F2609]">
                  Community Resources
                </span>
              </div>

              <h2 className="max-w-[750px] text-[2rem] font-extrabold leading-tight text-[#481706] sm:text-[2.6rem] lg:text-[3rem]">
                Learn, Connect, and Stay Supported
              </h2>

              <p className="mt-3 max-w-[760px] text-sm font-semibold leading-relaxed text-[#5F2609] sm:text-base">
                Explore trusted HIV education, health services, and community support tools in one
                place, designed for clarity, confidence, and action.
              </p>

              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  type="button"
                  className="rounded-full bg-gradient-to-b from-[#CA571F] to-[#B2200F] px-6 py-3 text-sm font-extrabold text-white shadow-[0_4px_0_rgba(72,23,6,0.35)] transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_6px_0_rgba(72,23,6,0.35)] active:translate-y-0"
                >
                  Explore Support
                </button>
                <button
                  type="button"
                  className="rounded-full border-2 border-[#481706] bg-white px-6 py-3 text-sm font-extrabold text-[#481706] shadow-[0_4px_0_rgba(72,23,6,0.2)] transition-all duration-200 hover:-translate-y-1 hover:bg-[#481706] hover:text-white active:translate-y-0"
                >
                  View Services
                </button>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {[
                  { value: "24/7", label: "Access" },
                  { value: "100%", label: "Privacy Focused" },
                  { value: "Local", label: "Support" },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center gap-4 rounded-[16px] border-2 border-white/80 bg-gradient-to-br from-white to-[#EFD8A5] px-4 py-3 shadow-[0_4px_0_rgba(72,23,6,0.15)] transition-transform duration-200 hover:-translate-y-1"
                  >
                    <div className="text-[1.6rem] font-extrabold leading-none text-[#B2200F]">{item.value}</div>
                    <div className="text-xs font-bold uppercase tracking-[0.08em] text-[#5F2609]">{item.label}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= FOOTER ================= */}
      <footer className="w-full bg-gradient-to-b from-[#481706] to-[#2e0d03] text-[#EFD8A5]">
        <div className="mx-auto w-full max-w-[1600px] px-6 py-12 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-4">
            <div className="space-y-6">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-[18px] bg-white shadow-sm">
                  <img src={logoBg} alt="HIVe" className="h-8 w-8 object-contain" />
                </div>
                <span className="font-extrabold text-[#F7CA60]">HIVe</span>
              </div>

              <p className="max-w-[320px] text-[0.9rem] leading-relaxed text-[#EFD8A5]/80">
                An HIV awareness and behavioral analytics platform powered by a mobile game and AI
                promoting education without stigma.
              </p>

              <div>
                <label className="mb-2 block text-sm font-semibold text-[#EFAD32]">Send your feedback here</label>
                <div className="flex items-center gap-3">
                  <input
                    placeholder="feedback modal"
                    className="w-full rounded-full border border-transparent bg-[#5F2609] px-4 py-3 text-sm text-[#EFD8A5] placeholder:text-[#EFD8A5]/50 focus:border-[#EFAD32] focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label="Send feedback"
                    className="h-10 w-10 shrink-0 rounded-full bg-gradient-to-br from-[#CA571F] to-[#B2200F] shadow-md transition-transform hover:scale-110"
                  />
                </div>
              </div>
            </div>

            <div className="lg:col-span-3">
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
                <div>
                  <h4 className="mb-3 text-sm font-extrabold text-[#F7CA60]">Platform</h4>
                  <ul className="space-y-2 text-[0.95rem] text-[#EFD8A5]/70">
                    {platformLinks.map((l) => (
                      <li key={l.to}>
                        <Link to={l.to} className="transition-colors hover:text-[#F7CA60] hover:underline">
                          {l.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 className="mb-3 text-sm font-extrabold text-[#F7CA60]">Resources</h4>
                  <ul className="space-y-2 text-[0.95rem] text-[#EFD8A5]/60">
                    <li>FAQ</li>
                    <li>Data Transparency</li>
                    <li>Accessibility</li>
                  </ul>
                </div>

                <div>
                  <h4 className="mb-3 text-sm font-extrabold text-[#F7CA60]">Legal</h4>
                  <ul className="space-y-2 text-[0.95rem] text-[#EFD8A5]/60">
                    <li>Privacy Policy</li>
                    <li>Terms of Service</li>
                    <li>Contact</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-[#5F2609] bg-[#240a02] py-4">
          <div className="mx-auto w-full max-w-[1600px] px-6 text-sm text-[#EFD8A5]/60 sm:px-8 lg:px-12">
            © 2026 HIVe. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}

export default PublicHome;
