
import axios from "axios";

const axiosClient = axios.create({
  baseURL:
    import.meta.env.VITE_API_BASE_URL || "http://localhost:8000",
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true,
});

// Handle API errors without repeatedly redirecting to login.
axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const statusCode = error.response?.status;
    const requestUrl = error.config?.url || "";

    if (statusCode === 401) {
      // A failed login should remain on the login page
      // so the user can see the actual error message.
      const isSignInRequest = requestUrl.includes(
        "/auth_system/signin/"
      );

      if (!isSignInRequest) {
        // Avoid redirecting repeatedly if already on login.
        if (window.location.pathname !== "/login") {
          window.location.href = "/login";
        }
      }
    }

    if (statusCode === 429) {
      console.warn(
        "Too many requests. Please wait before trying again.",
        requestUrl
      );
    }

    return Promise.reject(error);
  }
);

export default axiosClient;
