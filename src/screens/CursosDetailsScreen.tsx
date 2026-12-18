import React, { useCallback, useEffect, useRef, useState } from "react";

import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Image,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";

import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";

import ListItem, { PostType } from "../components/ListItem";
import type { CourseCardData } from "../components/CourseCard";
import { showErrorToast, showWarningToast } from "../utils/toast";
import {
  getApiCourseErrorMessage,
  getApiPostViewErrorMessage,
} from "../utils/apiErrorMessage";
import {
  getCourseDetails,
  addCourseToUser,
  removeCourseFromUser,
  getPostKind,
  CourseDetails,
} from "../services/courseService";
import {
  createPostView,
  deletePostView,
} from "../services/postViewService";
import { useTheme } from "../contexts/ThemeContext";

// =====================================================
// TIPOS
// =====================================================

type CoursePost = {
  id: string;
  title: string;
  type: string; // valor bruto do banco: "YOUTUBE_VIDEO" | "ARTIGO"
  kind: PostType; // "video" | "article" (ícone do ListItem)
  viewed: boolean;

  // Só vêm do backend quando o curso já foi adicionado
  description: string | null;
  content: string | null;
  link_youtube_video: string | null;
  link_thumbnail: string | null;
  link_attachments: string[];
};

type CourseData = CourseCardData & {
  description: string;
  posts: CoursePost[];
  isAdded: boolean;
  canAdd: boolean;
  isPrivate: boolean;
};

const mapDetails = (data: CourseDetails): CourseData => ({
  id: data._id,
  title: data.title,
  description: data.description,
  imageUrl: data.thumbnail,
  progress: data.progress,
  postsCount: data.posts_count,
  isAdded: data.is_added,
  canAdd: data.can_add,
  isPrivate: data.is_private,
  posts: data.posts.map((post) => ({
    id: post._id,
    title: post.title,
    type: post.type,
    kind: getPostKind(post.type),
    viewed: post.viewed,
    description: post.description ?? null,
    content: post.content ?? null,
    link_youtube_video: post.link_youtube_video ?? null,
    link_thumbnail: post.link_thumbnail ?? null,
    link_attachments: post.link_attachments ?? [],
  })),
});

// Dados recebidos da CursosScreen, exibidos enquanto a API responde.
const buildPreview = (course: any): CourseData => ({
  id: String(course.id),
  title: course.title ?? "",
  description: "",
  imageUrl: course.imageUrl ?? null,
  progress: Number(course.progress) || 0,
  postsCount: Number(course.postsCount) || 0,
  isAdded: Boolean(course.enrolled),
  canAdd: Boolean(course.canAdd),
  isPrivate: Boolean(course.isPrivate),
  posts: [],
});

// =====================================================
// SCREEN
// =====================================================

