import React, { useCallback, useMemo, useRef, useState } from "react";

import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  ScrollView,
  SafeAreaView,
  StatusBar,
  ActivityIndicator,
  RefreshControl,
  useWindowDimensions,
} from "react-native";

import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";

import {
  AppNotification,
  NotificationType,
  getNotifications,
  getNotificationPost,
  markNotificationsAsRead,
} from "../services/notificationService";
import {
  getApiNotificationErrorMessage,
  getApiNotificationPostErrorMessage,
} from "../utils/apiErrorMessage";
import { showErrorToast } from "../utils/toast";

// --------------------------------------------------
// TYPES
// --------------------------------------------------

type NotificationFilter = "TODOS" | "SISTEMA" | "PERFIL" | "POST";

// --------------------------------------------------
// FILTERS
// --------------------------------------------------

const NOTIFICATION_FILTERS: {
  key: NotificationFilter;
  label: string;
}[] = [
  { key: "TODOS", label: "Todos" },
  { key: "SISTEMA", label: "Sistema" },
  { key: "PERFIL", label: "Perfil" },
  { key: "POST", label: "Post" },
];

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

const getNotificationCategory = (
  type: NotificationType
): Exclude<NotificationFilter, "TODOS"> => {
  switch (type) {
    case "NEW_POST":
      return "POST";
    case "WELCOME":
      return "SISTEMA";
    case "PROFILE_UPDATED":
    case "ROLE_CHANGED":
      return "PERFIL";
    default:
      return "SISTEMA";
  }
};

const getNotificationIcon = (type: NotificationType) => {
  switch (type) {
    case "NEW_POST":
      return {
        name: "book-open-page-variant" as const,
        color: "#6C63FF",
        background: "#F1F0FF",
      };
    case "WELCOME":
      return {
        name: "hand-wave" as const,
        color: "#E6A23C",
        background: "#FFF8EC",
      };
    case "PROFILE_UPDATED":
      return {
        name: "account-check-outline" as const,
        color: "#2EAD78",
        background: "#EDFAF3",
      };
    case "ROLE_CHANGED":
      return {
        name: "account-star-outline" as const,
        color: "#3498DB",
        background: "#EDF7FD",
      };
    default:
      return {
        name: "bell-outline" as const,
        color: "#777777",
        background: "#F1F1F1",
      };
  }
};

// --------------------------------------------------
// DATE
// --------------------------------------------------

const formatNotificationDate = (date: string, compact: boolean) => {
  const notificationDate = new Date(date);

  if (Number.isNaN(notificationDate.getTime())) {
    return "";
  }

  const time = notificationDate.toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });

  if (compact) {
    const datePart = notificationDate.toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });

    return `${datePart} ${time}`;
  }

  const now = new Date();
  const sameDay = notificationDate.toDateString() === now.toDateString();

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);

  if (sameDay) {
    return `Hoje às ${time}`;
  }

  if (notificationDate.toDateString() === yesterday.toDateString()) {
    return `Ontem às ${time}`;
  }

  return (
    notificationDate.toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }) + ` às ${time}`
  );
};

// --------------------------------------------------
// SCREEN
// --------------------------------------------------

