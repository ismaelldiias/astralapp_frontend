import { useEffect, useState } from "react";
import {
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
  ActivityIndicator,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";

import {
  createPost,
  adminGetPostById,
  adminUpdatePost,
} from "../services/postService";
import { createCategories } from "../services/aiService";
import { useCategories } from "../contexts/CategoryContext";
import {
  showErrorToast,
  showSuccessToast,
  showWarningToast,
} from "../utils/toast";
import { getApiPostErrorMessage, getApiIAErrorMessage } from "../utils/apiErrorMessage";
import { toVisibilityPeriod, toPostVisibility } from "../utils/postEdit";
import ImageCarousel from "../components/ImageCarousel";
import CategoriesField from "../components/CategoriesField";
import VisibilityField, { VisibilityPeriod } from "../components/VisibilityField";
import PostVisibility, { PostVisibilityType } from "../components/PostVisibility";
import ResponsiveScreen from "../components/ResponsiveScreen";
import { useLayoutMode } from "../hooks/useLayoutMode";

async function getYoutubeTitle(videoId: string) {
  const res = await fetch(
    `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`
  );
  const data = await res.json();
  return data.title;
}

function getYoutubeId(url: string): string {
  const regex =
    /(?:youtube\.com\/(?:watch\?v=|live\/|embed\/|shorts\/)|youtu\.be\/)([^?&/]+)/;
  const match = url.match(regex);
  const id = match ? match[1] : "";
  return id && id.length === 11 ? id : "";
}

type LoadState = "idle" | "loading" | "ready" | "error";

/**
 * Tela dupla:
 *  - sem route.params.postId => CRIAÇÃO (comportamento de sempre)
 *  - com route.params.postId => EDIÇÃO (carrega o post do admin e faz PATCH)
 */
export default function CreateScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const postId: string | undefined = route.params?.postId;
  const isEdit = !!postId;

  const { isWide } = useLayoutMode();

  const { youtubeCategories, setCategories, clearCategories } = useCategories();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [linkYouTubeVideo, setLinkYouTubeVideo] = useState("");
  const [linkThumbnail, setLinkThumbnail] = useState("");
  const [videoId, setVideoId] = useState("");

  const [visibilityPeriod, setVisibilityPeriod] = useState<VisibilityPeriod>({
    enabled: false,
  });
  const [postVisibility, setPostVisibility] = useState<PostVisibilityType>({
    visibility: "public",
  });

  const [isGeneratingCategories, setIsGeneratingCategories] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // ---- edição ----
  const [loadState, setLoadState] = useState<LoadState>(isEdit ? "loading" : "idle");
  const [loadError, setLoadError] = useState("");
  const [reloadToken, setReloadToken] = useState(0);

  /* ---------------- CARREGAR POST (EDIÇÃO) ---------------- */

  useEffect(() => {
    if (!postId) return;

    let cancelled = false;
    setLoadState("loading");

    (async () => {
      const result = await adminGetPostById(postId);
      if (cancelled) return;

      if (!result.success) {
        setLoadError(getApiPostErrorMessage(result, "Não foi possível carregar o vídeo"));
        setLoadState("error");
        return;
      }

      const post = result.data;

      if (post.type !== "YOUTUBE_VIDEO") {
        setLoadError("Este post não é um vídeo do YouTube.");
        setLoadState("error");
        return;
      }

      setTitle(post.title);
      setDescription(post.description);
      setLinkYouTubeVideo(post.link_youtube_video);
      setVideoId(getYoutubeId(post.link_youtube_video));
      setLinkThumbnail(post.link_thumbnail); // capa já escolhida (não sobrescrever)
      setCategories("youtube", post.categories ?? []);
      setVisibilityPeriod(toVisibilityPeriod(post.start_date, post.end_date));
      setPostVisibility(toPostVisibility(post.groups));

      setLoadState("ready");
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [postId, reloadToken]);

  useEffect(() => {
    if (isEdit) navigation.setOptions({ title: "Editar vídeo" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEdit]);

  // as categorias vivem no context (compartilhado com a tela de criação):
  // ao sair da edição, limpa para não vazar no rascunho de um novo vídeo
  useEffect(() => {
    return () => {
      if (postId) clearCategories("youtube");
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---------------- AÇÕES ---------------- */

  const limpar = () => {
    setTitle("");
    setDescription("");
    setLinkYouTubeVideo("");
    setLinkThumbnail("");
    setVideoId("");
    setVisibilityPeriod({ enabled: false });
    setPostVisibility({ visibility: "public" });
    clearCategories("youtube");
  };

  const postar = async () => {
    if (!videoId) {
      showWarningToast("Atenção!", "Insira um link de vídeo do YouTube válido");
      return;
    }
    if (!title.trim() || !description.trim()) {
      showWarningToast("Atenção!", "Preencha a descrição");
      return;
    }
    if (
      visibilityPeriod.enabled &&
      (!visibilityPeriod.startDate || !visibilityPeriod.endDate)
    ) {
      showWarningToast("Atenção!", "Defina as datas de início e fim da disponibilidade");
      return;
    }

    const fields = {
      title: title.trim(),
      description: description.trim(),
      link_thumbnail: linkThumbnail,
      link_youtube_video: linkYouTubeVideo,
      categories: youtubeCategories,
      groups: Array.isArray(postVisibility.visibility)
        ? postVisibility.visibility
        : [],
      start_date: visibilityPeriod.enabled
        ? visibilityPeriod.startDate ?? null
        : null,
      end_date: visibilityPeriod.enabled
        ? visibilityPeriod.endDate ?? null
        : null,
    };

    setIsSaving(true);
    try {
      // ---------------- EDIÇÃO ----------------
      if (isEdit && postId) {
        const result = await adminUpdatePost(postId, {
          type: "YOUTUBE_VIDEO",
          ...fields,
        });

        if (result.success) {
          showSuccessToast("Sucesso!", "Vídeo atualizado 👌");
          navigation.goBack();
        } else {
          showErrorToast(
            "Erro!",
            getApiPostErrorMessage(result, "Não foi possível salvar as alterações")
          );
        }
        return;
      }

      // ---------------- CRIAÇÃO ----------------
      const result = await createPost({ type: "YOUTUBE_VIDEO", ...fields });

      if (result.success) {
        showSuccessToast("Sucesso!", "Vídeo salvo corretamente 👌");
        limpar();
      } else {
        showErrorToast(
          "Erro!",
          getApiPostErrorMessage(result, "Não foi possível salvar o vídeo")
        );
      }
    } finally {
      setIsSaving(false);
    }
  };

  const generateCategoriesWithAI = async () => {
    if (!videoId) {
      showWarningToast(
        "Atenção!",
        "É necessário inserir o link do vídeo para solicitar a categorização via IA"
      );
      return;
    }

    try {
      setIsGeneratingCategories(true);
      const result = await createCategories(videoId);
      if (!result.success) {
        showErrorToast(getApiIAErrorMessage(result));
        return;
      }
      setCategories("youtube", result.data.categories);
    } catch (error) {
      showErrorToast(
        "Erro!",
        "Não foi possível gerar a categorização via IA, tente novamente mais tarde"
      );
      console.error(error);
    } finally {
      setIsGeneratingCategories(false);
    }
  };

  const handleLinkChange = async (text: string) => {
    setLinkYouTubeVideo(text);

    const id = getYoutubeId(text);
    setVideoId(id);

    if (!id) {
      setLinkThumbnail("");
      setTitle("");
      return;
    }

    setLinkThumbnail(`https://img.youtube.com/vi/${id}/0.jpg`);

    try {
      setTitle(await getYoutubeTitle(id));
    } catch (e) {
      console.log("Erro ao buscar título");
    }
  };

  /* =========================================
     SEÇÕES
  ========================================= */

  const linkField = (
    <View>
      <Text style={styles.sectionLabel}>Link do vídeo</Text>
      <TextInput
        style={styles.input}
        placeholder="Insira o link"
        value={linkYouTubeVideo}
        onChangeText={handleLinkChange}
        autoCapitalize="none"
        autoCorrect={false}
      />
    </View>
  );

  const titleField = (
    <View>
      <Text style={styles.sectionLabel}>Título</Text>
      <TextInput
        style={[styles.input, styles.inputDisabled]}
        placeholder="O título será preenchido pelo link do vídeo"
        value={title}
        editable={false}
      />
    </View>
  );

  // Tela larga: a descrição absorve a altura que sobrar (e encolhe se a
  // disponibilidade/publicidade crescerem do outro lado)
  const descriptionField = (
    <View style={isWide ? styles.flex : undefined}>
      <Text style={styles.sectionLabel}>Descrição</Text>
      <TextInput
        style={[styles.input, styles.textArea, isWide && styles.textAreaFlex]}
        placeholder="Escreva uma breve descrição"
        value={description}
        onChangeText={setDescription}
        multiline
        textAlignVertical="top"
      />
    </View>
  );

  const coverSection = (
    <View style={isWide ? styles.flex : styles.block}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionLabelNoMargin}>Capa</Text>
      </View>
      <ImageCarousel videoId={videoId} onSelect={setLinkThumbnail} fill={isWide} />
    </View>
  );

  const categoriesSection = (
    <View style={isWide ? styles.flex : styles.block}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionLabelNoMargin}>Categorias</Text>

        <View style={styles.categoryActions}>
          <TouchableOpacity
            style={styles.categoryAction}
            onPress={generateCategoriesWithAI}
            disabled={isGeneratingCategories}
          >
            {isGeneratingCategories ? (
              <ActivityIndicator size="small" color="#333" />
            ) : (
              <>
                <MaterialCommunityIcons name="creation" size={18} color="#333" />
                <Text style={styles.categoryActionText}>IA</Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.categoryClearAction}
            onPress={() => clearCategories("youtube")}
          >
            <MaterialCommunityIcons name="delete-outline" size={20} color="#d9534f" />
          </TouchableOpacity>
        </View>
      </View>

      <CategoriesField
        codes={youtubeCategories}
        onPress={() => navigation.navigate("Categories", { source: "youtube" })}
        style={isWide ? { flex: 1, minHeight: 0, height: "auto", marginBottom: 28 } : undefined}
      />
    </View>
  );

  const availabilitySection = (
    <View style={isWide ? styles.growBlock : styles.block}>
      <Text style={styles.sectionLabel}>Disponibilidade</Text>
      <VisibilityField
        value={visibilityPeriod}
        onChange={setVisibilityPeriod}
        style={isWide ? { flexGrow: 1 } : undefined}
      />
    </View>
  );

  const publicitySection = (
    <View style={isWide ? styles.growBlock : styles.block}>
      <Text style={styles.sectionLabel}>Publicidade</Text>
      <PostVisibility
        value={postVisibility}
        onChange={setPostVisibility}
        style={isWide ? { flexGrow: 1 } : undefined}
      />
    </View>
  );

  // Botões no final do conteúdo (não mais fixos)
  const actions = (
    <View style={styles.actions}>
      <View style={styles.bottomButtons}>
        <TouchableOpacity
          style={styles.previewButton}
          onPress={isEdit ? () => navigation.goBack() : limpar}
          disabled={isSaving}
        >
          <Text style={styles.previewText}>{isEdit ? "Cancelar" : "Limpar tudo"}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.publishButton, isSaving && { opacity: 0.6 }]}
          onPress={postar}
          disabled={isSaving}
        >
          {isSaving ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.publishText}>{isEdit ? "Salvar alterações" : "Salvar"}</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );

  /* =========================================
     LAYOUTS
  ========================================= */

  if (isEdit && loadState !== "ready") {
    return (
      <View style={[styles.screen, styles.centered]}>
        {loadState === "error" ? (
          <>
            <MaterialCommunityIcons name="alert-circle-outline" size={36} color="#999" />
            <Text style={styles.loadErrorText}>{loadError}</Text>
            <View style={styles.loadErrorButtons}>
              <TouchableOpacity
                style={styles.previewButton}
                onPress={() => navigation.goBack()}
              >
                <Text style={styles.previewText}>Voltar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.publishButton}
                onPress={() => setReloadToken((t) => t + 1)}
              >
                <Text style={styles.publishText}>Tentar novamente</Text>
              </TouchableOpacity>
            </View>
          </>
        ) : (
          <ActivityIndicator size="large" color="#111" />
        )}
      </View>
    );
  }

  if (isWide) {
    return (
      <View style={styles.screen}>
        <View style={styles.wideBody}>
          {/* faixa 1: tamanho = conteúdo. Link/título/descrição | disponibilidade + publicidade */}
          <View style={styles.bandAuto}>
            <View style={styles.wideCol}>
              {linkField}
              {titleField}
              {descriptionField}
            </View>
            <View style={[styles.wideCol, styles.wideColRow]}>
              <View style={styles.wideCol}>{availabilitySection}</View>
              <View style={styles.wideCol}>{publicitySection}</View>
            </View>
          </View>

          <View style={styles.divider} />

          {/* faixa 2: pega o que sobrar de altura. Capa | categorias */}
          <View style={styles.bandFill}>
            <View style={styles.wideCol}>{coverSection}</View>
            <View style={styles.wideCol}>{categoriesSection}</View>
          </View>

          {actions}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <ResponsiveScreen
        left={
          <View style={styles.narrowContent}>
            {linkField}
            {titleField}
            {descriptionField}
            {coverSection}
            {categoriesSection}
            {availabilitySection}
            {publicitySection}
            {actions}
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#fff" },
  flex: { flex: 1, minHeight: 0 },
  centered: { justifyContent: "center", alignItems: "center", padding: 24 },

  loadErrorText: { marginTop: 10, color: "#666", textAlign: "center" },
  loadErrorButtons: { flexDirection: "row", gap: 12, marginTop: 16, width: "100%", maxWidth: 420 },

  narrowContent: { padding: 6, paddingBottom: 24 },

  wideBody: { flex: 1, padding: 16 },
  bandAuto: { flexDirection: "row", gap: 16, flexShrink: 0 },
  bandFill: { flexDirection: "row", gap: 16, flex: 1, minHeight: 0 },
  wideCol: { flex: 1, minWidth: 0 },
  wideColRow: { flexDirection: "row", gap: 12 },
  divider: { height: 1, backgroundColor: "#eee", marginVertical: 8 },

  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    padding: 10,
    marginBottom: 8,
    borderRadius: 5,
    backgroundColor: "#fff",
  },
  inputDisabled: { backgroundColor: "#f1f1f1", color: "#666" },
  textArea: { minHeight: 90 },
  textAreaFlex: { flex: 1, minHeight: 60 },

  block: { marginBottom: 14 },

  sectionLabel: { fontSize: 14, fontWeight: "600", marginBottom: 8 },
  sectionLabelNoMargin: { fontSize: 14, fontWeight: "600" },

  sectionHeader: {
    minHeight: 24,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  categoryActions: { flexDirection: "row", alignItems: "center", gap: 12 },
  categoryAction: { flexDirection: "row", alignItems: "center", gap: 4 },
  categoryActionText: { fontSize: 14, fontWeight: "600", color: "#333" },
  categoryClearAction: { padding: 2 },

  actions: { marginTop: 8 },
  bottomButtons: { flexDirection: "row", gap: 12 },
  previewButton: {
    flex: 1,
    height: 52,
    borderRadius: 12,
    backgroundColor: "#f1f1f1",
    justifyContent: "center",
    alignItems: "center",
  },
  previewText: { fontWeight: "bold" },
  publishButton: {
    flex: 1,
    height: 52,
    borderRadius: 12,
    backgroundColor: "#111",
    justifyContent: "center",
    alignItems: "center",
  },
  publishText: { color: "#fff", fontWeight: "bold" },
  growBlock: { flexGrow: 1, marginBottom: 14 },
});
