
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  Image,
  Modal,
  StyleSheet,
  TouchableOpacity,
  PanResponder,
  ActivityIndicator,
  useWindowDimensions,
  Platform,
} from "react-native";

import * as ImageManipulator from "expo-image-manipulator";
import { SaveFormat } from "expo-image-manipulator";

type Props = {
  visible: boolean;
  uri: string | null;

  // Proporção largura / altura.
  // Padrão: 700:160 (artigos).
  aspectRatio?: number;

  onCancel: () => void;
  onConfirm: (croppedUri: string) => void;
};

// Proporção original dos artigos.
const DEFAULT_ASPECT = 700 / 160;

const MAX_OUTPUT_WIDTH = 1400;

const clamp = (v: number, min: number, max: number) =>
  Math.min(Math.max(v, min), max);

type CropRect = {
  originX: number;
  originY: number;
  width: number;
  height: number;
};

/**
 * Corta a imagem de verdade.
 *
 * Web: canvas.
 * Nativo: expo-image-manipulator.
 *
 * A proporção final acompanha a área selecionada.
 */
async function cropImage(
  uri: string,
  rect: CropRect,
  maxWidth: number
): Promise<string> {
  const outW = Math.min(rect.width, maxWidth);
  const outH = Math.round(
    (outW * rect.height) / rect.width
  );

  if (Platform.OS === "web") {
    const doc = (globalThis as any).document;

    const img: any = await new Promise((resolve, reject) => {
      const el = doc.createElement("img");

      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = uri;
    });

    const canvas = doc.createElement("canvas");

    canvas.width = outW;
    canvas.height = outH;

    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error("Não foi possível criar o canvas.");
    }

    context.drawImage(
      img,
      rect.originX,
      rect.originY,
      rect.width,
      rect.height,
      0,
      0,
      outW,
      outH
    );

    const blob: Blob = await new Promise((resolve, reject) =>
      canvas.toBlob(
        (b: Blob | null) =>
          b
            ? resolve(b)
            : reject(new Error("toBlob falhou")),
        "image/jpeg",
        0.85
      )
    );

    return URL.createObjectURL(blob);
  }

  const M: any = ImageManipulator;

  // Versões recentes do expo-image-manipulator.
  if (typeof M.manipulate === "function") {
    let ctx = M.manipulate(uri).crop(rect);

    if (rect.width > maxWidth) {
      ctx = ctx.resize({ width: maxWidth });
    }

    const rendered = await ctx.renderAsync();

    const res = await rendered.saveAsync({
      format: SaveFormat.JPEG,
      compress: 0.85,
    });

    return res.uri;
  }

  // Compatibilidade com versões antigas.
  const actions: any[] = [{ crop: rect }];

  if (rect.width > maxWidth) {
    actions.push({
      resize: { width: maxWidth },
    });
  }

  const res = await M.manipulateAsync(uri, actions, {
    compress: 0.85,
    format: SaveFormat.JPEG,
  });

  return res.uri;
}

