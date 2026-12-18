import { Aries, Touro, Gemeos, Cancer, Leao, Virgem, Libra, Escorpiao, Sagitario, Capricornio, Aquario, Peixes } from '../../assets/constelations'

export const CONSTELLATION_SVGS: Record<string, any> = {
  aries: Aries,
  taurus: Touro,
  gemini: Gemeos,
  cancer: Cancer,
  leo: Leao,
  virgo: Virgem,
  libra: Libra,
  scorpio: Escorpiao,
  sagittarius: Sagitario,
  capricorn: Capricornio,
  aquarius: Aquario,
  pisces: Peixes,
};

export const ASTROLOGICAL_POINTS = [
  
  { key: "sun", id: 1, name: "Sol", symbol: "Q" },
  { key: "moon", id: 2, name: "Lua", symbol: "W" },
  { key: "mercury", id: 3, name: "Mercúrio", symbol: "E" },
  { key: "venus", id: 4, name: "Vênus", symbol: "R" },
  { key: "mars", id: 5, name: "Marte", symbol: "T" },
  { key: "jupiter", id: 6, name: "Júpiter", symbol: "Y" },
  { key: "saturn", id: 7, name: "Saturno", symbol: "U" },
  { key: "uranus", id: 8, name: "Urano", symbol: "I" },
  { key: "neptune", id: 9, name: "Netuno", symbol: "O" },
  { key: "pluto", id: 10, name: "Plutão", symbol: "P" },
  { key: "true_node", id: 12, name: "Nodo Norte", symbol: "\u008D" },
  { key: "chiron", id: 23, name: "Quíron", symbol: "M" },
  { key: "ascendant", id: 17, name: "Ascendente", symbol: "Z" },
  { key: "medium_coeli", id: 18, name: "Meio do Céu", symbol: "X" },
] as const;

export const SIGNS = [
  { key: "aries", name: "Áries", symbol: "a" },
  { key: "taurus", name: "Touro", symbol: "s" },
  { key: "gemini", name: "Gêmeos", symbol: "d" },
  { key: "cancer", name: "Câncer", symbol: "f" },
  { key: "leo", name: "Leão", symbol: "g" },
  { key: "virgo", name: "Virgem", symbol: "h" },
  { key: "libra", name: "Libra", symbol: "j" },
  { key: "scorpio", name: "Escorpião", symbol: "k" },
  { key: "sagittarius", name: "Sagitário", symbol: "l" },
  { key: "capricorn", name: "Capricórnio", symbol: "z" },
  { key: "aquarius", name: "Aquário", symbol: "x" },
  { key: "pisces", name: "Peixes", symbol: "c" },
] as const;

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

export const PLANETS = [
  { key: "sun", name: "Sol", symbol: "Q" },
  { key: "moon", name: "Lua", symbol: "W" },
  { key: "mercury", name: "Mercúrio", symbol: "E" },
  { key: "venus", name: "Vênus", symbol: "R" },
  { key: "mars", name: "Marte", symbol: "T" },
  { key: "jupiter", name: "Júpiter", symbol: "Y" },
  { key: "saturn", name: "Saturno", symbol: "U" },
  { key: "uranus", name: "Urano", symbol: "I" },
  { key: "neptune", name: "Netuno", symbol: "O" },
  { key: "pluto", name: "Plutão", symbol: "P" },
  { key: "true_node", name: "Nodo Norte", symbol: "\u008D" },
  { key: "chiron", name: "Quíron", symbol: "M" },
  // { key: "mean_lilith", name: "Lilith", symbol: "\u0060" },
] as const;

