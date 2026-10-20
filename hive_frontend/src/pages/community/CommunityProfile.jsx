
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import bannerBg from "../../assets/image 124.png";
import profileCharacter from "../../assets/character.png";
import logoBg from "../../assets/logo-x bg.png";

// Adjust these routes to match your App.jsx.
const FEED_PATH = "/community";
const POSTS_PATH = "/community";
const APPOINTMENTS_PATH = "/community";

// TODO: Replace with the logged-in user's real data.
const profile = {
  displayName: "MEOW",
  gender: "Female",
  avatarUrl: "",
};

// TODO: Replace with real data from your backend.
const myPosts = [
  {
    id: 1,
    title: "My Testing Journey - Why I Got Tested",
    meta: "Today - 1:00 PM - Testing",
    preview: "I was nervous......................................",
  },
  {
    id: 2,
    title: "My Testing Journey - Why I Got Tested",
    meta: "Today - 1:00 PM - Testing",
    preview: "I was nervous......................................",
  },
  {
    id: 3,
    title: "My Testing Journey - Why I Got Tested",
    meta: "Today - 1:00 PM - Testing",
    preview: "I was nervous......................................",
  },
];

const myAppointments = [
  {
    id: 1,
    clinic: "Cebu City Center",
    meta: "Today - 1:00 PM - Testing",
  },
  {
    id: 2,
    clinic: "Cebu City Center",
    meta: "Today - 1:00 PM - Testing",
  },
  {
    id: 3,
    clinic: "Cebu City Center",
    meta: "Today - 1:00 PM - Testing",
  },
];

const CalendarIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    width="20"
    height="20"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M8 2v4" />
    <path d="M16 2v4" />
    <rect width="18" height="18" x="3" y="4" rx="2" />
    <path d="M3 10h18" />
    <rect
      width="5"
      height="5"
      x="12"
      y="13"
      rx="1"
      fill="currentColor"
    />
  </svg>
);

const EditIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    width="26"
    height="26"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.4"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
    <path d="M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z" />
  </svg>
);

function SectionHeader({ label }) {
  return (
    <span className="inline-flex items-center gap-3 rounded-xl bg-[#dc7a57] px-5 py-2 text-lg font-semibold text-white shadow-[0_3px_6px_rgba(0,0,0,0.25)]">
      <CalendarIcon />
      {label}
    </span>
  );
}

