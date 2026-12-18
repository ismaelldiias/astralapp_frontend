import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from "react-native";

import { MaterialIcons } from "@expo/vector-icons";

import { useResponsive } from "../utils/responsive";
import {
  getPostsStatistics,
  type PostsFilter,
  type PostsStatisticsResult,
  type PostStatistic,
} from "../services/statisticsService";
import { getApiStatisticsErrorMessage } from "../utils/apiErrorMessage";

/* =========================================================
   HELPERS
========================================================= */

const formatNumber = (value: number) =>
  String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ".");

/* =========================================================
   CARD DE FILTRO
========================================================= */

type FilterCardProps = {
  title: string;
  value: string;
  active: boolean;
  onPress: () => void;
  fontSize: (size: number) => number;
};

const FilterCard = ({
  title,
  value,
  active,
  onPress,
  fontSize,
}: FilterCardProps) => {
  const [cardWidth, setCardWidth] = useState(0);

  const getNumberFontSize = () => {
    const baseSize = fontSize(24);

    if (!cardWidth) {
      return baseSize;
    }

    const availableWidth = cardWidth - 20;
    const estimatedTextWidth = String(value).length * baseSize * 0.58;

    if (estimatedTextWidth <= availableWidth) {
      return baseSize;
    }

    const calculatedSize = availableWidth / (String(value).length * 0.58);

    return Math.max(14, Math.min(baseSize, calculatedSize));
  };

  return (
    <TouchableOpacity
      style={[styles.filterCard, active && styles.filterCardActive]}
      onPress={onPress}
      activeOpacity={0.8}
      onLayout={(event) => {
        setCardWidth(event.nativeEvent.layout.width);
      }}
    >
      <View style={styles.filterTitleContainer}>
        <Text
          style={[
            styles.filterTitle,
            { fontSize: fontSize(13) },
            active && styles.filterTitleActive,
          ]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
        >
          {title}
        </Text>
      </View>

      <Text
        style={[
          styles.filterValue,
          { fontSize: getNumberFontSize() },
          active && styles.filterValueActive,
        ]}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.55}
      >
        {value}
      </Text>
    </TouchableOpacity>
  );
};

/* =========================================================
   TIPO DO POST
========================================================= */

type PostTypeProps = {
  type: PostStatistic["type"];
  fontSize: (size: number) => number;
};

const PostType = ({ type, fontSize }: PostTypeProps) => {
  const isVideo = type === "video";

  return (
    <View style={styles.typeContainer}>
      <MaterialIcons
        name={isVideo ? "play-circle-outline" : "article"}
        size={fontSize(17)}
        color={isVideo ? "#6E46AE" : "#555"}
      />

      <Text
        style={[
          styles.typeText,
          { fontSize: fontSize(13) },
          isVideo && styles.videoTypeText,
        ]}
        numberOfLines={1}
      >
        {isVideo ? "Vídeo" : "Artigo"}
      </Text>
    </View>
  );
};

/* =========================================================
   LISTA DE POSTS
========================================================= */

type PostListProps = {
  data: PostStatistic[];
  fontSize: (size: number) => number;
};

