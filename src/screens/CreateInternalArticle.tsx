import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Image,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import { confirmAction } from "../utils/confirm";
import RichTextEditorComponent, { cleanEditorHtml } from "../components/RichTextEditor";
import CategoriesField from "../components/CategoriesField";
import VisibilityField, { VisibilityPeriod } from "../components/VisibilityField";
import PostVisibility, { PostVisibilityType } from "../components/PostVisibility";
import ResponsiveScreen from "../components/ResponsiveScreen";
import CoverCropper from "../components/CoverCropper";
import { useCategories } from "../contexts/CategoryContext";
import { useLayoutMode } from "../hooks/useLayoutMode";
import { getApiPostErrorMessage } from "../utils/apiErrorMessage";
import {
  createPost,
  adminGetPostById,
  adminUpdatePost,
  getCloudinaryPublicId,
} from "../services/postService";
import { createCategoriesFromArticle } from "../services/aiService";
import {
  showErrorToast,
  showSuccessToast,
  showWarningToast,
} from "../utils/toast";
import { toVisibilityPeriod, toPostVisibility } from "../utils/postEdit";

import { askFailureAction } from "../utils/askFailureAction";
import { getApiStorageErrorMessage, getApiIAErrorMessage } from "../utils/apiErrorMessage";
import {
  uploadImages,
  deleteImages,
  validatePickedImage,
  MAX_ATTACHMENTS,
} from "../services/storageService";

export type Attachment = {
  url: string;          // uri local OU url do Cloudinary (depois de enviado)
  publicId?: string;
  uploaded?: boolean;
};

type LoadState = "idle" | "loading" | "ready" | "error";

/**
 * Tela dupla:
 *  - sem route.params.postId => CRIAÇÃO (comportamento de sempre)
 *  - com route.params.postId => EDIÇÃO (carrega o post do admin e faz PATCH)
 */
