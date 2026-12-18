import { useState, useEffect, useRef, useMemo } from 'react';
import { useFonts } from 'expo-font';
import { ScrollView, Text, StyleSheet, TouchableOpacity, View, RefreshControl, TextStyle, StyleProp, useWindowDimensions} from 'react-native';
import { useChart } from '../contexts/ChartContext';
import { useUser } from '../contexts/UserContext';
import SelectDateTime from '../components/SelectDateTime';
import SelectPlace, { PlaceForm } from '../components/SelectPlace';
import { MaterialIcons } from '@expo/vector-icons';
import { buildPlanets, buildHouses } from '../utils/astroTransform';
import generateChart from '../services/chartService';
import { showErrorToast, showWarningToast } from '../utils/toast';
import ChartWithInfo from '../components/ChartWithInfo';
import { AstroDate, AstroDateForm, addHours, dateNumberToString, dateStringToNumber, addDays, parseDateTime } from '../utils/dateUtils';
import { useLayoutMode } from '../hooks/useLayoutMode';
import ResponsiveScreen from '../components/ResponsiveScreen';
import { useTheme } from '../contexts/ThemeContext';

type TableTextProps = {
  style?: StyleProp<TextStyle>;
  children: React.ReactNode;
  fontSize: number;
};

const TableText = ({ style, children, fontSize } : TableTextProps) => (
  <Text 
    style={[style, { fontSize: fontSize }]} 
    numberOfLines={1} 
  >
    {children}
  </Text>
);

let todayStore: { mainDate: AstroDate; mainPlace: PlaceForm } | null = null;
let lastRequestKey: string | null = null;   // última requisição com sucesso
let inFlightKey: string | null = null;      // requisição em andamento

const buildKey = (d: AstroDate, p: PlaceForm) =>
  [d.year, d.month, d.day, d.hour, d.minute, p.latitude, p.longitude, p.timezone].join('|');

