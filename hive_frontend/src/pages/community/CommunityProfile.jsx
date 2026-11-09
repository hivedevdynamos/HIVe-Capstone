
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import bannerBg from "../../assets/image 124.png";
import profileCharacter from "../../assets/character.png";
import logoBg from "../../assets/new_logo.png";

// Adjust these routes to match your App.jsx.
const FEED_PATH = "/community";
const POSTS_PATH = "/community";
const APPOINTMENTS_PATH = "/community";

// Temporary profile data.
// Replace with logged-in user data from your backend later.
const initialProfile = {
  displayName: "MEOW",
  gender: "Female",
  avatarUrl: "",
};

// Temporary sample posts.
const myPosts = [
  {
    id: 1,
    title: "My Testing Journey - Why I Got Tested",
    meta: "Today · 1:00 PM",
    category: "Testing",
    preview: "I was nervous at first, but learning about HIV testing helped me...",
  },
  {
    id: 2,
    title: "Understanding HIV Prevention",
    meta: "Yesterday · 3:30 PM",
    category: "Prevention",
    preview: "Knowing the facts about prevention can help us make informed decisions...",
  },
  {
    id: 3,
    title: "Myths and Facts About HIV",
    meta: "October 25 · 10:00 AM",
    category: "Education",
    preview: "There are many misconceptions about HIV. Let's learn the facts...",
  },
];

// Temporary sample appointments.
const myAppointments = [
  {
    id: 1,
    clinic: "Cebu City Health Department",
    service: "HIV Testing",
    date: "November 10, 2026",
    time: "9:00 AM",
    status: "Pending",
  },
  {
    id: 2,
    clinic: "Davao City Health Office",
    service: "Consultation",
    date: "November 15, 2026",
    time: "1:00 PM",
    status: "Approved",
  },
  {
    id: 3,
    clinic: "Southern Philippines Medical Center",
    service: "HIV Testing",
    date: "November 20, 2026",
    time: "10:00 AM",
    status: "Completed",
  },
];

const CalendarIcon = () => (
  <svg
    viewBox="0 0 24 24"
    width="20"
    height="20"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <rect x="3" y="4" width="18" height="17" rx="2" />
    <path d="M16 2v4M8 2v4M3 10h18" />
  </svg>
);

const EditIcon = () => (
  <svg
    viewBox="0 0 24 24"
    width="20"
    height="20"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M12 20h9" />
    <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z" />
  </svg>
);

const ArrowIcon = () => (
  <svg
    viewBox="0 0 24 24"
    width="17"
    height="17"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M5 12h14M12 5l7 7-7 7" />
  </svg>
);

function SectionHeader({ label, description }) {
  return (
    <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#B2200F] text-white shadow-md">
          <CalendarIcon />
        </div>

        <div>
          <h2 className="text-xl font-extrabold text-[#481706] sm:text-2xl">
            {label}
          </h2>
          <p className="text-xs text-[#79513A] sm:text-sm">
            {description}
          </p>
        </div>
      </div>
    </div>
  );
}

