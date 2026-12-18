import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StyleProp,
  TextStyle,
  TouchableOpacity,
  ScrollView,
  useWindowDimensions,
} from 'react-native';
import { useFonts } from 'expo-font';
import { useChart } from '../contexts/ChartContext';
import { useUser } from '../contexts/UserContext';
import { ASTROLOGICAL_POINTS,ASTROLOGICAL_POINTS_MAP, ASPECTS_DEGREE_MAP, ASPECTS, getAspectFont } from '../constants/astrology';
import { convertLatLng } from '../utils/formatLatLng';
import { buildPlanets, buildHouses, buildAspects } from '../utils/astroTransform';
import { formatAstroDate } from '../utils/dateUtils';
import AspectMatrixScreen from '../components/AspectMatrixScreen';
import { MaterialIcons } from '@expo/vector-icons';
import { useLayoutMode } from '../hooks/useLayoutMode';
import ResponsiveScreen from '../components/ResponsiveScreen';
import ChartWithInfo from '../components/ChartWithInfo';
import AstrologyExplanationModal from '../components/AstrologyExplanationModal';
import {
  explainPlanet,
  explainHouse,
  explainAspect,
  EXPLANATIONS,
  type AstrologyData,
  type AstrologySection,
} from '../utils/astrologyExplanation';
import { useTheme } from '../contexts/ThemeContext';

const POINT_KEYS = ASTROLOGICAL_POINTS.map(point => point.key);

// Adaptador: converte o mapaNatal para o formato do astrologyExplanation.
const HOUSE_ORDINALS = [
  'first', 'second', 'third', 'fourth', 'fifth', 'sixth',
  'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth',
];

const normalizeHouse = (h: any): number | undefined => {
  if (typeof h === 'number') return h;
  if (typeof h === 'string') {
    const n = parseInt(h, 10);
    if (!isNaN(n)) return n;
    const idx = HOUSE_ORDINALS.findIndex((o) => h.toLowerCase().startsWith(o));
    return idx >= 0 ? idx + 1 : undefined;
  }
  return undefined;
};

const buildAstrologyData = (mapa: any): AstrologyData => {
  const pointsSource = mapa?.astrological_points ?? mapa?.astrologicalPoints ?? mapa ?? {};
  const points: AstrologyData['astrologicalPoints'] = {};

  POINT_KEYS.forEach((key) => {
    const p = pointsSource?.[key];
    if (p && typeof p === 'object' && typeof p.abs_pos === 'number') {
      points[key] = {
        sign_num: p.sign_num ?? Math.floor(p.abs_pos / 30),
        abs_pos: p.abs_pos,
        house: normalizeHouse(p.house),
        retrograde: Boolean(p.retrograde),
      };
    }
  });

  // Mapeia Ascendente e Meio do Céu a partir das casas 1 e 10.
  const angleMapping = {
    ascendant: 'first_house',
    medium_coeli: 'tenth_house',
  } as const;

  Object.entries(angleMapping).forEach(([key, houseKey]) => {
    const point = pointsSource?.[houseKey];

    if (point && typeof point.abs_pos === 'number') {
      points[key] = {
        sign_num: point.sign_num ?? Math.floor(point.abs_pos / 30),
        abs_pos: point.abs_pos,
        house: undefined,
        retrograde: false,
      };
    }
  });

  const housesSource = mapa?.houses ?? mapa ?? {};
  const houses: AstrologyData['houses'] = {};

  for (let i = 1; i <= 12; i++) {
    const h = housesSource?.[String(i)] ?? housesSource?.[`${HOUSE_ORDINALS[i - 1]}_house`];
    if (h && typeof h.abs_pos === 'number') {
      houses[String(i)] = {
        sign_num: h.sign_num ?? Math.floor(h.abs_pos / 30),
        abs_pos: h.abs_pos,
      };
    }
  }

  return { astrologicalPoints: points, houses, aspects: mapa?.aspects ?? [] };
};

// Uma explicação só abre se TODAS as seções tiverem texto cadastrado.
const isExplanationAvailable = (explanation: any): boolean =>
  Boolean(explanation?.sections?.length) &&
  explanation.sections.every(
    (section: AstrologySection | null) => section !== null && Boolean(EXPLANATIONS[section.key])
  );

