import React, { useState } from "react";
import { View, LayoutChangeEvent } from "react-native";
import Chart from "./Chart";
import ChartInfo from "./ChartInfo";
import { AstroMap } from "../contexts/ChartContext";

const DESIGN_SIZE = 300;
const INFO_HEIGHT_RATIO = 0.22;
const MAX_SCALE = 2.2;

type Props = {
  mapaPrincipal: AstroMap;
  mapaSecundario?: AstroMap;
  transits?: string;
  /** true: ajusta também à altura do pai (pai precisa ter altura definida).
   *  false (padrão): ajusta só pela largura, ideal dentro de ScrollView. */
  fitHeight?: boolean;
  /** limite de tamanho do mapa em px (evita mapa gigante na web) */
  maxSize?: number;
  showInfo?: boolean;    // false = só o mapa (popup)
};

export default function ChartWithInfo({
  mapaPrincipal,
  mapaSecundario,
  transits,
  fitHeight = false,
  maxSize = 700,
  showInfo = true,
}: Props) {

  const [box, setBox] = useState({ w: 0, h: 0 });

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setBox({ w: width, h: height });
  };

  const infoRatio = showInfo ? INFO_HEIGHT_RATIO : 0;

//   let size = Math.min(box.w, maxSize);
//   if (fitHeight && box.h > 0) {
//     size = Math.min(size, box.h / (1 + infoRatio));
//   }
//   size = Math.max(0, size);


    const [infoH, setInfoH] = useState(0);

// no cálculo:
    const reservedH = showInfo ? infoH : 0;

    let size = Math.min(box.w, maxSize);
    if (fitHeight && box.h > 0) {
    size = Math.min(size, box.h - reservedH);
    }
    size = Math.max(0, size);

  const scale = Math.min(size / DESIGN_SIZE, MAX_SCALE);

  return (
    <View
      onLayout={onLayout}
      style={
        fitHeight
          ? { flex: 1, alignSelf: "stretch", alignItems: "center", justifyContent: "center" }
          : { width: "100%", alignItems: "center" }
      }
    >
       {size > 0 && (
        <View style={{ width: size }}>
          {/* {showInfo && (
            <ChartInfo mapa={mapaPrincipal} transits={transits} scale={scale} />
          )} */}
          {showInfo && (
            <View onLayout={(e) => setInfoH(e.nativeEvent.layout.height)}>
                <ChartInfo mapa={mapaPrincipal} transits={transits} scale={scale} />
            </View>
            )}
          <Chart mapaPrincipal={mapaPrincipal} mapaSecundario={mapaSecundario} size={size} />
        </View>
      )}
    </View>
  );
}