export default function TodayScreen() {

    const { theme, isDark } = useTheme();

    const styles = StyleSheet.create({
  
  container: { flex: 1, padding: 10 },
  button: { backgroundColor: theme.colors.primary, padding: 12, borderRadius: 8, marginBottom: 20, alignItems: "center", justifyContent: "center",},
  buttonText: { color: '#fff', fontWeight: 'bold' },
  chartContainer: { width: '100%', 
    // alignItems: 'center' 
  },
  quickActions: { flexDirection: 'row', gap: 5, marginBottom: 10 },
  quickButton: { flex: 1, backgroundColor: theme.colors.text, paddingVertical: 10, borderRadius: 8, alignItems: "center", justifyContent: "center", },
  quickButtonText: { color: theme.colors.background, fontWeight: "600",},

table: { 
    paddingVertical: 10,
    width: '100%' 
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'nowrap', 
    gap: 2, 
    marginBottom: 5, 
  },

  // Os valores de 'flex' abaixo ditam a proporção da coluna (verticalidade da tabela)
  symbol: {
    flex: 0.5, 
    fontFamily: "HamburgSymbols",
    textAlign: 'left',
  },
  planetName: {
    flex: 2, 
    textAlign: "left"
  },
  degree: {
    flex: 2, 
    textAlign: 'center',
    color: theme.colors.degree
  },
  retro: {
    flex: 0.5, 
    textAlign: "left",
  },
  signName: {
    flex: 2, 
    textAlign: "left"
  },
  signSymbol: {
    flex: 0.5,
    fontFamily: "HamburgSymbols",
    textAlign: 'left',
  },
  sobreposto: {
    color: 'green'
  },
  iconBtn: { alignItems: 'center', justifyContent: 'center', paddingTop: 8 },
wideRoot: { flex: 1, flexDirection: 'row' },
wideLeft: { flex: 1 },
wideRight: { flex: 1, padding: 10 },
});
    // const { width: winW, height: winH } = useWindowDimensions();
    // const isWide = winW >= 900 && winW > winH;   // web/tablet horizontal

    const { isWide, height: winH } = useLayoutMode();

    const [fontsLoaded] = useFonts({HamburgSymbols: require('../../assets/fonts/HamburgSymbols.ttf'),});

    const { user } = useUser();
    const { mapaTransito, setMapaTransito, mapaNatal } = useChart();
    const [ isSaving, setIsSaving] = useState(false);
    const [ refreshing, setRefreshing ] = useState(false);

    const onRefresh = () => {
        setRefreshing(true);
        resetParametros();
        setRefreshing(false);
    };

    const resetParametros = () => {

        console.log('[RESET PARAMETROS] Executou', {
        dataAtual: mainDate,
        horarioAgora: new Date().toISOString(),
    });

        const now = new Date();
        
        const initialDate: AstroDate = {
        day: now.getDate(),
        month: now.getMonth() + 1,
        year: now.getFullYear(),
        hour: now.getHours(),
        minute: now.getMinutes(),
        };

        setMainDate(initialDate);
        setEditingDate(dateNumberToString(initialDate));
        setIsEditing(false);
    };

    const now = new Date();

    const initialDate: AstroDate = {
        day: now.getDate(),
        month: now.getMonth() + 1,
        year: now.getFullYear(),
        hour: now.getHours(),
        minute: now.getMinutes(),
    };

    const [mainDate, setMainDate] = useState<AstroDate>(() => todayStore?.mainDate ?? initialDate);

    const [editingDate, setEditingDate] = useState<AstroDateForm>(
        () => dateNumberToString(todayStore?.mainDate ?? initialDate)
    );

    const [mainPlace, setMainPlace] = useState<PlaceForm>(() => todayStore?.mainPlace ?? {
    id: "1",
    type: mapaNatal?.chart_information.typePlace ?? "",
    place: mapaNatal?.chart_information.local ?? "",
    latitude: mapaNatal?.chart_information.lat?.toString() ?? "0",
    longitude: mapaNatal?.chart_information.lng?.toString() ?? "0",
    timezone: mapaNatal?.chart_information.tz_str ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
    });

    // mantém o store sincronizado
    useEffect(() => {
    todayStore = { mainDate, mainPlace };
    }, [mainDate, mainPlace]);

    const updateMainDate = (date: Date) => {

        handleCancel();

        const updateDate: AstroDate = {
        day: date.getDate(),
        month: date.getMonth() + 1,
        year: date.getFullYear(),
        hour: date.getHours(),
        minute: date.getMinutes(),
        }
        
        setMainDate(updateDate);
        setEditingDate(dateNumberToString(updateDate));
    };

    const updateMainDateNew = (date: AstroDate) => {
    
        handleCancel();
        setMainDate(date);
        setEditingDate(dateNumberToString(date));

    };

    const [isEditing, setIsEditing] = useState(false);
    const [mostrarSobreposicao, setMostrarSobreposicao] = useState(false);

    const gerarMapaTransitos = async () => {

        const result = dateNumberToString(mainDate);
        if (!user) return false;
        
        //const result = dateNumberToString(mainDate)

        if (user) {
            
        const dados = await generateChart("Hoje & Previsões", result.year, result.month, result.day, result.hour, result.minute, mainPlace.latitude, mainPlace.longitude, mainPlace.timezone, mainPlace.place, false, mainPlace.type);
        //if(dados){setMapaTransito(dados.astroMap);}
        if (dados?.success) {
            const { astroMap, dstStatus } = dados.data;

            // Salve ou utilize o mapa normalmente.
            setMapaTransito(astroMap);

            if (dstStatus === "nonexistent_time") {
            console.log("Mostrar toast de horário inexistente.")
            showWarningToast('Atenção!', 
            'O horário informado não existiu nessa data devido à mudança de horário de verão. ' +
            'Utilizamos uma interpretação alternativa para calcular o mapa.');
            } else if (dstStatus === "ambiguous_time") {
            showWarningToast('Atenção!',
            'O horário informado ocorreu duas vezes nessa data. ' +
            'Selecionamos uma das ocorrências para calcular o mapa.');
            }
        }

        else {

            //showErrorToast('Erro!','Não foi possível gerar o mapa, tente novamente mais tarde!')
            if (dados?.error === "timeout") {
            showErrorToast(
                "Tempo esgotado!",
                "A consulta demorou mais que o esperado. Tente novamente."
            );
            } else if (dados?.error === "http") {
            showErrorToast(
                `Erro HTTP ${dados?.status}`,
                "Não foi possível processar sua solicitação."
            );
            } else {
            showErrorToast(
                "Erro inesperado",
                "Não foi possível gerar o mapa. Tente novamente mais tarde."
            );
            }

            return;

        }

        }
    };


    useEffect(() => {
    if (!user) return;

    const key = buildKey(mainDate, mainPlace);

    // já temos esse resultado no contexto → não chama a API
    if (key === lastRequestKey && mapaTransito) return;

    // mesma requisição já em andamento → não duplica
    if (key === inFlightKey) return;

    inFlightKey = key;
    gerarMapaTransitos()
        .then(ok => { if (ok) lastRequestKey = key; }) // só marca em caso de sucesso, assim erros permitem retry
        .finally(() => { if (inFlightKey === key) inFlightKey = null; });

    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user, mainDate, mainPlace]);

    useEffect(() => {
    if (!user) {
        todayStore = null;
        lastRequestKey = null;
        inFlightKey = null;
    }
    }, [user]);


    const handleSave = () => {
        
        const result = parseDateTime(editingDate);
        const newDate = dateStringToNumber(editingDate)

        if (result.isValid) {
        setIsEditing(false)
        const changed = JSON.stringify(mainDate) !== JSON.stringify(newDate);
        if (!changed) { return; }
        setMainDate(newDate);
        }
        
    }

    const handleCancel = () => { 
        setIsEditing(false);
        setEditingDate(dateNumberToString(mainDate));
    }

  const planetasNatal = buildPlanets(mapaNatal);
  const planetasTransito = buildPlanets(mapaTransito);
  const casasNatal = buildHouses(mapaNatal);
  const casasTransito = buildHouses(mapaTransito);
  
  const natalMap = new Map(planetasNatal.map(p => [p.nome, p]));
  const planetasCombinados = planetasTransito.map((p) => {
    const natal = natalMap.get(p.nome);

    return {
      ...p,

      natalSimbolo: natal?.simbolo,
      natalNome: natal?.nome,
      natalGraus: natal?.graus,
      natalSigno: natal?.signo,
      natalSimboloSigno: natal?.simboloSigno,
      natalRetrograde: natal?.retrograde,
    };
  });

  const pontosNatal = [
  ...planetasNatal,
  ...casasNatal
    .filter((p) => ["Ascendente", "Meio do Céu"].includes(p.nome))
    .map((p) => ({
      ...p,
      retrograde: false,
    })),
  ];

  const natalMap2 = new Map(pontosNatal.map((p) => [p.nome, p]));

  const pontosTransito = [
    ...planetasTransito,
    ...casasTransito
      .filter((p) => ["Ascendente", "Meio do Céu"].includes(p.nome))
      .map((p) => ({
        ...p,
        retrograde: false,
      })),
  ];

  const pointsCombinados = pontosTransito.map((p) => {
    const natal = natalMap2.get(p.nome);

    return {
      ...p,
      natalSimbolo: natal?.simbolo,
      natalNome: natal?.nome,
      natalGraus: natal?.graus,
      natalSigno: natal?.signo,
      natalSimboloSigno: natal?.simboloSigno,
      natalRetrograde:
        natal && "retrograde" in natal ? natal.retrograde : false,
    };
  });

  const pontosExibidos =
    mostrarSobreposicao && mapaNatal?.chart_information.unknownTime
      ? planetasCombinados
      : pointsCombinados;


  // 1. Definimos o tamanho global da fonte baseado no estado da sobreposição
  // Se estiver mostrando tudo (10 colunas), a fonte cai para 10. Se for o padrão (6 colunas), fica 15.
  const tamanhoFonteTabela = mostrarSobreposicao ? 10 : 15;

// ---------- BLOCO 1 ----------
const bloco1 = (
<>
    <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
    <View style={{ flex: 9 }}>
        <SelectDateTime form={editingDate} setForm={setEditingDate} editable={isEditing} />
    </View>
    {isEditing ? (
        <View style={{ flexDirection: 'row', gap: 12 }}>
        <TouchableOpacity onPress={handleCancel} style={styles.iconBtn}>
            <MaterialIcons name="close" size={30} color={theme.colors.text} />
        </TouchableOpacity>
        <TouchableOpacity onPress={handleSave} style={styles.iconBtn}>
            <MaterialIcons name="check" size={30} color={theme.colors.text}/>
        </TouchableOpacity>
        </View>
    ) : (
        <TouchableOpacity onPress={() => setIsEditing(true)} style={[styles.iconBtn, { flex: 1 }]}>
        <MaterialIcons name="edit" size={30} color={theme.colors.text} />
        </TouchableOpacity>
    )}
    </View>

    <SelectPlace form={mainPlace} setForm={setMainPlace} editable={!isEditing} />

    <View style={styles.quickActions}>
    <TouchableOpacity style={styles.quickButton} onPress={() => updateMainDateNew(addDays(mainDate, -1))}>
        <Text style={styles.quickButtonText}>-1d</Text>
    </TouchableOpacity>
    <TouchableOpacity style={styles.quickButton} onPress={() => updateMainDateNew(addHours(mainDate, -1))}>
        <Text style={styles.quickButtonText}>-1h</Text>
    </TouchableOpacity>
    <TouchableOpacity style={styles.quickButton} onPress={() => updateMainDate(new Date())}>
        <Text style={styles.quickButtonText}>Agora</Text>
    </TouchableOpacity>
    <TouchableOpacity style={styles.quickButton} onPress={() => updateMainDateNew(addHours(mainDate, 1))}>
        <Text style={styles.quickButtonText}>+1h</Text>
    </TouchableOpacity>
    <TouchableOpacity style={styles.quickButton} onPress={() => updateMainDateNew(addDays(mainDate, 1))}>
        <Text style={styles.quickButtonText}>+1d</Text>
    </TouchableOpacity>
    </View>

    {mapaNatal && mapaTransito && (
    <TouchableOpacity style={styles.button} onPress={() => setMostrarSobreposicao(!mostrarSobreposicao)}>
        <Text style={styles.buttonText}>
        {mostrarSobreposicao ? "Ver Apenas Mapa do Dia" : "Comparar com Meu Mapa Natal"}
        </Text>
    </TouchableOpacity>
    )}
</>
);

// ---------- GRÁFICO ----------
const chartContent = mostrarSobreposicao ? (
  mapaNatal && mapaTransito ? (
    <ChartWithInfo
      mapaPrincipal={mapaNatal}
      mapaSecundario={mapaTransito}
      transits={mapaTransito.chart_information.iso_formatted_utc_datetime}
      fitHeight={isWide} maxSize={isWide ? 2000 : 700}
    />
    
  ) : (
    <Text>Dados insuficientes para gerar a sobreposição.</Text>
  )
) : mapaTransito ? (
  <ChartWithInfo mapaPrincipal={mapaTransito} fitHeight={isWide} maxSize={isWide ? 2000 : 700} />
) : (
  <Text>Nenhum mapa do dia foi gerado!</Text>
);

// ---------- TABELA ----------
const tabela = fontsLoaded ? (
  <View style={styles.table}>
    {pontosExibidos.map((planeta, index) => (
      <View key={index} style={styles.row}>
        {mostrarSobreposicao ? (
          <>
            <TableText fontSize={tamanhoFonteTabela} style={[styles.symbol, {color: theme.colors.text}]}>{planeta.natalSimbolo}</TableText>
            <TableText fontSize={tamanhoFonteTabela} style={[styles.planetName,{color: theme.colors.text}]}>{planeta.natalNome}</TableText>
            <TableText fontSize={tamanhoFonteTabela} style={styles.degree}>{planeta.natalGraus}</TableText>
            <TableText fontSize={tamanhoFonteTabela} style={[styles.retro, {color: theme.colors.text}]}>{planeta.natalRetrograde}</TableText>
            <TableText fontSize={tamanhoFonteTabela} style={[styles.signName, {color: theme.colors.text}]}>{planeta.natalSigno}</TableText>
            <TableText fontSize={tamanhoFonteTabela} style={[styles.signSymbol, {color: theme.colors.text}]}>{planeta.natalSimboloSigno}</TableText>
            <TableText fontSize={tamanhoFonteTabela} style={[styles.degree, styles.sobreposto]}>{planeta.graus}</TableText>
            <TableText fontSize={tamanhoFonteTabela} style={[styles.retro, styles.sobreposto]}>{planeta.retrograde}</TableText>
            <TableText fontSize={tamanhoFonteTabela} style={[styles.signName, styles.sobreposto]}>{planeta.signo}</TableText>
            <TableText fontSize={tamanhoFonteTabela} style={[styles.signSymbol, styles.sobreposto]}>{planeta.simboloSigno}</TableText>
          </>
        ) : (
          <>
            <TableText fontSize={tamanhoFonteTabela} style={[styles.symbol, {color: theme.colors.text}]}>{planeta.simbolo}</TableText>
            <TableText fontSize={tamanhoFonteTabela} style={[styles.planetName,{color: theme.colors.text}]}>{planeta.nome}</TableText>
            <TableText fontSize={tamanhoFonteTabela} style={styles.degree}>{planeta.graus}</TableText>
            <TableText fontSize={tamanhoFonteTabela} style={[styles.retro, {color: theme.colors.text}]}>{planeta.retrograde}</TableText>
            <TableText fontSize={tamanhoFonteTabela} style={[styles.signName, {color: theme.colors.text}]}>{planeta.signo}</TableText>
            <TableText fontSize={tamanhoFonteTabela} style={[styles.signSymbol, {color: theme.colors.text}]}>{planeta.simboloSigno}</TableText>
          </>
        )}
      </View>
    ))}
  </View>
) : (
  <Text>Carregando fontes...</Text>
);

const refresh = <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />;

// ---------- LAYOUT ----------
if (isWide) {
  return (
  <ResponsiveScreen
    left={bloco1}
    right={chartContent}
    bottom={tabela}
    refreshControl={refresh}
    scrollContent
  />
);
}

return (
  <ScrollView style={styles.container} refreshControl={refresh}>
    {bloco1}
    <View style={styles.chartContainer}>{chartContent}</View>
    {tabela}
  </ScrollView>
);
}


