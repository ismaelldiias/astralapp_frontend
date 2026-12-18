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
import PostVisibility, {
  PostVisibilityType,
} from "../components/PostVisibility";
import { showErrorToast } from "../utils/toast";
import { getApiCourseErrorMessage } from "../utils/apiErrorMessage";
import {
  adminGetCourses,
  createCourse,
  updateCourse,
  deleteCourse,
  AdminCourseSummary,
} from "../services/courseService";

export interface Curso {
  id: string;
  title: string;
  description: string;
  postsCount: number;
  groups: string[]; // vazio = público
}

type LoadMode = "initial" | "refresh" | "silent";

const mapCurso = (course: AdminCourseSummary): Curso => ({
  id: course._id,
  title: course.title,
  description: course.description,
  postsCount: course.posts_count,
  groups: course.groups ?? [],
});

const PUBLIC_VISIBILITY: PostVisibilityType = { visibility: "public" };

const visibilityToGroups = (value: PostVisibilityType): string[] =>
  Array.isArray(value.visibility) ? value.visibility : [];

const groupsToVisibility = (groups: string[]): PostVisibilityType =>
  groups.length > 0 ? { visibility: groups } : PUBLIC_VISIBILITY;

const sameGroups = (a: string[], b: string[]) =>
  a.length === b.length && a.every((id) => b.includes(id));