export const HOUSES = [
  { key: "1",  mapKey: "first_house",    name: "Ascendente",   symbol: "Z" },
  { key: "2",  mapKey: "second_house",   name: "Casa 2",       symbol: "2" },
  { key: "3",  mapKey: "third_house",    name: "Casa 3",       symbol: "3" },
  { key: "4",  mapKey: "fourth_house",   name: "Fundo do Céu", symbol: "\u201C" },
  { key: "5",  mapKey: "fifth_house",    name: "Casa 5",       symbol: "5" },
  { key: "6",  mapKey: "sixth_house",    name: "Casa 6",       symbol: "6" },
  { key: "7",  mapKey: "seventh_house",  name: "Descendente",  symbol: "\u2019" },
  { key: "8",  mapKey: "eighth_house",   name: "Casa 8",       symbol: "8" },
  { key: "9",  mapKey: "ninth_house",    name: "Casa 9",       symbol: "9" },
  { key: "10", mapKey: "tenth_house",    name: "Meio do Céu",  symbol: "X" },
  { key: "11", mapKey: "eleventh_house", name: "Casa 11",      symbol: "11" },
  { key: "12", mapKey: "twelfth_house",  name: "Casa 12",      symbol: "12" },
] as const;

export const BODIES = [
  ...PLANETS,
  ...HOUSES.map(h => ({
    key: h.mapKey,
    name: h.name,
    symbol: h.symbol,
  })),
];

export const ASPECTS = [
  // Aspectos maiores
  { key: "conjunction", namePT: "Conjunção", symbol: "q", aspect_degree: 0, fontFamily: "HamburgSymbols", color: "#FF5555", showByDefault: true, dashed: false},
  { key: "opposition", namePT: "Oposição", symbol: "w", aspect_degree: 180, fontFamily: "HamburgSymbols", color: "#FF5555", showByDefault: true, dashed: false},
  { key: "trine", namePT: "Trígono", symbol: "e", aspect_degree: 120, fontFamily: "HamburgSymbols", color: "#4488FF", showByDefault: true, dashed: false},
  { key: "square", namePT: "Quadratura", symbol: "r", aspect_degree: 90, fontFamily: "HamburgSymbols", color: "#FF5555", showByDefault: true, dashed: false},
  { key: "sextile", namePT: "Sextil", symbol: "t", aspect_degree: 60, fontFamily: "HamburgSymbols", color: "#4488FF", showByDefault: true, dashed: false},
  // Aspectos menores
  { key: "quintile", namePT: "Quintil", symbol: "Q", aspect_degree: 72, fontFamily: "normal", color: "text", showByDefault: false, dashed: true}, //false //false
  { key: "semi-sextile", namePT: "Semisextil", symbol: "i", aspect_degree: 30, fontFamily: "HamburgSymbols", color: "#44FF44", showByDefault: true, dashed: true},
  { key: "semi-square", namePT: "Semiquadratura", symbol: "y", aspect_degree: 45, fontFamily: "HamburgSymbols", color: "text", showByDefault: true, dashed: true}, 
  { key: "sesquiquadrate", namePT: "Sesquiquadratura", symbol: "u", aspect_degree: 135, fontFamily: "HamburgSymbols", color: "text", showByDefault: true, dashed: true}, //false //false
  { key: "biquintile", namePT: "Biquintil", symbol: "bQ", aspect_degree: 144, fontFamily: "normal", color: "text", showByDefault: false, dashed: true}, //false //false
  { key: "quincunx", namePT: "Quincúncio", symbol: "o", aspect_degree: 150, fontFamily: "HamburgSymbols", color: "#44FF44", showByDefault: true, dashed: true}, //false //false

] as const;

export const PLANETS_MAP = Object.fromEntries(
  PLANETS.map(p => [p.key, p])
);

export const SIGNS_MAP = Object.fromEntries(
  SIGNS.map(s => [s.key, s])
);

export const HOUSES_MAP = Object.fromEntries(
  HOUSES.map(h => [h.key, h])
);

export const BODIES_MAP = Object.fromEntries(
  BODIES.map(b => [b.key, b])
);

export const ASPECTS_MAP = Object.fromEntries(
  ASPECTS.map(a => [a.key, a])
);

export const ASPECTS_DEGREE_MAP = Object.fromEntries(
  ASPECTS.map(a => [a.aspect_degree, a])
);

export const ASTROLOGICAL_POINTS_MAP = Object.fromEntries(
  ASTROLOGICAL_POINTS.map(a => [a.id, a])
);

export const getSignByIndex = (index: number) => SIGNS[index];

  export const getAspectFont = (degree: number) =>
    ASPECTS_DEGREE_MAP[degree]?.fontFamily === "normal" ? "System" : "HamburgSymbols";