export default function CoverCropper({
  visible,
  uri,
  aspectRatio = DEFAULT_ASPECT,
  onCancel,
  onConfirm,
}: Props) {
  const { width: winW } = useWindowDimensions();

  // Proteção contra proporções inválidas.
  const safeAspect =
    Number.isFinite(aspectRatio) && aspectRatio > 0
      ? aspectRatio
      : DEFAULT_ASPECT;

  // Largura e altura dinâmicas.
  const frameW = Math.min(winW - 32, 700);

  const frameH = Math.max(
    1,
    Math.round(frameW / safeAspect)
  );

  const [natural, setNatural] = useState<{
    w: number;
    h: number;
  } | null>(null);

  const [offset, setOffset] = useState({
    x: 0,
    y: 0,
  });

  const [saving, setSaving] = useState(false);

  /* =====================================================
     CARREGAR DIMENSÕES DA IMAGEM
  ===================================================== */

  useEffect(() => {
    if (!visible || !uri) return;

    setNatural(null);

    Image.getSize(
      uri,
      (w, h) => setNatural({ w, h }),
      (e) =>
        console.error(
          "Erro ao ler tamanho da imagem:",
          e
        )
    );
  }, [visible, uri]);

  /* =====================================================
     DIMENSÕES DA IMAGEM NA MOLDURA
  ===================================================== */

  // A imagem sempre cobre toda a área de recorte.
  const scale = natural
    ? Math.max(
        frameW / natural.w,
        frameH / natural.h
      )
    : 1;

  const dispW = natural ? natural.w * scale : frameW;
  const dispH = natural ? natural.h * scale : frameH;

  const minX = Math.min(frameW - dispW, 0);
  const minY = Math.min(frameH - dispH, 0);

  /* =====================================================
     CENTRALIZAR IMAGEM
  ===================================================== */

  const offsetRef = useRef({
    x: 0,
    y: 0,
  });

  const startRef = useRef({
    x: 0,
    y: 0,
  });

  const boundsRef = useRef({
    minX: 0,
    minY: 0,
  });

  useEffect(() => {
    if (!natural) return;

    const initialOffset = {
      x: minX / 2,
      y: minY / 2,
    };

    setOffset(initialOffset);
    offsetRef.current = initialOffset;
  }, [natural, frameW, frameH]);

  boundsRef.current = {
    minX,
    minY,
  };

  /* =====================================================
     ARRASTAR IMAGEM
  ===================================================== */

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,

        onMoveShouldSetPanResponder: () => true,

        onPanResponderGrant: () => {
          startRef.current = {
            ...offsetRef.current,
          };
        },

        onPanResponderMove: (_, g) => {
          const x = clamp(
            startRef.current.x + g.dx,
            boundsRef.current.minX,
            0
          );

          const y = clamp(
            startRef.current.y + g.dy,
            boundsRef.current.minY,
            0
          );

          const nextOffset = { x, y };

          offsetRef.current = nextOffset;
          setOffset(nextOffset);
        },
      }),
    []
  );

  /* =====================================================
     CONFIRMAR RECORTE REAL
  ===================================================== */

  const handleConfirm = async () => {
    if (!uri || !natural || saving) return;

    try {
      setSaving(true);

      // Converter coordenadas visuais para pixels originais.
      const originX = clamp(
        Math.round(-offset.x / scale),
        0,
        natural.w - 1
      );

      const originY = clamp(
        Math.round(-offset.y / scale),
        0,
        natural.h - 1
      );

      const width = Math.min(
        Math.round(frameW / scale),
        natural.w - originX
      );

      const height = Math.min(
        Math.round(frameH / scale),
        natural.h - originY
      );

      const croppedUri = await cropImage(
        uri,
        {
          originX,
          originY,
          width,
          height,
        },
        MAX_OUTPUT_WIDTH
      );

      onConfirm(croppedUri);
    } catch (error) {
      console.error(
        "Erro ao cortar capa:",
        error
      );
    } finally {
      setSaving(false);
    }
  };

  /* =====================================================
     INTERFACE
  ===================================================== */

  const webStyle: any =
    Platform.OS === "web"
      ? {
          cursor: "grab",
          touchAction: "none",
        }
      : null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.title}>
            Ajustar capa
          </Text>

          <Text style={styles.hint}>
            Arraste a imagem para escolher o enquadramento
          </Text>

          {/* ÁREA DE RECORTE DINÂMICA */}

          <View
            style={[
              styles.frame,
              {
                width: frameW,
                height: frameH,
              },
              webStyle,
            ]}
            {...pan.panHandlers}
          >
            {natural && uri ? (
              <Image
                source={{ uri }}
                style={{
                  position: "absolute",
                  width: dispW,
                  height: dispH,
                  left: offset.x,
                  top: offset.y,
                }}
                resizeMode="cover"
              />
            ) : (
              <ActivityIndicator
                style={StyleSheet.absoluteFill}
                color="#fff"
              />
            )}
          </View>

          {/* AÇÕES */}

          <View style={styles.actions}>
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={onCancel}
              disabled={saving}
            >
              <Text style={styles.cancelText}>
                Cancelar
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.confirmBtn,
                (!natural || saving) && {
                  opacity: 0.6,
                },
              ]}
              onPress={handleConfirm}
              disabled={!natural || saving}
            >
              {saving ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.confirmText}>
                  Usar esta capa
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

/* =========================================================
   ESTILOS
========================================================= */

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center",
    alignItems: "center",
    padding: 16,
  },

  card: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 16,
    alignItems: "center",
  },

  title: {
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 4,
  },

  hint: {
    fontSize: 13,
    color: "#666",
    marginBottom: 12,
    textAlign: "center",
  },

  frame: {
    overflow: "hidden",
    borderRadius: 12,
    backgroundColor: "#111",
  },

  actions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 14,
    alignSelf: "stretch",
  },

  cancelBtn: {
    flex: 1,
    height: 46,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#000",
    justifyContent: "center",
    alignItems: "center",
  },

  cancelText: {
    fontWeight: "600",
  },

  confirmBtn: {
    flex: 1,
    height: 46,
    borderRadius: 10,
    backgroundColor: "#000",
    justifyContent: "center",
    alignItems: "center",
  },

  confirmText: {
    color: "#fff",
    fontWeight: "600",
  },
});