export default function NotificationsScreen() {
  const navigation = useNavigation<any>();
  const { width } = useWindowDimensions();

  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [selectedFilter, setSelectedFilter] =
    useState<NotificationFilter>("TODOS");

  const [loading, setLoading] = useState(true); // primeira carga
  const [refreshing, setRefreshing] = useState(false); // pull-to-refresh
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // notificação de post cujo conteúdo está sendo buscado (evita toque duplo)
  const [openingId, setOpeningId] = useState<string | null>(null);

  // Evita setState depois de a tela perder o foco / desmontar
  const requestId = useRef(0);

  const compactDate = width <= 520;

  const unreadCount = notifications.filter((item) => !item.isReaded).length;

  // ------------------------------------------------
  // LOAD (GET /notifications)
  // ------------------------------------------------

  const loadNotifications = useCallback(
    async (mode: "initial" | "refresh" = "initial") => {
      const current = ++requestId.current;

      if (mode === "refresh") setRefreshing(true);
      else setLoading(true);

      const result = await getNotifications();

      // resposta antiga (outra chamada começou depois): ignora
      if (current !== requestId.current) return;

      if (result.success) {
        setNotifications(result.data.notifications ?? []);
        setLoadError(null);
      } else {
        setLoadError(getApiNotificationErrorMessage(result));
      }

      setLoading(false);
      setRefreshing(false);
    },
    []
  );

  // Toda vez que a tela ganha foco, busca no backend
  useFocusEffect(
    useCallback(() => {
      setActionError(null);
      loadNotifications("initial");

      return () => {
        // invalida chamadas em andamento ao sair da tela
        requestId.current++;
      };
    }, [loadNotifications])
  );

  // ------------------------------------------------
  // ORDER + FILTER
  // ------------------------------------------------

  const filteredNotifications = useMemo(() => {
    const sorted = [...notifications].sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );

    if (selectedFilter === "TODOS") {
      return sorted;
    }

    return sorted.filter(
      (item) => getNotificationCategory(item.type) === selectedFilter
    );
  }, [notifications, selectedFilter]);

  // ------------------------------------------------
  // MARK AS READ (PATCH /notifications/read) - otimista com rollback
  // ------------------------------------------------

  const applyRead = (ids: string[], isReaded: boolean) => {
    const idSet = new Set(ids);

    setNotifications((previous) =>
      previous.map((item) => (idSet.has(item.id) ? { ...item, isReaded } : item))
    );
  };

  const markAsRead = async (ids: string[]) => {
    if (ids.length === 0) return;

    applyRead(ids, true);

    const result = await markNotificationsAsRead(ids);

    if (!result.success) {
      applyRead(ids, false); // desfaz
      setActionError(getApiNotificationErrorMessage(result));
    } else {
      setActionError(null);
    }
  };

  const markAllAsRead = () => {
    const unreadIds = notifications
      .filter((item) => !item.isReaded)
      .map((item) => item.id);

    markAsRead(unreadIds);
  };

  // ------------------------------------------------
  // NAVIGATION
  // ------------------------------------------------

  // Sobe pela árvore de navegadores até achar o que registra a rota "Preview"
  const navigateToPreview = (params: Record<string, unknown>): boolean => {
    let nav: any = navigation;

    while (nav) {
      const routeNames: string[] | undefined = nav.getState?.()?.routeNames;

      if (routeNames?.includes("Preview")) {
        nav.navigate("Preview", params);
        return true;
      }

      nav = nav.getParent?.();
    }

    return false;
  };

  // A Preview precisa dos dados do post, então busca antes de navegar
  const openPostFromNotification = async (postId: string) => {
    const result = await getNotificationPost(postId);

    if (!result.success) {
      showErrorToast(
        "Não foi possível abrir o conteúdo",
        getApiNotificationPostErrorMessage(result)
      );
      return;
    }

    const post = result.data;

    const opened =
      post.type === "YOUTUBE_VIDEO"
        ? navigateToPreview({
            title: post.title,
            type: "YOUTUBE_VIDEO",
            youtubeUrl: post.link_youtube_video ?? "",
            subtitle: post.description ?? "",
            isPreview: false,
          })
        : navigateToPreview({
            title: post.title,
            type: "ARTIGO",
            html: post.content ?? "",
            coverImage: post.link_thumbnail ?? null,
            attachments: (post.link_attachments ?? []).map((url) => ({
              url,
            })),
            isPreview: false,
          });

    if (!opened) {
      showErrorToast(
        "Não foi possível abrir o conteúdo",
        "Tente novamente mais tarde."
      );
    }
  };

  const handleNotificationPress = async (item: AppNotification) => {
    if (openingId) return;

    if (!item.isReaded) {
      markAsRead([item.id]); // em paralelo, não bloqueia a navegação
    }

    if (item.type === "NEW_POST" && item.data?.post_id) {
      setOpeningId(item.id);
      await openPostFromNotification(item.data.post_id);
      setOpeningId(null);
    }
  };

  // ------------------------------------------------
  // RENDER FILTER
  // ------------------------------------------------

  const renderFilter = (filter: { key: NotificationFilter; label: string }) => {
    const selected = selectedFilter === filter.key;

    return (
      <Pressable
        key={filter.key}
        onPress={() => setSelectedFilter(filter.key)}
        style={[styles.filterChip, selected && styles.filterChipSelected]}
      >
        <Text
          style={[styles.filterText, selected && styles.filterTextSelected]}
        >
          {filter.label}
        </Text>
      </Pressable>
    );
  };

  // ------------------------------------------------
  // RENDER NOTIFICATION
  // ------------------------------------------------

  const renderNotification = ({ item }: { item: AppNotification }) => {
    const icon = getNotificationIcon(item.type);
    const unread = !item.isReaded;

    return (
      <Pressable
        onPress={() => handleNotificationPress(item)}
        disabled={openingId !== null}
        accessibilityRole="button"
        accessibilityLabel={`${item.title}. ${
          unread ? "Não visualizada" : "Visualizada"
        }`}
        style={({ pressed }) => [
          styles.notification,
          { backgroundColor: icon.background },
          (pressed || openingId === item.id) && styles.notificationPressed,
        ]}
      >
        {unread && <View style={styles.unreadDot} />}

        <View style={styles.iconContainer}>
          <MaterialCommunityIcons
            name={icon.name}
            size={21}
            color={icon.color}
          />
        </View>

        <View style={styles.notificationContent}>
          <Text
            style={[styles.notificationTitle, unread && styles.unreadTitle]}
            numberOfLines={1}
            ellipsizeMode="tail"
          >
            {item.title}
          </Text>

          <Text
            style={styles.notificationMessage}
            numberOfLines={2}
            ellipsizeMode="tail"
          >
            {item.message}
          </Text>

          <View style={styles.footer}>
            <MaterialCommunityIcons
              name="clock-outline"
              size={11}
              color="#999999"
            />

            <Text style={styles.dateText} numberOfLines={1}>
              {formatNotificationDate(item.created_at, compactDate)}
            </Text>

            {unread ? (
              <Text style={styles.unreadLabel}>Não visualizada</Text>
            ) : (
              <MaterialCommunityIcons
                name="check"
                size={16}
                color="#8A83E6"
                style={styles.readCheck}
              />
            )}
          </View>
        </View>
      </Pressable>
    );
  };

  // ------------------------------------------------
  // LIST STATES
  // ------------------------------------------------

  const renderEmpty = () => {
    if (loading) {
      return (
        <View style={styles.emptyContainer}>
          <ActivityIndicator size="large" color="#6C63FF" />
        </View>
      );
    }

    if (loadError) {
      return (
        <View style={styles.emptyContainer}>
          <MaterialCommunityIcons
            name="cloud-alert"
            size={45}
            color="#CCCCCC"
          />

          <Text style={styles.emptyTitle}>Ops!</Text>
          <Text style={styles.emptyMessage}>{loadError}</Text>

          <Pressable
            onPress={() => loadNotifications("initial")}
            style={({ pressed }) => [
              styles.retryButton,
              pressed && styles.buttonPressed,
            ]}
          >
            <Text style={styles.retryText}>Tentar novamente</Text>
          </Pressable>
        </View>
      );
    }

    return (
      <View style={styles.emptyContainer}>
        <MaterialCommunityIcons
          name="bell-check-outline"
          size={45}
          color="#CCCCCC"
        />

        <Text style={styles.emptyTitle}>Nenhuma notificação</Text>

        <Text style={styles.emptyMessage}>
          {selectedFilter === "TODOS"
            ? "Quando houver novidades, elas aparecerão aqui."
            : "Não existem notificações nesta categoria."}
        </Text>
      </View>
    );
  };

  // --------------------------------------------------
  // MAIN
  // --------------------------------------------------

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      <View style={[styles.container, width > 700 && styles.containerWeb]}>
        {/* FILTERS + FIXED MARK ALL BUTTON */}

        <View style={styles.filterBar}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.filterScroll}
            contentContainerStyle={styles.filterScrollContent}
          >
            {NOTIFICATION_FILTERS.map(renderFilter)}
          </ScrollView>

          <Pressable
            onPress={markAllAsRead}
            disabled={unreadCount === 0}
            accessibilityRole="button"
            accessibilityLabel="Marcar todas as notificações como visualizadas"
            style={({ pressed }) => [
              styles.markAllButton,
              unreadCount === 0 && styles.markAllDisabled,
              pressed && unreadCount > 0 && styles.buttonPressed,
            ]}
          >
            <MaterialCommunityIcons
              name="check-all"
              size={22}
              color={unreadCount > 0 ? "#6C63FF" : "#C5C5CE"}
            />
          </Pressable>
        </View>

        {/* ERRO DE AÇÃO (marcar como lida) */}

        {actionError && (
          <Pressable
            onPress={() => setActionError(null)}
            style={styles.errorBanner}
          >
            <MaterialCommunityIcons
              name="alert-circle-outline"
              size={16}
              color="#B3261E"
            />
            <Text style={styles.errorBannerText}>{actionError}</Text>
          </Pressable>
        )}

        {/* NOTIFICATIONS */}

        <FlatList
          data={loading || loadError ? [] : filteredNotifications}
          keyExtractor={(item) => item.id}
          renderItem={renderNotification}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          extraData={[compactDate, openingId]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadNotifications("refresh")}
              tintColor="#6C63FF"
              colors={["#6C63FF"]}
            />
          }
          ListEmptyComponent={renderEmpty()}
        />
      </View>
    </SafeAreaView>
  );
}


