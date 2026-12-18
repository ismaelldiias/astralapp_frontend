// src/utils/apiErrorMessage.ts
import { ApiErrorResponse } from "./apiWrapper";

export const getApiPostErrorMessage = (
  result: ApiErrorResponse,
  fallback = "Não foi possível concluir a operação"
): string => {
  if (result.error === "timeout") {
    return "A requisição demorou demais. Tente novamente.";
  }

  if (result.error === "unknown") {
    return "Sem conexão ou erro inesperado. Verifique sua internet.";
  }

  switch (result.status) {
    case 400:
    case 404:
      // mensagens do controller, já em português
      return result.message ?? fallback;
    case 401:
    case 422:
      // vêm do flask-jwt-extended em inglês: não exibir o texto cru
      return "Sua sessão expirou. Faça login novamente.";
    case 403:
      return "Você não tem permissão para publicar.";
    case 500:
      return "Erro no servidor. Tente novamente mais tarde.";
    default:
      return fallback;
  }
};

export const getApiStorageErrorMessage = (
  result: ApiErrorResponse,
  fallback = "Não foi possível enviar as imagens"
): string => {
  if (result.error === "timeout") {
    return "O envio demorou demais. Verifique sua conexão e tente novamente.";
  }
  if (result.error === "unknown") {
    return "Sem conexão ou erro inesperado. Verifique sua internet.";
  }

  switch (result.status) {
    case 400:
      return result.message ?? fallback;
    case 401:
    case 422:
      return "Sua sessão expirou. Faça login novamente.";
    case 413:
      // o Flask devolve HTML nesse caso, então não há message
      return "As imagens somam mais de 50 MB. Remova algumas e tente de novo.";
    case 500:
      return "Erro no servidor. Tente novamente mais tarde.";
    default:
      return fallback;
  }
};

export const getApiIAErrorMessage = (
  result: ApiErrorResponse,
  fallback = "Não foi possível categorizar o conteúdo"
): string => {
  if (result.error === "timeout") {
    return "A análise demorou demais. Vídeos muito longos podem levar alguns minutos; tente novamente ou use um vídeo menor.";
  }

  if (result.error === "unknown") {
    return "Sem conexão ou erro inesperado. Verifique sua internet.";
  }

  switch (result.status) {
    case 400:
    case 404:
    case 413: // conteúdo longo demais
    case 429: // limite da IA atingido
    case 502: // IA falhou ou retornou algo inválido
    case 503: // IA indisponível
      // mensagens do backend, já em português
      return result.message ?? fallback;
    case 401:
    case 422:
      // vêm do flask-jwt-extended em inglês: não exibir o texto cru
      return "Sua sessão expirou. Faça login novamente.";
    case 403:
      return "Você não tem permissão para usar a categorização.";
    case 500:
      return "Erro no servidor. Tente novamente mais tarde.";
    default:
      return fallback;
  }
};

/* ========================================================================
 * USER / CHART  (novos)
 * ====================================================================== */

const SESSION_EXPIRED = "Sua sessão expirou. Faça login novamente.";
const SERVER_ERROR = "Erro no servidor. Tente novamente mais tarde.";
const NETWORK_ERROR = "Sem conexão ou erro inesperado. Verifique sua internet.";

// timeout / sem conexão (null = não é erro de rede, segue para o status HTTP)
const getNetworkErrorMessage = (
  result: ApiErrorResponse,
  timeoutText = "A requisição demorou demais. Tente novamente."
): string | null => {
  if (result.error === "timeout") return timeoutText;
  if (result.error === "unknown") return NETWORK_ERROR;
  return null;
};

// O backend mistura mensagens em inglês e português: traduz as conhecidas
// e devolve undefined para o restante (quem chama usa o fallback).
const translateUserMessage = (message?: string): string | undefined => {
  if (!message) return undefined;
  const m = message.toLowerCase();

  // nickname
  if (m.includes("nickname already in use"))
    return "Este nickname já está em uso. Escolha outro.";
  if (m.includes("'nickname' is required")) return "Informe um nickname.";
  if (m.includes("nickname must have at most"))
    return "O nickname pode ter no máximo 30 caracteres.";

  // admin
  if (m.includes("invalid user id")) return "Usuário inválido.";
  if (m.includes("invalid role")) return "Tipo de conta inválido.";
  if (m.includes("cannot change your own role"))
    return "Você não pode alterar o seu próprio tipo de conta.";
  if (m.includes("cannot deactivate yourself"))
    return "Você não pode inativar a sua própria conta.";
  if (m.includes("use your own account route"))
    return "Para excluir a sua própria conta, use a opção no seu perfil.";
  if (m.includes("'ids' must be")) return "Selecione ao menos um usuário.";
  if (m.includes("invalid ids"))
    return "Alguns usuários informados são inválidos.";
  if (m.includes("user not found")) return "Usuário não encontrado.";

  // complete-profile (já em português)
  if (m.includes("dados incompletos"))
    return "Preencha todos os campos obrigatórios.";
  if (m.includes("dados inválidos"))
    return "Verifique os dados informados (data, hora e local).";
  if (m.includes("perfil já foi completado"))
    return "Seu perfil já foi completado.";
  if (m.includes("usuário não encontrado")) return "Usuário não encontrado.";

  return undefined;
};