export default function CreateInternalArticle() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const postId: string | undefined = route.params?.postId;
  const isEdit = !!postId;

  const { isWide, height } = useLayoutMode();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [html, setHtml] = useState("");
  const [editorKey, setEditorKey] = useState(0);

  const editorGenerationRef = useRef(0);

  const [coverImage, setCoverImage] = useState<string | null>(null);
  const [coverUploaded, setCoverUploaded] = useState(false);
  const [coverPublicId, setCoverPublicId] = useState<string | null>(null);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const { artigoCategories, setCategories, clearCategories } = useCategories();
  // capa recém escolhida, aguardando o corte 16:9
  const [pendingCover, setPendingCover] = useState<string | null>(null);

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
  // public_ids das imagens que JÁ estavam no post (só são apagadas no Cloudinary
  // quando o PATCH é salvo, via attachments_deleted)
  const originalIdsRef = useRef<Set<string>>(new Set());

  /* ---------------- CARREGAR POST (EDIÇÃO) ---------------- */

  useEffect(() => {
    if (!postId) return;

    let cancelled = false;
    setLoadState("loading");

    (async () => {
      const result = await adminGetPostById(postId);
      if (cancelled) return;

      if (!result.success) {
        setLoadError(getApiPostErrorMessage(result, "Não foi possível carregar o artigo"));
        setLoadState("error");
        return;
      }

      const post = result.data;

      if (post.type !== "ARTICLE") {
        setLoadError("Este post não é um artigo.");
        setLoadState("error");
        return;
      }

      const coverUrl = post.link_thumbnail || null;
      const coverId = coverUrl ? getCloudinaryPublicId(coverUrl) : null;

      const loadedAttachments: Attachment[] = (post.link_attachments ?? []).map((url) => ({
        url,
        publicId: getCloudinaryPublicId(url) ?? undefined,
        uploaded: true, // já está no storage, não reenviar
      }));

      originalIdsRef.current = new Set(
        [coverId, ...loadedAttachments.map((a) => a.publicId)].filter(Boolean) as string[]
      );

      setTitle(post.title);
      setDescription(post.description);
      setHtml(post.content);
      setCoverImage(coverUrl);
      setCoverUploaded(!!coverUrl);
      setCoverPublicId(coverId);
      setAttachments(loadedAttachments);
      setCategories("artigo", post.categories ?? []);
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
    if (isEdit) navigation.setOptions({ title: "Editar artigo" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEdit]);

  // as categorias vivem no context (compartilhado com a tela de criação):
  // ao sair da edição, limpa para não vazar no rascunho de um novo artigo
  useEffect(() => {
    return () => {
      if (postId) clearCategories("artigo");
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---------------- LIMPAR ---------------- */

  const clearEditor = () => {
    // Invalida imediatamente os eventos da instância anterior.
    editorGenerationRef.current += 1;
    setHtml("");
    // Força a montagem de uma nova instância do editor.
    setEditorKey((current) => current + 1);
  };

  const handleClearEditor = () => {
    confirmAction({
      title: "Limpar texto?",
      message: "Isso apagará todo o conteúdo digitado no editor.",
      confirmText: "Limpar",
      onConfirm: clearEditor,
    });
  };

  const resetAll = () => {
    setTitle("");
    setDescription("");
    clearEditor();
    setCoverImage(null);
    setCoverUploaded(false);
    setCoverPublicId(null);
    setAttachments([]);
    clearCategories("artigo");
    setVisibilityPeriod({ enabled: false });
    setPostVisibility({ visibility: "public" });
  };

  const handleClearAll = () => {
    confirmAction({
      title: "Limpar tudo?",
      message: "Todos os campos do artigo serão apagados.",
      confirmText: "Limpar tudo",
      onConfirm: () => {
        discardRemote([coverPublicId, ...attachments.map((a) => a.publicId)]);
        resetAll();
      },
    });
  };

  // edição: descarta só o que foi enviado NESTA sessão (as originais ficam intactas)
  const handleCancelEdit = () => {
    confirmAction({
      title: "Descartar alterações?",
      message: "As alterações não salvas serão perdidas.",
      confirmText: "Descartar",
      onConfirm: () => {
        discardRemote([coverPublicId, ...attachments.map((a) => a.publicId)]);
        navigation.goBack();
      },
    });
  };

  /* ---------------- IMAGENS ---------------- */

  const pickCover = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        quality: 0.8,
      });
      if (result.canceled || !result.assets?.length) return;
      // abre o recorte 16:9; só depois de confirmar vira a capa
      setPendingCover(result.assets[0].uri);
    } catch (error) {
      console.error("Erro ao selecionar capa:", error);
    }
  };

  const pickAttachment = async () => {
    if (attachments.length >= MAX_ATTACHMENTS) {
      showWarningToast("Atenção!", `Máximo de ${MAX_ATTACHMENTS} anexos.`);
      return;
    }
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        quality: 0.8,
      });
      if (result.canceled || !result.assets?.length) return;

      const asset = result.assets[0];
      const validationError = validatePickedImage(asset);
      if (validationError) {
        showErrorToast("Imagem inválida", validationError);
        return;
      }
      setAttachments((prev) => [...prev, { url: asset.uri }]);
    } catch (error) {
      console.error("Erro ao selecionar anexo:", error);
    }
  };

  // Apaga do Cloudinary (best-effort) imagens enviadas nesta sessão.
  // Imagens que já pertenciam ao post NUNCA são apagadas aqui: se o admin
  // cancelar a edição o post continuaria apontando para uma imagem inexistente.
  // Elas vão em attachments_deleted no PATCH.
  const discardRemote = (publicIds: (string | null | undefined)[]) => {
    const ids = (publicIds.filter(Boolean) as string[]).filter(
      (id) => !originalIdsRef.current.has(id)
    );
    if (ids.length) deleteImages(ids).catch(() => {});
  };

  const removeCover = () => {
    discardRemote([coverPublicId]);
    setCoverImage(null);
    setCoverUploaded(false);
    setCoverPublicId(null);
  };

  const removeAttachment = (index: number) => {
    discardRemote([attachments[index]?.publicId]);
    setAttachments((prev) => prev.filter((_, i) => i !== index));
  };

  type PendingItem =
    | { kind: "cover" }
    | { kind: "attachment"; index: number };

  const uploadPendingImages = async (): Promise<
    { cover: string; attachments: string[]; publicIds: string[] } | null
  > => {
    // cópias locais: o setState é assíncrono, então o payload usa estas variáveis
    let cover = { uri: coverImage, uploaded: coverUploaded, publicId: coverPublicId };
    let list: Attachment[] = [...attachments];

    const commit = () => {
      setCoverImage(cover.uri);
      setCoverUploaded(cover.uploaded);
      setCoverPublicId(cover.publicId);
      setAttachments(list);
    };

    while (true) {
      const queue: { item: PendingItem; uri: string }[] = [];
      if (cover.uri && !cover.uploaded) {
        queue.push({ item: { kind: "cover" }, uri: cover.uri });
      }
      list.forEach((a, index) => {
        if (!a.uploaded) queue.push({ item: { kind: "attachment", index }, uri: a.url });
      });

      if (queue.length === 0) break;

      const response = await uploadImages(queue.map((q) => ({ uri: q.uri })));

      const failed: typeof queue = [];
      let message = "";

      if (!response.success) {
        if (response.error === "http" && response.status === 401) {
          commit();
          return null; // o apiFetch já avisou e deslogou; não oferecer retry
        }
        // falha da requisição inteira (rede, timeout, 413, 401...)
        failed.push(...queue);
        message = getApiStorageErrorMessage(response);
      } else {
        queue.forEach((entry, i) => {
          const img = response.data.images[i]; // o backend mantém a ordem
          if (img?.success && img.url && img.public_id) {
            if (entry.item.kind === "cover") {
              cover = { uri: img.url, uploaded: true, publicId: img.public_id };
            } else {
              list[entry.item.index] = {
                url: img.url,
                publicId: img.public_id,
                uploaded: true,
              };
            }
          } else {
            failed.push(entry);
            message = img?.error ?? "Não foi possível enviar a imagem.";
          }
        });
      }

      if (failed.length === 0) continue; // próxima volta encontra a fila vazia

      commit(); // guarda no state o que já subiu, mesmo que dê erro depois

      const action = await askFailureAction(
        "Falha ao enviar imagens",
        `${failed.length} imagem(ns) não foram enviadas.\n${message}`,
        "Remover imagens com erro e publicar"
      );

      if (action === "cancel") return null;

      if (action === "discard") {
        const failedIdx = new Set(
          failed.map((f) => (f.item.kind === "attachment" ? f.item.index : -1))
        );
        list = list.filter((_, i) => !failedIdx.has(i));
        if (failed.some((f) => f.item.kind === "cover")) {
          cover = { uri: null, uploaded: false, publicId: null };
        }
      }
      // "retry": o while reenvia só o que ainda está pendente
    }

    commit();
    return {
      cover: cover.uri ?? "",
      attachments: list.map((a) => a.url),
      // public_ids que ficam no post (usado para descobrir o que foi removido)
      publicIds: [cover.publicId, ...list.map((a) => a.publicId)].filter(Boolean) as string[],
    };
  };

  /* ---------------- IA ---------------- */

  const generateCategoriesWithAI = async () => {
    const plainText = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

    if (!title.trim() || !plainText) {
      showWarningToast(
        "Atenção!",
        "Preencha o título e o conteúdo para solicitar a categorização via IA"
      );
      return;
    }

    try {
      setIsGeneratingCategories(true);
      const result = await createCategoriesFromArticle({ content: plainText });
      if (!result.success) {
        showErrorToast(getApiIAErrorMessage(result));
        return;
      }
      setCategories("artigo", result.data.categories);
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

  /* ---------------- SALVAR / PREVIEW ---------------- */

  const savePost = async () => {
    const plainText = html.replace(/<[^>]+>/g, "").trim();

    if (!title.trim() || !description.trim() || !plainText) {
      showWarningToast("Atenção!", "Preencha título, descrição e conteúdo");
      return;
    }

    if (
      visibilityPeriod.enabled &&
      (!visibilityPeriod.startDate || !visibilityPeriod.endDate)
    ) {
      showWarningToast("Atenção!", "Defina as datas de início e fim da disponibilidade");
      return;
    }

    setIsSaving(true);
    try {
      // 1) imagens -> storage
      const uploaded = await uploadPendingImages();
      if (!uploaded) return; // usuário cancelou

      // 2) campos do post, já com as urls do Cloudinary
      const fields = {
        title: title.trim(),
        description: description.trim(),
        content: cleanEditorHtml(html),
        link_thumbnail: uploaded.cover, // "" => backend remove a capa (opcional no artigo)
        link_attachments: uploaded.attachments, // [] => backend remove o campo
        categories: artigoCategories,
        groups: Array.isArray(postVisibility.visibility) ? postVisibility.visibility : [],
        start_date: visibilityPeriod.enabled ? visibilityPeriod.startDate ?? null : null,
        end_date: visibilityPeriod.enabled ? visibilityPeriod.endDate ?? null : null,
      };

      // ---------------- EDIÇÃO ----------------
      if (isEdit && postId) {
        // imagens que existiam no post e não estão mais nele (capa trocada/removida
        // ou anexo removido) => o backend apaga no Cloudinary depois de salvar
        const attachmentsDeleted = [...originalIdsRef.current].filter(
          (id) => !uploaded.publicIds.includes(id)
        );

        const result = await adminUpdatePost(postId, {
          type: "ARTICLE",
          ...fields,
          ...(attachmentsDeleted.length ? { attachments_deleted: attachmentsDeleted } : {}),
        });

        if (!result.success) {
          showErrorToast(
            "Erro!",
            getApiPostErrorMessage(result, "Não foi possível salvar as alterações")
          );
          return;
        }

        if (result.data.attachmentsDeleted && !result.data.attachmentsDeleted.success) {
          showWarningToast(
            "Atenção!",
            "Artigo atualizado, mas alguma imagem antiga não foi apagada do storage"
          );
        } else {
          showSuccessToast("Sucesso!", "Artigo atualizado 👌");
        }

        navigation.goBack();
        return;
      }

      // ---------------- CRIAÇÃO ----------------
      const result = await createPost({ type: "ARTICLE", ...fields });

      if (result.success) {
        showSuccessToast("Sucesso!", "Artigo publicado 👌");
        resetAll();
      } else {
        showErrorToast(
          "Erro!",
          getApiPostErrorMessage(result, "Não foi possível publicar o artigo")
        );
      }
    } finally {
      setIsSaving(false);
    }
  };

  const openPreview = () => {
    navigation.navigate("Preview", {
      title,
      description,
      html: cleanEditorHtml(html),
      coverImage,
      attachments,
      isPreview: true,
    });
  };

  /* =========================================
     SEÇÕES
  ========================================= */

  const titleField = (
    <View>
      <Text style={styles.sectionLabel}>Título</Text>
      <TextInput
        style={styles.input}
        placeholder="Escreva o título"
        value={title}
        onChangeText={setTitle}
      />
    </View>
  );

  const descriptionField = (
    <View>
      <Text style={styles.sectionLabel}>Descrição</Text>
      <TextInput
        style={[styles.input, styles.textArea]}
        placeholder="Escreva uma breve descrição"
        value={description}
        onChangeText={setDescription}
        multiline
        textAlignVertical="top"
      />
    </View>
  );

  const coverSection = (
    <View style={styles.block}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionLabelNoMargin}>Capa</Text>
      </View>

      <TouchableOpacity activeOpacity={0.9} onPress={pickCover}>
        {coverImage ? (
          <View>
            <Image
              source={{ uri: coverImage }}
              style={[styles.coverBase, isWide ? styles.coverWide : styles.coverNarrow]}
              resizeMode="cover"
            />
            <TouchableOpacity
              style={styles.removeCoverButton}
              onPress={() => removeCover()}
            >
              <MaterialCommunityIcons name="close" size={16} color="#fff" />
            </TouchableOpacity>
          </View>
        ) : (
          <View
            style={[
              styles.coverBase,
              styles.coverPlaceholder,
              isWide ? styles.coverWide : styles.coverNarrow,
            ]}
          >
            <MaterialCommunityIcons name="image-plus" size={28} color="#777" />
            <Text style={styles.coverText}>Selecionar capa</Text>
          </View>
        )}
      </TouchableOpacity>
    </View>
  );

  const contentSection = (
    <View style={styles.block}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionLabelNoMargin}>Conteúdo</Text>

        <TouchableOpacity style={styles.headerIcon} onPress={handleClearEditor}>
          <MaterialCommunityIcons name="delete-outline" size={20} color="#d9534f" />
        </TouchableOpacity>
      </View>

      <RichTextEditorComponent
        key={editorKey}
        value={html}
        onChange={(newHtml) => {
          // Descarta callbacks de instâncias antigas.
          if (editorGenerationRef.current !== editorKey) {
            return;
          }
          setHtml(cleanEditorHtml(newHtml));
        }}
        minHeight={isWide ? Math.max(320, Math.round(height * 0.55)) : 320}
      />
    </View>
  );

  const categoriesSection = (
    <View style={isWide ? styles.fillBlock : styles.block}>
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

          <TouchableOpacity style={styles.headerIcon} onPress={() => clearCategories("artigo")}>
            <MaterialCommunityIcons name="delete-outline" size={20} color="#d9534f" />
          </TouchableOpacity>
        </View>
      </View>

      <CategoriesField
        codes={artigoCategories}
        onPress={() => navigation.navigate("Categories", { source: "artigo" })}
        style={isWide ? { flex: 1, minHeight: 0, height: "auto", marginBottom: 0 } : undefined}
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

  const attachmentsSection = (
    <View style={styles.block}>
      <Text style={styles.sectionLabel}>Anexos</Text>

      <View style={styles.attachmentsContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.attachmentsRow}>
            {attachments.map((item, index) => (
              <View key={index} style={styles.attachmentCard}>
                <Image source={{ uri: item.url }} style={styles.preview} />
                <TouchableOpacity
                  style={styles.removeButton}
                  onPress={() => removeAttachment(index)}
                >
                  <MaterialCommunityIcons name="close" size={14} color="#fff" />
                </TouchableOpacity>
              </View>
            ))}

            <TouchableOpacity style={styles.addAttachmentCard} onPress={pickAttachment}>
              <MaterialCommunityIcons name="plus" size={28} color="#666" />
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    </View>
  );

  // Botões: ficam no final do conteúdo (não mais fixos)
  const actions = (
    <View style={styles.actions}>
      {/* Tela curta: pré-visualizar em cima */}
      {!isWide && (
        <TouchableOpacity style={styles.previewFullButton} onPress={openPreview}>
          <Text style={styles.previewText}>Pré-visualizar</Text>
        </TouchableOpacity>
      )}

      <View style={styles.bottomButtons}>
        {isWide && (
          <TouchableOpacity style={styles.previewButton} onPress={openPreview}>
            <Text style={styles.previewText}>Pré-visualizar</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={styles.previewButton}
          onPress={isEdit ? handleCancelEdit : handleClearAll}
          disabled={isSaving}
        >
          <Text style={styles.previewText}>{isEdit ? "Cancelar" : "Limpar tudo"}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.publishButton, isSaving && { opacity: 0.6 }]}
          onPress={savePost}
          disabled={isSaving}
        >
          {isSaving ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.publishText}>{isEdit ? "Salvar alterações" : "Publicar"}</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );

  /* =========================================
     LAYOUTS
  ========================================= */

  const cropper = (
    <CoverCropper
      visible={!!pendingCover}
      uri={pendingCover}
      onCancel={() => setPendingCover(null)}
      onConfirm={(croppedUri) => {
        discardRemote([coverPublicId]); // capa enviada nesta sessão vira lixo (a original só sai no save)
        setCoverImage(croppedUri);
        setCoverUploaded(false);
        setCoverPublicId(null);
        setPendingCover(null);
      }}
    />
  );

  // edição: só monta o formulário (e o editor) depois que os dados chegaram,
  // assim o editor já nasce com o conteúdo do artigo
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
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.wideContent}
          showsVerticalScrollIndicator={false}
        >
          {/* título + descrição | disponibilidade + publicidade */}
          <View style={styles.wideRow}>
            <View style={styles.wideCol}>
              {titleField}
              {descriptionField}
            </View>
            <View style={[styles.wideCol, styles.wideColRow]}>
              <View style={styles.wideCol}>{availabilitySection}</View>
              <View style={styles.wideCol}>{publicitySection}</View>
            </View>
          </View>

          <View style={styles.divider} />

          {/* capa | categorias (títulos alinhados) */}
          <View style={styles.wideRow}>
            <View style={styles.wideCol}>{coverSection}</View>
            <View style={styles.wideCol}>{categoriesSection}</View>
          </View>

          <View style={styles.divider} />

          {contentSection}
          {attachmentsSection}
          {actions}
        </ScrollView>
        {cropper}
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <ResponsiveScreen
        left={
          <View style={styles.narrowContent}>
            {titleField}
            {descriptionField}
            {coverSection}
            {contentSection}
            {categoriesSection}
            {availabilitySection}
            {publicitySection}
            {attachmentsSection}
            {actions}
          </View>
        }
      />
      {cropper}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#fff" },
  flex: { flex: 1 },
  centered: { justifyContent: "center", alignItems: "center", padding: 24 },

  loadErrorText: { marginTop: 10, color: "#666", textAlign: "center" },
  loadErrorButtons: { flexDirection: "row", gap: 12, marginTop: 16, width: "100%", maxWidth: 420 },

  narrowContent: { padding: 6, paddingBottom: 24 },

  wideContent: { padding: 16, paddingBottom: 24 },
  wideRow: { flexDirection: "row", gap: 16 },
  wideCol: { flex: 1, minWidth: 0 },
  wideColRow: { flexDirection: "row", gap: 12 },
  divider: { height: 1, backgroundColor: "#eee", marginVertical: 12 },

  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    padding: 12,
    marginBottom: 14,
    backgroundColor: "#fff",
  },
  textArea: { minHeight: 90 },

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
  headerIcon: { padding: 2 },
  categoryActions: { flexDirection: "row", alignItems: "center", gap: 12 },
  categoryAction: { flexDirection: "row", alignItems: "center", gap: 4 },
  categoryActionText: { fontSize: 14, fontWeight: "600", color: "#333" },

  coverBase: { width: "100%", borderRadius: 12, overflow: "hidden" },
  coverNarrow: { aspectRatio: 700 / 160 },
  coverWide: { height: 160 },
  coverPlaceholder: {
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#efefef",
  },
  coverText: { marginTop: 6, color: "#666", fontSize: 13 },
  removeCoverButton: {
    position: "absolute",
    top: 10,
    right: 10,
    backgroundColor: "#d9534f",
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },

  attachmentsContainer: {
    backgroundColor: "#efefef",
    borderRadius: 10,
    paddingVertical: 6,
    paddingLeft: 6,
  },
  attachmentsRow: { flexDirection: "row", minHeight: 74, alignItems: "center" },
  attachmentCard: { marginRight: 8, position: "relative" },
  preview: { width: 70, height: 70, borderRadius: 8 },
  removeButton: {
    position: "absolute",
    top: 4,
    right: 4,
    backgroundColor: "#d9534f",
    width: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: "center",
    alignItems: "center",
  },
  addAttachmentCard: {
    width: 70,
    height: 70,
    borderRadius: 8,
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: "#bbb",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#fafafa",
    marginRight: 8,
  },

  actions: { marginTop: 8 },
  bottomButtons: { flexDirection: "row", gap: 12 },
  previewFullButton: {
    height: 48,
    borderRadius: 12,
    backgroundColor: "#f1f1f1",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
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
  fillBlock: { flex: 1, minHeight: 0, marginBottom: 14 },
  growBlock: { flexGrow: 1, marginBottom: 14 },
});
