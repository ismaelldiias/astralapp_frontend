// src/utils/statisticsTheme.ts
//
// Todas as cores dos gráficos de estatística ficam AQUI.
// Para mudar qualquer cor no futuro, altere apenas este arquivo.

/** Cor "base" de cada elemento (usada em legendas/referências) */
export const ELEMENT_COLORS = {
  fire: "#E53935", // fogo  = vermelho
  earth: "#43A047", // terra = verde
  air: "#FDD835", // ar    = amarelo
  water: "#1E88E5", // água  = azul
};

/**
 * Cor de cada signo. Signos do mesmo elemento ganham tons diferentes da
 * mesma família para que fatias vizinhas do gráfico continuem distinguíveis.
 */
export const SIGN_COLORS: Record<string, string> = {
  // fogo (vermelho)
  ARIES: "#C62828",
  LEAO: "#F44336",
  SAGITARIO: "#EF9A9A",

  // terra (verde)
  TOURO: "#2E7D32",
  VIRGEM: "#4CAF50",
  CAPRICORNIO: "#A5D6A7",

  // ar (amarelo)
  GEMEOS: "#F9A825",
  LIBRA: "#FDD835",
  AQUARIO: "#FFF176",

  // água (azul)
  CANCER: "#1565C0",
  ESCORPIAO: "#2196F3",
  PEIXES: "#90CAF9",
};

/** AINDA NÃO DEFINIDO: cores por planeta (provisórias) */
export const PLANET_COLORS: Record<string, string> = {
  SOL: "#FB8C00",
  LUA: "#90A4AE",
  MERCURIO: "#8D6E63",
  VENUS: "#EC407A",
  MARTE: "#B71C1C",
  JUPITER: "#7E57C2",
  SATURNO: "#455A64",
  URANO: "#26C6DA",
  NETUNO: "#3949AB",
  PLUTAO: "#6D4C41",
};

/** AINDA NÃO DEFINIDO: cores por casa (provisórias), índice 0 = casa 1 */
export const HOUSE_COLORS: string[] = [
  "#6E46AE",
  "#8E6BC4",
  "#AE91D6",
  "#00897B",
  "#26A69A",
  "#80CBC4",
  "#F4511E",
  "#FF8A65",
  "#FFAB91",
  "#5D4037",
  "#8D6E63",
  "#BCAAA4",
];

/** Fatia "Outros" do gráfico */
export const OTHERS_COLOR = "#CFCFD4";

/** Cor padrão caso algum código não tenha cor definida */
export const FALLBACK_COLOR = "#9E9E9E";

export type ColorKind = "sign" | "planet" | "house";

export function getStatisticColor(kind: ColorKind, key: string): string {
  if (kind === "sign") return SIGN_COLORS[key] ?? FALLBACK_COLOR;
  if (kind === "planet") return PLANET_COLORS[key] ?? FALLBACK_COLOR;

  const index = Number(key) - 1;
  return HOUSE_COLORS[index] ?? FALLBACK_COLOR;
}