function CommunityProfile() {
  const [isEditing, setIsEditing] = useState(false);
  const [displayName, setDisplayName] = useState(profile.displayName);

  useEffect(() => {
    document.title = "Profile | HIVe";
  }, []);

  return (
    <div className="w-full bg-[#ffe9e9]">
      {/* BANNER */}
      <section
        className="relative h-[300px] overflow-hidden sm:h-[380px] lg:h-[440px]"
        style={{
          backgroundImage: `url(${bannerBg})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
        }}
      >
        <h1
          className="absolute left-1/2 top-[30%] w-full -translate-x-1/2 -translate-y-1/2 px-4 text-center text-5xl font-black leading-[1.05] text-white sm:text-6xl lg:left-[40%] lg:text-7xl"
          style={{
            WebkitTextStroke: "3px #e11d2e",
            paintOrder: "stroke fill",
            textShadow: "0 3px 0 rgba(160,0,20,0.35)",
          }}
        >
          HIVe
          <br />
          Community
        </h1>

        <img
          src={profileCharacter}
          alt="HIVe community mascot"
          className="pointer-events-none absolute bottom-0 right-[2%] hidden h-[92%] w-auto object-contain object-bottom sm:block"
        />
      </section>

      {/* PROFILE BAR */}
      <section className="relative">
        <div className="flex h-15 items-center gap-4 bg-[#fbd0d4] pl-[calc(7%+190px)] pr-6 sm:pr-10">
          <span className="rounded-lg bg-[#d9575f] px-8 py-2 text-sm font-bold text-white shadow sm:px-5 sm:text-base">
			{profile.gender}
			</span>

          <Link
			to={FEED_PATH}
			className="inline-flex items-center justify-center gap-3 rounded-lg bg-[#e8a024] px-4 py-2 text-sm font-bold text-white shadow-md transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#d4901a] hover:shadow-lg sm:px-6 sm:py-3 sm:text-base"
			>
			Go to Community Feed
			<span aria-hidden="true" className="text-xs">
				▶
			</span>
		  </Link>

          <button
            type="button"
            onClick={() => setIsEditing((value) => !value)}
            aria-label={isEditing ? "Finish editing profile" : "Edit profile"}
            className="ml-auto text-[#a31c2c] transition hover:scale-110"
          >
            <EditIcon />
          </button>
        </div>

        <div className="min-h-[110px] bg-[#ffe4e4]" />

        {/* AVATAR AND DISPLAY NAME */}
        <div className="absolute left-[7%] top-[-92px] flex w-[160px] flex-col items-center">
          <div className="flex h-[160px] w-[160px] items-center justify-center overflow-hidden rounded-full border-[3px] border-[#d9575f] bg-[#f9d4d4] shadow-md">
            {profile.avatarUrl ? (
              <img
                src={profile.avatarUrl}
                alt={`${displayName} profile`}
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="text-6xl font-black text-[#c24545]">
                {displayName.charAt(0).toUpperCase()}
              </span>
            )}
          </div>

          {isEditing ? (
            <input
              type="text"
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              maxLength={30}
              aria-label="Display name"
              className="mt-3 w-full rounded-lg border border-[#d9575f] bg-white px-2 py-1 text-center text-lg font-extrabold text-black outline-none"
            />
          ) : (
            <p className="mt-3 text-xl font-extrabold tracking-wide text-black">
              {displayName}
            </p>
          )}
        </div>
      </section>

      {/* MY POSTS AND MY APPOINTMENTS */}
      <section className="mx-auto w-full max-w-[1200px] space-y-8 px-4 pb-14 pt-6 sm:px-6 lg:px-8">
        {/* MY POSTS */}
        <div className="w-full border-2 border-[#c9951c] bg-[#fde6c8] px-4 pb-6 pt-5 sm:px-8 lg:px-12">
          <SectionHeader label="My Posts" />

          <div className="mt-4 space-y-1">
            {myPosts.map((post) => (
              <article
                key={post.id}
                className="flex items-center justify-between gap-4 rounded-2xl border-b-[3px] border-[#ff5a5a] bg-[#ffd0d0] px-5 py-3 shadow-[0_3px_4px_rgba(0,0,0,0.12)]"
              >
                <div className="min-w-0">
                  <h4 className="truncate text-sm font-bold text-black">
                    {post.title}
                  </h4>

                  <p className="mt-0.5 pl-1 text-[10px] font-semibold text-[#777]">
                    {post.meta}
                  </p>

                  <p className="mt-1 truncate text-[11px] text-black">
                    <span className="mr-2">•</span>
                    {post.preview}
                  </p>
                </div>

                <Link
                  to={POSTS_PATH}
                  className="shrink-0 pr-2 text-base font-semibold text-[#2a1a1a] hover:underline sm:pr-10"
                >
                  View All →
                </Link>
              </article>
            ))}
          </div>
        </div>

        {/* MY APPOINTMENTS */}
        <div className="w-full border-2 border-[#ff2d2d] bg-[#fbe8f0] px-4 pb-8 pt-6 sm:px-8 lg:px-12">
          <SectionHeader label="My Appointments" />

          <div className="mt-6 space-y-1">
            {myAppointments.map((appointment) => (
              <article
                key={appointment.id}
                className="flex items-center justify-between gap-4 rounded-2xl border-b-[3px] border-[#ff5a5a] bg-[#ffd0d0] px-5 py-3 shadow-[0_3px_4px_rgba(0,0,0,0.12)] sm:px-8"
              >
                <div className="min-w-0">
                  <h4 className="text-base font-semibold text-[#3a1a1a] sm:text-lg">
                    {appointment.clinic}
                  </h4>

                  <p className="mt-0.5 text-[10px] font-semibold text-[#444]">
                    {appointment.meta}
                  </p>
                </div>

                <Link
                  to={APPOINTMENTS_PATH}
                  className="shrink-0 text-sm font-semibold text-[#2a1a1a] hover:underline sm:text-base"
                >
                  View All →
                </Link>
              </article>
            ))}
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
                <div className="flex h-12 w-12 items-center justify-center rounded-[18px] bg-white shadow-sm">
                  <img
                    src={logoBg}
                    alt="HIVe logo"
                    className="h-8 w-8 object-contain"
                  />
                </div>

                <span className="font-extrabold text-white">HIVe</span>
              </div>

              <p className="max-w-[320px] text-[0.9rem] leading-relaxed text-[#cfcfcf]">
                An HIV awareness and behavioral analytics platform powered by
                a mobile game and AI, promoting education without stigma.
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
                    type="text"
                    placeholder="Share your thoughts..."
                    className="w-full rounded-full bg-[#222] px-4 py-3 text-sm text-[#ddd] placeholder:text-[#8a8a8a] focus:outline-none focus:ring-2 focus:ring-[#c24545]"
                  />

                  <button
                    type="button"
                    aria-label="Send feedback"
                    title="Send feedback"
                    onClick={() => {
                      window.alert(
                        "Feedback submission is not connected yet."
                      );
                    }}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#8a1b1b] text-white shadow-md transition hover:bg-[#a72a2a]"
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
              <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">
                <div>
                  <h4 className="mb-3 text-sm font-extrabold text-white">
                    Platform
                  </h4>

                  <ul className="space-y-2 text-[0.95rem] text-[#9f9f9f]">
                    <li>
                      <Link
                        to="/"
                        className="transition-colors hover:text-white hover:underline"
                      >
                        HOME
                      </Link>
                    </li>

                    <li>
                      <Link
                        to={FEED_PATH}
                        className="transition-colors hover:text-white hover:underline"
                      >
                        COMMUNITY
                      </Link>
                    </li>

                    <li>
                      <Link
                        to="/play"
                        className="transition-colors hover:text-white hover:underline"
                      >
                        PLAY GAME
                      </Link>
                    </li>

                    <li>
                      <Link
                        to="/learn"
                        className="transition-colors hover:text-white hover:underline"
                      >
                        LEARN HIV
                      </Link>
                    </li>

                    <li>
                      <Link
                        to="/clinics"
                        className="transition-colors hover:text-white hover:underline"
                      >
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

        {/* COPYRIGHT */}
        <div className="border-t border-[#232323] bg-[#0b0b0b] py-4">
          <div className="mx-auto w-full max-w-[1600px] px-6 text-sm text-[#7f7f7f] sm:px-8 lg:px-12">
            © 2026 HIVe. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}

export default CommunityProfile;
