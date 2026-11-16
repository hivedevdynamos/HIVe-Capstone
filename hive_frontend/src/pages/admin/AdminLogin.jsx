import { useEffect, useState, useContext } from "react";
import { getCookie, UserContext, API_BASE } from "../../UserContext.jsx";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { useMutation } from "@tanstack/react-query";
import { useGoogleReCaptcha } from "react-google-recaptcha-v3";
import logo from "../../assets/hive_logo_circle_plain.png";
import DisabledAccountNotice from "../../components/admin/auth/DisabledAccountNotice.jsx";

function Login() {
  useEffect(() => {
    document.title = "Admin Log-in | HIVe";
  }, []);

  const navigate = useNavigate();
  const { executeRecaptcha } = useGoogleReCaptcha();
  const { setUser } = useContext(UserContext);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [disabledEmail, setDisabledEmail] = useState("");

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

        const isAdmin =
          Boolean(loggedInUser?.is_superuser) ||
          (Array.isArray(loggedInUser?.roles)
            ? loggedInUser.roles.some((role) =>
                String(role).toLowerCase().includes("admin"),
              )
            : false);

        const isCommunity = Array.isArray(loggedInUser?.roles)
          ? loggedInUser.roles.some((role) =>
              String(role).toLowerCase().includes("community"),
            )
          : false;

        const isClinic = Array.isArray(loggedInUser?.roles)
          ? loggedInUser.roles.some((role) =>
              String(role).toLowerCase().includes("clinic"),
            )
          : false;

        if (isCommunity) {
          setError(
            "This account is registered as a Community account. Please use the Community Portal to sign in.",
          );
          return;
        }

        if (isClinic) {
          setError(
            "This account is registered as a Clinic account. Please use the Clinic Portal to sign in.",
          );
          return;
        }

        if (!isAdmin) {
          setError(
            "This account is not authorized to access the Admin Portal.",
          );
          return;
        }

        setUser?.(loggedInUser);
        navigate("/admin/dashboard");
      } else {
        setError(res?.data?.message || "Unexpected response from server.");
      }
    },
    onError: (err) => {
      if (err.response?.data?.code === "account_disabled") {
        setDisabledEmail(err.response.data.email || email);
        return;
      }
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
    setDisabledEmail("");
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
    <div className="min-h-screen bg-[#F0E1E1] px-6 py-10 font-['Poppins'] flex items-center justify-center">
      <div className="relative w-full max-w-[400px] rounded-[32px] bg-white/30 px-6 sm:px-10 pb-10 pt-14 shadow-[0_16px_40px_rgba(95,38,48,0.08)]">
        <div className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 flex h-16 w-16 items-center justify-center rounded-full bg-[#f5efef] shadow-sm overflow-hidden">
          <img
            src={logo}
            alt="HIVe logo"
            className="h-full w-full object-cover scale-100"
          />
        </div>

        <div className="mb-3 flex justify-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#8A1B1B]/15 bg-[#8A1B1B]/10 px-3 py-1 text-xs font-semibold tracking-wide text-[#8A1B1B]">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              className="h-3.5 w-3.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 3l8 3v6c0 4.5-3.2 8.2-8 9-4.8-.8-8-4.5-8-9V6l8-3z" />
              <path d="M9 12l2 2 4-4" />
            </svg>
            Admin Login
          </span>
        </div>

        <h1 className="mb-6 text-center text-[22px] font-bold tracking-[-0.01em] text-[#8A1B1B]">
          Welcome Back
        </h1>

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
              placeholder="hive@example.com"
              className="h-11 w-full rounded-md border border-[#efe6e7] bg-[#fcf9f9] px-4 text-sm text-[#6a4a4e] placeholder:text-[#c6b9bb] focus:outline-none focus:ring-2 focus:ring-[#9e2127]/30"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setError("");
                setDisabledEmail("");
              }}
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-2 block text-sm font-medium text-[#8A1B1B]"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="Password"
                className="h-11 w-full rounded-md border border-[#efe6e7] bg-[#fcf9f9] px-4 pr-12 text-sm text-[#6a4a4e] placeholder:text-[#c6b9bb] focus:outline-none focus:ring-2 focus:ring-[#8A1B1B]/30"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError("");
                }}
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center justify-center rounded p-1 text-[#7f6b6d] hover:text-[#8A1B1B]"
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

          <button
            type="button"
            onClick={() => navigate("/admin/forgot-password")}
            className="-mt-1 text-left text-xs font-medium text-[#8A1B1B] hover:underline"
          >
            Forgot Password?
          </button>

          {disabledEmail && (
            <DisabledAccountNotice
              email={disabledEmail}
              className="text-red-600 text-sm text-center p-3 rounded-lg"
            />
          )}

          {/* Error Message */}
          {error && (
            <div className="text-red-600 text-sm text-center p-3 rounded-lg">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            onClick={handleLogin}
            className="mt-1 h-11 w-full rounded-md bg-[#8A1B1B] text-base font-bold leading-none text-white transition hover:bg-[#771717] disabled:opacity-50"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default Login;