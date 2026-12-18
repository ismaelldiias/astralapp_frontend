import { apiFetch } from "./apiFetch";
import { executeApiRequest } from "../utils/apiWrapper";

type PostViewResult = {
  message: string;
};

// Marcar post como visualizado
export const createPostView = (postId: string) =>
  executeApiRequest<PostViewResult>((signal) =>
    apiFetch(`/posts/${postId}/view`, {
      method: "POST",
      signal,
    })
  );

// Desmarcar post como visualizado
export const deletePostView = (postId: string) =>
  executeApiRequest<PostViewResult>((signal) =>
    apiFetch(`/posts/${postId}/view`, {
      method: "DELETE",
      signal,
    })
  );
