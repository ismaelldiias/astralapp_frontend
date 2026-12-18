import React from "react";

import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";

export interface Curso {
  id: string;
  title: string;
  description: string;
  postIds?: string[];
}

interface CursoCardProps {
  curso: Curso;
  onPress: () => void;
  onLongPress?: () => void;
}

export default function CursoCard({
  curso,
  onPress,
  onLongPress,
}: CursoCardProps) {
  const postCount = curso.postIds?.length ?? 0;

  return (
    <Pressable
      style={styles.card}
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={500}
    >
      {/* ÍCONE DO CURSO */}
      <View style={styles.iconContainer}>
        <MaterialCommunityIcons
          name="playlist-play"
          size={28}
          color="#000"
        />
      </View>

      {/* TÍTULO + QUANTIDADE DE POSTS */}
      <View style={styles.cardContent}>
        <Text
          style={styles.courseTitle}
          numberOfLines={1}
          ellipsizeMode="tail"
        >
          {curso.title}
        </Text>

        <View style={styles.postCountContainer}>
          

          <Text style={styles.postCount}>
            {postCount} {postCount === 1 ? "post" : "posts"}
          </Text>
        </View>
      </View>

      {/* SETA */}
      <View style={styles.arrowContainer}>
        <Ionicons
          name="chevron-forward"
          size={20}
          color="#B5B5B5"
        />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "white",
    borderRadius: 11,
    minHeight: 62,
    paddingVertical: 7,
    paddingHorizontal: 10,
    marginBottom: 6,
    flexDirection: "row",
    alignItems: "center",
    overflow: "hidden",
    elevation: 1,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },

  iconContainer: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },

  cardContent: {
    flex: 1,
    minWidth: 0,
    justifyContent: "center",
  },

  courseTitle: {
    flexShrink: 1,
    fontSize: 14,
    lineHeight: 18,
    fontWeight: "700",
    color: "#252525",
  },

  postCountContainer: {
  flexDirection: "row",
  alignItems: "center",
  alignSelf: "flex-start",
  backgroundColor: "#F0ECFF",
  borderRadius: 8,
  paddingHorizontal: 7,
  paddingVertical: 2,
  marginTop: 4,
},

postCount: {
  fontSize: 10,
  lineHeight: 14,
  color: "#6C5CE7",
  fontWeight: "500",
},

  arrowContainer: {
    width: 24,
    marginLeft: 5,
    alignItems: "center",
    justifyContent: "center",
  },
});