import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
} from "react";

import {
  ActivityIndicator,
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { showErrorToast, showWarningToast, showSuccessToast } from '../utils/toast';
import Checkbox from "expo-checkbox";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";

import ListItem, { PostType } from "../components/ListItem";
import {
  adminGetAllPosts,
  adminDeletePost,
  AdminPost,
} from "../services/postService";
import { getApiPostErrorMessage } from "../utils/apiErrorMessage";

/**
 * Nomes das rotas de edição. Registre no navigator os MESMOS componentes das
 * telas de criação com estes nomes (veja o exemplo no final da resposta).
 */
const EDIT_ROUTES = {
  ARTICLE: "EditArticle",
  YOUTUBE_VIDEO: "EditYoutubeVideo",
} as const;

type Row = {
  id: string;
  title: string;
  type: PostType; // "article" | "video" (o que o ListItem espera)
  apiType: AdminPost["type"];
  status: "Ativo" | "Inativo";
  groups: string[];
};

// Ativo = dentro da janela start_date/end_date (datas vazias = sem limite)
const getStatus = (post: AdminPost): "Ativo" | "Inativo" => {
  const now = Date.now();
  const start = post.start_date ? Date.parse(post.start_date) : null;
  const end = post.end_date ? Date.parse(post.end_date) : null;

  if (start !== null && !Number.isNaN(start) && start > now) return "Inativo";
  if (end !== null && !Number.isNaN(end) && end < now) return "Inativo";
  return "Ativo";
};

// A lista do admin traz só os ids dos grupos; mostramos um resumo.
const getGroupLabels = (post: AdminPost): string[] => {
  const n = post.groups?.length ?? 0;
  if (n === 0) return ["Público"];
  return [`${n} grupo${n > 1 ? "s" : ""}`];
};

const toRow = (post: AdminPost): Row => ({
  id: post._id,
  title: post.title,
  type: post.type === "ARTICLE" ? "article" : "video",
  apiType: post.type,
  status: getStatus(post),
  groups: getGroupLabels(post),
});

const FILTERS = ["Todos", "Ativos", "Inativos", "Artigo", "Video"];

export default function PostsScreen() {
  const navigation = useNavigation<any>();

  const [posts, setPosts] = useState<AdminPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("Todos");
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedPosts, setSelectedPosts] = useState<string[]>([]);

  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
const [deleting, setDeleting] = useState(false);
const [deleteError, setDeleteError] = useState<string | null>(null);

const handleDeletePost = () => {
  if (selectedPosts.length !== 1) return;

  setDeleteError(null);
  setDeleteModalVisible(true);
};

const confirmDeletePost = async () => {
  if (selectedPosts.length !== 1) {
    showWarningToast(
      "Seleção inválida!",
      "Selecione apenas um post para excluir."
    );
    return;
  }

  const postId = selectedPosts[0];

  setDeleting(true);
  setDeleteError(null);

  try {
    const result = await adminDeletePost(postId);

    if (result.success) {
      setPosts((prev) =>
        prev.filter((item) => item._id !== postId)
      );

      setSelectedPosts([]);
      setSelectionMode(false);
      setDeleteModalVisible(false);

      showSuccessToast(
        "Post excluído!",
        "A publicação foi excluída com sucesso."
      );
    } else {
      const message = getApiPostErrorMessage(
        result,
        "Não foi possível excluir o post."
      );

      setDeleteError(message);

      showErrorToast(
        "Erro ao excluir!",
        message
      );
    }
  } catch (error) {
    console.error("Erro ao excluir post:", error);

    const message = "Ocorreu um erro ao excluir o post. Tente novamente.";

    setDeleteError(message);

    showErrorToast(
      "Erro ao excluir!",
      message
    );
  } finally {
    setDeleting(false);
  }
};

  /* ---------------- CARREGAR ---------------- */

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);

    const result = await adminGetAllPosts();

    if (result.success) {
      setPosts(result.data);
      setError(null);
    } else {
      setError(getApiPostErrorMessage(result, "Não foi possível carregar os posts"));
    }

    setLoading(false);
    setRefreshing(false);
  }, []);

  // recarrega sempre que a tela ganha foco (ex.: volta da edição)
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  /* ---------------- SELEÇÃO ---------------- */

  useEffect(() => {
    if (selectedPosts.length === 0) {
      setSelectionMode(false);
    }
  }, [selectedPosts]);

  useLayoutEffect(() => {
    if (!selectionMode) {
      navigation.setOptions({
        title: "Posts",
        headerLeft: undefined,
      });
    } else {
      navigation.setOptions({
        title: `${selectedPosts.length} selecionado(s)`,
        headerLeft: () => (
          <TouchableOpacity
            style={styles.headerCloseButton}
            onPress={() => {
              setSelectionMode(false);
              setSelectedPosts([]);
            }}
          >
            <Ionicons name="close" size={25} color="black" />
          </TouchableOpacity>
        ),
      });
    }
  }, [navigation, selectionMode, selectedPosts]);

  /* ---------------- FILTROS ---------------- */

  const rows = useMemo(() => posts.map(toRow), [posts]);

  const filteredPosts = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return rows.filter((post) => {
      const matchesSearch = post.title.toLowerCase().includes(normalizedSearch);

      let matchesFilter = true;

      switch (filter) {
        case "Ativos":
          matchesFilter = post.status === "Ativo";
          break;
        case "Inativos":
          matchesFilter = post.status === "Inativo";
          break;
        case "Artigo":
          matchesFilter = post.type === "article";
          break;
        case "Video":
          matchesFilter = post.type === "video";
          break;
      }

      return matchesSearch && matchesFilter;
    });
  }, [rows, search, filter]);

  const togglePost = (id: string) => {
    setSelectedPosts((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const onLongPress = (id: string) => {
    if (!selectionMode) {
      setSelectionMode(true);
      setSelectedPosts([id]);
    }
  };

  const onPress = (row: Row) => {
    if (selectionMode) {
      togglePost(row.id);
      return;
    }

    // cada type tem a sua tela de edição
    navigation.navigate(EDIT_ROUTES[row.apiType], { postId: row.id });
  };

  const allSelected =
    filteredPosts.length > 0 &&
    filteredPosts.every((post) => selectedPosts.includes(post.id));

  const toggleAll = () => {
    if (allSelected) {
      setSelectedPosts([]);
    } else {
      setSelectedPosts(filteredPosts.map((post) => post.id));
    }
  };

  /* ---------------- RENDER ---------------- */

  if (loading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color="#6C5CE7" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Pesquisa */}
      <TextInput
        placeholder="Pesquisar título"
        placeholderTextColor="#999"
        value={search}
        onChangeText={setSearch}
        style={styles.search}
      />

      {/* Filtros */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filtersScroll}
        contentContainerStyle={styles.filtersContent}
      >
        {FILTERS.map((item) => (
          <TouchableOpacity
            key={item}
            style={[styles.filter, filter === item && styles.filterSelected]}
            onPress={() => setFilter(item)}
          >
            <Text
              style={[
                styles.filterText,
                filter === item && styles.filterTextSelected,
              ]}
            >
              {item}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Barra de seleção */}
      {selectionMode && (
        <View style={styles.selectAll}>
          <View style={styles.selectAllLeft}>
            <Checkbox
              value={allSelected}
              onValueChange={toggleAll}
              color={allSelected ? "#6C5CE7" : undefined}
            />

            <Text style={styles.selectAllText}>
              Marcar todos ({filteredPosts.length})
            </Text>
          </View>

          <View style={styles.selectAllActions}>
  <TouchableOpacity
    onPress={handleDeletePost}
    style={styles.actionButton}
    disabled={selectedPosts.length !== 1}
  >
    <Ionicons
      name="trash-outline"
      size={22}
      color={selectedPosts.length === 1 ? "#E53935" : "#AAA"}
    />
  </TouchableOpacity>
</View>
        </View>
      )}

      {/* Lista */}
      <FlatList
        style={styles.list}
        data={filteredPosts}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        refreshing={refreshing}
        onRefresh={() => load(true)}
        renderItem={({ item }) => (
          <ListItem
            variant="posts"
            type={item.type}
            label={item.title}
            groups={item.groups}
            selectionMode={selectionMode}
            selected={selectedPosts.includes(item.id)}
            onPress={() => onPress(item)}
            onLongPress={() => onLongPress(item.id)}
            onToggle={() => togglePost(item.id)}
          />
        )}
        ListEmptyComponent={
          error ? (
            <View style={styles.empty}>
              <Ionicons name="cloud-offline-outline" size={32} color="#AAA" />
              <Text style={styles.emptyText}>{error}</Text>
              <TouchableOpacity style={styles.retryButton} onPress={() => load(true)}>
                <Text style={styles.retryText}>Tentar novamente</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.empty}>
              <Ionicons name="search-outline" size={32} color="#AAA" />
              <Text style={styles.emptyText}>Nenhum post encontrado</Text>
            </View>
          )
        }
      />
      <Modal
  visible={deleteModalVisible}
  transparent
  animationType="fade"
  onRequestClose={() => {
    if (!deleting) setDeleteModalVisible(false);
  }}
>
  <View style={styles.modalOverlay}>
    <View style={styles.modalContent}>

      <View style={styles.deleteIconContainer}>
        <Ionicons
          name="trash-outline"
          size={30}
          color="#E53935"
        />
      </View>

      <Text style={styles.modalTitle}>
        Excluir publicação?
      </Text>

      <Text style={styles.modalDescription}>
        Você tem certeza que deseja excluir este post?
        Essa ação não poderá ser desfeita.
      </Text>

      {deleteError && (
        <Text style={styles.deleteError}>
          {deleteError}
        </Text>
      )}

      <View style={styles.modalButtons}>

        <TouchableOpacity
          style={styles.cancelButton}
          disabled={deleting}
          onPress={() => {
            setDeleteModalVisible(false);
            setDeleteError(null);
          }}
        >
          <Text style={styles.cancelButtonText}>
            Cancelar
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.confirmDeleteButton}
          disabled={deleting}
          onPress={confirmDeletePost}
        >
          {deleting ? (
            <ActivityIndicator color="white" size="small" />
          ) : (
            <Text style={styles.confirmDeleteText}>
              Excluir
            </Text>
          )}
        </TouchableOpacity>

      </View>
    </View>
  </View>
</Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F6FA",
    paddingHorizontal: 12,
  },
  centered: { justifyContent: "center", alignItems: "center" },

  search: {
    backgroundColor: "white",
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 9,
    height: 42,
    marginTop: 10,
    marginBottom: 9,
    borderWidth: 1,
    borderColor: "#E1E1E1",
    fontSize: 14,
  },

  filtersScroll: { height: 38, flexGrow: 0, marginBottom: 3 },
  filtersContent: { height: 34, alignItems: "center", paddingRight: 5 },

  filter: {
    height: 32,
    paddingHorizontal: 13,
    borderRadius: 16,
    backgroundColor: "white",
    marginRight: 6,
    borderWidth: 1,
    borderColor: "#DDD",
    justifyContent: "center",
    alignItems: "center",
  },
  filterSelected: { backgroundColor: "#6C5CE7", borderColor: "#6C5CE7" },
  filterText: { color: "#555", fontSize: 12, fontWeight: "600" },
  filterTextSelected: { color: "white" },

  selectAll: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 7,
    marginBottom: 3,
    minHeight: 32,
  },
  selectAllLeft: { flexDirection: "row", alignItems: "center", marginLeft: 11 },
  selectAllText: { marginLeft: 8, fontSize: 13, color: "#444" },
  selectAllActions: { flexDirection: "row", alignItems: "center" },
  actionButton: { padding: 5, marginLeft: 5 },

  list: { flex: 1 },
  listContent: { paddingTop: 5, paddingBottom: 15 },

  empty: { alignItems: "center", justifyContent: "center", paddingTop: 50 },
  emptyText: { marginTop: 8, color: "#999", fontSize: 14, textAlign: "center" },
  retryButton: {
    marginTop: 14,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 16,
    backgroundColor: "#6C5CE7",
  },
  retryText: { color: "white", fontWeight: "600", fontSize: 13 },

  headerCloseButton: { marginLeft: 14 },
  // MODAL DE EXCLUSÃO

modalOverlay: {
  flex: 1,
  backgroundColor: "rgba(0,0,0,0.5)",
  justifyContent: "center",
  alignItems: "center",
  paddingHorizontal: 25,
},

modalContent: {
  width: "100%",
  backgroundColor: "#FFFFFF",
  borderRadius: 20,
  padding: 24,
  alignItems: "center",
},

deleteIconContainer: {
  width: 65,
  height: 65,
  borderRadius: 33,
  backgroundColor: "#FDECEC",
  justifyContent: "center",
  alignItems: "center",
  marginBottom: 16,
},

modalTitle: {
  fontSize: 19,
  fontWeight: "700",
  color: "#222",
  marginBottom: 10,
},

modalDescription: {
  fontSize: 14,
  color: "#777",
  textAlign: "center",
  lineHeight: 21,
  marginBottom: 22,
},

deleteError: {
  color: "#E53935",
  fontSize: 13,
  textAlign: "center",
  marginBottom: 15,
},

modalButtons: {
  flexDirection: "row",
  width: "100%",
  gap: 10,
},

cancelButton: {
  flex: 1,
  height: 45,
  borderRadius: 12,
  backgroundColor: "#F0F0F0",
  justifyContent: "center",
  alignItems: "center",
},

cancelButtonText: {
  color: "#444",
  fontSize: 14,
  fontWeight: "600",
},

confirmDeleteButton: {
  flex: 1,
  height: 45,
  borderRadius: 12,
  backgroundColor: "#E53935",
  justifyContent: "center",
  alignItems: "center",
},

confirmDeleteText: {
  color: "#FFFFFF",
  fontSize: 14,
  fontWeight: "700",
},
});
