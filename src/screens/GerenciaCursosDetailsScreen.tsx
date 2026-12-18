import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useRoute } from "@react-navigation/native";

import { showErrorToast } from "../utils/toast";
import { getApiCourseErrorMessage } from "../utils/apiErrorMessage";
import {
  adminGetCourse,
  adminGetAvailablePosts,
  setCoursePosts,
  AdminCoursePostItem,
  getPostKind,
} from "../services/courseService";

// ========================================
// TIPOS
// ========================================

interface CursoPost {
  id: string;
  title: string;
  type: "video" | "article";
}

interface CursoInfo {
  id: string;
  title: string;
  description: string;
}

type LoadState = "loading" | "ready" | "notFound" | "error";

const toCursoPost = (post: AdminCoursePostItem): CursoPost => ({
  id: post._id,
  title: post.title,
  type: getPostKind(post.type), // o banco usa YOUTUBE_VIDEO / ARTIGO
});

function PostTypeIcon({
  type,
  size = 21,
  color = "#6C5CE7",
}: {
  type: CursoPost["type"];
  size?: number;
  color?: string;
}) {
  return (
    <MaterialCommunityIcons
      name={
        type === "video"
          ? "play-circle-outline"
          : "file-document-outline"
      }
      size={size}
      color={color}
    />
  );
}

// ========================================
// TELA
// ========================================

