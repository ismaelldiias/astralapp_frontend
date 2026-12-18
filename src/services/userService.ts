// src/services/userApi.ts
import { apiFetch } from "./apiFetch";
import {
  executeApiRequest,
  ApiResponse,
  ApiWrapperOptions,
} from "../utils/apiWrapper";
import type { User } from "../contexts/UserContext";

/* ========================================================================
 * TIPOS
 * ====================================================================== */

export type AssignableRole = "astrologer" | "user";

export type CompleteProfilePayload = {
  nickname: string;
  day: string | number;
  month: string | number;
  year: string | number;
  hour: string | number;
  minute: string | number;
  unknownTime: boolean;
  latitude: string | number;
  longitude: string | number;
  timezone: string;
  local: string;
  typePlace: string;
};

// O backend devolve o mesmo formato da rota de autenticação
export type CompleteProfileResult = {
  user: User & { astroProfile?: any };
};

export type NicknameResult = { message: string; nickname: string };
export type RoleResult = { message: string; role: AssignableRole };
export type MessageResult = { message: string };
export type BulkStatusResult = { matched: number; modified: number };

export type AdminUserListItem = {
  _id: string;
  email: string;
  role: "admin" | AssignableRole;
  nickname?: string;
  groups: string[];
  isActive: boolean;
};
export type AdminUserDetail = AdminUserListItem & {
  provider?: string;
  isProfileComplete?: boolean;
  isActive?: boolean;
  natal_chart_id?: string | null;
  astroProfile?: any; // mesmo formato do astroProfile da rota de auth
};

/* ========================================================================
 * HELPER
 * ====================================================================== */

const request = <T>(
  path: string,
  init: RequestInit = {},
  options?: ApiWrapperOptions
) =>
  executeApiRequest<T>(
    (signal) => apiFetch(path, { ...init, signal }),
    options
  );

/* ========================================================================
 * USUÁRIO LOGADO
 * ====================================================================== */

// Cálculo do mapa natal pode demorar mais que os 10s padrão
export const completeProfile = (
  payload: CompleteProfilePayload
): Promise<ApiResponse<CompleteProfileResult>> =>
  request<CompleteProfileResult>(
    "/users/complete-profile",
    { method: "PUT", body: JSON.stringify(payload) },
    { timeoutMs: 30_000 }
  );

export const updateMyNickname = (
  nickname: string
): Promise<ApiResponse<NicknameResult>> =>
  request<NicknameResult>("/users/nickname", {
    method: "PUT",
    body: JSON.stringify({ nickname }),
  });

export const deleteMyAccount = (): Promise<ApiResponse<MessageResult>> =>
  request<MessageResult>("/users/me", { method: "DELETE" });

/* ========================================================================
 * ADMIN
 * ====================================================================== */

export const adminGetUsers = (): Promise<ApiResponse<AdminUserListItem[]>> =>
  request<AdminUserListItem[]>("/admin/users");

export const adminGetUserById = (
  userId: string
): Promise<ApiResponse<AdminUserDetail>> =>
  request<AdminUserDetail>(`/admin/users/${userId}`);

export const adminUpdateUserNickname = (
  userId: string,
  nickname: string
): Promise<ApiResponse<NicknameResult>> =>
  request<NicknameResult>(`/admin/users/${userId}/nickname`, {
    method: "PUT",
    body: JSON.stringify({ nickname }),
  });

export const adminUpdateUserRole = (
  userId: string,
  role: AssignableRole
): Promise<ApiResponse<RoleResult>> =>
  request<RoleResult>(`/admin/users/${userId}/role`, {
    method: "PUT",
    body: JSON.stringify({ role }),
  });

// Aceitam vários ids; na tela de perfil é sempre um só: [userId]
export const adminDeactivateUsers = (
  ids: string[]
): Promise<ApiResponse<BulkStatusResult>> =>
  request<BulkStatusResult>("/admin/users/deactivate", {
    method: "PUT",
    body: JSON.stringify({ ids }),
  });

export const adminActivateUsers = (
  ids: string[]
): Promise<ApiResponse<BulkStatusResult>> =>
  request<BulkStatusResult>("/admin/users/activate", {
    method: "PUT",
    body: JSON.stringify({ ids }),
  });

export const adminDeleteUser = (
  userId: string
): Promise<ApiResponse<MessageResult>> =>
  request<MessageResult>(`/admin/users/${userId}`, { method: "DELETE" });
