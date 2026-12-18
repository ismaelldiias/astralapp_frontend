import React, { useEffect, useRef, useState } from "react";

import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  useWindowDimensions,
} from "react-native";

import * as ImagePicker from "expo-image-picker";
import { MaterialCommunityIcons } from "@expo/vector-icons";

import { useNavigation, useRoute } from "@react-navigation/native";

import { confirmAction } from "../utils/confirm";

import VisibilityField, {
  VisibilityPeriod,
} from "../components/VisibilityField";

import PostVisibility, {
  PostVisibilityType,
} from "../components/PostVisibility";

import ResponsiveScreen from "../components/ResponsiveScreen";

import CoverCropper from "../components/CoverCropper";

import { useLayoutMode } from "../hooks/useLayoutMode";

import {
  showErrorToast,
  showWarningToast,
} from "../utils/toast";

import {
  uploadImages,
  deleteImages,
  validatePickedImage,
} from "../services/storageService";

import {
  getCloudinaryPublicId,
} from "../services/postService";

import {
  getApiStorageErrorMessage,
} from "../utils/apiErrorMessage";

import {
  toVisibilityPeriod,
  toPostVisibility,
} from "../utils/postEdit";

/* =========================================================
   TIPOS
========================================================= */

export interface CatalogItem {
  _id: string;
  type: string;
  title: string;
  description: string;
  link_thumbnail: string;
  priceText?: string;
  buttonText: string;
  buttonLink: string;
  groups?: string[];
  start_date?: string | null;
  end_date?: string | null;
}

export type CatalogItemPayload = Omit<CatalogItem, "_id">;

type UploadedCover = {
  url: string;
  publicId: string;
};

/* =========================================================
   COMPONENTE
========================================================= */

export default function CreateCatalogItem() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();

  // Sem catalogItem: criação.
  // Com catalogItem: edição.
  const catalogItem: CatalogItem | undefined =
    route.params?.catalogItem;

  const isEdit = !!catalogItem;

  const { isWide, height } = useLayoutMode();
const { width: windowWidth } = useWindowDimensions();

