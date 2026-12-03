import {
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { Link, useLocation } from "react-router-dom";
import { UserContext } from "../../UserContext";
import logoBg from "../../assets/new_logo.png";
import julsImg from "../../assets/juls.png"; // Juliana Tumulak
import zanImg from "../../assets/zan.png"; // Zandro Francis Delgado
import michImg from "../../assets/mich.png"; // Michelle Lopez
import sheenImg from "../../assets/sheen.png"; // Rosheen Sagadsad

//----------------------------------------------------------------

const FONT_IMPORT =
  "@import url('https://fonts.googleapis.com/css2?family=Fredoka:wght@400;500;600;700&family=Lilita+One&display=swap');";

const FOOTER_CSS = `
.f-head{font-family:'Lilita One','Fredoka',cursive;letter-spacing:.02em}
.f-body{font-family:'Fredoka',system-ui,sans-serif}
@keyframes hive-pop{from{opacity:0;transform:scale(.92) translateY(16px)}to{opacity:1;transform:none}}
.hive-pop{animation:hive-pop .35s both cubic-bezier(.34,1.56,.64,1)}
@keyframes hive-page{from{opacity:0;transform:translateX(14px)}to{opacity:1;transform:none}}
.hive-page{animation:hive-page .28s both ease-out}

/* ---------- FOOTER ANIMATIONS ---------- */

/* scroll reveal: slides up when the footer comes into view */
.f-reveal{opacity:0;transform:translateY(38px);transition:opacity .75s ease,transform .75s cubic-bezier(.22,1,.36,1)}
.f-reveal.is-in{opacity:1;transform:none}

/* moving gradient bar on top of the footer */
@keyframes foot-bar{0%{background-position:0% 50%}100%{background-position:200% 50%}}
.foot-bar{background-size:200% 100%;animation:foot-bar 5s linear infinite}

/* slow glowing blobs in the footer background */
@keyframes foot-glow{0%,100%{opacity:.35;transform:scale(1) translateY(0)}50%{opacity:.65;transform:scale(1.12) translateY(-12px)}}
.foot-glow{animation:foot-glow 6s ease-in-out infinite}

/* logo badge floats gently and shines */
@keyframes foot-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}
.foot-float{animation:foot-float 4s ease-in-out infinite}
@keyframes foot-shine{0%,60%{left:-70%}100%{left:130%}}
.foot-shine{position:relative;overflow:hidden}
.foot-shine::after{content:"";position:absolute;top:0;left:-70%;width:40%;height:100%;pointer-events:none;
  background:linear-gradient(120deg,transparent,rgba(255,255,255,.6),transparent);
  transform:skewX(-20deg);animation:foot-shine 3.8s ease-in-out infinite}

/* little pulsing dot before each column title */
@keyframes foot-ping{0%{transform:scale(1);opacity:.7}80%,100%{transform:scale(2.5);opacity:0}}
.foot-ping{animation:foot-ping 2s cubic-bezier(0,0,.2,1) infinite}

/* links: underline grows from the left on hover */
.foot-link{position:relative}
.foot-link::after{content:"";position:absolute;left:0;bottom:-2px;height:2px;width:100%;
  background:linear-gradient(90deg,#EFAD32,#E60002);transform:scaleX(0);transform-origin:left;
  transition:transform .35s cubic-bezier(.22,1,.36,1)}
.foot-link:hover::after,.foot-link:focus-visible::after{transform:scaleX(1)}

/* back to top: soft bounce + pulsing ring while visible */
@keyframes foot-bounce{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
.foot-bounce{animation:foot-bounce 1.8s ease-in-out infinite}
@keyframes foot-ring{
  0%,100%{box-shadow:0 5px 0 rgba(72,23,6,.4),0 0 0 0 rgba(239,173,50,.65)}
  60%{box-shadow:0 5px 0 rgba(72,23,6,.4),0 0 0 14px rgba(239,173,50,0)}
}
.foot-ring{animation:foot-ring 2.4s ease-out infinite}

/* developer thank-you: beating heart + gently bobbing avatars */
@keyframes foot-heart{0%,100%{transform:scale(1)}20%{transform:scale(1.28)}40%{transform:scale(1)}60%{transform:scale(1.18)}}
.foot-heart{display:inline-block;animation:foot-heart 1.8s ease-in-out infinite}
@keyframes dev-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}
.dev-avatar{animation:dev-bob 3.6s ease-in-out infinite}
.dev-chip{transition:transform .3s cubic-bezier(.34,1.56,.64,1),background-color .3s ease,border-color .3s ease}
.dev-chip:hover{transform:translateY(-4px) scale(1.04)}

@media (prefers-reduced-motion:reduce){
  .hive-pop,.hive-page,.foot-bar,.foot-glow,.foot-float,.foot-ping,.foot-bounce,.foot-ring,.foot-heart,.dev-avatar{animation:none}
  .f-reveal{opacity:1;transform:none;transition:none}
  .foot-shine::after{animation:none;display:none}
  .foot-link::after{transition:none}
  .dev-chip{transition:none}
  .dev-chip:hover{transform:none}
}
`;

const POP =
  "transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:scale-105 active:scale-95";

const CONTACT_EMAIL = "hive.devdynamos@gmail.com";
// Opens a ready-to-write Gmail message in a new tab. This works even when the
// computer has no default mail app set up (which is why plain mailto: links
// did nothing).
const CONTACT_COMPOSE_URL = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
  CONTACT_EMAIL
)}&su=${encodeURIComponent("HIVe inquiry")}`;

/*
  PLATFORM LINKS
  One single list used on EVERY page, so the Platform column looks the same.
  Only the "Community" link changes, so each visitor stays on their own side:
    - member community  -> /community
    - public community  -> /public-community
*/
const MEMBER_COMMUNITY_PATH = "/community";
const PUBLIC_COMMUNITY_PATH = "/public-community";

const getPlatformLinks = (communityPath) => [
  { to: "/", label: "Home" },
  { to: communityPath, label: "Community" },
  { to: "/play", label: "Play Game" },
  { to: "/learn", label: "Learn HIV" },
  { to: "/clinics", label: "Clinic Directory" },
];

/*
  Which community should the footer open?
  1. Already on a community page -> stay on that same side.
  2. Any other page -> logged in: member community, otherwise: public community.
*/
const getCommunityPath = (pathname, user) => {
  const isUnder = (base) => pathname === base || pathname.startsWith(`${base}/`);

  if (isUnder(PUBLIC_COMMUNITY_PATH)) return PUBLIC_COMMUNITY_PATH;
  if (isUnder(MEMBER_COMMUNITY_PATH)) return MEMBER_COMMUNITY_PATH;
  return user ? MEMBER_COMMUNITY_PATH : PUBLIC_COMMUNITY_PATH;
};

/*
  DEVELOPERS (thank-you strip in the footer)
  Add or remove a person here and the footer updates by itself.
  `tone` is the avatar color (all from the HIVe palette).
*/
const DEVELOPERS = [
  {
    name: "Juliana Tumulak",
    role: "Project Manager",
    role2: "Game Developer",
    img: julsImg,
    bg: "bg-[#F7CA60]",
  },
  {
    name: "Zandro Francis Delgado",
    role: "Game Developer",
    role2: "",
    img: zanImg,
    bg: "bg-[#E28D26]",
  },
  {
    name: "Michelle Lopez",
    role: "Web Developer",
    img: michImg,
    bg: "bg-[#CA571F]",
  },
  {
    name: "Rosheen Sagadsad",
    role: "Web Developer",
    img: sheenImg,
    bg: "bg-[#EFAD32]",
  },
];

/* ------------------------------------------------------------------ */
/* TEXT (one string per page)                                         */
/* Line types: "Q: " question, "- " bullet, "1. TITLE" heading        */
/* ------------------------------------------------------------------ */

const FAQ_PAGES = [
  `Last Updated: November 14, 2026

