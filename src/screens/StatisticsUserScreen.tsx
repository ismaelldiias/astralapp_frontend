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
  getUsersStatistics,
  type UsersFilter,
  type UsersStatisticsResult,
  type PositionStatistics,
} from "../services/statisticsService";
import { getApiStatisticsErrorMessage } from "../utils/apiErrorMessage";
import {
  POSITION_LABELS,
  SIGN_LABELS,
  getSignById,
} from "../utils/astroCodes";
import { FALLBACK_COLOR, SIGN_COLORS } from "../utils/statisticsTheme";

/* =========================================================
   HELPERS
========================================================= */

const formatNumber = (value: number) =>
  String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ".");

const formatPercent = (value: number) =>
  `${value.toFixed(value >= 10 ? 0 : 1).replace(".", ",")}%`;

type SignShare = {
  signKey: string;
  label: string;
  color: string;
  count: number;
  percent: number;
};

type PositionSummary = {
  position: string;
  label: string;
  total: number;
  shares: SignShare[]; // ordenados do mais frequente ao menos
};

/**
 * O backend devolve apenas ocorrências; a porcentagem é calculada aqui:
 * ocorrências do signo / soma das ocorrências de todos os signos
 * daquele posicionamento.
 */
function summarizePosition(item: PositionStatistics): PositionSummary {
  const total = item.signs.reduce((sum, s) => sum + s.count, 0);

  const shares = item.signs
    .map((s): SignShare => {
      const signKey = getSignById(s.sign) ?? "";

      return {
        signKey,
        label: SIGN_LABELS[signKey] ?? s.sign,
        color: SIGN_COLORS[signKey] ?? FALLBACK_COLOR,
        count: s.count,
        percent: total > 0 ? (s.count / total) * 100 : 0,
      };
    })
    .sort((a, b) => b.count - a.count);

  return {
    position: item.position,
    label: POSITION_LABELS[item.position] ?? item.position,
    total,
    shares,
  };
}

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
   LISTA DE POSICIONAMENTOS
========================================================= */

type PredominantListProps = {
  data: PositionSummary[];
  fontSize: (size: number) => number;
};