// Capa quadrada, ocupando quase toda a altura.
// Reserva espaço para os botões, título e espaçamentos.
const wideCoverSize = Math.min(
  height * 0.60,
  windowWidth * 0.30,
  650,
);

  /* =========================================================
     GRUPO 1: INFORMAÇÕES DO PRODUTO
  ========================================================= */

  const [type, setType] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  const [priceText, setPriceText] = useState("");

  const [buttonText, setButtonText] = useState("");
  const [buttonLink, setButtonLink] = useState("");

  /* =========================================================
     CAPA
  ========================================================= */

  const [coverImage, setCoverImage] = useState<string | null>(null);
  const [coverUploaded, setCoverUploaded] = useState(false);
  const [coverPublicId, setCoverPublicId] =
    useState<string | null>(null);

  // Imagem recém-selecionada que aguarda confirmação do recorte.
  const [pendingCover, setPendingCover] =
    useState<string | null>(null);

  // ID da imagem que já pertencia ao produto antes da edição.
  const originalCoverPublicIdRef = useRef<string | null>(null);

  /* =========================================================
     GRUPO 2: DISPONIBILIDADE E PUBLICIDADE
  ========================================================= */

  const [visibilityPeriod, setVisibilityPeriod] =
    useState<VisibilityPeriod>({
      enabled: false,
    });

  const [postVisibility, setPostVisibility] =
    useState<PostVisibilityType>({
      visibility: "public",
    });

  /* =========================================================
     ESTADOS
  ========================================================= */

  const [isSaving, setIsSaving] = useState(false);

  /* =========================================================
     CARREGAR PRODUTO (EDIÇÃO)
  ========================================================= */

  useEffect(() => {
    if (!catalogItem) {
      return;
    }

    const imageUrl = catalogItem.link_thumbnail || null;

    const publicId = imageUrl
      ? getCloudinaryPublicId(imageUrl)
      : null;

    setType(catalogItem.type ?? "");
    setTitle(catalogItem.title ?? "");
    setDescription(catalogItem.description ?? "");

    setPriceText(catalogItem.priceText ?? "");

    setButtonText(catalogItem.buttonText ?? "");
    setButtonLink(catalogItem.buttonLink ?? "");

    setCoverImage(imageUrl);
    setCoverUploaded(!!imageUrl);
    setCoverPublicId(publicId);

    originalCoverPublicIdRef.current = publicId;

    // Disponibilidade.
    setVisibilityPeriod(
      toVisibilityPeriod(
        catalogItem.start_date,
        catalogItem.end_date,
      ),
    );

    // Publicidade.
    setPostVisibility(
      toPostVisibility(catalogItem.groups),
    );
  }, [catalogItem]);

  /* =========================================================
     TÍTULO DA NAVEGAÇÃO
  ========================================================= */

  useEffect(() => {
    navigation.setOptions({
      title: isEdit ? "Editar produto" : "Novo produto",
    });
  }, [isEdit, navigation]);

  /* =========================================================
     DESCARTAR IMAGENS TEMPORÁRIAS
  ========================================================= */

  /**
   * Exclui somente imagens enviadas ao Cloudinary
   * durante a sessão atual.
   *
   * A imagem original do produto é preservada.
   */

  function discardRemote(
    publicIds: (string | null | undefined)[],
  ) {
    const originalId = originalCoverPublicIdRef.current;

    const ids = [
      ...new Set(
        publicIds.filter(
          (id): id is string =>
            !!id && id !== originalId,
        ),
      ),
    ];

    if (ids.length) {
      deleteImages(ids).catch(() => {});
    }
  }

  /* =========================================================
     LIMPAR FORMULÁRIO
  ========================================================= */

  function resetForm() {
    discardRemote([coverPublicId]);

    setType("");
    setTitle("");
    setDescription("");

    setPriceText("");

    setButtonText("");
    setButtonLink("");

    setCoverImage(null);
    setCoverUploaded(false);
    setCoverPublicId(null);
    setPendingCover(null);

    setVisibilityPeriod({
      enabled: false,
    });

    setPostVisibility({
      visibility: "public",
    });

    originalCoverPublicIdRef.current = null;
  }

  const handleClearAll = () => {
    confirmAction({
      title: "Limpar tudo?",
      message: "Todos os campos do produto serão apagados.",
      confirmText: "Limpar tudo",
      onConfirm: resetForm,
    });
  };

  /* =========================================================
     CANCELAR EDIÇÃO
  ========================================================= */

  const handleCancelEdit = () => {
    confirmAction({
      title: "Descartar alterações?",
      message: "As alterações não salvas serão perdidas.",
      confirmText: "Descartar",
      onConfirm: () => {
        discardRemote([coverPublicId]);
        navigation.goBack();
      },
    });
  };

  /* =========================================================
     SELECIONAR CAPA
  ========================================================= */

  const pickCover = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        quality: 0.8,
      });

      if (result.canceled || !result.assets?.length) {
        return;
      }

      const asset = result.assets[0];

      const validationError = validatePickedImage(asset);

      if (validationError) {
        showErrorToast(
          "Imagem inválida",
          validationError,
        );
        return;
      }

      // Ainda não substitui a capa atual.
      // Primeiro abre o recortador.
      setPendingCover(asset.uri);
    } catch (error) {
      console.error("Erro ao selecionar capa:", error);

      showErrorToast(
        "Erro!",
        "Não foi possível selecionar a imagem.",
      );
    }
  };

  /* =========================================================
     CONFIRMAR RECORTE
  ========================================================= */

  const confirmCoverCrop = (croppedUri: string) => {
    // Se a capa atual foi enviada nesta sessão,
    // pode ser descartada.
    // Se era a capa original, discardRemote a preserva.
    discardRemote([coverPublicId]);

    setCoverImage(croppedUri);
    setCoverUploaded(false);
    setCoverPublicId(null);

    setPendingCover(null);
  };

  /* =========================================================
     REMOVER CAPA
  ========================================================= */

  const removeCover = () => {
    discardRemote([coverPublicId]);

    setCoverImage(null);
    setCoverUploaded(false);
    setCoverPublicId(null);
  };

  /* =========================================================
     UPLOAD DA CAPA
  ========================================================= */

  const uploadCover = async (): Promise<UploadedCover | null> => {
    if (!coverImage) {
      return null;
    }

    // A imagem já foi enviada anteriormente.
    if (coverUploaded && coverPublicId) {
      return {
        url: coverImage,
        publicId: coverPublicId,
      };
    }

    const response = await uploadImages([
      {
        uri: coverImage,
      },
    ]);

    if (!response.success) {
      showErrorToast(
        "Erro ao enviar imagem",
        getApiStorageErrorMessage(response),
      );

      return null;
    }

    const image = response.data.images?.[0];

    if (
      !image?.success ||
      !image.url ||
      !image.public_id
    ) {
      showErrorToast(
        "Erro ao enviar imagem",
        image?.error ?? "Não foi possível enviar a imagem.",
      );

      return null;
    }

    setCoverImage(image.url);
    setCoverUploaded(true);
    setCoverPublicId(image.public_id);

    return {
      url: image.url,
      publicId: image.public_id,
    };
  };

  /* =========================================================
     VALIDAÇÃO
  ========================================================= */

  function validateFields(): boolean {
    if (!type.trim()) {
      showWarningToast(
        "Atenção!",
        "Informe o tipo do produto.",
      );
      return false;
    }

    if (!title.trim()) {
      showWarningToast(
        "Atenção!",
        "Informe o título do produto.",
      );
      return false;
    }

    if (!description.trim()) {
      showWarningToast(
        "Atenção!",
        "Informe a descrição do produto.",
      );
      return false;
    }

    if (!coverImage) {
      showWarningToast(
        "Atenção!",
        "Selecione uma imagem para o produto.",
      );
      return false;
    }

    if (!buttonText.trim()) {
      showWarningToast(
        "Atenção!",
        "Informe o texto do botão.",
      );
      return false;
    }

    if (!buttonLink.trim()) {
      showWarningToast(
        "Atenção!",
        "Informe o link do botão.",
      );
      return false;
    }

    if (!/^https?:\/\/\S+$/i.test(buttonLink.trim())) {
      showWarningToast(
        "Atenção!",
        "Informe um link válido, começando com https:// ou http://.",
      );
      return false;
    }

    if (
      visibilityPeriod.enabled &&
      (!visibilityPeriod.startDate ||
        !visibilityPeriod.endDate)
    ) {
      showWarningToast(
        "Atenção!",
        "Defina as datas de início e fim da disponibilidade.",
      );
      return false;
    }

    return true;
  }

  /* =========================================================
     SALVAR PRODUTO
  ========================================================= */

  const saveCatalogItem = async () => {
    if (!validateFields()) {
      return;
    }

    setIsSaving(true);

    try {
      // 1. Upload da imagem já recortada.
      const uploaded = await uploadCover();

      if (!uploaded) {
        return;
      }

      // 2. Montagem dos dados.
      const payload: CatalogItemPayload = {
        type: type.trim(),

        title: title.trim(),

        description: description.trim(),

        link_thumbnail: uploaded.url,

        ...(priceText.trim()
          ? { priceText: priceText.trim() }
          : {}),

        buttonText: buttonText.trim(),

        buttonLink: buttonLink.trim(),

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

      /*
       * =====================================================
       * INTEGRAÇÃO COM A API
       * =====================================================
       *
       * EDIÇÃO:
       *
       * const result = await adminUpdateProduct(
       *   catalogItem!._id,
       *   payload
       * );
       *
       * CRIAÇÃO:
       *
       * const result = await createProduct(payload);
       *
       * Somente após a API confirmar o sucesso:
       *
       * const oldId = originalCoverPublicIdRef.current;
       *
       * if (oldId && oldId !== uploaded.publicId) {
       *   await deleteImages([oldId]);
       * }
       *
       * Na edição:
       * navigation.goBack();
       *
       * Na criação:
       * resetForm();
       *
       * A integração de persistência foi omitida,
       * conforme solicitado.
       */

      void payload;

      showWarningToast(
        "Integração pendente",
        "Produto validado e imagem enviada. Falta conectar a API de criação/edição.",
      );
    } catch (error) {
      console.error("Erro ao preparar produto:", error);

      showErrorToast(
        "Erro!",
        "Não foi possível salvar o produto.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  /* =========================================================
     GRUPO 1: CAMPOS
  ========================================================= */

  const typeField = (
    <View>
      <Text style={[
  styles.sectionLabel,
  isWide && styles.sectionLabelWide,
]}>Tipo</Text>

      <TextInput
        style={[
  styles.input,
  isWide && styles.inputWide,
]}
        placeholder="Ex.: Cursos, Livros, Consultorias..."
        value={type}
        onChangeText={setType}
      />
    </View>
  );

  const titleField = (
    <View>
      <Text style={[
  styles.sectionLabel,
  isWide && styles.sectionLabelWide,
]}>Título</Text>

      <TextInput
        style={[
  styles.input,
  isWide && styles.inputWide,
]}
        placeholder="Nome do produto"
        value={title}
        onChangeText={setTitle}
      />
    </View>
  );

  const descriptionField = (
    <View>
      <Text style={[
  styles.sectionLabel,
  isWide && styles.sectionLabelWide,
]}>Descrição</Text>

      <TextInput
        style={[
  styles.input,
  styles.textArea,
  isWide && styles.inputWide,
  isWide && styles.textAreaWide,
]}
        placeholder="Escreva uma descrição do produto"
        value={description}
        onChangeText={setDescription}
        multiline
        textAlignVertical="top"
      />
    </View>
  );

  const priceField = (
    <View>
      <Text style={[
  styles.sectionLabel,
  isWide && styles.sectionLabelWide,
]}>
        Preço{" "}
        <Text style={styles.optionalText}>(opcional)</Text>
      </Text>

      <TextInput
        style={[
  styles.input,
  isWide && styles.inputWide,
]}
        placeholder="Ex.: R$ 99,90"
        value={priceText}
        onChangeText={setPriceText}
      />
    </View>
  );

  const buttonTextField = (
    <View>
      <Text style={[
  styles.sectionLabel,
  isWide && styles.sectionLabelWide,
]}>
        Texto do botão
      </Text>

      <TextInput
        style={[
  styles.input,
  isWide && styles.inputWide,
]}
        placeholder="Ex.: Comprar agora"
        value={buttonText}
        onChangeText={setButtonText}
      />
    </View>
  );

  const buttonLinkField = (
    <View>
      <Text style={[
  styles.sectionLabel,
  isWide && styles.sectionLabelWide,
]}>
        Link do botão
      </Text>

      <TextInput
        style={[
  styles.input,
  isWide && styles.inputWide,
]}
        placeholder="https://..."
        value={buttonLink}
        onChangeText={setButtonLink}
        keyboardType="url"
        autoCapitalize="none"
        autoCorrect={false}
      />
    </View>
  );

  /* =========================================================
     CAPA
  ========================================================= */

  const coverSection = (
    <View style={styles.block}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionLabelNoMargin}>
          Capa
        </Text>
      </View>

      <TouchableOpacity
        activeOpacity={0.9}
        onPress={pickCover}
        style={styles.coverFrame}
      >
        {coverImage ? (
          <View style={styles.coverWrapper}>
            <Image
              source={{ uri: coverImage }}
              style={styles.coverImage}
              resizeMode="cover"
            />

            <TouchableOpacity
              style={styles.removeCoverButton}
              onPress={removeCover}
            >
              <MaterialCommunityIcons
                name="close"
                size={16}
                color="#fff"
              />
            </TouchableOpacity>

            <View style={styles.changeCoverIndicator}>
              <MaterialCommunityIcons
                name="crop"
                size={15}
                color="#fff"
              />

              <Text style={styles.changeCoverText}>
                Alterar / recortar
              </Text>
            </View>
          </View>
        ) : (
          <View style={styles.coverPlaceholder}>
            <MaterialCommunityIcons
              name="image-plus"
              size={32}
              color="#777"
            />

            <Text style={styles.coverText}>
              Selecionar capa
            </Text>

            <Text style={styles.coverHint}>
              Recorte quadrado (1:1)
            </Text>
          </View>
        )}
      </TouchableOpacity>
    </View>
  );

  /* =========================================================
     GRUPO 2: DISPONIBILIDADE
  ========================================================= */

  const availabilitySection = (
  <View style={isWide ? styles.growBlock : styles.block}>
    <Text style={styles.sectionLabel}>
      Disponibilidade
    </Text>

    <VisibilityField
      value={visibilityPeriod}
      onChange={setVisibilityPeriod}
      style={isWide ? { flexGrow: 1, minHeight: 0 } : undefined}
    />
  </View>
);

  /* =========================================================
     GRUPO 2: PUBLICIDADE
  ========================================================= */

  const publicitySection = (
  <View style={isWide ? styles.growBlock : styles.block}>
    <Text style={styles.sectionLabel}>
      Publicidade
    </Text>

    <PostVisibility
      value={postVisibility}
      onChange={setPostVisibility}
      style={isWide ? { flexGrow: 1, minHeight: 0 } : undefined}
    />
  </View>
);

  /* =========================================================
     AÇÕES
  ========================================================= */

  const actions = (
    <View style={styles.actions}>
      <View style={styles.bottomButtons}>
        <TouchableOpacity
          style={styles.cancelButton}
          onPress={isEdit ? handleCancelEdit : handleClearAll}
          disabled={isSaving}
        >
          <Text style={styles.cancelText}>
            {isEdit ? "Cancelar" : "Limpar tudo"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.saveButton,
            isSaving && { opacity: 0.6 },
          ]}
          onPress={saveCatalogItem}
          disabled={isSaving}
        >
          {isSaving ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.saveText}>
              {isEdit ? "Salvar alterações" : "Salvar produto"}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );

  /* =========================================================
     CROPPER
  ========================================================= */

  const cropper = (
    <CoverCropper
      visible={!!pendingCover}
      uri={pendingCover}
      aspectRatio={1}
      onCancel={() => setPendingCover(null)}
      onConfirm={confirmCoverCrop}
    />
  );

  /* =========================================================
     LAYOUT PARA TELAS GRANDES

     GRUPO 1 | CAPA | GRUPO 2
  ========================================================= */

  if (isWide) {
  return (
    <View style={styles.screen}>
      <View style={styles.wideContent}>
        <View style={styles.wideRow}>

          {/* GRUPO 1 */}

          <View style={[styles.wideCol, styles.formColumn]}>
            {typeField}
            {titleField}
            {descriptionField}
            {priceField}
            {buttonTextField}
            {buttonLinkField}
          </View>

          {/* CAPA */}

          <View
            style={[
              styles.coverColumn,
              { width: wideCoverSize },
            ]}
          >
            {coverSection}
          </View>

          {/* GRUPO 2 */}

          <View style={[styles.wideCol, styles.sideColumn]}>
            {availabilitySection}
            {publicitySection}
          </View>

        </View>

        {/* AÇÕES */}

        {actions}
      </View>

      {cropper}
    </View>
  );
}

  /* =========================================================
     LAYOUT PARA TELAS MENORES

     TIPO
     TÍTULO
     DESCRIÇÃO
     CAPA
     PREÇO
     TEXTO DO BOTÃO
     LINK DO BOTÃO
     DISPONIBILIDADE
     PUBLICIDADE
  ========================================================= */

  return (
    <View style={styles.screen}>
      <ResponsiveScreen
        left={
          <View style={styles.narrowContent}>
            {typeField}
            {titleField}
            {descriptionField}
            {coverSection}
            {priceField}
            {buttonTextField}
            {buttonLinkField}
            {availabilitySection}
            {publicitySection}
            {actions}
          </View>
        }
      />

      {cropper}
    </View>
  );
}

/* =========================================================
   ESTILOS
========================================================= */

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#fff",
  },

  flex: {
    flex: 1,
  },

  /* LAYOUT */

  narrowContent: {
    padding: 6,
    paddingBottom: 24,
  },