export default function CursoDetailsScreen() {
  const route = useRoute<any>();
  const cursoId = route.params?.cursoId as string | undefined;

  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [curso, setCurso] = useState<CursoInfo | null>(null);

  // Todos os posts já conhecidos (do curso, disponíveis e removidos
  // localmente), para poder desfazer remoções sem nova chamada.
  const [postsById, setPostsById] = useState<Record<string, CursoPost>>({});

  // Lista temporária em edição
  const [postIds, setPostIds] = useState<string[]>([]);

  // Última lista salva no servidor
  const [savedPostIds, setSavedPostIds] = useState<string[]>([]);

  // Ids dos posts que o servidor diz que não estão no curso
  const [availableIds, setAvailableIds] = useState<string[]>([]);
  const [loadingAvailable, setLoadingAvailable] = useState(false);

  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState("");
  const [addSearch, setAddSearch] = useState("");
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [selectedToAdd, setSelectedToAdd] = useState<string[]>([]);

  // ========================================
  // CARREGAR CURSO
  // ========================================

  const loadCurso = useCallback(async () => {
    if (!cursoId) {
      setLoadState("notFound");
      return;
    }

    setLoadState("loading");

    const result = await adminGetCourse(cursoId);

    if (!result.success) {
      if (result.status === 404) {
        setLoadState("notFound");
      } else {
        setLoadState("error");
        showErrorToast(
          "Erro ao carregar o curso",
          getApiCourseErrorMessage(
            result,
            "Não foi possível carregar o curso"
          )
        );
      }
      return;
    }

    const posts = result.data.posts.map(toCursoPost);
    const ids = posts.map((post) => post.id);

    setCurso({
      id: result.data._id,
      title: result.data.title,
      description: result.data.description,
    });

    setPostsById(
      Object.fromEntries(posts.map((post) => [post.id, post]))
    );
    setPostIds(ids);
    setSavedPostIds(ids);
    setAvailableIds([]);
    setLoadState("ready");
  }, [cursoId]);

  useEffect(() => {
    setSearch("");
    setAddSearch("");
    setSelectedToAdd([]);
    setAddModalVisible(false);

    loadCurso();
  }, [loadCurso]);

  // ========================================
  // DETECTAR ALTERAÇÕES
  // ========================================

  const hasChanges = useMemo(() => {
    if (postIds.length !== savedPostIds.length) return true;

    return postIds.some((id, index) => id !== savedPostIds[index]);
  }, [postIds, savedPostIds]);

  // ========================================
  // LISTAS DE POSTS
  // ========================================

  const coursePosts = useMemo(
    () =>
      postIds
        .map((id) => postsById[id])
        .filter((post): post is CursoPost => post !== undefined),
    [postIds, postsById]
  );

  const filteredPosts = useMemo(() => {
    const term = search.toLowerCase().trim();
    if (!term) return coursePosts;

    return coursePosts.filter((post) =>
      post.title.toLowerCase().includes(term)
    );
  }, [coursePosts, search]);

  // Disponíveis = posts de fora do curso (servidor) + posts que estavam
  // salvos mas foram removidos agora (ainda sem salvar).
  const availablePosts = useMemo(() => {
    const pool = Array.from(new Set([...availableIds, ...savedPostIds]));

    return pool
      .filter((id) => !postIds.includes(id))
      .map((id) => postsById[id])
      .filter((post): post is CursoPost => post !== undefined);
  }, [availableIds, savedPostIds, postIds, postsById]);

  const filteredAvailablePosts = useMemo(() => {
    const term = addSearch.toLowerCase().trim();
    if (!term) return availablePosts;

    return availablePosts.filter((post) =>
      post.title.toLowerCase().includes(term)
    );
  }, [availablePosts, addSearch]);

  // ========================================
  // REORDENAR
  // ========================================

  const movePost = (postId: string, direction: number) => {
    setPostIds((current) => {
      const currentIndex = current.indexOf(postId);
      const targetIndex = currentIndex + direction;

      if (
        currentIndex === -1 ||
        targetIndex < 0 ||
        targetIndex >= current.length
      ) {
        return current;
      }

      const updated = [...current];

      [updated[currentIndex], updated[targetIndex]] = [
        updated[targetIndex],
        updated[currentIndex],
      ];

      return updated;
    });
  };

  // ========================================
  // REMOVER UM POST (fica pendente até salvar)
  // ========================================

  const removePost = (postId: string) => {
    setPostIds((current) => current.filter((id) => id !== postId));
  };

  // ========================================
  // REMOVER TODOS (fica pendente até salvar)
  // ========================================

  const removeAllPosts = () => {
    setPostIds([]);
    setSearch("");
  };

  // ========================================
  // ADICIONAR POSTS
  // ========================================

  const openAddModal = async () => {
    if (!cursoId) return;

    setSelectedToAdd([]);
    setAddSearch("");
    setAddModalVisible(true);
    setLoadingAvailable(true);

    const result = await adminGetAvailablePosts(cursoId);

    setLoadingAvailable(false);

    if (!result.success) {
      showErrorToast(
        "Erro ao carregar posts",
        getApiCourseErrorMessage(
          result,
          "Não foi possível carregar os posts disponíveis"
        )
      );
      return;
    }

    const posts = result.data.posts.map(toCursoPost);

    setPostsById((current) => ({
      ...current,
      ...Object.fromEntries(posts.map((post) => [post.id, post])),
    }));
    setAvailableIds(posts.map((post) => post.id));
  };

  const togglePostToAdd = (postId: string) => {
    setSelectedToAdd((current) =>
      current.includes(postId)
        ? current.filter((id) => id !== postId)
        : [...current, postId]
    );
  };

  const addSelectedPosts = () => {
    setPostIds((current) => [
      ...current,
      ...selectedToAdd.filter((id) => !current.includes(id)),
    ]);

    setSelectedToAdd([]);
    setAddSearch("");
    setAddModalVisible(false);
  };

  // ========================================
  // SALVAR TODAS AS ALTERAÇÕES
  // ========================================

  const handleSave = async () => {
    if (!curso || saving) return;

    setSaving(true);

    const result = await setCoursePosts(curso.id, postIds);

    setSaving(false);

    if (!result.success) {
      showErrorToast(
        "Erro ao salvar",
        getApiCourseErrorMessage(
          result,
          "Não foi possível salvar as alterações do curso"
        )
      );
      return;
    }

    setSavedPostIds([...postIds]);
  };

  // ========================================
  // CANCELAR TODAS AS ALTERAÇÕES
  // ========================================

  const handleCancel = () => {
    setPostIds([...savedPostIds]);
    setSearch("");
    setSelectedToAdd([]);
    setAddSearch("");
    setAddModalVisible(false);
  };

  // ========================================
  // CARREGANDO / ERRO / NÃO ENCONTRADO
  // ========================================

  const renderStatus = () => {
    if (loadState === "loading") {
      return (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#6C5CE7" />
        </View>
      );
    }

    if (loadState === "error") {
      return (
        <View style={styles.center}>
          <MaterialCommunityIcons
            name="playlist-remove"
            size={42}
            color="#AAA"
          />
          <Text style={styles.notFoundTitle}>
            Não foi possível carregar o curso
          </Text>
          <Text style={styles.notFoundText}>
            Verifique sua conexão e tente novamente.
          </Text>

          <TouchableOpacity
            style={styles.retryButton}
            onPress={loadCurso}
            activeOpacity={0.8}
          >
            <Text style={styles.retryText}>Tentar novamente</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <View style={styles.center}>
        <MaterialCommunityIcons
          name="playlist-play"
          size={42}
          color="#AAA"
        />
        <Text style={styles.notFoundTitle}>Curso não encontrado</Text>
        <Text style={styles.notFoundText}>
          Volte à lista de cursos e tente novamente.
        </Text>
      </View>
    );
  };

  // ========================================
  // ITEM DA LISTA
  // ========================================

  const renderPost = ({ item }: { item: CursoPost }) => {
    const orderIndex = postIds.indexOf(item.id);

    return (
      <View style={styles.postRow}>
        <View style={styles.orderNumber}>
          <Text style={styles.orderNumberText}>{orderIndex + 1}</Text>
        </View>

        <View style={styles.postIcon}>
          <PostTypeIcon type={item.type} />
        </View>

        <View style={styles.postContent}>
          <Text style={styles.postTitle} numberOfLines={2}>
            {item.title}
          </Text>
        </View>

        <TouchableOpacity
          style={[
            styles.orderButton,
            orderIndex === 0 && styles.disabledOrderButton,
          ]}
          disabled={orderIndex === 0}
          onPress={() => movePost(item.id, -1)}
          accessibilityLabel="Mover post para cima"
        >
          <MaterialCommunityIcons
            name="arrow-up"
            size={21}
            color={orderIndex === 0 ? "#CCC" : "#444"}
          />
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.orderButton,
            orderIndex === postIds.length - 1 &&
              styles.disabledOrderButton,
          ]}
          disabled={orderIndex === postIds.length - 1}
          onPress={() => movePost(item.id, 1)}
          accessibilityLabel="Mover post para baixo"
        >
          <MaterialCommunityIcons
            name="arrow-down"
            size={21}
            color={orderIndex === postIds.length - 1 ? "#CCC" : "#444"}
          />
        </TouchableOpacity>

        {/* LIXEIRA: REMOÇÃO IMEDIATA */}

        <TouchableOpacity
          style={styles.removeButton}
          onPress={() => removePost(item.id)}
          accessibilityLabel={`Remover ${item.title}`}
        >
          <MaterialCommunityIcons
            name="trash-can-outline"
            size={21}
            color="#222"
          />
        </TouchableOpacity>
      </View>
    );
  };

  // ========================================
  // CURSO NÃO ENCONTRADO
  // ========================================

  if (!curso || loadState !== "ready") {
    return renderStatus();
  }

  // ========================================
  // RENDERIZAÇÃO PRINCIPAL
  // ========================================

  return (
    <View style={styles.container}>
      {/* CABEÇALHO */}

      <View style={styles.courseHeader}>
        <Text style={styles.title}>{curso.title}</Text>

        <Text style={styles.description}>
          {curso.description || "Sem descrição"}
        </Text>

        <View style={styles.countContainer}>
          <MaterialCommunityIcons
            name="file-document-outline"
            size={21}
            color="#6C5CE7"
          />
          <Text style={styles.count}>
            {postIds.length} {postIds.length === 1 ? "post" : "posts"}
          </Text>
        </View>
      </View>

      {/* PESQUISA E AÇÕES */}

      <View style={styles.actionsRow}>
        <TextInput
          placeholder="Pesquisar posts..."
          placeholderTextColor="#999"
          value={search}
          onChangeText={setSearch}
          style={styles.search}
        />

        <TouchableOpacity
          style={styles.addButton}
          onPress={openAddModal}
          accessibilityLabel="Adicionar posts"
        >
          <Ionicons name="add" size={27} color="white" />
        </TouchableOpacity>

        {/* LIXEIRA: REMOVER TODOS IMEDIATAMENTE */}

        {postIds.length > 0 && (
          <TouchableOpacity
            style={styles.removeAllButton}
            onPress={removeAllPosts}
            accessibilityLabel="Remover todos os posts"
          >
            <View
  style={{
    alignItems: "center",
    justifyContent: "center",
  }}
>
  <MaterialCommunityIcons
    name="trash-can-outline"
    size={21}
    color="#222"
  />

  <Text
    style={{
      fontSize: 9,
      lineHeight: 10,
      fontWeight: "900",
      color: "#222",
      marginTop: -2,
    }}
  >
    ALL
  </Text>
</View>
          </TouchableOpacity>
        )}
      </View>

      {/* LISTA */}

      <FlatList
        style={styles.postsList}
        data={filteredPosts}
        keyExtractor={(item) => item.id}
        renderItem={renderPost}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.listContent,
          filteredPosts.length === 0 && styles.emptyListContent,
        ]}
        ListEmptyComponent={
          <View style={styles.empty}>
            <MaterialCommunityIcons
              name="playlist-play"
              size={46}
              color="#BBB"
            />
            <Text style={styles.emptyTitle}>
              {search
                ? "Nenhum post encontrado"
                : "Nenhum post neste curso"}
            </Text>
            <Text style={styles.emptyText}>
              {search
                ? "Tente pesquisar por outro nome."
                : "Adicione posts usando o botão + acima."}
            </Text>
          </View>
        }
      />

      {/* RODAPÉ FIXO: SALVAR E CANCELAR */}

      {hasChanges && (
        <View style={styles.footer}>
          <View style={styles.pendingInfo}>
            <Ionicons
              name="alert-circle-outline"
              size={18}
              color="#6C5CE7"
            />
            <Text style={styles.pendingText}>Alterações pendentes</Text>
          </View>

          <View style={styles.footerButtons}>
            <TouchableOpacity
              style={styles.footerCancelButton}
              onPress={handleCancel}
              activeOpacity={0.8}
            >
              <Ionicons name="close" size={19} color="#444" />
              <Text style={styles.footerCancelText}>Cancelar</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.footerSaveButton}
              onPress={handleSave}
              activeOpacity={0.8}
            >
              <Ionicons name="checkmark" size={19} color="white" />
              <Text style={styles.footerSaveText}>
                {saving ? "Salvando..." : "Salvar"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* MODAL: ADICIONAR POSTS */}

      <Modal
        visible={addModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setAddModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.addModal}>
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderContent}>
                <Text style={styles.modalTitle}>Adicionar posts</Text>
                <TextInput
                  placeholder="Pesquisar posts..."
                  placeholderTextColor="#999"
                  value={addSearch}
                  onChangeText={setAddSearch}
                  style={styles.addSearch}
                />
              </View>

              <TouchableOpacity
                onPress={() => setAddModalVisible(false)}
              >
                <Ionicons name="close" size={26} color="#555" />
              </TouchableOpacity>
            </View>

            <FlatList
              data={filteredAvailablePosts}
              keyExtractor={(item) => item.id}
              style={styles.addList}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item }) => {
                const selected = selectedToAdd.includes(item.id);

                return (
                  <TouchableOpacity
                    style={styles.selectPostRow}
                    onPress={() => togglePostToAdd(item.id)}
                    activeOpacity={0.7}
                  >
                    <View
                      style={[
                        styles.checkbox,
                        selected && styles.checkboxSelected,
                      ]}
                    >
                      {selected && (
                        <Ionicons
                          name="checkmark"
                          size={17}
                          color="white"
                        />
                      )}
                    </View>

                    <View style={styles.selectPostIcon}>
                      <PostTypeIcon type={item.type} />
                    </View>

                    <View style={styles.selectPostContent}>
                      <Text
                        style={styles.selectPostTitle}
                        numberOfLines={2}
                      >
                        {item.title}
                      </Text>
                      
                    </View>
                  </TouchableOpacity>
                );
              }}
              ListEmptyComponent={
                <View style={styles.modalEmpty}>
                  <MaterialCommunityIcons
                    name="playlist-check"
                    size={36}
                    color="#BBB"
                  />
                  <Text style={styles.modalEmptyText}>
                    {loadingAvailable
                      ? "Carregando posts..."
                      : availablePosts.length === 0
                      ? "Todos os posts disponíveis já estão neste curso."
                      : "Nenhum post encontrado para essa pesquisa."}
                  </Text>
                </View>
              }
            />

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setAddModalVisible(false)}
              >
                <Text style={styles.cancelText}>Fechar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.saveButton,
                  selectedToAdd.length === 0 &&
                    styles.saveButtonDisabled,
                ]}
                disabled={selectedToAdd.length === 0}
                onPress={addSelectedPosts}
              >
                <Text style={styles.saveText}>
                  Adicionar
                  {selectedToAdd.length > 0
                    ? ` (${selectedToAdd.length})`
                    : ""}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ========================================
