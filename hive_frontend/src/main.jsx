import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { GoogleReCaptchaProvider } from "react-google-recaptcha-v3";
import { UserProvider } from "./UserContext.jsx";
import BrowserSecurityGuards from "./BrowserSecurityGuards.jsx";

const queryClient = new QueryClient();
const RECAPTCHA_SITE_KEY = import.meta.env.VITE_RECAPTCHA_SITE_KEY;

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <GoogleReCaptchaProvider reCaptchaKey={RECAPTCHA_SITE_KEY}>
      <QueryClientProvider client={queryClient}>
        <UserProvider>
          <BrowserSecurityGuards />
          <App />
        </UserProvider>
      </QueryClientProvider>
    </GoogleReCaptchaProvider>
  </StrictMode>,
);