const PredominantSignList = ({ data, fontSize }: PredominantListProps) => {
  const [expanded, setExpanded] = useState<string | null>(null);

  return (
    <View style={styles.listContainer}>
      {data.map((item, index) => {
        const top = item.shares[0];
        const hasData = item.total > 0 && !!top;
        const isOpen = expanded === item.position;
        const isLast = index === data.length - 1;

        return (
          <View
            key={item.position}
            style={[styles.rowWrapper, isLast && styles.lastPlanetRow]}
          >
            <TouchableOpacity
              style={styles.planetRow}
              activeOpacity={0.7}
              disabled={!hasData}
              onPress={() => setExpanded(isOpen ? null : item.position)}
            >
              {/* POSICIONAMENTO */}

              <View style={styles.planetContainer}>
                <Text
                  style={[styles.planetLabel, { fontSize: fontSize(14) }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                >
                  {item.label}
                </Text>
              </View>

              {/* SIGNO PREDOMINANTE */}

              <View style={styles.signContainer}>
                {hasData ? (
                  <>
                    <View
                      style={[
                        styles.signColor,
                        { backgroundColor: top.color },
                      ]}
                    />

                    <Text
                      style={[styles.signLabel, { fontSize: fontSize(14) }]}
                      numberOfLines={1}
                    >
                      {top.label}
                    </Text>
                  </>
                ) : (
                  <Text
                    style={[styles.signLabelMuted, { fontSize: fontSize(14) }]}
                  >
                    Sem dados
                  </Text>
                )}
              </View>

              {/* PORCENTAGEM */}

              <Text
                style={[styles.percentValue, { fontSize: fontSize(14) }]}
                numberOfLines={1}
              >
                {hasData ? formatPercent(top.percent) : "—"}
              </Text>

              <MaterialIcons
                name={isOpen ? "expand-less" : "expand-more"}
                size={20}
                color={hasData ? "#999" : "#DDD"}
              />
            </TouchableOpacity>

            {/* DISTRIBUIÇÃO ENTRE OS 12 SIGNOS */}

            {isOpen && (
              <View style={styles.distribution}>
                {item.shares.map((share) => (
                  <View key={share.signKey} style={styles.distributionRow}>
                    <View
                      style={[
                        styles.signColor,
                        { backgroundColor: share.color },
                      ]}
                    />

                    <Text
                      style={[
                        styles.distributionLabel,
                        { fontSize: fontSize(12.5) },
                      ]}
                      numberOfLines={1}
                    >
                      {share.label}
                    </Text>

                    <View style={styles.distributionTrack}>
                      <View
                        style={[
                          styles.distributionFill,
                          {
                            width: `${share.percent}%`,
                            backgroundColor: share.color,
                          },
                        ]}
                      />
                    </View>

                    <Text
                      style={[
                        styles.distributionValue,
                        { fontSize: fontSize(12.5) },
                      ]}
                    >
                      {formatPercent(share.percent)}
                    </Text>
                  </View>
                ))}

                <Text
                  style={[styles.distributionFooter, { fontSize: fontSize(11) }]}
                >
                  {formatNumber(item.total)} mapas com este posicionamento
                </Text>
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
};

/* =========================================================
   TELA
========================================================= */

export default function StatisticsUserScreen() {
  const { fontSize } = useResponsive();

  const [activeFilter, setActiveFilter] = useState<UsersFilter>("total");
  const [data, setData] = useState<UsersStatisticsResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // descarta respostas antigas quando o filtro muda rápido
  const requestId = useRef(0);

  const load = useCallback(async (filter: UsersFilter) => {
    const id = ++requestId.current;

    setLoading(true);
    setErrorMessage(null);

    const result = await getUsersStatistics(filter);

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

  const summaries = data ? data.positions.map(summarizePosition) : [];

  const filterCards: { key: UsersFilter; title: string; value?: number }[] = [
    { key: "total", title: "Total", value: counts?.total },
    { key: "ativos", title: "Ativos", value: counts?.ativos },
    { key: "inativos", title: "Inativos", value: counts?.inativos },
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

      {/* SIGNO PREDOMINANTE */}

      <View style={styles.mainCard}>
        <View style={styles.mainCardHeader}>
          <Text style={[styles.mainCardTitle, { fontSize: fontSize(18) }]}>
            Signo predominante por posicionamento
          </Text>

          <Text style={[styles.mainCardSubtitle, { fontSize: fontSize(12) }]}>
            {data
              ? `Maior frequência entre ${formatNumber(
                  data.charts_count
                )} mapas • toque para ver todos os signos`
              : "Maior frequência entre os usuários"}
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
            <PredominantSignList data={summaries} fontSize={fontSize} />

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

  /* LISTA */

  listContainer: {
    paddingHorizontal: 16,
  },

  rowWrapper: {
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F2",
  },

  lastPlanetRow: {
    borderBottomWidth: 0,
  },

  planetRow: {
    minHeight: 49,
    flexDirection: "row",
    alignItems: "center",
  },

  planetContainer: {
    width: 105,
  },

  planetLabel: {
    fontWeight: "600",
    color: "#262626",
  },

  signContainer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    minWidth: 0,
  },

  signColor: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 9,
  },

  signLabel: {
    color: "#4B4B4B",
    flexShrink: 1,
  },

  signLabelMuted: {
    color: "#AAA",
  },

  percentValue: {
    width: 48,
    textAlign: "right",
    fontWeight: "700",
    color: "#202020",
    includeFontPadding: false,
  },

  /* DISTRIBUIÇÃO */

  distribution: {
    paddingBottom: 14,
    paddingLeft: 4,
  },

  distributionRow: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 26,
  },

  distributionLabel: {
    width: 92,
    color: "#4B4B4B",
  },

  distributionTrack: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#F0F0F2",
    overflow: "hidden",
    marginHorizontal: 8,
  },

  distributionFill: {
    height: "100%",
    borderRadius: 3,
  },

  distributionValue: {
    width: 44,
    textAlign: "right",
    color: "#444",
    fontWeight: "600",
  },

  distributionFooter: {
    marginTop: 8,
    color: "#999",
  },
});
