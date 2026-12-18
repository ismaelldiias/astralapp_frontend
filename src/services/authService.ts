import { useCallback, useEffect } from "react";
import { useUser } from "../contexts/UserContext";
import { useChart } from "../contexts/ChartContext";
import { deleteToken } from "../utils/tokenStorage";
import { registerLogoutHandler } from "../services/authEvents";

export function useAppLogout() {
  const { logout: userLogout } = useUser();
  const { reset: resetChart } = useChart();

  const logout = useCallback(async () => {
    await Promise.all([
      deleteToken("access_token"),
      deleteToken("refresh_token"),
    ]);

    resetChart();
    userLogout();
  }, [resetChart, userLogout]);

  useEffect(() => {
    return registerLogoutHandler(logout);
  }, [logout]);

  return logout;
}