wideContent: {
  flex: 1,
  padding: 16,
  paddingBottom: 12,
},

wideRow: {
  flex: 1,
  minHeight: 0,
  flexDirection: "row",
  alignItems: "stretch",
  gap: 20,
},

wideCol: {
  minWidth: 0,
},

formColumn: {
  flex: 1.15,
  minWidth: 220,
},

coverColumn: {
  flexShrink: 0,
  alignItems: "stretch",
  justifyContent: "center",
},

sideColumn: {
  flex: 1,
  minWidth: 220,
  minHeight: 0,
},

growBlock: {
  flex: 1,
  minHeight: 0,
  marginBottom: 10,
},

  /* CAMPOS */

  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    padding: 12,
    marginBottom: 14,
    backgroundColor: "#fff",
  },

  textArea: {
    minHeight: 100,
  },

  sectionLabel: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 8,
  },

  sectionLabelNoMargin: {
    fontSize: 14,
    fontWeight: "600",
  },

  optionalText: {
    color: "#999",
    fontWeight: "400",
    fontSize: 12,
  },

  block: {
    marginBottom: 14,
  },

  sectionHeader: {
    minHeight: 24,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },

  /* CAPA */

  coverFrame: {
    width: "100%",
    aspectRatio: 1,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "#efefef",
  },

  coverWrapper: {
    flex: 1,
    position: "relative",
  },

  coverImage: {
    width: "100%",
    height: "100%",
    borderRadius: 12,
  },

  coverPlaceholder: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#efefef",
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "#ccc",
    borderRadius: 12,
  },

  coverText: {
    marginTop: 8,
    color: "#666",
    fontSize: 14,
    fontWeight: "600",
  },

  coverHint: {
    marginTop: 4,
    color: "#999",
    fontSize: 12,
  },

  removeCoverButton: {
    position: "absolute",
    top: 10,
    right: 10,
    backgroundColor: "#d9534f",
    width: 30,
    height: 30,
    borderRadius: 15,
    justifyContent: "center",
    alignItems: "center",
  },

  changeCoverIndicator: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    backgroundColor: "rgba(0,0,0,0.45)",
  },

  changeCoverText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
  },

  /* AÇÕES */

  actions: {
    marginTop: 8,
    marginBottom: 8,
  },

  bottomButtons: {
    flexDirection: "row",
    gap: 12,
  },

  cancelButton: {
    flex: 1,
    height: 52,
    borderRadius: 12,
    backgroundColor: "#f1f1f1",
    justifyContent: "center",
    alignItems: "center",
  },

  cancelText: {
    fontWeight: "bold",
    color: "#333",
  },

  saveButton: {
    flex: 1,
    height: 52,
    borderRadius: 12,
    backgroundColor: "#111",
    justifyContent: "center",
    alignItems: "center",
  },

  saveText: {
    color: "#fff",
    fontWeight: "bold",
  },

  inputWide: {
  padding: 9,
  marginBottom: 8,
},

textAreaWide: {
  minHeight: 76,
},

sectionLabelWide: {
  fontSize: 13,
  marginBottom: 5,
},
});