// ESTILOS
// ========================================

const styles = StyleSheet.create({
  retryButton: {
    marginTop: 16,
    backgroundColor: "#6C5CE7",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 22,
  },

  retryText: {
    color: "white",
    fontWeight: "700",
  },

  container: {
    flex: 1,
    minHeight: 0,
    backgroundColor: "#F5F6FA",
    paddingHorizontal: 15,
    paddingTop: 15,
    paddingBottom: 0,
  },

  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F5F6FA",
    padding: 24,
  },

  notFoundTitle: {
    fontSize: 18,
    color: "#333",
    fontWeight: "700",
    marginTop: 12,
  },

  notFoundText: {
    fontSize: 14,
    color: "#888",
    textAlign: "center",
    marginTop: 6,
  },

  courseHeader: {
    backgroundColor: "white",
    borderRadius: 16,
    padding: 18,
    marginBottom: 12,
  },

  title: {
    fontSize: 24,
    fontWeight: "800",
    color: "#222",
  },

  description: {
    fontSize: 14,
    color: "#777",
    marginTop: 6,
    lineHeight: 20,
  },

  countContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 12,
  },

  count: {
    marginLeft: 6,
    color: "#6C5CE7",
    fontWeight: "700",
  },

  actionsRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
    gap: 8,
  },

  search: {
    flex: 1,
    minWidth: 0,
    backgroundColor: "white",
    borderRadius: 25,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: "#DDD",
    fontSize: 15,
    color: "#222",
  },

  addButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#000",
    alignItems: "center",
    justifyContent: "center",
  },

  removeAllButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "white",
    borderWidth: 1,
    borderColor: "#DDD",
    alignItems: "center",
    justifyContent: "center",
  },

  postsList: {
    flex: 1,
    minHeight: 0,
  },

  listContent: {
    paddingTop: 5,
    paddingBottom: 15,
  },

  emptyListContent: {
    flexGrow: 1,
  },

  postRow: {
  backgroundColor: "white",
  borderRadius: 12,
  paddingHorizontal: 9,
  paddingVertical: 6,
  marginBottom: 6,
  flexDirection: "row",
  alignItems: "center",
  minHeight: 48,
},

  orderNumber: {
    width: 25,
    height: 25,
    borderRadius: 13,
    backgroundColor: "#F0EDFE",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 8,
  },

  orderNumberText: {
    fontSize: 12,
    color: "#6C5CE7",
    fontWeight: "800",
  },

  postIcon: {
    width: 27,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 7,
  },

  postContent: {
    flex: 1,
    minWidth: 0,
    justifyContent: "center",
    marginRight: 4,
  },

  postTitle: {
  fontSize: 14,
  lineHeight: 18,
  fontWeight: "600",
  color: "#333",
},

  postType: {
    fontSize: 12,
    color: "#888",
    marginTop: 3,
  },

  orderButton: {
    width: 29,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
    backgroundColor: "#F7F7FA",
    marginLeft: 2,
  },

  disabledOrderButton: {
    backgroundColor: "#FAFAFA",
  },

  removeButton: {
    width: 32,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 2,
  },

  empty: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 50,
    paddingHorizontal: 25,
  },

  emptyTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#555",
    marginTop: 10,
    textAlign: "center",
  },

  emptyText: {
    color: "#999",
    textAlign: "center",
    marginTop: 5,
    lineHeight: 20,
  },

  // RODAPÉ

  footer: {
    flexDirection: "column",
    gap: 10,
    paddingHorizontal: 2,
    paddingTop: 12,
    paddingBottom: 12,
    borderTopWidth: 1,
    borderTopColor: "#E4E4E8",
    backgroundColor: "#F5F6FA",
  },

  pendingInfo: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },

  pendingText: {
    color: "#6C5CE7",
    fontSize: 13,
    fontWeight: "700",
    marginLeft: 6,
  },

  footerButtons: {
    flexDirection: "row",
    gap: 10,
  },

  footerCancelButton: {
    flex: 1,
    minHeight: 46,
    borderRadius: 24,
    backgroundColor: "#E9E9EE",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
  },

  footerCancelText: {
    color: "#444",
    fontSize: 14,
    fontWeight: "700",
    marginLeft: 5,
  },

  footerSaveButton: {
    flex: 1,
    minHeight: 46,
    borderRadius: 24,
    backgroundColor: "#6C5CE7",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
  },

  footerSaveText: {
    color: "white",
    fontSize: 14,
    fontWeight: "700",
    marginLeft: 5,
  },

  // MODAL DE ADIÇÃO

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    padding: 20,
  },

  addModal: {
    width: "100%",
    maxWidth: 540,
    maxHeight: "85%",
    alignSelf: "center",
    backgroundColor: "white",
    borderRadius: 20,
    overflow: "hidden",
  },

  modalHeader: {
    padding: 18,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    borderBottomWidth: 1,
    borderBottomColor: "#EEE",
  },

  modalHeaderContent: {
    flex: 1,
    minWidth: 0,
    marginRight: 12,
  },

  modalTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#222",
  },

  addSearch: {
    backgroundColor: "#F5F6FA",
    borderRadius: 22,
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: "#E2E2E2",
    marginTop: 12,
    fontSize: 14,
    color: "#222",
  },

  addList: {
    flexGrow: 0,
    flexShrink: 1,
    paddingHorizontal: 15,
  },

  selectPostRow: {
    minHeight: 67,
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#F1F1F1",
    paddingVertical: 9,
  },

  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: "#CCC",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 11,
  },

  checkboxSelected: {
    backgroundColor: "#6C5CE7",
    borderColor: "#6C5CE7",
  },

  selectPostIcon: {
    width: 27,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 9,
  },

  selectPostContent: {
    flex: 1,
    minWidth: 0,
  },

  selectPostTitle: {
    fontSize: 14,
    lineHeight: 19,
    fontWeight: "600",
    color: "#333",
  },

  modalEmpty: {
    padding: 30,
    alignItems: "center",
    justifyContent: "center",
  },

  modalEmptyText: {
    textAlign: "center",
    color: "#888",
    lineHeight: 20,
    marginTop: 10,
  },

  modalFooter: {
    flexDirection: "row",
    padding: 15,
    borderTopWidth: 1,
    borderTopColor: "#EEE",
  },

  cancelButton: {
    flex: 1,
    minHeight: 46,
    borderRadius: 23,
    backgroundColor: "#F1F1F1",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 8,
    paddingHorizontal: 10,
  },

  cancelText: {
    color: "#555",
    fontWeight: "700",
  },

  saveButton: {
    flex: 1,
    minHeight: 46,
    borderRadius: 23,
    backgroundColor: "#6C5CE7",
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
    paddingHorizontal: 10,
  },

  saveButtonDisabled: {
    backgroundColor: "#CCC",
  },

  saveText: {
    color: "white",
    fontWeight: "700",
  },
});