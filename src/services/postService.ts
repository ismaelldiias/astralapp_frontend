import { apiFetch } from "./apiFetch";
import { executeApiRequest, ApiResponse } from "../utils/apiWrapper";

/* ========================================================================
 * TIPOS - CREATE (já existiam, sem mudança)
 * ====================================================================== */

export type PostBase = {
  title: string;
  description: string;
  link_thumbnail: string;
  categories: string[];
  groups: string[];
  start_date: string | null;
  end_date: string | null;
};

export type ArticlePayload = PostBase & {
  type: "ARTICLE";
  content: string;
  link_attachments: string[];
};

export type YoutubeVideoPayload = PostBase & {
  type: "YOUTUBE_VIDEO";
  link_youtube_video: string;
};

export type CreatePostPayload = ArticlePayload | YoutubeVideoPayload;

export type CreatePostResult = {
  postId: string;
};

export type CreatePostResponse = ApiResponse<CreatePostResult>;

/* ========================================================================
 * TIPOS - LEITURA
 * ====================================================================== */

// O que o USUÁRIO recebe (depende do type). Opcionais podem não vir no JSON.
export type ArticleUserPost = {
  _id: string;
  type: "ARTICLE";
  title: string;
  description: string;
  content: string;
  link_thumbnail?: string;
  link_attachments?: string[];
  categories: string[];
  matchCategories?: string[];
  isViewed: boolean;
};

export type YoutubeVideoUserPost = {
  _id: string;
  type: "YOUTUBE_VIDEO";
  title: string;
  description: string;
  link_thumbnail: string;
  link_youtube_video: string;
  categories: string[];
  matchCategories?: string[];
  isViewed: boolean;
};

export type UserPost = ArticleUserPost | YoutubeVideoUserPost;

// O que o ADMIN recebe: tudo do usuário + metadados (datas em ISO com "Z")
export type AdminPostExtras = {
  created_at: string;
  created_by: string;
  updated_at?: string;
  updated_by?: string;
  groups: string[];
  start_date?: string;
  end_date?: string;
};

export type AdminPost = UserPost & AdminPostExtras;

/* ========================================================================
 * TIPOS - UPDATE / DELETE
 * ====================================================================== */

// PATCH parcial: manda só o que mudou.
// - type é opcional e NÃO pode mudar
// - campos de outro type => 400
// - start_date/end_date: null remove a data
// - attachments_deleted: public_ids a apagar no Cloudinary
type UpdateExtras = { attachments_deleted?: string[] };

export type UpdateArticlePayload = Partial<Omit<ArticlePayload, "type">> &
  UpdateExtras & { type?: "ARTICLE" };

export type UpdateYoutubeVideoPayload = Partial<Omit<YoutubeVideoPayload, "type">> &
  UpdateExtras & { type?: "YOUTUBE_VIDEO" };

export type UpdatePostPayload = UpdateArticlePayload | UpdateYoutubeVideoPayload;

export type UpdatePostResult = {
  message: string;
  post: AdminPost;
  // só existe se você mandou attachments_deleted.
  // success=false => post atualizado, mas alguma imagem não foi apagada
  attachmentsDeleted?: { requested: number; success: boolean };
};

export type DeletePostResult = {
  message: string;
  postId: string;
};

/* ========================================================================
 * HELPER
 * ====================================================================== */

const request = <T>(path: string, init: RequestInit = {}) =>
  executeApiRequest<T>((signal) => apiFetch(path, { ...init, signal }));

/* ========================================================================
 * CREATE (igual ao que você já tinha)
 * ====================================================================== */

export const createPost = async (
  payload: CreatePostPayload
): Promise<CreatePostResponse> => {
  const result = await request<any>("/posts", {
    method: "POST",
    body: JSON.stringify(payload),
  });

  if (!result.success) return result;

  return { success: true, data: { postId: result.data.post_id } };
};

/* ========================================================================
 * USUÁRIO (qualquer usuário logado)
 * ====================================================================== */

// todos os posts que o usuário pode ver (categories já vem filtrada)
export const getPosts = () => request<UserPost[]>("/posts");

export const getPostById = (postId: string) =>
  request<UserPost>(`/posts/${postId}`);

/* ========================================================================
 * ADMIN
 * ====================================================================== */

export const adminGetAllPosts = () =>
  request<AdminPost[]>("/admin/posts");

export const adminGetPostById = (postId: string) =>
  request<AdminPost>(`/admin/posts/${postId}`);

// tudo que OUTRO usuário pode ver
export const adminGetPostsForUser = (userId: string) =>
  request<AdminPost[]>(`/admin/users/${userId}/posts`);

export const adminUpdatePost = async (
  postId: string,
  payload: UpdatePostPayload
): Promise<ApiResponse<UpdatePostResult>> => {
  const result = await request<any>(`/admin/posts/${postId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });

  if (!result.success) return result;

  return {
    success: true,
    data: {
      message: result.data.message,
      post: result.data.post,
      attachmentsDeleted: result.data.attachments_deleted,
    },
  };
};

export const adminDeletePost = async (
  postId: string
): Promise<ApiResponse<DeletePostResult>> => {
  const result = await request<any>(`/admin/posts/${postId}`, {
    method: "DELETE",
  });

  if (!result.success) return result;

  return {
    success: true,
    data: { message: result.data.message, postId: result.data.post_id },
  };
};

/* ========================================================================
 * UTIL - public_id do Cloudinary a partir da URL
 * ======================================================================
 * https://res.cloudinary.com/<cloud>/image/upload/v123/pasta/arquivo.jpg
 *   => "pasta/arquivo"
 * Se você já guarda o public_id do upload, use ele e ignore este helper.
 * Não trata URLs com transformações (ex.: /upload/w_300/...).
 */
export const getCloudinaryPublicId = (url: string): string | null => {
  const match = url.match(/\/upload\/(?:v\d+\/)?(.+)\.[^./]+$/);
  return match ? match[1] : null;
};

export default createPost;
