
import React, { useMemo } from "react";
import { View, Text, StyleSheet } from "react-native";

import { AstroMap } from "../contexts/ChartContext";
import { formatAstroDate, formatAstroUTCDate } from "../utils/dateUtils";
import { convertLatLng } from "../utils/formatLatLng";
import { useTheme } from "../contexts/ThemeContext";

interface Props {
  mapa: AstroMap;
  transits?: string;
  scale?: number;
}

export default function ChartInfo({ mapa, transits, scale = 1 }: Props) {
  const info = mapa.chart_information;
  const { theme } = useTheme();

  const { latitude, longitude } = useMemo(
    () => convertLatLng(info?.lat, info?.lng),
    [info?.lat, info?.lng]
  );

  const formatted = useMemo(
    () =>
      info
        ? formatAstroDate(
            info.iso_formatted_local_datetime,
            info.iso_formatted_utc_datetime,
            info.tz_str
          )
        : null,
    [info]
  );

  const s = useMemo(
    () =>
      StyleSheet.create({
        infoContainer: {
          paddingHorizontal: 10 * scale,
          flexDirection: "row",
          justifyContent: "space-between",
          width: "100%",
        },
        leftColumn: {
          flex: 1,
          alignItems: "flex-start",
        },
        rightColumn: {
          flex: 1,
          alignItems: "flex-end",
        },
        textLabel: {
          fontSize: 5.5 * scale,
          color: theme.colors.text,
        },
        transits: {
          color: "green",
        },
      }),
    [scale, theme.colors.text]
  );

  if (!info || !formatted) return null;

  return (
    <View style={s.infoContainer}>
      {/* LEFT */}
      <View style={s.leftColumn}>
        <Text style={s.textLabel}>{info.nickname}</Text>

        <Text style={s.textLabel}>
          {formatted.localFull}
          {mapa.chart_information.unknownTime ? " hip." : ""}
        </Text>

        <Text style={s.textLabel}>
          {info.local}
        </Text>

        <Text style={s.textLabel}>
          {longitude} {latitude}
        </Text>
      </View>

      {/* RIGHT */}
      <View style={s.rightColumn}>
        <Text style={s.textLabel}></Text>

        <Text style={s.textLabel}>
          {formatted.utc}
        </Text>

        <Text style={s.textLabel}>
          {formatted.tzLabel}
        </Text>

        <Text style={s.textLabel}>
          Sistema de casas: {info.houses_system_name}
        </Text>

        <Text style={[s.textLabel, s.transits]}>
          {transits
            ? `Transits: ${formatAstroUTCDate(transits).utc}`
            : " "}
        </Text>
      </View>
    </View>
  );
}
