import React, { useCallback, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  StatusBar,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";

import CourseCard, { CourseCardData } from "../components/CourseCard";
import { useResponsive } from "../utils/responsive";
import { showErrorToast } from "../utils/toast";
import { getApiCourseErrorMessage } from "../utils/apiErrorMessage";
import { getCourses, CourseSummary } from "../services/courseService";
import { useTheme } from "../contexts/ThemeContext";
// --------------------------------------------------
// TIPOS
// --------------------------------------------------

export type Course = CourseCardData & {
  enrolled: boolean; // curso adicionado pelo usuário
  canAdd: boolean; // público ou usuário pertence a um dos grupos
  isPrivate: boolean;
};

type LoadMode = "initial" | "refresh" | "silent";

const mapCourse = (course: CourseSummary): Course => ({
  id: course._id,
  title: course.title,
  imageUrl: course.thumbnail,
  progress: course.progress,
  postsCount: course.posts_count,
  enrolled: course.is_added,
  canAdd: course.can_add,
  isPrivate: course.is_private,
});

// --------------------------------------------------
// COMPONENTE PRINCIPAL
// --------------------------------------------------

export default function CoursesScreen({ navigation }: any) {
  const { theme, isDark } = useTheme();
  const styles = createStyles(theme);
  const [search, setSearch] = useState("");
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);

  const hasLoadedRef = useRef(false);

  const { width, height, fontSize } = useResponsive();

  // --------------------------------------------------
  // RESPONSIVE
  // --------------------------------------------------

  const horizontalPadding = Math.min(
    Math.max(width * 0.045, 16),
    28
  );

  const contentWidth = width - horizontalPadding * 2;

  const horizontalCardWidth = Math.min(contentWidth * 0.76, 340);

  const cardGap = Math.min(Math.max(width * 0.035, 12), 18);

  // --------------------------------------------------
  // CARREGAR CURSOS
  // --------------------------------------------------

  const loadCourses = useCallback(async (mode: LoadMode) => {
    if (mode === "initial") setLoading(true);
    if (mode === "refresh") setRefreshing(true);

    const result = await getCourses();

    if (result.success) {
      setCourses(result.data.courses.map(mapCourse));
      setLoadFailed(false);
      hasLoadedRef.current = true;
    } else {
      if (!hasLoadedRef.current) setLoadFailed(true);

      // recarga silenciosa (ao voltar para a tela) não incomoda com toast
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

  // Recarrega ao focar a tela: o progresso muda depois que o usuário
  // visualiza posts e quando ele adiciona/remove cursos.
  useFocusEffect(
    useCallback(() => {
      loadCourses(hasLoadedRef.current ? "silent" : "initial");
    }, [loadCourses])
  );

  // --------------------------------------------------
  // PESQUISA
  // --------------------------------------------------

  const filteredCourses = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    if (!normalizedSearch) {
      return courses;
    }

    return courses.filter((course) =>
      course.title.toLowerCase().includes(normalizedSearch)
    );
  }, [courses, search]);

  // --------------------------------------------------
  // CURSOS EM ANDAMENTO (somente cursos adicionados, com algum progresso)
  // --------------------------------------------------

  const continueCourses = useMemo(() => {
    return filteredCourses.filter(
      (course) =>
        course.enrolled && course.progress > 0 && course.progress < 100
    );
  }, [filteredCourses]);

  // --------------------------------------------------
  // MEUS CURSOS (adicionados, públicos ou privados)
  // --------------------------------------------------

  const myCourses = useMemo(() => {
    return filteredCourses.filter((course) => course.enrolled);
  }, [filteredCourses]);

  // --------------------------------------------------
  // NAVEGAÇÃO
  // --------------------------------------------------

  const handleCoursePress = (id: string) => {
    const course = courses.find((item) => item.id === id);

    if (!course) return;

    navigation.navigate("CursosDetailsScreen", {
      courseId: course.id,
      course,
    });
  };

  // --------------------------------------------------
  // CARD
  // --------------------------------------------------

  const renderCourseCard = ({ item }: { item: Course }) => {
    return (
      <CourseCard
        course={item}
        onPress={handleCoursePress}
        width={horizontalCardWidth}
      />
    );
  };

  const renderCoursesRow = (data: Course[]) => (
    <FlatList
      horizontal
      data={data}
      keyExtractor={(item) => item.id}
      renderItem={renderCourseCard}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={[
        styles.horizontalList,
        {
          paddingHorizontal: horizontalPadding,
          gap: cardGap,
        },
      ]}
    />
  );

  // --------------------------------------------------
  // HEADER DE SEÇÃO
  // --------------------------------------------------

  const SectionHeader = ({
    title,
    count,
  }: {
    title: string;
    count?: number;
  }) => {
    return (
      <View
        style={[
          styles.sectionHeader,
          {
            marginHorizontal: horizontalPadding,
          },
        ]}
      >
        <Text
          style={[
            styles.sectionTitle,
            {
              fontSize: fontSize(20),
            },
          ]}
        >
          {title}
        </Text>

        {typeof count === "number" && (
          <Text
            style={[
              styles.sectionCount,
              {
                fontSize: fontSize(12),
              },
            ]}
          >
            {count}
          </Text>
        )}
      </View>
    );
  };

  // --------------------------------------------------
  // ESTADOS VAZIOS
  // --------------------------------------------------

  const emptyPadding = Math.min(height * 0.05, 50);

  const renderEmptyAllCourses = () => {
    // Pesquisa sem resultado
    if (search.trim()) {
      return (
        <View
          style={[
            styles.emptyContainer,
            { paddingVertical: emptyPadding },
          ]}
        >
          <MaterialCommunityIcons
            name="magnify-close"
            size={fontSize(42)}
            color={theme.colors.textSecondary}
          />

          <Text
            style={[styles.emptyTitle, { fontSize: fontSize(16) }]}
          >
            Nenhum curso encontrado
          </Text>

          <Text
            style={[
              styles.emptyDescription,
              { fontSize: fontSize(12) },
            ]}
          >
            Tente pesquisar por outro termo.
          </Text>

          <TouchableOpacity
            style={styles.clearSearchButton}
            onPress={() => setSearch("")}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.clearSearchButtonText,
                { fontSize: fontSize(12) },
              ]}
            >
              Limpar pesquisa
            </Text>
          </TouchableOpacity>
        </View>
      );
    }

    // Nenhum curso cadastrado
    return (
      <View
        style={[
          styles.emptyContainer,
          { paddingVertical: emptyPadding },
        ]}
      >
        <MaterialCommunityIcons
          name="school-outline"
          size={fontSize(42)}
          color={theme.colors.textSecondary}
        />

        <Text style={[styles.emptyTitle, { fontSize: fontSize(16) }]}>
          Nenhum curso disponível
        </Text>

        <Text
          style={[
            styles.emptyDescription,
            { fontSize: fontSize(12) },
          ]}
        >
          Os cursos publicados aparecerão aqui.
        </Text>
      </View>
    );
  };

  // --------------------------------------------------
  // CONTEÚDO (carregando / erro / seções)
  // --------------------------------------------------

  const renderContent = () => {
    if (loading) {
      return (
        <View
          style={[
            styles.emptyContainer,
            { paddingVertical: emptyPadding },
          ]}
        >
          <ActivityIndicator size="large" color={theme.colors.primary} />
        </View>
      );
    }

    if (loadFailed && courses.length === 0) {
      return (
        <View
          style={[
            styles.emptyContainer,
            { paddingVertical: emptyPadding },
          ]}
        >
          <MaterialCommunityIcons
            name="wifi-off"
            size={fontSize(42)}
            color={theme.colors.textSecondary}
          />

          <Text style={[styles.emptyTitle, { fontSize: fontSize(16) }]}>
            Não foi possível carregar
          </Text>

          <Text
            style={[
              styles.emptyDescription,
              { fontSize: fontSize(12) },
            ]}
          >
            Verifique sua conexão e tente novamente.
          </Text>

          <TouchableOpacity
            style={styles.clearSearchButton}
            onPress={() => loadCourses("initial")}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.clearSearchButtonText,
                { fontSize: fontSize(12) },
              ]}
            >
              Tentar novamente
            </Text>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <View>
        {/* ===========================================
            CONTINUE APRENDENDO
        =========================================== */}

        {continueCourses.length > 0 && (
          <View style={styles.sectionBlock}>
            <SectionHeader title="Continue aprendendo" />

            {renderCoursesRow(continueCourses)}
          </View>
        )}

        {/* ===========================================
            MEUS CURSOS
        =========================================== */}

        <View style={styles.sectionBlock}>
          <SectionHeader title="Meus cursos" />

          {myCourses.length > 0 ? (
            renderCoursesRow(myCourses)
          ) : (
            <View
              style={[
                styles.emptyMyCourses,
                { marginHorizontal: horizontalPadding },
              ]}
            >
              <MaterialCommunityIcons
                name="school-outline"
                size={fontSize(36)}
                color={theme.colors.textSecondary}
              />

              <Text
                style={[
                  styles.emptyMyCoursesTitle,
                  { fontSize: fontSize(16) },
                ]}
              >
                {search.trim()
                  ? "Nenhum dos seus cursos corresponde à pesquisa"
                  : "Você ainda não adicionou nenhum curso"}
              </Text>

              <Text
                style={[
                  styles.emptyMyCoursesDescription,
                  { fontSize: fontSize(12) },
                ]}
              >
                Explore os cursos disponíveis e comece sua jornada
                de aprendizado.
              </Text>
            </View>
          )}
        </View>

        {/* ===========================================
            TODOS OS CURSOS
        =========================================== */}

        <View style={styles.sectionBlock}>
          <SectionHeader
            title="Todos os cursos"
            count={filteredCourses.length}
          />

          {filteredCourses.length > 0
            ? renderCoursesRow(filteredCourses)
            : renderEmptyAllCourses()}
        </View>
      </View>
    );
  };

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <SafeAreaView style={styles.safeArea}>
  <StatusBar
    barStyle={isDark ? "light-content" : "dark-content"}
    backgroundColor={theme.colors.background}
  />

      <View style={styles.container}>
        {/* =================================================
            SEARCH
        ================================================= */}

        <View
          style={[
            styles.searchContainer,
            {
              marginHorizontal: horizontalPadding,

              minHeight: Math.min(Math.max(width * 0.13, 48), 58),

              borderRadius: Math.min(Math.max(width * 0.035, 12), 18),
            },
          ]}
        >
          <MaterialCommunityIcons
            name="magnify"
            size={fontSize(21)}
            color={theme.colors.textSecondary}
          />

          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Pesquisar cursos..."
            placeholderTextColor={theme.colors.textSecondary}
            style={[styles.searchInput, { fontSize: fontSize(14) }]}
            returnKeyType="search"
            autoCorrect={false}
            autoCapitalize="none"
          />

          {search.length > 0 && (
            <TouchableOpacity
              onPress={() => setSearch("")}
              style={styles.clearButton}
              activeOpacity={0.7}
            >
              <MaterialCommunityIcons
                name="close"
                size={fontSize(20)}
                color={theme.colors.textSecondary}
              />
            </TouchableOpacity>
          )}
        </View>

        {/* =================================================
            CONTENT
        ================================================= */}

        <FlatList
          data={[]}
          keyExtractor={() => "empty"}
          renderItem={null}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadCourses("refresh")}
              colors={[theme.colors.primary]}
              tintColor={theme.colors.primary}
            />
          }
          contentContainerStyle={[
            styles.listContent,
            {
              paddingBottom: Math.max(height * 0.04, 24),
            },
          ]}
          ListHeaderComponent={renderContent()}
        />
      </View>
    </SafeAreaView>
  );
}

