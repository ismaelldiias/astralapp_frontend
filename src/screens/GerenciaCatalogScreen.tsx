import React, { useCallback, useMemo, useRef, useState } from "react";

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

import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";

import ListItem from "../components/ListItem";

import {
  adminDeleteProduct,
  adminGetProducts,
  AdminCatalogItem,
} from "../services/productService";

import { getGroupOptions } from "../services/groupService";
import { deleteImages } from "../services/storageService";
import { getCloudinaryPublicId } from "../services/postService";

import { getApiCatalogErrorMessage } from "../utils/apiErrorMessage";
import { showErrorToast } from "../utils/toast";

// Nome da rota que renderiza o CreateCatalogItem (ajuste se for outro).
// Ao receber `catalogItem` nos params, a tela entra em modo edição.
const EDIT_ROUTE = "CatalogoDetailsScreen";

export default function GerenciaCatalogoScreen() {
  const navigation = useNavigation<any>();

  /* =========================
     PRODUTOS (API)
  ========================= */

  const [products, setProducts] = useState<AdminCatalogItem[]>([]);
  const [groupTitles, setGroupTitles] = useState<Record<string, string>>({});

  const [loading, setLoading] = useState(true); // carga inicial
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const hasDataRef = useRef(false);

  const [search, setSearch] = useState("");

  // Filtro único: "Todos" ou uma categoria (type).
  const [filter, setFilter] = useState("Todos");

  const loadProducts = useCallback(async (pullToRefresh = false) => {
    if (pullToRefresh) setRefreshing(true);

    // Produtos e títulos dos grupos em paralelo
    const [productsResult, groupsResult] = await Promise.all([
      adminGetProducts(),
      getGroupOptions(),
    ]);

    if (groupsResult.success) {
      setGroupTitles(
        Object.fromEntries(groupsResult.data.map((g) => [g.id, g.title]))
      );
    }

    if (productsResult.success) {
      hasDataRef.current = true;
      setProducts(productsResult.data);
      setLoadError(null);
    } else {
      const message = getApiCatalogErrorMessage(
        productsResult,
        "Não foi possível carregar os produtos"
      );

      if (!hasDataRef.current) {
        setLoadError(message);
      } else {
        showErrorToast("Erro ao atualizar produtos", message);
      }
    }

    setLoading(false);
    setRefreshing(false);
  }, []);

  // Recarrega ao ganhar foco (ex.: voltando da tela de criar/editar)
  useFocusEffect(
    useCallback(() => {
      loadProducts();
    }, [loadProducts])
  );

  // Categorias dinâmicas, sem duplicatas e em ordem alfabética.
  const categories = useMemo(
    () =>
      Array.from(new Set(products.map((product) => product.type))).sort((a, b) =>
        a.localeCompare(b, "pt-BR", { sensitivity: "base" })
      ),
    [products]
  );

  // Se a categoria filtrada deixou de existir (ex.: removeu o último item), volta p/ "Todos"
  const activeFilter =
    filter === "Todos" || categories.includes(filter) ? filter : "Todos";

  /* =========================
     GAVETA DE AÇÕES
  ========================= */

  const [actionModalVisible, setActionModalVisible] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);

  /* =========================
     MODAL DE REMOÇÃO
  ========================= */

  const [removeModalVisible, setRemoveModalVisible] = useState(false);
  const [productToRemove, setProductToRemove] =
    useState<AdminCatalogItem | null>(null);
  const [removing, setRemoving] = useState(false);
  const [removeError, setRemoveError] = useState<string | null>(null);

  /* =========================
     PESQUISA + FILTROS
  ========================= */

  const filteredProducts = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("pt-BR");

    return products.filter((product) => {
      const matchesSearch =
        !term ||
        product.title.toLocaleLowerCase("pt-BR").includes(term) ||
        product.type.toLocaleLowerCase("pt-BR").includes(term);

      const matchesFilter = activeFilter === "Todos" || product.type === activeFilter;

      return matchesSearch && matchesFilter;
    });
  }, [products, search, activeFilter]);

  const selectedProduct = useMemo(
    () => products.find((product) => product._id === selectedProductId) ?? null,
    [products, selectedProductId]
  );

  /* =========================
     NAVEGAÇÃO (item -> edição)
  ========================= */

  const handleProductPress = (product: AdminCatalogItem) => {
    navigation.navigate(EDIT_ROUTE, { catalogItem: product });
  };

  /* =========================
     LONG PRESS (só remover)
  ========================= */

  const handleProductLongPress = (productId: string) => {
    setSelectedProductId(productId);
    setActionModalVisible(true);
  };

  const closeActionModal = () => {
    setActionModalVisible(false);
    setSelectedProductId(null);
  };

  /* =========================
     REMOÇÃO
  ========================= */

  const handleRemoveProduct = (productId: string) => {
    const product = products.find((item) => item._id === productId);
    if (!product) return;

    setActionModalVisible(false);
    setProductToRemove(product);
    setRemoveError(null);
    setRemoveModalVisible(true);
  };

  const closeRemoveModal = () => {
    if (removing) return;

    setRemoveModalVisible(false);
    setProductToRemove(null);
    setRemoveError(null);
  };

  const confirmRemoveProduct = async () => {
    if (!productToRemove || removing) return;

    setRemoving(true);
    setRemoveError(null);

    const result = await adminDeleteProduct(productToRemove._id);

    setRemoving(false);

    // 404 = já não existe mais: trata como removido
    const alreadyGone = !result.success && result.status === 404;

    if (!result.success && !alreadyGone) {
      setRemoveError(
        getApiCatalogErrorMessage(result, "Não foi possível remover o produto")
      );
      return;
    }

    // Apaga a capa do Cloudinary (best effort; não bloqueia a remoção)
    const publicId = productToRemove.link_thumbnail
      ? getCloudinaryPublicId(productToRemove.link_thumbnail)
      : null;

    if (publicId) {
      deleteImages([publicId]).catch(() => {});
    }

    setProducts((current) =>
      current.filter((product) => product._id !== productToRemove._id)
    );

    setRemoveModalVisible(false);
    setProductToRemove(null);
  };

  /* =========================
     ITEM DA LISTA
  ========================= */

  const groupLabels = (product: AdminCatalogItem) =>
    (product.groups ?? [])
      .filter((id) => id !== "public")
      .map((id) => groupTitles[id] ?? "—");

  const renderProduct = ({ item }: { item: AdminCatalogItem }) => (
    <ListItem
      variant="catalogs"
      label={item.title}
      category={item.type}
      groups={groupLabels(item)}
      onPress={() => handleProductPress(item)}
      onLongPress={() => handleProductLongPress(item._id)}
    />
  );

  /* =========================
     TELA
  ========================= */

  return (
    <View style={styles.container}>
      {/* PESQUISA */}

      <View style={styles.searchRow}>
        <TextInput
          placeholder="Pesquisar produtos..."
          placeholderTextColor="#999"
          value={search}
          onChangeText={setSearch}
          style={styles.search}
        />
      </View>

      {/* FILTROS: CATEGORIAS */}

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentOffset={{ x: 0, y: 0 }}
        contentContainerStyle={styles.filtersContent}
        style={styles.filtersScroll}
      >
        {["Todos", ...categories].map((item) => (
          <TouchableOpacity
            key={item}
            style={[styles.filter, activeFilter === item && styles.filterSelected]}
            onPress={() => setFilter(item)}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.filterText,
                activeFilter === item && styles.filterTextSelected,
              ]}
            >
              {item}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* LISTA / LOADING / ERRO */}

      {loading ? (
        <View style={styles.empty}>
          <ActivityIndicator size="large" color="#6C5CE7" />
        </View>
      ) : loadError ? (
        <View style={styles.empty}>
          <Ionicons name="cloud-offline-outline" size={50} color="#BBB" />
          <Text style={styles.emptyTitle}>Não foi possível carregar</Text>
          <Text style={styles.emptyText}>{loadError}</Text>

          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => {
              setLoading(true);
              setLoadError(null);
              loadProducts();
            }}
          >
            <Text style={styles.retryText}>Tentar novamente</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={filteredProducts}
          keyExtractor={(item) => item._id}
          renderItem={renderProduct}
          showsVerticalScrollIndicator={false}
          refreshing={refreshing}
          onRefresh={() => loadProducts(true)}
          contentContainerStyle={{ paddingTop: 10, paddingBottom: 30 }}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="cube-outline" size={50} color="#BBB" />

              <Text style={styles.emptyTitle}>Nenhum produto encontrado</Text>

              <Text style={styles.emptyText}>
                {search.trim()
                  ? "Tente pesquisar por outro nome ou categoria."
                  : "Nenhum produto cadastrado no catálogo."}
              </Text>
            </View>
          }
        />
      )}

      {/* =================================================
          GAVETA DE AÇÕES (apenas remover)
      ================================================= */}

      <Modal
        visible={actionModalVisible}
        transparent
        animationType="slide"
        onRequestClose={closeActionModal}
      >
        <View style={styles.drawerOverlay}>
          <TouchableOpacity
            style={styles.drawerBackdrop}
            activeOpacity={1}
            onPress={closeActionModal}
          />

          <View style={styles.actionDrawer}>
            <View style={styles.drawerHandle} />

            <Text style={styles.drawerTitle}>{selectedProduct?.title}</Text>
            <Text style={styles.drawerSubtitle}>{selectedProduct?.type}</Text>

            <TouchableOpacity
              style={styles.actionOption}
              onPress={() => selectedProductId && handleRemoveProduct(selectedProductId)}
            >
              <View style={[styles.actionIcon, styles.removeIcon]}>
                <Ionicons name="trash-outline" size={22} color="#E74C3C" />
              </View>

              <View style={styles.actionTextContainer}>
                <Text style={[styles.actionTitle, styles.removeActionTitle]}>
                  Remover Produto
                </Text>
                <Text style={styles.actionDescription}>
                  Excluir este produto do catálogo
                </Text>
              </View>

              <Ionicons name="chevron-forward" size={20} color="#AAA" />
            </TouchableOpacity>

            <TouchableOpacity style={styles.drawerCancel} onPress={closeActionModal}>
              <Text style={styles.drawerCancelText}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* =================================================
          CONFIRMAÇÃO DE REMOÇÃO
      ================================================= */}

      <Modal
        visible={removeModalVisible}
        transparent
        animationType="fade"
        onRequestClose={closeRemoveModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.confirmModal}>
            <View style={styles.warningIcon}>
              <Ionicons name="trash-outline" size={28} color="#E74C3C" />
            </View>

            <Text style={styles.confirmTitle}>Remover produto?</Text>

            <Text style={styles.confirmText}>
              Tem certeza que deseja remover{" "}
              <Text style={{ fontWeight: "700" }}>{productToRemove?.title}</Text>?
            </Text>

            {removeError && (
              <Text style={[styles.inlineError, { textAlign: "center" }]}>
                {removeError}
              </Text>
            )}

            <View style={styles.confirmActions}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={closeRemoveModal}
                disabled={removing}
              >
                <Text style={styles.cancelText}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.deleteButton, removing && { opacity: 0.6 }]}
                onPress={confirmRemoveProduct}
                disabled={removing}
              >
                {removing ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text style={styles.deleteText}>Remover</Text>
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
  container: { flex: 1, backgroundColor: "#F5F6FA", paddingHorizontal: 12 },

  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 9,
    marginBottom: 7,
  },

  search: {
    flex: 1,
    minWidth: 0,
    height: 42,
    backgroundColor: "white",
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: "#E1E1E1",
    fontSize: 14,
  },

  filtersScroll: { height: 38, flexGrow: 0, flexShrink: 0, marginBottom: 3 },

  filtersContent: {
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 0,
    paddingRight: 5,
  },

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

  /* EMPTY / ERRO */

  empty: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 80,
    paddingHorizontal: 30,
  },

  emptyTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#555",
    marginTop: 12,
    textAlign: "center",
  },

  emptyText: { color: "#999", marginTop: 5, textAlign: "center", lineHeight: 20 },

  retryButton: {
    marginTop: 16,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#6C5CE7",
  },

  retryText: { color: "#6C5CE7", fontWeight: "700" },

  inlineError: { color: "#C0392B", fontSize: 13, marginTop: 4, marginBottom: 8 },

  /* GAVETA */

  drawerOverlay: { flex: 1, justifyContent: "flex-end" },

  drawerBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.45)",
  },

  actionDrawer: {
    backgroundColor: "white",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 25,
  },

  drawerHandle: {
    width: 42,
    height: 5,
    borderRadius: 3,
    backgroundColor: "#D5D5D5",
    alignSelf: "center",
    marginBottom: 18,
  },

  drawerTitle: {
    fontSize: 19,
    fontWeight: "800",
    color: "#222",
    textAlign: "center",
  },

  drawerSubtitle: {
    fontSize: 13,
    color: "#888",
    textAlign: "center",
    marginTop: 5,
    marginBottom: 15,
  },

  actionOption: {
    minHeight: 68,
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F1F1",
  },

  actionIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 13,
  },

  removeIcon: { backgroundColor: "#FDEDEC" },
  actionTextContainer: { flex: 1 },
  actionTitle: { fontSize: 16, fontWeight: "700", color: "#333" },
  removeActionTitle: { color: "#E74C3C" },
  actionDescription: { fontSize: 13, color: "#888", marginTop: 3 },

  drawerCancel: {
    height: 48,
    borderRadius: 24,
    backgroundColor: "#F1F1F1",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 15,
  },

  drawerCancelText: { fontSize: 15, fontWeight: "700", color: "#555" },

  /* MODAL */

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    padding: 20,
  },

  confirmModal: { backgroundColor: "white", borderRadius: 20, padding: 22 },

  warningIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#FDEDEC",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    marginBottom: 14,
  },

  confirmTitle: {
    fontSize: 20,
    fontWeight: "800",
    textAlign: "center",
    color: "#222",
  },

  confirmText: {
    textAlign: "center",
    color: "#777",
    lineHeight: 21,
    marginTop: 8,
    marginBottom: 20,
  },

  confirmActions: { flexDirection: "row" },

  cancelButton: {
    flex: 1,
    height: 46,
    borderRadius: 23,
    backgroundColor: "#F1F1F1",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 8,
  },

  cancelText: { color: "#555", fontWeight: "700" },

  deleteButton: {
    flex: 1,
    height: 46,
    borderRadius: 23,
    backgroundColor: "#E74C3C",
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
  },

  deleteText: { color: "white", fontWeight: "700" },
});
