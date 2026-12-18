import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Modal,
  ActivityIndicator,
  useWindowDimensions,
} from "react-native";
import Svg, { Circle, G, Path } from "react-native-svg";

import { MaterialIcons } from "@expo/vector-icons";

import { searchStatistics } from "../services/statisticsService";
import { getApiStatisticsErrorMessage } from "../utils/apiErrorMessage";
import {
  ALL,
  QUERY_TYPES,
  buildEntries,
  createDefaultQuery,
  getAllLabel,
  getFieldLabel,
  getFieldOptions,
  getFieldsForQuery,
  getFixedParameterLabel,
  isQueryValid,
  selectionSummary,
  type FieldType,
  type Option,
  type QueryType,
  type StatisticsEntry,
  type StatisticsQuery,
} from "../utils/statisticsQuery";
import { OTHERS_COLOR, getStatisticColor } from "../utils/statisticsTheme";

/* ============================================================
   CONFIGURAÇÃO
============================================================ */

// A partir dessa largura o painel de busca divide a tela com o resultado.
// (Se o seu useResponsive já expõe `isWide`, troque a linha do isWide
// dentro da tela por: const { isWide } = useResponsive();)
const WIDE_BREAKPOINT = 900;

const TOP_LIMIT = 12;

/* ============================================================
   TIPOS
============================================================ */

type Row = StatisticsEntry & { count: number };

type Slice = {
  key: string;
  label: string;
  count: number;
  percent: number;
  color: string;
};

type SearchSnapshot = {
  queryKey: string;
  typeLabel: string;
  summary: string[];
  totalCharts: number;
  rows: Row[];
};

type ModalState = { kind: "query" } | { kind: "field"; field: FieldType };

/* ============================================================
   HELPERS
============================================================ */

const formatNumber = (value: number) =>
  String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ".");

const formatPercent = (value: number) =>
  `${value.toFixed(1).replace(".", ",")}%`;

/**
 * O backend devolve só ocorrências. Aqui ordenamos, pegamos o top 12 e
 * calculamos a porcentagem sobre o total de ocorrências do conjunto pesquisado
 * (ex.: Conjunção Sol–Júpiter 34%, Sol–Lua 20%...).
 */
function buildSlices(rows: Row[]): { slices: Slice[]; total: number } {
  const positive = rows
    .filter((row) => row.count > 0)
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));

  const total = positive.reduce((sum, row) => sum + row.count, 0);
  const percentOf = (count: number) => (total > 0 ? (count / total) * 100 : 0);

  const slices: Slice[] = positive.slice(0, TOP_LIMIT).map((row) => ({
    key: row.code,
    label: row.label,
    count: row.count,
    percent: percentOf(row.count),
    color: getStatisticColor(row.colorKind, row.colorKey),
  }));

  const rest = positive.slice(TOP_LIMIT);

  if (rest.length > 0) {
    const restCount = rest.reduce((sum, row) => sum + row.count, 0);

    slices.push({
      key: "__others__",
      label: `Outros (${rest.length})`,
      count: restCount,
      percent: percentOf(restCount),
      color: OTHERS_COLOR,
    });
  }

  return { slices, total };
}

/* ============================================================
   MODAL DE SELEÇÃO (simples ou múltipla)
============================================================ */

type PickerModalProps = {
  title: string;
  items: Option[];
  selected: string[];
  multiple: boolean;
  onConfirm: (values: string[]) => void;
  onClose: () => void;
};

