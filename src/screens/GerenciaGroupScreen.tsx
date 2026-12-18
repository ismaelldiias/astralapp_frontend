import React, { useCallback, useMemo, useRef, useState } from "react";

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

import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";

import ListItem from "../components/ListItem";
import { invalidateGroupOptionsCache } from "../components/PostVisibility";

import {
  createGroup,
  deleteGroup,
  getGroups,
  updateGroup,
  GroupSummary,
  GroupUpdatePayload,
} from "../services/groupService";

import { ApiResponse } from "../utils/apiWrapper";
import { getApiGroupErrorMessage } from "../utils/apiErrorMessage";
import { showErrorToast } from "../utils/toast";

export default function GerenciaGroupScreen() {
  const navigation = useNavigation<any>();

  /* =========================
     LISTA (API)
  ========================= */

  const [groups, setGroups] = useState<GroupSummary[]>([]);
  const [loading, setLoading] = useState(true); // carga inicial
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const hasDataRef = useRef(false);

  const [search, setSearch] = useState("");

  const loadGroups = useCallback(async (pullToRefresh = false) => {
    if (pullToRefresh) setRefreshing(true);

    const result = await getGroups();

    if (result.success) {
      hasDataRef.current = true;
      setGroups(result.data);
      setLoadError(null);
    } else {
      const message = getApiGroupErrorMessage(
        result,
        "Não foi possível carregar os grupos"
      );

      // Sem dados na tela: mostra estado de erro com "Tentar novamente".
      // Com dados: mantém a lista e avisa por toast.
      if (!hasDataRef.current) {
        setLoadError(message);
      } else {
        showErrorToast("Erro ao atualizar grupos", message);
      }
    }

    setLoading(false);
    setRefreshing(false);
  }, []);

  // Recarrega sempre que a tela ganha foco (ex.: voltando dos detalhes,
  // onde a contagem de usuários pode ter mudado).
  useFocusEffect(
    useCallback(() => {
      loadGroups();
    }, [loadGroups])
  );

  /* =========================
     MODAL CRIAR / EDITAR
  ========================= */

  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  /* =========================
     GAVETA DE AÇÕES
  ========================= */

  const [actionModalVisible, setActionModalVisible] = useState(false);
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);

  /* =========================
     MODAL DE REMOÇÃO
  ========================= */

  const [removeModalVisible, setRemoveModalVisible] = useState(false);
  const [groupToRemove, setGroupToRemove] = useState<GroupSummary | null>(null);
  const [removing, setRemoving] = useState(false);
  const [removeError, setRemoveError] = useState<string | null>(null);

  /* =========================
     PESQUISA
  ========================= */

  const filteredGroups = useMemo(() => {
    const term = search.toLowerCase().trim();

    if (!term) return groups;

    return groups.filter(
      (group) =>
        group.title.toLowerCase().includes(term) ||
        (group.description ?? "").toLowerCase().includes(term)
    );
  }, [groups, search]);

  /* =========================
     VERIFICA ALTERAÇÕES
  ========================= */

  const editingGroup = useMemo(
    () => groups.find((group) => group.id === editingGroupId) ?? null,
    [groups, editingGroupId]
  );

  const hasChanges = useMemo(() => {
    if (!editingGroup) return false;

    return (
      newTitle.trim() !== editingGroup.title ||
      newDescription.trim() !== (editingGroup.description ?? "")
    );
  }, [editingGroup, newTitle, newDescription]);

  const saveDisabled =
    saving || (editingGroupId ? !hasChanges || !newTitle.trim() : !newTitle.trim());

  /* =========================
     ABRIR / FECHAR MODAL
  ========================= */

  const openCreateModal = () => {
    setEditingGroupId(null);
    setNewTitle("");
    setNewDescription("");
    setFormError(null);
    setCreateModalVisible(true);
  };

  const closeCreateModal = () => {
    if (saving) return;

    setCreateModalVisible(false);
    setEditingGroupId(null);
    setNewTitle("");
    setNewDescription("");
    setFormError(null);
  };

  /* =========================
     CRIAR / EDITAR GRUPO
  ========================= */

  const saveGroup = async () => {
    const title = newTitle.trim();
    const description = newDescription.trim();

    if (!title || saving) return;

    setSaving(true);
    setFormError(null);

    let result: ApiResponse<unknown>;

    if (editingGroupId) {
      if (!hasChanges) {
        setSaving(false);
        return;
      }

      // Envia só o que mudou
      const payload: GroupUpdatePayload = {};
      if (title !== editingGroup?.title) payload.title = title;
      if (description !== (editingGroup?.description ?? "")) {
        payload.description = description;
      }

      result = await updateGroup(editingGroupId, payload);
    } else {
      result = await createGroup({ title, description });
    }

    setSaving(false);

    if (!result.success) {
      // Erro dentro do modal (toast ficaria atrás do Modal no celular)
      setFormError(getApiGroupErrorMessage(result));
      return;
    }

    invalidateGroupOptionsCache();
    setCreateModalVisible(false);
    setEditingGroupId(null);
    setNewTitle("");
    setNewDescription("");
    loadGroups();
  };

  /* =========================
     PREPARAR EDIÇÃO
  ========================= */

  const handleEditGroup = (groupId: string) => {
    const group = groups.find((item) => item.id === groupId);
    if (!group) return;

    setActionModalVisible(false);
    setEditingGroupId(groupId);
    setNewTitle(group.title);
    setNewDescription(group.description ?? "");
    setFormError(null);
    setCreateModalVisible(true);
  };

  /* =========================
     REMOÇÃO
  ========================= */

  const handleRemoveGroup = (groupId: string) => {
    const group = groups.find((item) => item.id === groupId);
    if (!group) return;

    setActionModalVisible(false);
    setGroupToRemove(group);
    setRemoveError(null);
    setRemoveModalVisible(true);
  };

  const closeRemoveModal = () => {
    if (removing) return;

    setRemoveModalVisible(false);
    setGroupToRemove(null);
    setRemoveError(null);
  };

  const confirmRemoveGroup = async () => {
    if (!groupToRemove || removing) return;

    setRemoving(true);
    setRemoveError(null);

    const result = await deleteGroup(groupToRemove.id);

    setRemoving(false);

    if (!result.success) {
      // Ex.: 409 "Este grupo está em uso por N produtos..."
      setRemoveError(
        getApiGroupErrorMessage(result, "Não foi possível remover o grupo")
      );
      return;
    }

    invalidateGroupOptionsCache();
    setGroups((current) => current.filter((g) => g.id !== groupToRemove.id));
    setRemoveModalVisible(false);
    setGroupToRemove(null);
  };

  /* =========================
     PRESSIONAR CARD
  ========================= */

  const handleGroupPress = (groupId: string) => {
    navigation.navigate("GroupDetails", { groupId });
  };

  const handleGroupLongPress = (groupId: string) => {
    setSelectedGroupId(groupId);
    setActionModalVisible(true);
  };

  const closeActionModal = () => {
    setActionModalVisible(false);
    setSelectedGroupId(null);
  };

  const selectedGroup = useMemo(
    () => groups.find((group) => group.id === selectedGroupId) ?? null,
    [groups, selectedGroupId]
  );

  /* =========================
     CARD
  ========================= */

  const renderGroup = ({ item }: { item: GroupSummary }) => (
    <ListItem
      variant="groups"
      label={item.title}
      count={item.users_count}
      onPress={() => handleGroupPress(item.id)}
      onLongPress={() => handleGroupLongPress(item.id)}
    />
  );

  /* =========================
     TELA
  ========================= */

  return (
    <View style={styles.container}>
      {/* PESQUISA + ADICIONAR */}

      <View style={styles.searchRow}>
        <TextInput
          placeholder="Pesquisar grupos..."
          value={search}
          onChangeText={setSearch}
          style={styles.search}
        />

        <TouchableOpacity style={styles.addButton} onPress={openCreateModal}>
          <Ionicons name="add" size={26} color="white" />
        </TouchableOpacity>
      </View>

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
              loadGroups();
            }}
          >
            <Text style={styles.retryText}>Tentar novamente</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={filteredGroups}
          keyExtractor={(item) => item.id}
          renderItem={renderGroup}
          showsVerticalScrollIndicator={false}
          refreshing={refreshing}
          onRefresh={() => loadGroups(true)}
          contentContainerStyle={{ paddingTop: 10, paddingBottom: 30 }}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="people-outline" size={50} color="#BBB" />

              <Text style={styles.emptyTitle}>Nenhum grupo encontrado</Text>

              <Text style={styles.emptyText}>
                {search.trim()
                  ? "Tente pesquisar por outro nome."
                  : "Toque em + para criar o primeiro grupo."}
              </Text>
            </View>
          }
        />
      )}

      {/* =================================================
          MODAL CRIAR / EDITAR GRUPO
      ================================================= */}

      <Modal
        visible={createModalVisible}
        transparent
        animationType="slide"
        onRequestClose={closeCreateModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>
                  {editingGroupId ? "Editar grupo" : "Novo grupo"}
                </Text>

                <Text style={styles.modalSubtitle}>
                  {editingGroupId
                    ? "Altere os dados do grupo"
                    : "Preencha os dados do grupo"}
                </Text>
              </View>

              <TouchableOpacity onPress={closeCreateModal}>
                <Ionicons name="close" size={27} color="#555" />
              </TouchableOpacity>
            </View>

            <View style={styles.form}>
              <Text style={styles.label}>Nome do grupo</Text>

              <TextInput
                value={newTitle}
                onChangeText={setNewTitle}
                placeholder="Ex.: Astrologia Iniciante"
                style={styles.input}
                maxLength={60}
                autoFocus
              />

              <Text style={styles.label}>Descrição</Text>

              <TextInput
                value={newDescription}
                onChangeText={setNewDescription}
                placeholder="Descreva o objetivo do grupo..."
                multiline
                numberOfLines={4}
                maxLength={500}
                textAlignVertical="top"
                style={[styles.input, styles.descriptionInput]}
              />

              {formError && <Text style={styles.inlineError}>{formError}</Text>}
            </View>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={closeCreateModal}
                disabled={saving}
              >
                <Text style={styles.cancelText}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.saveButton, saveDisabled && styles.saveButtonDisabled]}
                disabled={saveDisabled}
                onPress={saveGroup}
              >
                {saving ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text
                    style={[styles.saveText, saveDisabled && styles.saveTextDisabled]}
                  >
                    {editingGroupId ? "Salvar" : "Criar grupo"}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* =================================================
          GAVETA DE AÇÕES DO GRUPO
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

            <Text style={styles.drawerTitle}>{selectedGroup?.title}</Text>

            <Text style={styles.drawerSubtitle}>
              O que deseja fazer com este grupo?
            </Text>

            {/* EDITAR */}

            <TouchableOpacity
              style={styles.actionOption}
              onPress={() => selectedGroupId && handleEditGroup(selectedGroupId)}
            >
              <View style={[styles.actionIcon, styles.editIcon]}>
                <Ionicons name="create-outline" size={22} color="#6C5CE7" />
              </View>

              <View style={styles.actionTextContainer}>
                <Text style={styles.actionTitle}>Editar Grupo</Text>
                <Text style={styles.actionDescription}>
                  Alterar nome ou descrição
                </Text>
              </View>

              <Ionicons name="chevron-forward" size={20} color="#AAA" />
            </TouchableOpacity>

            {/* REMOVER */}

            <TouchableOpacity
              style={styles.actionOption}
              onPress={() => selectedGroupId && handleRemoveGroup(selectedGroupId)}
            >
              <View style={[styles.actionIcon, styles.removeIcon]}>
                <Ionicons name="trash-outline" size={22} color="#E74C3C" />
              </View>

              <View style={styles.actionTextContainer}>
                <Text style={[styles.actionTitle, styles.removeActionTitle]}>
                  Remover Grupo
                </Text>
                <Text style={styles.actionDescription}>Excluir este grupo</Text>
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
          MODAL CONFIRMAR REMOÇÃO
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

            <Text style={styles.confirmTitle}>Remover grupo?</Text>

            <Text style={styles.confirmText}>
              Tem certeza que deseja remover{" "}
              <Text style={{ fontWeight: "700" }}>{groupToRemove?.title}</Text>?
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
                onPress={confirmRemoveGroup}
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
  container: { flex: 1, backgroundColor: "#F5F6FA", padding: 15 },

  searchRow: { flexDirection: "row", alignItems: "center", marginBottom: 8 },

  search: {
    flex: 1,
    backgroundColor: "white",
    borderRadius: 25,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: "#DDD",
    marginRight: 10,
  },

  addButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#000",
    alignItems: "center",
    justifyContent: "center",
  },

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

  emptyText: { color: "#999", marginTop: 5, textAlign: "center" },

  retryButton: {
    marginTop: 16,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#6C5CE7",
  },

  retryText: { color: "#6C5CE7", fontWeight: "700" },

  inlineError: {
    color: "#C0392B",
    fontSize: 13,
    marginTop: 4,
    marginBottom: 8,
  },

  /* MODAL CRIAR / EDITAR */

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    padding: 20,
  },

  modal: { backgroundColor: "white", borderRadius: 20, overflow: "hidden" },

  modalHeader: {
    padding: 20,
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: "#EEE",
  },

  modalTitle: { fontSize: 21, fontWeight: "800", color: "#222" },
  modalSubtitle: { fontSize: 14, color: "#888", marginTop: 4 },

  form: { padding: 20 },

  label: {
    fontSize: 14,
    fontWeight: "700",
    color: "#333",
    marginBottom: 7,
    marginTop: 5,
  },

  input: {
    backgroundColor: "#F8F8F8",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#DDD",
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 16,
    marginBottom: 16,
  },

  descriptionInput: { minHeight: 110 },

  modalFooter: {
    flexDirection: "row",
    padding: 15,
    borderTopWidth: 1,
    borderTopColor: "#EEE",
  },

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

  saveButton: {
    flex: 1,
    height: 46,
    borderRadius: 23,
    backgroundColor: "#6C5CE7",
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
  },

  saveButtonDisabled: { backgroundColor: "#CCC" },
  saveText: { color: "white", fontWeight: "700" },
  saveTextDisabled: { color: "#888" },

  /* GAVETA DE AÇÕES */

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

  editIcon: { backgroundColor: "#EEEAFE" },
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

  /* CONFIRMAÇÃO DE REMOÇÃO */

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
