import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getCookie, API_BASE } from "../../UserContext.jsx";
import axios from "axios";
import { useMutation } from "@tanstack/react-query";
import { useGoogleReCaptcha } from "react-google-recaptcha-v3";
import logo from "../../assets/logo.png";

function ClinicForgotPassword() {
  useEffect(() => {
    document.title = "Clinic Forgot Password | HIVe";
  }, []);

  const navigate = useNavigate();
  const { executeRecaptcha } = useGoogleReCaptcha();

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [error, setError] = useState("");

  const mutation = useMutation({
    mutationFn: async () => {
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
        setSuccessMessage(resp.data.message);
        setError("");
      }
    },
    onError: (err) => {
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
    if (!email) return setError("Email is required");

    setLoading(true);
    mutation.mutate();
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-6 bg-[#E5F5EA] font-[Poppins,_sans-serif]">
      <div className="w-full max-w-[500px]">
        <div className="bg-white rounded-3xl px-8 py-10 shadow-lg relative">
          <button
            type="button"
            onClick={() => navigate("/clinic")}
            className="absolute left-5 top-5 flex items-center gap-2 text-[#2C473E] hover:opacity-70 transition"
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

          <div className="text-center mb-8">
            <div className="flex justify-center mb-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white shadow-sm overflow-hidden">
                <img
                  src={logo}
                  alt="HIVe Logo"
                  className="h-full w-full object-cover scale-150"
                />
              </div>
            </div>

            <h1 className="text-4xl font-bold text-[#2C473E] mb-2">
              Forgot Password?
            </h1>
            <p className="text-[#141414] font-medium text-base">
              No worries! Enter your email and we'll send you an email to reset
              your password.
            </p>
          </div>

          <form className="space-y-6">
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-semibold text-[#4EBD6E]"
              >
                Email
              </label>
              <div className="flex h-11 items-center gap-3 rounded-[22px] border border-[#4EBD6E] px-4 bg-[#E5F5EA]">
                <input
                  id="email"
                  type="email"
                  placeholder="Enter your email"
                  className="w-full bg-transparent text-[0.85rem] font-semibold text-[#6F5D5F] outline-none placeholder:text-[#6F5D5F] placeholder:opacity-100"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setError("");
                    setSuccessMessage("");
                  }}
                />
              </div>
            </div>

            {error && (
              <div className="text-red-600 text-sm text-center p-3 rounded-lg">
                {error}
              </div>
            )}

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
              className="mt-6 w-full rounded-full bg-[#4EBD6E] py-2.5 text-[0.9rem] font-semibold uppercase tracking-wide text-white shadow-[0_10px_0_rgba(0,0,0,0.15),0_12px_28px_rgba(78,189,110,0.35)] transition-transform hover:-translate-y-0.5 disabled:opacity-70 disabled:cursor-not-allowed"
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
    </div>
  );
}

export default ClinicForgotPassword;
