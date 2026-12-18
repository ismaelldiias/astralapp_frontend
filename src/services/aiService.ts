import { apiFetch } from "./apiFetch";
import { executeApiRequest } from "../utils/apiWrapper";

// Vídeos longos são analisados em várias partes com pausas por causa do
// limite de tokens por minuto da IA, então o timeout precisa ser bem maior.
const AI_TIMEOUT_MS = 300_000;

type CategorizeResult = { categories: string[] };

export const createCategories = (videoId: string) =>
  executeApiRequest<CategorizeResult>(
    (signal) =>
      apiFetch("/ai/categorize", {
        method: "POST",
        body: JSON.stringify({ videoId }),
        signal,
      }),
    { timeoutMs: AI_TIMEOUT_MS }
  );

export const createCategoriesFromArticle = ({ content }: { content: string }) =>
  executeApiRequest<CategorizeResult>(
    (signal) =>
      apiFetch("/ai/categorize", {
        method: "POST",
        body: JSON.stringify({ content }),
        signal,
      }),
    { timeoutMs: AI_TIMEOUT_MS }
  );