// Rotas de user (nickname, delete, ativar/inativar, role, GET admin)
export const getApiUserErrorMessage = (
  result: ApiErrorResponse,
  fallback = "Não foi possível concluir a operação"
): string => {
  const network = getNetworkErrorMessage(result);
  if (network) return network;

  switch (result.status) {
    case 400:
    case 409:
      return translateUserMessage(result.message) ?? fallback;
    case 404:
      return translateUserMessage(result.message) ?? "Usuário não encontrado.";
    case 401:
    case 422:
      // vêm do flask-jwt-extended em inglês: não exibir o texto cru
      return SESSION_EXPIRED;
    case 403:
      return "Você não tem permissão para realizar esta ação.";
    case 500:
      return SERVER_ERROR;
    default:
      return fallback;
  }
};

// PUT /users/complete-profile
// Aqui o 422 pode ser falha ao calcular o mapa (backend) OU token inválido (jwt).
// O backend de cálculo sempre menciona "mapa natal" na mensagem.
export const getApiCompleteProfileErrorMessage = (
  result: ApiErrorResponse,
  fallback = "Não foi possível completar o seu perfil"
): string => {
  const network = getNetworkErrorMessage(
    result,
    "A geração do mapa demorou demais. Tente novamente."
  );
  if (network) return network;

  switch (result.status) {
    case 400:
    case 404:
    case 409:
      return translateUserMessage(result.message) ?? fallback;
    case 422:
      if (result.message?.toLowerCase().includes("mapa natal")) {
        return "Não foi possível gerar o mapa natal. Confira a data, a hora e o local informados.";
      }
      return SESSION_EXPIRED;
    case 401:
      return SESSION_EXPIRED;
    case 403:
      return "Você não tem permissão para realizar esta ação.";
    case 500:
      return SERVER_ERROR;
    default:
      return fallback;
  }
};

// /generate-chart e /admin/generate-chart (criar/atualizar mapa natal)
export const getApiChartErrorMessage = (
  result: ApiErrorResponse,
  fallback = "Não foi possível atualizar o mapa natal"
): string => {
  const network = getNetworkErrorMessage(
    result,
    "A geração do mapa demorou demais. Tente novamente."
  );
  if (network) return network;

  switch (result.status) {
    case 400:
      return result.message ?? fallback;
    case 404:
      return "Mapa natal não encontrado.";
    case 422:
      if (result.message?.toLowerCase().includes("mapa")) {
        return "Não foi possível gerar o mapa natal. Confira a data, a hora e o local informados.";
      }
      return SESSION_EXPIRED;
    case 401:
      return SESSION_EXPIRED;
    case 403:
      return "Você não tem permissão para alterar este mapa natal.";
    case 500:
      return SERVER_ERROR;
    default:
      return fallback;
  }
};

// POST /posts/:postId/view e DELETE /posts/:postId/view
export const getApiPostViewErrorMessage = (
  result: ApiErrorResponse,
  fallback = "Não foi possível atualizar a visualização do post"
): string => {
  const network = getNetworkErrorMessage(result);
  if (network) return network;

  switch (result.status) {
    case 400:
      return result.message ?? "Post inválido.";
    case 401:
    case 422:
      return SESSION_EXPIRED;
    case 403:
      return "Você não tem permissão para realizar esta ação.";
    case 404:
      return "Post não encontrado.";
    case 500:
      return SERVER_ERROR;
    default:
      return fallback;
  }
};

/* ========================================================================
 * CATÁLOGO (produtos)  /product e /admin/product
 * ====================================================================== */

// Mensagens do backend (400/404) já vêm em português.
export const getApiCatalogErrorMessage = (
  result: ApiErrorResponse,
  fallback = "Não foi possível concluir a operação no catálogo"
): string => {
  const network = getNetworkErrorMessage(result);
  if (network) return network;

  switch (result.status) {
    case 400:
      return result.message ?? fallback;
    case 404:
      return result.message ?? "Produto não encontrado.";
    case 401:
    case 422:
      // vêm do flask-jwt-extended em inglês: não exibir o texto cru
      return SESSION_EXPIRED;
    case 403:
      return "Você não tem permissão para gerenciar o catálogo.";
    case 500:
      return SERVER_ERROR;
    default:
      return fallback;
  }
};

/* ========================================================================
 * GRUPOS  /admin/group
 * ====================================================================== */