function PickerModal({
  title,
  items,
  selected,
  multiple,
  onConfirm,
  onClose,
}: PickerModalProps) {
  const allValues = items.map((item) => item.value);

  // rascunho: só é aplicado ao tocar em Confirmar (seleção múltipla)
  const [draft, setDraft] = useState<string[]>(
    selected.includes(ALL) ? [ALL, ...allValues] : selected
  );

  const listItems: Option[] = multiple
    ? [{ label: "Todos", value: ALL }, ...items]
    : items;

  function toggle(value: string) {
    if (!multiple) {
      onConfirm([value]);
      onClose();
      return;
    }

    if (value === ALL) {
      const allSelected = draft.includes(ALL);
      setDraft(allSelected ? [] : [ALL, ...allValues]);
      return;
    }

    const withoutAll = draft.filter((v) => v !== ALL);

    const next = withoutAll.includes(value)
      ? withoutAll.filter((v) => v !== value)
      : [...withoutAll, value];

    const everything =
      allValues.length > 0 && allValues.every((v) => next.includes(v));

    setDraft(everything ? [ALL, ...allValues] : next);
  }

  const canConfirm = draft.length > 0;

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalSheet}>
          <View style={styles.modalHeader}>
            <View>
              <Text style={styles.modalEyebrow}>SELECIONAR</Text>
              <Text style={styles.modalTitle}>{title}</Text>
            </View>

            <TouchableOpacity style={styles.closeButton} onPress={onClose}>
              <MaterialIcons name="close" size={22} color="#222" />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {listItems.map((item) => {
              const isSelected = multiple
                ? draft.includes(item.value)
                : selected.includes(item.value);

              return (
                <TouchableOpacity
                  key={item.value}
                  style={[
                    styles.modalOption,
                    isSelected && styles.modalOptionSelected,
                  ]}
                  onPress={() => toggle(item.value)}
                >
                  <Text
                    style={[
                      styles.modalOptionText,
                      isSelected && styles.modalOptionTextSelected,
                    ]}
                  >
                    {item.label}
                  </Text>

                  {multiple ? (
                    <MaterialIcons
                      name={isSelected ? "check-box" : "check-box-outline-blank"}
                      size={22}
                      color={isSelected ? "#fff" : "#999"}
                    />
                  ) : (
                    isSelected && (
                      <MaterialIcons name="check" size={20} color="#fff" />
                    )
                  )}
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {multiple && (
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelButton}
                onPress={onClose}
              >
                <Text style={styles.modalCancelText}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.modalConfirmButton,
                  !canConfirm && styles.modalConfirmDisabled,
                ]}
                disabled={!canConfirm}
                onPress={() => {
                  onConfirm(draft.includes(ALL) ? [ALL] : draft);
                  onClose();
                }}
              >
                <Text style={styles.modalConfirmText}>Confirmar</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

/* ============================================================
   CAMPOS
============================================================ */

function SelectField({
  label,
  value,
  onPress,
}: {
  label: string;
  value: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity style={styles.selectField} onPress={onPress}>
      <View style={{ flex: 1 }}>
        <Text style={styles.fieldLabel}>{label}</Text>
        <Text style={styles.fieldValue} numberOfLines={2}>
          {value}
        </Text>
      </View>

      <MaterialIcons name="keyboard-arrow-down" size={24} color="#555" />
    </TouchableOpacity>
  );
}

function FixedField({ label }: { label: string }) {
  return (
    <View style={styles.fixedField}>
      <View style={{ flex: 1 }}>
        <Text style={styles.fieldLabel}>{label}</Text>
        <Text style={styles.fieldValue}>Todos</Text>
      </View>

      <MaterialIcons name="lock-outline" size={19} color="#999" />
    </View>
  );
}

/* ============================================================
   PIZZA (react-native-svg)
============================================================ */

function PieChart({
  slices,
  selectedKey,
  onSelect,
}: {
  slices: Slice[];
  selectedKey: string | null;
  onSelect: (key: string) => void;
}) {
  const [width, setWidth] = useState(0);

  const size = Math.max(0, Math.min(width, 320));
  const center = size / 2;
  const radius = Math.max(0, center - 10);
  const total = slices.reduce((sum, slice) => sum + slice.count, 0);

  const point = (angle: number) => ({
    x: center + radius * Math.cos(angle),
    y: center + radius * Math.sin(angle),
  });

  let start = -Math.PI / 2;

  const paths = slices.map((slice) => {
    const fraction = total > 0 ? slice.count / total : 0;
    const sweep = fraction * Math.PI * 2;
    const from = start;
    const to = start + sweep;
    const middle = start + sweep / 2;

    start = to;

    const isSelected = slice.key === selectedKey;
    const dx = isSelected ? Math.cos(middle) * 7 : 0;
    const dy = isSelected ? Math.sin(middle) * 7 : 0;

    if (fraction >= 0.9999) {
      return (
        <G key={slice.key} transform={`translate(${dx}, ${dy})`}>
          <Circle
            cx={center}
            cy={center}
            r={radius}
            fill={slice.color}
            stroke="#fff"
            strokeWidth={2}
            onPress={() => onSelect(slice.key)}
          />
        </G>
      );
    }

    const a = point(from);
    const b = point(to);
    const largeArc = sweep > Math.PI ? 1 : 0;

    const d = `M ${center} ${center} L ${a.x} ${a.y} A ${radius} ${radius} 0 ${largeArc} 1 ${b.x} ${b.y} Z`;

    return (
      <G key={slice.key} transform={`translate(${dx}, ${dy})`}>
        <Path
          d={d}
          fill={slice.color}
          stroke="#fff"
          strokeWidth={2}
          strokeLinejoin="round"
          onPress={() => onSelect(slice.key)}
        />
      </G>
    );
  });

  return (
    <View
      style={styles.pieWrapper}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
    >
      {size > 0 && (
        <Svg width={size} height={size}>
          {paths}
        </Svg>
      )}
    </View>
  );
}

/* ============================================================
   RESULTADO
============================================================ */

function ResultsPanel({
  snapshot,
  loading,
  errorMessage,
  stale,
  onRetry,
}: {
  snapshot: SearchSnapshot | null;
  loading: boolean;
  errorMessage: string | null;
  stale: boolean;
  onRetry: () => void;
}) {
  // const [selectedKey, setSelectedKey] = useState<string | null>(null);

  // const { slices, total } = useMemo(
  //   () => (snapshot ? buildSlices(snapshot.rows) : { slices: [], total: 0 }),
  //   [snapshot]
  // );

  // // a cada nova busca a primeira fatia volta a ser a selecionada
  // useEffect(() => {
  //   setSelectedKey(slices[0]?.key ?? null);
  // }, [slices]);

  // const selected = slices.find((slice) => slice.key === selectedKey) ?? null;
  // const maxCount = slices.length ? Math.max(...slices.map((s) => s.count)) : 1;

const rows = useMemo(() => {
  if (!snapshot) return [];

  return snapshot.rows
    .filter((row) => row.count > 0)
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}, [snapshot]);

const total = rows.reduce((sum, row) => sum + row.count, 0);

const maxCount = rows.length
  ? Math.max(...rows.map((row) => row.count))
  : 1;


  return (
    <View>
      {/* <View style={styles.resultHeader}>
        <View>
          <Text style={styles.cardEyebrow}>RESULTADO</Text>
          <Text style={styles.resultTitle}>Top {TOP_LIMIT}</Text>
        </View>

        {loading && <ActivityIndicator color="#6E46AE" />}
      </View> */}

      <View style={styles.resultCard}>
        {errorMessage ? (
          <View style={styles.stateBox}>
            <MaterialIcons name="error-outline" size={30} color="#B3261E" />
            <Text style={styles.stateText}>{errorMessage}</Text>

            <TouchableOpacity
              style={styles.retryButton}
              onPress={onRetry}
              activeOpacity={0.8}
            >
              <Text style={styles.retryText}>Tentar novamente</Text>
            </TouchableOpacity>
          </View>
        ) : !snapshot ? (
          <View style={styles.stateBox}>
            {loading ? (
              <ActivityIndicator color="#6E46AE" />
            ) : (
              <>
                <MaterialIcons name="pie-chart" size={30} color="#BBB" />
                <Text style={styles.stateText}>
                  Escolha os parâmetros e toque em Pesquisar.
                </Text>
              </>
            )}
          </View>
        ) : (
          <View style={loading && styles.dimmed}>
            {/* RESUMO */}

            <View style={styles.resultSummary}>
              <Text style={styles.resultSummaryText}>{snapshot.typeLabel}</Text>

              <Text style={styles.resultSummarySubtext}>
                {[...snapshot.summary].join("  •  ")}
              </Text>

              <Text style={styles.resultSummarySubtext}>
                Base: {formatNumber(snapshot.totalCharts)} mapas ativos
              </Text>
            </View>

            {stale && (
              <View style={styles.staleNotice}>
                <MaterialIcons name="info-outline" size={16} color="#7A5A00" />
                <Text style={styles.staleNoticeText}>
                  Os parâmetros mudaram. Toque em Pesquisar para atualizar.
                </Text>
              </View>
            )}
            {rows.length === 0 ? (
              <View style={styles.stateBox}>
                <MaterialIcons name="bar-chart" size={30} color="#AAA" />
                <Text style={styles.stateText}>
                  Nenhum mapa ativo possui essas categorias.
                </Text>
              </View>
            ) : (
              <>
                <View style={styles.rankingContainer}>
                  {rows.map((row, index) => {
                    const color = getStatisticColor(row.colorKind, row.colorKey);

                    return (
                      <View key={row.code} style={styles.rankingRow}>
                        <Text style={styles.position}>
                          {index + 1}
                        </Text>

                        <View
  style={[
    styles.legendDot,
    { backgroundColor: color },
  ]}
/>
                        

                        <View style={styles.rankingBody}>
                          <Text style={styles.rankingName} numberOfLines={2}>
                            {row.label}
                          </Text>

                          <View style={styles.barTrack}>
                            <View
                              style={[
                                styles.barFill,
                                {
                                  width: `${(row.count / maxCount) * 100}%`,
                                  backgroundColor: color,
                                },
                              ]}
                            />
                          </View>
                        </View>

                        <View style={styles.rankingNumbers}>
                          <Text style={styles.rankingCount}>
                            {formatNumber(row.count)}
                          </Text>
                        </View>
                      </View>
                    );
                  })}
                </View>

                <Text style={styles.footnote}>
                  Total de {formatNumber(total)} ocorrências do conjunto pesquisado.
                </Text>
              </>
            )}
            {/* {slices.length === 0 ? (
              <View style={styles.stateBox}>
                <MaterialIcons name="bar-chart" size={30} color="#AAA" />
                <Text style={styles.stateText}>
                  Nenhum mapa ativo possui essas categorias.
                </Text>
              </View>
            ) : (
              <> */}
                {/* PIZZA */}

                {/* <PieChart
                  slices={slices}
                  selectedKey={selectedKey}
                  onSelect={setSelectedKey}
                /> */}

                {/* {selected && (
                  <View style={styles.selectedCaption}>
                    <View
                      style={[
                        styles.legendDot,
                        { backgroundColor: selected.color },
                      ]}
                    />

                    <Text style={styles.selectedCaptionText}>
                      {selected.label} • {formatNumber(selected.count)} mapas •{" "}
                      {formatPercent(selected.percent)}
                    </Text>
                  </View>
                )} */}

                {/* EXPLICAÇÃO DO TOP 12 */}

                {/* <View style={styles.rankingContainer}>
                  {slices.map((slice, index) => {
                    const isOthers = slice.key === "__others__";
                    const isSelected = slice.key === selectedKey;

                    return (
                      <TouchableOpacity
                        key={slice.key}
                        style={[
                          styles.rankingRow,
                          isSelected && styles.rankingRowSelected,
                        ]}
                        activeOpacity={0.7}
                        onPress={() => setSelectedKey(slice.key)}
                      >
                        <Text style={styles.position}>
                          {isOthers ? "" : index + 1}
                        </Text>

                        <View
                          style={[
                            styles.legendDot,
                            { backgroundColor: slice.color },
                          ]}
                        />

                        <View style={styles.rankingBody}>
                          <Text style={styles.rankingName} numberOfLines={2}>
                            {slice.label}
                          </Text>

                          <View style={styles.barTrack}>
                            <View
                              style={[
                                styles.barFill,
                                {
                                  width: `${(slice.count / maxCount) * 100}%`,
                                  backgroundColor: slice.color,
                                },
                              ]}
                            />
                          </View>
                        </View>

                        <View style={styles.rankingNumbers}>
                          <Text style={styles.rankingPercent}>
                            {formatPercent(slice.percent)}
                          </Text>
                          <Text style={styles.rankingCount}>
                            {formatNumber(slice.count)}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <Text style={styles.footnote}>
                  Porcentagem sobre {formatNumber(total)} ocorrências do
                  conjunto pesquisado.
                </Text>
              </>
            )} */}
          </View>
        )}
      </View>
    </View>
  );
}

/* ============================================================
   TELA
============================================================ */

export default function StatisticsSearchScreen() {
  const { width } = useWindowDimensions();
  const isWide = width >= WIDE_BREAKPOINT;

  const [query, setQuery] = useState<StatisticsQuery>(
    createDefaultQuery("ASPECTO_PLANETA_PLANETA")
  );
  const [modal, setModal] = useState<ModalState | null>(null);

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [snapshot, setSnapshot] = useState<SearchSnapshot | null>(null);

  // descarta respostas antigas quando o usuário pesquisa de novo
  const requestId = useRef(0);

  const selectedQuery = QUERY_TYPES.find((item) => item.value === query.tipo)!;
  const fields = getFieldsForQuery(query.tipo);
  const fixedLabel = getFixedParameterLabel(query.tipo);
  const valid = isQueryValid(query);

  const queryKey = JSON.stringify(query);
  const stale = !!snapshot && snapshot.queryKey !== queryKey;

  /* -------- BUSCA -------- */

  const runSearch = useCallback(async (current: StatisticsQuery) => {
    if (!isQueryValid(current)) {
      return;
    }

    const entries = buildEntries(current);

    if (entries.length === 0) {
      setErrorMessage("Seleção inválida. Revise os parâmetros.");
      return;
    }

    const id = ++requestId.current;

    setLoading(true);
    setErrorMessage(null);

    const result = await searchStatistics(entries.map((entry) => entry.code));

    if (id !== requestId.current) {
      return;
    }

    if (!result.success) {
      setErrorMessage(getApiStatisticsErrorMessage(result));
      setLoading(false);
      return;
    }

    const counts = new Map(
      result.data.results.map((item) => [item.code, item.count])
    );

    const type = QUERY_TYPES.find((item) => item.value === current.tipo)!;

    setSnapshot({
      queryKey: JSON.stringify(current),
      typeLabel: type.label,
      summary: [
        ...getFieldsForQuery(current.tipo).map(
          (field) =>
            `${getFieldLabel(field)}: ${selectionSummary(
              current[field],
              getFieldOptions(field),
              getAllLabel(field)
            )}`
        ),
        `${getFixedParameterLabel(current.tipo)}: Todos`,
      ],
      totalCharts: result.data.total_charts,
      rows: entries.map((entry) => ({
        ...entry,
        count: counts.get(entry.code) ?? 0,
      })),
    });

    setLoading(false);
  }, []);

  // primeira consulta com os parâmetros padrão
  useEffect(() => {
    runSearch(query);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* -------- PARÂMETROS -------- */

  function changeQueryType(type: QueryType) {
    setQuery(createDefaultQuery(type));
  }

  function updateField(field: FieldType, values: string[]) {
    setQuery((current) => ({ ...current, [field]: values }));
  }

  /* -------- PAINÉIS -------- */

  // const header = (
  //   <View style={styles.header}>
  //     <View>
  //       <Text style={styles.eyebrow}>ESTATÍSTICAS</Text>
  //       <Text style={styles.title}>Charts</Text>
  //     </View>

  //     <View style={styles.headerIcon}>
  //       <MaterialIcons name="insights" size={23} color="#222" />
  //     </View>
  //   </View>
  // );

  const paramsPanel = (
    <View style={styles.queryCard}>
      <View style={styles.queryHeader}>
        <View style={styles.queryIcon}>
          <MaterialIcons name="query-stats" size={20} color="#fff" />
        </View>

        <View>
          <Text style={styles.cardEyebrow}>CONSULTA</Text>
          <Text style={styles.cardTitle}>O que você quer analisar?</Text>
        </View>
      </View>

      {/* TIPO DE CONSULTA */}

      <TouchableOpacity
        style={styles.querySelector}
        onPress={() => setModal({ kind: "query" })}
      >
        <View style={{ flex: 1 }}>
          <Text style={styles.fieldLabel}>Tipo de consulta</Text>
          <Text style={styles.queryValue}>{selectedQuery.label}</Text>
        </View>

        <MaterialIcons name="keyboard-arrow-down" size={25} color="#555" />
      </TouchableOpacity>

      <Text style={styles.description}>{selectedQuery.description}</Text>

      <View style={styles.divider} />

      <Text style={styles.parametersTitle}>Parâmetros</Text>

      {fields.map((field) => (
        <SelectField
          key={field}
          label={getFieldLabel(field)}
          value={selectionSummary(
            query[field],
            getFieldOptions(field),
            getAllLabel(field)
          )}
          onPress={() => setModal({ kind: "field", field })}
        />
      ))}

      <FixedField label={fixedLabel} />

      <TouchableOpacity
        style={[
          styles.searchButton,
          (!valid || loading) && styles.searchButtonDisabled,
        ]}
        disabled={!valid || loading}
        activeOpacity={0.85}
        onPress={() => runSearch(query)}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <>
            <MaterialIcons name="search" size={20} color="#fff" />
            <Text style={styles.searchButtonText}>Pesquisar</Text>
          </>
        )}
      </TouchableOpacity>
    </View>
  );

  const resultsPanel = (
    <ResultsPanel
      snapshot={snapshot}
      loading={loading}
      errorMessage={errorMessage}
      stale={stale}
      onRetry={() => runSearch(query)}
    />
  );

  /* -------- MODAL -------- */

  let modalElement: React.ReactNode = null;

  if (modal?.kind === "query") {
    modalElement = (
      <PickerModal
        title="Tipo de consulta"
        items={QUERY_TYPES.map((item) => ({
          label: item.label,
          value: item.value,
        }))}
        selected={[query.tipo]}
        multiple={false}
        onConfirm={(values) => changeQueryType(values[0] as QueryType)}
        onClose={() => setModal(null)}
      />
    );
  }

  if (modal?.kind === "field") {
    const field = modal.field;

    modalElement = (
      <PickerModal
        title={getFieldLabel(field)}
        items={getFieldOptions(field)}
        selected={query[field]}
        multiple
        onConfirm={(values) => updateField(field, values)}
        onClose={() => setModal(null)}
      />
    );
  }

  /* -------- RENDER -------- */

  if (isWide) {
    // [ PARÂMETROS DE BUSCA ] | [ RESULTADOS ]
    return (
      <View style={styles.container}>
        <View style={styles.wideHeader}></View>

        <View style={styles.wideBody}>
          <ScrollView
            style={styles.paramsColumn}
            contentContainerStyle={styles.columnContent}
            showsVerticalScrollIndicator={false}
          >
            {paramsPanel}
          </ScrollView>

          <View style={styles.columnDivider} />

          <ScrollView
            style={styles.resultsColumn}
            contentContainerStyle={styles.columnContent}
            showsVerticalScrollIndicator={false}
          >
            {resultsPanel}
          </ScrollView>
        </View>

        {modalElement}
      </View>
    );
  }

  return (
  <ScrollView
    style={styles.container}
    contentContainerStyle={styles.content}
    showsVerticalScrollIndicator={false}
  >
    {paramsPanel}

    <View style={{ height: 24 }} />

    {resultsPanel}

    {modalElement}
  </ScrollView>
);
}

/* ============================================================
   ESTILOS
============================================================ */

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F7F7F7",
  },

  content: {
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 50,
  },

  /* LAYOUT LARGO */

  wideHeader: {
    paddingHorizontal: 24,
    paddingTop: 18,
  },

  wideBody: {
    flex: 1,
    flexDirection: "row",
  },

  paramsColumn: {
    width: 380,
    flexGrow: 0,
    flexShrink: 0,
  },

  resultsColumn: {
    flex: 1,
    minWidth: 0,
  },

  columnContent: {
    paddingHorizontal: 24,
    paddingBottom: 50,
  },

  columnDivider: {
    width: 1,
    backgroundColor: "#E5E5E5",
    marginVertical: 4,
  },

  /* HEADER */

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 18,
  },

  eyebrow: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.2,
    color: "#858585",
    marginBottom: 3,
  },

  title: {
    fontSize: 29,
    fontWeight: "800",
    color: "#171717",
  },

  headerIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#E7E7E7",
    alignItems: "center",
    justifyContent: "center",
  },

  /* CONSULTA */

  queryCard: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E8E8E8",
  },

  queryHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },

  queryIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: "#202020",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 11,
  },

  cardEyebrow: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.2,
    color: "#858585",
    marginBottom: 3,
  },

  cardTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#202020",
  },

  querySelector: {
    minHeight: 62,
    borderWidth: 1,
    borderColor: "#DCDCDC",
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FAFAFA",
  },

  queryValue: {
    fontSize: 15,
    fontWeight: "700",
    color: "#202020",
    paddingRight: 8,
  },

  description: {
    fontSize: 12,
    color: "#777",
    lineHeight: 18,
    marginTop: 9,
  },

  divider: {
    height: 1,
    backgroundColor: "#EEEEEE",
    marginVertical: 16,
  },

  parametersTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#444",
    marginBottom: 9,
  },

  selectField: {
    minHeight: 58,
    borderWidth: 1,
    borderColor: "#E2E2E2",
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginBottom: 9,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
  },

  fixedField: {
    minHeight: 58,
    borderWidth: 1,
    borderColor: "#E8E8E8",
    borderRadius: 14,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F1F1F1",
  },

  fieldLabel: {
    fontSize: 11,
    color: "#858585",
    fontWeight: "600",
    marginBottom: 3,
  },

  fieldValue: {
    fontSize: 15,
    color: "#202020",
    fontWeight: "600",
  },

  searchButton: {
    marginTop: 16,
    minHeight: 50,
    borderRadius: 14,
    backgroundColor: "#6E46AE",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },

  searchButtonDisabled: {
    opacity: 0.45,
  },

  searchButtonText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "700",
  },

  /* RESULTADO */

  resultHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    marginBottom: 10,
  },

  resultTitle: {
    fontSize: 23,
    fontWeight: "800",
    color: "#202020",
  },

  resultCard: {
    backgroundColor: "#fff",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#E8E8E8",
    padding: 16,
  },

  dimmed: {
    opacity: 0.55,
  },

  resultSummary: {
    marginBottom: 14,
  },

  resultSummaryText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#252525",
  },

  resultSummarySubtext: {
    fontSize: 11.5,
    color: "#858585",
    marginTop: 4,
    lineHeight: 17,
  },

  staleNotice: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#FFF6DB",
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 14,
  },

  staleNoticeText: {
    flex: 1,
    fontSize: 12,
    color: "#7A5A00",
  },

  /* ESTADOS */

  stateBox: {
    paddingVertical: 32,
    alignItems: "center",
    gap: 12,
  },

  stateText: {
    color: "#666",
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
    color: "#fff",
    fontWeight: "600",
    fontSize: 13,
  },

  /* PIZZA */

  pieWrapper: {
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },

  selectedCaption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 4,
    marginBottom: 14,
  },

  selectedCaptionText: {
    flexShrink: 1,
    fontSize: 13,
    fontWeight: "600",
    color: "#333",
    textAlign: "center",
  },

  legendDot: {
    width: 11,
    height: 11,
    borderRadius: 6,
  },

  /* TOP 12 */

  rankingContainer: {
    borderTopWidth: 1,
    borderTopColor: "#EEE",
  },

  rankingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderBottomWidth: 1,
    borderBottomColor: "#F2F2F2",
  },

  rankingRowSelected: {
    backgroundColor: "#F6F2FB",
  },

  position: {
    width: 18,
    fontSize: 12,
    fontWeight: "700",
    color: "#A0A0A4",
    textAlign: "right",
  },

  rankingBody: {
    flex: 1,
    minWidth: 0,
  },

  rankingName: {
    fontSize: 14,
    fontWeight: "600",
    color: "#222",
  },

  barTrack: {
    height: 5,
    borderRadius: 3,
    backgroundColor: "#F0F0F2",
    overflow: "hidden",
    marginTop: 6,
  },

  barFill: {
    height: "100%",
    borderRadius: 3,
  },

  rankingNumbers: {
    width: 62,
    alignItems: "flex-end",
  },

  rankingPercent: {
    fontSize: 14,
    fontWeight: "700",
    color: "#202020",
  },

  rankingCount: {
    fontSize: 11,
    color: "#999",
    marginTop: 2,
  },

  footnote: {
    marginTop: 12,
    fontSize: 11,
    color: "#999",
  },

  /* MODAL */

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
    alignItems: "center",
  },

  modalSheet: {
    width: "100%",
    maxWidth: 520,
    maxHeight: "78%",
    backgroundColor: "#fff",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 18,
  },

  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },

  modalEyebrow: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.2,
    color: "#858585",
    marginBottom: 3,
  },

  modalTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#202020",
  },

  closeButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: "#F1F1F1",
    alignItems: "center",
    justifyContent: "center",
  },

  modalOption: {
    minHeight: 50,
    borderRadius: 12,
    paddingHorizontal: 14,
    marginBottom: 6,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#F7F7F7",
  },

  modalOptionSelected: {
    backgroundColor: "#6E46AE",
  },

  modalOptionText: {
    flex: 1,
    fontSize: 15,
    fontWeight: "600",
    color: "#333",
  },

  modalOptionTextSelected: {
    color: "#fff",
  },

  modalActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 10,
  },

  modalCancelButton: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#202020",
    alignItems: "center",
    justifyContent: "center",
  },

  modalCancelText: {
    color: "#202020",
    fontSize: 14,
    fontWeight: "600",
  },

  modalConfirmButton: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    backgroundColor: "#6E46AE",
    alignItems: "center",
    justifyContent: "center",
  },

  modalConfirmDisabled: {
    opacity: 0.4,
  },

  modalConfirmText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
});
