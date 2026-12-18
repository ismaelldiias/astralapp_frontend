import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  TextInput,
  ActivityIndicator,
  Alert,
  Linking,
  Platform,
  BackHandler,
  NativeScrollEvent,
  NativeSyntheticEvent,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { useFonts } from "expo-font";
import { humanizeCode } from "../utils/categories";
import ContentCard, { ContentCardData } from "../components/ContentCard";
import { useResponsive } from "../utils/responsive";

// AJUSTE OS CAMINHOS se necessário
import { getPosts, UserPost } from "../services/postService";

import {
  createPostView,
  deletePostView,
} from "../services/postViewService";

import {
  getApiPostErrorMessage,
  getApiPostViewErrorMessage,
} from "../utils/apiErrorMessage";

// AJUSTE O CAMINHO: arquivo de constantes com PLANETS, HOUSES e ASPECTS
import { PLANETS, HOUSES, ASPECTS } from "../constants/astrology";

import { useTheme } from "../contexts/ThemeContext";
/* =========================================================
   HELPERS DE POST
========================================================= */

function normalizeText(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

// TODO: trocar pela função que transforma o código da categoria em texto
function formatCategory(code: string): string {
  return code;
}

function getCategories(post: UserPost): string[] {
  return (post.categories ?? []).filter(Boolean);
}

function getMatchCategories(post: UserPost): string[] {
  return (post.matchCategories ?? []).filter(Boolean);
}

// Tokens únicos das categorias: "PL01SG02CS03" -> PL01, SG02, CS03
const CATEGORY_TOKEN_REGEX = /[A-Z]{2}\d{2}/g;

function getCategoryTokens(post: UserPost): string[] {
  const tokens = new Set<string>();

  for (const category of getCategories(post)) {
    const matches = String(category).toUpperCase().match(CATEGORY_TOKEN_REGEX);
    if (matches) {
      matches.forEach((m) => tokens.add(m));
    }
  }

  return Array.from(tokens);
}

// Com categorias: "Para você que tem X, Y". Sem categorias: description normal.
function buildSubtitle(post: UserPost): string {
  const categories = getCategories(post);

  if (categories.length > 0) {
    return "Para você que tem " + categories.map(formatCategory).join(", ");
  }

  return post.description;
}


function toCard(
  post: UserPost,
  seen: boolean,
  forYou = false
): ContentCardData {
  // Só o "Para você" usa as categorias que deram match com o chart
  const matches = forYou ? getMatchCategories(post) : [];

  const humanized = matches.map(humanizeCode).join(", ");

  return {
    id: post._id,
    title: post.title,
    subtitle:
      matches.length > 0
        ? "Para você que tem " + matches.map(humanizeCode).join(", ")
        : post.description,
    type: post.type === "ARTICLE" ? "ARTIGO" : "VÍDEO",
    imageUrl: post.link_thumbnail ?? null,
    seen,
  };
}

// Alert.alert não funciona na web
function showError(title: string, message: string) {
  if (Platform.OS === "web") {
    window.alert(`${title}\n${message}`);
  } else {
    Alert.alert(title, message);
  }
}

/* =========================================================
   TIPOS / HELPERS
========================================================= */

type FilterType = "TODOS" | "ARTIGO" | "VÍDEO";

const FILTERS: { value: FilterType; label: string }[] = [
  { value: "TODOS", label: "Todos" },
  { value: "ARTIGO", label: "Artigos" },
  { value: "VÍDEO", label: "Vídeos" },
];

const SECTION_LIMIT = 10;

// Largura MÍNIMA de um card. Quantos cabem por linha é calculado a partir
// dela, e os cards crescem para ocupar o espaço que sobrar.
const MIN_CARD_WIDTH = 260;

/* ---------- Explorar por planetas / casas / aspectos ----------
 * Um post pertence a um item se QUALQUER categoria dele tiver o token do
 * item. Ex.: "PL01SG02CS03" contém PL01 (Sol), SG02 e CS03 (casa 3).
 */
type ExploreSectionKey = "PLANETAS" | "CASAS" | "ASPECTOS";

type ExploreItem = {
  code: string; // ex.: "PL01"
  name: string;
  symbol: string;
  fontFamily?: string;
};

// Prefixos dos códigos. PL e CS vêm das suas categorias; "AS" é suposição minha
const PREFIX_PLANET = "PL";
const PREFIX_HOUSE = "CS";
const PREFIX_ASPECT = "AP";

const PLANET_NUMBERS: Record<string, number> = {
  sun: 1, moon: 2, mercury: 3, venus: 4, mars: 5, jupiter: 6,
  saturn: 7, uranus: 8, neptune: 9, pluto: 10,
  true_node: 12, mean_lilith: 15, chiron: 23,
};

const ASPECT_NUMBERS: Record<string, number> = {
  conjunction: 1, opposition: 2, trine: 3, square: 4, sextile: 5,
};

const pad2 = (n: number | string) => String(n).padStart(2, "0");

const EXPLORE_SECTIONS: {
  value: ExploreSectionKey;
  label: string;
  items: ExploreItem[];
}[] = [
  {
    value: "PLANETAS",
    label: "Planetas",
    items: PLANETS.filter((p) => p.key in PLANET_NUMBERS).map((p) => ({
      code: PREFIX_PLANET + pad2(PLANET_NUMBERS[p.key]),
      name: p.name,
      symbol: p.symbol,
      fontFamily: "HamburgSymbols",
    })),
  },
  {
    value: "CASAS",
    label: "Casas",
    items: HOUSES.map((h) => ({
      code: PREFIX_HOUSE + pad2(h.key),
      name: h.name,
      symbol: h.symbol,
      fontFamily: "HamburgSymbols",
    })),
  },
  {
    value: "ASPECTOS",
    label: "Aspectos",
    items: ASPECTS.filter((a) => a.key in ASPECT_NUMBERS).map((a) => ({
      code: PREFIX_ASPECT + pad2(ASPECT_NUMBERS[a.key]),
      name: a.namePT,
      symbol: a.symbol,
      fontFamily: a.fontFamily === "HamburgSymbols" ? "HamburgSymbols" : undefined,
    })),
  },
];

/* =========================================================
   COMPONENTES AUXILIARES (fora da screen para não remontar)
========================================================= */

function ExploreCard({
  symbol,
  fontFamily,
  symbolReady,
  title,
  count,
  onPress,
  theme,
  styles,
}: {
  symbol: string;
  fontFamily?: string;
  symbolReady: boolean;
  title: string;
  count: number;
  onPress: () => void;
  theme: any;
  styles: ReturnType<typeof createStyles>;
}) {
  const disabled = count === 0;

  return (
    <TouchableOpacity
      style={[styles.exploreCard, disabled && styles.exploreCardDisabled]}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.8}
    >
      <Text style={[styles.exploreSymbol, fontFamily ? { fontFamily } : null]}>
        {symbolReady ? symbol : ""}
      </Text>

      <View style={styles.exploreTexts}>
        <Text style={styles.exploreTitle}>{title}</Text>
        <Text style={styles.exploreCount}>
          {count} {count === 1 ? "conteúdo" : "conteúdos"}
        </Text>
      </View>

      <MaterialCommunityIcons name="chevron-right" size={20} color={theme.colors.textSecondary} />
    </TouchableOpacity>
  );
}

