// src/utils/statisticsQuery.ts
//
// Transforma os parâmetros escolhidos na StatisticsSearchScreen em
// códigos de categoria (mesma metodologia da tela Categories).

import {
  ASPECT_IDS,
  ASPECT_LABELS_BY_KEY,
  PLANET_IDS,
  PLANET_LABELS,
  SIGN_IDS,
  SIGN_LABELS,
  humanizeCode,
} from "./astroCodes";
import { type ColorKind } from "./statisticsTheme";

/* ========================================================= */
/* TIPOS                                                     */
/* ========================================================= */

export const ALL = "TODOS";

export type QueryType =
  | "ASPECTO_PLANETA_PLANETA"
  | "PLANETA_SIGNO"
  | "PLANETA_CASA"
  | "PLANETA_SIGNO_CASA"
  | "PLANETA_CASA_SIGNO"
  | "CASA_SIGNO";

export type FieldType = "aspecto" | "planeta1" | "planeta" | "signo" | "casa";

/** Cada campo guarda uma lista de valores (multi-seleção). */
export type StatisticsQuery = {
  tipo: QueryType;
  aspecto: string[];
  planeta1: string[];
  planeta: string[];
  signo: string[];
  casa: string[]; // "1" ... "12"
};

export type StatisticsEntry = {
  code: string;
  label: string;
  colorKind: ColorKind;
  colorKey: string;
};

/* ========================================================= */
/* OPÇÕES                                                    */
/* ========================================================= */

export type Option = { label: string; value: string };

export const ASPECT_OPTIONS: Option[] = Object.keys(ASPECT_IDS).map((value) => ({
  value,
  label: ASPECT_LABELS_BY_KEY[value],
}));

export const PLANET_OPTIONS: Option[] = Object.keys(PLANET_IDS).map((value) => ({
  value,
  label: PLANET_LABELS[value],
}));

export const SIGN_OPTIONS: Option[] = Object.keys(SIGN_IDS).map((value) => ({
  value,
  label: SIGN_LABELS[value],
}));

export const HOUSE_OPTIONS: Option[] = Array.from({ length: 12 }, (_, i) => ({
  value: String(i + 1),
  label: `Casa ${i + 1}`,
}));

export const QUERY_TYPES: {
  label: string;
  value: QueryType;
  description: string;
}[] = [
  {
    label: "Aspecto × Planeta 1 × Planeta 2",
    value: "ASPECTO_PLANETA_PLANETA",
    description:
      "Escolha o aspecto e o Planeta 1. O Planeta 2 será analisado entre todos os outros planetas.",
  },
  {
    label: "Planeta × Signo",
    value: "PLANETA_SIGNO",
    description:
      "Escolha o planeta. O resultado será distribuído entre os 12 signos.",
  },
  {
    label: "Planeta × Casa",
    value: "PLANETA_CASA",
    description:
      "Escolha o planeta. O resultado será distribuído entre as 12 casas.",
  },
  {
    label: "Planeta × Signo × Casa",
    value: "PLANETA_SIGNO_CASA",
    description:
      "Escolha planeta e signo. A casa será analisada entre as 12 casas.",
  },
  {
    label: "Planeta × Casa × Signo",
    value: "PLANETA_CASA_SIGNO",
    description:
      "Escolha planeta e casa. O signo será analisado entre os 12 signos.",
  },
  {
    label: "Casa × Signo",
    value: "CASA_SIGNO",
    description:
      "Escolha a casa. O resultado será distribuído entre os 12 signos.",
  },
];

export function getFieldsForQuery(type: QueryType): FieldType[] {
  switch (type) {
    case "ASPECTO_PLANETA_PLANETA":
      return ["aspecto", "planeta1"];
    case "PLANETA_SIGNO":
    case "PLANETA_CASA":
      return ["planeta"];
    case "PLANETA_SIGNO_CASA":
      return ["planeta", "signo"];
    case "PLANETA_CASA_SIGNO":
      return ["planeta", "casa"];
    case "CASA_SIGNO":
      return ["casa"];
  }
}

export function getFieldLabel(field: FieldType): string {
  switch (field) {
    case "aspecto":
      return "Aspecto";
    case "planeta":
      return "Planeta";
    case "planeta1":
      return "Planeta 1";
    case "signo":
      return "Signo";
    case "casa":
      return "Casa";
  }
}

export function getFieldOptions(field: FieldType): Option[] {
  switch (field) {
    case "aspecto":
      return ASPECT_OPTIONS;
    case "planeta":
    case "planeta1":
      return PLANET_OPTIONS;
    case "signo":
      return SIGN_OPTIONS;
    case "casa":
      return HOUSE_OPTIONS;
  }
}

/** O último parâmetro nunca é escolhido: é sempre "Todos" (define o top 12). */
export function getFixedParameterLabel(type: QueryType): string {
  switch (type) {
    case "ASPECTO_PLANETA_PLANETA":
      return "Planeta 2";
    case "PLANETA_CASA":
    case "PLANETA_SIGNO_CASA":
      return "Casa";
    default:
      return "Signo";
  }
}

export function createDefaultQuery(type: QueryType): StatisticsQuery {
  return {
    tipo: type,
    aspecto: [ALL],
    planeta1: ["MERCURIO"],
    planeta: ["SOL"],
    signo: ["LEAO"],
    casa: ["5"],
  };
}

/* ========================================================= */
/* SELEÇÃO                                                   */
/* ========================================================= */

/** Resolve "Todos" para a lista completa de valores. */
export function resolveSelection(
  selected: string[],
  options: Option[]
): string[] {
  const allValues = options.map((o) => o.value);

  if (selected.includes(ALL)) return allValues;

  return allValues.filter((v) => selected.includes(v));
}

