import React from "react";
import { Link } from "react-router-dom";
import heroBackground from "../../assets/bg-playgame.png";
import doctorImage from "../../assets/Com-doc char.png";
import chainImage from "../../assets/pg-chain.png";
import logoBg from "../../assets/logo-x bg.png";

const PublicPlayGame = () => {
  const badges = [
    {
      label: "Privacy Protected",
      position:
        "top-[18%] right-[9%] md:top-[19%] md:right-[11%] lg:top-[18%] lg:right-[12%]",
    },
    {
      label: "Educational Use",
      position:
        "top-[32%] right-[35%] md:top-[34%] md:right-[38%] lg:top-[33%] lg:right-[40%]",
    },
    {
      label: "AI Guidance",
      position:
        "top-[56%] right-[4%] md:top-[57%] md:right-[5%] lg:top-[57%] lg:right-[6%]",
    },
    {
      label: "Anonymous Data",
      position:
        "top-[70%] right-[0%] md:top-[71%] md:right-[2%] lg:top-[70%] lg:right-[2%]",
    },
  ];

  return (
    <main className="w-full overflow-hidden bg-[#eee3d3] text-[#1e1e1e]">
      <section
        className="relative flex min-h-screen w-full items-center bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url(${heroBackground})` }}
      >
        <div className="absolute inset-0 bg-white/5" />

        <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-[1280px] flex-col items-center justify-between px-5 pb-10 pt-24 sm:px-8 md:px-10 lg:flex-row lg:px-14 lg:pb-0 lg:pt-20 xl:px-16">
          <div className="w-full max-w-[560px] text-center lg:-mt-10 lg:text-left">
            <h1 className="font-[cursive] text-[72px] font-bold leading-none text-[#b10000] drop-shadow-[0_3px_0_rgba(255,255,255,0.75)] sm:text-[90px] md:text-[112px] lg:text-[132px]">
              hive
            </h1>

            <h2 className="-mt-2 text-[34px] font-black uppercase leading-[0.95] tracking-tight text-white drop-shadow-[3px_3px_0_#9b0000] sm:text-[42px] md:text-[54px] lg:text-[62px]">
              Chain of Choices
            </h2>

            <p className="mt-5 max-w-[560px] text-[15px] font-extrabold leading-relaxed text-[#1a1a1a] drop-shadow-[0_1px_0_rgba(255,255,255,0.75)] sm:text-base md:text-[17px]">
              HIVe: Chain of Choices is an interactive mobile experience that
              uses behavioral science and AI to help understand HIV related risk
              patterns and promote awareness.
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-4 lg:justify-start">
              <a
                href="#"
                aria-label="Download on the App Store"
                className="flex h-[56px] min-w-[178px] items-center justify-center rounded-xl bg-black px-5 text-white shadow-[0_5px_12px_rgba(0,0,0,0.35)] transition hover:scale-[1.03]"
              >
                <div className="mr-3 text-[28px] leading-none"></div>
                <div className="text-left leading-none">
                  <div className="text-[9px] font-semibold uppercase tracking-wide">
                    Download on the
                  </div>
                  <div className="mt-1 text-[18px] font-bold">App Store</div>
                </div>
              </a>

              <a
                href="#"
                aria-label="Get it on Google Play"
                className="flex h-[56px] min-w-[178px] items-center justify-center rounded-xl bg-black px-4 text-white shadow-[0_5px_12px_rgba(0,0,0,0.35)] transition hover:scale-[1.03]"
              >
                <div className="mr-3 flex h-7 w-7 items-center justify-center">
                  <span className="block h-0 w-0 border-y-[14px] border-l-[24px] border-y-transparent border-l-[#32c85a]" />
                </div>
                <div className="text-left leading-none">
                  <div className="text-[9px] font-semibold uppercase tracking-wide">
                    Get it on
                  </div>
                  <div className="mt-1 text-[18px] font-bold">Google Play</div>
                </div>
              </a>
            </div>
          </div>

          <div className="relative mt-8 flex w-full max-w-[620px] justify-center self-end lg:mt-0 lg:h-[calc(100vh-90px)] lg:max-w-[660px] lg:items-end lg:justify-end">
            {badges.map((badge) => (
              <div
                key={badge.label}
                className={`absolute z-30 hidden rounded-full border border-[#b9d6ac] bg-[#d9efcc]/90 px-4 py-2 text-[12px] font-bold text-[#4e7351] shadow-[0_3px_8px_rgba(0,0,0,0.16)] backdrop-blur-sm sm:block ${badge.position}`}
              >
                {badge.label}
              </div>
            ))}

            <img
              src={doctorImage}
              alt="Doctor character"
              className="relative z-20 w-[82%] max-w-[520px] object-contain drop-shadow-[0_10px_18px_rgba(0,0,0,0.22)] sm:w-[72%] md:w-[66%] lg:w-[92%] lg:max-w-[610px]"
            />
          </div>
        </div>
      </section>

      <section className="relative -mt-1 bg-[#eee3d3] px-4 pb-16 sm:px-6 md:px-8 lg:px-12">
        <div className="relative mx-auto max-w-[1160px] rounded-[6px] border border-[#b9b9b9] bg-white px-5 pb-8 pt-10 shadow-[0_4px_8px_rgba(0,0,0,0.35)] sm:px-8 md:px-12 lg:px-16">
          <div className="absolute left-0 right-0 top-5 flex justify-evenly px-5 sm:px-8 md:px-10">
            {Array.from({ length: 16 }).map((_, index) => (
              <span
                key={index}
                className="h-7 w-7 rounded-full border-2 border-[#9f8585] bg-[#f4c8c8] shadow-[0_3px_4px_rgba(0,0,0,0.35)] sm:h-8 sm:w-8 md:h-9 md:w-9"
              />
            ))}
          </div>

          <div className="mt-12 grid items-center gap-6 md:grid-cols-[0.9fr_1.1fr] md:gap-8">
            <div className="text-center md:text-left">
              <div className="font-[cursive] text-[58px] font-bold leading-none text-[#b10000] sm:text-[70px] md:text-[82px]">
                hive
              </div>
              <div className="-mt-1 text-[17px] font-black uppercase leading-none text-white drop-shadow-[2px_2px_0_#9b0000] sm:text-[20px] md:text-[24px]">
                Chain of Choices
              </div>
            </div>

            <blockquote className="text-center text-[22px] font-black italic leading-tight text-[#151515] sm:text-[25px] md:text-[30px] lg:text-[34px]">
              "Step into a story where your choices matter."
            </blockquote>
          </div>

          <p className="mx-auto mt-7 max-w-[930px] text-center text-[15px] font-bold leading-relaxed text-[#202020] sm:text-[16px] md:text-[17px]">
            HIVe is a story-driven, interactive game that places players in
            real-life scenarios where their choices influence outcomes related
            to HIV awareness and prevention. Through immersive storytelling and
            character interactions, players explore situations involving
            relationships, peer pressure, and health decisions.
          </p>

          <div className="relative mx-auto mt-8 max-w-[850px]">
            <div className="relative z-20 rounded-xl border-4 border-[#ffd533] bg-[#fff4b8] px-5 py-4 text-center text-[15px] font-bold italic leading-relaxed text-[#252525] shadow-[0_5px_8px_rgba(0,0,0,0.28)] sm:px-8 sm:text-[17px]">
              Engage in meaningful conversations, respond to critical moments,
              and discover how your actions influence outcomes!
            </div>

            <img
              src={chainImage}
              alt="Hanging chain"
              className="absolute -bottom-[98px] left-[3%] z-10 hidden h-[120px] w-auto object-contain opacity-95 sm:block"
            />

            <img
              src={chainImage}
              alt="Hanging chain"
              className="absolute -bottom-[98px] left-[18%] z-10 hidden h-[120px] w-auto object-contain opacity-95 md:block"
            />

            <img
              src={chainImage}
              alt="Hanging chain"
              className="absolute -bottom-[98px] right-[18%] z-10 hidden h-[120px] w-auto object-contain opacity-95 md:block"
            />

            <img
              src={chainImage}
              alt="Hanging chain"
              className="absolute -bottom-[98px] right-[3%] z-10 hidden h-[120px] w-auto object-contain opacity-95 sm:block"
            />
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
    </main>
  );
};

export default PublicPlayGame;