Frequently Asked Questions

Q: What is HIVe: Crossroads?
HIVe: Crossroads is a story-driven game, made by HIVe DevDynamos, that raises awareness about HIV and helps reduce stigma. Your choices in the game shape the story.

Q: Is the game free?
Yes. The game is free to play.`,

  `Q: Do I need to create an account?
No. You can play anonymously without a personal account.

Q: What information does the game ask for?
Only a nickname, age, sex, and location. This information is required to play.

Q: Should I use my real name?
No. Please use a nickname, and do not enter your real name or other identifying details.`,

  `Q: Is the game medical advice?
No. The game is for education only. It does not diagnose, treat, or replace the guidance of a doctor, nurse, counselor, or other health professional.

Q: Where can I get tested or find support?
Use the Clinic Directory on this website to find testing, counseling, and treatment services. You can also talk to a licensed healthcare provider.`,

  `Q: Are the characters and stories real?
No. The game is a work of fiction made for education and storytelling.

Q: How is my information used?
See the Privacy Policy and Data Transparency pages in the footer.

Q: I have another question. Who do I contact?
Email us at:

${CONTACT_EMAIL}`,
];

const TRANSPARENCY_PAGES = [
  `Last Updated: November 14, 2026

Data Transparency

This page explains in simple terms what data HIVe collects, how it is used, and what is shown publicly.`,

  `1. WHAT WE COLLECT