export function selectionSummary(
  selected: string[],
  options: Option[],
  allLabel: string
): string {
  const real = selected.filter((v) => v !== ALL);

  if (selected.includes(ALL) || real.length === options.length) return allLabel;
  if (real.length === 0) return "Selecionar";

  return real
    .map((v) => options.find((o) => o.value === v)?.label ?? v)
    .join(", ");
}

export function getAllLabel(field: FieldType): string {
  switch (field) {
    case "aspecto":
      return "Todos os aspectos";
    case "planeta":
    case "planeta1":
      return "Todos os planetas";
    case "signo":
      return "Todos os signos";
    case "casa":
      return "Todas as casas";
  }
}

/** A consulta só pode rodar se todos os campos escolhíveis têm algo marcado. */
export function isQueryValid(query: StatisticsQuery): boolean {
  return getFieldsForQuery(query.tipo).every(
    (field) =>
      resolveSelection(query[field], getFieldOptions(field)).length > 0
  );
}

/* ========================================================= */
/* EXPANSÃO EM CÓDIGOS                                       */
/* ========================================================= */

const pad2 = (n: number | string) => String(n).padStart(2, "0");

export function buildEntries(query: StatisticsQuery): StatisticsEntry[] {
  const aspects = resolveSelection(query.aspecto, ASPECT_OPTIONS);
  const planets1 = resolveSelection(query.planeta1, PLANET_OPTIONS);
  const planets = resolveSelection(query.planeta, PLANET_OPTIONS);
  const signs = resolveSelection(query.signo, SIGN_OPTIONS);
  const houses = resolveSelection(query.casa, HOUSE_OPTIONS);

  const allPlanets = PLANET_OPTIONS.map((o) => o.value);
  const allSigns = SIGN_OPTIONS.map((o) => o.value);
  const allHouses = HOUSE_OPTIONS.map((o) => o.value);

  // Map evita códigos repetidos (ex.: Sol×Lua e Lua×Sol geram o mesmo código)
  const entries = new Map<string, StatisticsEntry>();

  const add = (entry: StatisticsEntry) => {
    if (!entries.has(entry.code)) entries.set(entry.code, entry);
  };

  switch (query.tipo) {
    /* ASPECTO × PLANETA 1 × PLANETA 2 [TODOS] */
    case "ASPECTO_PLANETA_PLANETA":
      for (const aspect of aspects) {
        for (const p1 of planets1) {
          for (const p2 of allPlanets) {
            if (p1 === p2) continue;

            // mesma regra da Categories: ids dos planetas em ordem crescente
            const [first, second] = [PLANET_IDS[p1], PLANET_IDS[p2]].sort();

            add({
              code: `AP${ASPECT_IDS[aspect]}PL${first}PL${second}`,
              // o Planeta 1 escolhido aparece primeiro no texto
              label: `${ASPECT_LABELS_BY_KEY[aspect]} entre ${PLANET_LABELS[p1]} e ${PLANET_LABELS[p2]}`,
              colorKind: "planet",
              colorKey: p2,
            });
          }
        }
      }
      break;

    /* PLANETA × SIGNO [TODOS] */
    case "PLANETA_SIGNO":
      for (const planet of planets) {
        for (const sign of allSigns) {
          const code = `PL${PLANET_IDS[planet]}SG${SIGN_IDS[sign]}`;
          add({
            code,
            label: humanizeCode(code),
            colorKind: "sign",
            colorKey: sign,
          });
        }
      }
      break;

    /* PLANETA × CASA [TODOS] */
    case "PLANETA_CASA":
      for (const planet of planets) {
        for (const house of allHouses) {
          const code = `PL${PLANET_IDS[planet]}CS${pad2(house)}`;
          add({
            code,
            label: humanizeCode(code),
            colorKind: "house",
            colorKey: house,
          });
        }
      }
      break;

    /* PLANETA × SIGNO × CASA [TODOS] → "Sol em Áries na Casa 4" */
    case "PLANETA_SIGNO_CASA":
      for (const planet of planets) {
        for (const sign of signs) {
          for (const house of allHouses) {
            const code = `PL${PLANET_IDS[planet]}SG${SIGN_IDS[sign]}CS${pad2(
              house
            )}`;
            add({
              code,
              label: humanizeCode(code),
              colorKind: "house",
              colorKey: house,
            });
          }
        }
      }
      break;

    /* PLANETA × CASA × SIGNO [TODOS] → "Sol na Casa 1 em Sagitário" */
    case "PLANETA_CASA_SIGNO":
      for (const planet of planets) {
        for (const house of houses) {
          for (const sign of allSigns) {
            // o código salvo nos mapas é sempre PL..SG..CS..
            const code = `PL${PLANET_IDS[planet]}SG${SIGN_IDS[sign]}CS${pad2(
              house
            )}`;
            add({
              code,
              label: `${PLANET_LABELS[planet]} na Casa ${house} em ${SIGN_LABELS[sign]}`,
              colorKind: "sign",
              colorKey: sign,
            });
          }
        }
      }
      break;

    /* CASA × SIGNO [TODOS] */
    case "CASA_SIGNO":
      for (const house of houses) {
        for (const sign of allSigns) {
          const code = `CS${pad2(house)}SG${SIGN_IDS[sign]}`;
          add({
            code,
            label: humanizeCode(code),
            colorKind: "sign",
            colorKey: sign,
          });
        }
      }
      break;
  }

  return Array.from(entries.values());
}
