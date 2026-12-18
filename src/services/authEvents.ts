
import { deleteToken } from "../utils/tokenStorage";

type LogoutHandler = (() => Promise<void>) | null;

let logoutHandler: LogoutHandler = null;
let logoutInProgress: Promise<void> | null = null;

export function registerLogoutHandler(
  handler: () => Promise<void>
) {
  logoutHandler = handler;

  return () => {
    if (logoutHandler === handler) {
      logoutHandler = null;
    }
  };
}

export function triggerLogout(): Promise<void> {
  if (logoutInProgress) {
    return logoutInProgress;
  }

  logoutInProgress = (async () => {
    if (logoutHandler) {
      await logoutHandler();
    } else {
      await Promise.all([
        deleteToken("access_token"),
        deleteToken("refresh_token"),
      ]);
    }
  })().finally(() => {
    logoutInProgress = null;
  });

  return logoutInProgress;
}
