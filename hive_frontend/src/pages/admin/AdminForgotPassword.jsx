import { useEffect, useState, useContext } from "react";
import { getCookie, UserContext, API_BASE } from "../../UserContext.jsx";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { useMutation } from "@tanstack/react-query";
import { useGoogleReCaptcha } from "react-google-recaptcha-v3";
import logo from "../../assets/hive_logo_circle_plain.png";

function AdminForgotPassword() {
  useEffect(() => {
    document.title = "Admin Forgot Password | HIVe";
  }, []);

  const navigate = useNavigate();
  const { executeRecaptcha } = useGoogleReCaptcha();

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [error, setError] = useState("");

  const mutation = useMutation({
    mutationFn: async () => {
      // Get reCAPTCHA token
      if (!executeRecaptcha) {
        throw new Error("reCAPTCHA not loaded. Please refresh the page.");
      }

      const recaptchaToken = await executeRecaptcha("forgot_password");

      const resp = await axios.post(
        `${API_BASE}/auth_system/forgot_password/`,
        { email, recaptcha_token: recaptchaToken },
        {
          headers: { "X-CSRFToken": getCookie("csrftoken") },
          withCredentials: true,
        },
      );
      return resp;
    },
    onSuccess: (resp) => {
      if (resp.data && resp.data.success) {
        // Backend returned success
        setSuccessMessage(resp.data.message);
        setError("");
      }
    },
    onError: (err) => {
      // Backend returned an error response
      if (err.response) {
        const data = err.response.data;
        setError(
          data.message || "Forgot password request failed. Please try again.",
        );
      } else if (err.request && !err.response) {
        setError("Please check your internet connection.");
      } else {
        setError("Server error. Please try again.");
      }
    },
    onSettled: () => {
      setLoading(false);
    },
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMessage("");
    setLoading(true);

    if (!email) {
      setError("Email is required");
      setLoading(false);
      return;
    }

    mutation.mutate();
  };

  return (
    <div className="min-h-screen bg-[#F0E1E1] px-6 py-10 font-['Poppins'] flex items-center justify-center">
      <div className="relative w-full max-w-[400px] rounded-[32px] bg-white/30 px-6 sm:px-10 pb-10 pt-16 shadow-[0_16px_40px_rgba(95,38,48,0.08)]">
        {/* Back Button */}
        <button
          onClick={() => navigate("/admin")}
          className="absolute left-6 top-6 flex items-center gap-2 text-[#8A1B1B] hover:opacity-70 transition"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
          <span className="text-sm font-medium">Back to login</span>
        </button>

        <div className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 flex h-16 w-16 items-center justify-center rounded-full bg-[#f5efef] shadow-sm overflow-hidden">
          <img
            src={logo}
            alt="HIVe logo"
            className="h-full w-full object-cover scale-100"
          />
        </div>

        <h1 className="mb-2 text-[24px] font-bold tracking-[-0.01em] text-[#8A1B1B]">
          Forgot Password?
        </h1>
        <p className="mb-7 text-sm text-[#6a4a4e]">
          No worries! Enter your email and we'll send you an email to reset your
          password.
        </p>

        <form className="space-y-5">
          <div>
            <label
              htmlFor="email"
              className="mb-2 block text-sm font-medium text-[#8A1B1B]"
            >
              Email
            </label>
            <input
              id="email"
              type="email"
              placeholder="you@example.com"
              className="h-11 w-full rounded-md border border-[#efe6e7] bg-[#fcf9f9] px-4 text-sm text-[#6a4a4e] placeholder:text-[#c6b9bb] focus:outline-none focus:ring-2 focus:ring-[#9e2127]/30"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setError("");
                setSuccessMessage("");
              }}
            />
          </div>

          {/* Error Message */}
          {error && (
            <div className="text-red-600 text-sm text-center p-3 rounded-lg">
              {error}
            </div>
          )}

          {/* Success Message */}
          {successMessage && (
            <div
              className="text-green-700 text-sm text-center p-3 rounded-lg"
              role="status"
              aria-live="polite"
            >
              {successMessage}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            onClick={handleSubmit}
            className="mt-1 h-11 w-full rounded-md bg-[#8A1B1B] text-base font-bold leading-none text-white transition hover:bg-[#771717] disabled:opacity-50"
          >
            {loading
              ? "Verifying email..."
              : successMessage
                ? "Didn't get your reset email? Tap here to resend it"
                : "Verify email"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default AdminForgotPassword;