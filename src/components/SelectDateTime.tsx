import { useMemo, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  useWindowDimensions,
  Keyboard,
  NativeSyntheticEvent,
  TextInputKeyPressEventData,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../contexts/ThemeContext";

export type DateTimeForm = {
  day: string;
  month: string;
  year: string;
  hour: string;
  minute: string;
  unknownTime?: boolean;
};

type SelecionarDateTimeProps = {
  form: DateTimeForm;
  setForm: React.Dispatch<React.SetStateAction<DateTimeForm>>;
  editable?: boolean;
  letUnknownTime?: boolean;
};

type Field = keyof Omit<DateTimeForm, "unknownTime">;

export default function SelectDateTime({
  form,
  setForm,
  editable = true,
  letUnknownTime = false,
}: SelecionarDateTimeProps) {
  const { theme } = useTheme();
  const { width } = useWindowDimensions();

  // Escala baseada na largura da tela (380 = largura "de referência")
  const scale = Math.min(1, Math.max(0.7, width / 380));
  const fontSize = Math.round(16 * scale);
  const gap = width < 340 ? 6 : 12;

  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: {
          justifyContent: "center",
          padding: 0,
          marginBottom: 10,
          width: "100%",
        },
        row: {
          flexDirection: "row",
          gap,
          alignItems: "center",
          width: "100%",
          justifyContent: "center",
        },
        inputDateGroup: {
          flex: 3,
          minWidth: 0,
          flexDirection: "row",
          borderWidth: 1.5,
          borderColor: theme.colors.text,
          borderRadius: 8,
          padding: 4,
          alignItems: "center",
          justifyContent: "center",
        },
        inputHourGroup: {
          flex: 2,
          minWidth: 0,
          flexDirection: "row",
          borderWidth: 1.5,
          borderColor: theme.colors.text,
          borderRadius: 8,
          padding: 4,
          alignItems: "center",
          justifyContent: "center",
        },
        // flex:1 + minWidth:0 => o input encolhe junto com a tela
        input: {
          flex: 1,
          minWidth: 0,
          color: theme.colors.text,
          textAlign: "center",
          paddingVertical: 6,
          paddingHorizontal: 0,
          fontSize,
        },
        inputYear: {
          flex: 1.8, // ano tem 4 dígitos, ocupa mais espaço
          minWidth: 0,
          color: theme.colors.text,
          textAlign: "center",
          paddingVertical: 6,
          paddingHorizontal: 0,
          fontSize,
        },
        separator: {
          fontWeight: "bold",
          fontSize,
          marginHorizontal: 1,
          color: theme.colors.text,
        },
        error: {
          borderColor: "red",
          borderWidth: 1.5,
        },
        disabledInput: {
          backgroundColor: theme.colors.background,
        },
        disabledText: {
          color: theme.colors.textSecondary,
        },
        checkboxContainer: {
          flexDirection: "row",
          alignItems: "center",
          marginTop: 10,
          alignSelf: "flex-start",
          paddingLeft: 4,
        },
        disabledCheckboxContainer: {
          opacity: 0.6,
        },
        checkbox: {
          width: 20,
          height: 20,
          borderWidth: 1.5,
          borderColor: theme.colors.border,
          borderRadius: 4,
          alignItems: "center",
          justifyContent: "center",
          marginRight: 8,
          backgroundColor: theme.colors.surface,
        },
        checkboxChecked: {
          backgroundColor: theme.colors.primary,
          borderColor: theme.colors.primary,
        },
        checkboxLabel: {
          fontSize: 14,
          color: theme.colors.text,
          flexShrink: 1,
        },
      }),
    [theme, fontSize, gap]
  );

  // Refs para auto-tab
  const dayRef = useRef<TextInput>(null);
  const monthRef = useRef<TextInput>(null);
  const yearRef = useRef<TextInput>(null);
  const hourRef = useRef<TextInput>(null);
  const minuteRef = useRef<TextInput>(null);

  // Hora desabilitada se "horário desconhecido" estiver marcado, ou se não for editável
  const isTimeDisabled = letUnknownTime && !!form.unknownTime ? true : !editable;

  function handleFormChange(field: keyof DateTimeForm, value: any) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  /**
   * Trata a digitação de um campo numérico:
   * - remove não-dígitos
   * - se o primeiro dígito já impede um segundo (ex.: dia "5", mês "3", hora "4"),
   *   completa com zero à esquerda e já avança
   * - ao atingir o maxLength, avança para o próximo campo
   */
  function handleChange(
    field: Field,
    text: string,
    maxLength: number,
    next: () => void,
    maxFirstDigit?: number // se o 1º dígito for maior que isso, completa com 0 e avança
  ) {
    let cleaned = text.replace(/[^0-9]/g, "");

    if (
      maxFirstDigit !== undefined &&
      cleaned.length === 1 &&
      parseInt(cleaned, 10) > maxFirstDigit
    ) {
      cleaned = "0" + cleaned;
    }

    handleFormChange(field, cleaned);

    if (cleaned.length === maxLength) next();
  }

  // Backspace em campo vazio volta para o campo anterior
  function handleKeyPress(
    e: NativeSyntheticEvent<TextInputKeyPressEventData>,
    value: string,
    prev?: React.RefObject<TextInput | null>
  ) {
    if (e.nativeEvent.key === "Backspace" && value === "") {
      prev?.current?.focus();
    }
  }

  const goToHourOrFinish = () => {
    if (isTimeDisabled) {
      Keyboard.dismiss();
    } else {
      hourRef.current?.focus();
    }
  };

  // Validações
  const isValidDate = () => {
    const d = parseInt(form.day, 10);
    const m = parseInt(form.month, 10);
    const y = parseInt(form.year, 10);

    if (!form.day || !form.month || !form.year) return false;
    if (y < 1801 || y > 2399) return false;
    if (m < 1 || m > 12) return false;

    const daysInMonth = [
      31,
      (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? 29 : 28,
      31, 30, 31, 30, 31, 31, 30, 31, 30, 31,
    ];

    return d >= 1 && d <= daysInMonth[m - 1];
  };

  const isValidTime = () => {
    if (form.unknownTime) return true;

    const h = parseInt(form.hour, 10);
    const min = parseInt(form.minute, 10);

    if (!h && h !== 0) return false;
    if (!min && min !== 0) return false;

    return h >= 0 && h <= 23 && min >= 0 && min <= 59;
  };

  const handleToggleUnknownTime = () => {
    if (!editable) return;
    const nextUnknown = !form.unknownTime;

    setForm((prev) => ({
      ...prev,
      unknownTime: nextUnknown,
      hour: nextUnknown ? "12" : "",
      minute: nextUnknown ? "00" : "",
    }));
  };

  const placeholderColor = theme.colors.textSecondary;

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        {/* DATA */}
        <View
          style={[
            styles.inputDateGroup,
            !editable && styles.disabledInput,
            !isValidDate() && (form.day || form.month || form.year)
              ? styles.error
              : null,
          ]}
        >
          <TextInput
            ref={dayRef}
            style={[styles.input, !editable && styles.disabledText]}
            editable={editable}
            placeholder="DD"
            placeholderTextColor={placeholderColor}
            keyboardType="number-pad"
            maxLength={2}
            value={form.day}
            selectTextOnFocus
            onChangeText={(text) =>
              handleChange("day", text, 2, () => monthRef.current?.focus(), 3)
            }
          />
          <Text style={styles.separator}>/</Text>
          <TextInput
            ref={monthRef}
            style={[styles.input, !editable && styles.disabledText]}
            editable={editable}
            placeholder="MM"
            placeholderTextColor={placeholderColor}
            keyboardType="number-pad"
            maxLength={2}
            value={form.month}
            selectTextOnFocus
            onKeyPress={(e) => handleKeyPress(e, form.month, dayRef)}
            onChangeText={(text) =>
              handleChange("month", text, 2, () => yearRef.current?.focus(), 1)
            }
          />
          <Text style={styles.separator}>/</Text>
          <TextInput
            ref={yearRef}
            style={[styles.inputYear, !editable && styles.disabledText]}
            editable={editable}
            placeholder="YYYY"
            placeholderTextColor={placeholderColor}
            keyboardType="number-pad"
            maxLength={4}
            value={form.year}
            selectTextOnFocus
            onKeyPress={(e) => handleKeyPress(e, form.year, monthRef)}
            onChangeText={(text) =>
              handleChange("year", text, 4, goToHourOrFinish)
            }
          />
        </View>

        {/* HORA */}
        <View
          style={[
            styles.inputHourGroup,
            isTimeDisabled && styles.disabledInput,
            !isValidTime() && (form.hour || form.minute) ? styles.error : null,
          ]}
        >
          <TextInput
            ref={hourRef}
            style={[styles.input, isTimeDisabled && styles.disabledText]}
            editable={!isTimeDisabled}
            placeholder="HH"
            placeholderTextColor={placeholderColor}
            keyboardType="number-pad"
            maxLength={2}
            value={form.hour}
            selectTextOnFocus
            onKeyPress={(e) => handleKeyPress(e, form.hour, yearRef)}
            onChangeText={(text) =>
              handleChange("hour", text, 2, () => minuteRef.current?.focus(), 2)
            }
          />
          <Text style={styles.separator}>:</Text>
          <TextInput
            ref={minuteRef}
            style={[styles.input, isTimeDisabled && styles.disabledText]}
            editable={!isTimeDisabled}
            placeholder="MM"
            placeholderTextColor={placeholderColor}
            keyboardType="number-pad"
            maxLength={2}
            value={form.minute}
            selectTextOnFocus
            onKeyPress={(e) => handleKeyPress(e, form.minute, hourRef)}
            onChangeText={(text) =>
              handleChange("minute", text, 2, () => Keyboard.dismiss(), 5)
            }
          />
        </View>
      </View>

      {/* CHECKBOX HORÁRIO DESCONHECIDO */}
      {letUnknownTime && (
        <TouchableOpacity
          style={[
            styles.checkboxContainer,
            !editable && styles.disabledCheckboxContainer,
          ]}
          activeOpacity={0.8}
          onPress={handleToggleUnknownTime}
          disabled={!editable}
        >
          <View
            style={[styles.checkbox, form.unknownTime && styles.checkboxChecked]}
          >
            {form.unknownTime && (
              <Ionicons name="checkmark" size={14} color="#fff" />
            )}
          </View>
          <Text style={[styles.checkboxLabel, !editable && styles.disabledText]}>
            Horário desconhecido
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
}