When you play, the game asks for:
- Nickname
- Age
- Sex
- Location

We do not ask for your real name, email address, or contact details to play.

We do not ask for or record your health status or medical history.`,

  `2. WHY WE COLLECT IT

We use this information to:
- Manage game sessions.
- Support game functionality.
- Understand, in aggregated form, who plays the game so we can improve it.

We do not use it to identify you personally, and we do not use it for advertising.`,

  `3. WHAT IS SHOWN PUBLICLY

Our public pages only show aggregated, privacy-safe information, such as overall risk distribution, behavioral patterns, and demographic trends, where no individual can be identified.

The HIV/AIDS statistics shown on the Community page come from the DOH Regional Epidemiology and Surveillance Unit.`,

  `4. SHARING

We do not sell players' personal information.

We do not share it with third parties, except:
- When required by law or a lawful request from authorities.
- In anonymized or aggregated form, where no individual can be identified.

5. YOUR RIGHTS

Under the Data Privacy Act of 2012 (RA 10173), you may ask to access, correct, or delete your information, or withdraw your consent. Read the full Privacy Policy for details.

Questions about your data? Email:

${CONTACT_EMAIL}`,
];

const ACCESSIBILITY_PAGES = [
  `Last Updated: November 14, 2026

Accessibility

HIVe wants everyone to be able to learn about HIV without barriers. We are still improving, and we welcome your feedback.`,

  `1. HOW WE HELP

- The website adjusts to phones, tablets, and computers.
- Images carry descriptive text for screen readers where they have meaning.
- Buttons and links have clear labels.
- Pop-up windows can be closed with the Esc key.
- In Privacy Policy, Terms, FAQ, and similar windows, the left and right arrow keys change pages.`,

  `2. MOTION AND READABILITY

- If your device is set to reduce motion, our animations are turned off.
- Text uses a clear, rounded font and high-contrast colors on dark and light backgrounds.
- You can zoom the page in your browser without losing content.`,

  `3. FOUND A PROBLEM?

If something on our website or game is hard to use, please tell us what page you were on and what happened. We will do our best to fix it.

Email us at:

${CONTACT_EMAIL}`,
];

const PRIVACY_PAGES = [
  `Last Updated: November 9, 2026

Welcome to HIVe: Crossroads!

We respect your privacy and are committed to being transparent about how information is handled when you use our game.

By playing, you acknowledge that you have read and understood this Privacy Policy.`,

  `1. INFORMATION WE COLLECT

Players can play anonymously without creating a personal account.

The game asks for only the following:
- Nickname
- Age
- Sex
- Location

This information is required to play.`,

  `1. INFORMATION WE COLLECT (continued)

We do not ask for your real name, email address, or contact details to play.

We do not ask for or record your health status or medical history.

Please do not enter your real name or other identifying details as your nickname.`,

  `2. HOW WE USE YOUR INFORMATION

We use collected information to:
- Manage game sessions.
- Support game functionality.
- Maintain player session information.
- Understand, in aggregated form, who plays the game so we can improve it.

We do not use your information to identify you personally, and we do not use it for advertising.`,

  `3. LEGAL BASIS AND CONSENT

We collect this information with your consent. By entering it and continuing to play, you agree to its collection and use as described in this policy.

Because this information is required to play, please do not play if you are not comfortable providing it.

4. DATA STORAGE AND SECURITY

Information is stored in our game database.

