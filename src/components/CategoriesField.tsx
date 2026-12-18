import React, { useMemo, useState } from "react";
import {
  StyleSheet,
  StyleProp,
  ViewStyle,
  Text,
  TouchableOpacity,
} from "react-native";

import { humanizeCode } from "../utils/categories";

type Props = {
  codes: string[];
  onPress: () => void;
  /**
   * Quando informado, o campo deixa de ter altura fixa: quem decide a altura é
   * o layout (ex.: { flex: 1, minHeight: 0, height: "auto" }) e o texto se
   * ajusta ao espaço, terminando em "..." se não couber.
   */
  style?: StyleProp<ViewStyle>;
};

const LINE_HEIGHT = 18;
const PADDING_V = 8;

export default function CategoriesField({ codes, onPress, style }: Props) {
  const humanized = useMemo(() => codes.map(humanizeCode).join(", "), [codes]);

  // nº de linhas que cabem na altura medida (só no modo "preencher")
  const [fitLines, setFitLines] = useState<number | undefined>(undefined);

  const fillMode = !!style;

  return (
    <TouchableOpacity
      style={[styles.categoriesBlock, style]}
      onPress={onPress}
      onLayout={
        fillMode
          ? (e) => {
              const lines = Math.max(
                1,
                Math.floor((e.nativeEvent.layout.height - PADDING_V * 2) / LINE_HEIGHT)
              );
              setFitLines((prev) => (prev === lines ? prev : lines));
            }
          : undefined
      }
    >
      <Text
        style={styles.categoriesText}
        numberOfLines={fillMode ? fitLines : 2}
        ellipsizeMode="tail"
      >
        {humanized || "Nenhuma categoria selecionada"}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  categoriesBlock: {
    height: 70,
    backgroundColor: "#efefef",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: PADDING_V,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 14,
    overflow: "hidden",
  },

  categoriesText: {
    fontSize: 14,
    color: "#333",
    lineHeight: LINE_HEIGHT,
    textAlign: "center",
  },
});
