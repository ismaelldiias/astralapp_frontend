import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  StyleProp,
  ViewStyle,
  Modal,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";

import { getGroupOptions } from "../services/groupService";
import { getApiGroupErrorMessage } from "../utils/apiErrorMessage";
import { showErrorToast } from "../utils/toast";

import { useLayoutMode } from "../hooks/useLayoutMode";

export type PostVisibilityType = {
  visibility: "public" | string[];
};

export type GroupItem = {
  label: string;
  value: string;
};

type Props = {
  value: PostVisibilityType;
  onChange: (value: PostVisibilityType) => void;
  /** ex.: { flexGrow: 1 } para o card ocupar a altura do bloco na tela larga */
  style?: StyleProp<ViewStyle>;
};

// Cache em memória: evita consultar a API toda vez que o componente monta
let groupsCache: GroupItem[] | null = null;

export function invalidateGroupOptionsCache() {
  groupsCache = null;
}

export default function PostVisibility({ value, onChange, style }: Props) {

  const { isWide } = useLayoutMode();
  const compact = isWide;

  const [groups, setGroups] = useState<GroupItem[]>(groupsCache || []);
  const [loadingGroups, setLoadingGroups] = useState(groupsCache === null);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [modalSelected, setModalSelected] = useState<string[]>([]);
  const [loadError, setLoadError] = useState(false);

  const loadGroups = async (forceRefresh = false) => {
    if (!forceRefresh && groupsCache) {
      setGroups(groupsCache);
      setLoadingGroups(false);
      return;
    }

    setLoadingGroups(true);
    setLoadError(false);

    const result = await getGroupOptions();

    if (result.success) {
      // label = title | value = ObjectId (string)
      const normalized: GroupItem[] = result.data.map((group) => ({
        label: group.title,
        value: group.id,
      }));

      groupsCache = normalized;
      setGroups(normalized);
    } else {
      setLoadError(true);
      showErrorToast(
        "Erro ao carregar grupos",
        getApiGroupErrorMessage(result, "Não foi possível carregar os grupos.")
      );
    }

    setLoadingGroups(false);
  };

  useEffect(() => {
    loadGroups();
  }, []);

  const handleRefresh = async () => {
    try {
      setRefreshing(true);
      await loadGroups(true);
    } finally {
      setRefreshing(false);
    }
  };

  const handlePublic = () => {
    setModalVisible(false);
    onChange({ visibility: "public" });
  };

  const handlePrivate = () => {
    setModalSelected(Array.isArray(value.visibility) ? value.visibility : []);
    setModalVisible(true);
  };

  const handleConfirmGroups = () => {
    if (modalSelected.length === 0) return;
    onChange({ visibility: modalSelected });
    setModalVisible(false);
  };

  const isPublic = value.visibility === "public";
  const isPrivate = Array.isArray(value.visibility);
  const selectedGroups = Array.isArray(value.visibility) ? value.visibility : [];

  const getSelectedGroupsText = () =>
    selectedGroups
      .map((id) => groups.find((group) => group.value === id)?.label)
      .filter(Boolean)
      .join(", ");

  return (
    <View
      style={[
        styles.visibilityCard,
        compact && styles.visibilityCardCompact,
        style && styles.fillCard,
        style,
      ]}
    >
      {/* PÚBLICO */}
      <TouchableOpacity
        style={[styles.visibilityOption, compact && styles.optionCompact]}
        onPress={handlePublic}
        activeOpacity={0.7}
      >
        <View style={[styles.radioOuter, isPublic && styles.radioOuterActive]}>
          {isPublic && <View style={styles.radioInner} />}
        </View>

        <View style={styles.optionContent}>
          <Text style={styles.optionTitle}>Público</Text>
          <Text style={styles.optionSubtitle}>
              O post ficará visível para todos os usuários.
            </Text>
        </View>
      </TouchableOpacity>

      {/* PRIVADO */}
      <TouchableOpacity
        style={[styles.visibilityOption, { marginBottom: 0 }]}
        onPress={handlePrivate}
        activeOpacity={0.7}
      >
        <View style={[styles.radioOuter, isPrivate && styles.radioOuterActive]}>
          {isPrivate && <View style={styles.radioInner} />}
        </View>

        <View style={styles.optionContent}>
          <Text style={styles.optionTitle}>Privado</Text>
          <Text style={styles.optionSubtitle}>
              Escolha os grupos que poderão visualizar o post.
            </Text>
        </View>
      </TouchableOpacity>

      {/* GRUPOS SELECIONADOS (largura total do card) */}
      {isPrivate && selectedGroups.length > 0 && (
        <View style={[styles.selectedGroupsContainer, compact && { marginTop: 8 }]}>
          <Text
            style={styles.selectedGroupsText}
            numberOfLines={compact ? 2 : 1}
            ellipsizeMode="tail"
          >
            {getSelectedGroupsText()}
          </Text>
        </View>
      )}

      {/* MODAL DE GRUPOS */}
      <Modal
        visible={modalVisible}
        animationType={isWide ? "fade" : "slide"}
        transparent
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={[styles.modalOverlay, isWide && styles.modalOverlayWide]}>
          <View style={[styles.modalContent, isWide && styles.modalContentWide]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Selecione os grupos</Text>

              <TouchableOpacity
                onPress={handleRefresh}
                disabled={refreshing}
                style={styles.refreshButton}
              >
                {refreshing ? (
                  <ActivityIndicator size="small" color="#000" />
                ) : (
                  <MaterialCommunityIcons name="refresh" size={21} color="#000" />
                )}
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.modalScroll}
              refreshControl={
                <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
              }
            >
              {loadingGroups ? (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator size="small" color="#000" />
                  <Text style={styles.loadingText}>Carregando grupos...</Text>
                </View>
              ) : groups.length === 0 ? (
                <View style={styles.emptyContainer}>
                  <Text style={styles.emptyText}>
                    {loadError
                      ? "Não foi possível carregar os grupos. Toque em atualizar."
                      : "Nenhum grupo encontrado."}
                  </Text>
     
                </View>
              ) : (
                groups.map((group) => {
                  const selected = modalSelected.includes(group.value);

                  return (
                    <TouchableOpacity
                      key={group.value}
                      style={[styles.modalItem, selected && styles.modalItemSelected]}
                      onPress={() =>
                        setModalSelected((prev) =>
                          prev.includes(group.value)
                            ? prev.filter((item) => item !== group.value)
                            : [...prev, group.value]
                        )
                      }
                    >
                      <View style={styles.modalItemLeft}>
                        <MaterialCommunityIcons
                          name={selected ? "checkbox-marked" : "checkbox-blank-outline"}
                          size={22}
                          color={selected ? "#000" : "#777"}
                        />
                        <Text
                          style={[
                            styles.modalItemText,
                            selected && styles.modalItemTextSelected,
                          ]}
                        >
                          {group.label}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })
              )}
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelButton}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.modalCancelText}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.modalConfirmButton,
                  modalSelected.length === 0 && styles.modalConfirmButtonDisabled,
                ]}
                onPress={handleConfirmGroups}
                disabled={modalSelected.length === 0}
              >
                <Text style={styles.modalConfirmText}>Confirmar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  visibilityCard: {
    backgroundColor: "#f4f4f4",
    borderRadius: 14,
    padding: 14,
  },
  visibilityCardCompact: { padding: 10 },
  // card esticado pelo layout: distribui as opções no espaço extra
  fillCard: { justifyContent: "space-evenly" },

  visibilityOption: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 16,
  },
  optionCompact: { marginBottom: 10 },
  optionContent: { flex: 1 },

  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: "#999",
    marginRight: 12,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 1,
  },
  radioOuterActive: { borderColor: "#222" },
  radioInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: "#222" },

  optionTitle: { fontSize: 13, fontWeight: "600", marginBottom: 2 },
  optionSubtitle: { fontSize: 13, color: "#666", lineHeight: 18 },

  selectedGroupsContainer: {
    marginTop: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
    backgroundColor: "#fff",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#ddd",
  },
  selectedGroupsText: { fontSize: 13, color: "#333", fontWeight: "500" },

  /* MODAL */
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalOverlayWide: { justifyContent: "center", alignItems: "center" },

  modalContent: {
    backgroundColor: "#fff",
    padding: 20,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    maxHeight: "75%",
  },
  modalContentWide: {
    width: "100%",
    maxWidth: 520,
    maxHeight: "80%",
    borderRadius: 16,
  },

  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  modalTitle: { color: "#000", fontSize: 16, fontWeight: "700" },
  refreshButton: {
    width: 36,
    height: 36,
    justifyContent: "center",
    alignItems: "center",
  },

  modalScroll: { width: "100%" },
  modalItem: {
    minHeight: 48,
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderBottomWidth: 1,
    borderColor: "#eee",
    justifyContent: "center",
  },
  modalItemSelected: { backgroundColor: "#f2f2f2" },
  modalItemLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  modalItemText: { color: "#333", fontSize: 14 },
  modalItemTextSelected: { color: "#000", fontWeight: "600" },

  loadingContainer: {
    minHeight: 100,
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },
  loadingText: { fontSize: 13, color: "#666" },
  emptyContainer: { minHeight: 100, justifyContent: "center", alignItems: "center" },
  emptyText: { fontSize: 13, color: "#666" },

  modalActions: { flexDirection: "row", gap: 10, marginTop: 12 },
  modalCancelButton: {
    flex: 1,
    height: 46,
    borderWidth: 1,
    borderColor: "#000",
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
  },
  modalCancelText: { color: "#000", fontSize: 14, fontWeight: "600" },
  modalConfirmButton: {
    flex: 1,
    height: 46,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#000",
  },
  modalConfirmButtonDisabled: { backgroundColor: "#aaa" },
  modalConfirmText: { color: "#fff", fontSize: 14, fontWeight: "600" },
});