export default function CursosDetailsScreen({
  route,
  navigation,
}: any) {

  const { theme, isDark } = useTheme();

  const styles = createStyles(theme, isDark);
  const params = route?.params ?? {};

  const courseId: string = String(
    params.courseId ?? params.id ?? params.course?.id ?? ""
  );

  const [course, setCourse] = useState<CourseData | null>(() =>
    params.course ? buildPreview(params.course) : null
  );

  const [loaded, setLoaded] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [imageError, setImageError] = useState(false);

  // posts cujo "visto" está sendo gravado (evita toque duplo)
  const [busyPostIds, setBusyPostIds] = useState<string[]>([]);

  const hasLoadedRef = useRef(false);

  useEffect(() => {
    setImageError(false);
  }, [course?.imageUrl]);

  // ===================================================
  // CARREGAR CURSO (com os dados dos posts)
  // Recarrega ao focar: o olho e o progresso mudam depois
  // que o usuário abre um post e volta para esta tela.
  // ===================================================

  const loadCourse = useCallback(async () => {
    if (!courseId) {
      setLoadFailed(true);
      return;
    }

    const result = await getCourseDetails(courseId);

    if (result.success) {
      setCourse(mapDetails(result.data));
      setLoaded(true);
      setLoadFailed(false);
      hasLoadedRef.current = true;
      return;
    }

    if (!hasLoadedRef.current) setLoadFailed(true);

    showErrorToast(
      "Erro ao carregar o curso",
      getApiCourseErrorMessage(
        result,
        "Não foi possível carregar o curso"
      )
    );
  }, [courseId]);

  useFocusEffect(
    useCallback(() => {
      loadCourse();
    }, [loadCourse])
  );

  const retryLoad = () => {
    setLoadFailed(false);
    loadCourse();
  };

  // ===================================================
  // ADICIONAR / REMOVER DOS MEUS CURSOS
  // (o botão fica bloqueado quando o usuário não pode adicionar)
  // ===================================================

  const toggleAdded = async () => {
    if (!course || toggling) return;

    if (!course.isAdded && !course.canAdd) {
      showWarningToast(
        "Curso privado",
        "Para ter acesso a este curso, é preciso adquiri-lo externamente."
      );
      return;
    }

    setToggling(true);

    const result = course.isAdded
      ? await removeCourseFromUser(course.id)
      : await addCourseToUser(course.id);

    setToggling(false);

    if (!result.success) {
      showErrorToast(
        course.isAdded
          ? "Erro ao remover o curso"
          : "Erro ao adicionar o curso",
        getApiCourseErrorMessage(
          result,
          "Não foi possível concluir a operação"
        )
      );
      return;
    }

    // Recarrega: ao adicionar, o backend passa a enviar o conteúdo dos
    // posts; ao remover, ele deixa de enviar.
    setCourse((current) =>
      current ? { ...current, isAdded: !current.isAdded } : current
    );
    await loadCourse();
  };

  // ===================================================
  // MARCAR / DESMARCAR POST COMO VISTO (olho)
  // ===================================================

  const applyViewed = (postId: string, viewed: boolean) => {
    setCourse((current) => {
      if (!current) return current;

      const posts = current.posts.map((post) =>
        post.id === postId ? { ...post, viewed } : post
      );

      const viewedCount = posts.filter((post) => post.viewed).length;

      return {
        ...current,
        posts,
        progress: posts.length
          ? Math.round((viewedCount / posts.length) * 100)
          : 0,
      };
    });
  };

  const toggleViewed = async (post: CoursePost) => {
    if (busyPostIds.includes(post.id)) return;

    const nextViewed = !post.viewed;

    setBusyPostIds((current) => [...current, post.id]);
    applyViewed(post.id, nextViewed); // atualiza na hora

    const result = nextViewed
      ? await createPostView(post.id)
      : await deletePostView(post.id);

    if (!result.success) {
      applyViewed(post.id, post.viewed); // desfaz
      showErrorToast(
        "Erro ao atualizar visualização",
        getApiPostViewErrorMessage(result)
      );
    }

    setBusyPostIds((current) => current.filter((id) => id !== post.id));
  };

  // ===================================================
  // ABRIR UM CONTEÚDO (somente se o curso foi adicionado)
  // ===================================================

  // Sobe pela árvore de navegadores até achar o que registra a rota
  // "Preview". Evita depender de getParent()?.getParent() fixo: a
  // profundidade desta tela é diferente da WikiHomeScreen e, se o
  // navegador errado for atingido, o "?." faz o navigate falhar em silêncio.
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

  const openPost = (post: CoursePost) => {
    if (!course?.isAdded) {
      showWarningToast(
        "Conteúdo bloqueado",
        "Adicione o curso para acessar os conteúdos."
      );
      return;
    }

    // VÍDEO DO YOUTUBE
    const opened =
      post.type === "YOUTUBE_VIDEO"
        ? navigateToPreview({
            title: post.title,
            type: "YOUTUBE_VIDEO",
            youtubeUrl: post.link_youtube_video ?? "",
            subtitle: post.description ?? "",
            isPreview: false,
          })
        : // ARTIGO
          navigateToPreview({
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

  // ===================================================
  // ESTADOS SEM DADOS (carregando / erro)
  // ===================================================

  if (!course) {
    return (
      <View style={styles.centerBox}>
        {loadFailed ? (
          <>
            <MaterialCommunityIcons
              name="playlist-remove"
              size={42}
              color="#AAAAAA"
            />

            <Text style={styles.stateTitle}>
              Não foi possível carregar o curso
            </Text>

            <Text style={styles.stateText}>
              Verifique sua conexão e tente novamente.
            </Text>

            <TouchableOpacity
              style={styles.retryButton}
              onPress={retryLoad}
              activeOpacity={0.8}
            >
              <Text style={styles.retryButtonText}>
                Tentar novamente
              </Text>
            </TouchableOpacity>
          </>
        ) : (
          <ActivityIndicator
  size="large"
  color={theme.colors.primary}
/>
        )}
      </View>
    );
  }

  const progress = Math.min(
    100,
    Math.max(0, Math.round(Number(course.progress) || 0))
  );

  const totalContents = loaded
    ? course.posts.length
    : course.postsCount;

  // Curso privado e o usuário não tem nenhum dos grupos
  const isLocked = !course.isAdded && !course.canAdd;

  // ===================================================
  // CABEÇALHO DA TELA
  // ===================================================

  const renderHeader = () => (
    <View>
      {/* CARD AMPLIADO DO CURSO */}
      <View style={styles.courseCard}>
        {/* IMAGEM (thumbnail do primeiro post) */}
        <View style={styles.imageContainer}>
          {course.imageUrl && !imageError ? (
            <Image
              source={{ uri: course.imageUrl }}
              style={styles.courseImage}
              resizeMode="cover"
              onError={() => setImageError(true)}
            />
          ) : (
            <View style={styles.imageFallback}>
              <MaterialCommunityIcons
                name="playlist-play"
                size={58}
                color="#8B7AB8"
              />
              <Text style={styles.imageFallbackText}>
                Imagem do curso
              </Text>
            </View>
          )}
        </View>

        {/* INFORMAÇÕES */}
        <View style={styles.courseInfo}>
          <View style={styles.courseLabel}>
            <MaterialCommunityIcons
  name={course.isPrivate ? "lock-outline" : "book-open-variant"}
  size={15}
  color={theme.colors.primary}
/>

            <Text style={styles.courseLabelText}>
              {course.isPrivate ? "CURSO PRIVADO" : "CURSO"}
            </Text>
          </View>

          <Text style={styles.courseTitle}>{course.title}</Text>

          {/* QUANTIDADE DE CONTEÚDOS */}
          <View style={styles.courseMeta}>
            <Ionicons
              name="document-text-outline"
              size={17}
              color="#777"
            />

            <Text style={styles.courseMetaText}>
              {totalContents}{" "}
              {totalContents === 1 ? "conteúdo" : "conteúdos"}
            </Text>
          </View>

          {/* PROGRESSO (somente se o curso foi adicionado) */}
          {course.isAdded && (
            <>
              <View style={styles.progressHeading}>
                <Text style={styles.progressLabel}>Seu progresso</Text>

                <Text style={styles.progressValue}>{progress}%</Text>
              </View>

              <View
                style={styles.progressBackground}
                accessibilityRole="progressbar"
                accessibilityValue={{
                  min: 0,
                  max: 100,
                  now: progress,
                }}
              >
                <View
                  style={[
                    styles.progressFill,
                    { width: `${progress}%` },
                  ]}
                />
              </View>

              <Text style={styles.progressHint}>
                {progress === 100
                  ? "Parabéns! Você concluiu o curso."
                  : progress === 0
                  ? "Comece pelo primeiro conteúdo da lista."
                  : "Continue aprendendo no seu ritmo."}
              </Text>
            </>
          )}

          {/* DESCRIÇÃO */}
          <View style={styles.descriptionContainer}>
            <Text style={styles.descriptionTitle}>Sobre o curso</Text>

            <Text style={styles.description}>
              {course.description || "Este curso ainda não tem descrição."}
            </Text>
          </View>

          {/* BOTÃO ADICIONAR / ADICIONADO / INDISPONÍVEL */}
          <TouchableOpacity
            style={[
              styles.addButton,
              course.isAdded && styles.addedButton,
              isLocked && styles.addButtonLocked,
            ]}
            onPress={toggleAdded}
            disabled={toggling || isLocked}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityState={{
              selected: course.isAdded,
              disabled: isLocked,
              busy: toggling,
            }}
          >
            {toggling ? (
              <ActivityIndicator
                size="small"
                color={course.isAdded ? "#5B45B5" : "#FFFFFF"}
              />
            ) : (
              <Ionicons
                name={
                  isLocked
                    ? "lock-closed-outline"
                    : course.isAdded
                    ? "checkmark-circle"
                    : "add-circle-outline"
                }
                size={21}
                color={
                  isLocked
                    ? "#8A8794"
                    : course.isAdded
                    ? "#5B45B5"
                    : "#FFFFFF"
                }
              />
            )}

            <Text
              style={[
                styles.addButtonText,
                course.isAdded && styles.addedButtonText,
                isLocked && styles.addButtonTextLocked,
              ]}
            >
              {isLocked
                ? "Não é possível adicionar este curso"
                : course.isAdded
                ? "Adicionado aos meus cursos"
                : "Adicionar aos meus cursos"}
            </Text>
          </TouchableOpacity>

          {isLocked && (
            <Text style={styles.lockedHint}>
              Este curso é privado. Para ter acesso aos conteúdos, é
              preciso adquiri-lo externamente.
            </Text>
          )}
        </View>
      </View>

      {/* DIVISÓRIA ENTRE O CURSO E SEUS CONTEÚDOS */}
      <View style={styles.sectionDivider} />

      {/* TÍTULO DA LISTA */}
      <View style={styles.contentHeading}>
        <View style={styles.contentHeadingLeft}>
          <Text style={styles.contentTitle}>Conteúdo do curso</Text>

          <Text style={styles.contentSubtitle}>
            {course.isAdded
              ? "Toque no olho para marcar um conteúdo como visto."
              : "Siga a sequência recomendada de aprendizado."}
          </Text>
        </View>

        <View style={styles.contentCount}>
          <Text style={styles.contentCountText}>{totalContents}</Text>
        </View>
      </View>
    </View>
  );

  // ===================================================
  // RENDER
  // ===================================================

  return (
    <View style={styles.container}>
      <FlatList
        data={course.posts}
        keyExtractor={(item) => item.id}
        extraData={busyPostIds}
        ListHeaderComponent={renderHeader}
        renderItem={({ item, index }) => {
          const busy = busyPostIds.includes(item.id);

          return (
            <View style={styles.lessonRow}>
              {/* NÚMERO DA ORDEM */}
              <View style={styles.numberColumn}>
                <View style={styles.lessonNumber}>
                  <Text style={styles.lessonNumberText}>
                    {String(index + 1).padStart(2, "0")}
                  </Text>
                </View>
              </View>

              {/* ITEM DA LISTA: sem chips; sem seta se o curso não foi adicionado */}
              <View style={styles.lessonItemWrapper}>
                <ListItem
                  variant="posts"
                  type={item.kind}
                  label={item.title}
                  showMeta={false}
                  showChevron={course.isAdded}
                  onPress={() => openPost(item)}
                />
              </View>

              {/* OLHO: visto / não visto (somente se o curso foi adicionado) */}
              {course.isAdded && (
                <TouchableOpacity
                  style={[styles.eyeButton, busy && styles.eyeButtonBusy]}
                  onPress={() => toggleViewed(item)}
                  disabled={busy}
                  activeOpacity={0.7}
                  accessibilityRole="button"
                  accessibilityLabel={
                    item.viewed
                      ? "Desmarcar como visto"
                      : "Marcar como visto"
                  }
                >
                  <Ionicons
  name={item.viewed ? "eye" : "eye-outline"}
  size={22}
  color={
    item.viewed
      ? theme.colors.primary
      : theme.colors.textSecondary
  }
/>
                </TouchableOpacity>
              )}
            </View>
          );
        }}
        ListEmptyComponent={
          !loaded ? (
            <View style={styles.emptyContainer}>
              {loadFailed ? (
                <>
                  <MaterialCommunityIcons
                    name="playlist-remove"
                    size={40}
                    color="#AAAAAA"
                  />

                  <Text style={styles.emptyTitle}>
                    Não foi possível carregar os conteúdos
                  </Text>

                  <TouchableOpacity
                    style={styles.retryButton}
                    onPress={retryLoad}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.retryButtonText}>
                      Tentar novamente
                    </Text>
                  </TouchableOpacity>
                </>
              ) : (
                <ActivityIndicator size="small" color="#6C5CE7" />
              )}
            </View>
          ) : (
            <View style={styles.emptyContainer}>
              <MaterialCommunityIcons
                name="playlist-remove"
                size={40}
                color="#AAAAAA"
              />

              <Text style={styles.emptyTitle}>
                Nenhum conteúdo disponível
              </Text>

              <Text style={styles.emptyDescription}>
                Os conteúdos deste curso aparecerão aqui.
              </Text>
            </View>
          )
        }
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
      />
    </View>
  );
}

// =====================================================
// ESTILOS
// =====================================================


const createStyles = (theme: any, isDark: boolean) =>
  StyleSheet.create({

  eyeButton: {
    width: 38,
    height: 44,
    marginLeft: 2,
    marginBottom: 6,
    alignItems: "center",
    justifyContent: "center",
  },

  eyeButtonBusy: {
    opacity: 0.4,
  },

  lockedHint: {
    marginTop: 10,
    fontSize: 12,
    lineHeight: 18,
    color: theme.colors.textSecondary,
    textAlign: "center",
  },

  addButtonLocked: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },

  addButtonTextLocked: {
    color: theme.colors.textSecondary,
  },

  centerBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    backgroundColor: theme.colors.background,
  },

  stateTitle: {
    marginTop: 12,
    fontSize: 17,
    fontWeight: "700",
    color: theme.colors.text,
    textAlign: "center",
  },

  stateText: {
    marginTop: 6,
    fontSize: 13,
    color: theme.colors.textSecondary,
    textAlign: "center",
  },

  retryButton: {
    marginTop: 16,
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 10,
  },

  retryButtonText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },

  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },

  listContent: {
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 30,
    width: "100%",
    maxWidth: 900,
    alignSelf: "center",
  },

  // CARD PRINCIPAL

  courseCard: {
    backgroundColor: theme.colors.card,
    borderRadius: 15,
    overflow: "hidden",
    elevation: isDark ? 0 : 2,
    shadowColor: "#000000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: isDark ? 0 : 0.07,
    shadowRadius: 5,
    borderWidth: isDark ? 1 : 0,
    borderColor: theme.colors.border,
  },

  imageContainer: {
    width: "100%",
    height: 205,
    backgroundColor: theme.colors.surface,
    justifyContent: "center",
    alignItems: "center",
  },

  courseImage: {
    width: "100%",
    height: "100%",
  },

  imageFallback: {
    flex: 1,
    width: "100%",
    justifyContent: "center",
    alignItems: "center",
  },

  imageFallbackText: {
    marginTop: 6,
    fontSize: 12,
    color: theme.colors.textSecondary,
  },

  courseInfo: {
    padding: 17,
  },

  courseLabel: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: theme.colors.surface,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 5,
    marginBottom: 10,
  },

  courseLabelText: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.7,
    color: theme.colors.primary,
    marginLeft: 5,
  },

  courseTitle: {
    fontSize: 23,
    lineHeight: 29,
    fontWeight: "700",
    color: theme.colors.text,
    marginBottom: 9,
  },

  courseMeta: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 19,
  },

  courseMetaText: {
    marginLeft: 6,
    fontSize: 13,
    color: theme.colors.textSecondary,
  },

  // PROGRESSO

  progressHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },

  progressLabel: {
    color: theme.colors.text,
    fontSize: 13,
    fontWeight: "600",
  },

  progressValue: {
    color: theme.colors.primary,
    fontSize: 14,
    fontWeight: "800",
  },

  progressBackground: {
    height: 7,
    width: "100%",
    backgroundColor: theme.colors.border,
    borderRadius: 999,
    overflow: "hidden",
  },

  progressFill: {
    height: "100%",
    backgroundColor: theme.colors.primary,
    borderRadius: 999,
  },

  progressHint: {
    fontSize: 11,
    color: theme.colors.textSecondary,
    marginTop: 7,
  },

  // DESCRIÇÃO

  descriptionContainer: {
    marginTop: 23,
  },

  descriptionTitle: {
    color: theme.colors.text,
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 7,
  },

  description: {
    color: theme.colors.textSecondary,
    fontSize: 14,
    lineHeight: 22,
  },

  // BOTÃO

  addButton: {
    minHeight: 46,
    backgroundColor: theme.colors.primary,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    marginTop: 21,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },

  addedButton: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },

  addButtonText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
    marginLeft: 8,
    textAlign: "center",
  },

  addedButtonText: {
    color: theme.colors.primary,
  },

  // DIVISÓRIA

  sectionDivider: {
    height: 1,
    backgroundColor: theme.colors.border,
    marginTop: 23,
    marginBottom: 21,
  },

  // CABEÇALHO DA LISTA

  contentHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },

  contentHeadingLeft: {
    flex: 1,
    marginRight: 12,
  },

  contentTitle: {
    color: theme.colors.text,
    fontSize: 19,
    fontWeight: "700",
  },

  contentSubtitle: {
    color: theme.colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 4,
  },

  contentCount: {
    minWidth: 31,
    height: 31,
    paddingHorizontal: 7,
    borderRadius: 16,
    backgroundColor: theme.colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },

  contentCountText: {
    color: theme.colors.primary,
    fontSize: 12,
    fontWeight: "800",
  },

  // ITENS NUMERADOS

  lessonRow: {
    flexDirection: "row",
    alignItems: "center",
  },

  numberColumn: {
    width: 34,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 6,
  },

  lessonNumber: {
    width: 29,
    height: 29,
    borderRadius: 15,
    backgroundColor: theme.colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },

  lessonNumberText: {
    color: theme.colors.primary,
    fontSize: 10,
    fontWeight: "800",
  },

  lessonItemWrapper: {
    flex: 1,
    minWidth: 0,
  },

  // ESTADO VAZIO

  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 38,
  },

  emptyTitle: {
    marginTop: 10,
    fontSize: 15,
    color: theme.colors.text,
    fontWeight: "600",
  },

  emptyDescription: {
    marginTop: 5,
    fontSize: 12,
    color: theme.colors.textSecondary,
    textAlign: "center",
  },

});
