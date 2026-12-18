import React, { useState } from "react";
import {
  View,
  Text,
  Image,
  Modal,
  Pressable,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
} from "react-native";
import { useRoute, useNavigation } from "@react-navigation/native";
import RenderHTML from "react-native-render-html";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import YoutubeVideo from "../components/YouTubeVideo";
import { useTheme } from "../contexts/ThemeContext";

type Attachment = {
  url: string;
};

type PreviewParams = {
  title: string;
  type: "ARTIGO" | "YOUTUBE_VIDEO";
  html?: string;
  coverImage?: string | null;
  attachments?: Attachment[];
  youtubeUrl?: string;
  subtitle?: string;
  isPreview?: boolean;
};


function getYoutubeVideoId(value?: string): string {
  if (!value || typeof value !== "string") {
    return "";
  }

  const input = value.trim();

  if (!input) return "";

  // Aceita ID direto
  if (/^[a-zA-Z0-9_-]{11}$/.test(input)) {
    return input;
  }

  try {
    const url = new URL(
      input.startsWith("http") ? input : `https://${input}`
    );

    const hostname = url.hostname.replace(/^www\./, "");

    // youtu.be/ID
    if (hostname === "youtu.be") {
      return url.pathname.split("/").filter(Boolean)[0] ?? "";
    }

    // youtube.com e youtube-nocookie.com
    if (
      hostname === "youtube.com" ||
      hostname === "m.youtube.com" ||
      hostname === "youtube-nocookie.com"
    ) {
      const queryId = url.searchParams.get("v");

      if (queryId) return queryId;

      const segments = url.pathname.split("/").filter(Boolean);

      if (["embed", "shorts", "live"].includes(segments[0])) {
        return segments[1] ?? "";
      }
    }
  } catch {
    return "";
  }

  return "";
}


export default function PreviewPostScreen() {

  const { theme, isDark } = useTheme();

  const styles = createStyles(theme);

  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { width } = useWindowDimensions();

  const {
    title = "",
    type = "ARTIGO",
    html = "",
    coverImage = null,
    attachments = [],
    youtubeUrl = "",
    subtitle = "",
    isPreview = true,
  } = (route.params ?? {}) as PreviewParams;

  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  // =====================================================
  // RESPONSIVE
  // =====================================================

  const contentWidth = Math.max(width - 32, 0);

  const playerHeight = contentWidth * (9 / 16);

  // =====================================================
  // VIDEO SCREEN
  // =====================================================

  if (type === "YOUTUBE_VIDEO") {
    return (
      <View style={styles.screen}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.videoContent}
          showsVerticalScrollIndicator={false}
        >
          {youtubeUrl ? (
            <View style={styles.videoContainer}>
              <YoutubeVideo
                videoId={getYoutubeVideoId(youtubeUrl)}
                width={contentWidth}
                height={playerHeight}
              />
            </View>
          ) : (
            <View style={styles.videoError}>
              <MaterialCommunityIcons
                name="video-off-outline"
                size={42}
                color={theme.colors.textSecondary}
              />

              <Text style={styles.videoErrorText}>
                Vídeo não disponível.
              </Text>
            </View>
          )}

          {/* {!!title && (
            <Text style={styles.videoTitle}>
              {title}
            </Text>
          )} */}

          {!!subtitle && (
            <View style={styles.subtitleContainer}>
              <Text style={styles.subtitle}>
                {subtitle}
              </Text>
            </View>
          )}

          <View style={styles.bottomSpace} />
        </ScrollView>
      </View>
    );
  }

  // =====================================================
  // ARTICLE SCREEN
  // =====================================================

  return (
    <View style={styles.screen}>
      

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Capa */}
        {coverImage ? (
          <Image
            source={{ uri: coverImage }}
            style={styles.cover}
            resizeMode="cover"
          />
        ) : null}

        {/* Título */}
        {/* {!!title.trim() && (
          <Text style={styles.title}>{title}</Text>
        )} */}

        {/* Conteúdo HTML */}
        {/* Conteúdo HTML formatado */}
<View style={styles.htmlContainer}>
  {html.trim() !== "" ? (
    <RenderHTML
      contentWidth={contentWidth}
      source={{ html }}
      tagsStyles={{
  body: {
    color: theme.colors.text,
    fontSize: 16,
    lineHeight: 26,
  },
  p: {
    marginTop: 0,
    marginBottom: 12,
  },
  h1: {
    fontSize: 28,
    fontWeight: "700",
    marginTop: 12,
    marginBottom: 12,
    color: theme.colors.text,
  },
  h2: {
    fontSize: 24,
    fontWeight: "700",
    marginTop: 10,
    marginBottom: 10,
    color: theme.colors.text,
  },
  h3: {
    fontSize: 20,
    fontWeight: "700",
    marginTop: 8,
    marginBottom: 8,
    color: theme.colors.text,
  },
  li: {
    marginBottom: 5,
    color: theme.colors.text,
  },
  blockquote: {
    borderLeftWidth: 3,
    borderLeftColor: theme.colors.border,
    paddingLeft: 12,
    color: theme.colors.textSecondary,
  },
}}
    />
  ) : (
    <Text style={styles.emptyContent}>
      Nenhum conteúdo informado.
    </Text>
  )}
