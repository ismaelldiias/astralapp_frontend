import {
  getToken,
  setToken,
} from "../utils/tokenStorage";
import { triggerLogout } from "../services/authEvents";
import { showErrorToast } from "../utils/toast";
import { SessionExpiredError } from "../services/authErrors";

const API_URL = process.env.EXPO_PUBLIC_API_URL;

export async function apiFetch(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  const { signal } = options;

  const accessToken = await getToken("access_token");

  const isFormData =
  typeof FormData !== "undefined" && options.body instanceof FormData;

  const makeRequest = (token: string | null) => {
    const headers: Record<string, string> = {
      ...((options.headers as Record<string, string>) || {}),
      Authorization: token ? `Bearer ${token}` : "",
    };

    if (isFormData) {
      // o fetch define o boundary sozinho; um Content-Type manual quebra o upload
      delete headers["Content-Type"];
      delete headers["content-type"];
    } else {
      headers["Content-Type"] = "application/json";
    }

    return fetch(`${API_URL}${url}`, { ...options, headers });
  };

  let response = await makeRequest(accessToken);

  // Token expirado
  if (response.status === 401) {
    // Não inicia renovação se a operação já foi cancelada.
    if (signal?.aborted) {
      throw new Error("Request aborted");
    }

    const refreshToken = await getToken("refresh_token");

    const refreshResponse = await fetch(
      `${API_URL}/auth/refresh`,
      {
        method: "POST",
        headers: {
          Authorization: refreshToken
            ? `Bearer ${refreshToken}`
            : "",
        },
        signal,
      }
    );

    if (!refreshResponse.ok) {
      await triggerLogout();

      showErrorToast(
        "Sua sessão expirou. Faça login novamente."
      );

      throw new SessionExpiredError();
    }

    const refreshData = await refreshResponse.json();
    const newAccessToken = String(refreshData.access_token);

   
    // Salva o novo access token no armazenamento correto.
    await setToken("access_token", newAccessToken);

    if (signal?.aborted) {
      throw new Error("Request aborted");
    }

    // Refaz a requisição original com o novo token.
    response = await makeRequest(newAccessToken);
  }

  return response;
}