type TableTextProps = {
  style?: StyleProp<TextStyle>;
  children: React.ReactNode;
  fontSize: number;
};

const TableText = ({ style, children, fontSize }: TableTextProps) => (
  <Text style={[style, { fontSize: fontSize }]} numberOfLines={1}>
    {children}
  </Text>
);

// Linha que, quando há explicação, vira um "chip" clicável com ícone ⓘ.
type ExplainableRowProps = {
  explanation: any;
  onOpen: (explanation: any) => void;
  rowStyle: StyleProp<any>;
  styles: any;
  theme: any;
  children: React.ReactNode;
};

const ExplainableRow = ({ explanation, onOpen, rowStyle, styles, theme, children }: ExplainableRowProps) => {
  const enabled = isExplanationAvailable(explanation);

  if (!enabled) {
    return (
      <View style={[rowStyle, styles.rowBase]}>
        {children}
        <View style={styles.infoPlaceholder} />
      </View>
    );
  }

  return (
    <TouchableOpacity
      style={[rowStyle, styles.rowBase, styles.rowClickable]}
      activeOpacity={0.6}
      onPress={() => onOpen(explanation)}
      accessibilityRole="button"
      accessibilityHint="Abre a explicação deste posicionamento"
    >
      {children}
      <MaterialIcons name="info-outline" size={16} color={theme.colors.primary} style={styles.infoIcon} />
    </TouchableOpacity>
  );
};

type AccordionSectionProps = {
  title: string;
  children: React.ReactNode;
  headerRight?: React.ReactNode;
  defaultOpen?: boolean;
  styles: any;
  theme: any;
};

const AccordionSectionCustom = ({ title, children, headerRight, defaultOpen = true, styles, theme }: AccordionSectionProps) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <View style={styles.accordionContainer}>
      <TouchableOpacity
        style={styles.accordionHeader}
        onPress={() => setIsOpen(!isOpen)}
        activeOpacity={0.7}
      >
        <View style={styles.accordionTitleRow}>
          <MaterialIcons
            name={isOpen ? 'keyboard-arrow-down' : 'keyboard-arrow-right'}
            size={24}
            color={theme.colors.textSecondary}
            style={styles.accordionArrow}
          />
          <Text style={styles.accordionTitleText}>{title}</Text>
        </View>
        {headerRight && (
          <View style={styles.accordionHeaderRight} onStartShouldSetResponder={() => true}>
            {headerRight}
          </View>
        )}
      </TouchableOpacity>

      <View style={[styles.accordionBody, !isOpen && styles.hiddenView]}>{children}</View>
    </View>
  );
};

