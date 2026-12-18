import { Platform } from "react-native";
import type * as ImagePicker from "expo-image-picker";
import { apiFetch } from "./apiFetch";
import { executeApiRequest, ApiResponse } from "../utils/apiWrapper";

/* Limites (espelham o backend) */
export const ALLOWED_IMAGE_MIMES = ["image/jpeg", "image/png", "image/webp"];
export const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5 MB por imagem
export const MAX_ATTACHMENTS = 8; // 8 anexos + capa = 9 x 5 MB = 45 MB < 50 MB da requisição

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
const EXT_TO_MIME: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

export type LocalImage = { uri: string };

export type UploadImageResult = {
  filename: string;
  success: boolean;
  url?: string;
  public_id?: string;
  error?: string;
};

export type UploadImagesResponse = ApiResponse<{ images: UploadImageResult[] }>;

/** Validação feita ao escolher a imagem, antes de qualquer upload. */
export const validatePickedImage = (
  asset: ImagePicker.ImagePickerAsset
): string | null => {
  const mime = asset.mimeType?.toLowerCase();
  if (mime && !ALLOWED_IMAGE_MIMES.includes(mime)) {
    return "Apenas imagens JPG, PNG ou WebP são permitidas.";
  }
  if (asset.fileSize && asset.fileSize > MAX_IMAGE_SIZE) {
    return "A imagem não pode ter mais de 5 MB.";
  }
  return null;
};

/** Monta o arquivo no formato que o FormData espera em cada plataforma. */
const appendImage = async (form: FormData, uri: string, index: number) => {
  if (Platform.OS === "web") {
    // na web o uri é blob:/data:, então precisamos do Blob real
    const blob = await (await fetch(uri)).blob();
    const mime = ALLOWED_IMAGE_MIMES.includes(blob.type) ? blob.type : "image/jpeg";
    form.append("images", blob, `image-${index}.${MIME_TO_EXT[mime]}`);
    return;
  }

  const rawExt = uri.split("?")[0].split(".").pop()?.toLowerCase() ?? "";
  const ext = EXT_TO_MIME[rawExt] ? rawExt : "jpg";
  form.append("images", {
    uri,
    name: `image-${index}.${ext}`,
    type: EXT_TO_MIME[ext],
  } as any);
};

export const uploadImages = async (
  images: LocalImage[]
): Promise<UploadImagesResponse> => {
  const form = new FormData();

  try {
    for (let i = 0; i < images.length; i++) {
      await appendImage(form, images[i].uri, i);
    }
  } catch {
    return { success: false, error: "unknown" };
  }

  return executeApiRequest<{ images: UploadImageResult[] }>(
    (signal) =>
      apiFetch("/storage/images", {
        method: "POST",
        body: form, // NÃO setar Content-Type: o fetch coloca o boundary sozinho
        signal,
      }),
    { timeoutMs: 60_000 } // upload é mais lento que o padrão de 10s
  );
};

export const deleteImages = async (publicIds: string[]) =>
  executeApiRequest<any>((signal) =>
    apiFetch("/storage/images", {
      method: "DELETE",
      body: JSON.stringify({ public_ids: publicIds }),
      signal,
    })
  );