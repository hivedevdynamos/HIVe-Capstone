import PublicLearnHIV from "../public/PublicLearnHIV";

/*
  Footer "Platform" links for the community side.
  They follow the community navbar: Community, Home, Learn HIV,
  Clinic Directory, Profile.
  NOTE: change the `to` paths below if your community routes are different.
*/
const communityPlatformLinks = [
  { to: "/community", label: "Community" },
  { to: "/home", label: "Home" },
  { to: "/learn", label: "Learn HIV" },
  { to: "/clinics", label: "Clinic Directory" },
  { to: "/profile", label: "Profile" },
];

function CommunityLearnHIV() {
  return <PublicLearnHIV platformLinks={communityPlatformLinks} navOffset="0px" />;
}

export default CommunityLearnHIV;