export default function MyScreen() {

  const { theme, isDark } = useTheme();
  const styles = createStyles(theme);
  const { isWide } = useLayoutMode();
  const { height: winH } = useWindowDimensions();

  const { user } = useUser();
  const { mapaNatal } = useChart();
  
  const [fontsLoaded] = useFonts({ HamburgSymbols: require('../../assets/fonts/HamburgSymbols.ttf') });

  // Altura real da matriz (em tela larga), usada para limitar a lista.
  const [matrixHeight, setMatrixHeight] = useState(0);

  const [aspectViewMode, setAspectViewMode] = useState<'list' | 'matrix'>('list');

  // Estado do modal de explicação
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedData, setSelectedData] = useState<any>(null);

  const openExplanation = (explanation: any) => {
    if (!isExplanationAvailable(explanation)) return;
    setSelectedData(explanation);
    setModalVisible(true);
  };

  const planetas = buildPlanets(mapaNatal);
  const casas = buildHouses(mapaNatal);
  const aspects = buildAspects(mapaNatal?.aspects ?? []);

  const info = mapaNatal?.chart_information;
  if (!info) return null;

  const { latitude, longitude } = convertLatLng(info.lat, info.lng);

  const formatted = formatAstroDate(
    info.iso_formatted_local_datetime,
    info.iso_formatted_utc_datetime,
    info.tz_str
  );

  const tamanhoFonteTabela = 12;
  const tamanhoFonteAspectos = 15;

  // Dados no formato esperado pelo astrologyExplanation
  const astroData = buildAstrologyData(mapaNatal);
  const pointKeys = Object.keys(astroData.astrologicalPoints);

  // Altura do painel de aspectos em tela larga: cabe na janela.
  // Ajuste o 200 conforme a altura do que fica acima/abaixo (header, abas...).
  const aspectPanelSize = Math.max(320, winH - 200);

  const chartContent = (
    <ChartWithInfo mapaPrincipal={mapaNatal} fitHeight={isWide} maxSize={isWide ? 2000 : 700} />
  );

  // Lista de aspectos (reutilizada em tela estreita e larga)
  const aspectList = aspects.map((a: any, idx: number) => {
    const fromPoint = ASTROLOGICAL_POINTS_MAP[a.fromId];
    const toPoint = ASTROLOGICAL_POINTS_MAP[a.toId];
    const aspectMeta = ASPECTS.find(item => item.aspect_degree === a.aspect);
    const aspectFontFamily = aspectMeta?.fontFamily === "normal" ? undefined : "HamburgSymbols";    
    const explanation = explainAspect(astroData, a.rawAspect);

    return (
      <ExplainableRow
        key={idx}
        explanation={explanation}
        onOpen={openExplanation}
        rowStyle={styles.aspectRow}
        styles={styles}
        theme={theme}
      >
        <View style={styles.aspectGroupLeft}>
          <View style={styles.aspectItemContainer}>
            <TableText fontSize={tamanhoFonteAspectos} style={styles.aspectSymbolCol}>
              {fromPoint?.symbol}
            </TableText>
            <TableText fontSize={tamanhoFonteAspectos} style={styles.aspectNameColLeft}>
              {fromPoint?.name}
            </TableText>
          </View>
        </View>

        <TableText
  fontSize={tamanhoFonteAspectos}
  style={[
  styles.aspectSymbolCenter,
  {
    color: a.color === "text" ? theme.colors.text : a.color,
    fontFamily: getAspectFont(a.aspect),
  },
]}
>
  {a.simbolo}
</TableText>

        <View style={styles.aspectGroupRight}>
          <View style={styles.aspectItemContainer}>
            <TableText fontSize={tamanhoFonteAspectos} style={styles.aspectSymbolCol}>
              {toPoint?.symbol}
            </TableText>
            <TableText fontSize={tamanhoFonteAspectos} style={styles.aspectNameColRight}>
              {toPoint?.name}
            </TableText>
          </View>
        </View>
      </ExplainableRow>
    );
  });

  const includeAngles = !mapaNatal.chart_information.unknownTime;

  const secoes = (
    <>
      {/* Seção Planetas */}
      <AccordionSectionCustom title="Planetas" styles={styles} theme={theme}>
        {fontsLoaded ? (
          <View style={styles.table}>
            {planetas.map((planeta: any, index: number) => {
              const planetKey = planeta.key ?? planeta.id ?? pointKeys[index];
              const explanation = explainPlanet(astroData, planetKey);

              return (
                <ExplainableRow
                  key={index}
                  explanation={explanation}
                  onOpen={openExplanation}
                  rowStyle={styles.row}
                  styles={styles}
                  theme={theme}
                >
                  <TableText fontSize={tamanhoFonteTabela} style={styles.symbol}>{planeta.simbolo}</TableText>
                  <TableText fontSize={tamanhoFonteTabela} style={styles.planetName}>{planeta.nome}</TableText>
                  <TableText fontSize={tamanhoFonteTabela} style={styles.degree}>{planeta.graus}</TableText>
                  <TableText fontSize={tamanhoFonteTabela} style={styles.retro}>{planeta.retrograde}</TableText>
                  <TableText fontSize={tamanhoFonteTabela} style={styles.signName}>{planeta.signo}</TableText>
                  <TableText fontSize={tamanhoFonteTabela} style={styles.signSymbol}>{planeta.simboloSigno}</TableText>
                  <TableText fontSize={tamanhoFonteTabela} style={styles.planetHouse}>CS{String(planeta.casa).padStart(2, '0')}</TableText>
                </ExplainableRow>
              );
            })}
          </View>
        ) : (
          <Text style={styles.loadingText}>Carregando fontes...</Text>
        )}
      </AccordionSectionCustom>

      {/* Seção Casas */}
      {mapaNatal.chart_information.unknownTime ? null : (
        <AccordionSectionCustom title="Casas" styles={styles} theme={theme}>
          {fontsLoaded ? (
            <View style={styles.table}>
              {casas.map((house: any, index: number) => {
                const explanation = explainHouse(astroData, index + 1);

                return (
                  <ExplainableRow
                    key={index}
                    explanation={explanation}
                    onOpen={openExplanation}
                    rowStyle={styles.row}
                    styles={styles}
                    theme={theme}
                  >
                    <TableText fontSize={tamanhoFonteTabela} style={styles.symbol}>{house.simbolo}</TableText>
                    <TableText fontSize={tamanhoFonteTabela} style={styles.planetName}>{house.nome}</TableText>
                    <TableText fontSize={tamanhoFonteTabela} style={styles.degree}>{house.graus}</TableText>
                    <View style={styles.retro} />
                    <TableText fontSize={tamanhoFonteTabela} style={styles.signName}>{house.signo}</TableText>
                    <TableText fontSize={tamanhoFonteTabela} style={styles.signSymbol}>{house.simboloSigno}</TableText>
                    <View style={styles.planetHouse} />
                  </ExplainableRow>
                );
              })}
            </View>
          ) : (
            <Text style={styles.loadingText}>Carregando fontes...</Text>
          )}
        </AccordionSectionCustom>
      )}

      {/* Seção Aspectos */}
      <AccordionSectionCustom
        title="Aspectos"
        styles={styles} theme={theme}
        //
        // Em tela larga mostramos matriz + lista juntas, então o toggle some.
        headerRight={
          isWide ? undefined : (
            <View style={styles.toggleIconsContainer}>
              <TouchableOpacity
                onPress={() => setAspectViewMode('list')}
                style={[styles.iconButton, aspectViewMode === 'list' && styles.iconButtonActive]}
              >
                <MaterialIcons
                  name="view-list"
                  size={20}
                  color={aspectViewMode === 'list'
  ? theme.colors.primary
  : theme.colors.textSecondary}
                />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setAspectViewMode('matrix')}
                style={[styles.iconButton, aspectViewMode === 'matrix' && styles.iconButtonActive]}
              >
                <MaterialIcons
                  name="grid-view"
                  size={20}
                  color={aspectViewMode === 'matrix' ? theme.colors.primary
  : theme.colors.textSecondary}
                />
              </TouchableOpacity>
            </View>
          )
        }
      >
        {fontsLoaded ? (
          isWide ? (
            // ===== TELA LARGA: matriz à esquerda, lista rolável à direita =====
            <View style={styles.wideAspectsRow}>
              <View style={styles.wideAspectsLeft}>
                <AspectMatrixScreen
                  aspects={mapaNatal.aspects}
                  includeAngles={includeAngles}
                  maxSize={aspectPanelSize}
                  onSizeChange={setMatrixHeight}
                />
              </View>

              <ScrollView
                style={[styles.wideAspectsRight, { height: matrixHeight || aspectPanelSize }]}
                contentContainerStyle={styles.wideAspectsRightContent}
                nestedScrollEnabled
                showsVerticalScrollIndicator
              >
                {aspectList}
              </ScrollView>
            </View>
          ) : (
            // ===== TELA ESTREITA: alterna entre lista e matriz =====
            <View style={styles.table}>
              <View style={[styles.viewWrapper, aspectViewMode !== 'list' && styles.hiddenView]}>
                {aspectList}
              </View>

              <View style={[styles.viewWrapper, aspectViewMode !== 'matrix' && styles.hiddenView]}>
                <View style={styles.matrixWrapper}>
                  <AspectMatrixScreen
                    aspects={mapaNatal.aspects}
                    includeAngles={includeAngles}
                  />
                </View>
              </View>
            </View>
          )
        ) : (
          <Text style={styles.loadingText}>Carregando fontes...</Text>
        )}
      </AccordionSectionCustom>

      {/* Modal de explicação */}
      <AstrologyExplanationModal
        visible={modalVisible}
        data={selectedData}
        onClose={() => setModalVisible(false)}
      />
    </>
  );

  return <ResponsiveScreen left={null} right={chartContent} bottom={secoes} scrollContent />;
}

