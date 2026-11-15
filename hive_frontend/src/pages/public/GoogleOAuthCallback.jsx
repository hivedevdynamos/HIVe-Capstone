import { useEffect, useContext, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import axios from "axios";
import { useQuery } from "@tanstack/react-query";
import { UserContext, API_BASE } from "../../UserContext.jsx";

function GoogleOAuthCallback() {
  const navigate = useNavigate();
  const { setUser } = useContext(UserContext);
  const [searchParams] = useSearchParams();
  const [shouldFetchUser, setShouldFetchUser] = useState(false);
  const [hasNavigated, setHasNavigated] = useState(false);

  const notifyOpener = (message) => {
    const isPopupFlow =
      Boolean(window.opener && !window.opener.closed) ||
      sessionStorage.getItem("googleOAuthPopup") === "true";

    if (!isPopupFlow) {
      return false;
    }

    const googleChannel = new BroadcastChannel("hive-google-oauth");
    googleChannel.postMessage(message);
    googleChannel.close();

    if (window.opener && !window.opener.closed) {
      window.opener.postMessage(message, window.location.origin);
    }

    window.close();
    return true;
  };

  // Handle OAuth callback once
  useEffect(() => {
    const error = searchParams.get("error");
    const success = searchParams.get("success");

    if (error) {
      const code  = searchParams.get("code");
      const email = searchParams.get("email");
      const message = decodeURIComponent(error);

      if (
        notifyOpener({
          type: "google-oauth-error",
          message,
          code,
          email,
        })
      ) {
        return;
      }

      navigate("/", {
        replace: true,
        state: {
          error: message,
          code,
          email,
          openLoginModal: true,
        },
      });
      return;
    }

    if (success === "true" && !shouldFetchUser) {
      setShouldFetchUser(true); // trigger user fetch only once
    } else if (success !== "true") {
      navigate("/", {
        replace: true,
        state: { error: "Google login was not completed successfully." },
      });
    }
  }, [navigate, searchParams, shouldFetchUser]);

  // Fetch current user from API
  const fetchCurrentUser = async () => {
    const res = await axios.get(`${API_BASE}/auth_system/current_user/`, {
      withCredentials: true,
    });
    return res.data;
  };

  // React Query to fetch user data
  const {
    data: userData,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["current_user"],
    queryFn: fetchCurrentUser,
    enabled: shouldFetchUser,
    retry: 1,
    refetchOnWindowFocus: false,
    staleTime: 1000 * 60 * 5,
  });

  useEffect(() => {
    if (!shouldFetchUser || hasNavigated || !userData) {
      return;
    }

    if (
      notifyOpener({
        type: "google-oauth-success",
        user: userData,
      })
    ) {
      return;
    }

    setUser?.(userData);

    const isCommunity =
      Boolean(userData?.is_superuser) ||
      (Array.isArray(userData?.roles)
        ? userData.roles.some((role) =>
            String(role).toLowerCase().includes("community"),
          )
        : false);

    navigate(isCommunity ? "/community/home" : "/", { replace: true });
    setHasNavigated(true);
  }, [userData, shouldFetchUser, hasNavigated, navigate, setUser]);

  // Handle fetch errors
  useEffect(() => {
    if (isError && shouldFetchUser && !hasNavigated) {
      if (
        notifyOpener({
          type: "google-oauth-error",
          message: "Failed to complete Google login. Please try again.",
        })
      ) {
        return;
      }

      navigate("/", {
        replace: true,
        state: { error: "Failed to complete Google login. Please try again." },
      });
      setHasNavigated(true);
    }
  }, [isError, shouldFetchUser, navigate, hasNavigated]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="text-center">
        <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-[#FF667A]"></div>
        <p className="mt-4 text-[#444040]">
          {isLoading
            ? "Getting your account details..."
            : "Completing Google sign-in..."}
        </p>
      </div>
    </div>
  );
}

export default GoogleOAuthCallback;