export const getApiGroupErrorMessage = (
  result: ApiErrorResponse,
  fallback = "Não foi possível concluir a operação no grupo"
): string => {
  const network = getNetworkErrorMessage(result);
  if (network) return network;

  switch (result.status) {
    case 400:
    case 409:
      // 409: título duplicado ou grupo em uso por produtos (mensagens em português)
      return result.message ?? fallback;
    case 404:
      return result.message ?? "Grupo não encontrado.";
    case 401:
    case 422:
      return SESSION_EXPIRED;
    case 403:
      return "Você não tem permissão para gerenciar grupos.";
    case 500:
      return SERVER_ERROR;
    default:
      return fallback;
  }
};

/* ========================================================================
 * CURSOS  /courses e /admin/courses
 * (colar no final de apiErrorMessage.ts; usa as constantes já existentes)
 * ====================================================================== */

// Mensagens do backend (400/403/404) já vêm em português.
export const getApiCourseErrorMessage = (
  result: ApiErrorResponse,
  fallback = "Não foi possível concluir a operação no curso"
): string => {
  const network = getNetworkErrorMessage(result);
  if (network) return network;

  switch (result.status) {
    case 400:
      return result.message ?? fallback;
    case 404:
      return result.message ?? "Curso não encontrado.";
    case 401:
    case 422:
      // vêm do flask-jwt-extended em inglês: não exibir o texto cru
      return SESSION_EXPIRED;
    case 403:
      // "sem acesso ao curso" (usuário) ou "sem permissão para gerenciar" (admin)
      return result.message ?? "Você não tem permissão para realizar esta ação.";
    case 500:
      return SERVER_ERROR;
    default:
      return fallback;
  }
};

// ➜ COLE este bloco no FINAL do seu src/utils/apiErrorMessage.ts
// (ele reaproveita getNetworkErrorMessage, SESSION_EXPIRED e SERVER_ERROR já existentes)

/* ========================================================================
 * NOTIFICAÇÕES  GET /notifications e PATCH /notifications/read
 * ====================================================================== */

// ➜ COLE este bloco no FINAL do seu src/utils/apiErrorMessage.ts
// (ele reaproveita getNetworkErrorMessage, SESSION_EXPIRED e SERVER_ERROR já existentes)

/* ========================================================================
 * NOTIFICAÇÕES  GET /notifications e PATCH /notifications/read
 * ====================================================================== */

export const getApiNotificationErrorMessage = (
  result: ApiErrorResponse,
  fallback = "Não foi possível atualizar as notificações"
): string => {
  const network = getNetworkErrorMessage(result);
  if (network) return network;

  switch (result.status) {
    case 400:
      // mensagens do controller, já em português
      return result.message ?? "Notificação inválida.";
    case 404:
      return "Usuário não encontrado.";
    case 401:
    case 422:
      // vêm do flask-jwt-extended em inglês: não exibir o texto cru
      return SESSION_EXPIRED;
    case 403:
      return "Você não tem permissão para realizar esta ação.";
    case 500:
      return SERVER_ERROR;
    default:
      return fallback;
  }
};

// GET /posts/:postId ao abrir um post pela notificação
export const getApiNotificationPostErrorMessage = (
  result: ApiErrorResponse,
  fallback = "Não foi possível abrir o conteúdo"
): string => {
  const network = getNetworkErrorMessage(result);
  if (network) return network;

  switch (result.status) {
    case 400:
      return result.message ?? "Post inválido.";
    case 404:
      // post apagado, fora do período ou sem acesso (mensagem do backend)
      return result.message ?? "Este conteúdo não está mais disponível.";
    case 401:
    case 422:
      return SESSION_EXPIRED;
    case 403:
      return "Você não tem permissão para acessar este conteúdo.";
    case 500:
      return SERVER_ERROR;
    default:
      return fallback;
  }
};


/* ========================================================================
 * ESTATÍSTICAS  /admin/statistics/users | /posts | /search
 * ====================================================================== */

export const getApiStatisticsErrorMessage = (
  result: ApiErrorResponse,
  fallback = "Não foi possível carregar as estatísticas"
): string => {
  const network = getNetworkErrorMessage(
    result,
    "A consulta demorou demais. Tente novamente."
  );
  if (network) return network;

  switch (result.status) {
    case 400:
      // "Informe ao menos uma categoria", "Categorias inválidas",
      // "Máximo de N categorias por consulta", "Filtro inválido" (já em português)
      return result.message ?? fallback;
    case 401:
    case 422:
      // vêm do flask-jwt-extended em inglês: não exibir o texto cru
      return SESSION_EXPIRED;
    case 403:
      return "Você não tem permissão para ver as estatísticas.";
    case 500:
      return SERVER_ERROR;
    default:
      return fallback;
  }
};
