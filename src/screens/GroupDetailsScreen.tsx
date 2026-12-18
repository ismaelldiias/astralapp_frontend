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

import { Ionicons } from "@expo/vector-icons";
import { useRoute } from "@react-navigation/native";

import {
  getAvailableUsers,
  getGroup,
  updateGroup,
  AvailableUser,
  GroupDetail,
  GroupUpdatePayload,
} from "../services/groupService";

import { getApiGroupErrorMessage } from "../utils/apiErrorMessage";

type User = { id: string; nickname: string };

const formatNickname = (nickname: string) =>
  nickname.startsWith("@") ? nickname : `@${nickname}`;

export default function GroupDetailsScreen() {
  const route = useRoute<any>();
  const groupId: string = route.params?.groupId;

  /* =========================
     GRUPO (API)
  ========================= */

  const [group, setGroup] = useState<GroupDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadGroup = useCallback(async () => {
    setLoading(true);
    setLoadError(null);

    const result = await getGroup(groupId);

    if (result.success) {
      setGroup(result.data);
    } else {
      setLoadError(
        getApiGroupErrorMessage(result, "Não foi possível carregar o grupo")
      );
    }

    setLoading(false);
  }, [groupId]);

  useEffect(() => {
    loadGroup();
  }, [loadGroup]);

  const members: User[] = group?.users ?? [];

  /* =========================
     ESTADOS DE TELA
  ========================= */

  const [search, setSearch] = useState("");

  // adicionar
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [addSearch, setAddSearch] = useState("");
  const [availableUsers, setAvailableUsers] = useState<AvailableUser[]>([]);
  const [loadingAvailable, setLoadingAvailable] = useState(false);
  const [availableError, setAvailableError] = useState<string | null>(null);
  const [selectedToAdd, setSelectedToAdd] = useState<string[]>([]);
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  // remover um
  const [removeModalVisible, setRemoveModalVisible] = useState(false);
  const [userToRemove, setUserToRemove] = useState<User | null>(null);

  // remover todos
  const [removeAllModalVisible, setRemoveAllModalVisible] = useState(false);

  const [removing, setRemoving] = useState(false);
  const [removeError, setRemoveError] = useState<string | null>(null);

  /* =========================
     PESQUISA (membros)
  ========================= */

  const filteredUsers = useMemo(() => {
    const term = search.toLowerCase().trim().replace(/^@/, "");

    if (!term) return members;

    return members.filter((user) => user.nickname.toLowerCase().includes(term));
  }, [members, search]);

  /* =========================
     BUSCA DE USUÁRIOS PARA ADICIONAR
     (quem ainda não está no grupo; busca no servidor com debounce)
  ========================= */

  useEffect(() => {
    if (!addModalVisible) return;

    let cancelled = false;

    setLoadingAvailable(true);
    setAvailableError(null);

    const timer = setTimeout(
      async () => {
        const result = await getAvailableUsers(groupId, addSearch);

        if (cancelled) return;

        if (result.success) {
          setAvailableUsers(result.data);
        } else {
          setAvailableUsers([]);
          setAvailableError(
            getApiGroupErrorMessage(result, "Não foi possível buscar usuários")
          );
        }

        setLoadingAvailable(false);
      },
      addSearch.trim() ? 300 : 0
    );

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [addModalVisible, addSearch, groupId]);

  /* =========================
     ATUALIZA O GRUPO (PUT)
     Devolve a mensagem de erro, ou null se deu certo.
  ========================= */

  const applyUpdate = async (
    payload: GroupUpdatePayload
  ): Promise<string | null> => {
    const result = await updateGroup(groupId, payload);

    if (!result.success) {
      return getApiGroupErrorMessage(result, "Não foi possível atualizar o grupo");
    }

    setGroup(result.data);
    return null;
  };

  /* =========================
     ADICIONAR
  ========================= */

  const openAddModal = () => {
    setSelectedToAdd([]);
    setAddSearch("");
    setAvailableUsers([]);
    setAddError(null);
    setAddModalVisible(true);
  };

  const closeAddModal = () => {
    if (adding) return;
    setAddModalVisible(false);
  };

  const toggleUserToAdd = (id: string) => {
    setSelectedToAdd((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    );
  };

  const saveUsers = async () => {
    if (selectedToAdd.length === 0 || adding) return;

    setAdding(true);
    setAddError(null);

    const error = await applyUpdate({ add_user_ids: selectedToAdd });

    setAdding(false);

    if (error) {
      setAddError(error);
      return;
    }

    setSelectedToAdd([]);
    setAddModalVisible(false);
  };

  /* =========================
     REMOVER UM
  ========================= */

  const openRemoveModal = (user: User) => {
    setUserToRemove(user);
    setRemoveError(null);
    setRemoveModalVisible(true);
  };

  const closeRemoveModal = () => {
    if (removing) return;
    setRemoveModalVisible(false);
    setUserToRemove(null);
    setRemoveError(null);
  };

  const removeUser = async () => {
    if (!userToRemove || removing) return;

    setRemoving(true);
    setRemoveError(null);

    const error = await applyUpdate({ remove_user_ids: [userToRemove.id] });

    setRemoving(false);

    if (error) {
      setRemoveError(error);
      return;
    }

    setRemoveModalVisible(false);
    setUserToRemove(null);
  };

  /* =========================
     REMOVER TODOS
  ========================= */

  const openRemoveAllModal = () => {
    setRemoveError(null);
    setRemoveAllModalVisible(true);
  };

  const closeRemoveAllModal = () => {
    if (removing) return;
    setRemoveAllModalVisible(false);
    setRemoveError(null);
  };

  const removeAllUsers = async () => {
    if (members.length === 0 || removing) return;

    setRemoving(true);
    setRemoveError(null);

    const error = await applyUpdate({
      remove_user_ids: members.map((user) => user.id),
    });

    setRemoving(false);

    if (error) {
      setRemoveError(error);
      return;
    }

    setRemoveAllModalVisible(false);
  };

  /* =========================
     LOADING / ERRO
  ========================= */

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#6C5CE7" />
      </View>
    );
  }

  if (loadError || !group) {
    return (
      <View style={styles.center}>
        <Ionicons name="cloud-offline-outline" size={50} color="#BBB" />
        <Text style={styles.centerText}>{loadError ?? "Grupo não encontrado."}</Text>

        <TouchableOpacity style={styles.retryButton} onPress={loadGroup}>
          <Text style={styles.retryText}>Tentar novamente</Text>
        </TouchableOpacity>
      </View>
    );
  }

  /* =========================
     ITEM
  ========================= */

  const renderUser = ({ item }: { item: User }) => (
    <View style={styles.userRow}>
      <Text style={styles.nickname}>{formatNickname(item.nickname)}</Text>

      <TouchableOpacity
        style={styles.removeButton}
        onPress={() => openRemoveModal(item)}
      >
        <Ionicons name="close" size={17} color="#E74C3C" />
      </TouchableOpacity>
    </View>
  );

  /* =========================
     TELA
  ========================= */

  return (
    <View style={styles.container}>
      {/* CABEÇALHO DO GRUPO */}

      <View style={styles.groupHeader}>
        <Text style={styles.title}>{group.title}</Text>

        {!!group.description && (
          <Text style={styles.description}>{group.description}</Text>
        )}

        <View style={styles.countContainer}>
          <Ionicons name="people-outline" size={18} color="#6C5CE7" />

          <Text style={styles.count}>
            {members.length} {members.length === 1 ? "usuário" : "usuários"}
          </Text>
        </View>
      </View>

      {/* PESQUISA + ADICIONAR + REMOVER TODOS */}

      <View style={styles.actionsRow}>
        <TextInput
          placeholder="Pesquisar usuário..."
          value={search}
          onChangeText={setSearch}
          style={styles.search}
        />

        <TouchableOpacity style={styles.addButton} onPress={openAddModal}>
          <Ionicons name="add" size={26} color="white" />
        </TouchableOpacity>

        {members.length > 0 && (
          <TouchableOpacity
            style={styles.removeAllButton}
            onPress={openRemoveAllModal}
          >
            <Ionicons name="trash-outline" size={20} color="#E74C3C" />
          </TouchableOpacity>
        )}
      </View>

      {/* LISTA DE USUÁRIOS */}

      <FlatList
        data={filteredUsers}
        keyExtractor={(item) => item.id}
        renderItem={renderUser}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: 5,
          paddingBottom: 20,
          flexGrow: filteredUsers.length === 0 ? 1 : 0,
        }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="people-outline" size={45} color="#BBB" />

            <Text style={styles.emptyTitle}>
              {search ? "Nenhum usuário encontrado" : "Nenhum usuário no grupo"}
            </Text>

            {!search && (
              <Text style={styles.emptyText}>
                Adicione usuários usando o botão + acima.
              </Text>
            )}
          </View>
        }
      />

      {/* MODAL — ADICIONAR USUÁRIOS */}

      <Modal
        visible={addModalVisible}
        transparent
        animationType="slide"
        onRequestClose={closeAddModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.addModal}>
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderContent}>
                <Text style={styles.modalTitle}>Adicionar usuários</Text>

                <TextInput
                  placeholder="Pesquisar usuário..."
                  value={addSearch}
                  onChangeText={setAddSearch}
                  style={styles.addSearch}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>

              <TouchableOpacity onPress={closeAddModal}>
                <Ionicons name="close" size={26} color="#555" />
              </TouchableOpacity>
            </View>

            <FlatList
              data={availableUsers}
              keyExtractor={(item) => item.id}
              style={styles.addList}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item }) => {
                const selected = selectedToAdd.includes(item.id);

                return (
                  <TouchableOpacity
                    style={styles.selectUserRow}
                    onPress={() => toggleUserToAdd(item.id)}
                  >
                    <View
                      style={[styles.checkbox, selected && styles.checkboxSelected]}
                    >
                      {selected && (
                        <Ionicons name="checkmark" size={17} color="white" />
                      )}
                    </View>

                    <Text style={styles.nickname}>
                      {formatNickname(item.nickname)}
                    </Text>
                  </TouchableOpacity>
                );
              }}
              ListEmptyComponent={
                <View style={styles.modalEmpty}>
                  {loadingAvailable ? (
                    <ActivityIndicator color="#6C5CE7" />
                  ) : availableError ? (
                    <Text style={styles.inlineError}>{availableError}</Text>
                  ) : (
                    <Text>Usuário não localizado ou já pertencente ao grupo.</Text>
                  )}
                </View>
              }
            />

            {addError && (
              <Text style={[styles.inlineError, styles.modalError]}>{addError}</Text>
            )}

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={closeAddModal}
                disabled={adding}
              >
                <Text style={styles.cancelText}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.saveButton,
                  (selectedToAdd.length === 0 || adding) && styles.saveButtonDisabled,
                ]}
                disabled={selectedToAdd.length === 0 || adding}
                onPress={saveUsers}
              >
                {adding ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text style={styles.saveText}>
                    Adicionar
                    {selectedToAdd.length > 0 ? ` (${selectedToAdd.length})` : ""}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* MODAL — REMOVER USUÁRIO */}

      <Modal
        visible={removeModalVisible}
        transparent
        animationType="fade"
        onRequestClose={closeRemoveModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.confirmModal}>
            <View style={styles.warningIcon}>
              <Ionicons name="person-remove-outline" size={28} color="#E74C3C" />
            </View>

            <Text style={styles.confirmTitle}>Remover usuário?</Text>

            <Text style={styles.confirmText}>
              Tem certeza que deseja remover{" "}
              <Text style={{ fontWeight: "700" }}>
                {userToRemove ? formatNickname(userToRemove.nickname) : ""}
              </Text>{" "}
              deste grupo?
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
                onPress={removeUser}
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

      {/* MODAL — REMOVER TODOS */}

      <Modal
        visible={removeAllModalVisible}
        transparent
        animationType="fade"
        onRequestClose={closeRemoveAllModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.confirmModal}>
            <View style={styles.warningIcon}>
              <Ionicons name="trash-outline" size={28} color="#E74C3C" />
            </View>

            <Text style={styles.confirmTitle}>Remover todos?</Text>

            <Text style={styles.confirmText}>
              Tem certeza que deseja remover todos os{" "}
              <Text style={{ fontWeight: "700" }}>{members.length} usuários</Text>{" "}
              deste grupo?
            </Text>

            {removeError && (
              <Text style={[styles.inlineError, { textAlign: "center" }]}>
                {removeError}
              </Text>
            )}

            <View style={styles.confirmActions}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={closeRemoveAllModal}
                disabled={removing}
              >
                <Text style={styles.cancelText}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.deleteButton, removing && { opacity: 0.6 }]}
                onPress={removeAllUsers}
                disabled={removing}
              >
                {removing ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text style={styles.deleteText}>Remover todos</Text>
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

  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },

  centerText: { color: "#777", marginTop: 12, textAlign: "center" },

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
  modalError: { paddingHorizontal: 20, marginBottom: 0 },

  groupHeader: {
    backgroundColor: "white",
    borderRadius: 16,
    padding: 18,
    marginBottom: 12,
  },

  title: { fontSize: 24, fontWeight: "800", color: "#222" },
  description: { fontSize: 14, color: "#777", marginTop: 6, lineHeight: 20 },

  countContainer: { flexDirection: "row", alignItems: "center", marginTop: 12 },
  count: { marginLeft: 6, color: "#6C5CE7", fontWeight: "700" },

  /* BARRA DE AÇÕES */

  actionsRow: { flexDirection: "row", alignItems: "center", marginBottom: 8 },

  search: {
    flex: 1,
    backgroundColor: "white",
    borderRadius: 25,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: "#DDD",
    minWidth: 0,
  },

  addButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#000",
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
  },

  removeAllButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: "#FDEDEC",
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
  },

  /* USUÁRIOS */

  userRow: {
    backgroundColor: "white",
    borderRadius: 14,
    padding: 13,
    marginBottom: 8,
    flexDirection: "row",
    alignItems: "center",
  },

  nickname: { flex: 1, fontSize: 16, fontWeight: "600", color: "#333" },

  removeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#F5B7B1",
    backgroundColor: "#FDEDEC",
    alignItems: "center",
    justifyContent: "center",
  },

  empty: { alignItems: "center", paddingTop: 70, paddingHorizontal: 30 },

  emptyTitle: { fontSize: 17, fontWeight: "700", color: "#555", marginTop: 10 },
  emptyText: { color: "#999", textAlign: "center", marginTop: 5 },

  /* MODAL ADICIONAR */

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    padding: 20,
  },

  addModal: {
    backgroundColor: "white",
    borderRadius: 20,
    maxHeight: "80%",
    overflow: "hidden",
  },

  modalHeader: {
    padding: 20,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    borderBottomWidth: 1,
    borderBottomColor: "#EEE",
  },

  modalTitle: { fontSize: 20, fontWeight: "800", color: "#222" },

  modalHeaderContent: { flex: 1, marginRight: 15 },

  addSearch: {
    backgroundColor: "#F5F6FA",
    borderRadius: 22,
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: "#E2E2E2",
    marginTop: 12,
  },

  addList: { paddingHorizontal: 15 },

  selectUserRow: {
    minHeight: 55,
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#F1F1F1",
  },

  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: "#CCC",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },

  checkboxSelected: { backgroundColor: "#6C5CE7", borderColor: "#6C5CE7" },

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

  modalEmpty: { padding: 30, alignItems: "center" },

  /* MODAIS DE CONFIRMAÇÃO */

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