We take reasonable organizational and technical measures to protect collected information from unauthorized access, loss, misuse, or disclosure.`,

  `No system is completely secure, so we cannot guarantee absolute security.

5. DATA RETENTION

We keep information only as long as needed to support the game and its purposes.

6. INFORMATION SHARING

We do not sell players' personal information.

We do not share it with third parties, except:
- When required by law or a lawful request from authorities.
- In anonymized or aggregated form, where no individual can be identified.`,

  `7. CHILDREN AND MINORS

This game may be played by young people.

8. YOUR RIGHTS

Under the Data Privacy Act of 2012 (RA 10173), you have the right to:
- Be informed about how your information is used.
- Access the information we hold about you.
- Correct inaccurate information.
- Request deletion of your information.
- Object to or withdraw consent for its use.

Withdrawing consent or requesting deletion may mean you can no longer play, since this information is required.`,

  `Because play is anonymous, we may ask for your nickname and session details to find your record.

9. POLICY UPDATES

We may update this Privacy Policy as our game changes. The date at the top shows when it was last revised.

Players are encouraged to review this policy periodically.

10. CONTACT US

For privacy-related questions or requests, contact:

HIVe DevDynamos
${CONTACT_EMAIL}`,
];

const TERMS_PAGES = [
  `Last Updated: November 9, 2026

Welcome to HIVe: Crossroads!

By downloading, accessing, or playing this game, you agree to these Terms of Service. If you do not agree, please do not play.

These Terms should be read together with our Privacy Policy.`,

  `1. ABOUT THE GAME

HIVe: Crossroads is a narrative game created by HIVe DevDynamos to raise awareness about HIV and reduce stigma.

The game is a work of fiction. Its characters, stories, and events are made up for educational and storytelling purposes. Any resemblance to real people is coincidental.`,

  `2. WHO MAY PLAY

The game is open to players of different ages.

Some themes in the game deal with health, relationships, and discrimination. Player discretion is advised.`,

  `3. EDUCATIONAL PURPOSE ONLY

This game is not medical advice. It does not diagnose, treat, or replace the guidance of a doctor, nurse, counselor, or other health professional.

If you have questions about HIV, testing, prevention, or treatment, please consult a licensed healthcare provider or a trusted local health facility.`,

  `4. ANONYMOUS PLAY

You can play without creating a personal account.

Before playing, the game asks for a nickname, age, sex, and location. This information is required to play and is handled as described in our Privacy Policy.

Please do not use your real name as your nickname.`,

  `5. PLAYER CONDUCT

When using the game, you agree not to:
- Use a nickname that is offensive, hateful, or discriminatory.
- Use a nickname that contains someone else's real name or personal details.
- Cheat, tamper with, or exploit the game or its database.
- Copy, modify, reverse engineer, or distribute the game without permission.
- Use the game to harass, shame, or discriminate against anyone.

We may remove or reset entries that violate these rules.`,

  `6. INTELLECTUAL PROPERTY

The original story, characters, artwork, and code of the game belong to HIVe DevDynamos or its respective creators.

Some music, sound effects, 3D models, and brand-related assets in the game are owned by third parties. All rights to that content remain with their respective owners.`,

  `7. AVAILABILITY

We try to keep the game running smoothly, but we do not guarantee that it will always be available, error-free, or free from interruptions.

8. DISCLAIMER

The game is provided as is and as available, without warranties of any kind, whether express or implied.`,

  `9. LIMITATION OF LIABILITY

To the fullest extent allowed by law, HIVe DevDynamos is not liable for any loss or damage arising from your use of, or inability to use, the game.

Nothing in these Terms limits any rights you have under Philippine law that cannot be waived.

10. CHANGES AND TERMINATION

We may update these Terms or change, suspend, or discontinue the game at any time. The date at the top shows when the Terms were last revised.

Continuing to play after changes means you accept the updated Terms.`,

  `11. GOVERNING LAW

These Terms are governed by the laws of the Republic of the Philippines.

12. CONTACT US

For questions about these Terms, contact:

