import { createContext } from "react";
import axios from "axios";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

export const UserContext = createContext();
export const API_BASE = import.meta.env.VITE_API_BASE_URL;
export const FRONTEND_BASE = import.meta.env.VITE_FRONTEND_BASE_URL;

export function getCookie(name) {
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) return parts.pop().split(";").shift();
  return "";
}

export const UserProvider = ({ children }) => {
  const queryClient = useQueryClient();

  const fetchCurrentUser = async () => {
  try {
    const res = await axios.get(
      `${API_BASE}/auth_system/current_user/`,
      {
        withCredentials: true,
      }
    );

    return res.data.authenticated
      ? res.data.user
      : null;

  } catch (err) {
    if (err.response?.status === 401) {
      return null;
    }

    throw err;
  }
};  

  const {
    data: user = null,
    isLoading: loading,
  } = useQuery({
    queryKey: ["current_user"],
    queryFn: fetchCurrentUser,
    refetchOnWindowFocus: true,
    staleTime: 1000 * 60 * 5,
    retry: false,
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      const res = await axios.post(
        `${API_BASE}/auth_system/logout_view/`,
        {},
        {
          headers: {
            "X-CSRFToken": getCookie("csrftoken"),
          },
          withCredentials: true,
        }
      );

      return res;
    },

    onSuccess: () => {
      queryClient.setQueryData(["current_user"], null);
    },

    onError: () => {
      queryClient.setQueryData(["current_user"], null);
    },
  });

  const setUser = (u) => {
    queryClient.setQueryData(["current_user"], u);
  };

  const logout = () => logoutMutation.mutateAsync();

  return (
    <UserContext.Provider
      value={{ user, setUser, loading, logout }}
    >
      {children}
    </UserContext.Provider>
  );
};

export default UserContext;