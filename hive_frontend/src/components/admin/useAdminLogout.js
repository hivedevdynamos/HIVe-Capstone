import { useCallback, useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import UserContext from "../../UserContext.jsx";

export default function useAdminLogout() {
    const navigate = useNavigate();
    const { logout } = useContext(UserContext);
    const [pending, setPending] = useState(false);

    const run = useCallback(async () => {
        if (pending) return;
        setPending(true);
        try {
            await logout();
        } catch (err) {
            console.error("Logout failed:", err);
        } finally {
            navigate("/admin", { replace: true, state: { loggedOut: true } });
        }
    }, [pending, logout, navigate]);

    return { logout: run, pending };
}