function CommunityProfile() {
  const [profile, setProfile] = useState(initialProfile);
  const [isEditing, setIsEditing] = useState(false);
  const [editedName, setEditedName] = useState(initialProfile.displayName);

  useEffect(() => {
    document.title = "My Profile | HIVe";
  }, []);

  const saveProfile = () => {
    const cleanedName = editedName.trim();

    if (!cleanedName) {
      alert("Please enter a display name.");
      return;
    }

    setProfile((previous) => ({
      ...previous,
      displayName: cleanedName,
    }));

    setIsEditing(false);
  };

  const cancelEditing = () => {
    setEditedName(profile.displayName);
    setIsEditing(false);
  };

  const getStatusStyle = (status) => {
    switch (status) {
      case "Approved":
        return "bg-green-100 text-green-700";
      case "Completed":
        return "bg-blue-100 text-blue-700";
      case "Pending":
        return "bg-[#FFF0CF] text-[#9B5A0B]";
      default:
        return "bg-gray-100 text-gray-600";
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#FFF9EE]">

      {/* HERO BANNER */}
      <section
        className="relative flex h-[260px] items-center overflow-hidden bg-[#481706] bg-cover bg-center sm:h-[340px] lg:h-[410px]"
        style={{ backgroundImage: `url(${bannerBg})` }}
      >
        <div className="absolute inset-0 bg-[#481706]/35" />

        <div className="relative z-10 mx-auto w-full max-w-[1400px] px-6 sm:px-10 lg:px-16">
          <div className="max-w-xl">
            <span className="mb-3 inline-block rounded-full border border-white/40 bg-white/15 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.2em] text-white backdrop-blur-sm">
              Your HIVe Space
            </span>

            <h1
              className="text-5xl font-black leading-tight text-white sm:text-6xl lg:text-7xl"
              style={{
                textShadow: "0 4px 12px rgba(0,0,0,0.35)",
              }}
            >
              My Profile
            </h1>

            <p className="mt-3 max-w-md text-sm leading-relaxed text-white/90 sm:text-base">
              Manage your profile, view your community posts, and keep track
              of your clinic appointments.
            </p>
          </div>
        </div>

        
      </section>

      {/* PROFILE INFORMATION */}
      <section className="relative z-10 mx-auto -mt-8 w-full max-w-[1200px] px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-[#EFD8A5] bg-white p-5 shadow-[0_8px_30px_rgba(72,23,6,0.10)] sm:p-7">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">

            {/* AVATAR */}
            <div className="flex shrink-0 items-center gap-4">
              <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-4 border-[#E28D26] bg-[#F7CA60] shadow-md sm:h-28 sm:w-28">
                {profile.avatarUrl ? (
                  <img
                    src={profile.avatarUrl}
                    alt={`${profile.displayName} profile`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="text-4xl font-black text-[#5F2609] sm:text-5xl">
                    {profile.displayName.charAt(0).toUpperCase()}
                  </span>
                )}
              </div>
            </div>

            {/* PROFILE DETAILS */}
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#CA571F]">
                Community Member
              </p>

              {isEditing ? (
                <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <input
                    type="text"
                    value={editedName}
                    onChange={(event) => setEditedName(event.target.value)}
                    maxLength={30}
                    aria-label="Display name"
                    placeholder="Enter display name"
                    className="w-full max-w-xs rounded-lg border border-[#E28D26] bg-[#FFF9EE] px-4 py-2.5 text-base font-bold text-[#481706] outline-none focus:ring-2 focus:ring-[#E28D26]"
                  />

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={saveProfile}
                      className="rounded-lg bg-[#B2200F] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#8F190C]"
                    >
                      Save
                    </button>

                    <button
                      type="button"
                      onClick={cancelEditing}
                      className="rounded-lg border border-[#EFD8A5] px-4 py-2.5 text-sm font-bold text-[#5F2609] transition hover:bg-[#FFF9EE]"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <h2 className="mt-1 break-words text-2xl font-black text-[#481706] sm:text-3xl">
                  {profile.displayName}
                </h2>
              )}

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#FCE9D6] px-4 py-1.5 text-xs font-bold text-[#9B421A]">
                  {profile.gender}
                </span>

                <span className="rounded-full bg-[#FDF4D9] px-4 py-1.5 text-xs font-bold text-[#81530B]">
                  HIVe Community
                </span>
              </div>
            </div>

            {/* ACTION BUTTONS */}
            <div className="flex flex-wrap gap-3 sm:justify-end">
              <Link
                to={FEED_PATH}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#B2200F] px-5 py-3 text-sm font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:bg-[#8F190C] hover:shadow-lg"
              >
                Community Feed
                <ArrowIcon />
              </Link>

              {!isEditing && (
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#E28D26] bg-[#FFF9EE] px-5 py-3 text-sm font-bold text-[#5F2609] transition hover:bg-[#F7CA60]/40"
                >
                  <EditIcon />
                  Edit Profile
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* PROFILE CONTENT */}
      <main className="mx-auto w-full max-w-[1200px] space-y-8 px-4 py-10 sm:px-6 lg:px-8">

        {/* MY POSTS */}
        <section className="rounded-2xl border border-[#EFD8A5] bg-white p-5 shadow-sm sm:p-8">
          <SectionHeader
            label="My Posts"
            description="Your recent contributions to the HIVe community."
          />

          <div className="space-y-4">
            {myPosts.map((post) => (
              <article
                key={post.id}
                className="group flex flex-col gap-4 rounded-xl border border-[#F0D7BD] bg-[#FFF9EE] p-4 transition hover:border-[#E28D26] hover:shadow-md sm:flex-row sm:items-center sm:justify-between sm:p-5"
              >
                <div className="min-w-0 flex-1">
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#FCE9D6] px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-[#9B421A]">
                      {post.category}
                    </span>

                    <span className="text-xs text-[#8C7768]">
                      {post.meta}
                    </span>
                  </div>

                  <h3 className="text-base font-extrabold text-[#481706] transition group-hover:text-[#B2200F] sm:text-lg">
                    {post.title}
                  </h3>

                  <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#725B4A]">
                    {post.preview}
                  </p>
                </div>

                <Link
                  to={POSTS_PATH}
                  className="inline-flex shrink-0 items-center gap-2 self-start text-sm font-bold text-[#B2200F] transition hover:gap-3 hover:text-[#CA571F] sm:self-center"
                >
                  View Post
                  <ArrowIcon />
                </Link>
              </article>
            ))}
          </div>

          <div className="mt-6 flex justify-center">
            <Link
              to={POSTS_PATH}
              className="inline-flex items-center gap-2 rounded-xl border border-[#B2200F] px-6 py-3 text-sm font-bold text-[#B2200F] transition hover:bg-[#B2200F] hover:text-white"
            >
              View All My Posts
              <ArrowIcon />
            </Link>
          </div>
        </section>

        {/* MY APPOINTMENTS */}
        <section className="rounded-2xl border border-[#EFD8A5] bg-white p-5 shadow-sm sm:p-8">
          <SectionHeader
            label="My Appointments"
            description="Keep track of your clinic appointment requests."
          />

          <div className="space-y-4">
            {myAppointments.map((appointment) => (
              <article
                key={appointment.id}
                className="rounded-xl border border-[#F0D7BD] bg-[#FFF9EE] p-4 transition hover:border-[#E28D26] hover:shadow-md sm:p-5"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <h3 className="text-base font-extrabold text-[#481706] sm:text-lg">
                      {appointment.clinic}
                    </h3>

                    <p className="mt-1 text-sm font-semibold text-[#CA571F]">
                      {appointment.service}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#725B4A] sm:text-sm">
                      <span className="inline-flex items-center gap-2">
                        <CalendarIcon />
                        {appointment.date}
                      </span>

                      <span className="inline-flex items-center gap-2">
                        {appointment.time}
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center justify-between gap-3 sm:flex-col sm:items-end">
                    <span
                      className={`rounded-full px-4 py-1.5 text-xs font-bold ${getStatusStyle(
                        appointment.status
                      )}`}
                    >
                      {appointment.status}
                    </span>

                    <Link
                      to={APPOINTMENTS_PATH}
                      className="text-sm font-bold text-[#B2200F] transition hover:text-[#CA571F] hover:underline"
                    >
                      View Details →
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>

          <div className="mt-6 flex flex-col items-center justify-center gap-3 rounded-xl bg-[#FFF3D8] px-5 py-6 text-center sm:flex-row sm:justify-between sm:text-left">
            <div>
              <h3 className="font-extrabold text-[#481706]">
                Need a clinic appointment?
              </h3>
              <p className="mt-1 text-sm text-[#79513A]">
                Find a clinic and request an appointment through the directory.
              </p>
            </div>

            <Link
              to="/community/clinics"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#B2200F] px-5 py-3 text-sm font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:bg-[#8F190C]"
            >
              Find a Clinic
              <ArrowIcon />
            </Link>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="w-full bg-[#481706] text-[#EFD8A5]">
        <div className="mx-auto w-full max-w-[1500px] px-6 py-12 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-4">

            {/* BRAND */}
            <div className="space-y-5 lg:col-span-1">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white shadow-sm">
                  <img
                    src={logoBg}
                    alt="HIVe logo"
                    className="h-9 w-9 object-contain"
                  />
                </div>

                <span className="text-xl font-black text-white">
                  HIVe
                </span>
              </div>

              <p className="max-w-[320px] text-sm leading-relaxed text-[#EFD8A5]/80">
                An HIV awareness and behavioral analytics platform powered by
                a mobile game and AI, promoting education without stigma.
              </p>
            </div>

            {/* PLATFORM LINKS */}
            <div>
              <h4 className="mb-4 font-extrabold text-white">
                Platform
              </h4>

              <ul className="space-y-3 text-sm text-[#EFD8A5]/75">
                <li>
                  <Link to="/" className="transition hover:text-[#EFAD32]">
                    Home
                  </Link>
                </li>
                <li>
                  <Link to={FEED_PATH} className="transition hover:text-[#EFAD32]">
                    Community
                  </Link>
                </li>
                <li>
                  <Link to="/play" className="transition hover:text-[#EFAD32]">
                    Play Game
                  </Link>
                </li>
                <li>
                  <Link to="/learn" className="transition hover:text-[#EFAD32]">
                    Learn HIV
                  </Link>
                </li>
                <li>
                  <Link to="/clinics" className="transition hover:text-[#EFAD32]">
                    Clinic Directory
                  </Link>
                </li>
              </ul>
            </div>

            {/* RESOURCES */}
            <div>
              <h4 className="mb-4 font-extrabold text-white">
                Resources
              </h4>

              <ul className="space-y-3 text-sm text-[#EFD8A5]/75">
                <li className="opacity-70">Frequently Asked Questions</li>
                <li className="opacity-70">Data Transparency</li>
                <li className="opacity-70">Accessibility</li>
              </ul>
            </div>

            {/* LEGAL */}
            <div>
              <h4 className="mb-4 font-extrabold text-white">
                Legal
              </h4>

              <ul className="space-y-3 text-sm text-[#EFD8A5]/75">
                <li className="opacity-70">Privacy Policy</li>
                <li className="opacity-70">Terms of Service</li>
                <li className="opacity-70">Contact</li>
              </ul>
            </div>
          </div>
        </div>

        {/* COPYRIGHT */}
        <div className="border-t border-white/10 bg-[#351004] py-5">
          <div className="mx-auto w-full max-w-[1500px] px-6 text-xs text-[#EFD8A5]/60 sm:px-8 lg:px-12">
            © 2026 HIVe. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}

export default CommunityProfile;
