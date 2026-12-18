import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
  StyleProp,
  ViewStyle,
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useLayoutMode } from "../hooks/useLayoutMode";

export type VisibilityPeriod = {
  enabled: boolean;
  startDate?: string;
  endDate?: string;
};

type Props = {
  value: VisibilityPeriod;
  onChange: (period: VisibilityPeriod) => void;
  /** ex.: { flexGrow: 1 } para o card ocupar a altura do bloco na tela larga */
  style?: StyleProp<ViewStyle>;
};

const IS_WEB = Platform.OS === "web";

const pad = (n: number) => String(n).padStart(2, "0");
const toInputValue = (d: Date | null) =>
  d ? `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` : "";

export default function VisibilityField({ value, onChange, style }: Props) {
  const { isWide } = useLayoutMode();
  const compact = isWide;

  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);
  // Campos de data empilhados quando o card é estreito.
  // Histerese (330/360): evita um ciclo de re-layout quando a barra de rolagem
  // da página aparece/some e muda a largura em poucos pixels.
  const [stackDates, setStackDates] = useState(false);
  const handleCardLayout = (w: number) =>
    setStackDates((prev) => (w < 330 ? true : w > 360 ? false : prev));

  const limitedVisibility = value.enabled;
  const startDate = value.startDate ? new Date(value.startDate) : null;
  const endDate = value.endDate ? new Date(value.endDate) : null;

  const handleAlwaysAvailable = () => {
    setShowStartPicker(false);
    setShowEndPicker(false);
    onChange({ enabled: false });
  };

  const handleLimitedVisibility = () => {
    onChange({
      enabled: true,
      startDate: value.startDate,
      endDate: value.endDate,
    });
  };

  const formatDate = (date: Date | null) =>
    date ? date.toLocaleDateString("pt-BR") : "dd/mm/aaaa";

  const handleStartDate = (_event: any, selectedDate?: Date) => {
    setShowStartPicker(false);
    if (!selectedDate) return;

    let newEndDate = endDate;
    if (endDate && selectedDate > endDate) newEndDate = selectedDate;

    onChange({
      enabled: true,
      startDate: selectedDate.toISOString(),
      endDate: newEndDate?.toISOString(),
    });
  };

  const handleEndDate = (_event: any, selectedDate?: Date) => {
    setShowEndPicker(false);
    if (!selectedDate) return;

    let newStartDate = startDate;
    if (startDate && selectedDate < startDate) newStartDate = selectedDate;

    onChange({
      enabled: true,
      startDate: newStartDate?.toISOString(),
      endDate: selectedDate.toISOString(),
    });
  };

  /* Campo de data: <input type="date"> na web, picker nativo no celular */
  const renderDateInput = (
    date: Date | null,
    min: Date | null,
    onPick: (e: any, d?: Date) => void,
    openNative: () => void
  ) => {
    if (IS_WEB) {
      return (
        <View style={styles.dateInput}>
          {React.createElement("input", {
            type: "date",
            value: toInputValue(date),
            min: toInputValue(min ?? new Date()),
            onChange: (e: any) => {
              const v: string = e.target.value;
              if (!v) return;
              const [y, m, d] = v.split("-").map(Number);
              onPick(null, new Date(y, m - 1, d));
            },
            style: {
              border: "none",
              outline: "none",
              background: "transparent",
              fontSize: 14,
              width: "100%",
              height: "100%",
              color: "#222",
              fontFamily: "inherit",
            },
          })}
        </View>
      );
    }

    return (
      <TouchableOpacity style={styles.dateInput} onPress={openNative}>
        <View style={styles.dateContent}>
          <MaterialCommunityIcons name="calendar-month-outline" size={20} color="#555" />
          <Text style={styles.dateText}>{formatDate(date)}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View
      style={[
        styles.visibilityCard,
        compact && styles.visibilityCardCompact,
        style && styles.fillCard,
        style,
      ]}
      onLayout={(e) => handleCardLayout(e.nativeEvent.layout.width)}
    >
      {/* SEMPRE DISPONÍVEL */}
      <TouchableOpacity
        style={[styles.visibilityOption, compact && styles.optionCompact]}
        onPress={handleAlwaysAvailable}
      >
        <View style={[styles.radioOuter, !limitedVisibility && styles.radioOuterActive]}>
          {!limitedVisibility && <View style={styles.radioInner} />}
        </View>

        <View style={styles.optionContent}>
          <Text style={styles.optionTitle}>Sempre disponível</Text>
          <Text style={styles.optionSubtitle}>
              O post ficará visível sem limite de tempo.
            </Text>
        </View>
      </TouchableOpacity>

      {/* DEFINIR PERÍODO */}
      <TouchableOpacity
        style={[styles.visibilityOption, compact && styles.optionCompact]}
        onPress={handleLimitedVisibility}
      >
        <View style={[styles.radioOuter, limitedVisibility && styles.radioOuterActive]}>
          {limitedVisibility && <View style={styles.radioInner} />}
        </View>

        <View style={styles.optionContent}>
          <Text style={styles.optionTitle}>Definir período</Text>
          <Text style={styles.optionSubtitle}>
              Escolha quando o post ficará disponível.
            </Text>
        </View>
      </TouchableOpacity>

      {limitedVisibility && (
        <>
          <View style={[styles.dateRow, stackDates && styles.dateRowStacked]}>
            <View style={styles.dateField}>
              <Text style={styles.dateLabel}>Início</Text>
              {renderDateInput(startDate, null, handleStartDate, () =>
                setShowStartPicker(true)
              )}
            </View>

            <View style={styles.dateField}>
              <Text style={styles.dateLabel}>Fim</Text>
              {renderDateInput(endDate, startDate, handleEndDate, () =>
                setShowEndPicker(true)
              )}
            </View>
          </View>

          {!IS_WEB && showStartPicker && (
            <DateTimePicker
              value={startDate || new Date()}
              mode="date"
              display="default"
              minimumDate={new Date()}
              onChange={handleStartDate}
            />
          )}

          {!IS_WEB && showEndPicker && (
            <DateTimePicker
              value={endDate || startDate || new Date()}
              mode="date"
              display="default"
              minimumDate={startDate || new Date()}
              onChange={handleEndDate}
            />
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  visibilityCard: {
    backgroundColor: "#f4f4f4",
    borderRadius: 14,
    padding: 14,
  },
  visibilityCardCompact: { padding: 10 },
  // card esticado pelo layout: distribui as opções no espaço extra
  fillCard: { justifyContent: "space-evenly" },

  visibilityOption: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
  },
  optionCompact: { marginBottom: 10 },
  optionContent: { flex: 1 },

  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: "#999",
    marginRight: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  radioOuterActive: { borderColor: "#222" },
  radioInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: "#222" },

  optionTitle: { fontSize: 13, fontWeight: "600", marginBottom: 2 },
  optionSubtitle: { fontSize: 13, color: "#666", lineHeight: 18 },

  dateRow: { flexDirection: "row", gap: 10 },
  dateRowStacked: { flexDirection: "column" },
  dateField: { flex: 1 },
  dateLabel: { fontSize: 13, fontWeight: "600", marginBottom: 6 },
  dateInput: {
    height: 44,
    borderRadius: 10,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#ddd",
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  dateContent: { flexDirection: "row", alignItems: "center" },
  dateText: { marginLeft: 10, fontSize: 14, color: "#222" },
});
