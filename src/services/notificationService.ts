import { apiFetch } from "./apiFetch";
import { executeApiRequest } from "../utils/apiWrapper";

export type NotificationType =
  | "NEW_POST"
  | "WELCOME"
  | "PROFILE_UPDATED"
  | "ROLE_CHANGED";

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: NotificationType;
  data?: {
    post_id?: string;
  };
  created_at: string;
  isReaded: boolean;
}

type GetNotificationsResult = {
  notifications: AppNotification[];
};

type MarkAsReadResult = {
  message: string;
  modified: number;
};

// Buscar as notificações do usuário logado
export const getNotifications = () =>
  executeApiRequest<GetNotificationsResult>((signal) =>
    apiFetch("/notifications", {
      method: "GET",
      signal,
    })
  );

// Marcar uma ou várias notificações como lidas (array de ids)
export const markNotificationsAsRead = (ids: string[]) =>
  executeApiRequest<MarkAsReadResult>((signal) =>
    apiFetch("/notifications/read", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids }),
      signal,
    })
  );

// ----------------------------------------------------------------------
// Post aberto a partir de uma notificação (dados que a tela Preview precisa)
// ----------------------------------------------------------------------

export type NotificationPost = {
  _id: string;
  title: string;
  type: "YOUTUBE_VIDEO" | "ARTIGO";
  description: string | null;
  content: string | null;
  link_youtube_video: string | null;
  link_thumbnail: string | null;
  link_attachments: string[];
  viewed: boolean;
};

export const getNotificationPost = (postId: string) =>
  executeApiRequest<NotificationPost>((signal) =>
    apiFetch(`/posts/${postId}`, {
      method: "GET",
      signal,
    })
  );
