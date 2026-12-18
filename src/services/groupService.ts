// src/services/groupService.ts
import { apiFetch } from "./apiFetch";
import { executeApiRequest } from "../utils/apiWrapper";

export type GroupSummary = {
  id: string;
  title: string;
  description: string;
  users_count: number;
};

export type GroupDetail = {
  id: string;
  title: string;
  description: string;
  user_ids: string[];
  users: { id: string; nickname: string }[];
};

export type GroupUpdatePayload = {
  title?: string;
  description?: string;
  add_user_ids?: string[];
  remove_user_ids?: string[];
};

export type GroupOption = {
  id: string;
  title: string;
};

// GET /group  (admin ou astrologer): só id + title, para seletores
export const getGroupOptions = () =>
  executeApiRequest<GroupOption[]>((signal) =>
    apiFetch("/group", { method: "GET", signal })
  );

export type AvailableUser = {
  id: string;
  nickname: string;
};

// GET /admin/group/:id/available-users?search=
// Usuários que ainda NÃO estão no grupo (máx. 50 por busca)
export const getAvailableUsers = (groupId: string, search = "") => {
  const term = search.trim();
  const qs = term ? `?search=${encodeURIComponent(term)}` : "";

  return executeApiRequest<AvailableUser[]>((signal) =>
    apiFetch(`/admin/group/${groupId}/available-users${qs}`, {
      method: "GET",
      signal,
    })
  );
};

// GET /admin/group
export const getGroups = () =>
  executeApiRequest<GroupSummary[]>((signal) =>
    apiFetch("/admin/group", { method: "GET", signal })
  );

// GET /admin/group/:id
export const getGroup = (id: string) =>
  executeApiRequest<GroupDetail>((signal) =>
    apiFetch(`/admin/group/${id}`, { method: "GET", signal })
  );

// POST /admin/group
export const createGroup = (payload: { title: string; description?: string }) =>
  executeApiRequest<GroupSummary>((signal) =>
    apiFetch("/admin/group", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal,
    })
  );

// PUT /admin/group/:id  (título/descrição e/ou adicionar/remover usuários)
export const updateGroup = (id: string, payload: GroupUpdatePayload) =>
  executeApiRequest<GroupDetail>((signal) =>
    apiFetch(`/admin/group/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal,
    })
  );

// DELETE /admin/group/:id
export const deleteGroup = (id: string) =>
  executeApiRequest<{ message: string }>((signal) =>
    apiFetch(`/admin/group/${id}`, { method: "DELETE", signal })
  );