</View>

        {/* Anexos */}
        {attachments.length > 0 && (
          <View style={styles.attachmentsSection}>
            <Text style={styles.attachmentsTitle}>Anexos</Text>

            <View style={styles.attachmentsGrid}>
              {attachments.map((item, index) => (
                <TouchableOpacity
                  key={`${item.url}-${index}`}
                  onPress={() => setSelectedImage(item.url)}
                  activeOpacity={0.8}
                  style={styles.attachmentButton}
                >
                  <Image
                    source={{ uri: item.url }}
                    style={styles.attachmentImage}
                    resizeMode="cover"
                  />

                  <View style={styles.zoomIcon}>
                    <MaterialCommunityIcons
                      name="magnify-plus-outline"
                      size={20}
                      color="#fff"
                    />
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        <View style={styles.bottomSpace} />
      </ScrollView>

      {/* Modal para ampliar anexo */}
      <Modal
        visible={selectedImage !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedImage(null)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setSelectedImage(null)}
        >
          <TouchableOpacity
            style={styles.closeModalButton}
            onPress={() => setSelectedImage(null)}
            accessibilityLabel="Fechar imagem"
          >
            <MaterialCommunityIcons
              name="close"
              size={28}
              color="#fff"
            />
          </TouchableOpacity>

          {selectedImage ? (
            <Image
              source={{ uri: selectedImage }}
              style={styles.fullImage}
              resizeMode="contain"
            />
          ) : null}
        </Pressable>
      </Modal>
    </View>
  );
}

const createStyles = (theme: any) =>
  StyleSheet.create({

    screen: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },

    header: {
      minHeight: 56,
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 16,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: theme.colors.border,
      backgroundColor: theme.colors.card,
    },

    backButton: {
      width: 40,
      height: 40,
      justifyContent: "center",
      alignItems: "flex-start",
    },

    headerTitle: {
      flex: 1,
      fontSize: 17,
      fontWeight: "600",
      color: theme.colors.text,
      textAlign: "center",
    },

    headerSpacer: {
      width: 40,
    },

    scroll: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },

    content: {
      padding: 16,
      paddingBottom: 24,
    },

    cover: {
      width: "100%",
      aspectRatio: 700 / 160,
      borderRadius: 12,
      marginBottom: 20,
      backgroundColor: theme.colors.surface,
    },

    title: {
      fontSize: 28,
      lineHeight: 36,
      fontWeight: "700",
      color: theme.colors.text,
      marginBottom: 20,
    },

    htmlContainer: {
      width: "100%",
      marginBottom: 20,
    },

    attachmentsSection: {
      marginTop: 12,
    },

    attachmentsTitle: {
      fontSize: 18,
      fontWeight: "700",
      color: theme.colors.text,
      marginBottom: 12,
    },

    attachmentsGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 10,
    },

    attachmentButton: {
      width: 100,
      height: 100,
      borderRadius: 10,
      overflow: "hidden",
      backgroundColor: theme.colors.surface,
    },

    attachmentImage: {
      width: "100%",
      height: "100%",
    },

    zoomIcon: {
      position: "absolute",
      right: 5,
      bottom: 5,
      width: 28,
      height: 28,
      borderRadius: 14,
      backgroundColor: "rgba(0,0,0,0.6)",
      alignItems: "center",
      justifyContent: "center",
    },

    bottomSpace: {
      height: 20,
    },

    modalBackdrop: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.92)",
      alignItems: "center",
      justifyContent: "center",
      padding: 20,
    },

    closeModalButton: {
      position: "absolute",
      top: 40,
      right: 20,
      zIndex: 2,
      padding: 8,
    },

    fullImage: {
      width: "100%",
      height: "80%",
    },

    emptyContent: {
      color: theme.colors.textSecondary,
      fontSize: 14,
      fontStyle: "italic",
    },

    // VIDEO

    videoContent: {
      paddingHorizontal: 16,
      paddingTop: 12,
      paddingBottom: 24,
      backgroundColor: theme.colors.background,
    },

    videoContainer: {
      width: "100%",
      backgroundColor: "#000",
      borderRadius: 12,
      overflow: "hidden",
    },

    videoTitle: {
      fontSize: 22,
      fontWeight: "700",
      color: theme.colors.text,
      marginTop: 18,
    },

    subtitleContainer: {
      width: "100%",
      marginTop: 12,
    },

    subtitle: {
      color: theme.colors.textSecondary,
      fontSize: 15,
      lineHeight: 24,
    },

    videoError: {
      width: "100%",
      minHeight: 200,
      borderRadius: 12,
      backgroundColor: theme.colors.surface,
      alignItems: "center",
      justifyContent: "center",
    },

    videoErrorText: {
      color: theme.colors.textSecondary,
      fontSize: 14,
      marginTop: 10,
    },

  });