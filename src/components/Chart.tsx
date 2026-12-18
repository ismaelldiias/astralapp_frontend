import React, { useState } from 'react';
import { Pressable, LayoutChangeEvent } from 'react-native';
import { Text as SvgText } from "react-native-svg";
import Svg, { Circle, Line, Text, Path, G, Image as SvgImage } from 'react-native-svg';
import { SIGNS, PLANETS_MAP, ASPECTS_DEGREE_MAP, ASTROLOGICAL_POINTS_MAP } from '../constants/astrology';
import { AstroMap, PlanetKey } from '../contexts/ChartContext';
import { useFonts } from 'expo-font';
import { useTheme } from "../contexts/ThemeContext";

type ChartProps = {
  mapaPrincipal: AstroMap;
  mapaSecundario?: AstroMap;
  size: number; // lado do quadrado em pixels
};

// Cria um "pedaço de pizza" no SVG.
function describeArc(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  
  const start = getCoords(cx, cy, r, endAngle);
  const end = getCoords(cx, cy, r, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1'; //Define se o arco é pequeno ou grande
  
  /* Comandos SVG: M = move, L = line, A = arc, Z = close path */
  const d = [
    'M',cx,cy, // move pro centro
    'L',start.x,start.y, // linha até início do arco
    'A',r,r,0,largeArcFlag,0,end.x,end.y, // arco
    'Z' // fecha forma
  ].join(' ');
  return d;

}

// Converte um ângulo de círculo em coordenadas X e Y; ela pega centro do círculo, raio, ângulo e transforma em posição x e y
function getCoords(cx: number, cy: number, r: number, angle: number) {
  
  const rad = (angle - 90) * Math.PI / 180; //converte graus para radianos, para ser usado em Math.cos e Math.sin
  
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad)
  };

}

const signoColors = [
  '#FF5555', // Áries
  '#55FF55', // Touro
  '#FFFF55', // Gêmeos
  '#5555FF', // Câncer
  '#FF5555', // Leão
  '#55FF55', // Virgem
  '#FFFF55', // Libra
  '#5555FF', // Escorpião
  '#FF5555', // Sagitário
  '#55FF55', // Capricórnio
  '#FFFF55', // Aquário
  '#5555FF', // Peixes
];

// Espaço lógico fixo: todas as medidas abaixo são "unidades do viewBox",
// não pixels. O SVG inteiro é esticado/encolhido para caber no pai.
const VIEWBOX = 380;
const DESIGN_SIZE = 300;            // equivale ao antigo svgSize no celular
const canvasSize = VIEWBOX;
const centerX = VIEWBOX / 2;
const centerY = VIEWBOX / 2;
const outerRadius = DESIGN_SIZE / 2 - 20;  // 130
const innerRadius = outerRadius - 80;      // 50

const ASPECTS_IGNORED_POINT_IDS = [12, 23, 17, 18]; // Nodo Norte, Quíron, Ascendente, MC

// Tipagem para planeta
type Planeta = {
  nome: string;
  grau: number; // já convertido pro mapa
  abs_pos: number; // grau absoluto real 0-360
  house: string; // 1-12
  displayAngle?: number;
};


// Transforma uma posição ABSOLUTA do zodíaco em uma posição RELATIVA ao Ascendente.
function relativeAngle(planet_abs: number, ascendant: number){

  let relativeAngle = planet_abs - ascendant;
  return relativeAngle;

}

// Reorganiza a ordem dos signos para que o signo da Casa 1 apareça primeiro.
function reorganizateNumbers(firstHouseNum: number): number[]{

    let numbers = [0,1,2,3,4,5,6,7,8,9,10,11]
    let aux : number[] = []

    aux = aux.concat(numbers.slice(firstHouseNum,12),numbers.slice(0,firstHouseNum))
    aux = aux.reverse()
    return aux
 
}