export default function GerenciaCursosScreen() {
  const navigation = useNavigation<any>();

  /* =========================================
     CURSOS
  ========================================= */

  const [cursos, setCursos] = useState<Curso[]>([]);

  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);

  const hasLoadedRef = useRef(false);

  /* =========================================
     MODAL DE CRIAR / EDITAR
  ========================================= */

  const [createModalVisible, setCreateModalVisible] =
    useState(false);

  const [editingCursoId, setEditingCursoId] =
    useState<string | null>(null);

  const [newTitle, setNewTitle] = useState("");

  const [newDescription, setNewDescription] =
    useState("");

  const [saving, setSaving] = useState(false);

  // público (sem grupos) ou privado (lista de ids de grupos)
  const [visibility, setVisibility] =
    useState<PostVisibilityType>(PUBLIC_VISIBILITY);

  /* =========================================
     GAVETA DE AÇÕES
  ========================================= */

  const [actionModalVisible, setActionModalVisible] =
    useState(false);

  const [selectedCursoId, setSelectedCursoId] =
    useState<string | null>(null);

  /* =========================================
     MODAL DE REMOÇÃO
  ========================================= */

  const [removeModalVisible, setRemoveModalVisible] =
    useState(false);

  const [cursoToRemove, setCursoToRemove] =
    useState<Curso | null>(null);

  const [deleting, setDeleting] = useState(false);

  /* =========================================
     CARREGAR CURSOS
  ========================================= */

  const loadCursos = useCallback(async (mode: LoadMode) => {
    if (mode === "initial") setLoading(true);
    if (mode === "refresh") setRefreshing(true);

    const result = await adminGetCourses();

    if (result.success) {
      setCursos(result.data.courses.map(mapCurso));
      setLoadFailed(false);
      hasLoadedRef.current = true;
    } else {
      if (!hasLoadedRef.current) setLoadFailed(true);

      if (mode !== "silent") {
        showErrorToast(
          "Erro ao carregar cursos",
          getApiCourseErrorMessage(
            result,
            "Não foi possível carregar os cursos"
          )
        );
      }
    }

    setLoading(false);
    setRefreshing(false);
  }, []);

  // Recarrega ao focar: a contagem de posts muda na tela de detalhes.
  useFocusEffect(
    useCallback(() => {
      loadCursos(hasLoadedRef.current ? "silent" : "initial");
    }, [loadCursos])
  );

  /* =========================================
     PESQUISA
  ========================================= */

  const filteredCursos = useMemo(() => {
    const term = search.toLowerCase().trim();

    if (!term) {
      return cursos;
    }

    return cursos.filter(
      (curso) =>
        curso.title.toLowerCase().includes(term) ||
        curso.description.toLowerCase().includes(term)
    );
  }, [cursos, search]);

  /* =========================================
     VERIFICAR ALTERAÇÕES
  ========================================= */

  const editingCurso = useMemo(() => {
    if (!editingCursoId) {
      return null;
    }

    return (
      cursos.find((curso) => curso.id === editingCursoId) ??
      null
    );
  }, [cursos, editingCursoId]);

  const hasChanges = useMemo(() => {
    if (!editingCurso) {
      return false;
    }

    return (
      newTitle.trim() !== editingCurso.title ||
      newDescription.trim() !== editingCurso.description ||
      !sameGroups(visibilityToGroups(visibility), editingCurso.groups)
    );
  }, [editingCurso, newTitle, newDescription, visibility]);

  /* =========================================
     ABRIR MODAL DE NOVO CURSO
  ========================================= */

  const openCreateModal = () => {
    setEditingCursoId(null);
    setNewTitle("");
    setNewDescription("");
    setVisibility(PUBLIC_VISIBILITY);
    setCreateModalVisible(true);
  };

  /* =========================================
     FECHAR MODAL DE CRIAÇÃO / EDIÇÃO
  ========================================= */

  const closeCreateModal = () => {
    setCreateModalVisible(false);
    setEditingCursoId(null);
    setNewTitle("");
    setNewDescription("");
    setVisibility(PUBLIC_VISIBILITY);
  };

  /* =========================================
     CRIAR / EDITAR CURSO
  ========================================= */

  const saveCurso = async () => {
    const title = newTitle.trim();
    const description = newDescription.trim();
    const groups = visibilityToGroups(visibility);

    if (!title || saving) {
      return;
    }

    // EDIÇÃO
    if (editingCursoId) {
      if (!hasChanges) {
        return;
      }

      setSaving(true);

      const result = await updateCourse(editingCursoId, {
        title,
        description,
        groups,
      });

      setSaving(false);

      if (!result.success) {
        showErrorToast(
          "Erro ao atualizar curso",
          getApiCourseErrorMessage(
            result,
            "Não foi possível atualizar o curso"
          )
        );
        return;
      }

      setCursos((current) =>
        current.map((curso) =>
          curso.id === editingCursoId
            ? { ...curso, title, description, groups }
            : curso
        )
      );

      closeCreateModal();
      return;
    }

    // CRIAÇÃO
    setSaving(true);

    const result = await createCourse({
      title,
      description,
      groups,
    });

    setSaving(false);

    if (!result.success) {
      showErrorToast(
        "Erro ao criar curso",
        getApiCourseErrorMessage(
          result,
          "Não foi possível criar o curso"
        )
      );
      return;
    }

    closeCreateModal();

    // recarrega para manter a mesma ordenação do servidor
    loadCursos("silent");
  };

  /* =========================================
     PREPARAR EDIÇÃO
  ========================================= */

  const handleEditCurso = (cursoId: string) => {
    const curso = cursos.find((item) => item.id === cursoId);

    if (!curso) {
      return;
    }

    setActionModalVisible(false);

    setEditingCursoId(cursoId);
    setNewTitle(curso.title);
    setNewDescription(curso.description);
    setVisibility(groupsToVisibility(curso.groups));

    setCreateModalVisible(true);
  };

  /* =========================================
     PREPARAR REMOÇÃO
  ========================================= */

  const handleRemoveCurso = (cursoId: string) => {
    const curso = cursos.find((item) => item.id === cursoId);

    if (!curso) {
      return;
    }

    setActionModalVisible(false);
    setCursoToRemove(curso);
    setRemoveModalVisible(true);
  };

  /* =========================================
     CONFIRMAR REMOÇÃO
  ========================================= */

  const confirmRemoveCurso = async () => {
    if (!cursoToRemove || deleting) {
      return;
    }

    setDeleting(true);

    const result = await deleteCourse(cursoToRemove.id);

    setDeleting(false);

    if (!result.success) {
      showErrorToast(
        "Erro ao remover curso",
        getApiCourseErrorMessage(
          result,
          "Não foi possível remover o curso"
        )
      );
      return;
    }

    setCursos((current) =>
      current.filter((curso) => curso.id !== cursoToRemove.id)
    );

    setRemoveModalVisible(false);
    setCursoToRemove(null);
    setSelectedCursoId(null);
  };

  /* =========================================
     ABRIR DETALHES DO CURSO
  ========================================= */

  const handleCursoPress = (cursoId: string) => {
    navigation.navigate("GerenciaCursosDetailsScreen", {
      cursoId,
    });
  };

  /* =========================================
     PRESSIONAR CARD LONGAMENTE
  ========================================= */

  const handleCursoLongPress = (cursoId: string) => {
    setSelectedCursoId(cursoId);
    setActionModalVisible(true);
  };

  /* =========================================
     FECHAR GAVETA
  ========================================= */

  const closeActionModal = () => {
    setActionModalVisible(false);
    setSelectedCursoId(null);
  };

  /* =========================================
     CURSO SELECIONADO
  ========================================= */

  const selectedCurso = useMemo(() => {
    if (!selectedCursoId) {
      return null;
    }

    return (
      cursos.find((curso) => curso.id === selectedCursoId) ??
      null
    );
  }, [cursos, selectedCursoId]);

  /* =========================================
     RENDERIZAR CARD
  ========================================= */

  const renderCurso = ({ item }: { item: Curso }) => {
    return (
      <ListItem
        variant="courses"
        label={item.title}
        count={item.postsCount}
        onPress={() => handleCursoPress(item.id)}
        onLongPress={() => handleCursoLongPress(item.id)}
      />
    );
  };

  /* =========================================
     LISTA VAZIA (carregando / erro / vazia)
  ========================================= */

  const renderEmpty = () => {
    if (loading) {
      return (
        <View style={styles.empty}>
          <ActivityIndicator size="large" color="#6C5CE7" />
        </View>
      );
    }

    if (loadFailed) {
      return (
        <View style={styles.empty}>
          <Ionicons name="cloud-offline-outline" size={50} color="#BBB" />

          <Text style={styles.emptyTitle}>
            Não foi possível carregar
          </Text>

          <Text style={styles.emptyText}>
            Verifique sua conexão e tente novamente.
          </Text>

          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => loadCursos("initial")}
            activeOpacity={0.8}
          >
            <Text style={styles.retryText}>Tentar novamente</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <View style={styles.empty}>
        <Ionicons name="library-outline" size={50} color="#BBB" />

        <Text style={styles.emptyTitle}>
          {search.trim()
            ? "Nenhum curso encontrado"
            : "Nenhum curso criado"}
        </Text>

        <Text style={styles.emptyText}>
          {search.trim()
            ? "Tente pesquisar por outro nome."
            : "Toque no botão + para criar o primeiro curso."}
        </Text>
      </View>
    );
  };

  /* =========================================
     TELA
  ========================================= */

  return (
    <View style={styles.container}>
      {/* PESQUISA + ADICIONAR */}

      <View style={styles.searchRow}>
        <TextInput
          placeholder="Pesquisar cursos..."
          placeholderTextColor="#999"
          value={search}
          onChangeText={setSearch}
          style={styles.search}
        />

        <TouchableOpacity
          style={styles.addButton}
          onPress={openCreateModal}
          activeOpacity={0.8}
        >
          <Ionicons name="add" size={26} color="white" />
        </TouchableOpacity>
      </View>

      {/* LISTA DE CURSOS */}

      <FlatList
        data={filteredCursos}
        keyExtractor={(item) => item.id}
        renderItem={renderCurso}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshing={refreshing}
        onRefresh={() => loadCursos("refresh")}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={renderEmpty()}
      />

      {/* =====================================
          MODAL CRIAR / EDITAR CURSO
      ===================================== */}

      <Modal
        visible={createModalVisible}
        transparent
        animationType="slide"
        onRequestClose={closeCreateModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            {/* CABEÇALHO */}

            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderText}>
                <Text style={styles.modalTitle}>
                  {editingCursoId ? "Editar curso" : "Novo curso"}
                </Text>

                <Text style={styles.modalSubtitle}>
                  {editingCursoId
                    ? "Altere os dados do curso"
                    : "Preencha os dados do curso"}
                </Text>
              </View>

              <TouchableOpacity onPress={closeCreateModal}>
                <Ionicons
                  name="close"
                  size={27}
                  color="#555"
                />
              </TouchableOpacity>
            </View>

            {/* FORMULÁRIO */}

            <ScrollView
              style={styles.formScroll}
              contentContainerStyle={styles.form}
              keyboardShouldPersistTaps="handled"
            >
              <Text style={styles.label}>
                Nome do curso
              </Text>

              <TextInput
                value={newTitle}
                onChangeText={setNewTitle}
                placeholder="Ex.: Introdução à Astrologia"
                placeholderTextColor="#999"
                style={styles.input}
                autoFocus
                maxLength={120}
              />

              <Text style={styles.label}>
                Descrição
              </Text>

              <TextInput
                value={newDescription}
                onChangeText={setNewDescription}
                placeholder="Descreva o objetivo do curso..."
                placeholderTextColor="#999"
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                style={[
                  styles.input,
                  styles.descriptionInput,
                ]}
                maxLength={1000}
              />

              <Text style={styles.label}>
                Visibilidade
              </Text>

              <PostVisibility
                value={visibility}
                onChange={setVisibility}
              />
            </ScrollView>

            {/* AÇÕES */}

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={closeCreateModal}
              >
                <Text style={styles.cancelText}>
                  Cancelar
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.saveButton,
                  (
                    editingCursoId
                      ? !hasChanges
                      : !newTitle.trim()
                  ) && styles.saveButtonDisabled,
                ]}
                disabled={
                  editingCursoId
                    ? !hasChanges
                    : !newTitle.trim()
                }
                onPress={saveCurso}
              >
                <Text
                  style={[
                    styles.saveText,
                    (
                      editingCursoId
                        ? !hasChanges
                        : !newTitle.trim()
                    ) && styles.saveTextDisabled,
                  ]}
                >
                  {saving
                    ? "Salvando..."
                    : editingCursoId
                    ? "Salvar"
                    : "Criar curso"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* =====================================
          GAVETA DE AÇÕES
      ===================================== */}

      <Modal
        visible={actionModalVisible}
        transparent
        animationType="slide"
        onRequestClose={closeActionModal}
      >
        <View style={styles.drawerOverlay}>
          {/* FUNDO CLICÁVEL */}

          <TouchableOpacity
            style={styles.drawerBackdrop}
            activeOpacity={1}
            onPress={closeActionModal}
          />

          {/* GAVETA */}

          <View style={styles.actionDrawer}>
            <View style={styles.drawerHandle} />

            <Text
              style={styles.drawerTitle}
              numberOfLines={1}
            >
              {selectedCurso?.title}
            </Text>

            <Text style={styles.drawerSubtitle}>
              O que deseja fazer com este curso?
            </Text>

            {/* EDITAR */}

            <TouchableOpacity
              style={styles.actionOption}
              onPress={() => {
                if (selectedCursoId) {
                  handleEditCurso(selectedCursoId);
                }
              }}
            >
              <View
                style={[
                  styles.actionIcon,
                  styles.editIcon,
                ]}
              >
                <Ionicons
                  name="create-outline"
                  size={22}
                  color="#6C5CE7"
                />
              </View>

              <View style={styles.actionTextContainer}>
                <Text style={styles.actionTitle}>
                  Editar curso
                </Text>

                <Text style={styles.actionDescription}>
                  Alterar nome ou descrição
                </Text>
              </View>

              <Ionicons
                name="chevron-forward"
                size={20}
                color="#AAA"
              />
            </TouchableOpacity>

            {/* REMOVER */}

            <TouchableOpacity
              style={styles.actionOption}
              onPress={() => {
                if (selectedCursoId) {
                  handleRemoveCurso(selectedCursoId);
                }
              }}
            >
              <View
                style={[
                  styles.actionIcon,
                  styles.removeIcon,
                ]}
              >
                <Ionicons
                  name="trash-outline"
                  size={22}
                  color="#E74C3C"
                />
              </View>

              <View style={styles.actionTextContainer}>
                <Text
                  style={[
                    styles.actionTitle,
                    styles.removeActionTitle,
                  ]}
                >
                  Remover curso
                </Text>

                <Text style={styles.actionDescription}>
                  Excluir este curso
                </Text>
              </View>

              <Ionicons
                name="chevron-forward"
                size={20}
                color="#AAA"
              />
            </TouchableOpacity>

            {/* CANCELAR */}

            <TouchableOpacity
              style={styles.drawerCancel}
              onPress={closeActionModal}
            >
              <Text style={styles.drawerCancelText}>
                Cancelar
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* =====================================
          CONFIRMAR REMOÇÃO
      ===================================== */}

      <Modal
        visible={removeModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setRemoveModalVisible(false);
          setCursoToRemove(null);
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.confirmModal}>
            {/* ÍCONE */}

            <View style={styles.warningIcon}>
              <Ionicons
                name="trash-outline"
                size={28}
                color="#E74C3C"
              />
            </View>

            {/* TÍTULO */}

            <Text style={styles.confirmTitle}>
              Remover curso?
            </Text>

            {/* MENSAGEM */}

            <Text style={styles.confirmText}>
              Tem certeza que deseja remover{" "}
              <Text style={styles.confirmCourseName}>
                {cursoToRemove?.title}
              </Text>
              ?
            </Text>

            {/* AÇÕES */}

            <View style={styles.confirmActions}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => {
                  setRemoveModalVisible(false);
                  setCursoToRemove(null);
                }}
              >
                <Text style={styles.cancelText}>
                  Cancelar
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.deleteButton}
                onPress={confirmRemoveCurso}
              >
                <Text style={styles.deleteText}>
                  {deleting ? "Removendo..." : "Remover"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

/* =========================================
   ESTILOS
========================================= */

const styles = StyleSheet.create({
  formScroll: {
    flexGrow: 0,
    flexShrink: 1,
  },

  retryButton: {
    marginTop: 18,
    backgroundColor: "#6C5CE7",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 22,
  },

  retryText: {
    color: "white",
    fontWeight: "700",
  },

  /* TELA */

  container: {
    flex: 1,
    backgroundColor: "#F5F6FA",
    padding: 15,
  },

  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },

  search: {
    flex: 1,
    backgroundColor: "white",
    borderRadius: 25,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: "#DDD",
    marginRight: 10,
    fontSize: 15,
  },

  addButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#000",
    alignItems: "center",
    justifyContent: "center",
  },

  listContent: {
    paddingTop: 10,
    paddingBottom: 30,
    flexGrow: 1,
  },

  empty: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 80,
  },

  emptyTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#555",
    marginTop: 12,
  },

  emptyText: {
    color: "#999",
    marginTop: 5,
    textAlign: "center",
  },

  /* MODAL DE CRIAÇÃO / EDIÇÃO */

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    padding: 20,
  },

  modal: {
    width: "100%",
    maxWidth: 520,
    maxHeight: "92%",
    alignSelf: "center",
    backgroundColor: "white",
    borderRadius: 20,
    overflow: "hidden",
  },

  modalHeader: {
    padding: 20,
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: "#EEE",
  },

  modalHeaderText: {
    flex: 1,
    marginRight: 12,
  },

  modalTitle: {
    fontSize: 21,
    fontWeight: "800",
    color: "#222",
  },

  modalSubtitle: {
    fontSize: 14,
    color: "#888",
    marginTop: 4,
  },

  form: {
    padding: 20,
  },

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
    color: "#222",
  },

  descriptionInput: {
    minHeight: 110,
  },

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

  cancelText: {
    color: "#555",
    fontWeight: "700",
  },

  saveButton: {
    flex: 1,
    height: 46,
    borderRadius: 23,
    backgroundColor: "#6C5CE7",
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
  },

  saveButtonDisabled: {
    backgroundColor: "#CCC",
  },

  saveText: {
    color: "white",
    fontWeight: "700",
  },

  saveTextDisabled: {
    color: "#888",
  },

  /* GAVETA DE AÇÕES */

  drawerOverlay: {
    flex: 1,
    justifyContent: "flex-end",
  },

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

  editIcon: {
    backgroundColor: "#EEEAFE",
  },

  removeIcon: {
    backgroundColor: "#FDEDEC",
  },

  actionTextContainer: {
    flex: 1,
    minWidth: 0,
    marginRight: 10,
  },

  actionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#333",
  },

  removeActionTitle: {
    color: "#E74C3C",
  },

  actionDescription: {
    fontSize: 13,
    color: "#888",
    marginTop: 3,
  },

  drawerCancel: {
    height: 48,
    borderRadius: 24,
    backgroundColor: "#F1F1F1",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 15,
  },

  drawerCancelText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#555",
  },

  /* CONFIRMAÇÃO DE REMOÇÃO */

  confirmModal: {
    width: "100%",
    maxWidth: 420,
    alignSelf: "center",
    backgroundColor: "white",
    borderRadius: 20,
    padding: 22,
  },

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

  confirmCourseName: {
    fontWeight: "700",
    color: "#555",
  },

  confirmActions: {
    flexDirection: "row",
  },

  deleteButton: {
    flex: 1,
    height: 46,
    borderRadius: 23,
    backgroundColor: "#E74C3C",
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
  },

  deleteText: {
    color: "white",
    fontWeight: "700",
  },
});