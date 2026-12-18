import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";

export type CourseCardData = {
  id: string;
  title: string;
  imageUrl?: string | null;
  progress: number;
  postsCount: number;
};


type Props = {
  course: CourseCardData;
  onPress?: (id: string) => void;
  width?: number;
};


export default function CourseCard({
  course,
  onPress,
  width = 220,
}: Props) {
  const [imageError, setImageError] = React.useState(false);

  const courseProgress = Math.min(
    100,
    Math.max(0, course.progress),
  );

  const openCourse = () => {
    onPress?.(course.id);
  };

  return (
    <TouchableOpacity
      style={[styles.card, { width }]}
      activeOpacity={0.85}
      onPress={openCourse}
    >
      {/* =================================================
          IMAGEM
      ================================================= */}

      <View style={styles.imageContainer}>
        {course.imageUrl && !imageError ? (
          <Image
            source={{ uri: course.imageUrl }}
            style={styles.image}
            resizeMode="cover"
            onError={() => setImageError(true)}
          />
        ) : (
          <MaterialCommunityIcons
            name="playlist-play"
            size={42}
            color="#888"
          />
        )}
      </View>

      {/* =================================================
          INFORMAÇÕES
      ================================================= */}

      <View style={styles.info}>
        {/* ÍCONE + NOME */}

        <View style={styles.titleRow}>
          <MaterialCommunityIcons
            name="playlist-play"
            size={20}
            color="#666"
          />

          <Text
            style={styles.title}
            numberOfLines={2}
          >
            {course.title}
          </Text>
        </View>

        {/* PROGRESSO */}

        <View style={styles.progressRow}>
          <Text style={styles.postsCount}>
            {course.postsCount}{" "}
            {course.postsCount === 1 ? "post" : "posts"}
          </Text>

          <Text style={styles.progressText}>
            {courseProgress}%
          </Text>
        </View>

        <View style={styles.progressBackground}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${courseProgress}%`,
              },
            ]}
          />
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
  borderRadius: 12,
  backgroundColor: "#f5f5f5",
  overflow: "hidden",
  height: 180,
},


  imageContainer: {
  height: 100, // era 110
  backgroundColor: "#e9e9e9",
  justifyContent: "center",
  alignItems: "center",
},


  image: {
    width: "100%",
    height: "100%",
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

  progressRow: {
  flexDirection: "row",
  alignItems: "center",
  justifyContent: "space-between",

  marginTop: 5, // era 12
  marginBottom: 4, // era 6
},

  postsCount: {
    fontSize: 11,
    color: "#888",
  },

  progressText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#666",
  },

  progressBackground: {
  height: 4, // era 5
  width: "100%",
  borderRadius: 999,
  backgroundColor: "#dedede",
  overflow: "hidden",
},


  progressFill: {
    height: "100%",
    borderRadius: 999,
    backgroundColor: "#7B3FE4",
  },
});