HIVe DevDynamos
${CONTACT_EMAIL}`,
];

const DOCS = {
  faq: { title: "FAQ", pages: FAQ_PAGES },
  transparency: { title: "Data Transparency", pages: TRANSPARENCY_PAGES },
  accessibility: { title: "Accessibility", pages: ACCESSIBILITY_PAGES },
  privacy: { title: "Privacy Policy", pages: PRIVACY_PAGES },
  terms: { title: "Terms of Service", pages: TERMS_PAGES },
};

/*
  Email address: clicking it opens a Gmail compose window in a new tab.
*/
function EmailLink({ email, linkClass = "" }) {
  return (
    <a
      href={CONTACT_COMPOSE_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={`break-all underline underline-offset-2 ${linkClass}`}
    >
      {email}
    </a>
  );
}

const HEADING_RE = /^\d+\.\s+[A-Z0-9 ,&'-]+(\s\(continued\))?$/;
const EMAIL_RE = /^\S+@\S+\.\S+$/;

function LegalLine({ line }) {
  if (!line.trim()) return <div className="h-2" />;

  if (HEADING_RE.test(line.trim())) {
    return (
      <h4 className="f-head mt-1 text-xl text-[#B2200F] sm:text-2xl">{line}</h4>
    );
  }

  if (line.startsWith("Last Updated:")) {
    return (
      <p className="text-sm font-semibold italic text-[#CA571F]">{line}</p>
    );
  }

  if (line.startsWith("Q: ")) {
    return (
      <h4 className="f-head mt-1 break-words text-lg text-[#B2200F] sm:text-xl">
        {line.slice(3)}
      </h4>
    );
  }

  if (line.startsWith("- ")) {
    return (
      <p className="flex items-start gap-2 text-sm font-medium leading-relaxed text-[#5F2609] sm:text-base">
        <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-gradient-to-br from-[#EFAD32] to-[#B2200F]" />
        <span className="min-w-0 break-words">{line.slice(2)}</span>
      </p>
    );
  }

  if (EMAIL_RE.test(line.trim())) {
    return (
      <p className="text-sm font-semibold text-[#5F2609] sm:text-base">
        <EmailLink email={line.trim()} linkClass="text-[#B2200F]" />
      </p>
    );
  }

  return (
    <p className="break-words text-sm font-medium leading-relaxed text-[#5F2609] sm:text-base">
      {line}
    </p>
  );
}

/*
  MODAL SIZE
  Every page of the document is laid out in the SAME grid cell and only
  the current page is visible. The body is therefore always as tall as the
  longest page, so:
    - there is no big empty gap (it is only as tall as it needs to be)
    - the window never grows, shrinks or jumps when you press Next / Prev
  On very small screens the body scrolls if the longest page is too tall.
*/
function LegalModal({ docKey, onClose }) {
  const doc = DOCS[docKey];
  const [page, setPage] = useState(0);
  const total = doc.pages.length;

  useEffect(() => {
    setPage(0);
  }, [docKey]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") setPage((p) => Math.min(total - 1, p + 1));
      if (e.key === "ArrowLeft") setPage((p) => Math.max(0, p - 1));
    };

    document.addEventListener("keydown", onKey);

    // Lock only vertical page scroll (keeps any sideways lock intact).
    const prevOverflowY = document.body.style.overflowY;
    document.body.style.overflowY = "hidden";

    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflowY = prevOverflowY;
    };
  }, [onClose, total]);

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center overscroll-contain bg-[#2a0d04]/80 p-3 backdrop-blur-sm sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={doc.title}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="hive-pop relative flex max-h-[92dvh] w-full max-w-[640px] flex-col overflow-hidden rounded-[26px] border-4 border-white bg-[#FFF8E6] text-[#481706] shadow-[0_12px_0_rgba(0,0,0,0.3)]"
      >
        {/* header */}
        <div className="flex shrink-0 items-center justify-between gap-3 bg-gradient-to-r from-[#481706] via-[#5F2609] to-[#B2200F] px-5 py-4">
          <h3 className="f-head text-2xl text-white sm:text-3xl">
            {doc.title}
          </h3>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-white bg-[#B2200F] text-xl font-bold text-white shadow-lg ${POP}`}
          >
            ×
          </button>
        </div>

        {/* page body: all pages share one grid cell = fixed size */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-7">
          <div className="grid min-h-full">
            {doc.pages.map((text, i) => {
              const active = i === page;

              return (
                <div
                  key={i}
                  aria-hidden={!active}
                  className={`col-start-1 row-start-1 flex flex-col justify-center space-y-1 ${
                    active ? "hive-page" : "invisible pointer-events-none"
                  }`}
                >
                  {text.split("\n").map((line, n) => (
                    <LegalLine key={n} line={line} />
                  ))}
                </div>
              );
            })}
          </div>
        </div>

        {/* pager */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-t-2 border-dashed border-[#CA571F]/40 bg-[#F7CA60]/50 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            disabled={page === 0}
            className={`f-head rounded-full border-2 border-white bg-gradient-to-b from-[#CA571F] to-[#B2200F] px-4 py-1.5 text-base text-white shadow-[0_3px_0_rgba(72,23,6,0.35)] disabled:cursor-not-allowed disabled:opacity-40 ${POP}`}
          >
            ‹ Prev
          </button>

          <span className="text-center text-xs font-bold text-[#5F2609] sm:text-sm">
            Page {page + 1} of {total}
          </span>

          {page === total - 1 ? (
            <button
              type="button"
              onClick={onClose}
              className={`f-head rounded-full border-2 border-white bg-gradient-to-b from-[#481706] to-[#2a0d04] px-4 py-1.5 text-base text-[#F7CA60] shadow-[0_3px_0_rgba(72,23,6,0.35)] ${POP}`}
            >
              Done
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(total - 1, p + 1))}
              className={`f-head rounded-full border-2 border-white bg-gradient-to-b from-[#CA571F] to-[#B2200F] px-4 py-1.5 text-base text-white shadow-[0_3px_0_rgba(72,23,6,0.35)] ${POP}`}
            >
              Next ›
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* FooterReveal: slides up / fades in when scrolled into view          */
/* ------------------------------------------------------------------ */

function FooterReveal({ children, className = "", delay = 0 }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setShown(true);
      return undefined;
    }
    const io = new IntersectionObserver(
      ([entry]) => setShown(entry.isIntersecting),
      { threshold: 0.12 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`f-reveal ${shown ? "is-in" : ""} ${className}`}
      style={{ transitionDelay: shown ? `${delay}ms` : "0ms" }}
    >
      {children}
    </div>
  );
}

/* column title with a pulsing dot */
function ColumnTitle({ children }) {
  return (
    <h4 className="f-head mb-3 flex items-center gap-2 text-xl uppercase tracking-wide text-[#E28D26]">
      <span className="relative flex h-2.5 w-2.5">
        <span className="foot-ping absolute inline-flex h-full w-full rounded-full bg-[#EFAD32]" />
        <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#EFAD32]" />
      </span>
      {children}
    </h4>
  );
}

/* ------------------------------------------------------------------ */
/* DEVELOPER THANK-YOU STRIP                                          */
/* A glass panel with a heartfelt line + one chip per developer.      */
/* ------------------------------------------------------------------ */

function DeveloperModal({ onClose }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };

    document.addEventListener("keydown", onKey);

    const prevOverflowY = document.body.style.overflowY;
    document.body.style.overflowY = "hidden";

    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflowY = prevOverflowY;
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center overscroll-contain bg-[#2a0d04]/80 p-3 backdrop-blur-sm sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Meet the Developers"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="hive-pop relative flex max-h-[92dvh] w-full max-w-[1040px] flex-col overflow-hidden rounded-[28px] border-4 border-white bg-[#FFF8E6] text-[#481706] shadow-[0_12px_0_rgba(0,0,0,0.3)]"
      >
        {/* close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className={`absolute right-3 top-3 z-20 flex h-10 w-10 items-center justify-center rounded-full border-2 border-white bg-[#B2200F] text-xl font-bold text-white shadow-lg sm:right-4 sm:top-4 ${POP}`}
        >
          ×
        </button>

        {/* body */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-8 pt-8 sm:px-8 sm:pb-10 sm:pt-10">
          {/* title block */}
          <div className="text-center">
            <span className="inline-block rounded-full border border-[#CA571F]/30 bg-white px-4 py-1 text-xs font-bold text-[#5F2609] shadow-sm">
              Team
            </span>
            <h3 className="f-head mx-auto mt-3 max-w-[640px] text-[26px] leading-tight text-[#481706] sm:text-[38px]">
              Meet the minds behind HIVe
            </h3>
            <p className="mx-auto mt-2 max-w-[520px] text-sm font-medium text-[#5F2609]/80 sm:text-base">
              Thank you to the team who designed, built, and cared for every
              choice in this game.
            </p>
          </div>

          {/* team cards */}
          <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:mt-10 lg:grid-cols-4 lg:gap-x-6">
            {DEVELOPERS.map((dev) => (
              <li key={dev.name} className="dev-chip text-center">
                {/* arch-shaped photo frame */}
                <div
                  className={`relative mx-auto aspect-[3/4] w-full overflow-hidden rounded-b-[28px] rounded-t-[999px] ${dev.bg}`}
                >
                  <img
                    src={dev.img}
                    alt={dev.name}
                    loading="lazy"
                    draggable={false}
                    className="absolute inset-0 h-full w-full object-cover object-top"
                  />
                </div>

                <h4 className="f-head mt-4 text-[17px] leading-tight text-[#481706] sm:text-[20px]">
                  {dev.name}
                </h4>
                <p className="mt-1 text-[13px] font-semibold text-[#CA571F] sm:text-sm">
                  {dev.role}
                </p>
                {dev.role2 && (
                  <p className="text-[12px] font-medium text-[#5F2609]/70 sm:text-[13px]">
                    {dev.role2}
                  </p>
                )}
              </li>
            ))}
          </ul>

          <p className="mt-8 text-center text-xs font-bold uppercase tracking-[0.18em] text-[#CA571F]">
            Team HIVe DevDynamos
          </p>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* FOOTER (+ pop-ups + back to top)                                   */
/* ------------------------------------------------------------------ */

// NOTE: no `platformLinks` prop any more. Any page that still passes one
// (for example CommunityPageShell) is ignored. Only the Community link
// changes, based on the current page and login (see getCommunityPath).
function PublicFooter() {
  const [openDoc, setOpenDoc] = useState(null);
  const [showTop, setShowTop] = useState(false);
  const location = useLocation();

  // Logged-in user (null for public visitors). Safe even if there is no provider.
  const user = useContext(UserContext)?.user ?? null;
  const platformLinks = getPlatformLinks(
    getCommunityPath(location.pathname, user)
  );

  const closeDoc = useCallback(() => setOpenDoc(null), []);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 500);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  /*
    Platform links always land on the FIRST section of the page:
    - same page  -> no navigation happens, so we smoothly scroll back to the top
    - other page -> we let the router navigate and jump to the top right away,
                    so the new page opens at its first section
  */
  const handlePlatformClick = (event, to) => {
    const samePage =
      location.pathname.replace(/\/+$/, "") === to.replace(/\/+$/, "");

    if (samePage) {
      event.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  };

  const linkBtn =
    "foot-link inline-block text-left transition-all duration-300 hover:translate-x-2 hover:text-[#E28D26]";

  const docButton = (key, label) => (
    <li key={key}>
      <button type="button" onClick={() => setOpenDoc(key)} className={linkBtn}>
        {label}
      </button>
    </li>
  );

  return (
    <>
      <style>{FONT_IMPORT}</style>
      <style>{FOOTER_CSS}</style>

      <footer className="f-body relative w-full max-w-full overflow-x-clip bg-gradient-to-r from-[#2a0d04] via-[#3a1205] to-[#481706] text-white">
        {/* moving gradient bar */}
        <div
          className="foot-bar h-1.5 w-full bg-gradient-to-r from-[#EFAD32] via-[#E28D26] to-[#E60002]"
          style={{
            backgroundImage:
              "linear-gradient(90deg,#EFAD32,#E28D26,#E60002,#E28D26,#EFAD32)",
          }}
        />

        {/* glowing background blobs */}
        <div className="foot-glow pointer-events-none absolute -left-20 top-10 h-64 w-64 rounded-full bg-[#CA571F]/40 blur-3xl" />
        <div
          className="foot-glow pointer-events-none absolute -right-20 bottom-10 h-72 w-72 rounded-full bg-[#B2200F]/35 blur-3xl"
          style={{ animationDelay: "2s" }}
        />

        <div className="relative z-10 mx-auto w-full max-w-[1600px] px-5 py-10 sm:px-8 lg:px-12 lg:py-12">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-4 lg:gap-12">
            <FooterReveal className="space-y-5">
              <div className="foot-float w-[190px]">
                <div
                  className="foot-shine flex h-16 w-[190px] items-center bg-gradient-to-r from-[#EFAD32] to-[#E28D26] pl-4"
                  style={{ clipPath: "polygon(0 0, 100% 0, 84% 100%, 0 100%)" }}
                >
                  <img
                    src={logoBg}
                    alt="HIVe"
                    className="h-14 w-auto object-contain"
                  />
                </div>
              </div>

              <p className="max-w-[340px] text-base leading-relaxed text-white/80">
                An HIV awareness and behavioral analytics platform powered by a
                mobile game and AI promoting education without stigma.
              </p>
            </FooterReveal>

            <div className="lg:col-span-3">
              <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">
                <FooterReveal delay={120}>
                  <ColumnTitle>Platform</ColumnTitle>
                  <ul className="space-y-2 text-base font-medium text-white">
                    {platformLinks.map((l) => (
                      <li key={`${l.to}-${l.label}`}>
                        <Link
                          to={l.to}
                          onClick={(event) => handlePlatformClick(event, l.to)}
                          className={linkBtn}
                        >
                          {l.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </FooterReveal>

                <FooterReveal delay={240}>
                  <ColumnTitle>Resources</ColumnTitle>
                  <ul className="space-y-2 text-base font-medium text-white/80">
                    {docButton("faq", "FAQ")}
                    {docButton("transparency", "Data Transparency")}
                    {docButton("accessibility", "Accessibility")}
                    {docButton("developers", "Meet the Developers")}
                  </ul>
                </FooterReveal>

                <FooterReveal delay={360}>
                  <ColumnTitle>Legal</ColumnTitle>
                  <ul className="space-y-2 text-base font-medium text-white/80">
                    {docButton("privacy", "Privacy Policy")}
                    {docButton("terms", "Terms of Service")}

                    {/* Contact Us: opens Gmail compose */}
                    <li>
                      <a
                        href={CONTACT_COMPOSE_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={linkBtn}
                      >
                        Contact Us
                      </a>
                      <span className="mt-0.5 block text-sm">
                        <EmailLink
                          email={CONTACT_EMAIL}
                          linkClass="font-semibold text-[#F7CA60] transition-colors duration-300 hover:text-[#E28D26]"
                        />
                      </span>
                    </li>
                  </ul>
                </FooterReveal>
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 border-t border-[#E28D26]/30 bg-[#1a0803] py-4">
          <FooterReveal delay={450}>
            <div className="mx-auto flex w-full max-w-[1600px] flex-wrap items-center justify-between gap-x-4 gap-y-1 px-5 text-sm text-white/60 sm:px-8 lg:px-12">
              <span>© 2026 HIVe. All rights reserved.</span>
              <button
                type="button"
                onClick={() => setOpenDoc("developers")}
                className="foot-link inline-flex items-center gap-1.5 transition-colors duration-300 hover:text-[#F7CA60]"
              >
                Made with
                <span className="foot-heart text-[#E60002]" aria-hidden="true">♥</span>
                by HIVe DevDynamos
              </button>
            </div>
          </FooterReveal>
        </div>
      </footer>

      {openDoc === "developers" && <DeveloperModal onClose={closeDoc} />}
      {openDoc && openDoc !== "developers" && (
        <LegalModal docKey={openDoc} onClose={closeDoc} />
      )}

      {/* BACK TO TOP: fixed to the LEFT edge */}
      <button
        type="button"
        aria-label="Back to top"
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        className={`f-head fixed bottom-4 left-4 z-40 flex h-12 w-12 items-center justify-center rounded-full border-4 border-[#F7CA60] bg-gradient-to-br from-[#F7CA60] to-[#EFAD32] text-2xl text-[#481706] shadow-[0_5px_0_rgba(72,23,6,0.4)] sm:bottom-8 sm:left-8 sm:h-16 sm:w-16 sm:text-4xl ${POP} ${
          showTop
            ? "foot-ring translate-y-0 opacity-100"
            : "pointer-events-none translate-y-6 opacity-0"
        }`}
      >
        <span className={showTop ? "foot-bounce block" : "block"}>↑</span>
      </button>
    </>
  );
}

export default PublicFooter;