// --------------------------------------------------
// STYLES
// --------------------------------------------------

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },

  container: {
    flex: 1,
    width: "100%",
    backgroundColor: "#FFFFFF",
  },

  containerWeb: {
    maxWidth: 850,
    width: "100%",
    alignSelf: "center",
  },

  // FILTERS

  filterBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#EEEEEE",
    backgroundColor: "#FFFFFF",
  },

  filterScroll: {
    flex: 1,
    minWidth: 0,
  },

  filterScrollContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingRight: 4,
  },

  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: "#F5F5F8",
    borderWidth: 1,
    borderColor: "#EEEEF2",
  },

  filterChipSelected: {
    backgroundColor: "#6C63FF",
    borderColor: "#6C63FF",
  },

  filterText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#666666",
  },

  filterTextSelected: {
    color: "#FFFFFF",
  },

  markAllButton: {
    width: 38,
    height: 34,
    marginLeft: 9,
    paddingLeft: 9,
    borderLeftWidth: 1,
    borderLeftColor: "#EEEEEE",
    justifyContent: "center",
    alignItems: "center",
  },

  markAllDisabled: {
    opacity: 0.65,
  },

  buttonPressed: {
    opacity: 0.55,
  },

  // ERROR BANNER

  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginHorizontal: 10,
    marginTop: 8,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: "#FDECEA",
  },

  errorBannerText: {
    flex: 1,
    fontSize: 11.5,
    color: "#B3261E",
  },

  // LIST

  listContent: {
    paddingHorizontal: 10,
    paddingTop: 8,
    paddingBottom: 16,
    flexGrow: 1,
  },

  // NOTIFICATION CARD

  notification: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 9,
    borderRadius: 10,
    marginBottom: 6,
    position: "relative",
  },

  notificationPressed: {
    opacity: 0.72,
  },

  unreadDot: {
    position: "absolute",
    top: 6,
    left: 6,
    zIndex: 2,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#6C63FF",
    borderWidth: 1,
    borderColor: "#FFFFFF",
  },

  // ICON

  iconContainer: {
    width: 35,
    height: 35,
    borderRadius: 9,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 9,
    backgroundColor: "rgba(255,255,255,0.55)",
  },

  // CONTENT

  notificationContent: {
    flex: 1,
    minWidth: 0,
  },

  notificationTitle: {
    fontSize: 12.5,
    fontWeight: "500",
    color: "#444444",
    lineHeight: 16,
  },

  unreadTitle: {
    fontWeight: "700",
    color: "#292929",
  },

  notificationMessage: {
    fontSize: 11.5,
    color: "#777777",
    lineHeight: 15,
    marginTop: 2,
  },

  // FOOTER

  footer: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "nowrap",
    marginTop: 4,
    gap: 4,
    minWidth: 0,
  },

  dateText: {
    flexShrink: 1,
    minWidth: 0,
    fontSize: 9.5,
    lineHeight: 12,
    color: "#999999",
  },

  unreadLabel: {
    flexShrink: 0,
    marginLeft: "auto",
    fontSize: 9.5,
    lineHeight: 12,
    fontWeight: "600",
    color: "#6C63FF",
  },

  readCheck: {
    marginLeft: "auto",
    marginRight: 2,
  },

  // EMPTY / ERROR STATE

  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 30,
    paddingBottom: 50,
  },

  emptyTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#555555",
    marginTop: 12,
  },

  emptyMessage: {
    fontSize: 12,
    color: "#999999",
    textAlign: "center",
    marginTop: 6,
    lineHeight: 18,
  },

  retryButton: {
    marginTop: 16,
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 20,
    backgroundColor: "#6C63FF",
  },

  retryText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#FFFFFF",
  },
});
