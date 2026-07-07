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
          data.message || "Login failed. Please check your credentials.",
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
      return;
    }

    mutation.mutate();
  };

  return (
    <div className="h-full px-6 py-8 font-['Poppins'] flex items-center justify-center">
      <div className="w-full max-w-[460px] rounded-[36px] bg-white px-12 pb-16 pt-12 shadow-[0_16px_40px_rgba(95,38,48,0.08)] border border-[#ead8d8]">
        <h1 className="mb-3 text-[24px] font-bold tracking-[-0.01em] text-[#8A1B1B]">
          Admin Invitation
        </h1>

        <p className="mb-7 text-sm text-[#6a4a4e]">
          Enter the email address to send an admin invitation.
        </p>

        <form className="space-y-6" onSubmit={handleSubmit}>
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
            onClick={handleSubmit}
            className="mt-1 h-12 w-full rounded-md bg-[#8A1B1B] text-[18px] font-bold leading-none text-white transition hover:bg-[#771717]"
          >
            {loading ? "Inviting..." : "Invite as Admin"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default AdminInvitation;
