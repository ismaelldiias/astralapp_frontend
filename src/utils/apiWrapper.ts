// src/utils/apiWrapper.ts
import { SessionExpiredError } from "../services/authErrors";

export type ApiErrorResponse = {
  success: false;
  error: "timeout" | "http" | "unknown";
  status?: number;
  message?: string; // mensagem vinda do backend (campo "error" ou "msg")
};

export type ApiResponse<T> = 
  | { success: true; data: T }
  | ApiErrorResponse;

export type ApiWrapperOptions = {
  timeoutMs?: number; // <-- Adicionado aqui
};

export async function executeApiRequest<T>(
  apiCall: (signal: AbortSignal) => Promise<Response>,
  options?: ApiWrapperOptions
): Promise<ApiResponse<T>> {
  const controller = new AbortController();
  
  // Se passar o timeoutMs usa ele, senão o padrão é 10 segundos (10_000ms)
  const timeoutMs = options?.timeoutMs ?? 10_000;

  const timeout = setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  try {
    const response = await apiCall(controller.signal);

        if (!response.ok) {
          let message: string | undefined;
          try {
            const body = await response.json();
            message = body?.error ?? body?.msg;
          } catch {
            // body vazio ou não JSON: segue sem mensagem
          }

          return {
            success: false,
            error: "http",
            status: response.status,
            message,
          };
        }

    const json = await response.json();
    return {
      success: true,
      data: json,
    };
  } catch (error) {
      if (error instanceof SessionExpiredError) {
        return { success: false, error: "http", status: 401 };
      }
    if (controller.signal.aborted) {
      return {
        success: false,
        error: "timeout",
      };
    }

    if (error instanceof Error && error.message.startsWith("Erro HTTP:")) {
      const status = Number(error.message.split(": ")[1]);
      return {
        success: false,
        error: "http",
        status,
      };
    }

    return {
      success: false,
      error: "unknown",
    };
  } finally {
    clearTimeout(timeout);
  }
}