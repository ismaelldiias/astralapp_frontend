import React, { useState, useEffect } from "react";
import { View, Text as RNText, LayoutChangeEvent } from "react-native";
import Svg, { Rect, Text } from "react-native-svg";
import { AspectData } from "../contexts/ChartContext";
import {
  ASTROLOGICAL_POINTS,
  ASPECTS,
  ASPECTS_DEGREE_MAP
} from "../constants/astrology";
import { useFonts } from "expo-font";
import { formatarGraus } from "../utils/formatarGraus";
import { useTheme } from '../contexts/ThemeContext';

type Props = {
  aspects: AspectData[];
  includeAngles?: boolean;
  fitHeight?: boolean;
  // Tamanho máximo (px) do lado da matriz. Usado em tela larga para
  // que a matriz caiba na altura da tela.
  maxSize?: number;
  // Informa a altura real (px) da matriz renderizada, para o pai alinhar outros elementos.
  onSizeChange?: (height: number) => void;
};

export default function AspectMatrixScreen({
  aspects,
  includeAngles = true,
  fitHeight = false,
  maxSize,
  onSizeChange,
}: Props) {
  const points = includeAngles
    ? ASTROLOGICAL_POINTS
    : ASTROLOGICAL_POINTS.filter(
        point => point.id !== 17 && point.id !== 18
      );

  const [fontsLoaded] = useFonts({
    HamburgSymbols: require("../../assets/fonts/HamburgSymbols.ttf"),
  });

  const { theme, isDark } = useTheme();

  const [box, setBox] = useState({ w: 0, h: 0 });

  const handleLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setBox({ w: width, h: height });
  };

  // fitHeight: limita também pela altura do pai
  const baseSize = fitHeight && box.h > 0 ? Math.min(box.w, box.h) : box.w;

  // maxSize: teto absoluto (ex.: altura da janela em tela larga)
  const matrixSize = maxSize ? Math.min(baseSize, maxSize) : baseSize;

  const PADDING = 1;

  const CELL =
    matrixSize > 0 ? (matrixSize - PADDING * 2) / points.length : 0;

  const HEADER = PADDING;

  const svgWidth = matrixSize;
  const svgHeight = CELL * points.length + PADDING * 2;

  useEffect(() => {
    if (onSizeChange && svgHeight > 0) onSizeChange(svgHeight);
  }, [svgHeight]);

  if (!fontsLoaded) return <RNText>Carregando fontes...</RNText>;

  return (
    <View
      style={
        fitHeight
          ? { flex: 1, width: "100%", alignItems: "center" }
          : { width: "100%", alignItems: "center" }
      }
      onLayout={handleLayout}
    >
      {matrixSize > 0 && (
        <Svg
          width={svgWidth}
          height={svgHeight}
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
        >
          {/* GRADE TRIANGULAR */}
          {points.map((_, row) =>
            points.map((_, col) => {
              if (col >= row) return null;

              if (includeAngles && row === points.length - 1 && col === row - 1) {
                return null;
              }

              const x = HEADER + col * CELL;
              const y = HEADER + row * CELL;

              return (
                <Rect
                  key={`${row}-${col}`}
                  x={x}
                  y={y}
                  width={CELL}
                  height={CELL}
                  fill={theme.colors.card}
                  stroke={theme.colors.primary}
                  strokeWidth={2}
                />
              );
            })
          )}

          {/* PLANETAS NA DIAGONAL */}
          {points.map((planet, i) => {
            const column =
              includeAngles && i === points.length - 1 ? i - 1 : i;

            const x = HEADER + column * CELL + CELL / 2;
            const y = HEADER + i * CELL + CELL / 2;

            return (
              <Text
                key={`diagonal-${i}`}
                x={x}
                y={y + CELL * 0.17}
                fontSize={CELL * 0.48}
                textAnchor="middle"
                fontFamily="HamburgSymbols"
                fill={theme.colors.text}
              >
                {planet.symbol}
              </Text>
            );
          })}

          {/* CONTEÚDO DOS ASPECTOS */}
          {aspects.map((aspect, i) => {
            const row = points.findIndex(point => point.id === aspect.p2);
            const col = points.findIndex(point => point.id === aspect.p1);

            if (row === -1 || col === -1) return null;

            if (includeAngles && row === points.length - 1 && col === row - 1) {
              return null;
            }

            const aspectMeta = ASPECTS.find(
              item => item.aspect_degree === aspect.aspect
            );

            const l1 = aspectMeta?.symbol ?? "";
            const l2 = formatarGraus(aspect.orbit).slice(0, 5);

            const aspectInfo = ASPECTS_DEGREE_MAP[aspect.aspect];

            const x = HEADER + col * CELL;
            const y = HEADER + row * CELL;

            return (
              <React.Fragment key={i}>
                <Text
                  x={x + CELL / 2}
                  y={y + CELL * 0.38}
                  fill={
                    aspectInfo.color === "text"
                      ? theme.colors.text
                      : aspectInfo.color
                  }
                  fontSize={CELL * 0.33}
                  textAnchor="middle"
                  fontFamily={
                    aspectMeta?.fontFamily === "normal"
                      ? undefined
                      : "HamburgSymbols"
                  }
                  
                >
                  {l1}
                </Text>

                <Text
                  x={x + CELL / 2}
                  y={y + CELL * 0.74}
                  fontSize={CELL * 0.24}
                  textAnchor="middle"
                  fill={theme.colors.text}
                >
                  {l2}
                </Text>
              </React.Fragment>
            );
          })}
        </Svg>
      )}
    </View>
  );
}
