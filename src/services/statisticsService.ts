// src/services/statisticsService.ts
//
// ATENÇÃO: as telas antigas importavam de "../utils/statisticsService"
// (mock com runStatisticsQuery). Agora o import é "../services/statisticsService".

import { apiFetch } from "./apiFetch";
import { executeApiRequest } from "../utils/apiWrapper";

/* ========================================================= */
/* TIPOS                                                     */
/* ========================================================= */

export type UsersFilter = "total" | "ativos" | "inativos" | "novos";
export type PostsFilter = "total" | "artigos" | "videos" | "novos";

// ---- usuários ----

export type UsersCounts = {
  total: number;
  ativos: number;
  inativos: number;
  novos: number;
};

export type PositionSignCount = {
  sign: string; // "01" ... "12" (SIGN_IDS)
  count: number;
};

export type PositionStatistics = {
  position: string; // "PL01" ... "PL10", "CS01" (Ascendente), "CS10" (Meio do Céu)
  signs: PositionSignCount[];
};

export type UsersStatisticsResult = {
  counts: UsersCounts;
  charts_count: number; // mapas considerados no filtro atual
  positions: PositionStatistics[];
};

// ---- posts ----

export type PostsCounts = {
  total: number;
  artigos: number;
  videos: number;
  novos: number;
};

export type PostStatistic = {
  id: string;
  title: string;
  type: "artigo" | "video";
  views: number;
};

export type PostsStatisticsResult = {
  counts: PostsCounts;
  posts: PostStatistic[];
};

// ---- busca ----

export type SearchCodeCount = {
  code: string;
  count: number;
};

export type SearchStatisticsResult = {
  total_charts: number; // mapas ativos considerados
  results: SearchCodeCount[];
};

/* ========================================================= */
/* CHAMADAS                                                  */
/* ========================================================= */

export const getUsersStatistics = (filter: UsersFilter) =>
  executeApiRequest<UsersStatisticsResult>(
    (signal) =>
      apiFetch(`/admin/statistics/users?filter=${filter}`, {
        method: "GET",
        signal,
      }),
    { timeoutMs: 20_000 }
  );

export const getPostsStatistics = (filter: PostsFilter) =>
  executeApiRequest<PostsStatisticsResult>(
    (signal) =>
      apiFetch(`/admin/statistics/posts?filter=${filter}`, {
        method: "GET",
        signal,
      }),
    { timeoutMs: 20_000 }
  );

export const searchStatistics = (codes: string[]) =>
  executeApiRequest<SearchStatisticsResult>(
    (signal) =>
      apiFetch(`/admin/statistics/search`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ codes }),
        signal,
      }),
    { timeoutMs: 30_000 }
  );
