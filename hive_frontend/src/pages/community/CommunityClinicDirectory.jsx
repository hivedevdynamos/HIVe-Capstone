import PublicClinicDirectory from "../public/PublicClinicDirectory";

/*
  The Community clinic directory is the Public page with isCommunity turned on.
  Anything you change in PublicClinicDirectory.jsx (layout, cards, guide map,
  search, booking form) shows up here automatically.

  isCommunity changes only:
    - booking goes to /public_hive/appointments/ (signed in, with CSRF)
    - the form asks for email + name + contact number
    - footer "Community" link points to /community
    - separate saved clinics / appointments storage on this device
*/
function CommunityClinicDirectory() {
  return <PublicClinicDirectory isCommunity />;
}

export default CommunityClinicDirectory;
