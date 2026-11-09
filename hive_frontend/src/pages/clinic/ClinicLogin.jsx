import { useState, useEffect, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { getCookie, UserContext, API_BASE } from "../../UserContext.jsx";
import axios from "axios";
import { useMutation } from "@tanstack/react-query";
import { useGoogleReCaptcha } from "react-google-recaptcha-v3";
import logo from "../../assets/new_logo.png";
import emailIcon from "../../assets/email.png";
import passwordIcon from "../../assets/password.png";

function ClinicLogin() {
  const navigate = useNavigate();
  const { executeRecaptcha } = useGoogleReCaptcha();
  const { setUser } = useContext(UserContext);

  useEffect(() => {
    document.title = "Clinic Log-in | HIVe";
  }, []);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const mutation = useMutation({
    mutationFn: async () => {
      if (!executeRecaptcha) {
        throw new Error("reCAPTCHA not loaded. Please refresh the page.");
      }

      const recaptchaToken = await executeRecaptcha("login");

      const res = await axios.post(
        `${API_BASE}/auth_system/signin/`,
        { email, password, recaptcha_token: recaptchaToken },
        {
          headers: { "X-CSRFToken": getCookie("csrftoken") },
          withCredentials: true,
        },
      );
      return res;
    },
    onSuccess: (res) => {
      if (res.data && res.data.success) {
        const loggedInUser = res.data.user;

        const isClinic =
          Boolean(loggedInUser?.is_superuser) ||
          (Array.isArray(loggedInUser?.roles)
            ? loggedInUser.roles.some((role) =>
                String(role).toLowerCase().includes("clinic"),
              )
            : false);

        const isCommunity = Array.isArray(loggedInUser?.roles)
          ? loggedInUser.roles.some((role) =>
              String(role).toLowerCase().includes("community"),
            )
          : false;

        const isAdmin = Array.isArray(loggedInUser?.roles)
          ? loggedInUser.roles.some((role) =>
              String(role).toLowerCase().includes("admin"),
            )
          : false;

        if (isCommunity) {
          setError(
            "This account is registered as a Community account. Please use the Community Portal to sign in.",
          );
          return;
        }

        if (isAdmin) {
          setError(
            "This account is registered as an Admin account. Please use the Admin Portal to sign in.",
          );
          return;
        }

        if (!isClinic) {
          setError(
            "This account is not authorized to access the Clinic Portal.",
          );
          return;
        }

        setUser?.(loggedInUser);
        navigate("/clinic/dashboard");
      } else {
        setError(res?.data?.message || "Unexpected response from server.");
      }
    },
    onError: (err) => {
      if (err.response) {
        const data = err.response.data;
        setError(
          data?.message || "Login failed. Please check your credentials.",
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

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    if (!email) {
      setError("Email is required");
      setLoading(false);
      return;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Please enter a valid email address.");
      setLoading(false);
      return;
    }
    if (!password) {
      setError("Password is required");
      setLoading(false);
      return;
    }

    mutation.mutate();
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-6 bg-[#E5F5EA] font-[Poppins,_sans-serif]">
      <div className="w-full max-w-[500px]">
        {/* Form Container */}
        <div className="bg-white rounded-3xl px-8 py-10 shadow-lg">
          {/* Logo and Heading */}
          <div className="text-center mb-8">
            <div className="flex justify-center mb-4">
              <div className="flex h-12 w-16 items-center justify-center rounded-full bg-white shadow-sm overflow-hidden">
                <img
                  src={logo}
                  alt="HIVe Logo"
                  className="h-full w-full object-cover scale-150"
                />
              </div>
            </div>
            <h1 className="text-4xl font-bold text-[#2C473E] mb-2">
              Login to HIVe Clinic
            </h1>
            <p className="text-[#141414] font-medium text-base">
              Expert support for a happier, healthier you.
            </p>
          </div>

          <form className="space-y-5">
            {/* Email Field */}
            <div className="space-y-1.5">
              <label className="block text-[0.8rem] font-semibold text-[#4EBD6E]">
                Email
              </label>
              <div className="flex h-11 items-center gap-3 rounded-[22px] border border-[#4EBD6E] px-4 bg-[#E5F5EA]">
                <img
                  src={emailIcon}
                  alt="Email"
                  className="h-4.5 w-4.5 shrink-0"
                />
                <input
                  type="email"
                  placeholder="hive@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-transparent text-[0.85rem] font-semibold text-[#6F5D5F] outline-none placeholder:text-[#6F5D5F] placeholder:opacity-100"
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="space-y-1.5">
              <label className="block text-[0.8rem] font-semibold text-[#4EBD6E]">
                Password
              </label>
              <div className="flex h-11 items-center gap-3 rounded-[22px] border border-[#4EBD6E] px-4 bg-[#E5F5EA]">
                <img
                  src={passwordIcon}
                  alt="Password"
                  className="h-4.5 w-4.5 shrink-0"
                />
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="min-w-0 flex-1 bg-transparent text-[0.85rem] font-semibold text-[#6F5D5F] outline-none placeholder:text-[#6F5D5F] placeholder:opacity-100"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="flex items-center justify-center rounded p-1 text-[#666666] transition-colors hover:text-[#4EBD6E]"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      className="h-5 w-5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                    >
                      <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  ) : (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      className="h-5 w-5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                    >
                      <path d="M3 3l18 18" />
                      <path d="M9.88 9.88A3 3 0 0114.12 14.12" />
                      <path d="M10.66 6.28A9 9 0 0121 12c-2.5 4-7 6-9 6-1.06 0-2.06-.18-3-.5" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <div className="mt-1.5 flex items-center justify-end gap-4 px-1 text-sm font-semibold text-[#666666]">
              <button
                type="button"
                onClick={() => navigate("/clinic/forgot-password")}
                className="hover:text-[#4EBD6E]"
              >
                Forgot password?
              </button>
            </div>

            {/* Error Message */}
            {error && (
              <div className="text-red-600 text-sm text-center p-3 rounded-lg">
                {error}
              </div>
            )}

            {/* Login Button */}
            <button
              type="button"
              disabled={loading}
              onClick={handleLogin}
              className="mt-6 w-full rounded-full bg-[#4EBD6E] py-2.5 text-[0.9rem] font-semibold uppercase tracking-wide text-white shadow-[0_10px_0_rgba(0,0,0,0.15),0_12px_28px_rgba(78,189,110,0.35)] transition-transform hover:-translate-y-0.5 disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {loading ? "Signing in..." : "Login"}
            </button>

            <p className="pb-1 pt-4 text-center text-sm font-semibold text-[#666666]">
              Own a clinic?{" "}
              <button
                type="button"
                onClick={() => navigate("/clinic/signup")}
                className="font-semibold text-[#666666] hover:text-[#4EBD6E] hover:underline"
              >
                Register here
              </button>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}

export default ClinicLogin;