const PostList = ({ data, fontSize }: PostListProps) => {
  return (
    <View style={styles.listContainer}>
      {/* CABEÇALHO DA TABELA */}

      <View style={styles.tableHeader}>
        <View style={styles.titleColumn}>
          <Text style={[styles.tableHeaderText, { fontSize: fontSize(12) }]}>
            Título
          </Text>
        </View>

        <View style={styles.typeColumn}>
          <Text style={[styles.tableHeaderText, { fontSize: fontSize(12) }]}>
            Tipo
          </Text>
        </View>

        <View style={styles.viewsColumn}>
          <Text style={[styles.tableHeaderText, { fontSize: fontSize(12) }]}>
            Vistos
          </Text>
        </View>
      </View>

      {/* POSTS */}

      {data.length === 0 && (
        <View style={styles.emptyBox}>
          <MaterialIcons name="inbox" size={28} color="#BBB" />
          <Text style={styles.emptyText}>Nenhum post encontrado.</Text>
        </View>
      )}

      {data.map((item, index) => (
        <View
          key={item.id}
          style={[
            styles.postRow,
            index === data.length - 1 && styles.lastPostRow,
          ]}
        >
          {/* TÍTULO */}

          <View style={styles.titleColumn}>
            <View style={styles.positionContainer}>
              <Text style={[styles.position, { fontSize: fontSize(12) }]}>
                {index + 1}
              </Text>

              <Text
                style={[styles.postTitle, { fontSize: fontSize(13.5) }]}
                numberOfLines={2}
                ellipsizeMode="tail"
              >
                {item.title}
              </Text>
            </View>
          </View>

          {/* TIPO */}

          <View style={styles.typeColumn}>
            <PostType type={item.type} fontSize={fontSize} />
          </View>

          {/* VIEWS */}

          <View style={styles.viewsColumn}>
            <Text style={[styles.viewsValue, { fontSize: fontSize(14) }]}>
              {formatNumber(item.views)}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
};

/* =========================================================
   TELA
========================================================= */

export default function StatisticsPostScreen() {
  const { fontSize } = useResponsive();

  const [activeFilter, setActiveFilter] = useState<PostsFilter>("total");
  const [data, setData] = useState<PostsStatisticsResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // descarta respostas antigas quando o filtro muda rápido
  const requestId = useRef(0);

  const load = useCallback(async (filter: PostsFilter) => {
    const id = ++requestId.current;

    setLoading(true);
    setErrorMessage(null);

    const result = await getPostsStatistics(filter);

    if (id !== requestId.current) {
      return;
    }

    if (result.success) {
      setData(result.data);
    } else {
      setErrorMessage(getApiStatisticsErrorMessage(result));
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    load(activeFilter);
  }, [activeFilter, load]);

  const counts = data?.counts;

  const filterCards: { key: PostsFilter; title: string; value?: number }[] = [
    { key: "total", title: "Total", value: counts?.total },
    { key: "artigos", title: "Artigos", value: counts?.artigos },
    { key: "videos", title: "Vídeos", value: counts?.videos },
    { key: "novos", title: "Novos (7d)", value: counts?.novos },
  ];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
    >
      {/* FILTROS */}

      <View style={styles.filtersContainer}>
        {filterCards.map((card) => (
          <FilterCard
            key={card.key}
            title={card.title}
            value={card.value === undefined ? "—" : formatNumber(card.value)}
            active={activeFilter === card.key}
            onPress={() => setActiveFilter(card.key)}
            fontSize={fontSize}
          />
        ))}
      </View>

      {/* POSTS MAIS VISTOS */}

      <View style={styles.mainCard}>
        <View style={styles.mainCardHeader}>
          <Text style={[styles.mainCardTitle, { fontSize: fontSize(18) }]}>
            Posts mais vistos
          </Text>

          <Text style={[styles.mainCardSubtitle, { fontSize: fontSize(12) }]}>
            Top 10 posts por número de visualizações
          </Text>
        </View>

        {errorMessage ? (
          <View style={styles.stateBox}>
            <MaterialIcons name="error-outline" size={28} color="#B3261E" />

            <Text style={styles.stateText}>{errorMessage}</Text>

            <TouchableOpacity
              style={styles.retryButton}
              onPress={() => load(activeFilter)}
              activeOpacity={0.8}
            >
              <Text style={styles.retryText}>Tentar novamente</Text>
            </TouchableOpacity>
          </View>
        ) : loading && !data ? (
          <View style={styles.stateBox}>
            <ActivityIndicator color="#6E46AE" />
          </View>
        ) : (
          <View style={loading && styles.listLoading}>
            <PostList data={data?.posts ?? []} fontSize={fontSize} />

            {loading && (
              <View style={styles.loadingOverlay} pointerEvents="none">
                <ActivityIndicator color="#6E46AE" />
              </View>
            )}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

/* =========================================================
   ESTILOS
========================================================= */

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F7F7F8",
  },

  contentContainer: {
    paddingTop: 18,
    paddingBottom: 40,
  },

  /* FILTROS */

  filtersContainer: {
    flexDirection: "row",
    marginHorizontal: 10,
    marginBottom: 18,
    gap: 7,
  },

  filterCard: {
    flex: 1,
    minWidth: 0,
    minHeight: 100,
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    paddingHorizontal: 8,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: "#E8E8EA",
    alignItems: "center",
    justifyContent: "center",
  },

  filterCardActive: {
    backgroundColor: "#6E46AE",
    borderColor: "#6E46AE",
    shadowColor: "#6E46AE",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },

  filterTitleContainer: {
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    minHeight: 30,
  },

  filterTitle: {
    fontWeight: "500",
    color: "#666",
    textAlign: "center",
    includeFontPadding: false,
  },

  filterTitleActive: {
    color: "#E9DFFF",
  },

  filterValue: {
    marginTop: 7,
    fontWeight: "700",
    color: "#171717",
    textAlign: "center",
    includeFontPadding: false,
    flexShrink: 1,
  },

  filterValueActive: {
    color: "#FFFFFF",
  },

  /* CARD PRINCIPAL */

  mainCard: {
    backgroundColor: "#FFFFFF",
    marginHorizontal: 10,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E8E8EA",
    overflow: "hidden",
  },

  mainCardHeader: {
    paddingHorizontal: 16,
    paddingTop: 17,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#EEEEF0",
  },

  mainCardTitle: {
    fontWeight: "700",
    color: "#1B1B1B",
  },

  mainCardSubtitle: {
    marginTop: 4,
    color: "#888",
  },

  /* ESTADOS */

  stateBox: {
    paddingVertical: 36,
    paddingHorizontal: 20,
    alignItems: "center",
    gap: 12,
  },

  stateText: {
    color: "#555",
    fontSize: 14,
    textAlign: "center",
  },

  retryButton: {
    minHeight: 40,
    paddingHorizontal: 18,
    borderRadius: 10,
    backgroundColor: "#6E46AE",
    alignItems: "center",
    justifyContent: "center",
  },

  retryText: {
    color: "#FFF",
    fontWeight: "600",
    fontSize: 13,
  },

  listLoading: {
    opacity: 0.55,
  },

  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
  },

  emptyBox: {
    paddingVertical: 32,
    alignItems: "center",
    gap: 8,
  },

  emptyText: {
    color: "#999",
    fontSize: 14,
  },

  /* LISTA / TABELA */

  listContainer: {
    paddingHorizontal: 16,
  },

  tableHeader: {
    minHeight: 40,
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#E9E9EB",
  },

  tableHeaderText: {
    color: "#888",
    fontWeight: "600",
    textTransform: "uppercase",
    includeFontPadding: false,
  },

  postRow: {
    minHeight: 64,
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F2",
    paddingVertical: 8,
  },

  lastPostRow: {
    borderBottomWidth: 0,
  },

  /* COLUNAS */

  titleColumn: {
    flex: 1,
    minWidth: 0,
    paddingRight: 8,
  },

  typeColumn: {
    width: 76,
    alignItems: "flex-start",
  },

  viewsColumn: {
    width: 52,
    alignItems: "flex-end",
  },

  /* TÍTULO */

  positionContainer: {
    flexDirection: "row",
    alignItems: "center",
    minWidth: 0,
  },

  position: {
    width: 20,
    color: "#A0A0A4",
    fontWeight: "600",
    includeFontPadding: false,
  },

  postTitle: {
    flex: 1,
    color: "#333",
    fontWeight: "500",
    lineHeight: 19,
  },

  /* TIPO */

  typeContainer: {
    flexDirection: "row",
    alignItems: "center",
    maxWidth: "100%",
  },

  typeText: {
    marginLeft: 4,
    color: "#555",
    fontWeight: "500",
    includeFontPadding: false,
  },

  videoTypeText: {
    color: "#6E46AE",
  },

  /* VIEWS */

  viewsValue: {
    color: "#202020",
    fontWeight: "700",
    includeFontPadding: false,
    textAlign: "right",
  },
});
