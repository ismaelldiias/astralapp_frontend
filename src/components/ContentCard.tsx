import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";

export type ContentType = "ARTIGO" | "VÍDEO";

export type ContentCardData = {
  id: string;
  title: string;
  subtitle?: string;
  type: ContentType;
  imageUrl?: string | null;
  seen: boolean;
};

type Props = {
  content: ContentCardData;
  onPress?: (id: string) => void;
  onSeenChange?: (id: string, seen: boolean) => void;
  width?: number;
};

export default function ContentCard({
  content,
  onPress,
  onSeenChange,
  width = 220,
}: Props) {
  const [imageError, setImageError] = useState(false);

  const isVideo = content.type === "VÍDEO";

  const openContent = () => {
    onPress?.(content.id);
  };

  const toggleSeen = (event: any) => {
    // Impede que o clique no olho abra o post
    event.stopPropagation();

    const newSeen = !content.seen;

    onSeenChange?.(content.id, newSeen);
  };

  const iconName = isVideo
    ? "play-circle-outline"
    : "file-document-outline";

  return (
    <TouchableOpacity
      style={[styles.card, { width }]}
      activeOpacity={0.85}
      onPress={openContent}
    >
      {/* IMAGEM */}

      <View style={styles.imageContainer}>
        {content.imageUrl && !imageError ? (
          <Image
            source={{ uri: content.imageUrl }}
            style={styles.image}
            resizeMode="cover"
            onError={() => setImageError(true)}
          />
        ) : (
          <MaterialCommunityIcons
            name={iconName}
            size={38}
            color="#888"
          />
        )}

        {/* INDICADOR DE VISTO */}

        <TouchableOpacity
          style={styles.seenButton}
          activeOpacity={0.7}
          onPress={toggleSeen}
          hitSlop={8}
        >
          <MaterialCommunityIcons
            name={content.seen ? "eye" : "eye-outline"}
            size={19}
            color={content.seen ? "#7B3FE4" : "#999"}
          />
        </TouchableOpacity>
      </View>

      {/* INFORMAÇÕES */}

      <View style={styles.info}>
        <View style={styles.titleRow}>
          <MaterialCommunityIcons
            name={iconName}
            size={18}
            color="#666"
          />

          <Text
            style={styles.title}
            numberOfLines={2}
          >
            {content.title}
          </Text>
        </View>

        {!!content.subtitle && (
          <Text
            style={styles.subtitle}
            numberOfLines={2}
          >
            {content.subtitle}
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 12,
    backgroundColor: "#f5f5f5",
    overflow: "hidden",
  },

  imageContainer: {
    height: 100,
    backgroundColor: "#e9e9e9",
    justifyContent: "center",
    alignItems: "center",
  },

  image: {
    width: "100%",
    height: "100%",
  },

  seenButton: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 30,
    height: 30,
    borderRadius: 15,
    justifyContent: "center",
    alignItems: "center",
  },

  info: {
    padding: 12,
  },

  titleRow: {
    flexDirection: "row",
    alignItems: "flex-start",
  },

  title: {
    flex: 1,
    marginLeft: 7,
    fontSize: 14,
    lineHeight: 19,
    fontWeight: "600",
    color: "#333",
  },

  subtitle: {
    marginTop: 5,
    fontSize: 11,
    lineHeight: 15,
    color: "#888",
  },
});