type HorizontalSectionProps = {
  title: string;
  titleSize: number;
  items: ContentCardData[];
  cardWidth: number;
  gap: number;
  onPress: (id: string) => void;
  onSeenChange: (id: string, seen: boolean) => void;
  theme: any;
  styles: ReturnType<typeof createStyles>;
};

function HorizontalSection({
  title,
  titleSize,
  items,
  cardWidth,
  gap,
  onPress,
  onSeenChange,
  theme,
  styles,
}: HorizontalSectionProps) {
  const scrollRef = useRef<ScrollView>(null);
  const xRef = useRef(0);

  const [x, setX] = useState(0);
  const [viewWidth, setViewWidth] = useState(0);
  const [contentWidth, setContentWidth] = useState(0);

  // Setas só na web (no celular a pessoa arrasta com o dedo)
  const showArrows = Platform.OS === "web";

  const canGoLeft = x > 4;
  const canGoRight = x + viewWidth < contentWidth - 4;

  function handleScroll(e: NativeSyntheticEvent<NativeScrollEvent>) {
    xRef.current = e.nativeEvent.contentOffset.x;
    setX(xRef.current);
  }

  function scrollByPage(direction: 1 | -1) {
    const step = cardWidth + gap;
    const perPage = Math.max(1, Math.round(viewWidth / step));

    const target = Math.max(
      0,
      Math.min(
        xRef.current + direction * perPage * step,
        Math.max(0, contentWidth - viewWidth)
      )
    );

    scrollRef.current?.scrollTo({ x: target, animated: true });
  }

  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { fontSize: titleSize }]}>
        {title}
      </Text>

      <View style={styles.carouselWrapper}>
        <ScrollView
          ref={scrollRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={handleScroll}
          onLayout={(e) => setViewWidth(e.nativeEvent.layout.width)}
          onContentSizeChange={(w) => setContentWidth(w)}
          contentContainerStyle={[styles.horizontalList, { gap }]}
        >
          {items.map((content) => (
            <ContentCard
              key={content.id}
              content={content}
              onPress={onPress}
              onSeenChange={onSeenChange}
              width={cardWidth}
            />
          ))}
        </ScrollView>

        {showArrows && canGoLeft && (
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => scrollByPage(-1)}
            style={[styles.arrow, styles.arrowLeft]}
          >
            <MaterialCommunityIcons
              name="chevron-left"
              size={28}
              color={theme.colors.text}
            />
          </TouchableOpacity>
        )}

        {showArrows && canGoRight && (
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => scrollByPage(1)}
            style={[styles.arrow, styles.arrowRight]}
          >
            <MaterialCommunityIcons
              name="chevron-right"
              size={28}
              color={theme.colors.text}
            />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

/* =========================================================
   SCREEN
========================================================= */

export default function WikiHomeScreen() {

  const { theme, isDark } = useTheme();

const styles = createStyles(theme);
  const navigation = useNavigation<any>();
  const { width, height, fontSize } = useResponsive();

  /* ---------- dados ---------- */

  const [posts, setPosts] = useState<UserPost[]>([]);
  const [carregando, setCarregando] = useState(true); // carga inicial
  const [refreshing, setRefreshing] = useState(false);
  const [erroMsg, setErroMsg] = useState<string | null>(null);
  const [ultimaAtualizacao, setUltimaAtualizacao] = useState<Date | null>(null);
  const ocupadoRef = useRef(false); // evita duas chamadas ao mesmo tempo

  /* ---------- UI ---------- */

  const [searchText, setSearchText] = useState("");
  const [filter, setFilter] = useState<FilterType>("TODOS");
  const [seenMap, setSeenMap] = useState<Record<string, boolean>>({});
  const [areaWidth, setAreaWidth] = useState<number | null>(null);

  // Explorar: aba ativa e item aberto (os resultados ficam na própria tela)
  const [exploreSection, setExploreSection] =
    useState<ExploreSectionKey>("PLANETAS");
  const [selectedExplore, setSelectedExplore] = useState<ExploreItem | null>(
    null
  );

  const scrollRef = useRef<ScrollView>(null);

  const [fontsLoaded] = useFonts({
    HamburgSymbols: require("../../assets/fonts/HamburgSymbols.ttf"),
  });

  const processingViewsRef = useRef<Set<string>>(new Set());
  /* =======================================================
     RESPONSIVE
  ======================================================= */

  const horizontalPadding = Math.min(Math.max(width * 0.045, 16), 28);
  const cardGap = Math.min(Math.max(width * 0.035, 12), 18);

  // Largura real disponível (medida no onLayout); antes disso, estimativa
  const availableWidth = areaWidth ?? width - horizontalPadding * 2;

  // Quantos cards de largura mínima cabem; os cards crescem para preencher
  const columns = Math.max(
    1,
    Math.floor((availableWidth + cardGap) / (MIN_CARD_WIDTH + cardGap))
  );

  const gridCardWidth =
    Math.floor(
      ((availableWidth - cardGap * (columns - 1)) / columns) * 10
    ) / 10;

  // Carrossel em tela estreita (1 coluna): card um pouco menor que a área,
  // para aparecer um pedaço do próximo e indicar que dá para arrastar
  const carouselCardWidth =
    columns === 1 ? Math.floor(availableWidth * 0.86) : gridCardWidth;

  /* =======================================================
     API
  ======================================================= */

  async function atualizarPosts(manual = true) {
    if (ocupadoRef.current) {
      return;
    }

    ocupadoRef.current = true;

    // Na carga inicial quem aparece é o ActivityIndicator
    if (manual) {
      setRefreshing(true);
    }

    setErroMsg(null);

    try {
      const result = await getPosts();

      if (!result.success) {
        setErroMsg(
          getApiPostErrorMessage(
            result,
            "Não foi possível carregar os conteúdos"
          )
        );
        return;
      }

      if (!Array.isArray(result.data)) {
        throw new Error("Resposta inválida da API");
      }

      setPosts(result.data);

      // Inicializa o estado de visualização vindo da API
      setSeenMap(
        Object.fromEntries(
          result.data.map((post) => [
            post._id,
            Boolean(post.isViewed),
          ])
        )
      );

      setUltimaAtualizacao(new Date());
    } catch {
      setErroMsg("Não foi possível carregar os conteúdos");
    } finally {
      ocupadoRef.current = false;
      setRefreshing(false);
      setCarregando(false);
    }
  }

  // Carga inicial ao entrar na tela
  useEffect(() => {
    atualizarPosts(false);
  }, []);

  /* =======================================================
     LISTAS DERIVADAS
  ======================================================= */

  const isSearching = searchText.trim().length > 0;

  // O filtro de tipo vale para a home e para a busca
  const filteredPosts = useMemo(() => {
    if (filter === "TODOS") {
      return posts;
    }

    const wanted = filter === "ARTIGO" ? "ARTICLE" : "YOUTUBE_VIDEO";
    return posts.filter((p) => p.type === wanted);
  }, [posts, filter]);

  // Card já com a description final + texto usado na busca
  const items = useMemo(
    () =>
      filteredPosts.map((p) => ({
        hasCategories: getCategories(p).length > 0,
        hasMatchCategories: getMatchCategories(p).length > 0,
        card: toCard(p, !!seenMap[p._id]),
        haystack: normalizeText(
          [
            p.title,
            p.description,
            ...getCategories(p).map(formatCategory),
          ].join(" ")
        ),
      })),
    [filteredPosts, seenMap]
  );

  // "Para você": ordena por visualização e quantidade de matches
  const forYou = useMemo(
    () =>
      filteredPosts
        .filter((p) => getMatchCategories(p).length > 0)

        // Ordenação:
        // 1. Não visualizados primeiro
        // 2. Maior quantidade de matches primeiro
        // 3. Mantém a ordem original em caso de empate
        .sort((a, b) => {
          const aViewed = !!seenMap[a._id];
          const bViewed = !!seenMap[b._id];

          if (aViewed !== bViewed) {
            return Number(aViewed) - Number(bViewed);
          }

          return (
            getMatchCategories(b).length -
            getMatchCategories(a).length
          );
        })

        .slice(0, SECTION_LIMIT)
        .map((p) => toCard(p, !!seenMap[p._id], true)),
    [filteredPosts, seenMap]
  );

  // "Recentes": a API já devolve do mais recente para o mais antigo
  const recent = useMemo(
    () => items.slice(0, SECTION_LIMIT).map((i) => i.card),
    [items]
  );

  // Busca em tudo que está carregado (não só nos 10 das seções)
  const searchResults = useMemo(() => {
    const query = normalizeText(searchText.trim());

    if (!query) {
      return [];
    }

    return items.filter((i) => i.haystack.includes(query)).map((i) => i.card);
  }, [items, searchText]);

  // Índice: código ("PL01") -> posts carregados que têm esse token.
  // Usa filteredPosts, então contagem e resultados respeitam o filtro de tipo.
  const postsByCode = useMemo(() => {
    const map: Record<string, UserPost[]> = {};

    filteredPosts.forEach((post) => {
      getCategoryTokens(post).forEach((code) => {
        if (!map[code]) {
          map[code] = [];
        }
        map[code].push(post);
      });
    });

    return map;
  }, [filteredPosts]);

  const categoryCards = useMemo(
    () =>
      selectedExplore
        ? (postsByCode[selectedExplore.code] ?? []).map((p) =>
            toCard(p, !!seenMap[p._id])
          )
        : [],
    [postsByCode, selectedExplore, seenMap]
  );

  /* =======================================================
     AÇÕES
  ======================================================= */

  // function handleContentPress(id: string) {
  //   const post = posts.find((p) => p._id === id);

  //   if (!post) {
  //     console.warn("Conteúdo não encontrado:", id);
  //     return;
  //   }

  //   // Vídeo: abre o link do YouTube
  //   if (post.type === "YOUTUBE_VIDEO") {
  //     Linking.openURL(post.link_youtube_video).catch(() =>
  //       showError(
  //         "Não foi possível abrir o vídeo",
  //         "Tente novamente mais tarde."
  //       )
  //     );
  //     return;
  //   }

  //   // Artigo: o conteúdo completo já veio na lista, não precisa chamar a API
  //   navigation.getParent()?.getParent()?.navigate("Preview", {
  //     title: post.title,
  //     html: post.content,
  //     coverImage: post.link_thumbnail ?? null,
  //     attachments: (post.link_attachments ?? []).map((url) => ({ url })),
  //     isPreview: false,
  //   });
  // }
async function updatePostSeen(
  id: string,
  newSeen: boolean
): Promise<boolean> {

  if (processingViewsRef.current.has(id)) {
    return false;
  }

  if (!!seenMap[id] === newSeen) {
    return true;
  }

  processingViewsRef.current.add(id);

  try {
    const result = newSeen
      ? await createPostView(id)
      : await deletePostView(id);

    if (!result.success) {
      showError(
        "Não foi possível atualizar a visualização",
        getApiPostViewErrorMessage(result)
      );

      return false;
    }

    setSeenMap((prev) => ({
      ...prev,
      [id]: newSeen,
    }));

    return true;

  } finally {
    processingViewsRef.current.delete(id);
  }
}
  
async function handleContentPress(id: string) {
  const post = posts.find((p) => p._id === id);

  if (!post) {
    console.warn("Conteúdo não encontrado:", id);
    return;
  }

  // Se ainda não foi visualizado, registra automaticamente
  if (!seenMap[id]) {
    const success = await updatePostSeen(id, true);

    if (!success) {
      return;
    }
  }

  // VÍDEO DO YOUTUBE
  if (post.type === "YOUTUBE_VIDEO") {
    navigation.getParent()?.getParent()?.navigate("Preview", {
      title: post.title,
      type: "YOUTUBE_VIDEO",
      youtubeUrl: post.link_youtube_video,
      subtitle: post.description ?? "",
      isPreview: false,
    });

    return;
  }

  // ARTIGO
  navigation.getParent()?.getParent()?.navigate("Preview", {
    title: post.title,
    type: "ARTIGO",
    html: post.content,
    coverImage: post.link_thumbnail ?? null,
    attachments: (post.link_attachments ?? []).map((url) => ({
      url,
    })),
    isPreview: false,
  });
}


  async function handleSeenChange(id: string, seen: boolean) {
    await updatePostSeen(id, seen);
  }

  function openExploreItem(item: ExploreItem) {
    setSelectedExplore(item);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }

  function closeExploreItem() {
    setSelectedExplore(null);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }

  // Botão voltar do Android fecha os resultados em vez de sair da tela
  useFocusEffect(
    useCallback(() => {
      if (!selectedExplore) {
        return;
      }

      const subscription = BackHandler.addEventListener(
        "hardwareBackPress",
        () => {
          setSelectedExplore(null);
          return true;
        }
      );

      return () => subscription.remove();
    }, [selectedExplore])
  );

  /* =======================================================
     RENDER
  ======================================================= */

  const sectionTitleSize = fontSize(20);
  const currentSection =
    EXPLORE_SECTIONS.find((s) => s.value === exploreSection) ??
    EXPLORE_SECTIONS[0];
  const semPosts = posts.length === 0;

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar
  barStyle={isDark ? "light-content" : "dark-content"}
  backgroundColor={theme.colors.background}
/>

      <View style={styles.container}>
        {/* Cabeçalho: um único padding horizontal para tudo alinhar à esquerda */}
        <View
          style={[styles.header, { paddingHorizontal: horizontalPadding }]}
        >
        {/* =================================================
    SEARCH BAR
================================================= */}

{selectedExplore ? (
  <TouchableOpacity
    activeOpacity={0.7}
    onPress={closeExploreItem}
    style={styles.backRow}
  >
    <MaterialCommunityIcons
      name="arrow-left"
      size={fontSize(22)}
      color={theme.colors.text}
    />

    <Text style={[styles.backText, { fontSize: fontSize(16) }]}>
      {`Conteúdos sobre ${selectedExplore.name}`}
    </Text>
  </TouchableOpacity>
) : (
  <View style={styles.searchRow}>
    <View
      style={[
        styles.searchBox,
        {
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
        value={searchText}
        onChangeText={setSearchText}
        placeholder="Encontre algo para aprender"
        placeholderTextColor="#888"
        style={[styles.searchInput, { fontSize: fontSize(14) }]}
        returnKeyType="search"
      />

      {isSearching && (
        <TouchableOpacity
          onPress={() => setSearchText("")}
          activeOpacity={0.7}
          style={styles.clearSearchButton}
        >
          <MaterialCommunityIcons
            name="close-circle"
            size={fontSize(18)}
            color="#999"
          />
        </TouchableOpacity>
      )}
    </View>

    <TouchableOpacity
      activeOpacity={0.7}
      disabled={refreshing || carregando}
      onPress={() => atualizarPosts()}
      style={[
        styles.refreshIconButton,
        {
          height: Math.min(Math.max(width * 0.13, 48), 58),
          width: Math.min(Math.max(width * 0.13, 48), 58),
          borderRadius: Math.min(Math.max(width * 0.035, 12), 18),
        },
        (refreshing || carregando) && styles.updateButtonDisabled,
      ]}
    >
      <MaterialCommunityIcons
        name="refresh"
        size={fontSize(24)}
        color={theme.colors.text}
      />
    </TouchableOpacity>
  </View>
)}

        {/* =================================================
            FILTROS (Todos / Artigos / Vídeos)
        ================================================= */}

        {!selectedExplore && (
          <>
            {/* FILTROS (Todos / Artigos / Vídeos) */}
            <View style={styles.filtersRow}>
              {FILTERS.map((item) => {
                const selected = filter === item.value;

                return (
                  <TouchableOpacity
                    key={item.value}
                    activeOpacity={0.8}
                    onPress={() => setFilter(item.value)}
                    style={[styles.chip, selected && styles.chipSelected]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { fontSize: fontSize(12) },
                        selected && styles.chipTextSelected,
                      ]}
                    >
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* ÚLTIMA ATUALIZAÇÃO + BOTÃO */}
            {/* <View style={styles.updateContainer}>
              <Text style={styles.updateText}>
                Última atualização:{" "}
                {ultimaAtualizacao
                  ? ultimaAtualizacao.toLocaleString("pt-BR")
                  : "—"}
              </Text>

              <TouchableOpacity
                activeOpacity={0.7}
                disabled={refreshing || carregando}
                onPress={() => atualizarPosts()}
                style={[
                  styles.updateButton,
                  (refreshing || carregando) && styles.updateButtonDisabled,
                ]}
              >
                <Text style={styles.updateButtonText}>
                  {refreshing ? "Atualizando..." : "↻ Atualizar"}
                </Text>
              </TouchableOpacity>
            </View> */}
          </>
        )}

        {/* erro ao atualizar quando já existem posts na tela */}
        {erroMsg && !semPosts && (
          <Text style={styles.errorText}>{erroMsg}</Text>
        )}

        </View>

        {/* =================================================
            CONTEÚDO
        ================================================= */}

        <ScrollView
          ref={scrollRef}
          style={styles.scroll}
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingHorizontal: horizontalPadding,
              paddingBottom: Math.max(height * 0.04, 24),
            },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          onLayout={(e) => {
            const w = Math.max(
              0,
              e.nativeEvent.layout.width - horizontalPadding * 2
            );
            setAreaWidth((prev) => (prev === w ? prev : w));
          }}
        >
          {carregando ? (
            /* ---------- carregando ---------- */
            <View style={styles.centerArea}>
              <ActivityIndicator size="large" color={theme.colors.primary} />
            </View>
          ) : semPosts ? (
            /* ---------- vazio / erro ---------- */
            <View style={styles.centerArea}>
              <MaterialCommunityIcons
                name={erroMsg ? "wifi-off" : "book-open-blank-variant"}
                size={fontSize(42)}
                color={theme.colors.textSecondary}
              />

              <Text style={[styles.emptyTitle, { fontSize: fontSize(16) }]}>
                {erroMsg
                  ? "Não foi possível carregar"
                  : "Nenhum conteúdo no momento"}
              </Text>

              <Text style={[styles.emptySubtitle, { fontSize: fontSize(12) }]}>
                {erroMsg ?? "Volte mais tarde ou atualize a página."}
              </Text>
            </View>
          ) : selectedExplore ? (
            /* ---------- CONTEÚDOS VINCULADOS AO ITEM ---------- */
            <View>
              <View style={styles.resultsHeader}>
                <Text style={[styles.resultCount, { fontSize: fontSize(12) }]}>
                  {categoryCards.length}{" "}
                  {categoryCards.length === 1 ? "conteúdo" : "conteúdos"}
                </Text>
              </View>

              {categoryCards.length > 0 ? (
                <View style={[styles.resultsGrid, { gap: cardGap }]}>
                  {categoryCards.map((content) => (
                    <ContentCard
                      key={content.id}
                      content={content}
                      onPress={handleContentPress}
                      onSeenChange={handleSeenChange}
                      width={gridCardWidth}
                    />
                  ))}
                </View>
              ) : (
                <View
                  style={[
                    styles.emptyState,
                    { paddingVertical: Math.min(height * 0.08, 70) },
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
                    Nenhum conteúdo encontrado
                  </Text>

                  <Text
                    style={[styles.emptySubtitle, { fontSize: fontSize(12) }]}
                  >
                    Não há conteúdos desse tipo para este item.
                  </Text>
                </View>
              )}
            </View>
          ) : isSearching ? (
            /* ---------- BUSCA: grade responsiva (row + wrap) ---------- */
            <View>
              <View style={styles.resultsHeader}>
                <Text
                  style={[
                    styles.sectionTitle,
                    { fontSize: sectionTitleSize, marginBottom: 2 },
                  ]}
                >
                  Resultados
                </Text>

                <Text style={[styles.resultCount, { fontSize: fontSize(12) }]}>
                  {searchResults.length}{" "}
                  {searchResults.length === 1 ? "resultado" : "resultados"}
                </Text>
              </View>

              {searchResults.length > 0 ? (
                <View style={[styles.resultsGrid, { gap: cardGap }]}>
                  {searchResults.map((content) => (
                    <ContentCard
                      key={content.id}
                      content={content}
                      onPress={handleContentPress}
                      onSeenChange={handleSeenChange}
                      width={gridCardWidth}
                    />
                  ))}
                </View>
              ) : (
                <View
                  style={[
                    styles.emptyState,
                    { paddingVertical: Math.min(height * 0.08, 70) },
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
                    Nenhum conteúdo encontrado
                  </Text>

                  <Text
                    style={[styles.emptySubtitle, { fontSize: fontSize(12) }]}
                  >
                    Tente pesquisar por outro termo ou alterar o filtro.
                  </Text>
                </View>
              )}
            </View>
          ) : (
            /* ---------- HOME ---------- */
            <View>
              {recent.length === 0 ? (
                <View
                  style={[
                    styles.emptyState,
                    { paddingVertical: Math.min(height * 0.06, 50) },
                  ]}
                >
                  <MaterialCommunityIcons
                    name="filter-off-outline"
                    size={fontSize(38)}
                    color={theme.colors.textSecondary}
                  />

                  <Text
                    style={[styles.emptyTitle, { fontSize: fontSize(16) }]}
                  >
                    Nenhum conteúdo desse tipo
                  </Text>
                </View>
              ) : (
                <>
                  {forYou.length > 0 && (
                    <HorizontalSection
                      title="Para você"
                      titleSize={sectionTitleSize}
                      items={forYou}
                      cardWidth={carouselCardWidth}
                      gap={cardGap}
                      onPress={handleContentPress}
                      onSeenChange={handleSeenChange}
                      theme={theme}
                      styles={styles}
                    />
                  )}

                  <HorizontalSection
                    title="Recentes"
                    titleSize={sectionTitleSize}
                    items={recent}
                    cardWidth={carouselCardWidth}
                    gap={cardGap}
                    onPress={handleContentPress}
                    onSeenChange={handleSeenChange}
                    theme={theme}
                    styles={styles}
                  />
                </>
              )}

              {/* ---------- EXPLORE ---------- */}
              <View style={styles.section}>
                <Text
                  style={[styles.sectionTitle, { fontSize: sectionTitleSize }]}
                >
                  Explore por
                </Text>

                <View style={[styles.filtersRow, { marginBottom: 12 }]}>
                  {EXPLORE_SECTIONS.map((section) => {
                    const selected = exploreSection === section.value;

                    return (
                      <TouchableOpacity
                        key={section.value}
                        activeOpacity={0.8}
                        onPress={() => setExploreSection(section.value)}
                        style={[styles.chip, selected && styles.chipSelected]}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            { fontSize: fontSize(12) },
                            selected && styles.chipTextSelected,
                          ]}
                        >
                          {section.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <View style={styles.exploreSection}>
                  {currentSection.items.map((item) => (
                    <ExploreCard
                      key={item.code}
                      symbol={item.symbol}
                      fontFamily={item.fontFamily}
                      symbolReady={!item.fontFamily || fontsLoaded}
                      title={item.name}
                      count={postsByCode[item.code]?.length ?? 0}
                      onPress={() => openExploreItem(item)}
                      theme={theme}
                      styles={styles}
                    />
                  ))}
                </View>
              </View>
            </View>
          )}
        </ScrollView>
      </View>

    </SafeAreaView>
  );
}

/* =========================================================
   STYLES
========================================================= */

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

    /* ---------- search ---------- */

    header: {
      width: "100%",
    },

    searchBox: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: theme.colors.surface,
      paddingHorizontal: 14,
    },

    searchInput: {
      flex: 1,
      color: theme.colors.text,
      paddingVertical: 0,
      paddingHorizontal: 10,
      includeFontPadding: false,
    },

    clearSearchButton: {
      width: 32,
      height: 32,
      alignItems: "center",
      justifyContent: "center",
    },

    /* ---------- filtros ---------- */

    filtersRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
      marginBottom: 4,
    },

    chip: {
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: 20,
      backgroundColor: theme.colors.surface,
    },

    chipSelected: {
      backgroundColor: theme.colors.primary,
    },

    chipText: {
      color: theme.colors.textSecondary,
      fontWeight: "500",
    },

    chipTextSelected: {
      color: "#FFFFFF",
      fontWeight: "600",
    },

    /* ---------- atualização ---------- */

    updateContainer: {
      flexDirection: "row",
      flexWrap: "wrap",
      alignItems: "center",
      justifyContent: "flex-start",
      paddingTop: 10,
      paddingBottom: 4,
    },

    updateText: {
      fontSize: 12,
      color: theme.colors.textSecondary,
    },

    updateButton: {
      marginLeft: 10,
      paddingHorizontal: 12,
      paddingVertical: 4,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },

    updateButtonDisabled: {
      opacity: 0.5,
    },

    updateButtonText: {
      fontSize: 12,
      fontWeight: "600",
      color: theme.colors.text,
    },

    errorText: {
      fontSize: 12,
      color: theme.colors.error,
      textAlign: "left",
      paddingBottom: 4,
    },

    /* ---------- scroll ---------- */

    scroll: {
      flex: 1,
    },

    scrollContent: {
      paddingTop: 14,
    },

    centerArea: {
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 60,
      paddingHorizontal: 20,
    },

    /* ---------- seções ---------- */

    section: {
      marginBottom: 28,
    },

    sectionTitle: {
      fontWeight: "700",
      color: theme.colors.text,
      marginBottom: 12,
    },

    carouselWrapper: {
      position: "relative",
    },

    horizontalList: {
      paddingRight: 0,
    },

    arrow: {
      position: "absolute",
      top: "50%",
      marginTop: -22,
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: theme.colors.elevated,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },

    arrowLeft: {
      left: 4,
    },

    arrowRight: {
      right: 4,
    },

    /* ---------- resultados ---------- */

    resultsHeader: {
      alignItems: "flex-start",
      marginBottom: 14,
    },

    resultCount: {
      color: theme.colors.textSecondary,
    },

    resultsGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
    },

    emptyState: {
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 20,
    },

    emptyTitle: {
      marginTop: 14,
      color: theme.colors.text,
      fontWeight: "600",
      textAlign: "center",
    },

    emptySubtitle: {
      marginTop: 6,
      color: theme.colors.textSecondary,
      textAlign: "center",
      lineHeight: 18,
    },

    /* ---------- explore ---------- */

    exploreSection: {
      backgroundColor: theme.colors.surface,
      borderRadius: 18,
      padding: 10,
    },

    exploreCard: {
      width: "100%",
      minHeight: 64,
      backgroundColor: theme.colors.card,
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 8,
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 8,
    },

    exploreCardDisabled: {
      opacity: 0.45,
    },

    exploreSymbol: {
      width: 40,
      fontSize: 26,
      color: theme.colors.text,
      textAlign: "center",
    },

    exploreTexts: {
      flex: 1,
      marginLeft: 12,
    },

    exploreTitle: {
      fontSize: 14,
      fontWeight: "600",
      color: theme.colors.text,
    },

    exploreCount: {
      marginTop: 3,
      fontSize: 12,
      color: theme.colors.textSecondary,
    },

    /* ---------- voltar ---------- */

    backRow: {
      flexDirection: "row",
      alignItems: "center",
      alignSelf: "flex-start",
      minHeight: 48,
      marginTop: 10,
      marginBottom: 10,
    },

    backText: {
      marginLeft: 10,
      fontWeight: "600",
      color: theme.colors.text,
    },

    /* ---------- search row ---------- */

    searchRow: {
      width: "100%",
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      marginTop: 10,
      marginBottom: 10,
    },

    refreshIconButton: {
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: theme.colors.surface,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
  });