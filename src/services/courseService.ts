import { apiFetch } from "./apiFetch";
import { executeApiRequest } from "../utils/apiWrapper";

/* ----------------------------- Tipos ----------------------------- */

export type CourseSummary = {
  _id: string;
  title: string;
  thumbnail: string | null; // link_thumbnail do primeiro post
  posts_count: number;
  viewed_count: number;
  progress: number; // 0 a 100
  in_progress: boolean; // viewed_count > 0
  is_added: boolean;
  is_private: boolean;
  can_add: boolean;
};

export type CoursePostItem = {
  _id: string;
  title: string;
  type: string; // valor bruto do banco: "YOUTUBE_VIDEO" | "ARTIGO"
  viewed: boolean;
  // Os campos abaixo só vêm quando o usuário JÁ adicionou o curso
  description?: string;
  content?: string | null;
  link_youtube_video?: string | null;
  link_thumbnail?: string | null;
  link_attachments?: string[];
};

// Converte o type do banco no tipo usado pelo ListItem / ícones
export const getPostKind = (type?: string): "video" | "article" =>
  type === "YOUTUBE_VIDEO" ? "video" : "article";

export type CourseDetails = {
  _id: string;
  title: string;
  description: string;
  thumbnail: string | null; // link_thumbnail do primeiro post
  posts: CoursePostItem[];
  posts_count: number;
  viewed_count: number;
  progress: number;
  is_added: boolean;
  is_private: boolean;
  can_add: boolean;
};

export type AdminCourseSummary = {
  _id: string;
  title: string;
  description: string;
  posts_count: number;
  groups: string[];
};

export type AdminCoursePostItem = {
  _id: string;
  title: string;
  type: "article" | "video" | string;
};

export type AdminCourseDetails = {
  _id: string;
  title: string;
  description: string;
  groups: string[];
  posts: AdminCoursePostItem[];
};

export type CoursePayload = {
  title: string;
  description?: string;
  groups?: string[];
};

type MessageResult = { message: string };

const jsonHeaders = { "Content-Type": "application/json" };

/* ---------------------------- Usuário ---------------------------- */

// Lista todos os cursos (com progresso, adicionado e can_add)
export const getCourses = () =>
  executeApiRequest<{ courses: CourseSummary[] }>((signal) =>
    apiFetch(`/courses`, { method: "GET", signal })
  );

// Detalhes do curso para o usuário
export const getCourseDetails = (courseId: string) =>
  executeApiRequest<CourseDetails>((signal) =>
    apiFetch(`/courses/${courseId}`, { method: "GET", signal })
  );

// Adicionar curso ao usuário
export const addCourseToUser = (courseId: string) =>
  executeApiRequest<MessageResult>((signal) =>
    apiFetch(`/courses/${courseId}/add`, { method: "POST", signal })
  );

// Remover curso do usuário
export const removeCourseFromUser = (courseId: string) =>
  executeApiRequest<MessageResult>((signal) =>
    apiFetch(`/courses/${courseId}/add`, { method: "DELETE", signal })
  );

/* ------------------------------ Admin ----------------------------- */

export const adminGetCourses = () =>
  executeApiRequest<{ courses: AdminCourseSummary[] }>((signal) =>
    apiFetch(`/admin/courses`, { method: "GET", signal })
  );

export const adminGetCourse = (courseId: string) =>
  executeApiRequest<AdminCourseDetails>((signal) =>
    apiFetch(`/admin/courses/${courseId}`, { method: "GET", signal })
  );

export const createCourse = (payload: CoursePayload) =>
  executeApiRequest<MessageResult & { _id: string }>((signal) =>
    apiFetch(`/admin/courses`, {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify(payload),
      signal,
    })
  );

// Aceita atualização parcial (title, description e/ou groups)
export const updateCourse = (courseId: string, payload: Partial<CoursePayload>) =>
  executeApiRequest<MessageResult>((signal) =>
    apiFetch(`/admin/courses/${courseId}`, {
      method: "PUT",
      headers: jsonHeaders,
      body: JSON.stringify(payload),
      signal,
    })
  );

export const deleteCourse = (courseId: string) =>
  executeApiRequest<MessageResult>((signal) =>
    apiFetch(`/admin/courses/${courseId}`, { method: "DELETE", signal })
  );

// Incluir posts (vão para o final do curso, na ordem enviada)
export const addPostsToCourse = (courseId: string, postIds: string[]) =>
  executeApiRequest<MessageResult & { added: number }>((signal) =>
    apiFetch(`/admin/courses/${courseId}/posts`, {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify({ post_ids: postIds }),
      signal,
    })
  );

// Remover um post do curso
export const removePostFromCourse = (courseId: string, postId: string) =>
  executeApiRequest<MessageResult>((signal) =>
    apiFetch(`/admin/courses/${courseId}/posts/${postId}`, {
      method: "DELETE",
      signal,
    })
  );

// Remover todos os posts do curso
export const clearCoursePosts = (courseId: string) =>
  executeApiRequest<MessageResult>((signal) =>
    apiFetch(`/admin/courses/${courseId}/posts`, {
      method: "DELETE",
      signal,
    })
  );

// Reordenar: envie TODOS os ids na nova ordem
export const reorderCoursePosts = (courseId: string, postIds: string[]) =>
  executeApiRequest<MessageResult>((signal) =>
    apiFetch(`/admin/courses/${courseId}/posts/order`, {
      method: "PUT",
      headers: jsonHeaders,
      body: JSON.stringify({ post_ids: postIds }),
      signal,
    })
  );

// Posts que ainda não estão no curso (modal de adicionar)
export const adminGetAvailablePosts = (courseId: string) =>
  executeApiRequest<{ posts: AdminCoursePostItem[] }>((signal) =>
    apiFetch(`/admin/courses/${courseId}/available-posts`, {
      method: "GET",
      signal,
    })
  );

// Substitui todos os posts do curso (ordem enviada). Aceita lista vazia.
// Usado pelo botão "Salvar" da tela de gerenciar posts do curso.
export const setCoursePosts = (courseId: string, postIds: string[]) =>
  executeApiRequest<MessageResult & { posts_count: number }>((signal) =>
    apiFetch(`/admin/courses/${courseId}/posts`, {
      method: "PUT",
      headers: jsonHeaders,
      body: JSON.stringify({ post_ids: postIds }),
      signal,
    })
  );