import { Link } from "react-router-dom";
import { useEffect } from "react";
import backgroundImage from "../../assets/background.png";
import logoBg from "../../assets/new_logo.png";
import character1 from "../../assets/character1.png";
import appleIcon from "../../assets/apple.png";
import playstoreIcon from "../../assets/playstore.png";
import upperImage from "../../assets/upper.png";
import lowerImage from "../../assets/lower.png";
import charImage from "../../assets/char.png";
import fourthSectionBg from "../../assets/4th sec bg.png";
import fourthSectionCharacter from "../../assets/4thsec char.png";
import fifthHive from "../../assets/5th hive.png";
import sixthSectionBg from "../../assets/6th sec bg.png";
import sixthSectionCharacter from "../../assets/6th sec char.png";
import sixthHive from "../../assets/6th hive.png";
import gameplayIcon from "../../assets/3d game.png";
import assessmentIcon from "../../assets/AI assessment.png";
import scenarioIcon from "../../assets/scenario.png";
import playerIcon from "../../assets/player.png";


function PublicHome() {
  useEffect(() => {
    document.title = "Home | HIVe";
  }, []);

  return (
    <div className="w-full -mt-0">

      {/* 1st / HERO SECTION */}
      <div
        className="relative h-screen flex items-center justify-center px-0 py-0"
        style={{
          backgroundImage: `url(${backgroundImage})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
        }}
      >
        {/* Background decorative elements */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none"></div>

        {/* Content */}
        <div className="relative z-10 w-full h-full flex flex-col lg:flex-row items-center justify-start">

          {/* Left Character */}
          <div className="absolute left-0 top-0 bottom-0 flex flex-1 items-center justify-start lg:flex hidden">
            <img
              src={charImage}
              alt="Character Left"
              className="h-full w-auto object-contain object-left animate-kid-float-left"
            />
          </div>

          {/* Center */}
          <div className="relative z-20 flex-1 flex flex-col items-center justify-start text-center gap-0 px-4 pt-0">

            {/* Logo */}
            <div className="-mt-20">
              <img
                src={logoBg}
                alt="HIVe Logo"
                className="h-80 w-150 object-contain"
              />
            </div>

            {/* Title */}
            <div className="flex flex-col items-center -mt-10">
              <h2
                className="text-6xl md:text-6xl lg:text-7xl font-bold text-white px-6"
                style={{
                  fontFamily: "Allerta Stencil, sans-serif",
                  WebkitTextStroke: "2px #8A1B1B",
                  textShadow:
                    "-2px -2px 0 #8A1B1B, 2px -2px 0 #8A1B1B, -2px 2px 0 #8A1B1B, 2px 2px 0 #8A1B1B, 0 -2px 0 #8A1B1B, 0 2px 0 #8A1B1B, -2px 0 0 #8A1B1B, 2px 0 0 #8A1B1B",
                  lineHeight: "1.1",
                }}
              >
                CHAIN OF CHOICES
              </h2>
            </div>

            {/* Description */}
            <p
              className="text-xl md:text-2xl text-black max-w-4xl leading-relaxed font-bold mt-8"
              style={{ WebkitTextStroke: "0.3px #FFFFFF" }}
            >
              HIVe: Chain of Choices is an interactive mobile experience that
              uses behavioral science and AI to help understand HIV related risk
              patterns and promote awareness.
            </p>

            {/* Play Button */}
            <button className="mb-4 w-12 h-12 rounded-full bg-red-500 hover:bg-red-600 transition-colors flex items-center justify-center text-white shadow-lg">
              <svg className="w-6 h-6 ml-1" fill="currentColor" viewBox="0 0 20 20">
                <path d="M6.3 2.841A1.5 1.5 0 004 4.11V15.89a1.5 1.5 0 002.3 1.269l9.344-5.89a1.5 1.5 0 000-2.538L6.3 2.84z" />
              </svg>
            </button>

                        {/* Download Buttons */}
            <div className="relative top-1 flex flex-col sm:flex-row gap-6 justify-center mt-6">
              <button
                className="flex items-center justify-center gap-4 px-8 py-4 bg-black text-white rounded-2xl hover:bg-gray-900 transition-colors shadow-lg"
                style={{ fontFamily: "Poppins, sans-serif" }}
              >
                <img src={appleIcon} alt="Apple" className="w-8 h-8" />
                <span className="text-lg font-semibold">
                  Download on the App Store
                </span>
              </button>

              <button
                className="flex items-center justify-center gap-4 px-8 py-4 bg-black text-white rounded-2xl hover:bg-gray-900 transition-colors shadow-lg"
                style={{ fontFamily: "Poppins, sans-serif" }}
              >
                <img src={playstoreIcon} alt="Google Play" className="w-8 h-8" />
                <span className="text-lg font-semibold">
                  GET IT ON Google Play
                </span>
              </button>
            </div>
          </div>

          {/* Right Character */}
          <div className="absolute right-0 top-0 bottom-0 hidden flex-1 items-center justify-end lg:flex">
            <img
              src={character1}
              alt="Character Right"
              className="h-full w-auto object-contain object-right animate-kid-float-right"
            />
          </div>
        </div>

        {/* WELCOME CARD */}
        <div className="absolute -bottom-12 left-1/2 z-30 -translate-x-1/2">
          <div
            className="w-[650px] rounded-2xl border-4 border-[#D28B00] px-10 py-5 text-center shadow-2xl"
            style={{
              background: "linear-gradient(to bottom, #F19E14)",
              fontFamily: "Inter, Poppins",
              boxShadow: "0 0 0 2px #FFFFFF, 0 10px 20px rgba(0,0,0,0.25)",
            }}
          >
            <h3 className="mb-2 text-3xl font-bold text-white">
              WELCOME!
            </h3>

            <p className="text-sm leading-relaxed text-white">
              Step into an interactive experience where you can explore, play,
              and learn important facts about HIV while promoting awareness and
              healthier communities.
            </p>
          </div>
        </div>
      </div>

      {/* SECOND SECTION */}
      <section className="bg-[#f5d6d6] py-18 border-t-[3px] border-[#c8c8c8]">
        <div className="max-w-[1600px] mx-auto flex flex-col lg:flex-row">

          {/* LEFT SIDE */}
          <div className="w-full lg:w-[45%] flex flex-col gap-3">

            {/* Upper Image */}
            <div className="relative">
              <img
                src={upperImage} // import your png
                alt=""
                className="w-full h-[400px] object-cover"
              />

              <button
                className="absolute bottom-5 right-5 bg-white rounded-full w-14 h-14 shadow-lg flex items-center justify-center text-3xl"
              >
                ↑
              </button>
            </div>

            {/* Lower Image */}
            <div>
              <img
                src={lowerImage} // import your png
                alt=""
                className="w-full h-[280px] object-cover"
              />
            </div>
          </div>

          {/* RIGHT SIDE */}
          <div className="w-full lg:w-[55%] bg-[#f4f4f4] border-l-[8px] border-[#c8c8c8] px-10 py-6">

            {/* Circles */}
            <div className="flex justify-between mb-8">
              {[...Array(11)].map((_, index) => (
                <div
                  key={index}
                  className="w-8 h-8 rounded-full bg-[#e8b9b9] border-2 border-[#696969] shadow-md"
                />
              ))}
            </div>

            {/* Title */}
            <div className="text-center">
              <h1 className="flex items-center justify-center gap-0 text-6xl font-black">
                <span className="leading-none">What</span>
                <img
                  src={logoBg}
                  alt="HIVe logo"
                  className="inline-block"
                  style={{ height: '140px', transform: 'rotate(-15deg)', objectFit: 'contain', marginTop: '-15px' }}
                />
                <span className="leading-none">is About</span>
              </h1>

              <h2
                className="w-full text-right text-white text-2xl md:text-4xl font-extrabold -mt-1"
                style={{
                  fontFamily: "Allerta Stencil, sans-serif",
                  WebkitTextStroke: "2px #8A1B1B",
                  fontWeight: 900,
                }}
              >
                CHAIN OF CHOICES
              </h2>
            </div>

            {/* Paragraphs */}
            <div className="mt-10 text-right font-bold text-[22px] leading-relaxed space-y-8">
              <p>
                Experience a story-driven HIV awareness game where your 
                choices shape outcomes and influence your risk level.
              </p>

              <p>
                Make decisions, interact with characters, and 
                explore real-life scenarios in a guided narrative experience.
              </p>

              <p>
                Powered by AI, HIVe adapts to your choices to provide personalized
                behavioral risk insights.
              </p>
            </div>

            {/* Buttons */}
            <div className="flex justify-center gap-8 mt-12">
              <button
                className="bg-[#66A634] text-white font-bold px-12 py-2 rounded-full shadow-lg border-2
                border-[#FFFFFF] hover:scale-105 duration-300"
              >
                PLAY NOW!
              </button>

              <Link
                to="/play"
                className="bg-[#8A1B1B] text-white font-bold px-10 py-3 rounded-full shadow-lg
                border-2 border-[#FFFFFF] hover:scale-105 duration-300"
              >
                LEARN MORE ABOUT THE GAME
              </Link>
            </div>

          </div>
        </div>
      </section>

      
      {/* 3rd section */}
      <section className="relative border-t-[10px] border-[#c8c8c8] bg-[#dfead8] py-20 lg:pb-0">
        <div className="mx-auto max-w-[1500px] px-4 sm:px-6 lg:px-10">
          <div className="relative min-h-[560px] rounded-[36px] lg:min-h-[660px]">

            {/* FEATURE CARDS */}
            <div className="relative z-20 grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-x-7 lg:gap-y-8">
              <article className="flex min-h-[148px] items-center gap-4 rounded-[30px] border-[5px] border-white bg-[#f6df8e] px-5 py-5 shadow-[0_10px_0_rgba(54,54,54,0.32)]">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[18px] border-4 border-white bg-[#f7e7ac] shadow-sm">
                  <img src={gameplayIcon} alt="3D Gameplay icon" className="h-9 w-9 object-contain" />
                </div>
                <div className="max-w-[390px]">
                  <h3 className="text-[1.8rem] font-extrabold leading-none text-[#5d5040]">3D Gameplay</h3>
                  <p className="mt-2 text-[1rem] font-semibold leading-tight text-[#4f463d]">
                    Immersive 3D environments with interactive scenarios
                  </p>
                </div>
              </article>

              <article className="relative z-30 flex min-h-[148px] items-center gap-4 rounded-[28px] border-[4px] border-white bg-[#e8000f] px-5 py-5 shadow-[0_10px_0_rgba(54,54,54,0.32)] lg:-mt-3">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[18px] border-4 border-white bg-[#f2f2f2] shadow-sm">
                  <img src={scenarioIcon} alt="Scenario-Based icon" className="h-9 w-9 object-contain" />
                </div>
                <div className="max-w-[390px] text-white">
                  <h3 className="relative z-40 text-[1.8rem] font-extrabold leading-none">Scenario-Based</h3>
                  <p className="mt-2 text-[1rem] font-semibold leading-tight text-white/95">
                    Real-life scenarios to learn HIV prevention
                  </p>
                </div>
              </article>

              <article className="flex min-h-[148px] items-center gap-4 rounded-[28px] border-[4px] border-white bg-[#e8000f] px-5 py-5 shadow-[0_10px_0_rgba(54,54,54,0.32)] lg:mt-1">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[18px] border-4 border-white bg-[#f2f2f2] shadow-sm">
                  <img src={assessmentIcon} alt="AI Assessment icon" className="h-9 w-9 object-contain" />
                </div>
                <div className="max-w-[390px] text-white">
                  <h3 className="text-[1.8rem] font-extrabold italic leading-none">AI Assessment</h3>
                  <p className="mt-2 text-[1rem] font-semibold leading-tight text-white/95">
                    Behavioral risk assessment powered by artificial intelligence
                  </p>
                </div>
              </article>

              <article className="relative z-40 flex min-h-[148px] items-center gap-4 rounded-[28px] px-5 py-5 shadow-[0_10px_0_rgba(54,54,54,0.32)] lg:mt-1">
                <div className="absolute inset-0 rounded-[28px] border-[4px] border-white bg-[#f6df8e] shadow-[0_10px_0_rgba(54,54,54,0.32)]" />
                <div className="relative z-30 flex h-16 w-16 shrink-0 items-center justify-center rounded-[18px] border-4 border-white bg-[#f7e7ac] shadow-sm">
                  <img src={playerIcon} alt="Player icon" className="h-9 w-9 object-contain" />
                </div>
                <div className="relative z-30 max-w-[390px]">
                  <h3 className="text-[1.8rem] font-extrabold leading-none text-[#5d5040]">Player</h3>
                  <p className="mt-2 text-[1rem] font-semibold leading-tight text-[#4f463d]">
                    Engage in awareness challenges and interact with NPCs to learn more about HIV prevention.
                  </p>
                </div>
              </article>
            </div>

            {/* CHARACTER: BOTTOM ALIGNED WITH SECTION BORDER */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 hidden h-full items-end justify-center lg:flex">
              <div className="relative flex h-full w-[340px] items-end justify-center xl:w-[420px]">
                <div className="absolute bottom-10 inset-x-10 h-40 rounded-full bg-white/35 blur-3xl" />
                <img
                  src={charImage}
                  alt="Character"
                  className="relative z-10 block h-auto max-h-full w-full object-contain object-bottom drop-shadow-2xl"
                />
              </div>
            </div>

            {/* PRIVACY LABELS */}
            <div className="absolute bottom-40 left-1/2 z-30 flex w-full -translate-x-1/2 flex-wrap justify-center gap-4 px-2 text-center text-[0.85rem] font-semibold text-[#5f7d62] lg:bottom-44">
              <span className="rounded-full bg-[#e6f0e0] px-4 py-1 shadow-sm">Educational Use</span>
              <span className="relative z-50 rounded-full bg-[#e6f0e0] px-4 py-1 shadow-sm">Privacy Protected</span>
              <span className="rounded-full bg-[#e6f0e0] px-4 py-1 shadow-sm">Anonymized Data</span>
            </div>

          </div>
        </div>
      </section>


      {/* 4th section */}
      <section
        className="relative overflow-hidden border-t-[10px] border-[#c8c8c8] py-14"
        style={{
          backgroundImage: `url(${fourthSectionBg})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
        }}
      >
        <div className="absolute inset-0 bg-[#e9f3ea]/20" />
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
                {[
                  {
                    tone: "bg-[#f0f8ff]",
                    accent: "bg-[#ea7b7b]",
                    label: "Awareness",
                    title: "PrEP Changed My Life",
                    body: "I want to talk about how PrEP has given me peace of mind...",
                  },
                  {
                    tone: "bg-white",
                    accent: "bg-[#b9e0b5]",
                    label: "Prevention",
                    title: "PrEP Changed My Life",
                    body: "I want to talk about how PrEP has given me peace of mind...",
                  },
                  {
                    tone: "bg-[#fff4e0]",
                    accent: "bg-[#efc089]",
                    label: "Prevention",
                    title: "PrEP Changed My Life",
                    body: "I want to talk about how PrEP has given me peace of mind...",
                  },
                  {
                    tone: "bg-[#f0f8ff]",
                    accent: "bg-[#ea7b7b]",
                    label: "Awareness",
                    title: "PrEP Changed My Life",
                    body: "I want to talk about how PrEP has given me peace of mind...",
                  },
                ].map((item, index) => (
                  <article
                    key={index}
                    className={`relative w-full max-w-[700px] rounded-[18px] border-[2px] border-[#2f2f2f] ${item.tone} px-6 py-4 shadow-[0_6px_0_rgba(0,0,0,0.35)]`}
                    style={{ marginLeft: index % 2 === 0 ? 0 : 48 }}
                  >
                    <div className={`absolute -left-5 top-1/2 h-10 w-10 -translate-y-1/2 rounded-full border-[2px] border-[#2f2f2f] ${item.accent}`} />
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-[0.72rem] font-bold text-[#d46a5f]">
                          <span className={`rounded-full px-3 py-1 text-white ${index % 2 === 0 ? "bg-[#e56a5f]" : "bg-[#47a04e]"}`}>
                            {item.label}
                          </span>
                          <span>by: Health Advocate</span>
                        </div>
                        <h3 className="mt-2 text-[1.02rem] font-bold text-[#5a4a3b]">{item.title}</h3>
                        <p className="mt-1 max-w-[430px] text-[0.82rem] font-medium leading-tight text-[#3f3a36]">
                          {item.body}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-3 pt-1 text-[#6d6d6d]">
                        <span className="text-[0.8rem]">♡42</span>
                        <span className="text-[0.8rem]">◔12</span>
                      </div>
                    </div>

                    <div className="absolute right-4 bottom-[-12px] text-[#ff6572] text-2xl font-bold">⌂</div>
                  </article>
                ))}
              </div>

              <div className="mt-10 flex justify-center lg:justify-center lg:ml-[180px]">
                <button className="rounded-full bg-[#d52a1d] px-16 py-4 text-[1.05rem] font-extrabold text-white shadow-[0_8px_0_rgba(0,0,0,0.22)] transition-transform hover:scale-105">
                  JOIN COMMUNITY ▶
                </button>
              </div>
            </div>

            <div className="relative min-h-[720px] lg:hidden" />
          </div>
        </div>
      </section>

      {/* 5th section */}
      <section className="bg-[#e8f2ea] border-t-[10px] border-[#c8c8c8] py-12">
        <div className="mx-auto max-w-[1500px] px-4 sm:px-6 lg:px-10">
          <div className="rounded-[18px] border-[6px] border-[#d3d3d3] bg-[#f6faf7] px-4 py-5 shadow-[0_10px_0_rgba(0,0,0,0.08)] sm:px-6 lg:px-10 lg:py-8">
            <div className="relative min-h-[120px]">
              <div className="absolute left-0 top-0 flex items-start gap-2">
                <div className="-rotate-12 rounded-[10px] bg-[#c8453d] px-5 py-3 text-white shadow-[0_4px_0_rgba(0,0,0,0.22)]">
                  <span className="text-[1rem] font-extrabold tracking-tight sm:text-[1.15rem]">
                    BEYOND
                  </span>
                </div>
                <img
                  src={fifthHive}
                  alt="Hive slanted word"
                  className="relative -left-4 top-[-18px] w-[170px] -rotate-6 drop-shadow-[0_3px_0_rgba(0,0,0,0.28)] sm:w-[210px]"
                />
              </div>

              <div className="absolute left-1/2 top-7 -translate-x-1/2 text-center">
                <h2 className="text-[2rem] font-extrabold leading-none text-[#7c1a1a] sm:text-[2.4rem] lg:text-[2.7rem]">
                  CHAIN OF CHOICES
                </h2>
              </div>

              <div className="absolute right-0 top-0 hidden items-center gap-3 pt-1 lg:flex">
                {[...Array(8)].map((_, index) => (
                  <div
                    key={index}
                    className="h-10 w-10 rounded-full border border-[#666] bg-[#efbcbc] shadow-[0_5px_0_rgba(0,0,0,0.22)]"
                  />
                ))}
              </div>

              <div className="absolute left-1/2 top-[88px] w-full -translate-x-1/2 text-center text-[1.1rem] font-extrabold text-[#202020] sm:text-[1.25rem]">
                -- HIVe connects gameplay with real-world health support --
              </div>
            </div>

            <div className="mt-8 grid gap-5 lg:grid-cols-3 lg:gap-6">
              {[
                {
                  title: "HIV FACTS",
                  body: "Access accurate, easy-to-understand information about HIV, including prevention, transmission, and common myths. Stay informed to make safer and healthier decisions.",
                  tone: "bg-[#f5e1b8]",
                  iconTone: "bg-[#e9cda0]",
                  buttonTone: "bg-[#cf4b44]",
                },
                {
                  title: "SERVICES",
                  body: "Explore available health services such as testing, counseling, and support programs. Find the help you need to take action and protect your well-being.",
                  tone: "bg-[#efc4c4]",
                  iconTone: "bg-[#e6a7a7]",
                  buttonTone: "bg-[#cf4b44]",
                },
                {
                  title: "TRANSPARENCY",
                  body: "View relevant data, reports, and insights related to HIV awareness and public health efforts. Promoting openness to build trust and informed communities.",
                  tone: "bg-[#ffb544]",
                  iconTone: "bg-[#efce9a]",
                  buttonTone: "bg-[#cf4b44]",
                },
              ].map((item) => (
                <article
                  key={item.title}
                  className={`rounded-[8px] border-[2px] border-[#d0b28b] px-4 py-6 text-center shadow-[0_4px_0_rgba(0,0,0,0.18)] ${item.tone}`}
                >
                  <div className={`mx-auto flex h-14 w-14 items-center justify-center rounded-[10px] ${item.iconTone}`}>
                    <div className="h-7 w-7 rounded-[6px] border-2 border-[#9e4141]" />
                  </div>
                  <div className="mt-4 text-[0.75rem] text-[#8a8a8a]">Navigate to</div>
                  <h3 className="mt-1 text-[1rem] font-extrabold uppercase text-[#1f1f1f] sm:text-[1.1rem]">
                    {item.title}
                  </h3>
                  <p className="mx-auto mt-4 max-w-[320px] text-[0.86rem] leading-relaxed text-[#4d4d4d]">
                    {item.body}
                  </p>
                  <button
                    className={`mt-5 rounded-[10px] px-8 py-3 text-[1rem] font-extrabold text-white shadow-[0_5px_0_rgba(0,0,0,0.2)] ${item.buttonTone}`}
                  >
                    EXPLORE ➊
                  </button>
                </article>
              ))}
            </div>

            <div className="mt-6 rounded-[10px] bg-[#f1dedd] px-4 py-4 shadow-[0_4px_0_rgba(0,0,0,0.12)] sm:px-5 lg:px-6">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-center gap-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-[6px] bg-[#8a1b1b] text-white shadow-sm">
                    <span className="text-lg">▥</span>
                  </div>
                  <div>
                    <h3 className="text-[1.1rem] font-extrabold text-[#111111] sm:text-[1.2rem]">
                      Dashboard Insights
                    </h3>
                    <p className="mt-1 max-w-[680px] text-[0.78rem] leading-relaxed text-[#6a5d5d] sm:text-[0.86rem]">
                      Aggregated data powers our public dashboard, providing valuable insights for public health awareness, research, and prevention strategies—all while maintaining complete user privacy.
                    </p>
                  </div>
                </div>

                <div className="rounded-[8px] bg-white px-4 py-3 shadow-sm">
                  <div className="space-y-1 text-[0.76rem] font-medium text-[#303030]">
                    <div className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-[#4da759]" />Risk Distribution</div>
                    <div className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-[#4da759]" />Behavioral Patterns</div>
                    <div className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-[#4da759]" />Demographic Trends</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6th section */}
<section
  className="relative overflow-hidden border-t-[10px] border-[#c8c8c8] py-8 sm:py-10"
  style={{
    backgroundImage: `url(${sixthSectionBg})`,
    backgroundSize: "cover",
    backgroundPosition: "center",
    backgroundRepeat: "no-repeat",
  }}
>
  <div className="absolute inset-0 bg-[#ecf6f8]/30" />

  <div className="relative mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10">
    <div className="relative overflow-hidden rounded-[24px] bg-[#F0D372] px-5 py-7 shadow-[0_8px_0_rgba(0,0,0,0.12)] sm:px-8 sm:py-8 lg:px-10">

      {/* Decorative HIVE image */}
      <img
        src={sixthHive}
        alt="HIVE decoration"
        className="pointer-events-none absolute -right-5 -top-5 hidden w-[150px] rotate-12 opacity-20 lg:block"
      />

      <div className="relative z-10 mx-auto max-w-[1050px]">

        {/* Heading */}
        <div className="mb-4 flex w-fit items-center gap-2 rounded-full bg-white px-4 py-2 shadow-[0_3px_0_rgba(0,0,0,0.15)]">
          <span className="h-3 w-3 rounded-full bg-[#d84a3f]" />
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#5d5d5d]">
            Community Resources
          </span>
        </div>

        <h2 className="max-w-[750px] text-[2rem] font-extrabold leading-tight text-[#173d6b] sm:text-[2.6rem] lg:text-[3rem]">
          Learn, Connect, and Stay Supported
        </h2>

        <p className="mt-3 max-w-[760px] text-sm font-semibold leading-relaxed text-[#24415f] sm:text-base">
          Explore trusted HIV education, health services, and community
          support tools in one place, designed for clarity, confidence,
          and action.
        </p>

        {/* Action buttons */}
        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            className="rounded-full bg-[#d84a3f] px-6 py-3 text-sm font-extrabold text-white shadow-[0_4px_0_rgba(0,0,0,0.18)] transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_6px_0_rgba(0,0,0,0.18)] active:translate-y-0"
          >
            Explore Support
          </button>

          <button
            type="button"
            className="rounded-full border-2 border-[#173d6b] bg-white px-6 py-3 text-sm font-extrabold text-[#173d6b] shadow-[0_4px_0_rgba(0,0,0,0.12)] transition-all duration-200 hover:-translate-y-1 hover:bg-[#173d6b] hover:text-white active:translate-y-0"
          >
            View Services
          </button>
        </div>

        {/* Information cards */}
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            { value: "24/7", label: "Access" },
            { value: "100%", label: "Privacy Focused" },
            { value: "Local", label: "Support" },
          ].map((item) => (
            <div
              key={item.label}
              className="flex items-center gap-4 rounded-[16px] border-2 border-white/80 bg-white/90 px-4 py-3 shadow-[0_4px_0_rgba(0,0,0,0.08)] transition-transform duration-200 hover:-translate-y-1"
            >
              <div className="text-[1.6rem] font-extrabold leading-none text-[#173d6b]">
                {item.value}
              </div>

              <div className="text-xs font-bold uppercase tracking-[0.08em] text-[#6b7785]">
                {item.label}
              </div>
            </div>
          ))}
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
                <p className="max-w-[320px] text-[0.9rem] leading-relaxed text-[#cfcfcf]">An HIV awareness and behavioral analytics platform powered by a mobile game and AI promoting education without stigma.</p>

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

export default PublicHome;