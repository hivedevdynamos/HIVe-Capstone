import { useEffect, useState } from "react";
import axios from "axios";
import { useMutation } from "@tanstack/react-query";
import { getCookie, API_BASE } from "../../UserContext.jsx";

function AdminInvitation() {
  useEffect(() => {
    document.title = "Admin Invitation | HIVe";
  }, []);

  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await axios.post(
        `${API_BASE}/auth_system/req_invitation_code/`,
        {
          email,
        },
        {
          headers: { "X-CSRFToken": getCookie("csrftoken") },
          withCredentials: true,
        },
      );
      return res;
    },
    onSuccess: (res) => {
      if (res.data && res.data.success) {
        setSuccessMessage(res.data.message);
        setEmail("");
        setError("");
      } else {
        setError(res?.data?.message || "Unexpected response from server.");
      }
    },
    onError: (err) => {
      if (err.response) {
        const data = err.response.data;
        setError(
          data.message || "Could not send the invitation. Please try again.",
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

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");
    setSuccessMessage("");
    setLoading(true);

    if (!email) {
      setError("Email is required.");
      setLoading(false);
      return;
    }

    mutation.mutate();
  };

  return (
    <div className="flex min-h-[calc(100dvh-120px)] items-center justify-center px-6 py-8 font-['Poppins']">
      <div className="w-full max-w-[400px] rounded-[32px] bg-white px-6 sm:px-10 pb-10 pt-10 shadow-[0_16px_40px_rgba(95,38,48,0.08)] border border-[#ead8d8]">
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
            Admin Invitation
          </span>
        </div>

        <h1 className="mb-2 text-center text-[22px] font-bold tracking-[-0.01em] text-[#8A1B1B]">
          Invite a New Admin
        </h1>

        <p className="mb-6 text-center text-sm text-[#6a4a4e]">
          Enter the email address to send an admin invitation.
        </p>

        <form className="space-y-5" onSubmit={handleSubmit}>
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
              onChange={(e) => setEmail(e.target.value)}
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
            className="mt-1 h-11 w-full rounded-md bg-[#8A1B1B] text-base font-bold leading-none text-white transition hover:bg-[#771717] disabled:opacity-50"
          >
            {loading ? "Inviting..." : "Invite as Admin"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default AdminInvitation;