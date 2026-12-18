// src/utils/astroCodes.ts

export const PLANET_LABELS: Record<string, string> = {
  SOL: "Sol",
  LUA: "Lua",
  MERCURIO: "Mercúrio",
  VENUS: "Vênus",
  MARTE: "Marte",
  JUPITER: "Júpiter",
  SATURNO: "Saturno",
  URANO: "Urano",
  NETUNO: "Netuno",
  PLUTAO: "Plutão",
};

export const SIGN_LABELS: Record<string, string> = {
  ARIES: "Áries",
  TOURO: "Touro",
  GEMEOS: "Gêmeos",
  CANCER: "Câncer",
  LEAO: "Leão",
  VIRGEM: "Virgem",
  LIBRA: "Libra",
  ESCORPIAO: "Escorpião",
  SAGITARIO: "Sagitário",
  CAPRICORNIO: "Capricórnio",
  AQUARIO: "Aquário",
  PEIXES: "Peixes",
};

export const PLANET_IDS: Record<string, string> = {
  SOL: "01",
  LUA: "02",
  MERCURIO: "03",
  VENUS: "04",
  MARTE: "05",
  JUPITER: "06",
  SATURNO: "07",
  URANO: "08",
  NETUNO: "09",
  PLUTAO: "10",
};

export const SIGN_IDS: Record<string, string> = {
  ARIES: "01",
  TOURO: "02",
  GEMEOS: "03",
  CANCER: "04",
  LEAO: "05",
  VIRGEM: "06",
  LIBRA: "07",
  ESCORPIAO: "08",
  SAGITARIO: "09",
  CAPRICORNIO: "10",
  AQUARIO: "11",
  PEIXES: "12",
};

// Mesmos IDs usados na tela Categories (ASPECT_IDS)
export const ASPECT_IDS: Record<string, string> = {
  CONJUNCAO: "01",
  OPOSICAO: "02",
  TRIGONO: "03",
  QUADRATURA: "04",
  SEXTIL: "05",
};

/**
 * CORREÇÃO: no seu humanizeCode original, "02" era Trígono, "03" Quadratura
 * e "04" Sextil, e Oposição não existia. Isso não bate com o ASPECT_IDS da
 * tela Categories (02 = Oposição, 03 = Trígono, 04 = Quadratura, 05 = Sextil),
 * então os aspectos eram mostrados com o nome errado.
 */
export const ASPECT_LABELS: Record<string, string> = {
  "01": "Conjunção",
  "02": "Oposição",
  "03": "Trígono",
  "04": "Quadratura",
  "05": "Sextil",
};

export const ASPECT_LABELS_BY_KEY: Record<string, string> = {
  CONJUNCAO: "Conjunção",
  OPOSICAO: "Oposição",
  TRIGONO: "Trígono",
  QUADRATURA: "Quadratura",
  SEXTIL: "Sextil",
};

export const ELEMENT_BY_SIGN: Record<
  string,
  "fire" | "earth" | "air" | "water"
> = {
  ARIES: "fire",
  LEAO: "fire",
  SAGITARIO: "fire",
  TOURO: "earth",
  VIRGEM: "earth",
  CAPRICORNIO: "earth",
  GEMEOS: "air",
  LIBRA: "air",
  AQUARIO: "air",
  CANCER: "water",
  ESCORPIAO: "water",
  PEIXES: "water",
};

// Posicionamentos da StatisticsUserScreen (planetas + AC + MC)
export const POSITION_LABELS: Record<string, string> = {
  PL01: "Sol",
  PL02: "Lua",
  PL03: "Mercúrio",
  PL04: "Vênus",
  PL05: "Marte",
  PL06: "Júpiter",
  PL07: "Saturno",
  PL08: "Urano",
  PL09: "Netuno",
  PL10: "Plutão",
  CS01: "Ascendente",
  CS10: "Meio do Céu",
};

export function getPlanetById(id: string) {
  return Object.entries(PLANET_IDS).find(([_, value]) => value === id)?.[0];
}

export function getSignById(id: string) {
  return Object.entries(SIGN_IDS).find(([_, value]) => value === id)?.[0];
}

export function getAspectById(id: string) {
  return Object.entries(ASPECT_IDS).find(([_, value]) => value === id)?.[0];
}

export function humanizeCode(code: string) {
  /* PLANETA */

  if (code.startsWith("PL")) {
    const planet = getPlanetById(code.slice(2, 4));

    const sgIndex = code.indexOf("SG");
    const csIndex = code.indexOf("CS");

    const sign =
      sgIndex !== -1 ? getSignById(code.slice(sgIndex + 2, sgIndex + 4)) : null;

    const house =
      csIndex !== -1 ? Number(code.slice(csIndex + 2, csIndex + 4)) : null;

    if (planet && sign && house) {
      return `${PLANET_LABELS[planet]} em ${SIGN_LABELS[sign]} na Casa ${house}`;
    }

    if (planet && sign) {
      return `${PLANET_LABELS[planet]} em ${SIGN_LABELS[sign]}`;
    }

    if (planet && house) {
      return `${PLANET_LABELS[planet]} na Casa ${house}`;
    }
  }

  /* CASA */

  if (code.startsWith("CS")) {
    const house = Number(code.slice(2, 4));

    const sgIndex = code.indexOf("SG");

    const sign =
      sgIndex !== -1 ? getSignById(code.slice(sgIndex + 2, sgIndex + 4)) : null;

    if (house && sign) {
      return `Casa ${house} em ${SIGN_LABELS[sign]}`;
    }
  }

  /* ASPECTO */

  if (code.startsWith("AP")) {
    const aspectId = code.slice(2, 4);
    const p1 = getPlanetById(code.slice(6, 8));
    const p2 = getPlanetById(code.slice(10, 12));
    const aspect = ASPECT_LABELS[aspectId];

    if (aspect && p1 && p2) {
      return `${aspect} entre ${PLANET_LABELS[p1]} e ${PLANET_LABELS[p2]}`;
    }
  }

  return code;
}