const createStyles = (theme: any) => StyleSheet.create({
  loadingText: {
    padding: 10,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
  accordionContainer: {
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    backgroundColor: theme.colors.card,
    marginVertical: 4,
    borderRadius: 8,
    overflow: 'hidden',
    marginHorizontal: 10,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  accordionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 10,
    backgroundColor: theme.colors.surface,
  },
  accordionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  accordionArrow: {
    marginRight: 6,
  },
  accordionTitleText: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.text,
  },
  accordionHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  accordionBody: {
    paddingVertical: 5,
  },
  toggleIconsContainer: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  iconButton: {
    padding: 6,
    borderRadius: 4,
    backgroundColor: theme.colors.surface,
  },
  iconButtonActive: {
  borderWidth: 1,
  borderColor: theme.colors.primary,
},
  viewWrapper: {
    width: '100%',
  },
  hiddenView: {
    display: 'none',
  },
  matrixWrapper: {
    paddingVertical: 0,
    alignItems: 'center',
  },
  table: {
    paddingVertical: 10,
    paddingHorizontal: 10,
    width: '100%',
  },

  // ===== Layout de aspectos em tela larga =====
  wideAspectsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 10,
    paddingHorizontal: 10,
    width: '100%',
  },
  wideAspectsLeft: {
    flex: 1,
    alignItems: 'center',
  },
  wideAspectsRight: {
    flex: 1,
  },
  wideAspectsRightContent: {
    paddingRight: 4,
  },

  // Base compartilhada: mesma geometria com ou sem explicação.
  rowBase: {
    paddingVertical: 5,
    paddingHorizontal: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  rowClickable: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
  },
  infoIcon: {
    marginLeft: 6,
  },
  // Mesmo espaço do ícone (6 + 16) para linhas sem explicação.
  infoPlaceholder: {
    width: 22,
  },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'nowrap',
    gap: 4,
    marginBottom: 5,
  },
  aspectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    marginBottom: 6,
  },
  aspectGroupLeft: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    justifyContent: 'flex-start',
    paddingRight: 4,
  },
  aspectGroupRight: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    justifyContent: 'flex-start',
    paddingLeft: 4,
  },
  aspectItemContainer: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
  },
  aspectSymbolCol: {
    width: 30,
    fontFamily: 'HamburgSymbols',
    textAlign: 'center',
    color: theme.colors.text
  },
  aspectNameColLeft: {
    flex: 1,
    minWidth: 0,
    textAlign: 'left',
    color: theme.colors.text
  },
  aspectNameColRight: {
    flex: 1,
    minWidth: 0,
    textAlign: 'left',
    color: theme.colors.text
  },
  aspectSymbolCenter: {
    width: 36,
    fontFamily: 'HamburgSymbols',
    textAlign: 'center',
  },
  symbol: {
    flex: 0.4,
    fontFamily: 'HamburgSymbols',
    textAlign: 'left',
    color: theme.colors.text
  },
  planetName: {
    flex: 1.8,
    textAlign: 'left',
    color: theme.colors.text
  },
  planetHouse: {
    flex: 1.8,
    textAlign: 'center',
    color: theme.colors.text
  },
  degree: {
    flex: 1.5,
    textAlign: 'center',
    color: theme.colors.degree,
  },
  retro: {
    flex: 0.4,
    textAlign: 'left',
    color: theme.colors.text
  },
  signName: {
    flex: 1.5,
    textAlign: 'left',
    marginLeft: 2,
    color: theme.colors.text
  },
  signSymbol: {
    flex: 0.4,
    fontFamily: 'HamburgSymbols',
    textAlign: 'left',
    color: theme.colors.text
  },
});