// --------------------------------------------------
// ESTILOS
// --------------------------------------------------

// --------------------------------------------------
// ESTILOS
// --------------------------------------------------

const createStyles = (theme: any) =>
  StyleSheet.create({

    safeArea: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },

    container: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },

    // --------------------------------------------------
    // LISTA
    // --------------------------------------------------

    listContent: {
      paddingTop: 18,
    },

    // --------------------------------------------------
    // SEARCH
    // --------------------------------------------------

    searchContainer: {
      flexDirection: "row",
      alignItems: "center",

      backgroundColor: theme.colors.surface,

      paddingHorizontal: 14,

      marginTop: 10,
      marginBottom: 6,
    },

    searchInput: {
      flex: 1,

      color: theme.colors.text,

      paddingVertical: 0,
      paddingHorizontal: 10,

      includeFontPadding: false,
    },

    clearButton: {
      width: 38,
      height: 38,

      alignItems: "center",
      justifyContent: "center",
    },

    // --------------------------------------------------
    // SEÇÕES
    // --------------------------------------------------

    sectionBlock: {
      marginBottom: 28,
    },

    sectionHeader: {
      marginBottom: 12,

      flexDirection: "row",
      alignItems: "baseline",
    },

    sectionTitle: {
      color: theme.colors.text,
      fontWeight: "700",
    },

    sectionCount: {
      color: theme.colors.textSecondary,
      marginLeft: 8,
    },

    horizontalList: {
      paddingRight: 4,
    },

    // --------------------------------------------------
    // EMPTY MY COURSES
    // --------------------------------------------------

    emptyMyCourses: {
      backgroundColor: theme.colors.surface,

      borderRadius: 18,

      paddingHorizontal: 24,
      paddingVertical: 28,

      alignItems: "center",
    },

    emptyMyCoursesTitle: {
      color: theme.colors.text,

      fontWeight: "700",

      textAlign: "center",

      marginTop: 12,
    },

    emptyMyCoursesDescription: {
      color: theme.colors.textSecondary,

      lineHeight: 18,

      textAlign: "center",

      marginTop: 8,
    },

    // --------------------------------------------------
    // EMPTY SEARCH
    // --------------------------------------------------

    emptyContainer: {
      alignItems: "center",
      paddingHorizontal: 40,
    },

    emptyTitle: {
      color: theme.colors.text,

      fontWeight: "600",

      textAlign: "center",

      marginTop: 14,
    },

    emptyDescription: {
      color: theme.colors.textSecondary,

      lineHeight: 18,

      textAlign: "center",

      marginTop: 6,
    },

    clearSearchButton: {
      backgroundColor: theme.colors.primary,

      paddingHorizontal: 16,
      paddingVertical: 10,

      borderRadius: 10,

      marginTop: 16,
    },

    clearSearchButtonText: {
      color: "#FFFFFF",
      fontWeight: "600",
    },

  });