export default function Chart({ mapaPrincipal, mapaSecundario, size }: ChartProps) {

  const { theme, isDark } = useTheme();

  const firstHouseNum = mapaPrincipal?.first_house?.sign_num
  const housesReorganizated : number[] = reorganizateNumbers(firstHouseNum ?? 0)
  const planetList: (keyof PlanetKey)[] = ["sun","moon","mercury","venus","mars","jupiter","saturn","uranus","neptune","pluto","chiron","true_node",];

  const grauEquilibrador = mapaPrincipal.chart_information.unknownTime ? 270 - mapaPrincipal?.first_house?.abs_pos : 270; //270

  const houses = [
    mapaPrincipal?.first_house?.abs_pos,
    mapaPrincipal?.second_house?.abs_pos,
    mapaPrincipal?.third_house?.abs_pos,
    mapaPrincipal?.fourth_house?.abs_pos,
    mapaPrincipal?.fifth_house?.abs_pos,
    mapaPrincipal?.sixth_house?.abs_pos,
    mapaPrincipal?.seventh_house?.abs_pos,
    mapaPrincipal?.eighth_house?.abs_pos,
    mapaPrincipal?.ninth_house?.abs_pos,
    mapaPrincipal?.tenth_house?.abs_pos,
    mapaPrincipal?.eleventh_house?.abs_pos,
    mapaPrincipal?.twelfth_house?.abs_pos
  ]

    const aspects = mapaPrincipal.aspects;

    const SHOW_DEFAULT_ASPECTS_ONLY = true;

    const [fontsLoaded] = useFonts({HamburgSymbols: require('../../assets/fonts/HamburgSymbols.ttf'),});

    const [boxSize, setBoxSize] = useState(0);

    const handleLayout = (e: LayoutChangeEvent) => {
        const { width, height } = e.nativeEvent.layout;
        // usa o menor lado para o círculo caber sem cortar
        setBoxSize(Math.min(width, height || width));
    };

    
  // --------------------------------------------------------------------------------

  const baseAsc = mapaPrincipal?.first_house?.abs_pos ?? 0;
  const secondaryAsc = mapaSecundario?.first_house?.abs_pos ?? 0;
  const secondaryOffset = baseAsc - secondaryAsc;

  type PlanetInput = {
    name: string;
    abs: number; // 0–360
  };

  function normalize360(v: number) {return ((v % 360) + 360) % 360;}

  /*Transforma qualquer ângulo para o espaço linear [start, start + 360]*/
  function mapToHouseSpace(abs: number, start: number) {
    let norm = normalize360(abs);
    let s = normalize360(start);
    if (norm < s) norm += 360;
    return norm;
  }

  function resolvePlanetCollisionsInHouse(houseIndex: number, start: number, end: number, planets: PlanetInput[], minDistance = 6) {
    
    const s = normalize360(start);
    let e = normalize360(end);
    if (e <= s) e += 360;
    const span = e - s;

    const cuspPadding = 2;
    const innerStart = s + cuspPadding;
    const innerEnd = e - cuspPadding;

    // 1. Projeta os planetas no espaço linear da casa E DEPOIS ordena
    let adjusted = planets.map(p => ({...p, pos: mapToHouseSpace(p.abs, s)})).sort((a, b) => a.pos - b.pos);
    adjusted = adjusted.map(p => ({...p, pos: Math.min(innerEnd, Math.max(innerStart, p.pos))}));

    let changed = true;
    let iteration = 0;
    const maxIterations = 30; // Aumentado para garantir convergência em clusters densos

    while (changed && iteration < maxIterations) {
      changed = false;
      iteration++;

      // Passo 1: Empurra para frente (Left-to-Right)
      for (let i = 1; i < adjusted.length; i++) {
        const prev = adjusted[i - 1];
        const curr = adjusted[i];
        if (curr.pos - prev.pos < minDistance) {
          curr.pos = Math.min(innerEnd,prev.pos + minDistance);
          changed = true;
        }
      }

      // Passo 2: Se o último estourar o fim da casa, empurra de volta para dentro
      if (adjusted.length > 0 && adjusted[adjusted.length - 1].pos > innerEnd) {
        adjusted[adjusted.length - 1].pos = innerEnd;
        changed = true;
      }

      // Passo 3: Retropropagação (Right-to-Left) para ajustar o bloco
      for (let i = adjusted.length - 1; i > 0; i--) {
        const curr = adjusted[i];
        const prev = adjusted[i - 1];

        if (curr.pos - prev.pos < minDistance) {
          prev.pos = Math.max(innerStart,curr.pos - minDistance);
          changed = true;
        }
      }

      // Passo 4: Se o primeiro estourar o início da casa, prende ele no início
      if (adjusted.length > 0 && adjusted[0].pos < innerStart) {
        adjusted[0].pos = innerStart;
        changed = true;
      }
    }

    return adjusted.map(p => ({...p,pos: normalize360(p.pos)}));
  }

  function fitPlanetsRecursively(houseIndex: number, start: number, end: number, planets: PlanetInput[], minDistance: number = 6) {

    const resolved = resolvePlanetCollisionsInHouse(houseIndex,start,end,planets,minDistance);

    // verifica se todos respeitam a distância mínima
    let valid = true;

    for (let i = 1; i < resolved.length; i++) {

      const prev = mapToHouseSpace(resolved[i - 1].pos, start);
      const curr = mapToHouseSpace(resolved[i].pos, start);

      if (curr - prev < minDistance) {valid = false; break;}
    }
    
    // se deu certo OU chegou no mínimo possível
    if (valid || minDistance <= 1) {return resolved;}
    return fitPlanetsRecursively(houseIndex,start,end,planets,minDistance - 1);
  }

  function getHouseFromLongitude(
    abs: number,
    houses: number[]
  ): number {

    const normalizedAbs = normalize360(abs);

    for (let i = 0; i < 12; i++) {

      let start = normalize360(houses[i]);
      let end = normalize360(houses[(i + 1) % 12]);

      // lineariza casa que cruza 360
      if (end <= start) {
        end += 360;
      }

      let testAbs = normalizedAbs;

      // lineariza planeta também
      if (testAbs < start) {
        testAbs += 360;
      }

      if (testAbs >= start && testAbs < end) {

        return i + 1;
      }
    }

    //FALLBACK CASA 12
    return 12;
  }


  function debugPlanetsByHouse(mapaDebugado: any, planetList: string[]) {

    type FinalPlanet = {
      nome: string;
      abs_pos: number;
      original_abs_pos: number;
      shift: number;
      house: number;
      displayAngle: number;
    };

    const grouped: Record<number, PlanetInput[]> = {};

    // AGRUPA PLANETAS POR CASA

    for (const key of planetList) {

      const offset = mapaDebugado?._offset ?? 0;
      const abs = normalize360((mapaDebugado?.[key]?.abs_pos ?? 0) + offset);
      // const house = mapaDebugado?.[key]?.house;
      const house = mapaSecundario ? getHouseFromLongitude(abs, houses) : mapaDebugado?.[key]?.house;
      

      if (abs == null || house == null) continue;
      if (!grouped[house]) {grouped[house] = [];}

      grouped[house].push({ name: key,abs,});
    }
    
    // RESULTADO FINAL

    const allFinalPlanets: FinalPlanet[] = [];

    for (let h = 1; h <= 12; h++) {

      const planets = grouped[h];

      if (!planets?.length) continue;

      const start = houses[h - 1] ?? 0;
      const end = h === 12 ? (houses[0] ?? 0) + 360 : (houses[h] ?? 0);
      const resolved = fitPlanetsRecursively(h,start,end,planets,6);

      for (const p of resolved) {

        const original = normalize360(p.abs);
        const finalAbs = normalize360(p.pos); // posição final ajustada
        let delta = finalAbs - original;

        // corrige wrap 360°
        if (delta > 180) delta -= 360;
        if (delta < -180) delta += 360;

        allFinalPlanets.push({
          nome: p.name,
          abs_pos: finalAbs,
          original_abs_pos: original,
          shift: delta,
          house: h,
          displayAngle:grauEquilibrador -relativeAngle(finalAbs,mapaPrincipal?.first_house?.abs_pos ?? 0),
        });
      }
    }

    return allFinalPlanets;
  }

  const adjustedPlanets = debugPlanetsByHouse(mapaPrincipal,planetList);
  console.log('-------------------------------------------------------')
  const adjustedPlanetsSecundario = mapaSecundario
    ? debugPlanetsByHouse(mapaSecundario,
        planetList
      )
    : null;

const getPointAngle = (id: number): number | null => {
  const point = ASTROLOGICAL_POINTS_MAP[id];
  if (!point) return null;

  const asc = mapaPrincipal?.first_house?.abs_pos ?? 0;

  let abs: number | undefined;
  if (point.key === 'ascendant') abs = mapaPrincipal?.first_house?.abs_pos;
  else if (point.key === 'medium_coeli') abs = mapaPrincipal?.tenth_house?.abs_pos;
  else abs = (mapaPrincipal as any)?.[point.key]?.abs_pos;

  if (abs == null) return null;
  return grauEquilibrador - relativeAngle(abs, asc);
};

  return (

     <Pressable style={{ width: size, height: size }}>
        <Svg
            width={size}
            height={size}
            viewBox={`0 0 ${VIEWBOX} ${VIEWBOX}`}
            preserveAspectRatio="xMidYMid meet"
        >

        {/*Divisão dos signos*/ }
        {[...Array(12)].map((_, i) => {
        const startAngle = grauEquilibrador + Number((mapaPrincipal?.first_house?.abs_pos ?? 0) % 30) + 30 * i
        const endAngle = startAngle + 30;
        const path = describeArc(centerX, centerY, outerRadius + 15 , startAngle, endAngle);
        return (
          <Path
            key={i}
            d={path}
            
            fill={
              isDark
                ? theme.colors.background
                : signoColors[housesReorganizated[i]]
            }
            stroke={theme.colors.text}
            strokeWidth="3"
          />
        );
        })}

        {/* Círculo zodiacal externo */}
        <Circle
          cx={centerX}
          cy={centerY}
          r={outerRadius + 15}
          stroke={theme.colors.text}
          strokeWidth="3"
          fill="none"
        />

        {/* Círculo zodiacal meio*/}
        <Circle
          cx={centerX}
          cy={centerY}
          r={outerRadius}
          stroke={theme.colors.text}
          strokeWidth="3"
          fill={theme.colors.background}
        />
        
        {/* Divisões dos graus maiores */}
        {[...Array(72)].map((_, i) => {
          const grau = grauEquilibrador + Number((mapaPrincipal?.first_house?.abs_pos ?? 0) % 30) - 30 + i * 5;
          const start = getCoords(centerX, centerY, outerRadius - 10, grau);
          const end = getCoords(centerX, centerY, outerRadius - 3, grau);
          return (
            <Line
              key={i}
              x1={start.x}
              y1={start.y}
              x2={end.x}
              y2={end.y}
              stroke="gray"
            />
          );
        })}

        {/* Divisões dos graus menores */}
        {[...Array(360)].map((_, i) => {
          const grau = grauEquilibrador + Number((mapaPrincipal?.first_house?.abs_pos ?? 0) % 30) - 30 + i * 1;
          const start = getCoords(centerX, centerY, outerRadius - 5, grau);
          const end = getCoords(centerX, centerY, outerRadius - 3, grau);
          return (
            <Line
              key={i}
              x1={start.x}
              y1={start.y}
              x2={end.x}
              y2={end.y}
              stroke="gray"
            />
          );
        })}

        {/* Divisões das casas */}
        { !mapaPrincipal.chart_information.unknownTime && [...Array(12)].map((_, i) => {
          const grau = grauEquilibrador-relativeAngle(houses[i] ?? 0,mapaPrincipal?.first_house?.abs_pos ?? 0);
          const start = getCoords(centerX, centerY, innerRadius, grau);
          const end = getCoords(centerX, centerY, outerRadius, grau);
          return (
            <Line
              key={i}
              x1={start.x}
              y1={start.y}
              x2={end.x}
              y2={end.y}
              stroke={theme.colors.text}
              strokeWidth="1"
            />
          );
        })}


        {/* Divisões das casas angulares */}
        { !mapaPrincipal.chart_information.unknownTime && [0, 3, 6, 9].map((houseIndex, i) => {
        const grau = grauEquilibrador - relativeAngle(
          houses[houseIndex] ?? 0,
          mapaPrincipal?.first_house?.abs_pos ?? 0
        );

        const start1 = getCoords(centerX, centerY, innerRadius, grau);
        const end1 = getCoords(centerX, centerY, outerRadius, grau);

        const start2 = getCoords(centerX, centerY, outerRadius + 15, grau);
        const end2 = getCoords(centerX, centerY, outerRadius + 25, grau);

        // 🔥 posição do texto
        const { x, y } = getCoords(centerX, centerY, outerRadius + 35, grau);
        const degreeCoordsBottom = getCoords(centerX, centerY + 10, outerRadius + 35, grau);
        const degreeCoordsRight = getCoords(centerX + 15, centerY, outerRadius + 35, grau);
        const degreeCoords = [degreeCoordsBottom, degreeCoordsRight, degreeCoordsBottom, degreeCoordsRight]
        const houseDegreeACDC = Math.floor(mapaPrincipal?.first_house?.abs_pos % 30);
        const houseDegreeICMC = Math.floor(mapaPrincipal?.fourth_house?.abs_pos % 30);
        const houseDegree = [houseDegreeACDC, houseDegreeICMC, houseDegreeACDC, houseDegreeICMC]
        const labels = ['AC','IC','DC','MC']

        return (
          <G key={i}>
            {/* linha interna */}
            <Line
              x1={start1.x}
              y1={start1.y}
              x2={end1.x}
              y2={end1.y}
              stroke={theme.colors.text}
              strokeWidth="3"
            />

            {/* linha externa */}
            <Line
              x1={start2.x}
              y1={start2.y}
              x2={end2.x}
              y2={end2.y}
              stroke={theme.colors.text}
              strokeWidth="3"
            />

            {/* LABEL */}
            <Text
              x={x}
              y={y}
              fontSize="10"
              fontWeight="bold"
              textAnchor="middle"
              alignmentBaseline="middle"
              fill={theme.colors.text}
            >
              {labels[i]}
            </Text>

            <SvgText
              x={degreeCoords[i].x}
              y={degreeCoords[i].y}
              fontSize={6}
              fill="red"
              textAnchor="middle"
            >
              {houseDegree[i]+"º"}
            </SvgText>
          </G>
        );
      })}

        {/* Círculo interno */}
        <Circle
          cx={centerX}
          cy={centerY}
          r={innerRadius}
          stroke={theme.colors.text}
          strokeWidth="3"
          fill={theme.colors.background}
        />

        {/* Planetas Internos*/}
        {adjustedPlanets.map((planet, i) => {
      
        const planetCoords = getCoords(centerX, centerY, outerRadius - 15, planet.displayAngle);
        const degreeCoords = getCoords(centerX, centerY, outerRadius - 25, planet.displayAngle);
        const symbol = PLANETS_MAP[planet.nome.toLowerCase()]?.symbol;
        const signDegree = Math.floor(planet.original_abs_pos % 30);

        return (
          <G key={i}>
            <SvgText
              x={planetCoords.x}
              y={planetCoords.y}
              fontSize={15}
              fontFamily="HamburgSymbols"
              fill={theme.colors.text}
              textAnchor="middle"
              alignmentBaseline="middle"
            >
              {symbol}
            </SvgText>

            <SvgText
              x={degreeCoords.x}
              y={degreeCoords.y}
              fontSize={6}
              fill="red"
              textAnchor="middle"
            >
              {signDegree+"º"}
            </SvgText>
          </G>
        );
      })}

        {/* Planetas Externos */}
        {adjustedPlanetsSecundario && adjustedPlanetsSecundario.map((planet, i) => {
          const planetCoords = getCoords(centerX, centerY, outerRadius + 30, planet.displayAngle);
          const symbol = PLANETS_MAP[planet.nome.toLowerCase()]?.symbol;
          return (
            <G key={i}>
              <SvgText
                x={planetCoords.x}
                y={planetCoords.y}
                fontSize={15}
                fontFamily="HamburgSymbols"
                fill="green"
                textAnchor="middle"
                alignmentBaseline="middle"
              >
                {symbol}
              </SvgText>
            </G>
          );
        })}

        {/* Numeração das casas */}
        {!mapaPrincipal.chart_information.unknownTime && [...Array(12)].map((_, i) => {
          const grau = grauEquilibrador-relativeAngle(houses[i] ?? 0,mapaPrincipal?.first_house?.abs_pos ?? 0) - 15;
          const start = getCoords(centerX, centerY, innerRadius + 10, grau);
          return (
            <G key={i}>
              <SvgText
                x={start.x}
                y={start.y}
                fontSize={6}
                fontFamily="HamburgSymbols"
                fill={theme.colors.text}
                textAnchor="middle"
                alignmentBaseline="middle"
              >
                {i+1}
              </SvgText>
            </G>
          );
        })}



        {/* Seta dos planetas */}
        {planetList.map((_, i) => {
          const grau = grauEquilibrador-relativeAngle(mapaPrincipal?.[planetList[i]]?.abs_pos ?? 0,mapaPrincipal?.first_house?.abs_pos ?? 0)
          const start = getCoords(centerX, centerY, outerRadius - 8, grau);
          const end = getCoords(centerX, centerY, outerRadius - 3, grau);
          return (
            <Line
              key={i}
              x1={start.x}
              y1={start.y}
              x2={end.x}
              y2={end.y}
              stroke="red"
            />
          );
        })}

        {/* Seta dos planetas externos */}
        {mapaSecundario && planetList.map((_, i) => {
          const grau = grauEquilibrador-relativeAngle(mapaSecundario?.[planetList[i]]?.abs_pos ?? 0,mapaPrincipal?.first_house?.abs_pos ?? 0)
          const start = getCoords(centerX, centerY, outerRadius + 22, grau);
          const end = getCoords(centerX, centerY, outerRadius + 18, grau);
          return (
            <Line
              key={i}
              x1={start.x}
              y1={start.y}
              x2={end.x}
              y2={end.y}
              stroke="green"
            />
          );
        })}

        
        {/* Aspectos */}
        {aspects.map((aspect, idx) => {

          if (
            ASPECTS_IGNORED_POINT_IDS.includes(aspect.p1) ||
            ASPECTS_IGNORED_POINT_IDS.includes(aspect.p2)
          ) {
            return null;
          }

          const aspectInfo = ASPECTS_DEGREE_MAP[aspect.aspect];
          if (!aspectInfo) return null;
          if (SHOW_DEFAULT_ASPECTS_ONLY && !aspectInfo.showByDefault) return null;

          const angle1 = getPointAngle(aspect.p1);
          const angle2 = getPointAngle(aspect.p2);
          if (angle1 == null || angle2 == null) return null;

          const a = getCoords(centerX, centerY, innerRadius - 5, angle1);
          const b = getCoords(centerX, centerY, innerRadius - 5, angle2);

          return (
            <Line
              key={idx}
              x1={a.x} y1={a.y}
              x2={b.x} y2={b.y}
              stroke={

                aspectInfo.color === "text"
            ? theme.colors.text
            : aspectInfo.color
              }
              strokeWidth={1}
              strokeDasharray={aspectInfo.dashed ? "2,2" : undefined}
            />
          );
        })}


        {/* Signos SVG */}
        {housesReorganizated.map((signIndex, i) => {
          const { x, y } = getCoords(centerX, centerY, outerRadius + 7.5,
            grauEquilibrador +
            Number((mapaPrincipal?.first_house?.abs_pos ?? 0) % 30) +
            15 +
            30 * i
          );
          const sign = SIGNS[signIndex];
          const symbol = sign.symbol;

          return (
            <SvgText
              key={i}
              x={x}
              y={y}
              fontSize={10}
              fontFamily="HamburgSymbols"
              fill={
  isDark
    ? signoColors[housesReorganizated[i]]
    : theme.colors.text
}
              textAnchor="middle"
              alignmentBaseline="middle"
            >
              {fontsLoaded && symbol}
            </SvgText>
            );
          })}
        
      </Svg>
    
    </Pressable>
  );
}
